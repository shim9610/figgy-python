"""Public plotting objects; renderer-specific storage stays behind these handles."""

import copy
import json
import math
from dataclasses import dataclass
from contextlib import contextmanager
from datetime import date

import numpy as np

from ._validation import number as _number
from ._lines import line_symbol, stroke_pattern


@dataclass(frozen=True)
class Bbox:
    x0: float
    y0: float
    width: float
    height: float

    @property
    def bounds(self):
        return self.x0, self.y0, self.width, self.height

    @property
    def x1(self):
        return self.x0 + self.width

    @property
    def y1(self):
        return self.y0 + self.height

    def get_points(self):
        return np.array([[self.x0, self.y0], [self.x1, self.y1]])

    def frozen(self):
        return self


@dataclass(frozen=True)
class Transform:
    axes: object
    kind: str


def canvas_size(state):
    layout = state["identity"].get("layout")
    if layout:
        return tuple(layout["size"])
    areas = [state["config"]["chart_area"]] + [
        p["config"]["chart_area"] for p in state["config"].get("subplots", [])
    ]
    return max(p["x"] + p["width"] for p in areas), max(
        p["y"] + p["height"] for p in areas
    )


def _locator_spacing(locator, node, axes):
    """Interpret a locator once, independently of plot/colorbar ownership."""
    from .ticker import AutoLocator, LogLocator, MultipleLocator

    if isinstance(locator, AutoLocator):
        from ._native import fitted_range_json

        # The renderer's range helper derives 1/2/5 or log-decade spacing.
        # Use an isolated Config and copy only the spacing, so a locator never
        # resets another boundary's range, formatter, visibility or tick intent.
        config = copy.deepcopy(axes.axes.figure._default_config)
        dimension = axes.dimension
        key = "bottom_x" if dimension == "x" else "left_y"
        config[key] = copy.deepcopy(node)
        return json.loads(
            fitted_range_json(json.dumps(config), dimension, node["min"], node["max"])
        )[key]["major_spacing"]
    if isinstance(locator, LogLocator):
        if node["scale"] != "Logarithmic":
            raise ValueError("LogLocator requires a logarithmic axis")
        return math.log10(locator.base)
    if not hasattr(locator, "tick_values"):
        raise TypeError("locator must provide tick_values(vmin,vmax)")
    if node["scale"] != "Linear":
        raise NotImplementedError("MultipleLocator requires a linear axis")
    values = np.asarray(locator.tick_values(node["min"], node["max"]), dtype=float)
    diffs = np.diff(values)
    if (
        len(diffs) < 1
        or not np.isfinite(values).all()
        or not np.allclose(diffs, diffs[0])
        or diffs[0] <= 0
    ):
        raise NotImplementedError("the renderer supports regular major tick locators")
    step = locator.base if isinstance(locator, MultipleLocator) else float(diffs[0])
    if not np.allclose(values / step, np.round(values / step), rtol=0, atol=1e-7):
        raise NotImplementedError(
            "offset or arbitrary-position major ticks need renderer support"
        )
    return step


class Text:
    """A stable chart/axis title, with sizes in points and ordinary text setters."""

    def __init__(self, axes, role):
        self.axes, self.role = axes, role

    def _node(self, state):
        from ._charts import family

        kind = family(state)
        if kind:
            if self.role != "title":
                raise NotImplementedError(
                    "independent bounded axis-label typography is not supported by the renderer"
                )
            from ._chart_text import title_options

            return title_options(state[kind])
        if self.axes.overlay_id:
            dimension = 'x' if self.role == 'xlabel' else 'y' if self.role == 'ylabel' else None
            if dimension is not None:
                return self.axes._axis_node(state, dimension)["title_option"]
        cfg = self.axes._config(state)
        sides = {
            "xlabel": "bottom_x",
            "ylabel": "left_y",
            "toplabel": "top_x",
            "rightlabel": "right_y",
        }
        return (
            cfg["chart_title"]
            if self.role == "title"
            else cfg[sides[self.role]]["title_option"]
        )

    def get_text(self):
        from .figure import _text
        from ._charts import family

        state = self.axes.figure.get_settings()
        kind = family(state)
        if kind and self.role != "title":
            horizontal = state[kind].get("direction") == "Horizontal"
            return state[kind][
                "value_title"
                if (self.role == "xlabel") == horizontal
                else "category_title"
            ]
        return _text(self._node(state)["text"])

    def set_text(self, value):
        self.set(text=value)

    def get_fontsize(self):
        return (
            self._node(self.axes.figure.get_settings())["text"]["font_size"]
            * 72
            / self.axes.figure.dpi
        )

    def get_color(self):
        c = self._node(self.axes.figure.get_settings())["text"]["color"]
        return tuple(c[k] for k in "rgba")

    def get_fontfamily(self):
        return [self._node(self.axes.figure.get_settings())["text"]["font"]]

    def get_visible(self):
        return self._node(self.axes.figure.get_settings())["visible"]

    def get_fontweight(self):
        segments = self._node(self.axes.figure.get_settings())["text"]["segments"]
        weights = {s["bold"] for s in segments}
        if len(weights) > 1:
            raise NotImplementedError("this rich text has mixed font weights")
        return "bold" if weights == {True} else "normal"

    def get_fontstyle(self):
        styles = {
            s["italic"]
            for s in self._node(self.axes.figure.get_settings())["text"]["segments"]
        }
        if len(styles) > 1:
            raise NotImplementedError("this rich text has mixed font styles")
        return "italic" if styles == {True} else "normal"

    def set(self, **properties):
        fig = self.axes.figure
        state = fig.get_settings()
        self._set_in_state(state, **properties)
        fig.apply_settings(state)
        return self

    def _set_in_state(self, state, **properties):
        """Edit the caller's detached snapshot, including dependent layout."""
        from .figure import _color

        aliases = {
            "size": "fontsize",
            "family": "fontfamily",
            "weight": "fontweight",
            "style": "fontstyle",
        }
        properties = {aliases.get(k, k): v for k, v in properties.items()}
        allowed = {
            "fontsize",
            "fontfamily",
            "fontweight",
            "fontstyle",
            "color",
            "visible",
            "text",
            "multialignment",
        }
        if set(properties) - allowed:
            raise ValueError(
                "unsupported Text properties: "
                + ", ".join(sorted(set(properties) - allowed))
            )
        fig = self.axes.figure
        node = self._node(state)
        rich = node["text"]
        for key, value in properties.items():
            if key == "fontsize":
                rich["font_size"] = (
                    _number(value, "fontsize", positive=True) * fig.dpi / 72
                )
            elif key == "fontfamily":
                rich["font"] = fig._check_font(value)
            elif key == "color":
                rich["color"] = _color(value)
            elif key == "visible":
                node["visible"] = bool(value)
            elif key == "multialignment":
                if value not in ("left", "center", "right"):
                    raise ValueError("multialignment must be left, center or right")
                rich["align"] = value.title()
            elif key == "text":
                from .figure import _segments
                from ._charts import family

                if family(state):
                    from ._chart_text import set_title_text

                    set_title_text(
                        state[family(state)], segments=_segments(value, dpi=fig.dpi)
                    )
                else:
                    segments = _segments(value, dpi=fig.dpi)
                    if self.role == 'title':
                        import unicodedata
                        chars = [s['text'] for s in segments]
                        if len(segments)>512 or chars.count('\n')>7 or any(unicodedata.category(c)=='Cc' and c not in ('\n','\t') for c in chars):
                            raise ValueError('chart title permits 512 characters, eight lines and no control characters')
                    rich["segments"] = segments
            elif key in ("fontweight", "fontstyle"):
                if key == "fontweight":
                    if value not in ("normal", "bold", 400, 700):
                        raise NotImplementedError(
                            "renderer supports normal and bold font weights"
                        )
                    flag = "bold"
                    enabled = value in ("bold", 700)
                else:
                    if value not in ("normal", "italic"):
                        raise NotImplementedError(
                            "renderer supports normal and italic font styles"
                        )
                    flag = "italic"
                    enabled = value != "normal"
                for segment in rich["segments"]:
                    segment[flag] = enabled
        if (
            self.role == "title"
            and not state.get("categorical")
            and not state.get("boxplot")
            and not state.get("radar")
            and not state.get("radial")
        ):
            if set(properties) & {
                "fontsize",
                "fontfamily",
                "text",
                "visible",
                "fontweight",
                "fontstyle",
            }:
                from ._native import fitted_chart_title_margin

                cfg = self.axes._config(state)
                cfg["chart_title"]["top_margin"] = fitted_chart_title_margin(
                    json.dumps(cfg, allow_nan=False)
                )
        self._finish_edit(state)

    def _finish_edit(self, state):
        """Specialized text layout, before the single document commit."""

    def set_fontsize(self, value):
        self.set(fontsize=value)

    def set_color(self, value):
        self.set(color=value)

    def set_fontfamily(self, value):
        self.set(fontfamily=value)

    def set_fontweight(self, value):
        self.set(fontweight=value)

    def set_fontstyle(self, value):
        self.set(fontstyle=value)

    def set_visible(self, value):
        self.set(visible=value)

    def set_multialignment(self, value):
        self.set(multialignment=value)

    def set_offset(self, offset):
        """Figgy extension: title offset in points in the title's local frame."""
        x, y = offset
        fig = self.axes.figure
        state = fig.get_settings()
        node = self._node(state)
        if "offset_x" not in node:
            raise NotImplementedError("bounded title offsets are automatic")
        node["offset_x"] = _number(x, "x offset") * fig.dpi / 72
        node["offset_y"] = _number(y, "y offset") * fig.dpi / 72
        fig.apply_settings(state)

    def set_layout_height(self, height):
        """Figgy extension: reserve a title band, in points, without moving data."""
        if self.role != "title":
            raise NotImplementedError("only chart titles have a title band")
        fig = self.axes.figure
        state = fig.get_settings()
        node = self._node(state)
        if "top_margin" not in node:
            raise NotImplementedError("bounded title layout is automatic")
        value = _number(height, "title band height") * fig.dpi / 72
        if value < 0:
            raise ValueError("title band height must be nonnegative")
        node["top_margin"] = value
        fig.apply_settings(state)


