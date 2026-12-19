"""Temporary binary snapshots for a separate browser WebGPU device."""

import json
import numpy as np
from ._native import NotebookFigure
from ._validation import composite_tokens, finite_range


def _finite_extent(values, valid=None):
    limits = finite_range(values, valid)
    if limits is None:
        return None
    low, high = limits
    positive = low if low > 0 else None
    if low <= 0 < high:
        mask = values > 0
        if valid is not None:
            mask &= valid
        positive = float(np.minimum.reduce(values, where=mask, initial=np.inf, dtype=np.float64))
    return low, high, positive


def _combined_extent(extents):
    """Union already reduced domains so the samples never need concatenation."""
    present = [extent for extent in extents if extent is not None]
    if not present:
        return None
    return (
        min(low for low, _, _ in present),
        max(high for _, high, _ in present),
        min((p for _, _, p in present if p is not None), default=None),
    )


def _snapshot(array):
    little = np.asarray(array, dtype=array.dtype.newbyteorder("<"))
    return str(array.dtype), little.tobytes(order="C")


class NotebookData:
    def __init__(self, width, height, pool_bytes, retain):
        self.model = NotebookFigure(width, height, pool_bytes)
        self.columns = {}
        self.composites = {}
        self.released_manifest = []
        self.retain = retain
        self.sealed = False

    def __getattr__(self, key):
        return getattr(self.model, key)

    def _label_column(self, id, field):
        if field is not None:
            record = self.composites.get(id)
            if record is None: return None
            id = record[1].get(field)
        return self._array(id) if id in self.columns else None

    def _cache_range_endpoints(self, series):
        # Share the existing binary snapshots. Only figures with a link need
        # to keep range-bar endpoints after the browser acknowledges upload.
        if not self.columns or not any("RangeLinks" in spec["render_type"] for spec in series):
            return
        for spec in series:
            style = spec["render_type"].get("RangeBars")
            if style is not None:
                for column in (spec["y_column"], style["start"]):
                    dtype, data = self.columns[column]
                    self.model.cache_range_endpoint(column, dtype == "float32", data)

    def migrate_range_links_json(self, value):
        self._cache_range_endpoints(json.loads(value)["series"])
        return self.model.migrate_range_links_json(value)

    def apply_settings(self, value):
        if self.columns:
            from ._native import format_value_labels_json
            value = format_value_labels_json(value, self._label_column, self.model.settings_json())
        return self.model.apply_settings(value)

    def upload_column(self, id, array, *, allow_missing=False):
        if self.sealed:
            raise RuntimeError(
                "Notebook columns are sealed after display; create a new Figure to change source data"
            )
        if id in self.columns:
            raise ValueError(f"column ID already exists: {id!r}")
        # Register only after taking an independent copy for the browser.
        snapshot = _snapshot(array)
        self.model.upload_column(id, array, allow_missing=allow_missing)
        self.columns[id] = snapshot

    def upload_composite(self, kind, id, fields):
        if self.sealed:
            raise RuntimeError("Notebook data is sealed after display")
        if kind not in ("record", "ragged", "triangles"):
            raise ValueError("unknown composite kind")
        if not fields:
            raise ValueError("composite data needs at least one field")
        entries = composite_tokens(id, fields, self.columns)
        # Do not publish any field until the entire resource has been accepted.
        snapshots = {}
        ranges = []
        for key, array in fields.items():
            a = np.ascontiguousarray(array)
            snapshots[entries[key]] = _snapshot(a)
            limits = finite_range(a)
            if limits is not None:
                ranges.append(limits)
        lo = min((r[0] for r in ranges), default=0.0)
        hi = max((r[1] for r in ranges), default=1.0)
        self.model.register_composite_metadata(id, len(next(iter(fields.values()))), lo, hi)
        self.columns.update(snapshots)
        self.composites[id] = (kind, entries)

    def _array(self, name):
        dtype, data = self.columns[name]
        return np.frombuffer(data, dtype=np.dtype(dtype).newbyteorder("<"))

    def cache_series_extents(self, spec_json):
        # Only bounded extent metadata survives transfer release, never sample arrays.
        spec = json.loads(spec_json)
        kind, style = next(iter(spec["render_type"].items()))
        has_errors = "err_x" in style or "err_y" in style
        if kind in ("Line", "Scatter", "ScatterLine", "Stem") or has_errors:
            x_column, y_column = spec["x_column"], spec["y_column"]
            # Upload already reduced complete pairs. Missing rows and isolated
            # line endpoints require distinct point and segment bounds.
            centers = self.model._complete_pair_bounds(x_column, y_column)
            if centers is not None and not has_errors:
                return
            x, y = self._label_column(x_column, None), self._label_column(y_column, None)
            if x is None or y is None:
                return
            valid = None
            if centers is None:
                rows = min(x.size, y.size)
                x, y = x[:rows], y[:rows]
                valid = np.isfinite(x) & np.isfinite(y)
                connected = valid[:-1] & valid[1:]
                drawn = np.zeros_like(valid)
                drawn[:-1] |= connected
                drawn[1:] |= connected
                centers = [_finite_extent(x, valid), _finite_extent(y, valid)]
                self.model.cache_paired_extents(
                    x_column, y_column, centers,
                    [_finite_extent(x, drawn), _finite_extent(y, drawn)],
                )
            if has_errors:
                self.model.cache_errorbar_extents(
                    spec_json,
                    self._error_extent(x, valid, style.get("err_x"), centers[0]),
                    self._error_extent(y, valid, style.get("err_y"), centers[1]),
                )
        if style.get("matrix", {}).get("grid_layout") == "Hexagonal":
            x, y = self._array(spec["x_column"]), self._array(spec["y_column"])
            dx, dy = float(x[1] - x[0]), float(y[1] - y[0])
            bounds = [
                (float(x.min()) - abs(dx) * 2 / 3, float(x.max()) + abs(dx) * 2 / 3),
                (
                    float(y.min()) - abs(dy) * 0.5 + min(dy, 0) * 0.5,
                    float(y.max()) + abs(dy) * 0.5 + max(dy, 0) * 0.5,
                ),
            ]
            self.model.cache_fit_extent(
                spec["series_id"],
                *[(a, b, a if a > 0 else (b if b > 0 else None)) for a, b in bounds],
            )
        if (
            "Vector" in spec["render_type"]
            and "Data" in style["style"]["scale"]
            and "Points" in style["components"]
        ):
            x, y = self._array(spec["x_column"]), self._array(spec["y_column"])
            u, v = (self._array(style["components"]["Points"][key]) for key in ("u", "v"))
            factor = style["style"]["scale"]["Data"]["factor"]
            pivot = style["style"].get("pivot", "Tail")
            start, end = {"Tail": (0, 1), "Middle": (-0.5, 0.5), "Tip": (-1, 0)}[pivot]
            valid = np.isfinite(x) & np.isfinite(y) & np.isfinite(u) & np.isfinite(v)
            extents = []

            def endpoint(origin, component, offset):
                if offset == 0:
                    return _finite_extent(origin, valid)
                delta = np.multiply(component, offset * factor, dtype=np.float64)
                np.add(delta, origin, out=delta)
                return _finite_extent(delta, valid)

            for origin, component in ((x, u), (y, v)):
                extents.append(_combined_extent(
                    endpoint(origin, component, offset) for offset in (start, end)
                ))
            self.model.cache_fit_extent(spec["series_id"], *extents)

    def _error_extent(self, values, valid, ref, center):
        if ref is None:
            return center
        if "Symmetric" in ref:
            lo = hi = self._array(ref["Symmetric"]["column"])
        else:
            lo, hi = (self._array(ref["Asymmetric"][key]) for key in ("lower", "upper"))
            # The renderer emits both endpoints of a direction together.
            # Keep this mask local so a missing Y bar cannot hide an X bar.
            endpoints = np.isfinite(lo) & np.isfinite(hi)
            if valid is not None:
                endpoints &= valid
            valid = endpoints
        return _combined_extent([
            center,
            _finite_extent(np.subtract(values, lo, dtype=np.float64), valid),
            _finite_extent(np.add(values, hi, dtype=np.float64), valid),
        ])

    def add_series_fitted(self, spec_json, config=None, bounds=None):
        self.cache_series_extents(spec_json)
        return self.model.add_series_fitted(spec_json, config, bounds)

    def category_column_values(self, id):
        values = self._label_column(id, None)
        if values is None:
            raise RuntimeError("Notebook columns are sealed after display; declare category data before display")
        return values

    def add_series_batch(self, spec_json, config_json, *, identity=None, category_columns=None):
        specs = json.loads(spec_json)
        config = json.loads(config_json)

        previous = self.model.settings_json()
        candidate = json.loads(previous)
        all_specs = candidate["series"] + specs
        if category_columns is not None:
            bindings = json.loads(category_columns)
            for spec in all_specs:
                if spec["series_id"] in bindings:
                    spec["x_column"], spec["y_column"] = bindings[spec["series_id"]]
                    labels = spec["render_type"]["CategoryBars"]["labels"]
                    if labels.get("offsets"):
                        rows = self.model.column_row_count(spec["x_column"])
                        labels["offsets"].extend([[0, 0]] * (rows - len(labels["offsets"])))
        for spec in specs:
            self.cache_series_extents(json.dumps(spec))
            kind, style = next(iter(spec["render_type"].items()))
            local = next(
                (
                    p["config"]
                    for p in config.get("subplots", [])
                    if spec["series_id"] in p.get("series", [])
                ),
                config,
            )
            direction = local.get("bar_groups", {}).get("direction", "Vertical")
            if kind == "BoxPlot":
                vals = []
                record = self.composites.get(spec["y_column"])
                if record:
                    vals.extend(
                        self._array(token)
                        for name, token in record[1].items()
                        if name != "sample_count"
                    )

                def curves(value):
                    if isinstance(value, dict):
                        for key, item in value.items():
                            if key == "curve":
                                yield item
                            else:
                                yield from curves(item)

                for ref in [style.get("outliers"), *curves(style.get("violin"))]:
                    if ref in self.composites:
                        vals.append(self._array(self.composites[ref][1]["values"]))
                if not vals:
                    continue
                position = (0.0, 0.0, None)
                value = _combined_extent(map(_finite_extent, vals)) or (0.0, 0.0, None)
            elif kind == "RangeBars":
                values = [self._array(spec["y_column"]), self._array(style["start"])]
                if style.get("whiskers"):
                    values.extend(
                        self._array(style["whiskers"][key]) for key in ("low", "high")
                    )
                positions = self._array(spec["x_column"])
                width = style.get("slot_width") or 0.0
                position = _combined_extent([
                    _finite_extent(positions - width / 2), _finite_extent(positions + width / 2)
                ]) or (0.0, 0.0, None)
                value = _combined_extent(map(_finite_extent, values)) or (0.0, 0.0, None)
            else:
                continue
            pair = (position, value) if direction == "Vertical" else (value, position)
            self.model.cache_fit_extent(spec["series_id"], *pair)
        from ._native import format_value_labels_json
        candidate.update(config=config, series=all_specs)
        formatted = json.loads(format_value_labels_json(json.dumps(candidate, allow_nan=False), self._label_column, previous))
        result = self.model.add_series_batch(
            spec_json, config_json, json.dumps(formatted['series'], allow_nan=False),
            identity, category_columns,
        )
        self._cache_range_endpoints(all_specs)
        return result

    def remove_column(self, id):
        self.model.remove_column(id)
        self.columns.pop(id, None)
        if id in self.composites:
            for token in self.composites.pop(id)[1].values():
                self.columns.pop(token, None)

    def payload(self, *, seal=True):
        if (
            self.sealed
            and not self.columns
            and json.loads(self.model.column_extents_json())
        ):
            raise RuntimeError(
                "Notebook transfer snapshots were released; create a new Figure, or set retain_notebook_data=True before upload"
            )
        if seal:
            self.sealed = True
        manifest, buffers = [], []
        fields = {
            token: dict(resource=id, kind=kind, field=key)
            for id, (kind, entries) in self.composites.items()
            for key, token in entries.items()
        }
        for id, (dtype, data) in self.columns.items():
            manifest.append(
                dict(id=id, dtype=dtype, bytes=len(data), **fields.get(id, {}))
            )
            buffers.append(data)
        return manifest, buffers

    def acknowledged(self):
        self.sealed = True
        if not self.retain and self.columns:
            manifest, _ = self.payload(seal=False)
            for spec in manifest:
                # The renderer stores ragged offsets as unsigned integer lanes.
                if spec.get("kind") == "ragged" and spec["field"] == "offsets":
                    spec["bytes"] = spec["bytes"] // np.dtype(spec["dtype"]).itemsize * 4
                    spec["dtype"] = "uint32"
            self.released_manifest = manifest
            self.columns.clear()
