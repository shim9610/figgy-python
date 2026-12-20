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


def _require_project(figure):
    figure._require_open()
    if figure._style_batch is not None:
        raise RuntimeError("save the project after the batch_update block commits")


def _metadata(figure, settings, manifest):
    return dict(
        version=_PROJECT_VERSION,
        dpi=figure.dpi,
        next_series=figure._next_series,
        settings=settings,
        sources=manifest,
    )


def _snapshot(figure):
    with figure._lock:
        _require_project(figure)
        if figure.backend == "native":
            settings, manifest, buffers = figure._native.project_snapshot()
            settings, manifest = json.loads(settings), json.loads(manifest)
        else:
            if figure._native.released_manifest:
                raise RuntimeError(
                    "Await fig.save_project_async(...) or fig.to_code_async(mode='standalone') "
                    "while the Jupyter widget is displayed, or construct with retain_notebook_data=True "
                    "for synchronous saves after display"
                )
            settings = figure.get_settings()
            manifest, buffers = figure._native.payload(seal=False)
        return _metadata(figure, settings, manifest), buffers


async def _snapshot_async(figure, timeout):
    if figure.backend == "native":
        return _snapshot(figure)

    with figure._lock:
        _require_project(figure)
        widgets = [widget for widget in figure._widgets if widget._clients]
        manifest = figure._native.released_manifest
        if not widgets:
            if manifest:
                raise RuntimeError("Project data is available only in the browser GPU. Keep the Jupyter widget displayed and connected to save it.")
            return _snapshot(figure)
        widget = next((w for w in widgets if any(w._clients.values())), widgets[0])

    if not manifest:
        await widget.request("barrier", timeout=timeout)
        with figure._lock:
            _require_project(figure)
            manifest = figure._native.released_manifest
            if not manifest:
                return _snapshot(figure)

    data = memoryview(await widget.request("project_sources", timeout=timeout, sources=manifest))
    if len(data) != sum(spec["bytes"] for spec in manifest):
        raise RuntimeError("Browser returned an invalid project source size")
    buffers = []
    offset = 0
    for spec in manifest:
        end = offset + spec["bytes"]
        buffers.append(data[offset:end])
        offset = end
    with figure._lock:
        _require_project(figure)
        return _metadata(figure, figure.get_settings(), manifest), buffers


def save_project(figure, file):
    _write_project(file, _snapshot(figure))


async def save_project_async(figure, file, timeout):
    _write_project(file, await _snapshot_async(figure, timeout))


def _write_project(file, snapshot):
    metadata, buffers = snapshot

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
    from ._validation import number
    from .figure import Figure

    figure = None
    try:
        with ZipFile(file) as archive:
            metadata = json.loads(archive.read("project.json"))
            if type(metadata["version"]) is not int or metadata["version"] != _PROJECT_VERSION:
                raise ValueError("unsupported Figgy project version")
            settings = metadata["settings"]
            dpi = number(metadata["dpi"], "project dpi", positive=True)
            sources, next_series = metadata["sources"], metadata["next_series"]
            if type(next_series) is not int or next_series < 0 or not isinstance(sources, list):
                raise ValueError("invalid Figgy project metadata")
            members = archive.namelist()
            if len(members) != len(sources) + 1 or len(set(members)) != len(members):
                raise ValueError("invalid Figgy project members")
            with _document.reading_settings():
                _document.validate(settings)
                config = settings["config"]
                area = config["chart_area"]
                figure_id = settings["identity"]["figure"]
            figure = Figure(
                (area["width"] / dpi, area["height"] / dpi), dpi=dpi,
                backend=backend, id=figure_id, style=None,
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
    except (BadZipFile, KeyError, TypeError, UnicodeDecodeError, OverflowError) as exc:
        if figure is not None:
            figure.close()
        raise ValueError("invalid Figgy project") from exc
    except BaseException:
        if figure is not None:
            figure.close()
        raise


def _validate_variable(variable):
    if not isinstance(variable, str) or not variable.isidentifier() or keyword.iskeyword(variable):
        raise ValueError("variable must be a Python identifier")


def standalone_code(figure, variable):
    _validate_variable(variable)
    return _standalone_code(_snapshot(figure), variable)


async def standalone_code_async(figure, variable, timeout):
    _validate_variable(variable)
    return _standalone_code(await _snapshot_async(figure, timeout), variable)


def _standalone_code(snapshot, variable):
    archive = io.BytesIO()
    _write_project(archive, snapshot)
    payload = base64.b64encode(archive.getbuffer()).decode("ascii")
    lines = "\n".join(f"    b{part!r}" for part in textwrap.wrap(payload, width=76))
    return (
        "from base64 import b64decode as _figgy_decode\n"
        "from io import BytesIO as _figgy_stream\n"
        "from figgyplot import load_project as _figgy_load\n\n"
        f"{variable} = _figgy_load(_figgy_stream(_figgy_decode(\n{lines}\n)))\n"
    )
