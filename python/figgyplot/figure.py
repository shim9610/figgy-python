from __future__ import annotations

import copy
import json
import math
import os
import sys
from pathlib import Path
import re
import threading
import warnings
import weakref

import numpy as np

from . import _document
from . import _style_runtime
from . import _chart_text
from ._colors import TAB10, rgba as _color
from ._lines import stroke_pattern
from ._markers import _MARKERS, point_shape
from ._validation import canvas_pixels, alpha_value, number
from ._matplotlib import ArtistMethods, AxesMethods, FigureMethods, Legend, Text, _set_series_alpha, canvas_size
from ._native import NativeFigure, __version__ as __version__, fitted_chart_title_margin, font_family_available, segments_plain_text, text_segments_json
from ._charts import ChartMethods, family as _family
from ._features import FeatureMethods
from ._advanced import AdvancedMethods

_COLORS = TAB10[:6]
_LEGEND_LOCATIONS = {'upper left': 'TopLeft', 'upper right': 'TopRight',
                     'lower left': 'BottomLeft', 'lower right': 'BottomRight'}


def _line_format(fmt, method):
    """Read a Matplotlib-style format string for both drawing and style inheritance."""
    if not isinstance(fmt, str):
        raise TypeError(f"{method}() fmt must be a string")
    if method == 'errorbar' and fmt.lower() == 'none':
        return {}
    style = {}
    remaining = fmt
    for candidate in ("--", "-.", ":", "-"):
        if candidate in remaining:
            style["linestyle"] = candidate
            remaining = remaining.replace(candidate, "", 1)
            break
    for token in re.findall(r"C[0-9]+|.", remaining, re.DOTALL):
        if (token in "bgrkwcmy" or (token.startswith("C") and len(token) > 1)) and "color" not in style:
            style["color"] = token
        elif (token in _MARKERS or token == ".") and "marker" not in style:
            style["marker"] = token
        else:
            raise ValueError(f"unsupported {method} format: {fmt!r}")
    return style


def _legend_corner(value):
    if not isinstance(value, str):
        raise ValueError('legend location must be upper/lower left/right or a renderer corner name')
    name = value.lower()
    if name == 'best':
        raise ValueError("automatic legend placement is unavailable; choose loc='upper right', 'upper left', 'lower right' or 'lower left'")
    corner = _LEGEND_LOCATIONS.get(name, value)
    if corner not in _LEGEND_LOCATIONS.values():
        raise ValueError('legend location must be upper/lower left/right or TopLeft/TopRight/BottomLeft/BottomRight')
    return corner


def _float_dtype(dtype):
    if (dtype.kind in 'fb' and dtype.itemsize <= 4) or (dtype.kind in 'iu' and dtype.itemsize <= 2):
        return np.float32
    return np.float64


def _numeric_array(value):
    data = np.asarray(value)
    if data.dtype.kind in "fiub" and np.ma.is_masked(value):
        return value.astype(_float_dtype(data.dtype), copy=False).filled(np.nan)
    return data


def _upload_array(value, dtype):
    # A contiguous view into a binary file can start at an unaligned offset.
    # Rust slices require alignment even when the source is read-only.
    array = np.ascontiguousarray(value, dtype=dtype)
    return array if array.flags.aligned else array.copy()


def _array(value):
    value = _numeric_array(value)
    if value.ndim != 1 or not value.size or value.dtype.kind not in "fiub":
        raise ValueError("data must be a non-empty one-dimensional numeric array")
    return _upload_array(value, _float_dtype(value.dtype))


class RenderWarning(UserWarning):
    """A tick setting the renderer could not draw as written and replaced."""


_PACKAGE_DIR = os.path.dirname(os.path.abspath(__file__))


def _warn_external(message, category):
    """Warn at the first caller outside figgyplot (like matplotlib's warn_external)."""
    if sys.version_info >= (3, 12):
        warnings.warn(message, category, skip_file_prefixes=(_PACKAGE_DIR,))
        return
    frame, level = sys._getframe(1), 1
    while frame is not None and os.path.abspath(frame.f_code.co_filename).startswith(_PACKAGE_DIR):
        frame, level = frame.f_back, level + 1
    warnings.warn(message, category, stacklevel=level)


_ALIGN = {"left": "Left", "center": "Center", "right": "Right"}


def _segments(text, *, dpi=120):
    # The renderer's own plain-text segments, including its mapping of
    # Unicode superscript/subscript characters (e.g. "10⁻³") to styled ones.
    from ._richtext import TextRun
    if isinstance(text, TextRun):
        return text._segments(dpi)
    if isinstance(text, (list, tuple)) and any(isinstance(s, TextRun) for s in text):
        return [part for run in text for part in _segments(run, dpi=dpi)]
    if isinstance(text,list):
        if not all(isinstance(s,dict) and isinstance(s.get('text'),str) for s in text):
            raise ValueError('rich text must contain text segment mappings')
        return copy.deepcopy(text)
    return json.loads(text_segments_json(str(text)))


def _segments_text(segments):
    """The text whose segments are exactly ``segments``, or None."""
    return segments_plain_text(json.dumps(segments))


def _export_options(format, scale, transparent):
    format = str(format).lower().lstrip('.')
    if format not in ('png', 'svg', 'pdf'):
        raise ValueError('format must be png, svg or pdf')
    if not isinstance(transparent, bool):
        raise TypeError('transparent must be a boolean')
    scale = float(scale)
    if not math.isfinite(scale) or scale <= 0.:
        raise ValueError('export scale must be positive and finite')
    return format, scale


def _write_export(filename, format, data):
    if not hasattr(filename, 'write'):
        if isinstance(data, str):
            Path(filename).write_text(data, encoding='utf-8')
        else:
            Path(filename).write_bytes(data)
        return
    try:
        filename.write(data)
    except TypeError as error:
        if not isinstance(data, str):
            raise TypeError(f"savefig() requires a binary stream such as io.BytesIO for {format.upper()}") from error
        filename.write(data.encode('utf-8'))


def _timeout(value):
    try:
        value = float(value)
    except (TypeError, ValueError, OverflowError):
        raise ValueError("timeout must be positive and finite (seconds)") from None
    if not math.isfinite(value) or value <= 0:
        raise ValueError("timeout must be positive and finite (seconds)")
    return value


def _display_texts(settings):
    """Editor text for each rich node: the text its renderer segments came from.

    Editors show and re-map this, so "10⁻³" keeps its superscripts when a title
    is edited instead of becoming "10-3".
    """
    cfg = settings["config"]
    texts = {"chart_title": _text(cfg["chart_title"]["text"]), "legend": _text(cfg["legend"]["content"])}
    for side, key in (("bottom", "bottom_x"), ("top", "top_x"), ("left", "left_y"), ("right", "right_y")):
        texts["axis_title_" + side] = _text(cfg[key]["title_option"]["text"])
    for spec in settings["series"]:
        if spec.get("label") is not None:
            texts["series:" + spec["series_id"]] = _text(spec["label"])
    return texts


def _text(value):
    text = _segments_text(value["segments"])
    return "".join(s["text"] for s in value["segments"]) if text is None else text


class Artist(ArtistMethods):
    """A stable series handle. Data lives in the Rust renderer's column pool."""

    def __init__(self, fig, series_id):
        self.figure = fig
        self.id = series_id

    def set_color(self, value):
        self.figure.update(self.id, color=value)
        return self

    def set_linewidth(self, value):
        self.figure.update(self.id, linewidth=value)
        return self

    def set_label(self, value):
        if value is None:
            state = self.figure.get_settings()
            self._spec(state)['label'] = None
            self.figure.apply_settings(state)
            return self
        self.figure.update(self.id, label=value)
        return self

    def set_progress(self, values, *, remaining_opacity=None):
        """Set range-bar progress from fractions or a resident column; None hides it."""
        return self.set(progress=values, remaining_opacity=remaining_opacity)

    def set_direction_colors(self, up=None, down=None):
        """Set range-bar colors for increasing and decreasing values."""
        return self.set(up_color=up, down_color=down)

    def set_connector(self, visible=True, *, color=None, linewidth=None):
        """Connect adjacent range bars. Line width uses points."""
        from ._advanced import _range_connector

        fig = self.figure
        with fig._lock:
            state = fig.get_settings()
            body = self._spec(state)["render_type"].get("RangeBars")
            if body is None:
                raise AttributeError("connectors require range bars")
            if visible:
                current = body.get("connector")
                ink = (current or body)["color"]
                width = current["width"] * 72 / fig.dpi if current else 1.0
                body["connector"] = _range_connector(
                    tuple(ink[key] for key in "rgba") if color is None else color,
                    width if linewidth is None else linewidth,
                    fig.dpi,
                )
            else:
                body.pop("connector", None)
            fig.apply_settings(state)
        return self

    def set(self, **kwargs):
        if "progress" in kwargs or "remaining_opacity" in kwargs:
            from ._advanced import _edit_range_progress

            values = kwargs.pop("progress", ...)
            opacity = kwargs.pop("remaining_opacity", None)
            with _edit_range_progress(self, values, opacity) as progress:
                with self.figure.batch_update():
                    state = self.figure.get_settings()
                    body = self._spec(state)["render_type"]["RangeBars"]
                    body["progress"] = progress
                    self.figure.apply_settings(state)
                    if kwargs:
                        self.set(**kwargs)
            return self
        aliases={'c':'color','lw':'linewidth','ls':'linestyle','ms':'markersize'}
        kwargs={aliases.get(k,k):v for k,v in kwargs.items()}
        with self.figure.batch_update():
            for key in ('marker','alpha','drawstyle','facecolor','edgecolor'):
                if key in kwargs:
                    getattr(self, 'set_' + key)(kwargs.pop(key))
            self.figure.update(self.id, **kwargs)
        return self


class RadialArtist:
    """Handle for a bounded pie/donut document; slice indices stay stable."""

    def __init__(self, figure):
        self.figure = figure

    def set_style(self, **properties):
        self.figure.axes[0].chart.set_style(**properties)
        return self

    def get_style(self):
        return self.figure.axes[0].chart.get_style()

    def set_slice(self, index, **properties):
        if "color" in properties:
            properties["color"] = _color(properties["color"])
        if "material" in properties:
            properties.setdefault("style", {})["material"] = _material(properties.pop("material"))
        self.figure.configure_radial(slices={index: properties})
        return self

    def set_values(self, values):
        values = _array(values)
        with self.figure._lock:
            state = self.figure.get_settings()
            slices = state["radial"]["slices"]
            if values.size != len(slices):
                raise ValueError("set_values requires the same number of slices")
            for item, value in zip(slices, values):
                item["value"] = float(value)
            interaction = state["radial"]["interaction"]
            for key in ("selected", "hovered"):
                target = interaction[key]
                if target is not None and target["group"] == 0 and slices[target["index"]]["value"] == 0:
                    interaction[key] = None
                    if key == "hovered":
                        interaction["hover_progress"] = 0.0
            self.figure.apply_settings(state)
        return self