class ArtistLabel(Text):
    """Typography of one legend entry, addressed by its artist's stable ID."""

    def __init__(self, artist):
        self.artist, self.axes, self.role = (
            artist,
            artist.figure.axes[0],
            "legend_label",
        )

    def _node(self, state):
        label = self.artist._spec(state).get("label")
        if label is None:
            raise AttributeError("set the artist label before editing its typography")
        return {"text": label, "visible": True}

    def set(self, **properties):
        if "visible" in properties:
            raise NotImplementedError(
                "use artist.set_label(None) to remove a legend entry"
            )
        return super().set(**properties)

    def set_offset(self, *args):
        raise NotImplementedError("individual legend-entry offsets are not supported")

    def set_layout_height(self, *args):
        raise NotImplementedError(
            "individual legend-entry layout bands are not supported"
        )


class Spine:
    def __init__(self, axes, side):
        self.axes, self.side = axes, side

    def _node(self, state):
        self.axes.figure._require_cartesian()
        if self.side == "right" and self.axes.overlay_id:
            return self.axes._overlay(state)["y_axis"]
        return self.axes._config(state)[
            {
                "bottom": "bottom_x",
                "top": "top_x",
                "left": "left_y",
                "right": "right_y",
            }[self.side]
        ]

    def get_visible(self):
        return self._node(self.axes.figure.get_settings())["line_visible"]

    def get_linewidth(self):
        return (
            self._node(self.axes.figure.get_settings())["line_width"]
            * 72
            / self.axes.figure.dpi
        )

    def get_edgecolor(self):
        c = self._node(self.axes.figure.get_settings())["line_color"]
        return tuple(c[k] for k in "rgba")

    def set(self, **properties):
        from .figure import _color

        fig = self.axes.figure
        state = fig.get_settings()
        node = self._node(state)
        for key, value in properties.items():
            if key == "visible":
                node["line_visible"] = bool(value)
            elif key in ("color", "edgecolor"):
                node["line_color"] = _color(value)
            elif key in ("linewidth", "lw"):
                node["line_width"] = _number(value, "linewidth") * fig.dpi / 72
            elif key in ("linestyle", "ls"):
                node["line_style"] = stroke_pattern(value)
            else:
                raise ValueError(f"unsupported spine property: {key}")
        fig.apply_settings(state)
        return self

    def set_visible(self, value):
        self.set(visible=value)

    def set_color(self, value):
        self.set(color=value)

    def set_edgecolor(self, value):
        self.set(edgecolor=value)

    def set_linewidth(self, value):
        self.set(linewidth=value)

    def set_linestyle(self, value):
        self.set(linestyle=value)

    def set_position(self, position):
        if (
            not isinstance(position, (tuple, list))
            or len(position) != 2
            or position[0] != "outward"
        ):
            raise NotImplementedError("spine position supports (outward, points) only")
        fig = self.axes.figure
        state = fig.get_settings()
        node = self._node(state)
        node["line_offset"] = _number(position[1], "spine offset") * fig.dpi / 72
        fig.apply_settings(state)

    def get_position(self):
        return "outward", self._node(self.axes.figure.get_settings())[
            "line_offset"
        ] * 72 / self.axes.figure.dpi


class Axis:
    def __init__(self, axes, dimension, side=None):
        self.axes, self.dimension, self.side = axes, dimension, side

    @property
    def label(self):
        return Text(
            self.axes,
            {"top": "toplabel", "right": "rightlabel"}.get(
                self.side, "xlabel" if self.dimension == "x" else "ylabel"
            ),
        )

    @property
    def line(self):
        return AxisLine(self)

    def set_label_text(self, label, **kwargs):
        if label:kwargs.setdefault("visible", True)
        self.label.set(text=label, **kwargs)
        return self.label

    def get_view_interval(self):
        node = self._nodes(self.axes.figure.get_settings())[0]
        values = [node["min"], node["max"]]
        return np.array(values[::-1] if node["inverted"] else values)

    def set_view_interval(self, vmin, vmax, ignore=False):
        low = _number(vmin, "minimum")
        high = _number(vmax, "maximum")
        if low == high:
            raise ValueError("limits must be different")
        fig = self.axes.figure
        state = fig.get_settings()
        node = self._nodes(state)[0]
        node.update(min=min(low, high), max=max(low, high), inverted=low > high)
        fig.apply_settings(state)

    def set_category_window(self, start=None, end=None):
        """Show a window in category coordinates (first category centered at 0)."""
        fig = self.axes.figure
        with fig._lock:
            state = fig.get_settings()
            axis = self._nodes(state)[0]
            if axis.get("categories") is None:
                raise ValueError("category windows require a categorical axis")
            if start is None and end is None:
                axis.pop("category_window", None)
            else:
                axis["category_window"] = [_number(start, "start"), _number(end, "end")]
            fig.apply_settings(state)
        return self

    def set_category_bands(self, color=(0.31, 0.39, 0.51, 0.07)):
        """Shade every other category. Pass None to remove the bands."""
        from .figure import _color

        fig = self.axes.figure
        with fig._lock:
            state = fig.get_settings()
            config = self.axes._config(state)
            if (self.side in ("top", "right")
                    or (self.axes.overlay_id and self.dimension == "y")
                    or any(config.get(key) is not None for key in ("polar", "ternary", "view_3d", "parallel"))):
                raise ValueError("category bands require a rectangular chart's bottom or left axis")
            axis = self._nodes(state)[0]
            if axis.get("categories") is None:
                raise ValueError("category bands require a categorical axis")
            if color is None:
                axis.pop("category_bands", None)
            else:
                axis["category_bands"] = dict(fill=_color(color), every="Alternate")
            fig.apply_settings(state)
        return self

    def set_tick_params(self, which="major", reset=False, **kwargs):
        return self.axes._tick_params(
            axis=self.dimension,
            which=which,
            reset=reset,
            sides=None if self.side is None else [self.side],
            **kwargs,
        )

    def _nodes(self, state):
        self.axes.figure._require_cartesian()
        cfg = self.axes._config(state)
        if self.side:
            key = {
                "bottom": "bottom_x",
                "top": "top_x",
                "left": "left_y",
                "right": "right_y",
            }[self.side]
            return [
                self.axes._overlay(state)["y_axis"]
                if self.axes.overlay_id and self.side == "right"
                else cfg[key]
            ]
        if self.dimension == "y" and self.axes.overlay_id:
            return [self.axes._overlay(state)["y_axis"]]
        primary, peer = (
            (cfg["bottom_x"], cfg["top_x"])
            if self.dimension == "x"
            else (cfg["left_y"], cfg["right_y"])
        )
        matching = all(
            primary[k] == peer[k] for k in ("min", "max", "scale", "inverted")
        )
        return [primary, peer] if matching else [primary]

    def set_major_locator(self, locator):
        from .ticker import AutoLocator
        from . import _document

        fig = self.axes.figure
        state = fig.get_settings()
        nodes = self._nodes(state)
        step = _locator_spacing(locator, nodes[0], self)
        for node in nodes:
            node["major_spacing"] = step
        key = (
            {
                "bottom": "bottom_x",
                "top": "top_x",
                "left": "left_y",
                "right": "right_y",
            }[self.side]
            if self.side
            else "bottom_x"
            if self.dimension == "x"
            else "left_y"
        )
        if self.axes.overlay_id and self.dimension == "y":
            key = "y_axis"
        _document.set_tick_mode(
            state,
            self.axes.subplot_id,
            self.axes.overlay_id,
            key,
            isinstance(locator, AutoLocator),
            paired=self.side is None,
            spacing=step,
        )
        fig.apply_settings(state)

    def set_layout_margin(self, value):
        """Figgy extension: outer axis margin in points."""
        fig = self.axes.figure
        state = fig.get_settings()
        for node in self._nodes(state):
            node["out_margin"] = _number(value, "axis margin") * fig.dpi / 72
        fig.apply_settings(state)

    def set_ticklabel_offset(self, offset):
        """Figgy extension: numeric-label translation in points."""
        fig = self.axes.figure
        state = fig.get_settings()
        x, y = offset
        for node in self._nodes(state):
            node["label_style"]["label_offset_x"] = (
                _number(x, "x offset") * fig.dpi / 72
            )
            node["label_style"]["label_offset_y"] = (
                _number(y, "y offset") * fig.dpi / 72
            )
        fig.apply_settings(state)

    def get_major_locator(self):
        from .ticker import MultipleLocator, LogLocator

        node = self._nodes(self.axes.figure.get_settings())[0]
        return (
            LogLocator(10 ** node["major_spacing"])
            if node["scale"] == "Logarithmic"
            else MultipleLocator(node["major_spacing"])
        )

    def set_tick_auto(self, automatic=True):
        """Choose future auto/fixed ticks without replanning the current spacing.

        ``None`` removes an explicit policy and restores the implicit automatic
        default. It also removes the override from the document snapshot.
        """
        from . import _document

        fig = self.axes.figure
        state = fig.get_settings()
        sides = (
            [self.side]
            if self.side
            else ["bottom", "top"]
            if self.dimension == "x"
            else ["left", "right"]
        )
        for side in sides:
            key = {
                "bottom": "bottom_x",
                "top": "top_x",
                "left": "left_y",
                "right": "right_y",
            }[side]
            if self.axes.overlay_id and self.dimension == "y":
                key = "y_axis"
            _document.set_tick_mode(
                state,
                self.axes.subplot_id,
                self.axes.overlay_id,
                key,
                None if automatic is None else bool(automatic),
                paired=False,
            )
        fig.apply_settings(state)

    def set_minor_locator(self, locator):
        from .ticker import AutoMinorLocator

        if not isinstance(locator, AutoMinorLocator):
            # Matplotlib's public object has no subdivision getter; accepting a
            # guessed private attribute would conceal a different contract.
            raise NotImplementedError(
                "use figgyplot.ticker.AutoMinorLocator for renderer subdivisions"
            )
        fig = self.axes.figure
        state = fig.get_settings()
        for node in self._nodes(state):
            node["minor_count"] = locator.n - 1
        fig.apply_settings(state)

    def set_inverted(self, inverted):
        state = self.axes.figure.get_settings()
        for node in self._nodes(state):
            node["inverted"] = bool(inverted)
        self.axes.figure.apply_settings(state)

    def get_inverted(self):
        return self._nodes(self.axes.figure.get_settings())[0]["inverted"]

    def set_ticklabels_enabled(self, enabled):
        """Enable the renderer's numeric-label style independently of side visibility."""
        state = self.axes.figure.get_settings()
        for node in self._nodes(state):
            node["label_style"]["visible"] = bool(enabled)
        self.axes.figure.apply_settings(state)

    def set_scale(self, value):
        """Set this axis scale, preserving independent boundaries and formatting."""
        if value not in ("linear", "log"):
            raise ValueError("scale must be linear or log")
        fig = self.axes.figure
        state = fig.get_settings()
        nodes = self._nodes(state)
        if value == "log" and any(node["min"] <= 0 for node in nodes):
            raise ValueError(
                "set positive view limits before choosing a logarithmic boundary"
            )
        for node in nodes:
            node["scale"] = "Logarithmic" if value == "log" else "Linear"
        fig.apply_settings(state)

    def get_scale(self):
        return (
            "log"
            if self._nodes(self.axes.figure.get_settings())[0]["scale"] == "Logarithmic"
            else "linear"
        )

    def set_major_formatter(self, formatter):
        from .ticker import SignificantFormatter

        if not isinstance(formatter, SignificantFormatter):
            raise NotImplementedError(
                "arbitrary tick labels are not supported; use figgyplot.ticker.SignificantFormatter"
            )
        fig = self.axes.figure
        state = fig.get_settings()
        for node in self._nodes(state):
            node["label_style"].update(
                format=formatter._format(),
                significant_digits=formatter.precision,
            )
        fig.apply_settings(state)


