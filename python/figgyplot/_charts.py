"""Chart constructors: host-side statistics and upstream declarative models."""
import json
import math
import operator
import numpy as np
from . import _style_runtime, _chart_text
from ._document import family as family
from ._validation import alpha_value, finite_range
from ._lines import stroke_pattern
from ._markers import point_shape


_MAX_HIST_BINS = 1_000_000


def _bounded_bins(x, bins, bounds, weights):
    """Check the count before NumPy allocates edges, including skewed FD data."""
    error = f"hist bins must not exceed {_MAX_HIST_BINS}"
    if isinstance(bins, str):
        # histogram_bin_edges itself allocates the entire result. Use the same
        # width estimators as histogram, relocated in NumPy 2.0.
        try:
            from numpy.lib import _histograms_impl as histograms
        except ImportError:
            from numpy.lib import histograms as histograms
        if bins not in histograms._hist_bin_selectors:
            raise ValueError(f"unknown hist bins estimator {bins!r}")
        if weights is not None:
            raise TypeError("hist automatic bins do not support weights")
        low, high = histograms._get_outer_edges(x, bounds)
        if bounds is not None:
            x = x[(x >= low) & (x <= high)]
        width = histograms._hist_bin_selectors[bins](x, (low, high)) if x.size else 0
        if not width:
            return 1
        # Match NumPy's scalar dtypes through subtraction and division. A
        # float64 promotion before subtracting can move a float32 ratio just
        # above an integer and produce an extra bin.
        with np.errstate(over="ignore", invalid="ignore"):
            count = np.ceil(histograms._unsigned_subtract(high, low) / width)
        if not math.isfinite(count) or count > _MAX_HIST_BINS:
            raise ValueError(error)
        return max(1, int(count))
    try:
        count = operator.index(bins)
    except TypeError:
        count = len(bins) - 1
    if count > _MAX_HIST_BINS:
        raise ValueError(error)
    return bins


class BoundedArtist:
    """A bounded chart's SSOT; patches preserve fields that are not supplied."""
    def __init__(self, figure, kind):
        self.figure, self.kind = figure, kind

    def set(self, **properties):
        self.figure.configure_bounded(self.kind, **properties)
        return self

    def set_style(self, **properties):
        self.figure.axes[0].chart.set_style(**properties)
        return self

    def get_style(self):
        return self.figure.axes[0].chart.get_style()

    def set_values(self, values, *, series=0):
        with self.figure._lock:
            state = self.figure.get_settings()
            chart = state[self.kind]
            if isinstance(series, str):
                series = next(i for i, s in enumerate(chart['series']) if s['id'] == series)
            values = list(values)
            if len(values) != len(chart['categories']):
                raise ValueError('values must match the existing categories')
            chart['series'][series]['values'] = values
            chart['selected'] = chart['hovered'] = None
            self.figure.apply_settings(state)
        return self


def _distribution_rows(samples, method):
    """One vector or a sequence of vectors, omitting masked observations."""
    rows = samples if isinstance(samples, np.ndarray) else list(samples)
    if isinstance(rows, np.ndarray) and rows.ndim == 0:
        raise ValueError(f'{method} needs a one-dimensional sample or sequence of samples')
    if not len(rows):
        raise ValueError(f'{method} needs samples')
    if np.ndim(rows[0]) == 0:
        rows = [rows]
    result = []
    for row in rows:
        masked = np.ma.isMaskedArray(row) and row.ndim == 1
        data = np.asarray(row.compressed() if masked else row)
        if data.ndim != 1 or not data.size:
            raise ValueError(f'each {method} sample must be a nonempty finite one-dimensional vector')
        if data.dtype.kind not in 'fiub':
            data = data.astype(float)
        if not np.isfinite(data).all():
            raise ValueError(f'each {method} sample must be a nonempty finite one-dimensional vector')
        result.append(data)
    return result


_BAR_SPACING = {"group_width": 0.8, "bar_gap": 2.0}