class Figure(FigureMethods):
    """One editable chart document, with a persistent native renderer.

    ``figsize`` is inches, ``dpi`` defines the logical canvas size. Arrays are
    uploaded once; subsequent renders and settings changes reuse native columns.
    Upload borrows contiguous float32/float64 buffers while holding the GIL.
    Rendering, initialization, GPU fitting and picking release the GIL.
    """

    def __init__(self, figsize=(8, 5), dpi=120, *, pool_bytes=8 * 1024**2, backend="auto", retain_notebook_data=False, grid=None, id=None, style=_style_runtime.INHERIT):
        if not math.isfinite(float(dpi)) or dpi <= 0:
            raise ValueError("dpi must be positive and finite")
        figsize = tuple(map(float, figsize))
        if len(figsize) != 2 or any(not math.isfinite(v) or v <= 0 for v in figsize):
            raise ValueError("figsize must contain two positive finite inch values")
        width, height = canvas_pixels(figsize, dpi)
        self.dpi = float(dpi)
        self._lock = threading.RLock()
        self._style_batch = None
        if backend == "auto":
            try:
                from IPython import get_ipython
                shell = get_ipython()
                backend = "webgpu" if shell is not None and getattr(shell, "kernel", None) is not None else "native"
            except ImportError:
                backend = "native"
        if backend not in ("native", "webgpu"):
            raise ValueError("backend must be auto/native/webgpu")
        self.backend = backend
        self._style_defaults,self._style_session = _style_runtime.capture(style)
        self._style_next_index = 0
        if backend == "webgpu":
            from .notebook import NotebookData
            self._native = NotebookData(width, height, pool_bytes, retain_notebook_data)
        else:
            self._native = NativeFigure(width, height, pool_bytes, self.dpi)
        self._default_config = copy.deepcopy(self.get_settings()["config"])
        self._widgets = weakref.WeakSet()
        self._windows = []
        self._renderer_fit_serial = 0
        self._renderer_fit_request = None
        self._edit_baseline_marked = False
        self._selection = None
        self._next_series = 0
        self._axes_handles = {}
        self._artist_handles = {}
        self.axes = [Axes(self, 'main')]
        self.subplots = _document.Subplots(self)
        state = self.get_settings()
        state.update(schema_version=2, identity=_document.initial_identity(id))
        _style_runtime.containers(self,state,initial=True)
        self.apply_settings(state)
        if grid is not None:
            self.set_layout(grid)

    def _require_open(self):
        if self._native is None:
            raise RuntimeError("Figure is closed")

    def _axes_for(self, panel_id, overlay_id=None):
        key = panel_id, overlay_id
        if key not in self._axes_handles:
            self._axes_handles[key] = Axes(self, panel_id, overlay_id)
        return self._axes_handles[key]

    def _sync_axes(self, state):
        self.axes = [
            self._axes_for(panel['id'], overlay)
            for panel in state['identity']['panels']
            for overlay in [None, *panel['overlays']]
        ]

    def _artist_for(self, spec):
        """Reuse the handle for a series from the caller's document snapshot."""
        series_id = spec['series_id']
        if series_id not in self._artist_handles:
            if 'EnergyLevels' in spec['render_type'] or 'Feynman' in spec['render_type']:
                from ._diagram_artist import DiagramArtist
                self._artist_handles[series_id] = DiagramArtist(self, series_id)
            else:
                self._artist_handles[series_id] = Artist(self, series_id)
        return self._artist_handles[series_id]

    @property
    def id(self):
        return self.get_settings()['identity']['figure']

    @property
    def shared_axes(self):
        return copy.deepcopy(self.get_settings()['identity']['groups'])

    def set_layout(self, grid, *, placement=None, row_weights=None, column_weights=None, gap=None):
        """Place stable subplot IDs into named grid slots (repeated IDs span cells).

        Omitted gap/weights retain compatible accepted values, then inherit
        captured style defaults. A new unstyled grid defaults to a 12 px gap.
        """
        slots = _document.grid_slots(grid)
        placement = dict(placement) if placement is not None else {slot: slot for slot in slots}
        if set(placement) != set(slots):
            raise ValueError('placement must name each occupied grid slot')
        with self._lock:
            state = self.get_settings()
            if _family(state) is not None:
                raise ValueError('bounded chart families cannot be composed as subplots')
            size = list(canvas_size(state))
            old = state['identity']['panels']
            ids = list(dict.fromkeys(placement.values()))
            for value in ids:
                _document.identifier(value)
            if len(ids) != len(placement):
                raise ValueError('a subplot cannot occupy more than one slot')
            old_ids = [p['id'] for p in old]
            created=[]
            if not state['series'] and len(old) == 1 and not state['config'].get('overlays'):
                # The empty initial panel may take the first explicit identity.
                old[0]['id'] = ids[0]
                old_ids = [ids[0]]
            inset_ids = {p['id'] for p, subplot in zip(old[1:], state['config'].get('subplots', []))
                         if subplot.get('anchor') is not None}
            if set(old_ids) - set(ids) - inset_ids:
                raise ValueError('layout cannot silently remove existing subplots')
            for panel_id in ids:
                if panel_id in old_ids:
                    continue
                cfg = copy.deepcopy(self._default_config)
                for key in ('subplots', 'overlays', 'annotations', 'active_layer'):
                    cfg.pop(key, None)
                state['config'].setdefault('subplots', []).append(dict(config=cfg, series=[]))
                old.append(dict(id=panel_id, overlays=[]))
                created.append(panel_id)
            state['identity']['layout'] = dict(grid=[list(row) for row in grid], placement=placement,
                size=size,**_style_runtime.layout_options(self,state,grid,row_weights,column_weights,gap))
            _document.validate(state)
            _document.place_grid(state)
            _style_runtime.containers(self,state,panel_ids=created)
            self.apply_settings(state)
        return self.subplots

    def place(self, subplot_id, *, slot):
        """Move a subplot to a slot, swapping an existing occupant if necessary."""
        state = self.get_settings()
        layout = state['identity']['layout']
        if layout is None or slot not in _document.grid_slots(layout['grid']):
            raise ValueError('unknown grid slot')
        _document.panel_index(state, subplot_id)
        placement = layout['placement']
        previous = next((key for key, value in placement.items() if value == subplot_id), None)
        displaced = placement.get(slot)
        if previous is not None:
            del placement[previous]
        placement[slot] = subplot_id
        if displaced is not None and displaced != subplot_id and previous is not None:
            placement[previous] = displaced
        _document.place_grid(state)
        self.apply_settings(state)
        return self.subplots[subplot_id]

    def share_axes(self, axis, panels=None, *, id=None):
        """Link ranges/scales/ticks; labels and visual styling stay panel-local."""
        if axis not in ('x', 'y'):
            raise ValueError('shared axis must be x or y')
        state = self.get_settings()
        members = list(self.subplots) if panels is None else list(panels)
        if len(set(members)) != len(members) or len(members) < 2:
            raise ValueError('a shared axis needs at least two distinct subplot IDs')
        members.sort(key=lambda key: _document.panel_index(state, key))
        root = _document.panel_index(state, members[0])
        reference = 'Parent' if root == 0 else {'Subplot': root-1}
        for member in members[1:]:
            index = _document.panel_index(state, member)
            state['config']['subplots'][index-1]['link_'+axis] = reference
        state['identity']['groups'][_document.identifier(id or axis+'/shared')] = dict(axis=axis, members=members)
        self.apply_settings(state)
        return self

    def _require_cartesian(self, state=None):
        if _family(self.get_settings() if state is None else state) is not None:
            raise ValueError("bounded charts have no Cartesian axes; use their chart properties or data selection")

    @property
    def revision(self):
        with self._lock:
            self._require_open()
            return self._native.revision

    @property
    def info(self):
        with self._lock:
            self._require_open()
            info = json.loads(self._native.info_json())
            if self.backend == "webgpu":
                info["transfer_snapshot_bytes"] = sum(len(v[1]) for v in self._native.columns.values())
                info["range_endpoint_bytes"] = self._native.range_endpoint_bytes()
                info["browser"] = [dict(w.browser_info, status=w.status) for w in self._widgets]
            return info

    def get_settings(self):
        with self._lock:
            self._require_open()
            if self._style_batch is not None:
                return copy.deepcopy(self._style_batch)
            return json.loads(self._native.settings_json())

    def _read_settings(self):
        """Borrow the staged document under _lock for a read-only operation."""
        return self.get_settings() if self._style_batch is None else self._style_batch

    def _require_data_edit(self):
        if self._style_batch is not None:
            raise RuntimeError('create or replace plot data outside batch_update; this block edits existing artists')

    def extract_style(self, *, scales=False, text=False):
        """Extract a portable StyleToken; domains and wording are opt-in.

        After browser edits use ``await extract_style_async()`` to include all
        pending changes. Lengths in the token use points, independent of DPI.
        """
        from .styles import extract
        return extract(self, scales=scales, text=text)

    async def extract_style_async(self, *, scales=False, text=False, timeout=30):
        """Synchronize browser edits before extracting the accepted style."""
        await self.sync(timeout=timeout)
        return self.extract_style(scales=scales, text=text)

    def apply_style(self, token, **options):
        """Apply a StyleToken/preset atomically and return a StyleReport.

        Appearance is applied by default. ``scales=True`` and ``text=True``
        opt into captured payloads; text can instead be a set containing
        titles, axis_titles and/or legend_labels. ``size_scale`` changes
        visual lengths only. See docs/STYLE_TOKENS.md.
        """
        from .styles import apply
        return apply(self, token, **options)

    @property
    def style_defaults(self):
        """A copy of this Figure's captured appearance defaults, or None."""
        return copy.deepcopy(self._style_defaults)

    def set_style(self, token):
        """Restyle existing objects and retain appearance defaults for new ones.

        Unlike one-shot apply_style(), subsequent constructors inherit this
        token. Passing None disables future inheritance without undoing edits.
        """
        with self._lock:
            if token is None:
                self._style_defaults=self._style_session=None
                return self
            value=_style_runtime._token(token)
            self.apply_style(value)
            self._style_defaults=value
            self._style_session=_style_runtime._Session()
            self._style_next_index=len(self.get_settings()['series'])
        return self

    def apply_scales(self, scales, *, limits=True, **options):
        """Apply captured scales only; limits=False keeps bounds and ticks.

        Invalid logarithmic domains are rejected without silently fitting data.
        """
        from .styles import StyleToken, apply
        if scales is None:
            raise ValueError('no captured scales')
        panels=[dict(config={}) for _ in scales.get('panels', [])]
        return apply(self, StyleToken(dict(panels=panels), scales=scales),
                     scales=True, limits=limits, **options)

    @property
    def edit_history(self):
        """Undo/redo availability for persistent edits; no source arrays are copied."""
        with self._lock:
            self._require_open()
            return json.loads(self._native.edit_history_json())

    def edit_operations(self):
        """Accepted edits with revisions, stable object identities and SSOT changes."""
        with self._lock:
            self._require_open()
            return json.loads(self._native.edit_operations_json())

    def editor_properties(self, object_id=None):
        """Contextual controls addressed by stable object and property IDs."""
        from ._native import editor_catalog_json
        with self._lock:
            return json.loads(editor_catalog_json(json.dumps(self.get_settings(),allow_nan=False),object_id))

    def edit_property(self, object_id, property_id, value, *, expected_revision=None):
        """Apply one shared editor command atomically through document validation."""
        from ._native import editor_property_json
        with self._lock:
            if expected_revision is not None and expected_revision != self.revision:
                raise ValueError('stale edit: the Figure changed; refresh and retry')
            extents=json.loads(self._native.column_extents_json())
            settings = self.get_settings()
            if property_id in ('Color scale/axis/scale', 'Layout and appearance/scale') and value == 'Logarithmic':
                owner=self.editor_properties(object_id)
                if property_id == 'Color scale/axis/scale':
                    extents['_positive'] = self._native.log_bounds_at('z', json.dumps(owner['layer']))
                elif owner and owner['target'] and owner['target'].rsplit(':', 1)[-1] in ('axis_bottom', 'axis_top', 'axis_left', 'axis_right'):
                    address, axis = self._axis_form(settings, owner['target'], owner['layer'])
                    if axis['min'] <= 0:
                        extents['_positive'] = self._native.log_bounds_at(address['dimension'], json.dumps(address['layer']))
            state=json.loads(editor_property_json(json.dumps(settings,allow_nan=False),
                object_id,property_id,json.dumps(value,allow_nan=False),json.dumps(extents,allow_nan=False)))
            return self.apply_settings(state,expected_revision=expected_revision)

    def undo(self, *, expected_revision=None):
        return self._history_action('undo', expected_revision)

    def redo(self, *, expected_revision=None):
        return self._history_action('redo', expected_revision)

    def reset_edits(self, *, expected_revision=None):
        """Restore the first presented document (or marked baseline); undoable."""
        return self._history_action('reset_edits', expected_revision)

    def mark_edit_baseline(self):
        """Use the current document as Reset's target, retaining Undo/Redo."""
        with self._lock:
            self._require_open()
            self._native.mark_edit_baseline()
            self._edit_baseline_marked = True
        self._changed()
        return self

    def _ensure_edit_baseline(self):
        if not self._edit_baseline_marked:
            self.mark_edit_baseline()

    def _history_action(self, action, expected_revision):
        with self._lock:
            self._require_open()
            if expected_revision is not None and expected_revision != self.revision:
                raise ValueError('stale edit: the Figure changed; refresh and retry')
            getattr(self._native, action)()
            if self._renderer_fit_request is not None:
                self._set_renderer_fit_request(None)
            self._selection = None
            self._sync_axes(self.get_settings())
        self._changed()
        return self

    def _migrate_range_links(self, settings):
        try:
            has_offset = any("exit_offset" in row
                             for spec in settings.get("series", [])
                             for row in spec.get("render_type", {}).get("RangeLinks", {}).get("links", []))
        except (AttributeError, TypeError) as exc:
            raise ValueError("invalid settings series") from exc
        if has_offset:
            return json.loads(self._native.migrate_range_links_json(json.dumps(settings, allow_nan=False)))
        return settings

    def apply_settings(self, settings, *, expected_revision=None, reset=False, preserve_data=False):
        """Replace accepted settings for existing series; source arrays are not copied.

        Read the current SSOT with ``get_settings``, edit only the desired
        fields, then submit it here for precise control. This does not choose
        tick spacing, fit data ranges or enlarge the title band.

        ``reset=True`` expands omitted Config fields from this Figure's renderer
        defaults, including subplot/overlay axes and colorbars. The resolved
        complete document is validated and committed once. It never merges
        omitted fields from the target's current edits. ``preserve_data=True``
        validates matching source bindings, categories and diagram topology,
        keeping destination scientific records during appearance replay.
        """
        with self._lock:
            self._require_open()
            if expected_revision is not None and expected_revision != self.revision:
                raise ValueError("stale edit: the Figure changed; refresh and retry")
            if not isinstance(settings, dict):
                raise ValueError('settings must be a document mapping')
            # Detach exactly once; validation and batch staging own this copy.
            settings = copy.deepcopy(settings)
            previous = self._read_settings()
            with _document.reading_settings():
                if reset:
                    from ._codegen import expand_config
                    settings['config'] = expand_config(settings['config'], self._default_config)
                if preserve_data:
                    from ._replay_data import preserve_data as protect_data
                    protect_data(settings, previous)
                settings = self._migrate_range_links(settings)
            legacy = next((kind for kind in ('categorical','boxplot','radar') if settings.get(kind) is not None), None)
            if legacy is not None:
                if previous['series'] or _family(previous):
                    raise ValueError('load an inline legacy chart into an empty Figure')
                if settings.get('schema_version') not in (1,2) or settings.get('renderer_version') not in ('0.17.0','0.18.0','0.18.1','0.19.0'):
                    raise ValueError('unsupported settings/renderer version')
                allowed={'schema_version','renderer_version','config','series','identity','background','categorical','boxplot','radar','radial'}
                if set(settings)-allowed or settings.get('series') or sum(settings.get(k) is not None for k in ('categorical','boxplot','radar','radial')) != 1:
                    raise ValueError('invalid inline legacy document')
                from ._native import convert_legacy_chart_json
                # Parse and validate the entire inline chart before changing the canvas.
                convert_legacy_chart_json(legacy, json.dumps(settings[legacy], allow_nan=False))
                canvas = copy.deepcopy(previous)
                with _document.reading_settings():
                    canvas['config']['chart_area'] = copy.deepcopy(settings['config']['chart_area'])
                self._native.apply_settings(json.dumps(canvas, allow_nan=False))
                try:
                    self.axes[0]._install_legacy_chart(legacy, settings[legacy])
                except Exception:
                    self._native.apply_settings(json.dumps(previous, allow_nan=False))
                    raise
                return self
            if settings.get('schema_version') == 1 and settings.get('identity') is None:
                current = previous.get('identity')
                if current is not None:
                    settings['identity'] = copy.deepcopy(current)
                    settings['schema_version'] = 2
            if settings.get('schema_version') == 2 and settings.get('identity') is None:
                raise ValueError('schema 2 requires identity metadata')
            with _document.reading_settings():
                _document.prune_tick_modes(previous, settings)
                _document.validate(settings)
                if self._style_batch is None:
                    _document.track_identities(previous, settings)
                else:
                    _document.sync_staged_links(previous["config"], settings["config"])
            if self._style_batch is not None:
                self._style_batch = settings
                return self
            if self.backend == 'native':
                self._native.apply_settings(json.dumps(settings, allow_nan=False), dpi=self.dpi)
                self._selection = _document.remap_annotation(self._selection, previous, settings)
            else:
                self._native.apply_settings(json.dumps(settings, allow_nan=False), series=settings.get('series'))
            # Axis handles depend only on accepted panel and overlay IDs. An
            # ordinary edit need not read back every series and column binding.
            if settings.get('identity') is not None:
                panels = settings['identity']['panels']
                if not previous.get('identity') or panels != previous['identity']['panels']:
                    self._sync_axes(self.get_settings())
                else:
                    self._sync_axes(previous)
        self._changed()
        return self

    def _changed(self):
        if self._style_batch is not None:
            return
        for widget in list(self._widgets):
            widget.refresh()
        for window in list(self._windows):
            window.refresh()

    def _check_font(self, value):
        """Resolve a supported family before committing a text or style edit."""
        families = value if isinstance(value, (list, tuple)) else (value,)
        if not families or not all(isinstance(name, str) for name in families):
            raise ValueError("font must be a font family name or a nonempty list of names")
        for name in families:
            # 0.3.0 used this generic name in generated recipes. Both of our
            # renderer builds bundle the same default face.
            if name == "sans-serif":
                return "Liberation Sans"
            # Notebook font registration is local to the browser.
            if self.backend != "native" or font_family_available(name):
                return name
        raise ValueError(
            f"unknown font family {value!r}. Use an installed family, the bundled "
            "'Liberation Sans' or '' for the default font"
        )

    def _report_render_warnings(self):
        for message in self._native.take_render_warnings():
            _warn_external(message, RenderWarning)

    def _axis_form(self, state, target, layer):
        from ._native import axis_address_json

        address = json.loads(axis_address_json(json.dumps({"config": state["config"]}, allow_nan=False), json.dumps(layer), target))
        axis = state
        for part in address["path"].split("/")[1:]:
            axis = axis[int(part)] if isinstance(axis, list) else axis[part]
        return address, axis

    def _complete_axis_form(self, state, target, layer, axis, automatic=None, *, retick_ranges=True):
        from ._native import complete_axis_edit_json

        address, previous = self._axis_form(state, target, layer)
        positive = None
        if axis["scale"] == "Logarithmic" and axis["scale"] != previous["scale"] and axis["min"] <= 0:
            positive = self._native.log_bounds_at(address["dimension"], json.dumps(address["layer"]))
        subset = {"config": state["config"], "identity": state.get("identity")}
        state.update(json.loads(complete_axis_edit_json(
            json.dumps(subset, allow_nan=False), json.dumps(layer), target,
            json.dumps(axis, allow_nan=False), automatic, positive, retick_ranges,
        )))
        return state

    def _staged_series_edit(self, target, properties):
        """Detach one series for a batch edit that cannot change shared settings."""
        state = self._style_batch
        if state is None or not properties.keys() <= {
            "color", "alpha", "linewidth", "markersize", "linestyle", "label",
        }:
            return None
        for index, spec in enumerate(state["series"]):
            if spec["series_id"] == target:
                series = list(state["series"])
                series[index] = copy.deepcopy(spec)
                return dict(state, series=series)
        return None

    def update(self, target, *, _axes=None, **properties):
        """Edit a stable series/decorative target using familiar property names.

        Axis/tick-label edits also patch the opposite axis when both axes had
        exactly equal min, max, scale and inverted fields before the edit.
        Only changed tick/range/style fields are shared; untouched differences,
        axis-line visibility, titles, margins and offsets stay independent.
        Use configure/apply_settings for exact one-sided SSOT edits.
        """
        if not isinstance(target, str) or not target:
            raise ValueError("editable target must be a non-empty string")
        with self._lock:
            staged = self._staged_series_edit(target, properties)
            state = staged if staged is not None else self.get_settings()
            kind = _family(state)
            if kind is not None:
                if target == 'chart_title':
                    chart = state[kind]
                    title = _chart_text.title_options(chart)
                    for key, value in properties.items():
                        if key == 'text':
                            _chart_text.set_title_text(chart, segments=_segments(value, dpi=self.dpi))
                        elif key == 'fontsize':
                            title['text']['font_size'] = float(value) * self.dpi / 72
                        elif key == 'font':
                            title['text']['font'] = self._check_font(value)
                        elif key == 'color':
                            title['text']['color'] = _color(value)
                        elif key == 'align':
                            title['text']['align'] = str(value).title()
                        elif key == 'visible':
                            title['visible'] = bool(value)
                        else:
                            raise ValueError(f'unsupported bounded title property: {key}')
                    chart['chart_title'] = title
                    return self.apply_settings(state)
                patch = {}
                titles = {'chart_title': 'title', 'axis_title_bottom': 'category_title', 'axis_title_left': 'value_title'}
                if kind not in ('radial', 'radar') and state[kind]['direction'] == 'Horizontal':
                    titles.update(axis_title_bottom='value_title', axis_title_left='category_title')
                if target not in titles or (kind in ('radial', 'radar') and target != 'chart_title'):
                    raise ValueError('use the chart artist or configure_bounded/configure_radial for data properties')
                for key, value in properties.items():
                    if key == 'text':
                        patch[titles[target]] = str(value)
                    elif key == 'fontsize':
                        patch['font_size'] = float(value) * self.dpi / 72
                    elif key == 'font':
                        patch['font_family'] = self._check_font(value)
                    else:
                        raise ValueError(f'unsupported bounded title property: {key}')
                return self.configure_radial(**patch) if kind == 'radial' else self.configure_bounded(kind, **patch)
            if _axes is None:
                _axes = self._axes_for(_document.series_panel_id(state, target))
            cfg = state["config"] if _axes is None else _axes._config(state)
            series = next((s for s in state["series"] if s["series_id"] == target), None)
            if series is not None:
                from ._color_scale import has_scalar_mapping, update_color_scale

                style = next(iter(series["render_type"].values()))
                scale_changes = {}
                direction_colors = {}
                for key, value in properties.items():
                    if key == "color":
                        matched = False
                        for kind, field in [("line", "line_color"), ("scatter", "point_color"), ("bar", "fill_color")]:
                            if kind in style:
                                style[kind][field] = _color(value)
                                matched = True
                        if style.get("stem") is not None:
                            style["stem"]["color"] = _color(value)
                            matched = True
                        if 'color' in style:
                            style['color'] = _color(value)
                            if 'RangeBars' in series['render_type']:
                                style.pop('color_by', None)
                            matched = True
                        if 'Vector' in series['render_type']:
                            style['style']['color'] = _color(value)
                            matched = True
                        if not matched:
                            raise ValueError("use cmap/vmin/vmax for field colors")
                    elif key == "alpha":
                        _set_series_alpha(style, value)
                    elif key == "linewidth" and "line" in style:
                        style["line"]["line_width"] = float(value) * self.dpi / 72
                    elif key == "linewidth" and style.get("stem") is not None:
                        style["stem"]["width"] = float(value) * self.dpi / 72
                    elif key == 'linewidth' and any(kind in series['render_type'] for kind in ('CategoryBars', 'BoxPlot')):
                        style['style']['outline_width'] = float(value)*self.dpi/72
                    elif key == 'linewidth' and 'Radar' in series['render_type']:
                        style['style']['line_width_px'] = float(value)*self.dpi/72
                    elif key == 'links' and 'RangeLinks' in series['render_type']:
                        from ._advanced import _range_link_rows
                        style['links'] = _range_link_rows(value, self.dpi)
                    elif key in ('linewidth', 'head', 'inset') and 'RangeLinks' in series['render_type']:
                        style['width' if key == 'linewidth' else key] = float(value)*self.dpi/72
                    elif key == 'linewidth' and 'Vector' in series['render_type']:
                        style['style']['width_px'] = float(value)*self.dpi/72
                    elif key == 'linewidth' and 'bar' in style:
                        style['bar']['border_width'] = float(value)*self.dpi/72
                    elif key in ("up_color", "down_color") and "RangeBars" in series["render_type"]:
                        direction_colors[key] = value
                    elif key == "markersize" and "scatter" in style:
                        style["scatter"]["point_size"] = float(value) * self.dpi / 144
                    elif key == "linestyle" and "line" in style:
                        style["line"]["line_style"] = stroke_pattern(value)
                    elif key == "label":
                        label = {k: copy.deepcopy(v) for k, v in cfg["legend"]["content"].items()
                                 if k != "segments"}
                        label["segments"] = _segments(value, dpi=self.dpi)
                        series["label"] = label
                    elif key in ("cmap", "vmin", "vmax") and has_scalar_mapping(series["render_type"]):
                        scale_changes[key] = value
                    else:
                        raise ValueError(f"unsupported series property: {key}")
                if scale_changes:
                    update_color_scale(cfg, **scale_changes)
                if any(value is not None for value in direction_colors.values()):
                    from ._advanced import _range_direction_colors
                    _range_direction_colors(style, direction_colors.get("up_color"), direction_colors.get("down_color"))
            else:
                axis_target = target.startswith(("axis_", "tick_labels_")) and not target.startswith("axis_title_")
                if axis_target:
                    layer = (_document.target_layer(state, _axes.subplot_id, _axes.overlay_id)
                             if _axes is not None else "Base")
                    _, node = self._axis_form(state, target, layer)
                    candidate = copy.deepcopy(node)
                if target == "chart_title":
                    node, rich = cfg["chart_title"], cfg["chart_title"]["text"]
                elif target == "legend":
                    node, rich = cfg["legend"], cfg["legend"]["content"]
                elif target.startswith("axis_title_"):
                    axis = _axis_key(target[len("axis_title_"): ])
                    axis_node = _axes._axis_node(state, "x" if axis in ("bottom_x","top_x") else "y") if _axes is not None and _axes.overlay_id else cfg[axis]
                    node, rich = axis_node["title_option"], axis_node["title_option"]["text"]
                elif axis_target:
                    node = candidate["label_style"] if target.startswith("tick_labels_") else candidate
                    rich = None
                else:
                    raise ValueError(f"unknown editable target: {target}")
                for key, value in properties.items():
                    if key == "text" and rich is not None:
                        rich["segments"] = _segments(value, dpi=self.dpi)
                    elif key == "align" and rich is not None:
                        if not isinstance(value, str) or value.lower() not in _ALIGN:
                            raise ValueError("align must be 'left', 'center' or 'right'")
                        rich["align"] = _ALIGN[value.lower()]
                    elif key in ("color", "fontsize", "font"):
                        if key == "color":
                            field = "line_color" if rich is None and "line_color" in node else "color"
                            converted = _color(value)
                        elif key == "font":
                            field = "label_font" if rich is None and "label_font" in node else "font"
                            converted = self._check_font(value)
                        else:
                            field = "font_size"
                            converted = float(value) * self.dpi / 72
                            if not math.isfinite(converted) or converted <= 0:
                                raise ValueError("fontsize must be positive and finite")
                        if rich is None and field not in node:
                            raise ValueError(f"unsupported property for {target}: {key}")
                        destination = rich if rich is not None else node
                        destination[field] = converted
                    elif key == "offset" and "offset_x" in node:
                        node["offset_x"], node["offset_y"] = map(float, value)
                    elif target == 'legend' and key in ('corner', 'loc'):
                        node['corner'] = _legend_corner(value)
                    elif key in ("format", "significant_digits") and "label_style" in node:
                        node["label_style"][key] = copy.deepcopy(value)
                    elif key == "label_style" and "label_style" in node:
                        if not isinstance(value, dict):
                            raise ValueError("label_style must be a settings dictionary")
                        node["label_style"].update(copy.deepcopy(value))
                    elif key == "scale" and "scale" in node:
                        node[key] = {"linear": "Linear", "log": "Logarithmic"}.get(value, value)
                    elif key in node and key in (
                        "visible", "line_width", "line_visible", "line_color", "line_style",
                        "major_spacing", "minor_count", "min", "max", "inverted", "tick",
                        "major_tick_length", "minor_tick_length", "format", "significant_digits",
                        "label_visible", "font_size", "label_font", "label_offset_x", "label_offset_y",
                    ):
                        node[key] = value
                    else:
                        raise ValueError(f"unsupported property for {target}: {key}")
                # Like the renderer's title helpers, derive the title band from
                # the new text: a title taller than the band (multi-line or
                # enlarged) grows it instead of being clipped at the top.
                if target == "chart_title" and {"text", "fontsize", "font", "visible"} & properties.keys():
                    cfg["chart_title"]["top_margin"] = fitted_chart_title_margin(json.dumps(cfg, allow_nan=False))
                if axis_target:
                    automatic = False if target.startswith("axis_") and "major_spacing" in properties else None
                    state = self._complete_axis_form(state, target, layer, candidate, automatic, retick_ranges=False)
            # Reject bad sizes before they reach GPU geometry creation.
            for spec in ([series] if series is not None else []):
                for style in spec["render_type"].values():
                    for kind, field in [("line", "line_width"), ("scatter", "point_size")]:
                        if kind in style and (not math.isfinite(style[kind][field]) or style[kind][field] < 0):
                            raise ValueError(f"{field} must be nonnegative and finite")
            if staged is not None:
                # IDs, bindings and shared links are unchanged. The outermost
                # batch still validates and commits the complete document once.
                self._style_batch = staged
                return self
            return self.apply_settings(state)

    def render_rgba(self, *, scale=1.0):
        """Synchronously render and read back a (height, width, 4) uint8 array."""
        with self._lock:
            self._require_open()
            if self.backend != "native":
                raise RuntimeError("render_rgba requires a native GPU; use browser export via await fig.to_png_async()")
            w, h, data = self._native.render_rgba(float(scale))
            self._report_render_warnings()
            return np.frombuffer(data, dtype=np.uint8).reshape(h, w, 4)

    def to_png(self, *, scale=1.0):
        with self._lock:
            self._require_open()
            if self.backend != "native":
                raise RuntimeError("Browser export is asynchronous: await fig.to_png_async() or await fig.savefig_async(path)")
            data = self._native.render_png(float(scale))
            self._report_render_warnings()
            return data

    def export(self, format='png', *, scale=1.0, transparent=False):
        """Return PNG/PDF bytes or SVG text. Transparency applies to this export only."""
        format, scale = _export_options(format, scale, transparent)
        with self._lock:
            self._require_open()
            if self.backend != 'native':
                raise RuntimeError('use await fig.export_async(...) with WebGPU')
            if format == 'png' and not transparent:
                return self.to_png(scale=scale)
            data = self._native.export_bytes(format, scale, transparent=transparent)
            if format == 'png':
                self._report_render_warnings()
            return data.decode('utf-8') if format == 'svg' else bytes(data)

    def savefig(self, filename, *, dpi=None, scale=None, format=None,
                transparent=False, bbox_inches=None):
        """Save PNG, SVG or PDF to a path or stream. For WebGPU, use savefig_async.

        Use dpi or scale to increase resolution. transparent=True clears only
        the exported background. bbox_inches='tight' warns and keeps the full page.
        """
        format, scale = self._save_options(filename, dpi, scale, format, bbox_inches)
        if self.backend != 'native':
            raise RuntimeError('use await fig.savefig_async(...) with WebGPU')
        data = self.export(format, scale=scale, transparent=transparent)
        _write_export(filename, format, data)

    def _save_options(self, filename, dpi, scale, format, bbox_inches):
        if dpi is not None and scale is not None:
            raise ValueError('choose dpi or scale, not both')
        if bbox_inches is not None:
            if not isinstance(bbox_inches, str) or bbox_inches != 'tight':
                raise ValueError("savefig() accepts only None or 'tight' for bbox_inches")
            _warn_external(
                "savefig() ignores bbox_inches='tight' and keeps the full page. "
                "Call fig.tight_layout() to fit panel margins before saving.", UserWarning,
            )
        if format is None:
            format = 'png' if hasattr(filename, 'write') else Path(filename).suffix
        format = str(format).lower().lstrip('.')
        if format not in ('png', 'svg', 'pdf'):
            raise ValueError('savefig supports png, svg and pdf')
        if dpi is not None:
            scale = float(dpi) / self.dpi
        return format, 1.0 if scale is None else scale

    def set_theme(self, name='gallery', *, preserve_series=False):
        """Apply a renderer theme from :meth:`theme_names` to the current figure.

        For example, use ``set_theme('midnight')`` for a dark renderer theme.
        The Python preset named ``dark`` is available through ``apply_style('dark')``.
        Pass ``preserve_series=True`` to keep series styles and color scales.
        Use ``set_style(...)`` to set Python style defaults for future artists.
        """
        from ._native import transform_settings_json
        with self._lock:
            operation = 'theme_chrome' if preserve_series else 'theme'
            state=transform_settings_json(json.dumps(self.get_settings()),operation,str(name))
            self.apply_settings(json.loads(state))
        return self

    @staticmethod
    def theme_names():
        """Available theme names from the pinned renderer."""
        from ._native import theme_names

        return tuple(theme_names())

    def tight_layout(self, *, pad=None):
        """Fit rendered text bands, including subplots and overlays.

        For WebGPU, await `sync()` after display to read the fitted rose labels.
        """
        from ._native import transform_settings_json
        if pad is not None and (not math.isfinite(float(pad)) or float(pad)<0):
            raise ValueError('pad must be nonnegative and finite')
        with self._lock:
            base_revision = self.revision
            state=json.loads(transform_settings_json(json.dumps(self.get_settings()),'layout',''))
            if pad is not None and not state.get('radial'):
                extra=float(pad)*12*self.dpi/72
                def padding(config):
                    if extra:
                        config['layout_state'] = 'fixed'
                    for axis in ('bottom_x','top_x','left_y','right_y'):
                        config[axis]['out_margin'] += extra
                    for panel in config.get('subplots', []):
                        padding(panel['config'])

                padding(state['config'])
            if any(
                'RangeLinks' in spec['render_type']
                or (self.backend == 'native' and 'CategoryBars' in spec['render_type'])
                for spec in state['series']
            ):
                state = json.loads(self._native.finish_layout_json(json.dumps(state, allow_nan=False)))
            self.apply_settings(state)
            if self.backend == 'webgpu':
                self._queue_renderer_fit(state, base_revision)
        return self

    constrained_layout = tight_layout

    def _set_renderer_fit_request(self, request):
        self._renderer_fit_request = request
        for widget in list(self._widgets):
            widget._set_renderer_fit_request(request)

    def _queue_renderer_fit(self, state, base_revision, panel_id=None, *, diagram_padding=None):
        panels = _document.panel_configs(state)
        radius_panels = set()
        diagram_layers = []
        for spec in state["series"]:
            if "CategoryBars" not in spec["render_type"] and "Feynman" not in spec["render_type"]:
                continue
            owner = _document.series_panel_id(state, spec["series_id"])
            if panel_id is not None and owner != panel_id:
                continue
            polar = panels[owner].get("polar")
            if "CategoryBars" in spec["render_type"] and polar is not None and (
                polar.get("radial_label_angle_degrees") is None
                or polar.get("radius_labels_skipped") is None
            ):
                radius_panels.add(owner)
            if diagram_padding is not None and "Feynman" in spec["render_type"]:
                panel = _document.panel_index(state, owner)
                overlays = state["identity"]["panels"][panel]["overlays"]
                overlay = next(
                    (overlays[i] for i, value in enumerate(panels[owner].get("overlays", []))
                     if spec["series_id"] in value.get("series", [])),
                    None,
                )
                layer = _document.target_layer(state, owner, overlay)
                if (panel_id is None or layer == state["config"].get("active_layer", "Base")) and layer not in diagram_layers:
                    diagram_layers.append(layer)
        vectors = None
        if diagram_padding is not None:
            vectors = self._native._vector_fit_request(panel_id is not None)
        pending = self._renderer_fit_request
        if radius_panels or diagram_layers or vectors:
            if pending is not None:
                radius_panels.update(pending["radius_panels"])
            self._renderer_fit_serial += 1
            self._set_renderer_fit_request({
                "id": self._renderer_fit_serial,
                "base_revision": base_revision,
                "revision": self.revision,
                "radius_panels": [owner for owner in panels if owner in radius_panels],
                "diagram_layers": diagram_layers,
                "vector_fit": json.loads(vectors) if vectors else None,
                "diagram_padding": diagram_padding,
            })
        elif pending and pending.get("vector_fit") and not pending["radius_panels"]:
            # A newer synchronous fit (for example, back to pixel units)
            # supersedes the pending reduction of a different vector scale.
            self._set_renderer_fit_request(None)

    def configure(self, *, config=None, series=None, identity=None, reset=False):
        """Apply advanced layout/style patches to existing plotted data.

        ``series`` maps stable series IDs to style patches. Source columns and
        series IDs remain owned by the existing Figure. ``reset`` resets layout
        to this Figure's defaults before applying the optional patches.
        A color scale bound to resident data stays in place during reset.
        With the default ``reset=False``, a range-only patch preserves existing
        ticks and labels. Use ``fit`` / ``set_xlim`` / ``set_ylim`` when their
        automatic range or tick adjustments are wanted instead.
        """
        with self._lock:
            state = self.get_settings()
            if reset:
                from ._color_scale import has_scalar_mapping

                current = state["config"]
                keys = ("chart_area", "subplots", "overlays", "polar", "annotations", "active_layer")
                structure = {key: current[key] for key in keys if key in current}
                if current.get("colorbar") is not None and any(
                    has_scalar_mapping(s["render_type"]) for s in self.axes[0]._owned_series(state)
                ):
                    structure["colorbar"] = current["colorbar"]
                state["config"] = copy.deepcopy(self._default_config)
                state['config'].update(structure)
                state.pop("background", None)
            if identity is not None:
                state["identity"] = copy.deepcopy(identity)
                state["schema_version"] = 2
            if config is not None:
                if "draw_style" in config:
                    state["config"].pop("draw_style", None)
                state["config"] = _merge(state["config"], config)
                _document.manual_tick_patch(state, config)
            if series is not None:
                existing = {s["series_id"]: s for s in state["series"]}
                for sid, patch in series.items():
                    if sid not in existing:
                        raise ValueError(f"unknown series: {sid}")
                    if any(k in patch for k in ("series_id", "x_column", "y_column")):
                        raise ValueError("configure edits styles, not source columns or IDs")
                    _merge(existing[sid], patch)
            return self.apply_settings(state)

    def set_facecolor(self, color):
        """Set the chart background for native and browser rendering/export."""
        with self._lock:
            state = self.get_settings()
            if _family(state) is not None:
                state[_family(state)]["background"] = _color(color)
            else:
                # An explicit white background is still accepted document state.
                # Dropping it here makes exact code replay silently normalize a
                # style token's snapshot. Resetting to defaults is reset_style's
                # job, independently of which color a caller explicitly sets.
                state["background"] = _color(color)
            return self.apply_settings(state)

    def set_draw_style(self, mode="precise", **options):
        """Use precise/sketch/milkyway/constellation with upstream parameters.

        Sketch draws line, scatter and errorbar series; bars, heatmaps and
        contours are not supported. Milkyway accepts line-only series.
        Constellation requires marker lines. These restrictions also apply to
        later additions and raw settings edits.
        """
        if mode not in ("precise", "sketch", "milkyway", "constellation"):
            raise ValueError("draw style must be precise, sketch, milkyway or constellation")
        if _family(self.get_settings()) is not None:
            raise ValueError("bounded charts use their own material/style properties")
        with self._lock:
            self.configure(config={"draw_style": {"mode": mode, **options}})
            # The style can change the title's font, so
            # re-derive its band like the title helpers do.
            state = self.get_settings()
            band = fitted_chart_title_margin(json.dumps(state["config"], allow_nan=False))
            if band != state["config"]["chart_title"]["top_margin"]:
                state["config"]["chart_title"]["top_margin"] = band
                self.apply_settings(state)
        return self

    def configure_radial(self, *, style=None, slices=None, expected_slices=None, reset=False, **properties):
        """Patch an existing pie/donut, preserving its values unless explicitly set.

        ``slices`` maps existing zero-based indices to appearance/label patches.
        Use the radial artist's ``set_values`` to replace category values.
        Advanced fields follow the upstream serialized radial model.
        ``reset=True`` restores chart-level renderer defaults before patching;
        existing slice properties/values remain unless explicitly patched.
        The default keeps accepted edits.
        """
        if type(reset) is not bool:
            raise ValueError('reset must be boolean')
        with self._lock:
            state = self.get_settings()
            if state.get("radial") is None:
                raise ValueError("create a pie or donut before configuring radial properties")
            chart = state["radial"]
            replay = expected_slices is not None
            if replay:
                from ._replay_data import preserve_radial_split

                if len(chart["slices"]) != expected_slices:
                    raise ValueError("radial style replay requires the same slice count")
                # A detail list is replaced wholesale by _merge. Fill its
                # values from the destination before resetting any styles.
                split = copy.deepcopy(properties.get("split"))
                preserve_radial_split(split, chart.get("split"))
                properties["split"] = split
            if "slices" in properties or "value" in properties:
                raise ValueError("use set_values to change radial data")
            if reset:
                from ._native import default_radial_json
                baseline = json.loads(default_radial_json())
                baseline['slices'] = chart['slices']
                if "split" not in properties:
                    baseline["split"] = chart.get("split")
                chart = state['radial'] = baseline
            _merge(chart, properties)
            if style is not None:
                _merge(chart["style"], style)
            if slices is not None:
                for index, patch in slices.items():
                    if isinstance(index, bool) or not isinstance(index, (int, np.integer)) or not 0 <= index < len(chart["slices"]):
                        raise ValueError("slice index is out of range")
                    if "value" in patch:
                        raise ValueError("use set_values to change radial data")
                    if isinstance(patch.get("style"), dict) and chart["slices"][index]["style"] is None:
                        chart["slices"][index]["style"] = copy.deepcopy(chart["style"])
                    _merge_radial_node(chart["slices"][index], patch, replay=replay)
            return self.apply_settings(state)

    def configure_bounded(self, kind=None, *, style=None, series=None, expected_categories=None, expected_series=None, reset=False, **properties):
        """Patch a categorical/box chart SSOT without changing unspecified fields.

        ``series`` maps stable series IDs to patches. Values are only replaced
        when explicitly supplied; Copy Python preserves the destination data.
        ``reset=True`` restores renderer defaults before applying this patch,
        retaining existing categories/series and their values. Otherwise only
        supplied fields change.
        """
        if type(reset) is not bool:
            raise ValueError('reset must be boolean')
        with self._lock:
            state = self.get_settings()
            families = _document.COORDINATE_FAMILIES
            kind = kind or _family(state) or next(
                (name for tag, name in families.items()
                 if any(tag in item['render_type'] for item in state['series'])), None
            )
            if state.get(kind) is None:
                tag = next((tag for tag, name in families.items() if name == kind), None)
                candidates = [(item, item['render_type'][tag]) for item in state['series']
                              if tag in item['render_type']]
                if not candidates:
                    raise ValueError('create the corresponding chart first')
                if expected_categories is not None:
                    axis = 'left_y' if state['config'].get('bar_groups',{}).get('direction')=='Horizontal' else 'bottom_x'
                    if [c['id'] for c in state['config'][axis].get('categories',[])] != expected_categories:
                        raise ValueError('style replay requires matching category IDs')
                    if (kind in ("categorical", "boxplot") and expected_series is not None
                            and "categories" in properties and "decorations" in properties):
                        from ._coordinate_chart import _replay_legacy_groups

                        return _replay_legacy_groups(
                            self, state, kind, candidates, expected_series, style, series, properties
                        )
                if expected_series is not None and [item['series_id'] for item,_ in candidates] != expected_series:
                    raise ValueError('style replay requires matching series IDs')
                for item,body in candidates:
                    if style is not None:
                        _merge(body.setdefault('style', {}), style)
                    if series and item['series_id'] in series:
                        _merge(body, series[item['series_id']])
                if 'value_range' in properties:
                    limits = properties.pop('value_range')
                    if limits is None:
                        raise ValueError('use fig.fit() to restore automatic bounds')
                    horizontal = state['config'].get('bar_groups',{}).get('direction')=='Horizontal'
                    for axis in (('bottom_x','top_x') if horizontal else ('left_y','right_y')):
                        state['config'][axis].update(min=float(limits[0]),max=float(limits[1]))
                if properties:
                    raise ValueError(
                        'use configure(config=...) for migrated chart properties: '
                        + ', '.join(properties)
                    )
                return self.apply_settings(state)
            chart = state[kind]
            if expected_categories is not None and [c['id'] for c in chart['categories']] != expected_categories:
                raise ValueError('style replay requires matching category IDs')
            if expected_series is not None and [s['id'] for s in chart['series']] != expected_series:
                raise ValueError('style replay requires matching series IDs')
            if reset:
                from ._native import default_bounded_json
                baseline = json.loads(default_bounded_json(kind))
                baseline.update(categories=chart['categories'], series=chart['series'])
                chart = state[kind] = baseline
            _merge(chart, properties)
            if style is not None:
                _merge(chart['style'], style)
            if series is not None:
                existing = {s['id']: s for s in chart['series']}
                for sid, patch in series.items():
                    if sid not in existing or 'id' in patch:
                        raise ValueError('series patches must address existing IDs')
                    _merge(existing[sid], patch)
            return self.apply_settings(state)

    def set_radial_style(self, *, material=None, **properties):
        """Edit upstream radial material, texture, camera, corners and outlines."""
        if material is not None:
            properties["material"] = _material(material)
        return self.configure_radial(style=properties)

    def to_code(self, variable="fig", *, mode='api', compact=True):
        """Export appearance edits, or a complete script with the plotted data.

        Font sizes are exported in points, using this Figure's DPI. Recreate the
        original plot at the same DPI before replaying its settings.
        The default emits public Figure/Axes/Axis/Artist setters. Figgy-only
        state without a corresponding object setter remains an explicit advanced
        block. ``mode='exact'`` restores appearance and identities.
        ``compact=False`` expands that diagnostic form. These modes require the
        same panels, source columns and DPI. Radial charts use the destination
        values and require the same slice hierarchy and detail split.
        ``mode='standalone'`` creates a new Figure and embeds a project snapshot.
        For a displayed Jupyter widget, use :meth:`to_code_async` to export it.
        For a separate binary file, use :meth:`save_project`.
        """
        if mode == 'standalone':
            if type(compact) is not bool:
                raise ValueError('compact must be boolean')
            from ._project import standalone_code
            return standalone_code(self, variable)
        from ._codegen import settings_to_code
        return settings_to_code(self.get_settings(), self._default_config, self.dpi, variable, compact=compact,mode=mode)

    def save_project(self, file):
        """Save settings, DPI and plotted data to a reusable Figgy project.

        Pass a path or a binary stream. Use :meth:`save_project_async` for a
        displayed Jupyter widget to include pending edits and read its data.
        An offline synchronous save after display requires constructing the
        Figure with ``retain_notebook_data=True``.
        """
        from ._project import save_project
        save_project(self, file)

    def select(self, x, y, *, edit_area=False):
        """Select the item at logical document pixels, including inside subplots.

        Set edit_area=True to select the plot or frame instead of its data.
        Selecting a decoration activates its panel for subsequent drags.
        Picking data leaves the active axes unchanged.
        """
        with self._lock:
            self._require_open()
            if self.backend != "native":
                raise RuntimeError("select requires backend='native'; pick data in the WebGPU widget")
            x, y = float(x), float(y)
            if not edit_area and self._native._has_document_chart:
                self._selection = json.loads(self._native.pick_json(x, y))
                self._changed()
                return self._selection
            self._selection = self._native._select_target(x, y, bool(edit_area))
            if self._windows or self._widgets:
                self._changed()
            return self._selection

    def select_object(self, target):
        with self._lock:
            self._require_open()
            if self.backend != "native":
                raise RuntimeError("select_object requires backend='native'; select objects in the WebGPU widget")
            if not isinstance(target, str) or not target:
                raise ValueError("select_object() requires an object ID")
            if not any(s["series_id"] == target for s in self.get_settings()["series"]):
                if self._native.bounds_json(target) == "null":
                    raise ValueError(f"unknown or hidden decoration: {target}")
            self._native.clear_data_selection()
            self._selection = target

    def selection_bounds(self):
        with self._lock:
            self._require_open()
            return self._selection_bounds()

    def _selection_bounds(self, state=None):
        if not isinstance(self._selection, str):
            return None
        if state is None:
            state = self.get_settings()
        if any(s["series_id"] == self._selection for s in state["series"]):
            return None
        bounds = json.loads(self._native.bounds_json(self._selection))
        if bounds is None:
            self._selection = None
        return bounds

    def selection_details(self):
        """Read the selected data row or cell as a dictionary, or None."""
        if self.backend != "native":
            raise RuntimeError("use await fig.selection_details_async() with WebGPU")
        with self._lock:
            self._require_open()
            return json.loads(self._native.selection_details_json())

    async def selection_details_async(self, *, timeout=30):
        """Read the selected data row or cell from a mounted Jupyter widget."""
        if self.backend == "native":
            return self.selection_details()
        return await self.widget().request("selection_details", timeout=_timeout(timeout))

    def drag(self, target, dx, dy, *, handle=None):
        with self._lock:
            self._require_open()
            if self.backend != "native":
                raise RuntimeError("drag requires backend='native'; drag objects in the WebGPU widget")
            moved = self._native.drag(target, float(dx), float(dy), handle)
        if moved:
            self._changed()
        return moved

    def fit(self, padding=None):
        """Fit axes and derive ticks/labels from the rendered data extent.

        Figures containing only heatmaps, contours, or filled contours default
        to zero padding. Other Cartesian figures use 5%. Pass an explicit
        padding fraction to override either default.
        For WebGPU, await `sync()` after display to complete rose and Feynman label fitting.
        """
        self._fit(padding)
        return self

    def _fit(self, padding, axes=None):
        self._require_data_edit()
        with self._lock:
            self._require_open()
            if padding is not None:
                padding = number(padding, "padding")
                if padding < 0:
                    raise ValueError("padding must be non-negative")
            state = self.get_settings()
            kind = _family(state)
            changed_layer = axes is not None and axes._activate_in(state)
            if kind:
                state[kind]['decorations']['data_area'] = None
                if kind in ('boxplot', 'radar'):
                    state[kind]['value_range'] = None
                self.apply_settings(state)
                return
            if changed_layer:
                self.apply_settings(state)
            if padding is None:
                series = state['series']
                padding = 0.0 if series and all(
                    any(kind in s['render_type'] for kind in ('Heatmap', 'Contour', 'HeatmapContour'))
                    for s in series
                ) else 0.05
            base_revision = self.revision
            fit = self._native.fit if axes is None else self._native.fit_active
            fit(padding)
            if self.revision != base_revision:
                self._changed()
            if self.backend == 'webgpu':
                # Only layer membership and chart kinds are needed here.
                # Fitting changes ranges, not those bindings.
                self._queue_renderer_fit(
                    state, base_revision, None if axes is None else axes.subplot_id,
                    diagram_padding=padding,
                )

    def widget(self, *, backend=None, auto_prepare=True):
        """Create a browser view; auto_prepare=False defers GPU initialization.

        Display the returned widget, then await prepare_async(). Repeated calls
        reuse the same widget and its original auto_prepare choice.
        """
        self._require_open()
        if backend not in (None, "webgpu", "png"):
            raise ValueError("widget backend must be webgpu or png")
        if not isinstance(auto_prepare, bool):
            raise ValueError("auto_prepare must be a boolean")
        if backend == "png":
            if self.backend != "native":
                raise RuntimeError("PNG fallback requires a native kernel GPU")
            from .widget import PNGFigureWidget
            widget = PNGFigureWidget(self)
        else:
            if self.backend != "webgpu":
                raise RuntimeError("Create Figure(backend='webgpu') for browser rendering, or explicitly use widget(backend='png') for kernel PNG fallback")
            from .widget import FigureWidget
            existing = next((w for w in self._widgets if isinstance(w, FigureWidget)), None)
            if existing is not None:
                return existing
            widget = FigureWidget(self, auto_prepare=auto_prepare)
        self._widgets.add(widget)
        return widget

    def prepare(self):
        """Prewarm native GPU pipelines and execute the current document once.

        This explicit operation releases the GIL, performs one completed RGBA
        readback, and does not encode PNG. Preparation is specific to this GPU,
        renderer and target format; future surface/format changes may compile.
        """
        if self.backend != "native":
            raise RuntimeError("Browser GPU preparation is asynchronous: await fig.prepare_async()")
        with self._lock:
            self._require_open()
            return json.loads(self._native.prepare_json())

    async def prepare_async(self, *, timeout=180, full=False):
        """Prepare a mounted browser GPU, or call native prepare().

        By default, WebGPU waits for the current chart's completed frame.
        Use ``full=True`` to also warm the renderer's resident Cartesian pipeline
        groups before switching chart types or styles. The report identifies
        the effective ``prewarm_scope`` and includes deferred initialization and
        upload in ``elapsed_ms``. Native always uses its existing ``prepare()``.
        """
        timeout = _timeout(timeout)
        if not isinstance(full, bool):
            raise ValueError("full must be a boolean")
        if self.backend == "native":
            return self.prepare()
        with self._lock:
            self._require_open()
        return await self.widget().request("prepare", timeout=timeout, full=full)

    async def sync(self, *, timeout=30):
        """Await pending browser edits; settings getters return accepted revisions."""
        timeout = _timeout(timeout)
        if self.backend == "webgpu":
            await self.widget().request("barrier", timeout=timeout)
        return self.get_settings()

    async def save_project_async(self, file, *, timeout=30):
        """Save a project, reading data from the live Jupyter widget if needed."""
        from ._project import save_project_async
        await save_project_async(self, file, _timeout(timeout))

    async def to_code_async(self, variable="fig", *, mode='api', compact=True, timeout=30):
        """Export code after browser edits, including live data in standalone mode."""
        timeout = _timeout(timeout)
        if mode == 'standalone':
            if type(compact) is not bool:
                raise ValueError('compact must be boolean')
            from ._project import standalone_code_async
            return await standalone_code_async(self, variable, timeout)
        if self.backend == 'webgpu' and any(w._clients for w in self._widgets):
            await self.sync(timeout=timeout)
        return self.to_code(variable, mode=mode, compact=compact)

    async def to_png_async(self, *, scale=1.0, timeout=60):
        timeout = _timeout(timeout)
        if self.backend == "native":
            return self.to_png(scale=scale)
        return await self.widget().request("export", scale=float(scale), timeout=timeout)

    async def export_async(self, format='png', *, scale=1.0, transparent=False, timeout=60):
        """Return an export after flushing pending browser edits."""
        if self.backend == 'native':
            return self.export(format, scale=scale, transparent=transparent)
        format, scale = _export_options(format, scale, transparent)
        data = await self.widget().request(
            'export', format=format, scale=scale, transparent=transparent, timeout=_timeout(timeout)
        )
        return data.decode('utf-8') if format == 'svg' else data

    async def savefig_async(self, filename, *, dpi=None, scale=None, format=None,
                            transparent=False, bbox_inches=None, timeout=60):
        """Asynchronous savefig with the same sizing, transparency and stream options."""
        format, scale = self._save_options(filename, dpi, scale, format, bbox_inches)
        data = await self.export_async(format, scale=scale, transparent=transparent, timeout=timeout)
        _write_export(filename, format, data)

    def _repr_mimebundle_(self, **kwargs):
        if self.backend=='native':
            return {"image/png": self.to_png()}
        # Keep a live widget referenced; Jupyter displays the model once per output.
        return self.widget()._repr_mimebundle_(**kwargs)

    def show(self, *, block=True):
        self._require_data_edit()
        from .desktop import show
        return show(self, block=block)

    def close(self):
        self._require_data_edit()
        with self._lock:
            for widget in list(self._widgets):
                widget.close()
            for window in list(self._windows):
                window.close()
            self._windows.clear()
            if threading.current_thread() is threading.main_thread() and self.backend == "native":
                from .desktop import poll_events
                poll_events()
            self._native = None
            pyplot = sys.modules.get(f'{__package__}.pyplot')
            if pyplot is not None:
                pyplot._figures.pop(id(self), None)
            if self.backend == "native":
                from ._native import collect_gpu
                collect_gpu()

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()