class AxisLine(Spine):
    """The selected boundary's line and tick stroke."""

    def __init__(self, axis):
        self.axis, self.axes = axis, axis.axes

    def _node(self, state):
        return self.axis._nodes(state)[0]


class LegendFrame:
    def __init__(self, legend):
        self.legend = legend

    def set(self, **kwargs):
        from .figure import _color

        fig = self.legend.axes.figure
        state = fig.get_settings()
        node = self.legend._node(state)
        for key, value in kwargs.items():
            if key == "facecolor":
                node["bg_color"] = _color(value)
            elif key == "edgecolor":
                node["border_color"] = _color(value)
            elif key == "alpha":
                alpha = _number(value, "alpha")
                if not 0 <= alpha <= 1:
                    raise ValueError("alpha must be in 0..1")
                node["bg_color"]["a"] = node["border_color"]["a"] = alpha
            else:
                raise NotImplementedError(
                    f"legend frame property {key!r} is not supported"
                )
        fig.apply_settings(state)

    def set_facecolor(self, value):
        self.set(facecolor=value)

    def set_edgecolor(self, value):
        self.set(edgecolor=value)

    def set_alpha(self, value):
        self.set(alpha=value)

    def get_facecolor(self):
        color = self.legend._node(self.legend.axes.figure.get_settings())["bg_color"]
        return tuple(color[k] for k in "rgba")

    def get_edgecolor(self):
        color = self.legend._node(self.legend.axes.figure.get_settings())[
            "border_color"
        ]
        return tuple(color[k] for k in "rgba")


class Legend:
    def __init__(self, axes):
        self.axes = axes

    def _node(self, state):
        from ._charts import family

        if family(state):
            raise NotImplementedError(
                "bounded legend typography is part of chart label styling"
            )
        if self.axes.overlay_id:
            owner = self.axes._overlay(state)
            if owner.get("legend") is None:
                raise ValueError("create the secondary legend with legend() first")
            return owner["legend"]
        return self.axes._config(state)["legend"]

    def get_texts(self):
        state = self.axes.figure.get_settings()
        return [
            ArtistLabel(self.axes.figure.artist(spec["series_id"]))
            for spec in self.axes._owned_series(state)
            if spec.get("label") is not None
        ]

    @property
    def content(self):
        """The complete rich legend text, including deliberate custom keys."""
        return LegendText(self)

    def get_frame(self):
        return LegendFrame(self)

    def get_visible(self):
        from ._charts import family

        state = self.axes.figure.get_settings()
        kind = family(state)
        return state[kind]["legend"] if kind else self._node(state)["visible"]

    def set_visible(self, value):
        from ._charts import family

        fig = self.axes.figure
        state = fig.get_settings()
        kind = family(state)
        if kind:
            state[kind]["legend"] = bool(value)
        else:
            self._node(state)["visible"] = bool(value)
        fig.apply_settings(state)

    def set_loc(self, value):
        from .figure import _legend_corner

        fig = self.axes.figure
        state = fig.get_settings()
        self._node(state)["corner"] = _legend_corner(value)
        fig.apply_settings(state)

    def set_fontsize(self, value):
        fig = self.axes.figure
        state = fig.get_settings()
        self._node(state)["content"]["font_size"] = (
            _number(value, "fontsize", positive=True) * fig.dpi / 72
        )
        fig.apply_settings(state)

    def set_offset(self, offset):
        """Figgy extension: offset the legend by points in screen directions."""
        fig = self.axes.figure
        state = fig.get_settings()
        node = self._node(state)
        node["offset_x"], node["offset_y"] = (
            _number(v, "legend offset") * fig.dpi / 72 for v in offset
        )
        fig.apply_settings(state)


class LegendText(Text):
    def __init__(self, legend):
        self.legend = legend
        super().__init__(legend.axes, "legend")

    def _node(self, state):
        node = self.legend._node(state)
        return dict(text=node["content"], visible=node["visible"])

    def set(self, **properties):
        visible = properties.pop("visible", None)
        with self.axes.figure.batch_update():
            if visible is not None:
                self.legend.set_visible(visible)
            if properties:
                super().set(**properties)
        return self


def _set_series_alpha(body, value):
    alpha = _number(value, "alpha")
    if not 0 <= alpha <= 1:
        raise ValueError("alpha must be in 0..1")
    if body.get("scatter", {}).get("point_color_map") or body.get("style", {}).get(
        "color_map"
    ):
        raise NotImplementedError(
            "independent scalar-mapped opacity requires renderer support"
        )

    def opacity(node):
        if isinstance(node, dict) and set(node) == set("rgba"):
            node["a"] = alpha
            return True
        values = (
            node.values()
            if isinstance(node, dict)
            else node
            if isinstance(node, list)
            else ()
        )
        changed = False
        for value in values:
            # Visit every per-point/bin override, not just the base color.
            changed = opacity(value) or changed
        return changed

    found = opacity(body['color']) if 'color' in body else False
    for part in ("line", "scatter", "bar", "style", "err_style"):
        found = opacity(body.get(part, {})) or found
    if not found:
        raise NotImplementedError("scalar-mapped opacity requires renderer support")


