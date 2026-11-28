"""A portable Figure document with typed numeric sources."""

import base64
import io
import json
import keyword
from pathlib import Path
import tempfile
import textwrap
from zipfile import BadZipFile, ZIP_DEFLATED, ZipFile

import numpy as np


_PROJECT_VERSION = 1
_DTYPES = {name: np.dtype(name) for name in ("float32", "float64", "uint32")}
_COMPOSITES = {"record", "ragged", "triangles"}


def _json(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False)


def _snapshot(figure):
    with figure._lock:
        figure._require_open()
        if figure._style_batch is not None:
            raise RuntimeError("save the project after the batch_update block commits")
        if figure.backend == "native":
            settings, manifest, buffers = figure._native.project_snapshot()
            settings, manifest = json.loads(settings), json.loads(manifest)
        else:
            settings = figure.get_settings()
            manifest, buffers = figure._native.payload(seal=False)
        return dict(
            version=_PROJECT_VERSION,
            dpi=figure.dpi,
            next_series=figure._next_series,
            settings=settings,
            sources=manifest,
        ), buffers


def save_project(figure, file):
    metadata, buffers = _snapshot(figure)

    def write(target):
        with ZipFile(target, "w", compression=ZIP_DEFLATED) as archive:
            archive.writestr("project.json", _json(metadata))
            for index, data in enumerate(buffers):
                archive.writestr(f"data/{index}.bin", data)

    if hasattr(file, "write"):
        write(file)
    else:
        path = Path(file)
        temp = tempfile.NamedTemporaryFile(prefix=f".{path.name}.", dir=path.parent, delete=False)
        try:
            with temp:
                write(temp)
            Path(temp.name).replace(path)
        finally:
            Path(temp.name).unlink(missing_ok=True)


def _source(archive, index, spec):
    name = f"data/{index}.bin"
    dtype = _DTYPES[spec["dtype"]]
    size = spec["bytes"]
    if type(size) is not int or size < 0 or size % dtype.itemsize or archive.getinfo(name).file_size != size:
        raise ValueError("invalid project source size")
    return np.frombuffer(archive.read(name), dtype=dtype.newbyteorder("<")).astype(dtype, copy=False)


def _restore_sources(figure, archive, manifest):
    columns = set()
    composites = {}
    for index, spec in enumerate(manifest):
        data = _source(archive, index, spec)
        if "resource" not in spec:
            name = spec["id"]
            if not isinstance(name, str) or name in columns or name in composites or data.dtype.kind != "f":
                raise ValueError("invalid project column")
            figure._native.upload_column(name, data, allow_missing=True)
            columns.add(name)
            continue
        name, kind, field = (spec[key] for key in ("resource", "kind", "field"))
        if not isinstance(name, str) or name in columns or kind not in _COMPOSITES or not isinstance(field, str):
            raise ValueError("invalid project composite source")
        expected, fields = composites.setdefault(name, (kind, {}))
        if expected != kind or field in fields:
            raise ValueError("duplicate or conflicting project composite field")
        fields[field] = data
    for name, (kind, fields) in composites.items():
        figure._native.upload_composite(kind, name, fields)


def load_project(file, *, backend="auto", retain_notebook_data=True):
    """Open an editable Figure from a Figgy project path or binary stream."""
    from . import _document
    from .figure import Figure

    figure = None
    try:
        with ZipFile(file) as archive:
            metadata = json.loads(archive.read("project.json"))
            if type(metadata["version"]) is not int or metadata["version"] != _PROJECT_VERSION:
                raise ValueError("unsupported Figgy project version")
            settings, dpi = metadata["settings"], float(metadata["dpi"])
            sources, next_series = metadata["sources"], metadata["next_series"]
            if type(next_series) is not int or next_series < 0 or not isinstance(sources, list):
                raise ValueError("invalid Figgy project metadata")
            members = archive.namelist()
            if len(members) != len(sources) + 1 or len(set(members)) != len(members):
                raise ValueError("invalid Figgy project members")
            _document.validate(settings)
            _document.validate_features(settings)
            config = settings["config"]
            area = config["chart_area"]
            figure = Figure(
                (area["width"] / dpi, area["height"] / dpi), dpi=dpi,
                backend=backend, id=settings["identity"]["figure"], style=None,
                retain_notebook_data=retain_notebook_data,
            )
            _restore_sources(figure, archive, sources)
            if settings.get("radial") is not None:
                figure._native.set_radial(_json(settings["radial"]))
            elif settings["series"]:
                figure._native.add_series_batch(
                    _json(settings["series"]), _json(config), identity=_json(settings["identity"]),
                )
            figure.apply_settings(settings)
            figure._next_series = next_series
        return figure
    except (BadZipFile, KeyError, TypeError, UnicodeDecodeError) as exc:
        if figure is not None:
            figure.close()
        raise ValueError("invalid Figgy project") from exc
    except BaseException:
        if figure is not None:
            figure.close()
        raise


def standalone_code(figure, variable):
    if not isinstance(variable, str) or not variable.isidentifier() or keyword.iskeyword(variable):
        raise ValueError("variable must be a Python identifier")
    archive = io.BytesIO()
    save_project(figure, archive)
    payload = base64.b64encode(archive.getbuffer()).decode("ascii")
    lines = "\n".join(f"    b{part!r}" for part in textwrap.wrap(payload, width=76))
    return (
        "from base64 import b64decode as _figgy_decode\n"
        "from io import BytesIO as _figgy_stream\n"
        "from figgyplot import load_project as _figgy_load\n\n"
        f"{variable} = _figgy_load(_figgy_stream(_figgy_decode(\n{lines}\n)))\n"
    )