def _axis_key(side):
    try:
        return {"bottom": "bottom_x", "top": "top_x", "left": "left_y", "right": "right_y"}[side]
    except KeyError:
        raise ValueError(f"unknown axis side: {side}") from None


def _merge_radial_node(node, patch, *, replay):
    if "value" in patch:
        raise ValueError("use apply_settings to change hierarchy data")
    changes = dict(patch)
    children = changes.pop("children", None)
    _merge(node, changes)
    if replay and "text" not in changes:
        node.pop("text", None)
    elif "text" in changes and "text_generated" not in changes:
        node.pop("text_generated", None)
    # A missing child list means a leaf in an exported recipe, but a
    # partial edit such as changing one parent's color leaves its tree alone.
    if children is not None or replay:
        resident = node.get("children", ())
        children = () if children is None else children
        if len(children) != len(resident):
            raise ValueError("radial style replay requires the same hierarchy")
        for child, update in zip(resident, children):
            _merge_radial_node(child, update, replay=replay)


def _merge(base, patch):
    if not isinstance(base, dict):
        base = {}
    for key, value in patch.items():
        prior = base.get(key, {})
        if (
            key == "format"
            and isinstance(value, dict)
            and isinstance(prior, dict)
            and len(value) == len(prior) == 1
            and prior.keys().isdisjoint(value)
        ):
            # A label format holds a single externally tagged variant.
            prior = {}
        base[key] = _merge(prior, value) if isinstance(value, dict) else copy.deepcopy(value)
    return base