class ArtistMethods:
    def set_fillstyle(self, value):
        """Set marker fill to full/none without changing the marker's symbol."""
        from ._markers import decode_marker, encode_marker

        state = self.figure.get_settings()
        node = self._body(state).get("scatter")
        if node is None:
            raise AttributeError("this artist has no markers")
        marker, _ = decode_marker(node["point_shape"])
        node["point_shape"] = encode_marker(marker, value)
        self.figure.apply_settings(state)
        return self

    @property
    def contours(self):
        from ._field_api import ContourAppearance

        return ContourAppearance(self)

    def set_grid(self, source):
        from ._field_api import set_grid

        return set_grid(self, source)

    def _spec(self, state):
        try:
            return next(s for s in state["series"] if s["series_id"] == self.id)
        except StopIteration:
            raise ValueError(f"artist {self.id!r} no longer exists") from None

    def _body(self, state):
        return next(iter(self._spec(state)["render_type"].values()))

    def _panel_axes(self, state):
        from ._document import series_panel_id

        return self.figure._axes_for(series_panel_id(state, self.id))

    @property
    def data(self):
        from ._artist_appearance import ArtistData

        return ArtistData(self)

    @property
    def vectors(self):
        from ._artist_appearance import VectorAppearance

        return VectorAppearance(self)

    @property
    def markers(self):
        from ._artist_appearance import ElementAppearance

        return ElementAppearance(self, "markers")

    @property
    def errors(self):
        from ._artist_appearance import ElementAppearance

        return ElementAppearance(self, "errors")

    @property
    def bins(self):
        from ._artist_appearance import ElementAppearance

        return ElementAppearance(self, "bins")

    @property
    def legend_label(self):
        return ArtistLabel(self)

    def set_fill(self, target=None, *, color=...):
        """Fill to a data baseline or another resident line's stable ID."""
        from .figure import _color

        state = self.figure.get_settings()
        line = self._body(state).get("line")
        if line is None:
            raise AttributeError("this artist has no line fill")
        if target is None:
            line.pop("fill", None)
        elif isinstance(target, str):
            line["fill"] = {"ToSeries": target}
        elif hasattr(target, "id"):
            if target.figure is not self.figure:
                raise ValueError("fill target belongs to another Figure")
            line["fill"] = {"ToSeries": target.id}
        else:
            line["fill"] = {"ToBaseline": _number(target, "fill baseline")}
        if color is not ...:
            if color is None:
                line.pop("fill_color", None)
            else:
                line["fill_color"] = _color(color)
        self.figure.apply_settings(state)
        return self

    def set_field_fill(self, *, mode="continuous", shading="flat", alpha=1.0):
        """Set heatmap/filled-contour painting without changing matrix bindings."""
        if mode not in ("continuous", "bands") or shading not in (
            "flat",
            "interpolated",
        ):
            raise ValueError(
                "field fill requires continuous/bands and flat/interpolated"
            )
        alpha = _number(alpha, "alpha")
        if not 0 <= alpha <= 1:
            raise ValueError("alpha must be in [0,1]")
        state = self.figure.get_settings()
        body = self._body(state)
        if "matrix" not in body:
            raise AttributeError("this artist is not a scalar field")
        if "fill" not in body:
            raise AttributeError("this field has no filled surface")
        body["fill"] = dict(mode=mode.title(), shading=shading.title(), opacity=alpha)
        self.figure.apply_settings(state)
        return self

    def get_gid(self):
        return self.id

    def get_label(self):
        from .figure import _text

        label = self._spec(self.figure.get_settings()).get("label")
        return "" if label is None else _text(label)

    def get_color(self):
        body = self._body(self.figure.get_settings())
        if 'color' in body:
            return tuple(body['color'][key] for key in 'rgba')
        for part, key in [
            ("line", "line_color"),
            ("scatter", "point_color"),
            ("bar", "fill_color"),
            ("style", "color"),
        ]:
            if key in body.get(part, {}):
                return tuple(body[part][key][k] for k in "rgba")
        raise NotImplementedError(
            "this artist uses a color scale rather than one color"
        )

    def get_linewidth(self):
        render_type = self._spec(self.figure.get_settings())["render_type"]
        if "RangeLinks" in render_type:
            return render_type["RangeLinks"]["width"] * 72 / self.figure.dpi
        body = next(iter(render_type.values()))
        style = body.get('style', {})
        if 'outline_width' in style:
            return style['outline_width'] * 72 / self.figure.dpi
        if 'line_width_px' in style:
            width = style['line_width_px']
            return (2.0 if width is None else width) * 72 / self.figure.dpi
        for part, key in [
            ("line", "line_width"),
            ("bar", "border_width"),
            ("style", "width_px"),
        ]:
            if key in body.get(part, {}):
                return body[part][key] * 72 / self.figure.dpi
        raise AttributeError("artist has no line")

    def get_markersize(self):
        scatter = self._body(self.figure.get_settings()).get("scatter")
        if scatter is None:
            raise AttributeError("artist has no stored marker size; add a marker first")
        return scatter["point_size"] * 144 / self.figure.dpi

    def set_markersize(self, value):
        self.figure.update(self.id, markersize=value)
        return self

    def get_linestyle(self):
        value = self._body(self.figure.get_settings())["line"]["line_style"]
        return line_symbol(value)

    def set_linestyle(self, value):
        self.figure.update(self.id, linestyle=value)
        return self

    def get_marker(self):
        from ._markers import _SYMBOLS

        scatter = self._body(self.figure.get_settings()).get("scatter")
        if scatter is None:
            return "None"
        value = scatter["point_shape"]
        return _SYMBOLS.get(value, value)

    def set_marker(self, value):
        from ._markers import point_shape

        fig = self.figure
        state = fig.get_settings()
        body = self._body(state)
        if value in (None, "", "None", "none", " "):
            if set(self._spec(state)["render_type"]) == {"Line"}:
                return self
            raise NotImplementedError(
                "removing markers while retaining their hidden style is not supported"
            )
        if "scatter" not in body:
            spec = self._spec(state)
            if set(spec["render_type"]) != {"Line"}:
                raise NotImplementedError("this artist has no editable point markers")
            # A renderer variant is a storage detail, not a reason to make users
            # recreate or upload a plotted line merely to add markers.
            body["scatter"] = dict(
                point_shape="CircleFilled",
                point_color=copy.deepcopy(body["line"]["line_color"]),
                point_size=6 * fig.dpi / 144,
            )
            spec["render_type"] = {"ScatterLine": body}
        body["scatter"]["point_shape"] = point_shape(value, "set_marker")
        fig.apply_settings(state)
        return self

    def set_facecolor(self, value):
        from .figure import _color

        fig = self.figure
        state = fig.get_settings()
        body = self._body(state)
        if "fill_color" in body.get("line", {}):
            body["line"]["fill_color"] = _color(value)
        elif "fill_color" in body.get("bar", {}):
            body["bar"]["fill_color"] = _color(value)
        elif "scatter" in body:
            body["scatter"]["point_color"] = _color(value)
        elif any(k in self._spec(state)['render_type'] for k in ('CategoryBars','BoxPlot')):
            body['color'] = _color(value)
        elif 'Radar' in self._spec(state)['render_type']:
            body['style']['fill'] = _color(value)
        else:
            raise NotImplementedError("this artist has no independent face color")
        fig.apply_settings(state)
        return self

    def set_edgecolor(self, value):
        from .figure import _color

        fig = self.figure
        state = fig.get_settings()
        body = self._body(state)
        if any(k in self._spec(state)['render_type'] for k in ('CategoryBars','BoxPlot')):
            body['style']['outline_color'] = _color(value)
        elif 'bar' in body:
            body["bar"]["border_color"] = _color(value)
        else:
            raise NotImplementedError("this artist has no independent edge color")
        fig.apply_settings(state)
        return self

    def set_baseline(self, value):
        """Figgy extension: baseline of an existing histogram."""
        fig = self.figure
        state = fig.get_settings()
        self._body(state)["bar"]["baseline"] = _number(value, "baseline")
        fig.apply_settings(state)
        return self

    def set_bar_width(self, ratio=1.0, *, gap=0.0):
        """Figgy extension: fraction of each bin and gap in points."""
        ratio = _number(ratio, "bar width")
        gap = _number(gap, "bar gap")
        if not 0 < ratio <= 1 or gap < 0:
            raise ValueError("bar width must be in (0,1] and gap nonnegative")
        fig = self.figure
        state = fig.get_settings()
        self._body(state)["bar"].update(width_ratio=ratio, gap_px=gap * fig.dpi / 72)
        fig.apply_settings(state)
        return self

    def set_orientation(self, value):
        """Change a histogram or a panel's box/violin distribution orientation."""
        if value not in ("horizontal", "vertical"):
            raise ValueError("orientation must be horizontal or vertical")
        fig = self.figure
        with fig._lock:
            state = fig.get_settings()
            body = self._body(state)
            if "BoxPlot" in self._spec(state)["render_type"]:
                self._panel_axes(state).chart.set_orientation(value)
                return self
            if "bar" not in body:
                raise AttributeError("artist does not support orientation")
            body["bar"]["orientation"] = value.title()
            fig.apply_settings(state)
        return self

    def set_errorbar_style(self, *, color, width, capsize, capthick):
        """Figgy extension: restyle existing errors with errorbar argument units."""
        from .figure import _color

        fig = self.figure
        state = fig.get_settings()
        body = self._body(state)
        if "err_style" not in body:
            raise AttributeError("artist has no error bars")
        values = [_number(v, "errorbar size") for v in [width, capsize, capthick]]
        if min(values) < 0:
            raise ValueError("errorbar sizes must be nonnegative")
        node = body["err_style"]
        node["error_bar_color"] = _color(color)
        for key, value in zip(
            ("error_bar_width", "error_bar_cap_size", "cap_width"), values
        ):
            node[key] = value * fig.dpi / 72
        fig.apply_settings(state)
        return self

    def set_drawstyle(self, value):
        modes = {
            "default": "Linear",
            "steps-pre": "StepPre",
            "steps-post": "StepPost",
            "steps-mid": "StepMid",
        }
        if value not in modes:
            raise ValueError("unsupported drawstyle")
        fig = self.figure
        state = fig.get_settings()
        self._body(state)["line"]["interpolation"] = modes[value]
        fig.apply_settings(state)
        return self

    def set_cmap(self, value):
        self.figure.update(self.id, cmap=value)
        return self

    def set_clim(self, vmin=None, vmax=None):
        if vmax is None and vmin is not None and not np.isscalar(vmin):
            vmin, vmax = vmin
        props = {k: v for k, v in [("vmin", vmin), ("vmax", vmax)] if v is not None}
        self.figure.update(self.id, **props)
        return self

    def get_clim(self):
        axis = self._colorbar()["axis"]
        return axis["min"], axis["max"]

    def get_cmap(self):
        return self._colorbar()["colormap"]

    def _colorbar(self):
        state = self.figure.get_settings()
        return self._colorbar_owner(state)._config(state)["colorbar"]

    def _colorbar_owner(self, state):
        from ._color_scale import has_scalar_mapping

        if not has_scalar_mapping(self._spec(state)["render_type"]):
            raise AttributeError("artist is not scalar-mapped")
        owner = self._panel_axes(state)
        if owner._config(state).get("colorbar") is None:
            raise ValueError("this panel has no color scale. Use ax.add_colorbar() first.")
        return owner

    def set_alpha(self, value):
        fig = self.figure
        with fig._lock:
            state = fig.get_settings()
            _set_series_alpha(self._body(state), value)
            fig.apply_settings(state)
        return self