def _bar_palette(count, index, color, colors, alpha=None):
    from .figure import _color, _COLORS

    if colors is not None:
        if color is not None:
            raise TypeError("bar() accepts either color= or colors=")
        palette = list(colors) if not isinstance(colors, str) else []
        if len(palette) != count:
            raise ValueError(
                f"bar() expects one entry in colors= per series ({count} here). "
                "Use ax.chart.cell(category_id, series_id).set_color(...) for individual bars."
            )
        palette = [_color(value) for value in palette]
    elif color is not None:
        try:
            shared = _color(color)
        except (TypeError, ValueError) as error:
            raise ValueError(
                "bar() expects one named color or RGB(A) tuple in color=. "
                "Use colors= for series colors or ax.chart.cell(category_id, series_id).set_color(...) "
                "for individual bars."
            ) from error
        palette = [shared] * count
    else:
        palette = [_color(_COLORS[(index + i) % len(_COLORS)]) for i in range(count)]
    if alpha_value(alpha, "bar") not in (None, 1.) or any(c["a"] != 1 for c in palette):
        raise ValueError("bar() requires opaque colors. Use RGB or alpha=1 for bar fills.")
    return palette


class ChartMethods:
    def _bounded(self, kind, categories, series, **properties):
        from .figure import _text, _merge
        from ._native import default_bounded_json
        fig = self.figure
        fig._require_data_edit()
        chart = json.loads(default_bounded_json(kind))
        config = self._config(fig.get_settings())
        chart.update(categories=categories, series=series, font_size=11 * fig.dpi / 72)
        _chart_text.inherit_title(chart, config)
        if kind in ('categorical', 'boxplot'):
            horizontal = properties.get('direction') == 'Horizontal'
            chart['category_title'] = _text(config['left_y' if horizontal else 'bottom_x']['title_option']['text'])
            chart['value_title'] = _text(config['bottom_x' if horizontal else 'left_y']['title_option']['text'])
        if kind == "categorical":
            chart.update(_BAR_SPACING)
            # The renderer omits optional document fields from its defaults.
            unknown = properties.keys() - chart.keys() - {"chart_title", "active_layer", "annotations"}
            if unknown:
                raise TypeError("bar() does not support " + ", ".join(sorted(unknown)))
        _merge(chart, properties)
        if 'title' in properties and 'chart_title' not in properties:
            _chart_text.set_title_text(chart, properties['title'])
        inherited_font = False
        if fig._style_defaults is not None:
            state = fig.get_settings()
            state[kind] = chart
            chart = _style_runtime.bounded(fig, state, kind)[kind]
            appearance = fig._style_defaults.appearance
            inherited_font = (
                'font_size' in appearance.get('typography', {})
                or 'font_size' in appearance.get('bounded', {}).get(kind, {})
            )
        if kind == "categorical":
            # A new series must not reset the panel's edited group spacing.
            for key in ("group_width", "bar_gap"):
                if key in properties:
                    chart[key] = properties[key]
        if (
            chart.get('text_sizes') is not None
            and 'text_sizes' not in properties
            and ('font_size' in properties or inherited_font)
        ):
            # The sized renderer document overrides the shared legacy font.
            # Keep the explicit or inherited font when no role sizes were supplied.
            size = min(32., max(8., float(chart['font_size'])))
            chart['text_sizes'] = dict(title=1.5 * size, axis_title=size,
                                       tick_label=size, legend=size)
        return self._install_legacy_chart(kind, chart)

    def _legacy_bars(self, labels, values, names, palette, groups, properties):
        """Import decoration options using the same validated data as plain bars."""
        categories = [
            dict(id=f"category_{i}", label=_chart_text.category_label(value))
            for i, value in enumerate(labels)
        ]
        series = [
            dict(id=f"series_{i}", label=name if name is not None else f"Series {i+1}",
                 values=[None if np.isnan(v) else float(v) for v in row],
                 color=color, style=None)
            for i, (row, name, color) in enumerate(zip(values, names, palette))
        ]
        return self._bounded("categorical", categories, series, **groups, **properties)

    @_style_runtime.styled
    def barh(self, y, width, **kwargs):
        """Horizontal categorical bars; other arguments follow ``bar``."""
        return self.bar(y, width, orientation='horizontal', **kwargs)

    @_style_runtime.styled
    def bxp(self, stats, *, labels=None, label=None, color=None, orientation='vertical', **properties):
        """Plot precomputed boxes without recomputing statistics.

        Each dictionary supplies q1, median (or med), q3, whisker_low (whislo),
        whisker_high (whishi); optional mean, sample_count, median_ci, outliers
        (fliers). Renderer bounds: 128 outliers per box / 4096 per chart.
        """
        from .figure import _color, _COLORS
        stats = list(stats)
        if orientation not in ('vertical', 'horizontal'):
            raise ValueError('orientation must be vertical or horizontal')
        names = list(labels) if labels is not None else [s.get('label', f'Box {i+1}') for i, s in enumerate(stats)]
        if len(names) != len(stats):
            raise ValueError('labels must match the number of boxes')
        values = []
        for source in stats:
            s = dict(source)
            s.pop('label', None)
            for alias, key in [('med', 'median'), ('whislo', 'whisker_low'), ('whishi', 'whisker_high'), ('fliers', 'outliers')]:
                if alias in s:
                    if key in s:
                        raise ValueError(f'both {alias} and {key} were supplied')
                    s[key] = s.pop(alias)
            for key in ('q1', 'median', 'q3', 'whisker_low', 'whisker_high'):
                s[key] = float(s[key])
            for key in ('mean', 'sample_count', 'median_ci'):
                s.setdefault(key, None)
            s['outliers'] = [float(v) for v in s.get('outliers', [])]
            values.append(s)
        categories = [dict(id=f'category_{i}', label=_chart_text.category_label(v)) for i, v in enumerate(names)]
        series_label = 'Distribution' if label is None else _chart_text.category_label(label)
        series = [dict(id='series_0', label=series_label, values=values, color=_color(_COLORS[0] if color is None else color), style=None)]
        properties.setdefault('legend', label is not None)
        return self._bounded('boxplot', categories, series, direction=orientation.title(), **properties)

    @_style_runtime.styled
    def boxplot(self, x, *, labels=None, label=None, whis=1.5, orientation='vertical', color=None,
                **properties):
        """Compute NumPy linear quartiles and actual IQR whiskers, then call bxp.

        A 1-D input is one box; a sequence of arrays is one box per array.
        Use ``color`` for the shared distribution color.
        No outlier is dropped to fit the renderer's bounded limits.
        """
        if not math.isfinite(float(whis)) or whis < 0:
            raise ValueError('whis must be finite and nonnegative')
        stats = []
        for row in _distribution_rows(x, 'boxplot'):
            a = np.asarray(row, dtype=float)
            q1, median, q3 = np.percentile(a, [25, 50, 75])
            iqr = q3 - q1
            low = a.min(where=a >= q1 - whis * iqr, initial=q1)
            high = a.max(where=a <= q3 + whis * iqr, initial=q3)
            stats.append(dict(q1=float(q1), median=float(median), q3=float(q3), whisker_low=float(low),
                              whisker_high=float(high), mean=float(a.mean()), sample_count=int(a.size),
                              outliers=a[(a < low) | (a > high)].tolist()))
        return self.bxp(stats, labels=labels, label=label, orientation=orientation, color=color, **properties)

    @_style_runtime.styled
    def errorbar(self, x, y, *, xerr=None, yerr=None, fmt=None, color=None, ecolor=None,
                 linewidth=1.5, elinewidth=1.0, capsize=3, marker='auto', markersize=4,
                 linestyle='auto', alpha=None, label=None, id=None):
        """Symmetric or asymmetric errors: scalar, (N,), or (2,N) magnitudes.

        By default, draw connected circle markers. Use ``fmt='o'`` for markers
        alone, ``fmt='r--s'`` for connected squares, or ``fmt='none'`` for errors
        only. Explicit color, marker and linestyle take precedence over fmt.
        ``linestyle=None`` omits connecting lines.
        A masked or NaN magnitude hides that axis's whole bar at that point.
        The center and errors on the other axis remain visible.
        Widths, marker diameter and cap sizes use Python points.
        """
        from .figure import _array, _color, _line_format, _numeric_array, _COLORS
        parsed = _line_format(fmt, 'errorbar') if fmt is not None else {'marker': 'o', 'linestyle': '-'}
        if color is None:
            color = parsed.get('color')
        if marker == 'auto':
            marker = parsed.get('marker')
        if linestyle == 'auto':
            linestyle = parsed.get('linestyle')
        alpha = alpha_value(alpha, 'errorbar')
        x, y = _array(x), _array(y)
        if x.size != y.size or not x.size:
            raise ValueError('x and y must have the same nonzero length')
        if xerr is None and yerr is None:
            raise ValueError('supply xerr and/or yerr')
        if any(not math.isfinite(float(v)) or v < 0 for v in (linewidth, elinewidth, capsize, markersize)):
            raise ValueError('sizes must be finite and nonnegative')
        sid = id if id is not None else f'series_{self.figure._next_series}'
        columns, errors = [], {}
        for axis, data in [('x', xerr), ('y', yerr)]:
            if data is None:
                continue
            a = _numeric_array(data)
            if a.ndim == 0:
                a = np.full(x.size, a, dtype=a.dtype)
            if (a.shape not in [(x.size,), (2, x.size)] or a.dtype.kind not in 'fiub'
                    or np.isinf(a).any() or (a < 0).any()):
                raise ValueError('errors must be nonnegative scalar, (N,), or (2,N), with NaN for missing endpoints')
            if a.ndim == 1:
                name = f'{sid}/err_{axis}'
                columns.append((name, _array(a)))
                errors[f'err_{axis}'] = {'Symmetric': {'column': name}}
            else:
                names = [f'{sid}/err_{axis}/{i}' for i in range(2)]
                columns.extend((n, _array(row)) for n, row in zip(names, a))
                errors[f'err_{axis}'] = {'Asymmetric': dict(lower=names[0], upper=names[1])}
        color = _color(color if color is not None else _COLORS[self.figure._next_series % len(_COLORS)])
        px = self.figure.dpi / 72
        error_color = _color(ecolor) if ecolor is not None else color
        if alpha is not None:
            color['a'] = error_color['a'] = alpha
        # The renderer stores errors on a scatter series, including when
        # only the error strokes are visible.
        radius = float(markersize) * px / 2
        if marker in (None, '', 'none', 'None', ' '):
            marker, radius = 'o', 0.
        elif marker == '.':
            marker, radius = 'o', radius / 2
        style = dict(
            scatter=dict(point_color=color, point_shape=point_shape(marker, "errorbar"), point_size=radius),
            err_style=dict(error_bar_color=error_color, error_bar_width=float(elinewidth) * px,
                           error_bar_cap_size=float(capsize) * px, cap_width=float(elinewidth) * px),
            **errors,
        )
        prefix = 'ScatterErrorbar'
        if linestyle not in (None, '', 'none', 'None', ' '):
            style['line'] = dict(line_style=stroke_pattern(linestyle), line_color=color, line_width=float(linewidth)*px)
            prefix = 'LineScatterErrorbar'
        suffix = 'XY' if len(errors) == 2 else 'X' if xerr is not None else 'Y'
        return self._add(x, y, {prefix+suffix: style}, label, id, extra_columns=columns,
                         allow_missing_values=True)

    @_style_runtime.styled
    def stairs(self, values, edges, *, orientation='vertical', color=None, edgecolor='black',
               linewidth=0.5, baseline=0, gap=1, width=1, label=None, id=None, alpha=None):
        """Render pre-binned histogram bars; one more edge than values."""
        from .figure import _array, _color, _COLORS
        counts, edges = _array(values), _array(edges)
        if edges.size != counts.size+1 or not counts.size or not np.isfinite(edges).all() or not np.isfinite(counts).all() or not (np.diff(edges)>0).all():
            raise ValueError('histogram requires finite values and strictly increasing N+1 edges')
        if orientation not in ('vertical', 'horizontal'):
            raise ValueError('orientation must be vertical or horizontal')
        if not all(math.isfinite(float(v)) for v in (linewidth, baseline, gap, width)) or linewidth < 0 or gap < 0 or not 0 < width <= 1:
            raise ValueError('invalid histogram style')
        fill = _color(color if color is not None else _COLORS[self.figure._next_series % len(_COLORS)])
        border = _color(edgecolor)
        alpha = alpha_value(alpha, 'stairs')
        if alpha is not None:
            fill['a'] *= alpha
            border['a'] *= alpha
        style = {'Histogram': {'bar': dict(fill_color=fill,
                 border_color=border, border_width=float(linewidth)*self.figure.dpi/72,
                 baseline=float(baseline), gap_px=float(gap), width_ratio=float(width), orientation=orientation.title())}}
        return self._add(edges if orientation=='vertical' else counts, counts if orientation=='vertical' else edges, style, label, id)

    @_style_runtime.styled
    def hist(self, x, bins=10, *, range=None, weights=None, density=False, alpha=None, **kwargs):
        """Bin one finite sample vector with NumPy; return counts, edges, artist."""
        from .figure import _array
        alpha = alpha_value(alpha, 'hist')
        from inspect import signature
        supported = signature(self.stairs).parameters.keys() - {'values', 'edges'}
        unsupported = kwargs.keys() - supported
        if unsupported:
            raise TypeError(f"hist() does not support {', '.join(sorted(unsupported))}")
        x = _array(x)
        if not x.size or not np.isfinite(x).all():
            raise ValueError('hist needs nonempty finite samples')
        weights = None if weights is None else _array(weights)
        if weights is not None and (weights.size != x.size or not np.isfinite(weights).all()):
            raise ValueError('weights must be finite and match samples')
        bins = _bounded_bins(x, bins, range, weights)
        counts, edges = np.histogram(x, bins=bins, range=range, weights=weights, density=density)
        kwargs.setdefault('gap', 0)
        return counts, edges, self.stairs(counts, edges, alpha=alpha, **kwargs)

    @_style_runtime.styled
    def contour(self, *args, levels=7, color='black', linewidth=1, cmap='viridis',
                vmin=None, vmax=None, filled=False, id=None):
        """Contour(Z) or contour(X,Y,Z), with increasing 1-D sample coordinates.

        Explicit levels are SSOT values. An integer requests evenly spaced
        interior levels. ``filled=True`` adds upstream banded field rendering.
        """
        from .figure import _array, _color, _numeric_array
        from ._color_scale import _set_colorbar
        if len(args) == 1:
            z = _numeric_array(args[0])
            if z.ndim != 2:
                raise ValueError('Z must be a matrix')
            x, y = np.arange(z.shape[1], dtype=float), np.arange(z.shape[0], dtype=float)
        elif len(args) == 3:
            x, y, z = _array(args[0]), _array(args[1]), _numeric_array(args[2])
        else:
            raise TypeError('use contour(Z) or contour(X,Y,Z)')
        if z.ndim != 2 or min(z.shape) < 2 or z.shape != (y.size, x.size) or z.dtype.kind not in 'fiu':
            raise ValueError('Z must have shape (len(Y), len(X)), at least 2x2')
        if not np.isfinite(x).all() or not np.isfinite(y).all() or not (np.diff(x)>0).all() or not (np.diff(y)>0).all():
            raise ValueError('X and Y must be finite and strictly increasing')
        limits = finite_range(z)
        if limits is None:
            raise ValueError('Z has no finite values')
        low = limits[0] if vmin is None else float(vmin)
        high = limits[1] if vmax is None else float(vmax)
        if low == high:
            high = low+1
        if not math.isfinite(low) or not math.isfinite(high) or low >= high:
            raise ValueError('vmin and vmax must be finite and increasing')
        if isinstance(levels, (int, np.integer)) and not isinstance(levels, bool):
            if not 1 <= levels <= 1024:
                raise ValueError('levels must be 1..1024')
            levels = np.linspace(low, high, int(levels)+2)[1:-1]
        levels = _array(levels)
        if not 1 <= levels.size <= 1024 or not np.isfinite(levels).all() or not (np.diff(levels)>0).all():
            raise ValueError('levels must be finite, increasing and at most 1024')
        if not math.isfinite(float(linewidth)) or linewidth < 0:
            raise ValueError('linewidth must be finite and nonnegative')
        sid = id if id is not None else f'series_{self.figure._next_series}'
        columns = [(f'{sid}/z/{i}', _array(row)) for i, row in enumerate(z)]
        style = dict(matrix=dict(columns=[n for n, _ in columns], orientation='ColumnsAreY', grid_layout='Centers'),
                     contour=dict(levels=levels.tolist(), line=dict(line_style='Solid', line_color=_color(color), line_width=float(linewidth)*self.figure.dpi/72)))
        if filled:
            style['fill'] = dict(mode='Bands', shading='Interpolated', opacity=1.0)
        with self.figure._lock:
            config = self._config(self.figure.get_settings())
            _set_colorbar(config,cmap,low,high)
            return self._add(x, y, {'HeatmapContour' if filled else 'Contour': style}, id=id,
                             extra_columns=columns, config=config, allow_missing_values=True,
                             bounds=(float(x[0]), float(x[-1]), float(y[0]), float(y[-1])))

    @_style_runtime.styled
    def contourf(self, *args, **kwargs):
        """Banded field plus optional contours; default line width is zero."""
        kwargs.setdefault('linewidth', 0)
        return self.contour(*args, filled=True, **kwargs)