def _diff(base, value):
    result = {}
    for key, current in value.items():
        if key not in base or base[key] != current:
            if isinstance(current, dict) and isinstance(base.get(key), dict):
                result[key] = _diff(base[key], current)
            else:
                result[key] = copy.deepcopy(current)
    return result


class _CodeExpression:
    def __init__(self, expression):
        self.expression = expression

    def __repr__(self):
        return self.expression


def _code_tree(value, segments_function="text_segments"):
    if isinstance(value, dict):
        result = {}
        for key, current in value.items():
            if key == "segments" and isinstance(current, list):
                text = _segments_text(current)
                if text is not None:
                    result[key] = _CodeExpression(f"{segments_function}({text!r})")
                    continue
                # Consecutive equal styles are readable runs, not a dictionary
                # for every glyph. Fall back to raw values unless reconstruction
                # is exact, including renderer-specific legend rule fields.
                runs = []
                for segment in current:
                    style = {k: v for k, v in segment.items() if k != 'text'}
                    if runs and runs[-1][0] == style:
                        runs[-1][1].append(segment)
                    else:
                        runs.append((style, [segment]))
                expressions = []
                for style, segments in runs:
                    plain = ''.join(s['text'] for s in segments)
                    base = _segments(plain)
                    overrides = {k: v for k, v in style.items() if any(s.get(k) != v for s in base)}
                    rebuilt = [dict(s, **overrides) for s in base]
                    allowed = {'bold', 'italic', 'underline', 'superscript', 'subscript', 'greek',
                               'color', 'font_size', 'field_em', 'rule', 'rule_dash',
                               'rule_thickness_em', 'rule_band', 'series_id'}
                    if rebuilt != segments or set(overrides) - allowed:
                        break
                    args = ', '.join(f'{k}={v!r}' for k, v in overrides.items())
                    expressions.append(f"{segments_function}({plain!r}" + (f', {args}' if args else '') + ')')
                else:
                    result[key] = _CodeExpression(' + '.join(expressions))
                    continue
            result[key] = _code_tree(current, segments_function)
        return result
    if isinstance(value, list):
        return [_code_tree(v, segments_function) for v in value]
    return value