class AxesMethods:
    def activate_annotations(self):
        """Route pointer editing to the document's annotation layer."""
        from ._charts import family

        state = self.figure.get_settings()
        owner = state[family(state)] if family(state) else state["config"]
        owner["active_layer"] = "Annotations"
        self.figure.apply_settings(state)
        return self

    @property
    def legend_handle(self):
        """Edit the legend even while hidden (an absent overlay legend still raises)."""
        return Legend(self)

    def get_overlay(self, id):
        """Look up an existing secondary Y layer by its stable ID."""
        from ._document import overlay_config

        overlay_config(self.figure.get_settings(), self.subplot_id, id)
        return self.figure._axes_for(self.subplot_id, id)

    def clear_legend(self):
        """Remove an optional secondary legend; hide a primary legend."""
        if not self.overlay_id:
            return self.legend_handle.set_visible(False)
        state = self.figure.get_settings()
        self._overlay(state).pop("legend", None)
        self.figure.apply_settings(state)

    def set_polar_options(
        self,
        *,
        unit="degrees",
        zero=0,
        clockwise=False,
        sector=None,
        inner_radius=0,
        interpolation="chord",
        pieces=8,
        label_angle=None,
        labels_skipped=None,
    ):
        """Figgy polar projection; angles zero/label_angle use degrees.

        Sector endpoints use unit. Arc interpolation uses 1..64 chords per
        sample segment. Leave the radius label angle or skip count unset
        for the renderer to choose at fit time on a rose plot.
        """
        if unit not in ("degrees", "radians") or interpolation not in ("chord", "arc"):
            raise ValueError("unit is degrees/radians; interpolation is chord/arc")
        if not isinstance(clockwise, bool):
            raise TypeError("clockwise must be bool")
        if (
            isinstance(pieces, bool)
            or not isinstance(pieces, int)
            or not 1 <= pieces <= 64
        ):
            raise ValueError("arc pieces must be an integer in 1..64")
        bounds = None if sector is None else [_number(v, "sector") for v in sector]
        if bounds is not None and len(bounds) != 2:
            raise ValueError("sector requires two endpoints")
        if labels_skipped is not None and (
            isinstance(labels_skipped, bool) or not isinstance(labels_skipped, int)
            or not 0 <= labels_skipped < 2**32
        ):
            raise ValueError("labels_skipped must be an unsigned 32-bit integer or None")
        return self.set_polar(
            angle_unit=unit.title(),
            zero_angle_degrees=_number(zero, "zero"),
            clockwise=clockwise,
            sector=bounds,
            inner_radius_fraction=_number(inner_radius, "inner radius"),
            interpolation="Chord"
            if interpolation == "chord"
            else {"Arc": {"pieces": pieces}},
            radial_label_angle_degrees=None if label_angle is None else _number(label_angle, "label angle"),
            radius_labels_skipped=labels_skipped,
        )

    def clear_polar(self):
        state = self.figure.get_settings()
        self._config(state)["polar"] = None
        self.figure.apply_settings(state)
        return self

    def get_colorbar(self):
        if not self._config(self.figure.get_settings()).get("colorbar"):
            return None
        return Colorbar(None, self)

    def add_colorbar(self, *, cmap="viridis", vmin=0, vmax=1, label=None):
        """Show a panel scale using the specified color map and value limits."""
        from ._color_scale import _set_colorbar

        with self.figure._lock:
            state = self.figure.get_settings()
            config = self._config(state)
            _set_colorbar(config, cmap, vmin, vmax)
            bar = Colorbar(None, self)
            bar._show_in_state(state, label)
            self.figure.apply_settings(state)
        return bar

    def clear_colorbar(self):
        """Hide a scale used by data, or delete a standalone colorbar."""
        from ._color_scale import has_scalar_mapping

        with self.figure._lock:
            state = self.figure.get_settings()
            config = self._config(state)
            bar = config.get("colorbar")
            if bar is None:
                return
            panel = self.figure._axes_for(self.subplot_id)
            if any(has_scalar_mapping(s["render_type"]) for s in panel._owned_series(state)):
                if not bar["visible"]:
                    return
                bar["visible"] = False
            else:
                config.pop("colorbar")
            self.figure.apply_settings(state)

    @property
    def chart(self):
        """Figgy's named appearance controls for bounded chart families."""
        from ._chart_artist import ChartAppearance
        from ._charts import family
        if family(self.figure.get_settings()) is None:
            from ._coordinate_chart import CoordinateChartAppearance
            return CoordinateChartAppearance(self)
        return ChartAppearance(self)

    def get_panel_position(self):
        """Figgy extension: outer panel bounds, in Figure fractions."""
        state = self.figure.get_settings()
        w, h = canvas_size(state)
        area = self._config(state)["chart_area"]
        return Bbox(
            area["x"] / w,
            1 - (area["y"] + area["height"]) / h,
            area["width"] / w,
            area["height"] / h,
        )

    def set_panel_position(self, bounds):
        """Figgy extension: position the panel including its labels and title."""
        left, bottom, width, height = map(
            float, bounds.bounds if hasattr(bounds, "bounds") else bounds
        )
        if (
            not all(math.isfinite(v) for v in [left, bottom, width, height])
            or width <= 0
            or height <= 0
        ):
            raise ValueError("invalid panel position")
        state = self.figure.get_settings()
        w, h = canvas_size(state)
        from ._document import panel_index
        from ._native import reposition_panel_json
        rect = dict(
            x=round(left * w),
            y=round((1 - bottom - height) * h),
            width=round(width * w),
            height=round(height * h),
        )
        state["config"] = json.loads(reposition_panel_json(
            json.dumps(state["config"]), panel_index(state, self.subplot_id), json.dumps(rect)
        ))
        self.figure.apply_settings(state)

    def inset_axes(self, bounds, *, id=None):
        """Add an inset using (left, bottom, width, height) in axes fractions."""
        from . import _document, _style_runtime
        from ._native import add_inset_json

        bounds = tuple(map(float, bounds))
        fig = self.figure
        with fig._lock:
            fig._require_cartesian()
            state = fig.get_settings()
            if self.overlay_id:
                raise ValueError("add insets to the primary axes of a panel")
            parent = _document.panel_index(state, self.subplot_id)
            raw, panel_id = add_inset_json(
                json.dumps(state, allow_nan=False), parent, bounds,
                json.dumps(fig._default_config), id,
            )
            state = json.loads(raw)
            _style_runtime.containers(fig, state, panel_ids=[panel_id])
            fig.apply_settings(state)
        return fig.subplots[panel_id].axes

    @property
    def transAxes(self):
        return Transform(self, "axes fraction")

    @property
    def transData(self):
        return Transform(self, "data")

    def secondary_xaxis(self, location, functions=None, **kwargs):
        if location not in ("top", "bottom") or functions is not None or kwargs:
            raise NotImplementedError(
                "only an existing top/bottom axis with the same transform is supported"
            )
        return SecondaryAxes(self, "x", location)

    def secondary_yaxis(self, location, functions=None, **kwargs):
        if location not in ("left", "right") or functions is not None or kwargs:
            raise NotImplementedError(
                "only an existing left/right axis with the same transform is supported"
            )
        return SecondaryAxes(self, "y", location)

    def set_xticks(self, ticks, labels=None, *, minor=False, **kwargs):
        """Set regular, zero-aligned major ticks spanning the current x view."""
        return self._set_ticks("x", ticks, labels, minor, kwargs)

    def set_yticks(self, ticks, labels=None, *, minor=False, **kwargs):
        """Set regular, zero-aligned major ticks spanning the current y view."""
        return self._set_ticks("y", ticks, labels, minor, kwargs)

    def _set_ticks(self, dim, ticks, labels, minor, kwargs):
        from .ticker import MultipleLocator

        if labels is not None or minor or kwargs:
            raise NotImplementedError(
                "explicit labels/minor ticks need renderer support; use tick_params for styling"
            )
        values = np.asarray(ticks, dtype=float)
        if values.ndim != 1 or values.size < 2 or not np.isfinite(values).all():
            raise ValueError("ticks must be a finite one-dimensional sequence of at least two positions")
        steps = np.diff(values)
        if (
            not np.isfinite(steps).all()
            or steps[0] <= 0
            or not np.allclose(steps, steps[0])
            or not np.allclose(values / steps[0], np.round(values / steps[0]))
        ):
            raise NotImplementedError(
                "the renderer supports regular zero-aligned ticks only"
            )
        # Explicit positions must cover the complete view; otherwise a spacing
        # would introduce ticks the caller did not request.
        low, high = sorted(getattr(self, "get_" + dim + "lim")())
        # Check the count before allocating. Very small user spacing can
        # otherwise expand a two-position input into a multi-GB arange.
        spacing = float(steps[0])
        start, end = low / spacing, high / spacing
        if not math.isfinite(start) or not math.isfinite(end):
            raise ValueError("tick spacing is too small for the current view")
        first, last = math.ceil(start), math.floor(end)
        if last - first + 1 != values.size or not np.allclose(
            values, (np.arange(values.size) + float(first)) * spacing
        ):
            raise NotImplementedError(
                f"tick positions must cover the view; adjust set_{dim}lim first "
                f"or use {dim}axis.set_major_locator(MultipleLocator({steps[0]:g})) "
                "to request spacing"
            )
        getattr(self, dim + "axis").set_major_locator(MultipleLocator(steps[0]))

    def _plot_rectangle(self, state=None):
        state = self.figure.get_settings() if state is None else state
        from ._native import editor_catalog_json

        catalog = json.loads(
            editor_catalog_json(json.dumps(state, allow_nan=False), None)
        )
        owner = next(
            item for item in catalog if item["id"] == "panel/" + self.subplot_id
        )
        bounds = next(
            field["value"]
            for field in owner["fields"]
            if field["id"] == "Plot area/bounds"
        )
        if len(bounds) != 4:
            raise NotImplementedError(
                "automatic bounded plot geometry is not exposed by the renderer"
            )
        area = self._config(state)["chart_area"]
        return [bounds[0] + area["x"], bounds[1] + area["y"], bounds[2], bounds[3]]

    def get_position(self, original=False):
        state = self.figure.get_settings()
        width, height = canvas_size(state)
        x, y, w, h = self._plot_rectangle(state)
        return Bbox(x / width, 1 - (y + h) / height, w / width, h / height)

    def set_position(self, pos, which="both"):
        if which != "both":
            raise NotImplementedError(
                "the renderer has one active/original plot rectangle"
            )
        values = pos.bounds if hasattr(pos, "bounds") else pos
        left, bottom, width, height = map(float, values)
        if (
            not all(math.isfinite(v) for v in [left, bottom, width, height])
            or width <= 0
            or height <= 0
        ):
            raise ValueError("invalid axes position")
        state = self.figure.get_settings()
        w, h = canvas_size(state)
        area = self._config(state)["chart_area"]
        bounds = [
            left * w - area["x"],
            (1 - bottom - height) * h - area["y"],
            width * w,
            height * h,
        ]
        self.figure.edit_property(
            "panel/" + self.subplot_id, "Plot area/bounds", bounds
        )

    @property
    def xaxis(self):
        return Axis(self, "x")

    @property
    def yaxis(self):
        return Axis(self, "y")

    @property
    def title(self):
        return Text(self, "title")

    @property
    def spines(self):
        return {side: Spine(self, side) for side in ["left", "right", "bottom", "top"]}

    @property
    def lines(self):
        return [
            self.figure._artist_for(s)
            for s in self._owned_series(self.figure.get_settings())
            if next(iter(s["render_type"])) in ("Line", "ScatterLine")
        ]

    @property
    def collections(self):
        return [
            self.figure._artist_for(s)
            for s in self._owned_series(self.figure.get_settings())
            if next(iter(s["render_type"])) in ("Scatter", "Vector")
        ]

    def get_lines(self):
        return self.lines

    def get_xaxis(self):
        return self.xaxis

    def get_yaxis(self):
        return self.yaxis

    def get_legend(self):
        from ._charts import family

        state = self.figure.get_settings()
        kind = family(state)
        if kind:
            return Legend(self) if state[kind].get("legend") else None
        node = (
            self._overlay(state).get("legend")
            if self.overlay_id
            else self._config(state)["legend"]
        )
        return (
            Legend(self)
            if node and (node["visible"] or node["content"]["segments"])
            else None
        )

    def get_xlabel(self):
        return self.xaxis.label.get_text()

    def get_ylabel(self):
        return self.yaxis.label.get_text()

    def get_title(self):
        return self.title.get_text()

    def get_xlim(self):
        from ._charts import family

        state = self.figure.get_settings()
        kind = family(state)
        if kind:
            if (
                kind == "boxplot"
                and state[kind]["direction"] == "Horizontal"
                and state[kind]["value_range"] is not None
            ):
                return tuple(state[kind]["value_range"])
            raise NotImplementedError(
                "the renderer does not expose automatic bounded-axis limits"
            )
        cfg = self._axis_node(state, "x")
        values = (cfg["min"], cfg["max"])
        return values[::-1] if cfg["inverted"] else values

    def get_ylim(self):
        from ._charts import family

        state = self.figure.get_settings()
        kind = family(state)
        if kind:
            if (
                kind in ("boxplot", "radar")
                and state[kind].get("direction", "Vertical") == "Vertical"
                and state[kind]["value_range"] is not None
            ):
                return tuple(state[kind]["value_range"])
            raise NotImplementedError(
                "the renderer does not expose automatic bounded-axis limits"
            )
        cfg = self._axis_node(state, "y")
        values = (cfg["min"], cfg["max"])
        return values[::-1] if cfg["inverted"] else values

    def xaxis_inverted(self):
        left, right = self.get_xlim()
        return left > right

    def yaxis_inverted(self):
        bottom, top = self.get_ylim()
        return bottom > top

    def set(self, **properties):
        supported = {"title", "xlabel", "ylabel", "xlim", "ylim", "xscale", "yscale"}
        if set(properties) - supported:
            raise AttributeError(
                "unsupported Axes properties: "
                + ", ".join(sorted(set(properties) - supported))
            )
        result = []
        with self.figure.batch_update():
            for key, value in properties.items():
                method = getattr(self, "set_" + key)
                result.append(
                    method(*value) if key in ("xlim", "ylim") else method(value)
                )
        return result

    def _limits(self, dimension, first, second, minimum, maximum):
        from ._charts import family
        from .ticker import _calendar_seconds

        if minimum is not None:
            if first is not None:
                raise TypeError("both lower limit and its alias were supplied")
            first = minimum
        if maximum is not None:
            if second is not None:
                raise TypeError("both upper limit and its alias were supplied")
            second = maximum
        if second is None and first is not None and not (np.isscalar(first) or isinstance(first, date)):
            first, second = first
        if first is None or second is None:
            old = getattr(self, "get_" + dimension + "lim")()
            first = old[0] if first is None else first
            second = old[1] if second is None else second
        # Read, edit and commit under the Figure lock, as batch_update did.
        with self.figure._lock:
            state = self.figure.get_settings()
            kind = family(state)
            formatter = None if kind else self._axis_node(state, dimension)["label_style"]["format"]
            timestamp = formatter.get("Timestamp") if isinstance(formatter, dict) else None
            if timestamp is not None:
                multiplier = {"Seconds": 1, "Milliseconds": 1_000, "Microseconds": 1_000_000,
                              "Nanoseconds": 1_000_000_000}[timestamp["unit"]]

                def axis_number(value):
                    if not isinstance(value, (date, np.datetime64)):
                        try:
                            return _number(value, "limit")
                        except ValueError:
                            if not isinstance(value, str):
                                raise
                    return _number(_calendar_seconds([value])[0] * multiplier, "limit")

                first, second = axis_number(first), axis_number(second)
            else:
                first, second = _number(first, "limit"), _number(second, "limit")
            if first == second:
                raise ValueError("limits must be different")
            if kind and first > second:
                raise NotImplementedError(
                    "this bounded renderer does not support reversed value axes"
                )
            # One document, one commit: the bounds, their automatic ticks and the
            # inversion flag are validated and applied together. A heatmap's
            # document grows with its matrix columns, so each extra settings
            # read, copy or validation here costs more on larger images.
            self._bounds_into(state, dimension, min(first, second), max(first, second))
            if not kind:
                cfg = self._config(state)
                keys = (
                    ("bottom_x", "top_x") if dimension == "x" else ("left_y", "right_y")
                )
                if dimension == "y" and cfg.get("view_3d") is not None:
                    keys = ("left_y",)
                for key in keys:
                    node = self._axis_node(state, dimension) if self.overlay_id else cfg[key]
                    node["inverted"] = first > second
            self.figure.apply_settings(state)
        return first, second

    def tick_params(self, axis="both", which="major", reset=False, **kwargs):
        return self._tick_params(axis=axis, which=which, reset=reset, **kwargs)

    def _tick_params(
        self, axis="both", which="major", reset=False, sides=None, **kwargs
    ):
        """Style ticks in points using the shared axis option translator."""
        from ._charts import family
        from ._ticks import apply_tick_params

        fig = self.figure
        state = fig.get_settings()
        if family(state) is not None:
            raise ValueError("bounded charts have no Cartesian axes; use their chart properties or data selection")
        cfg = self._config(state)
        sides = sides or [
            side for side in ("bottom", "top", "left", "right")
            if axis == "both" or (axis == "x") == (side in ("bottom", "top"))
        ]
        targets = []
        for side in sides:
            if self.overlay_id and axis == "y" and side == "left":
                continue
            key = {"bottom": "bottom_x", "top": "top_x", "left": "left_y", "right": "right_y"}[side]
            node = self._overlay(state)["y_axis"] if self.overlay_id and side == "right" else cfg[key]
            targets.append((side, node, fig._default_config[key]))
        apply_tick_params(fig, targets, grid=cfg["grid"], axis=axis, which=which, reset=reset, **kwargs)
        fig.apply_settings(state)