def text_segments(text, **style):
    """Build renderer RichSegment values for ``text``.

    Unicode superscript/subscript characters such as ``"10⁻³"`` become
    superscript/subscript segments, exactly as the renderer maps them.
    Optional renderer segment fields (bold, italic, color, font_size, etc.) apply
    to the whole run. Text remains ordinary Python, including Unicode/newlines.
    """
    allowed = {'bold', 'italic', 'underline', 'superscript', 'subscript', 'greek',
               'color', 'font_size', 'field_em', 'rule', 'rule_dash',
               'rule_thickness_em', 'rule_band', 'series_id'}
    if set(style) - allowed:
        raise ValueError('unknown rich-text segment style')
    return [dict(segment, **copy.deepcopy(style)) for segment in _segments(text)]


def _colormap(value):
    from collections.abc import Mapping
    from ._color_scale import color_palettes

    if isinstance(value, str):
        names = {
            "viridis": "Viridis", "magma": "Magma", "turbo": "Turbo",
            "gray": "GrayScale", "grey": "GrayScale", "grayscale": "GrayScale",
            "rdbu": "RdBu",
        }
        name = value.lower()
        if name in names:
            return names[name]
        if name == "blues":
            value = ("#f7fbff", "#deebf7", "#c6dbef", "#9ecae1", "#6baed6",
                     "#4292c6", "#2171b5", "#08519c", "#08306b")
        else:
            value = color_palettes().get("balanced" if name == "tab10" else name, value)
    if isinstance(value, str) or callable(value):
        try:
            from matplotlib import colormaps
            from matplotlib.colors import Colormap
        except ImportError:
            colormaps = None
        if isinstance(value, str):
            if colormaps is None or value not in colormaps:
                raise ValueError(
                    f"unknown colormap {value!r}; use a Figgy preset, a color sequence, or an installed Matplotlib colormap"
                )
            value = colormaps[value]
        if colormaps is not None and isinstance(value, Colormap):
            value = value(np.linspace(0, 1, 256))
    if isinstance(value, Mapping):
        custom = value.get("Custom")
        value = custom.get("stops") if isinstance(custom, Mapping) else None
    try:
        stops = [_color(tuple(stop[k] for k in "rgba") if isinstance(stop, Mapping) else stop)
                 for stop in value]
    except (KeyError, TypeError, ValueError) as exc:
        raise ValueError("a custom cmap needs a sequence of RGB(A) colors") from exc
    if len(stops) < 2:
        raise ValueError("a custom cmap needs at least two color stops")
    return {"Custom": {"stops": stops}}


def _material(value):
    names = {"flat": "Flat", "matte": "Matte", "ceramic": "Ceramic",
             "brushed_metal": "BrushedMetal", "paper": "Paper", "wood": "Wood",
             "satin_metal": "SatinMetal", "toon": "Toon", "enamel": "Enamel",
             "hatch": "Hatch", "pearl": "Pearl"}
    if not isinstance(value, str) or value.lower().replace("-", "_") not in names:
        raise ValueError("unknown radial material; choose " + ", ".join(names))
    return names[value.lower().replace("-", "_")]


class Axes(AdvancedMethods, AxesMethods, FeatureMethods, ChartMethods):
    def __init__(self, figure, panel_id='main', overlay_id=None):
        self.figure = figure
        self.subplot_id, self.overlay_id = panel_id, overlay_id
        self._artist_groups = None

    @property
    def id(self):
        return self.overlay_id or self.subplot_id

    @property
    def subplot(self):
        return self.figure.subplots[self.subplot_id]

    def _config(self, state):
        return _document.panel_config(state, self.subplot_id)

    def _overlay(self, state):
        return _document.overlay_config(state, self.subplot_id, self.overlay_id)

    def configure(self, **properties):
        state = self.figure.get_settings()
        cfg = self._config(state)
        if self.overlay_id:
            if set(properties) - {'x_axis', 'y_axis', 'link_x', 'link_y', 'legend'}:
                raise ValueError('secondary axes own x_axis, y_axis, link_x, link_y and legend')
            _merge(self._overlay(state), properties)
        else:
            if 'draw_style' in properties:
                cfg.pop('draw_style', None)
            _merge(cfg, properties)
        _document.manual_tick_patch(state,properties,self.subplot_id,self.overlay_id)
        self.figure.apply_settings(state)
        return self

    def activate(self):
        with self.figure._lock:
            state = self.figure.get_settings()
            if self._activate_in(state):
                self.figure.apply_settings(state)
        return self

    def _activate_in(self, state):
        owner = state[_family(state) or "config"]
        layer = _document.target_layer(state, self.subplot_id, self.overlay_id)
        if owner.get("active_layer", "Base") == layer:
            return False
        owner["active_layer"] = layer
        return True

    def twinx(self, *, id=None):
        """Share X and add an independent Y axis to the panel."""
        return self._twin("y", id)

    def twiny(self, *, id=None):
        """Share Y and add an independent X axis to the panel."""
        return self._twin("x", id)

    def _twin(self, independent, id, *, activate=False):
        with self.figure._lock:
            state = self.figure.get_settings()
            cfg = self._config(state)
            if cfg.get('polar') is not None or _family(state):
                raise ValueError('secondary axes require a Cartesian subplot')
            index = _document.panel_index(state, self.subplot_id)
            ids = state['identity']['panels'][index]['overlays']
            oid = _document.identifier(id or f'{self.subplot_id}/{independent}{len(ids)+2}')
            overlay = dict(y_axis=copy.deepcopy(cfg['left_y']), series=[])
            if independent == "x":
                overlay.update(x_axis=copy.deepcopy(cfg['bottom_x']), link_x=False, link_y=True)
            axis = overlay[independent + "_axis"]
            axis['line_visible'] = True
            axis['label_style']['visible'] = True
            cfg.setdefault('overlays', []).append(overlay)
            ids.append(oid)
            if activate:
                state['config']['active_layer'] = _document.target_layer(state, self.subplot_id, oid)
            _style_runtime.containers(self.figure, state, overlays=[(self.subplot_id, oid)])
            self.figure.apply_settings(state)
            return self.figure._axes_for(self.subplot_id, oid)

    def set_polar(self, **options):
        if self.overlay_id:
            raise ValueError('secondary Y axes do not support polar coordinates')
        defaults = dict(zero_angle_degrees=0., clockwise=False, angle_unit='Degrees', sector=None,
                        inner_radius_fraction=0., interpolation='Chord',
                        radial_label_angle_degrees=None, radius_labels_skipped=None)
        _merge(defaults, options)
        return self.configure(polar=defaults)

    def fit(self, padding=0.05):
        self.figure._fit(padding, axes=self)
        return self

    def _owned_series(self, state, *, include_overlays=True):
        if self.overlay_id:
            owned = set(self._overlay(state).get('series', ()))
        else:
            index = _document.panel_index(state, self.subplot_id)
            assigned = {sid for panel in state['config'].get('subplots', []) for sid in panel.get('series', [])}
            owned = set(state['config']['subplots'][index-1].get('series', [])) if index else {
                spec['series_id'] for spec in state['series'] if spec['series_id'] not in assigned}
            if not include_overlays:
                for overlay in self._config(state).get('overlays', ()):
                    owned.difference_update(overlay.get('series', ()))
        return [spec for spec in state['series'] if spec['series_id'] in owned]

    def _bounds_into(self, state, dimension, first, second):
        """Set bounds, direction and automatic ticks in a detached document."""
        from ._native import fitted_range_json

        kind = _family(state)
        if kind:
            if kind == 'categorical':
                raise NotImplementedError(
                    'categorical bars use an automatic value range and do not support manual axis limits'
                )
            value_axis = 'x' if kind == 'boxplot' and state[kind]['direction'] == 'Horizontal' else 'y'
            if kind not in ('boxplot','radar') or dimension != value_axis:
                raise ValueError(f'{kind} does not support an adjustable {dimension} value axis')
            state[kind]['value_range'] = [first, second]
            return
        state['config']['active_layer'] = _document.target_layer(state, self.subplot_id, self.overlay_id)
        state['config'] = json.loads(fitted_range_json(
            json.dumps(state['config']), dimension,
            min(first, second), max(first, second), inverted=first > second,
        ))
        # The native tick policy resolves the overlay owner and any mirrored
        # side in one pass. A 3D or ternary panel has no paired Y boundary.
        side = 'bottom_x' if dimension == 'x' else 'left_y'
        paired = len(self._axis_nodes(state, dimension)) == 2
        _document.set_tick_mode(state, self.subplot_id, self.overlay_id, side, True, paired=paired)

    def set_draw_style(self, mode="precise", **options):
        if mode not in ('precise', 'sketch', 'milkyway', 'constellation'):
            raise ValueError('draw style must be precise, sketch, milkyway or constellation')
        state = self.figure.get_settings()
        if _family(state):
            raise ValueError('bounded charts use their own material/style properties')
        cfg = self._config(state)
        cfg['draw_style'] = dict(mode=mode, **options)
        cfg['chart_title']['top_margin'] = fitted_chart_title_margin(json.dumps(cfg, allow_nan=False))
        self.figure.apply_settings(state)
        return self

    @_style_runtime.styled
    def pie(self, values, *, labels=None, colors=None, explode=None, startangle=90,
            inner_radius=None, material="flat", tilt=0, depth=0,
            labels_position="outside", label_format="name_percent", **style):
        """Create a native pie/donut using the upstream bounded radial renderer.

        Values are nonnegative with a positive sum; at most 64 slices. Material
        does not imply extrusion: choose tilt/depth explicitly for a 3D view.
        ``startangle=90`` starts at the top; slices proceed clockwise.
        """
        if 'autopct' in style:
            raise TypeError("pie() does not support autopct=. Use label_format='percent' or 'name_percent'.")
        fig = self.figure
        fig._require_data_edit()
        if len(fig.subplots) != 1 or self.overlay_id or self._config(fig.get_settings()).get('polar'):
            raise ValueError('bounded charts require a separate single-panel Figure')
        values = _array(values)
        count = values.size
        if not 1 <= count <= 64 or not np.isfinite(values).all() or (values < 0).any() or not np.isfinite(values.sum()) or values.sum() <= 0:
            raise ValueError("pie/donut needs 1..64 finite nonnegative values with a positive finite sum")
        labels = [f"Slice {i + 1}" for i in range(count)] if labels is None else list(labels)
        colors = [_COLORS[i % len(_COLORS)] for i in range(count)] if colors is None else list(colors)
        explode = [0.0] * count if explode is None else list(explode)
        if not len(labels) == len(colors) == len(explode) == count:
            raise ValueError("labels, colors and explode must match the number of values")
        placements = {"none": "None", "inside": "Inside", "outside": "Outside"}
        formats = {"name": "Name", "value": "Value", "percent": "Percent", "name_percent": "NamePercent",
                   "name_value": "NameValue", "value_percent": "ValuePercent", "name_value_percent": "NameValuePercent"}
        if labels_position not in placements or label_format not in formats:
            raise ValueError("unsupported radial label placement/format")
        from ._native import default_radial_json
        chart = json.loads(default_radial_json())
        chart.update(font_size=11 * fig.dpi / 72,
                     kind="Pie" if inner_radius is None else {"Donut": {"inner_radius": float(inner_radius)}},
                     start_angle_degrees=-float(startangle), labels=placements[labels_position],
                     label_format=formats[label_format])
        chart["style"].update(material=_material(material), tilt_degrees=float(tilt), depth=float(depth))
        _merge(chart['style'],style)
        chart["slices"] = [dict(label=str(label), value=float(value), color=_color(color),
                                explode=float(offset), style=None, labels=None, label_format=None, label_color=None)
                           for value, label, color, offset in zip(values, labels, colors, explode)]
        with fig._lock:
            fig._require_open()
            _chart_text.inherit_title(chart, self._config(fig.get_settings()))
            if fig._style_defaults is not None:
                state = fig.get_settings()
                state['radial'] = chart
                chart=_style_runtime.bounded(fig,state,'radial')['radial']
            fig._native.set_radial(json.dumps(chart, allow_nan=False))
        fig._changed()
        return RadialArtist(fig)

    @_style_runtime.styled
    def donut(self, values, *, inner_radius=0.5, **kwargs):
        """Create a donut; accepts the same labels/material/style options as pie."""
        return self.pie(values, inner_radius=inner_radius, **kwargs)

    def _add(self, x, y, render_type, label=None, id=None, extra_columns=(), config=None, bounds=None, z_column=None, *, allow_missing_values=False, calendar_x=False, log_axes=""):
        fig = self.figure
        fig._require_data_edit()
        with fig._lock:
            fig._require_open()
            document = fig.get_settings()
            local = self._config(document)
            if _family(document) is not None:
                raise ValueError("create a separate Figure for Cartesian series")
            mode = local.get("draw_style", {}).get("mode", "precise")
            if mode == "milkyway" and "Line" not in render_type:
                raise ValueError("Milkyway supports line-only series; scatter and marker lines are disabled")
            if mode == "constellation" and "ScatterLine" not in render_type:
                raise ValueError("Constellation requires line series with markers (plot(..., marker='o'))")
            sid = id if id is not None else f"series_{fig._next_series}"
            if not isinstance(sid, str) or not sid:
                raise ValueError("series ID must be a non-empty string")
            if sid in ("chart_title", "legend", "data_area", "colorbar", "colorbar_axis", "colorbar_tick_labels", "colorbar_title") or sid.startswith(("axis_", "tick_labels_")):
                raise ValueError("series ID conflicts with a renderer decoration ID")
            if any(s["series_id"] == sid for s in document["series"]):
                raise ValueError(f"duplicate series ID: {sid}")
            names = (f"{sid}/x", f"{sid}/y")
            if config is not None:
                local.clear()
                local.update(copy.deepcopy(config))
            if log_axes:
                if calendar_x and "x" in log_axes:
                    raise ValueError("a logarithmic x axis requires numeric coordinates")
                if any(local.get(key) is not None for key in ("polar", "ternary", "parallel", "view_3d")):
                    raise ValueError("logarithmic line helpers require a 2D Cartesian panel")
                # Supply valid initial axes in the same transaction as the
                # series. The renderer fits the actual positive data on add.
                for axis in log_axes:
                    self._scale_nodes(self._axis_nodes(document, axis), "Logarithmic", (1., 10.))
            if calendar_x:
                from .ticker import _calendar_axis
                _calendar_axis(self._axis_node(document, 'x'))
            index = _document.panel_index(document, self.subplot_id)
            layer = _document.target_layer(document, self.subplot_id, self.overlay_id)
            update_config = (index or self.overlay_id or config is not None or calendar_x
                             or log_axes or fig._style_defaults is not None
                             or document['config'].get('active_layer', 'Base') != layer)
            document['config']['active_layer'] = layer
            if index:
                document['config']['subplots'][index-1].setdefault('series', []).append(sid)
            if self.overlay_id:
                self._overlay(document).setdefault('series', []).append(sid)
            _document.validate_features(dict(document, series=[*document['series'], dict(series_id=sid,x_column=names[0],y_column=names[1],render_type=render_type)]))
            uploaded = []
            spec = {"series_id": sid, "label": None, "x_column": names[0], "y_column": names[1], "render_type": render_type}
            if label is not None:
                rich = copy.deepcopy(local["legend"]["content"])
                rich["segments"] = _segments(label, dpi=fig.dpi)
                spec["label"] = rich
            if z_column is not None:
                spec["z_column"] = z_column
            spec, = _style_runtime.series_batch(fig, document, [spec], self.subplot_id)
            try:
                for name, array in [(names[0], x), (names[1], y), *extra_columns]:
                    if allow_missing_values and name not in names:
                        fig._native.upload_column(name, array, allow_missing=True)
                    else:
                        fig._native.upload_column(name, array)
                    uploaded.append(name)
                fig._native.add_series_fitted(
                    json.dumps(spec, allow_nan=False),
                    json.dumps(document["config"], allow_nan=False) if update_config else None,
                    bounds,
                )
            except Exception:
                for name in reversed(uploaded):
                    fig._native.remove_column(name)
                raise
            fig._next_series += 1
            _style_runtime._mark_used(fig)
        fig._changed()
        return fig._artist_for(spec)

    def _add_fill_pair(self, x, lower, upper, line, label, sid, *, calendar_x=False):
        self.figure._require_data_edit()
        fig = self.figure
        with fig._lock:
            state = fig.get_settings()
            if _family(state):
                raise ValueError('fills require coordinate series')
            ids = {spec['series_id'] for spec in state['series']}
            if sid in ids or sid+'/lower' in ids:
                raise ValueError('duplicate fill series ID')
            if calendar_x:
                from .ticker import _calendar_axis
                _calendar_axis(self._axis_node(state, 'x'))
            names = [sid+'/x', sid+'/lower/y', sid+'/y']
            lower_style = dict(line_color=copy.deepcopy(line['line_color']), line_width=0., line_style='Solid',
                               interpolation=line['interpolation'])
            line = dict(line, fill={'ToSeries': sid+'/lower'})
            rich = None
            if label is not None:
                rich = copy.deepcopy(self._config(state)['legend']['content'])
                rich['segments'] = _segments(label, dpi=fig.dpi)
            specs = [dict(series_id=sid+'/lower', label=None, x_column=names[0], y_column=names[1],
                          render_type={'Line': dict(line=lower_style)}),
                     dict(series_id=sid, label=rich, x_column=names[0], y_column=names[2],
                          render_type={'Line': dict(line=line)})]
            index = _document.panel_index(state, self.subplot_id)
            for spec in specs:
                if index:
                    state['config']['subplots'][index-1].setdefault('series', []).append(spec['series_id'])
                if self.overlay_id:
                    self._overlay(state).setdefault('series', []).append(spec['series_id'])
            state['config']['active_layer'] = _document.target_layer(state, self.subplot_id, self.overlay_id)
            specs = _style_runtime.series_batch(fig, state, specs, self.subplot_id, shared_style=True)
            uploaded = []
            try:
                for name, values in zip(names, (x, lower, upper)):
                    if name == names[0]:
                        fig._native.upload_column(name, values)
                    else:
                        fig._native.upload_column(name, values, allow_missing=True)
                    uploaded.append(name)
                fig._native.add_series_batch(json.dumps(specs, allow_nan=False), json.dumps(state['config'], allow_nan=False))
            except Exception:
                for name in reversed(uploaded):
                    fig._native.remove_column(name)
                raise
            fig._next_series += 2
            _style_runtime._mark_used(fig)
        fig._changed()
        return fig._artist_for(specs[-1])

    @_style_runtime.styled
    def plot(self, x, y=None, fmt=None, *, color=None, linewidth=1.5, linestyle=None, marker=None, markersize=4, label=None, id=None, interpolation="Linear", fill=None, fill_color=None, **kwargs):
        """Plot a line or a line with markers from equal-length arrays.

        Pass (x, y, z) for a 3D line with the same stroke and marker options.
        With y omitted, use sample indices for X. linewidth/markersize are in
        points; label adds a legend entry and id is a stable edit target.
        Date, datetime and ISO-8601 X values use a timestamp axis in UTC seconds.
        Returns a one-item list of Artist handles. Use legend(loc='upper left')
        for placement and Figure.update('axis_bottom', major_spacing=...) for
        regular ticks. This is a plotting subset, not the full matplotlib API.
        """
        return self._plot_line(
            "", x, y, fmt, color=color, linewidth=linewidth, linestyle=linestyle,
            marker=marker, markersize=markersize, label=label, id=id,
            interpolation=interpolation, fill=fill, fill_color=fill_color, **kwargs,
        )

    @_style_runtime.styled
    def semilogx(self, x, y=None, fmt=None, **kwargs):
        """Plot a line with a base-10 logarithmic X axis. Accepts plot styles."""
        return self._plot_line("x", x, y, fmt, **kwargs)

    @_style_runtime.styled
    def semilogy(self, x, y=None, fmt=None, **kwargs):
        """Plot a line with a base-10 logarithmic Y axis. Accepts plot styles."""
        return self._plot_line("y", x, y, fmt, **kwargs)

    @_style_runtime.styled
    def loglog(self, x, y=None, fmt=None, **kwargs):
        """Plot a line with base-10 logarithmic axes. Accepts plot styles."""
        return self._plot_line("xy", x, y, fmt, **kwargs)

    def _plot_line(self, log_axes, x, y, fmt, *, color=None, linewidth=1.5,
                   linestyle=None, marker=None, markersize=4, label=None, id=None,
                   interpolation="Linear", fill=None, fill_color=None, **kwargs):
        method = {"": "plot", "x": "semilogx", "y": "semilogy", "xy": "loglog"}[log_axes]
        unknown = kwargs.keys() - {"lw", "ls", "ms", "c", "alpha", "drawstyle", "gid"}
        if unknown:
            raise TypeError(f"{method}() does not support " + ", ".join(sorted(unknown)))
        linewidth = kwargs.get("lw", linewidth)
        linestyle = kwargs.get("ls", linestyle)
        markersize = kwargs.get("ms", markersize)
        color = kwargs.get("c", color)
        if "gid" in kwargs:
            if id is not None:
                raise TypeError("supply id or gid, not both")
            id = kwargs["gid"]
        if "drawstyle" in kwargs:
            modes = {"default": "Linear", "steps-pre": "StepPre", "steps-post": "StepPost", "steps-mid": "StepMid"}
            if kwargs["drawstyle"] not in modes:
                raise ValueError(f"{method}() received an unsupported drawstyle")
            interpolation = modes[kwargs["drawstyle"]]
        alpha = alpha_value(kwargs.get("alpha"), method)
        z = None
        if y is not None and fmt is not None and not isinstance(fmt, str):
            if log_axes:
                raise TypeError(f"{method}() expects (x, y[, fmt]) or (y[, fmt])")
            if interpolation != "Linear" or fill is not None or fill_color is not None:
                raise ValueError("plot() supports only linear interpolation without fills in 3D")
            z, fmt = _array(fmt), None
            if color is None:
                color = "blue"
        if isinstance(y, str):
            if fmt is not None:
                raise ValueError("format string was provided twice")
            fmt, y = y, None
        if fmt is not None:
            parsed = _line_format(fmt, method)
            if color is None:
                color = parsed.get("color")
            if marker is None:
                marker = parsed.get("marker")
            if linestyle is None:
                linestyle = parsed.get("linestyle", "none" if "marker" in parsed else "-")
        if linestyle is None:
            linestyle = "-"
        marker_only_format = isinstance(linestyle, str) and linestyle.strip().lower() in ("", "none")
        if marker_only_format and marker is None:
            raise ValueError(f"{method}() needs a marker when the line is hidden")
        calendar_x = False
        if z is not None:
            x, y = _array(x), _array(y)
            if not x.size == y.size == z.size:
                raise ValueError("3D coordinates must be nonempty and aligned")
        elif y is None:
            y = _array(x)
            x = np.arange(y.size, dtype=np.float32 if y.dtype == np.float32 and y.size <= 2**24 else np.float64)
        else:
            from .ticker import _calendar_seconds
            dates = _calendar_seconds(x)
            calendar_x = dates is not None
            x, y = (dates if calendar_x else _array(x)), _array(y)
        if x.size != y.size:
            raise ValueError("x and y must have the same length")
        color = _color(color if color is not None else _COLORS[self.figure._next_series % len(_COLORS)])
        if alpha is not None:
            color["a"] = alpha
        linewidth, markersize = float(linewidth), float(markersize)
        if not all(math.isfinite(v) and v >= 0 for v in (linewidth, markersize)):
            raise ValueError("line and marker sizes must be nonnegative and finite")
        # Python API uses points; renderer uses pixel widths and marker radii.
        line = {"line_style": "Solid" if marker_only_format else stroke_pattern(linestyle), "line_color": color, "line_width": float(linewidth) * self.figure.dpi / 72}
        if interpolation not in ('Linear', 'StepPre', 'StepPost', 'StepMid'):
            raise ValueError('unsupported line interpolation')
        line['interpolation'] = interpolation
        if fill is not None:
            line['fill'] = {'ToBaseline': float(fill)}
            line['fill_color'] = _color(fill_color) if fill_color is not None else copy.deepcopy(color)
        style = {"Line": {"line": line}}
        if marker is not None:
            scatter = {
                "point_color": color,
                "point_shape": point_shape(marker, method),
                "point_size": markersize * self.figure.dpi / (288 if marker == "." else 144),
            }
            style = {"Scatter": {"scatter": scatter}} if marker_only_format else {"ScatterLine": {"line": line, "scatter": scatter}}
        if z is not None:
            sid = self._sid(id)
            name = f"{sid}/z"
            return [self._add(x, y, style, label, sid, [(name, z)],
                              config=self._projection_config("3d"), z_column=name)]
        return [self._add(x, y, style, label, id, calendar_x=calendar_x, log_axes=log_axes)]

    @_style_runtime.styled
    def scatter(self, x, y, z=None, *, s=16, color=None, c=None, cmap='viridis', vmin=None, vmax=None,
                size_domain=None, size_range=None, size_scale='area', marker="o", alpha=None, label=None, id=None):
        """Plot numeric X/Y points; return an Artist with a stable id.

        Scalar and array s are marker areas in points squared. Explicit
        size_domain/size_range opt into Figgy's data-driven size mapping
        extension (diameters in points), using area or radius scale.
        color fixes the marker color; numeric c maps through cmap/vmin/vmax and
        creates a shared color scale. label adds a legend entry. set_xlim/ylim
        choose automatic ticks; Figure.update('axis_bottom', major_spacing=...)
        sets regular spacing. Arbitrary set_xticks/set_yticks are not provided.
        """
        from ._color_scale import colorbar
        x, y = _array(x), _array(y)
        if x.size != y.size or not x.size:
            raise ValueError('scatter requires equal nonempty x/y vectors')
        explicit_colors=None
        if c is not None:
            if color is not None:
                raise ValueError('supply color or c, not both')
            if isinstance(c, str):
                color, c = c, None
            else:
                colors=np.asarray(c)
                if colors.dtype.kind in 'US' or (colors.ndim==2 and colors.shape[1] in (3,4)):
                    explicit_colors=[_color(v) for v in c]
                    if len(explicit_colors) not in (1, x.size):
                        raise ValueError('explicit colors must have one color or one per point')
                    color=tuple(explicit_colors[0][k] for k in 'rgba')
                    c=None
        alpha = alpha_value(alpha, "scatter")
        if alpha is not None and c is not None:
            raise NotImplementedError("independent scalar-mapped scatter opacity requires renderer support")
        if np.isscalar(s) and (not math.isfinite(float(s)) or float(s) < 0):
            raise ValueError('s must be nonnegative and finite')
        sid = id if id is not None else f'series_{self.figure._next_series}'
        cfg = self._projection_config('3d') if z is not None else copy.deepcopy(self._config(self.figure.get_settings()))
        style = dict(point_color=_color(color if color is not None else _COLORS[self.figure._next_series % len(_COLORS)]),
                     point_shape=point_shape(marker, "scatter"), point_size=math.sqrt(float(s))*self.figure.dpi/144 if np.isscalar(s) else 4.)
        columns = []
        if alpha is not None:
            style['point_color']['a'] = float(alpha)
        if explicit_colors is not None and len(explicit_colors)>1:
            if alpha is not None:
                for value in explicit_colors:
                    value['a'] = float(alpha)
            style['point_style_overrides']=[dict(index=i,point_color=value) for i,value in enumerate(explicit_colors)]
        if c is not None:
            values = _array(c)
            if values.size != x.size:
                raise ValueError('scatter color values must match x/y')
            colorbar(cfg, values, cmap, vmin, vmax)
            columns.append((f'{sid}/color', values))
            style['point_color_map'] = dict(column=f'{sid}/color')
        if not np.isscalar(s):
            values = _array(s)
            if values.size != x.size or not np.isfinite(values).all() or (values<0).any():
                raise ValueError('scatter size values must be nonnegative, finite and match x/y')
            direct_area=size_domain is None and size_range is None and size_scale=='area'
            if direct_area:
                low,high=0.,max(1.,float(values.max()))
                size_range=(0.,math.sqrt(high))
            else:
                low, high = (float(values.min()), float(values.max())) if size_domain is None else map(float, size_domain)
                size_range=(2.,12.) if size_range is None else size_range
            if low == high and size_domain is None:
                high = low+max(1., abs(low)*0.01)
            if not math.isfinite(low) or not math.isfinite(high) or low >= high:
                raise ValueError('size_domain must be finite and increasing')
            if len(size_range) != 2 or any(not math.isfinite(float(v)) or v < 0 for v in size_range) or size_range[0] > size_range[1]:
                raise ValueError('size_range must contain two ordered nonnegative finite diameters')
            if size_scale not in ('area', 'radius'):
                raise ValueError('size_scale must be area or radius')
            columns.append((f'{sid}/size', values))
            style['point_size_map'] = dict(column=f'{sid}/size', domain_min=low, domain_max=high,
                min_px=float(size_range[0])*self.figure.dpi/144, max_px=float(size_range[1])*self.figure.dpi/144,
                scale=size_scale.title())
        if z is not None:
            z=_array(z)
            if z.size != x.size:
                raise ValueError('z must match x/y')
            columns.append((f'{sid}/z',z))
        return self._add(x, y, {'Scatter': dict(scatter=style)}, label, sid, extra_columns=columns, config=cfg,z_column=f'{sid}/z' if z is not None else None)

    @_style_runtime.styled
    def imshow(self, z, *, extent=None, origin="upper", cmap="viridis", vmin=None, vmax=None,
               interpolation="nearest", xlabels=None, ylabels=None, id=None):
        """Draw a numeric matrix (at least 2x2) and its shared color scale.

        extent=(xmin,xmax,ymin,ymax) gives increasing cell-edge bounds; the default
        is half a cell outside the sample indices. origin='upper' inverts Y;
        'lower' leaves it increasing. interpolation is nearest or bilinear.
        xlabels and ylabels name scalar matrix columns and rows. A labelled
        dimension uses the default cell-index coordinates.
        Existing color-scale styling is preserved; explicit cmap replaces its
        map. Returns the matrix Artist, editable by id with Figure.update.
        """
        z = np.asanyarray(z)
        if z.ndim == 3:
            if xlabels is not None or ylabels is not None:
                raise ValueError("xlabels and ylabels require a scalar matrix")
            return self.imshow_rgb(z,extent=extent,origin=origin,interpolation=interpolation,id=id)
        z = _numeric_array(z)
        if z.ndim != 2 or min(z.shape) < 2 or z.dtype.kind not in "fiu":
            raise ValueError("imshow expects a numeric matrix with at least 2 rows and columns")
        if origin not in ("upper", "lower") or interpolation not in ("nearest", "bilinear"):
            raise ValueError("origin must be upper/lower and interpolation nearest/bilinear")
        h, w = z.shape
        index_extent = (-0.5, w - 0.5, -0.5, h - 0.5)
        ext = index_extent if extent is None else tuple(map(float, extent))
        if len(ext) != 4 or not all(math.isfinite(v) for v in ext) or ext[0] >= ext[1] or ext[2] >= ext[3]:
            raise ValueError("extent requires increasing finite x/y bounds")
        x = np.linspace(ext[0], ext[1], w + 1)
        y = np.linspace(ext[2], ext[3], h + 1)
        sid = id if id is not None else f"series_{self.figure._next_series}"
        columns = [(f"{sid}/z/{i}", _array(row)) for i, row in enumerate(z)]
        style = {"Heatmap": {"matrix": {"columns": [n for n, _ in columns], "orientation": "ColumnsAreY", "grid_layout": "Edges"},
                              "fill": {"mode": "Continuous", "shading": "Flat" if interpolation == "nearest" else "Interpolated", "opacity": 1.0}}}
        from ._validation import finite_range
        limits = finite_range(z)
        if limits is None:
            raise ValueError("matrix has no finite values")
        low = limits[0] if vmin is None else float(vmin)
        high = limits[1] if vmax is None else float(vmax)
        if low == high:
            high = low + 1
        if not math.isfinite(low) or not math.isfinite(high) or low >= high:
            raise ValueError("vmin and vmax must be finite and increasing")
        from ._color_scale import _set_colorbar
        with self.figure._lock:
            state = self.figure.get_settings()
            config = self._config(state)
            _set_colorbar(config,cmap,low,high)
            for labels, count, key, start in (
                (xlabels, w, "bottom_x", 0),
                (ylabels, h, "left_y", 2),
            ):
                if labels is None:
                    continue
                if self.overlay_id:
                    raise ValueError("matrix labels require primary axes")
                if ext[start:start+2] != index_extent[start:start+2]:
                    raise ValueError("labelled matrix dimensions require the default cell-index extent")
                categories = [dict(id=f"category_{i}", label=_chart_text.category_label(label))
                              for i, label in enumerate(labels)]
                if len(categories) != count:
                    raise ValueError("matrix labels must match the number of cells")
                primary = config[key]
                existing = primary.get("categories")
                if self._owned_series(state) and existing != categories:
                    raise ValueError("matrix labels must match the existing categorical axis")
                primary["categories"] = categories
            for key in ("left_y", "right_y"):
                config[key]["inverted"] = origin == "upper"
            return self._add(x, y, style, id=id, extra_columns=columns, config=config, bounds=ext,
                             allow_missing_values=True)

    def set_title(self, text, **kwargs):
        """Set the chart title, including newlines; keep other title styles.

        Options: fontsize (points), color, font, align, visible. Bounded charts
        support up to 512 rich characters / eight lines, independently of their
        category and value labels. Text set before construction is preserved.
        """
        return self._set_label('title', text, kwargs)

    def set_xlabel(self, text, **kwargs):
        """Name the horizontal axis, before or after adding the first chart.

        For horizontal bars/boxes this is the value axis. Bounded axis names are
        single-line and share the model's label font; Cartesian titles also
        accept fontsize, color and font. Use Figure.update for exact styling.
        """
        return self._set_label('xlabel', text, kwargs)

    def set_ylabel(self, text, **kwargs):
        """Name the vertical axis (the category axis on horizontal bars/boxes).

        The name survives first-chart construction. Bounded axis names are
        single-line and share label typography; Cartesian titles support
        fontsize, color and font. On twinx this edits only the overlay's title.
        """
        return self._set_label('ylabel', text, kwargs)

    def _set_label(self, role, text, properties):
        properties = dict(properties)
        # Legacy Figgy aliases remain accepted; ordinary calls use Matplotlib names.
        for old, new in [('font','fontfamily'), ('align','multialignment')]:
            if old in properties:
                properties[new] = properties.pop(old)
        offset = properties.pop('offset', None)
        handle = Text(self, role)
        with self.figure.batch_update():
            if _family(self.figure.get_settings()) and role != 'title':
                allowed = {'fontsize','fontfamily'}
                if set(properties)-allowed:
                    raise NotImplementedError('bounded axis labels share chart typography')
                legacy = {'font' if k=='fontfamily' else k:v for k,v in properties.items()}
                self.figure.update('axis_title_bottom' if role=='xlabel' else 'axis_title_left', _axes=self, text=text, **legacy)
            else:
                if role in ('xlabel', 'ylabel') and text:
                    properties.setdefault('visible', True)
                handle.set(text=text, **properties)
            if offset is not None:
                # Existing offset= uses pixels; the new Text.set_offset uses points.
                handle.set_offset(tuple(float(v)*72/self.figure.dpi for v in offset))
        return handle

    @staticmethod
    def _scale_nodes(nodes, scale, bounds):
        from ._native import scale_axes_json

        updated = json.loads(scale_axes_json(json.dumps(nodes), scale, bounds))
        for node, replacement in zip(nodes, updated):
            node.update(replacement)

    def _set_scale(self, axis, scale):
        scales = {"linear": "Linear", "log": "Logarithmic"}
        if scale not in scales:
            raise ValueError("scale must be 'linear' or 'log'")
        with self.figure._lock:
            state = self.figure.get_settings()
            if _family(state):
                raise ValueError("bounded charts have no Cartesian axes. Use their chart properties or data selection")
            nodes = self._axis_nodes(state, axis)
            bounds = None
            if scale == "log" and any(node["min"] <= 0 for node in nodes):
                layer = _document.target_layer(state, self.subplot_id, self.overlay_id)
                bounds = self.figure._native.log_bounds_at("height" if axis == "z" else axis, json.dumps(layer))
            self._scale_nodes(nodes, scales[scale], bounds)
            self.figure.apply_settings(state)

    def set_xscale(self, scale):
        """Choose linear/log scaling; fit positive data if current limits cross zero."""
        return self._set_scale("x", scale)

    def set_yscale(self, scale):
        """Choose linear/log scaling; fit positive data if current limits cross zero."""
        return self._set_scale("y", scale)

    def set_zscale(self, scale):
        """Choose linear/log scaling for the height axis of a 3D chart."""
        return self._set_scale("z", scale)

    def get_xscale(self):
        return self._scale_name("x")

    def get_yscale(self):
        return self._scale_name("y")

    def get_zscale(self):
        """Return the current scale of the 3D chart's height axis."""
        return self._scale_name("z")

    def _scale_name(self, axis):
        self.figure._require_cartesian()
        scale = self._axis_node(self.figure.get_settings(), axis)["scale"]
        return "probability" if isinstance(scale, dict) else {"Linear": "linear", "Logarithmic": "log"}[scale]

    def set_xlim(self, left=None, right=None, *, emit=True, auto=False, xmin=None, xmax=None):
        """Set both X bounds and derive ticks/labels for the new range.

        A timestamp axis also accepts dates, datetimes and ISO-8601 strings.
        Use ``set_xlim_without_tick_auto`` or an SSOT config patch to keep
        existing tick and label settings.
        """
        if auto:
            raise NotImplementedError('use fit() to recompute limits from resident data')
        return self._limits('x',left,right,xmin,xmax)

    def set_ylim(self, bottom=None, top=None, *, emit=True, auto=False, ymin=None, ymax=None):
        """Set both Y bounds and derive ticks/labels, as ``set_xlim`` does."""
        if auto:
            raise NotImplementedError('use fit() to recompute limits from resident data')
        return self._limits('y',bottom,top,ymin,ymax)

    def _set_lim_keeping_ticks(self, dimension, low, high):
        low, high = float(low), float(high)
        if not math.isfinite(low) or not math.isfinite(high) or low >= high:
            raise ValueError("range must be finite and increasing")
        with self.figure._lock:
            state = self.figure.get_settings()
            self.figure._require_cartesian(state)
            for axis in self._axis_nodes(state, dimension):
                axis["min"], axis["max"] = low, high
            self.figure.apply_settings(state)
        return (low, high)

    def set_xlim_without_tick_auto(self, left, right):
        """Set the x range only; tick spacing and labels stay as configured.

        ``set_xlim`` re-derives readable ticks for the new range. Use this when
        the tick settings were chosen explicitly and must be kept. This edits
        the SSOT bounds without locking future fits: adding a series or calling
        ``Figure.fit`` still derives bounds and ticks again.
        """
        return self._set_lim_keeping_ticks("x", left, right)

    def set_ylim_without_tick_auto(self, bottom, top):
        """Set the y range only; tick spacing and labels stay as configured.

        Like ``set_xlim_without_tick_auto``, this does not lock future fits.
        """
        return self._set_lim_keeping_ticks("y", bottom, top)

    def _invert_axis(self, dimension):
        with self.figure._lock:
            state = self.figure.get_settings()
            self.figure._require_cartesian(state)
            if self._config(state).get('polar'):
                raise ValueError('axis inversion requires a Cartesian panel; polar angles/radii have different semantics')
            axes = self._axis_nodes(state, dimension)
            inverted = not axes[0]['inverted']
            for axis in axes:
                axis['inverted'] = inverted
            self.figure.apply_settings(state)

    def invert_xaxis(self):
        """Toggle X direction on this Cartesian panel; keep limits and ticks.

        twinx shares the panel's X axis. twiny has its own X axis.
        Bounded and polar charts do not use this Cartesian helper.
        """
        return self._invert_axis('x')

    def invert_yaxis(self):
        """Toggle Y direction without changing increasing limits or tick spacing.

        twiny shares the panel's Y axis. twinx has its own Y axis.
        In 3D the Z axis stays unchanged. Bounded/polar charts are unsupported.
        """
        return self._invert_axis('y')

    def grid(self, visible=None, which='major', axis='both', **kwargs):
        kind = _family(self.figure.get_settings())
        if kind in ('categorical', 'boxplot', 'radar'):
            if kwargs or which!='major' or axis!='both':
                raise NotImplementedError('bounded charts support a shared major grid only')
            state=self.figure.get_settings()
            return self.figure.configure_bounded(kind, grid=not state[kind]['grid'] if visible is None else bool(visible))
        if which not in ('major','minor','both') or axis not in ('x','y','both'):
            raise ValueError('invalid grid axis or which')
        aliases={'lw':'linewidth','ls':'linestyle','c':'color'}
        kwargs={aliases.get(k,k):v for k,v in kwargs.items()}
        if set(kwargs) - {'color', 'alpha', 'linewidth', 'linestyle'}:
            raise ValueError('unsupported grid properties')
        self.figure._require_cartesian()
        with self.figure.batch_update():
            state = self.figure.get_settings()
            grid = self._config(state)['grid']
            for dim in ('x','y'):
                for level in ('major','minor'):
                    if axis not in (dim, 'both') or which not in (level, 'both'):
                        continue
                    key='show_'+level+'_'+dim
                    grid[key]=(True if kwargs else not grid[key]) if visible is None else bool(visible)
            self.figure.apply_settings(state)
            if kwargs:
                self.tick_params(
                    axis=axis, which=which, **{'grid_' + k: v for k, v in kwargs.items()}
                )

    def legend(self, visible=True, *, loc=None, fontsize=None, prop=None, labelcolor=None,
               borderpad=None, framealpha=None, facecolor=None, edgecolor=None, frameon=None):
        """Show/hide the legend; Cartesian loc accepts upper/lower left/right.

        Renderer names TopLeft/TopRight/BottomLeft/BottomRight are also accepted.
        Bounded legends support visibility only; unsupported placement raises
        before editing. Use Figure.update('legend', fontsize=..., corner=...)
        to edit an existing Cartesian legend without rebuilding its labels.
        """
        kind = _family(self.figure.get_settings())
        if kind in ('categorical', 'boxplot', 'radar'):
            if loc is not None or any(v is not None for v in [prop,labelcolor,borderpad,framealpha,facecolor,edgecolor,frameon]):
                raise ValueError('bounded legends support visibility only; loc is available on Cartesian charts')
            if fontsize is not None:
                raise NotImplementedError(
                    'bounded legend fontsize is shared with other chart labels'
                )
            self.figure.configure_bounded(kind, legend=bool(visible))
            return Legend(self)
        self.figure._require_cartesian()
        corner = None if loc is None else _legend_corner(loc)
        from ._native import rebuild_legend_json
        state = self.figure.get_settings()
        config = self._config(state)
        colorbar = config.get("colorbar")
        owner = self._overlay(state) if self.overlay_id else config
        if owner.get('legend') is None:
            owner['legend'] = copy.deepcopy(config['legend'])
        legend = owner['legend']
        legend["content"] = json.loads(rebuild_legend_json(
            json.dumps(self._owned_series(state)), json.dumps(legend["content"]),
            json.dumps(colorbar["colormap"]) if colorbar else None))
        legend["visible"] = bool(visible)
        if prop is not None:
            if not isinstance(prop, dict) or set(prop) - {'family', 'size'}:
                raise NotImplementedError('legend prop supports family and size')
            if 'family' in prop:
                legend['content']['font'] = self.figure._check_font(prop['family'])
            if 'size' in prop:
                fontsize = prop['size']
        if corner is not None:
            legend['corner'] = corner
        if fontsize is not None:
            size=float(fontsize)
            if not math.isfinite(size) or size <= 0:
                raise ValueError('fontsize must be positive and finite')
            legend['content']['font_size']=size*self.figure.dpi/72
        if facecolor is not None:
            legend['bg_color'] = _color(facecolor)
        if edgecolor is not None:
            legend['border_color'] = _color(edgecolor)
        if labelcolor is not None:
            legend['content']['color'] = _color(labelcolor)
        if borderpad is not None:
            pad=float(borderpad)
            if not math.isfinite(pad) or pad < 0:
                raise ValueError('borderpad must be nonnegative and finite')
            legend['padding']=pad*legend['content']['font_size']
        if framealpha is not None:
            alpha=float(framealpha)
            if not math.isfinite(alpha) or not 0 <= alpha <= 1:
                raise ValueError('framealpha must be in 0..1')
            legend['bg_color']['a']=legend['border_color']['a']=alpha
        if frameon is False:
            legend['bg_color']['a'] = legend['border_color']['a'] = 0.0
        elif frameon is True and framealpha is None:
            for key in ['bg_color','border_color']:
                if legend[key]['a'] == 0:
                    legend[key]['a'] = self.figure._default_config['legend'][key]['a']
        self.figure.apply_settings(state)
        return Legend(self)