class SecondaryAxes:
    """Handle to an existing boundary; transformed secondary scales are guarded."""

    def __init__(self, axes, dimension, side):
        self.axes, self.dimension, self.side = axes, dimension, side

    @property
    def xaxis(self):
        if self.dimension != "x":
            raise AttributeError("this secondary axis is vertical")
        return Axis(self.axes, "x", self.side)

    @property
    def yaxis(self):
        if self.dimension != "y":
            raise AttributeError("this secondary axis is horizontal")
        return Axis(self.axes, "y", self.side)

    def tick_params(self, **kwargs):
        return self.axes._tick_params(axis=self.dimension, sides=[self.side], **kwargs)

    def set_xlabel(self, text, **kwargs):
        return self.xaxis.set_label_text(text, **kwargs)

    def set_ylabel(self, text, **kwargs):
        return self.yaxis.set_label_text(text, **kwargs)


class ColorbarText(Text):
    def _node(self, state):
        return self.axes._config(state)["colorbar"]["axis"]["title_option"]

    def _finish_edit(self, state):
        from ._color_scale import fit_colorbar_title

        fit_colorbar_title(self.axes._config(state))


class Colorbar:
    """The shared color scale of scalar-mapped artists on one panel."""

    def __init__(self, mappable, axes):
        self.mappable, self.axes = mappable, axes

    @property
    def ax(self):
        return ColorbarAxes(self.axes)

    def set_label(self, label, **kwargs):
        return self.ax.yaxis.set_label_text(label, **kwargs)

    def _show_in_state(self, state, label):
        from ._color_scale import fit_colorbar_title

        config = self.axes._config(state)
        was_visible = config["colorbar"]["visible"]
        config["colorbar"]["visible"] = True
        if label is not None:
            self.ax.yaxis.label._set_in_state(state, text=label, visible=True)
        elif not was_visible:
            fit_colorbar_title(config)
        return label is not None or not was_visible

    def _edit(self, operation):
        from ._color_scale import fit_colorbar_title

        fig = self.axes.figure
        state = fig.get_settings()
        config = self.axes._config(state)
        operation(config["colorbar"])
        fit_colorbar_title(config)
        fig.apply_settings(state)
        return self

    def set_clim(self, vmin=None, vmax=None):
        if vmax is None and vmin is not None and not np.isscalar(vmin):
            vmin, vmax = vmin
        from ._color_scale import update_color_scale

        fig = self.axes.figure
        state = fig.get_settings()
        update_color_scale(self.axes._config(state), vmin=vmin, vmax=vmax)
        fig.apply_settings(state)

    def set_cmap(self, cmap):
        from ._color_scale import update_color_scale

        fig = self.axes.figure
        state = fig.get_settings()
        update_color_scale(self.axes._config(state), cmap=cmap)
        fig.apply_settings(state)

    def get_layout(self):
        bar = self.axes._config(self.axes.figure.get_settings())["colorbar"]
        unit = 72 / self.axes.figure.dpi
        return dict(
            side=bar["side"].lower(),
            align=bar["align"].lower(),
            fraction=bar["length_frac"],
            thickness=bar["thickness_px"] * unit,
            gap=bar["gap_px"] * unit,
            offset=(bar["offset_x"] * unit, bar["offset_y"] * unit),
        )

    def set_layout(
        self,
        *,
        side=None,
        align=None,
        fraction=None,
        thickness=None,
        gap=None,
        offset=None,
    ):
        def edit(bar):
            if side is not None:
                if side not in ("left", "right", "top", "bottom"):
                    raise ValueError("colorbar side must be left, right, top or bottom")
                bar["side"] = side.title()
            if align is not None:
                if align not in ("start", "center", "end"):
                    raise ValueError("colorbar align must be start, center or end")
                bar["align"] = align.title()
            if fraction is not None:
                bar["length_frac"] = _number(fraction, "colorbar fraction")
            unit = self.axes.figure.dpi / 72
            if thickness is not None:
                if thickness < 0:
                    raise ValueError("colorbar thickness must be nonnegative")
                bar["thickness_px"] = _number(thickness, "thickness") * unit
            if gap is not None:
                bar["gap_px"] = _number(gap, "gap") * unit
            if offset is not None:
                x, y = offset
                bar["offset_x"] = _number(x, "offset x") * unit
                bar["offset_y"] = _number(y, "offset y") * unit

        return self._edit(edit)

    def set_nan_color(self, color):
        from .figure import _color

        return self._edit(lambda bar: bar.update(nan_color=_color(color)))

    def set_outline(self, *, color=None, linewidth=None):
        from .figure import _color

        def edit(bar):
            if color is not None:
                bar["border_color"] = _color(color)
            if linewidth is not None:
                width = _number(linewidth, "outline width")
                if width < 0:
                    raise ValueError("outline width must be nonnegative")
                bar["border_width"] = width * self.axes.figure.dpi / 72

        return self._edit(edit)

    def set_visible(self, visible):
        return self._edit(lambda bar: bar.update(visible=bool(visible)))

    def get_visible(self):
        return self.axes._config(self.axes.figure.get_settings())["colorbar"]["visible"]

    def remove(self):
        return self.set_visible(False)