def figure(*args, **kwargs):
    return Figure(*args, **kwargs)


def subplots(nrows=1, ncols=1, *, sharex=False, sharey=False, squeeze=True, subplot_kw=None, **kwargs):
    """Construct a grid; panels are also addressable through fig.subplots[id]."""
    nrows, ncols = _document.grid_dimensions(nrows, ncols)
    fig = Figure(**kwargs)
    try:
        if nrows*ncols > 1:
            fig.set_layout(_document.regular_grid(nrows, ncols, canvas_size(fig.get_settings())))
        axes = np.asarray(fig.axes, dtype=object).reshape(nrows, ncols)
        projection = (subplot_kw or {}).get('projection', 'cartesian')
        if set(subplot_kw or {}) - {'projection'} or projection not in ('cartesian', 'polar', '3d', 'ternary'):
            raise ValueError('unsupported subplot projection')
        if projection != 'cartesian':
            for ax in axes.flat:
                ax.set_projection(projection)
        for dimension, sharing in [('x', sharex), ('y', sharey)]:
            if sharing not in (False, True, 'none', 'all', 'row', 'col'):
                raise ValueError('shared axes must be bool, none, all, row or col')
            if sharing not in (False, 'none') and nrows*ncols > 1:
                groups = [list(axes.flat)] if sharing in (True, 'all') else (list(axes) if sharing == 'row' else list(axes.T))
                for i, group in enumerate(groups):
                    if len(group) > 1:
                        fig.share_axes(dimension, [ax.subplot_id for ax in group], id=f'{dimension}/{i}')
        return fig, axes.squeeze().item() if squeeze and axes.size == 1 else axes.squeeze() if squeeze else axes
    except Exception:
        fig.close()
        raise