class ColorbarAxis(Axis):
    def set_label_text(self, label, **kwargs):
        kwargs.setdefault('visible', True)
        return super().set_label_text(label, **kwargs)

    def _nodes(self, state):
        return [self.axes._config(state)["colorbar"]["axis"]]

    def set_major_locator(self, locator):
        from ._color_scale import fit_colorbar_title

        fig = self.axes.figure
        state = fig.get_settings()
        node = self._nodes(state)[0]
        node["major_spacing"] = _locator_spacing(locator, node, self)
        fit_colorbar_title(self.axes._config(state))
        fig.apply_settings(state)

    def set_view_interval(self, *args, **kwargs):
        raise NotImplementedError(
            "independent colorbar viewport is unavailable; use mappable.set_clim to change the data norm"
        )

    def set_tick_auto(self, *args, **kwargs):
        raise NotImplementedError(
            "independent colorbar tick intent is unavailable; choose a locator explicitly"
        )

    @property
    def label(self):
        return ColorbarText(self.axes, "colorbar")

    def set_tick_params(self, which="major", reset=False, **kwargs):
        from ._ticks import apply_tick_params
        from ._color_scale import fit_colorbar_title

        fig = self.axes.figure
        state = fig.get_settings()
        cfg = self.axes._config(state)
        vertical = cfg["colorbar"]["side"] in ("Left", "Right")
        key, side = ("right_y", "right") if vertical else ("bottom_x", "bottom")
        apply_tick_params(
            fig, [(side, cfg["colorbar"]["axis"], fig._default_config[key])],
            axis="y" if vertical else "x", which=which, reset=reset, **kwargs,
        )
        fit_colorbar_title(cfg)
        fig.apply_settings(state)


class ColorbarAxes:
    def __init__(self, axes):
        self.axes = axes

    @property
    def yaxis(self):
        return ColorbarAxis(self.axes, "y")

    @property
    def xaxis(self):
        return ColorbarAxis(self.axes, "x")

    def tick_params(self, axis="both", **kwargs):
        return self.yaxis.set_tick_params(**kwargs)


class FigureMethods:
    @property
    def data(self):
        from ._artist_appearance import DataRegistry

        return DataRegistry(self)

    def annotation(self, id):
        """Look up an existing annotation by its stable ID."""
        from ._features import Annotation

        handle = Annotation(self, id)
        handle._find(self.get_settings())
        return handle

    def set_annotations_visible(self, visible):
        from ._charts import family

        state = self.get_settings()
        owner = state[family(state)] if family(state) else state["config"]
        owner.setdefault("annotations", dict(visible=True, items=[]))["visible"] = bool(
            visible
        )
        self.apply_settings(state)

    def clear_annotations(self):
        """Remove the document annotation layer; resident chart data is untouched."""
        from ._charts import family

        state = self.get_settings()
        owner = state[family(state)] if family(state) else state["config"]
        owner.pop("annotations", None)
        if "decorations" in owner:
            owner["decorations"]["selected"] = None
        self.apply_settings(state)

    def reset_style(self):
        """Reset Cartesian decorations without discarding data or panel ownership.

        This Figgy extension is intended for replaying an exported style recipe.
        Data mappings, ranges, layout rectangles and projection remain resident.
        """
        self._require_cartesian()
        state = self.get_settings()
        state.pop("background", None)
        for spec in state["series"]:
            body = next(iter(spec["render_type"].values()))
            for part in ("scatter", "err_style", "bar"):
                if part not in body:
                    continue
                # Remove optional per-element appearance, retaining column
                # bindings and numerical data-to-color/size mappings.
                for key in list(body[part]):
                    if key.endswith(("style_overrides", "style_table")) or key.endswith(
                        "style_index_column"
                    ):
                        body[part].pop(key)
            if "line" in body:
                for key in ("fill", "fill_color", "interpolation"):
                    body["line"].pop(key, None)
        for cfg in [state["config"]] + [
            p["config"] for p in state["config"].get("subplots", [])
        ]:
            cfg.pop("draw_style", None)
            cfg.pop("annotations", None)
            for key in (
                "chart_title",
                "grid",
                "legend",
                "bottom_x",
                "top_x",
                "left_y",
                "right_y",
            ):
                old = cfg[key]
                cfg[key] = copy.deepcopy(self._default_config[key])
                if key.endswith(("_x", "_y")):
                    for field in ("min", "max", "scale", "inverted", "major_spacing"):
                        cfg[key][field] = old[field]
            for overlay in cfg.get("overlays", []):
                old = overlay["y_axis"]
                overlay["y_axis"] = copy.deepcopy(self._default_config["right_y"])
                for field in ("min", "max", "scale", "inverted", "major_spacing"):
                    overlay["y_axis"][field] = old[field]
                if overlay.get("legend") is not None:
                    overlay["legend"] = copy.deepcopy(self._default_config["legend"])
            if cfg.get("colorbar") is not None:
                from ._native import default_colorbar_json

                old = cfg["colorbar"]
                cfg["colorbar"] = json.loads(default_colorbar_json())
                cfg["colorbar"]["colormap"] = old["colormap"]
                for key in ("min", "max", "major_spacing", "scale"):
                    cfg["colorbar"]["axis"][key] = old["axis"][key]
        self.apply_settings(state)

    def artist(self, gid):
        """Look up an existing artist by its stable public ID."""
        for spec in self.get_settings()["series"]:
            if spec["series_id"] == gid:
                return self._artist_for(spec)
        raise ValueError(f"artist {gid!r} no longer exists")

    def colorbar(self, mappable, ax=None, *, label=None, **kwargs):
        with self._lock:
            return self._colorbar_in_state(self.get_settings(), mappable, ax, label=label, **kwargs)

    def _colorbar_in_state(self, state, mappable, ax=None, *, label=None, **kwargs):
        if kwargs:
            raise NotImplementedError(
                "colorbar layout options are not yet part of the Matplotlib subset"
            )
        if not isinstance(mappable, ArtistMethods):
            raise TypeError("colorbar() expects a scalar-mapped artist such as imshow() or scatter(c=values)")
        if mappable.figure is not self:
            raise ValueError("mappable belongs to another Figure")
        owner = mappable._colorbar_owner(state)
        if ax is not None and (
            getattr(ax, "figure", None) is not self or ax.subplot_id != owner.subplot_id
        ):
            raise ValueError("colorbar must belong to the mappable panel")
        bar = Colorbar(mappable, owner)
        if bar._show_in_state(state, label):
            self.apply_settings(state)
        return bar

    @contextmanager
    def batch_update(self):
        """Commit existing-artist style/layout edits once, or roll them all back.

        Create plot data outside this block. Nested blocks are supported; failed
        inner blocks restore their entry state. Resident columns are untouched.
        """
        with self._lock:
            previous = self._style_batch
            revision = self.revision
            self._style_batch = (
                self.get_settings() if previous is None else copy.deepcopy(previous)
            )
            try:
                yield self
            except BaseException:
                self._style_batch = previous
                raise
            else:
                candidate = self._style_batch
                self._style_batch = previous
                if previous is None:
                    self.apply_settings(candidate, expected_revision=revision)
                else:
                    self._style_batch = candidate

    def get_size_inches(self):
        return np.array(canvas_size(self.get_settings())) / self.dpi

    def get_figwidth(self):
        return self.get_size_inches()[0]

    def get_figheight(self):
        return self.get_size_inches()[1]

    def get_dpi(self):
        return self.dpi

    def set_size_inches(self, w, h=None, forward=True):
        if h is None:
            w, h = w
        w = _number(w, "width", positive=True)
        h = _number(h, "height", positive=True)
        from ._document import place_grid

        state = self.get_settings()
        old_w, old_h = canvas_size(state)
        new_w, new_h = round(w * self.dpi), round(h * self.dpi)
        if new_w < 1 or new_h < 1:
            raise ValueError("figure size must be at least one logical pixel")
        layout = state["identity"].get("layout")
        if layout:
            layout["size"] = [new_w, new_h]
            place_grid(state)
        else:
            from ._native import follow_insets_json

            before = json.dumps(state["config"])
            for cfg in [state["config"]] + [
                p["config"] for p in state["config"].get("subplots", [])
            ]:
                area = cfg["chart_area"]
                for key, scale in [
                    ("x", new_w / old_w),
                    ("width", new_w / old_w),
                    ("y", new_h / old_h),
                    ("height", new_h / old_h),
                ]:
                    area[key] = round(area[key] * scale)
            state["config"] = json.loads(follow_insets_json(before, json.dumps(state["config"])))
        self.apply_settings(state)


def _StateFigure(state, defaults, dpi):
    """CPU-only view used by translators, never a second plotting backend.

    Calls the actual public setters against copied state. It cannot read/upload
    columns, draw, or acquire the native Figure lock (Copy Python holds it).
    """
    from .figure import Figure
    import threading

    class StateFigure(Figure):
        def __init__(self):
            self._state = copy.deepcopy(state)
            self._default_config = copy.deepcopy(defaults)
            self.dpi = dpi
            self.backend = "webgpu"
            self._style_batch = None
            self._lock = threading.RLock()
            self._style_defaults = None
            self._axes_handles = {}
            self._artist_handles = {}
            self._native = object()
            self.axes = [
                self._axes_for(p["id"], overlay)
                for p in state["identity"]["panels"]
                for overlay in [None, *p["overlays"]]
            ]
            from ._document import Subplots

            self.subplots = Subplots(self)

        @property
        def revision(self):
            return 0

        def get_settings(self):
            return json.loads(
                json.dumps(
                    self._style_batch if self._style_batch is not None else self._state,
                    allow_nan=False,
                )
            )

        def apply_settings(self, settings, **kwargs):
            resolved = json.loads(json.dumps(settings, allow_nan=False))
            if self._style_batch is not None:
                self._style_batch = resolved
            else:
                self._state = resolved
            return self

        def _changed(self):
            pass

        def close(self):
            self._native = None

    return StateFigure()
