"""Execution-local style defaults and construction-time inheritance.

Only newly constructed objects are styled. Existing accepted edits never need
replaying, and resolved defaults enter the original constructor transaction.
"""

import copy
from contextlib import contextmanager
from contextvars import ContextVar
import functools
import inspect
import threading
import warnings

from . import styles

INHERIT = object()


class _StyleContext(threading.local):
    """Async tasks inherit defaults within one thread.

    Python 3.14+ can start a thread with a copy of the caller's context.
    Use distinct variables in each thread so neither declarations nor a
    partially constructed artist can escape into a worker.
    """

    def __init__(self):
        self.current = ContextVar("figgyplot_style_defaults", default=None)
        self.call = ContextVar("figgyplot_style_construction", default=None)


_context = _StyleContext()


class _Session:
    def __init__(self):
        self.indices = {}
        self.lock = threading.RLock()

    def index(self, key):
        with self.lock:
            if key not in self.indices:
                self.indices[key] = len(self.indices)
            return self.indices[key]


def _token(value):
    if isinstance(value, str):
        value = styles.preset(value)
    if not isinstance(value, styles.StyleToken):
        raise TypeError("style must be a preset name or StyleToken")
    value.validate()
    # Default declarations never replay wording or coordinate domains.
    return styles.StyleToken(appearance=value.appearance)


def capture(value=INHERIT):
    current = _context.current.get()
    if value is None:
        return None, None
    base = copy.deepcopy(current[0]) if current else None
    session = current[1] if current else _Session()
    if value is INHERIT:
        return base, session if base is not None else None
    local = _token(value)
    if base is None:
        return local, session
    styles._merge(base.appearance, local.appearance)
    base.validate()
    return base, session


def use_style(value):
    """Set defaults for subsequent Figures in this execution context only."""
    if value is None:
        _context.current.set(None)
    else:
        _context.current.set((_token(value), _Session()))


@contextmanager
def style_context(value):
    """Temporarily replace execution defaults; nesting and exceptions restore them."""
    token = None if value is None else _token(value)
    handle = _context.current.set(None if token is None else (token, _Session()))
    try:
        yield copy.deepcopy(token)
    finally:
        _context.current.reset(handle)


def styled(method):
    """Record actually supplied arguments, including positional/default-equal values."""
    signature = inspect.signature(method)
    accepts_key = method.__name__ not in (
        "annotate",
        "text",
        "arrow",
        "axhline",
        "axvline",
        "axhspan",
        "axvspan",
    )

    @functools.wraps(method)
    def wrapped(self, *args, **kwargs):
        if not accepts_key and "style_key" in kwargs:
            raise TypeError("style_key applies to data series, not annotations")
        key = kwargs.pop("style_key", None)
        fig = self.figure
        if key is not None and (not isinstance(key, str) or not key):
            raise ValueError("style_key must be a nonempty string")
        active = _context.call.get()
        if active is not None and active["figure"] is fig:
            return method(self, *args, **kwargs)
        with fig._lock:
            if fig._style_defaults is None:
                if key is not None:
                    raise ValueError(
                        "style_key requires Figure or execution style defaults"
                    )
                return method(self, *args, **kwargs)
            bound = signature.bind(self, *args, **kwargs)
            explicit = dict(bound.arguments)
            explicit.pop("self", None)
            for parameter in signature.parameters.values():
                if parameter.kind is inspect.Parameter.VAR_KEYWORD:
                    explicit.update(explicit.pop(parameter.name, {}))
            call = dict(
                figure=fig,
                name=method.__name__,
                explicit=explicit,
                key=key,
                index=None,
                used=0,
            )
            handle = _context.call.set(call)
            try:
                result = method(self, *args, **kwargs)
                if call["used"] and call[
                    "key"
                ] not in fig._style_defaults.appearance.get("roles", {}):
                    fig._style_next_index += call["used"]
                return result
            finally:
                _context.call.reset(handle)

    # Expose the additional style correspondence keyword to help()/inspect().
    params = list(signature.parameters.values())
    extra = inspect.Parameter(
        "style_key", kind=inspect.Parameter.KEYWORD_ONLY, default=None
    )
    where = next(
        (i for i, p in enumerate(params) if p.kind is inspect.Parameter.VAR_KEYWORD),
        len(params),
    )
    if accepts_key:
        params.insert(where, extra)
    wrapped.__signature__ = signature.replace(parameters=params)
    return wrapped


def _construction(fig):
    call = _context.call.get()
    if call is None or call["figure"] is not fig:
        return dict(name="", explicit={}, key=None, index=fig._style_next_index)
    if call["index"] is None:
        a = fig._style_defaults.appearance
        palette = a.get("palette", [])
        call["index"] = (
            (
                0
                if call["key"] in a.get("roles", {})
                else fig._style_session.index(call["key"])
            )
            if call["key"] is not None
            else fig._style_next_index
        )
        capacity = len(palette) * max(1, len(a.get("line_cycle", [])))
        if (
            capacity
            and call["index"] >= capacity
            and call["key"] not in a.get("roles", {})
        ):
            warnings.warn(
                "style category encodings exhausted; supply explicit styles or split/group categories",
                styles.StyleWarning,
                stacklevel=4,
            )
    return call


def _mark_used(fig, count=1):
    call = _context.call.get()
    if call is not None and call["figure"] is fig:
        call['used'] = count


def containers(fig,state,panel_ids=(),overlays=(),initial=False):
    if fig._style_defaults is None:
        return state
    for pid,oid in overlays:
        from ._document import overlay_config
        overlay = overlay_config(state, pid, oid)
        independent_x = overlay.get('link_y') and not overlay.get('link_x', True)
        target, source = ('x_axis', 'top_x') if independent_x else ('y_axis', 'right_y')
        panel = fig._style_defaults.appearance.get('panel', {})
        patch = styles._units(panel.get(source, {}), fig.dpi / 72)
        # Top/right labels suppressed in a base frame must become readable
        # on an explicitly requested secondary measurement axis.
        styles._merge(overlay[target], patch)
        overlay[target]['label_style']['label_visible'] = True
    # Grid geometry is resolved once from explicit/accepted/inherited options
    # in set_layout(). Styling new panels must not place only part of the grid
    # using a second set of layout defaults.
    token=fig._style_defaults
    if 'layout' in token.appearance:
        appearance = copy.deepcopy(token.appearance)
        appearance.pop('layout')
        token=styles.StyleToken(appearance)
    candidate=styles._resolve(fig,state,token)
    if initial:
        state['config']=candidate['config']
        if 'background' in candidate:
            state['background'] = candidate['background']
        return state
    for pid in panel_ids:
        from ._document import panel_config

        original = panel_config(state, pid)
        original.clear()
        original.update(copy.deepcopy(panel_config(candidate, pid)))
    for pid,oid in overlays:
        from ._document import overlay_config

        original = overlay_config(state, pid, oid)
        original.clear()
        original.update(copy.deepcopy(overlay_config(candidate, pid, oid)))
    return state


def layout_options(fig,state,grid,row_weights,column_weights,gap):
    defaults=fig._style_defaults.appearance.get('layout',{}) if fig._style_defaults is not None else {}
    previous=state['identity'].get('layout') or {}
    result={}
    for key, supplied, count in (
        ("row_weights", row_weights, len(grid)),
        ("column_weights", column_weights, len(grid[0])),
    ):
        if supplied is not None:
            result[key] = list(supplied)
            continue
        for weights in (previous.get(key), defaults.get(key)):
            if weights is not None and len(weights) == count:
                result[key] = list(weights)
                break
        else:
            result[key] = [1] * count
    if gap is None:
        if 'gap' in previous:
            gap = previous['gap']
        elif 'gap' in defaults:
            gap = defaults['gap'] * fig.dpi / 72
        else:
            gap = 12
    result['gap']=float(gap)
    return result


def _restore_explicit(target,original,supplied):
    """Protect supplied leaves without restoring unrelated constructor defaults."""
    for key,value in supplied.items():
        if key not in original:
            continue
        if isinstance(value,dict) and isinstance(original[key],dict) and isinstance(target.get(key),dict):
            _restore_explicit(target[key],original[key],value)
        else:
            target[key] = copy.deepcopy(original[key])


def _copy_path(target,original,path):
    a,b=target,original
    for key in path[:-1]:
        if not isinstance(a, dict) or not isinstance(b, dict) or key not in a or key not in b:
            return
        a,b=a[key],b[key]
    if isinstance(a, dict) and isinstance(b, dict) and path[-1] in b:
        a[path[-1]] = copy.deepcopy(b[path[-1]])


def _restore_series(body,original,call):
    e = call['explicit']
    name = call['name']
    fields={
        'color':[('color',),('line','line_color'),('scatter','point_color'),('bar','fill_color'),('style','color'),('err_style','error_bar_color'),('line','fill_color'),('contour','line','line_color')],
        'linewidth':[('line','line_width'),('bar','border_width'),('style','width_px'),('contour','line','line_width')],
        'linestyle':[('line','line_style')], 'marker':[('scatter','point_shape')],
        'markersize':[('scatter','point_size')], 's':[('scatter','point_size')],
        'ecolor':[('err_style','error_bar_color')],
        'elinewidth':[('err_style','error_bar_width'),('err_style','cap_width')],
        'capsize':[('err_style','error_bar_cap_size')],
        'edgecolor':[('bar','border_color')], 'fill_color':[('line','fill_color')],
        'label_decimals':[('labels','decimals')], 'value_suffix':[('labels','value_suffix')],
        'gap':[('bar','gap_px')], 'width':[('bar','width_ratio'),('style','width_px')],
        'pivot':[('style','pivot')], 'head_length':[('style','head_length_px')],
        'head_width':[('style','head_width_px')],
    }
    protected = {k for k, value in e.items() if value is not None}
    if name in ('plot', 'step', 'semilogx', 'semilogy', 'loglog', 'errorbar'):
        from .figure import _line_format

        aliases = {'lw': 'linewidth', 'ls': 'linestyle', 'ms': 'markersize', 'c': 'color'}
        protected.update(key for alias, key in aliases.items() if alias in protected)
        fmt = e.get('fmt', e.get('y'))
        if isinstance(fmt, str):
            protected.update(_line_format(fmt, 'errorbar' if name == 'errorbar' else 'plot'))
        if name == 'errorbar' and original['scatter']['point_size'] == 0:
            protected.add('markersize')
    if name == 'scatter' and 'c' in protected and 'point_color_map' not in original.get('scatter', {}):
        protected.add('color')
    if 'alpha' in protected and name in ('plot', 'step', 'semilogx', 'semilogy', 'loglog', 'scatter', 'errorbar'):
        for path in [('line', 'line_color'), ('line', 'fill_color'), ('scatter', 'point_color'),
                     ('err_style', 'error_bar_color')]:
            _copy_path(body, original, (*path, 'a'))
    for key in protected:
        for path in fields.get(key, []):
            _copy_path(body, original, path)
    if 'colors' in protected and 'color' in body:
        body['color'] = copy.deepcopy(original['color'])
    if 'style' in e and isinstance(e['style'],dict) and 'style' in body:
        _restore_explicit(body['style'],original['style'],e['style'])
    if name=='fill_between':
        # Both lines are fill geometry, not requested visible strokes.
        _copy_path(body,original,('line','line_width'))
        body['line']['line_color']['a']=0.
        if 'alpha' in protected and 'fill_color' in body.get('line',{}):
            body['line']['fill_color']['a']=original['line']['fill_color']['a']
    if name=='contourf' and 'linewidth' not in e:
        _copy_path(body,original,('contour','line','line_width'))
    if name in ('hist', 'stairs') and 'alpha' in protected:
        for key in ('fill_color', 'border_color'):
            _copy_path(body, original, ('bar', key, 'a'))


def series_batch(fig, document, specs, panel_id, *, shared_style=False):
    """Style the pending series together without reapplying edits to existing ones."""
    if fig._style_defaults is None or not specs:
        return specs
    from ._document import panel_config

    call = _construction(fig)
    if not shared_style and len(specs) > 1 and call['key'] is not None:
        raise ValueError('style_key identifies one series; supply explicit colors for a multi-series chart')
    first = len(document['series'])
    # _resolve takes its own isolated copy. Let it see all new IDs at once,
    # including both boundaries of a single fill_between artist.
    source = dict(document, series=[*document['series'], *specs])
    appearance = styles._units(fig._style_defaults.appearance, fig.dpi / 72)
    tag = next(iter(specs[0]['render_type']))
    kind = styles.COORDINATE_FAMILIES.get(tag)
    palette = appearance.get('palette', [])
    explicit = call['explicit']
    if (kind and palette and len(specs) > 1 and call['index'] + len(specs) > len(palette)
            and explicit.get('colors') is None and explicit.get('color') is None):
        warnings.warn('bounded palette exhausted; supply explicit colors or group series',
                      styles.StyleWarning, stacklevel=4)

    def finalize(candidate):
        for offset, (styled, original) in enumerate(zip(candidate['series'][first:], specs)):
            body = next(iter(styled['render_type'].values()))
            before = next(iter(original['render_type'].values()))
            index = call['index'] + (0 if shared_style else offset)
            styles._encode_series(body, appearance, index, call['key'])
            if palette and 'fill_color' in body.get('line', {}):
                color = copy.deepcopy(body['line']['line_color'])
                color['a'] *= before['line']['fill_color']['a']
                body['line']['fill_color'] = color
            _restore_series(body, before, call)

    candidate = styles._resolve(fig, source, fig._style_defaults, finalize)
    result = candidate['series'][first:]
    cfg = panel_config(document, panel_id)
    if kind and not any(tag in spec['render_type'] for spec in fig._axes_for(panel_id)._owned_series(document)):
        patch = copy.deepcopy(appearance.get('bounded', {}).get(kind, {}))
        if 'background' in appearance and 'background' not in call['explicit']:
            cfg['background'] = copy.deepcopy(appearance['background'])
        for argument, field in [('width', 'group_width'), ('group_width', 'group_width'),
                                ('bar_gap', 'bar_gap'), ('box_gap', 'box_gap'),
                                ('label_decimals', 'label_decimals'), ('font_size', 'font_size'),
                                ('font_family', 'font_family'), ('background', 'background')]:
            if argument == "width" and call["name"] == "barh":
                continue  # barh's width argument contains observations.
            if call["explicit"].get(argument) is not None:
                patch.pop(field, None)
        styles._coordinate_patch(cfg, copy.deepcopy(next(iter(result[0]['render_type'].values()))), kind, patch)

    if cfg.get('colorbar'):
        old = panel_config(fig.get_settings(), panel_id)
        if not old.get('colorbar'):
            bar=panel_config(candidate,panel_id)['colorbar']
            if call['explicit'].get('cmap') is not None:
                bar['colormap'] = copy.deepcopy(cfg['colorbar']['colormap'])
            cfg['colorbar']=copy.deepcopy(bar)
        elif call['explicit'].get('cmap') is None:
            cfg['colorbar']['colormap']=copy.deepcopy(old['colorbar']['colormap'])
    return result


def bounded(fig,state,kind):
    if fig._style_defaults is None:
        return state
    call = _construction(fig)
    original = copy.deepcopy(state[kind])
    e = call['explicit']

    def finalize(candidate):
        chart=candidate[kind]
        if call['key'] is not None:
            items=chart.get('series',chart.get('slices',[]))
            if len(items) != 1:
                raise ValueError(
                    'style_key identifies one series; multi-series bounded charts require explicit colors'
                )
            a=fig._style_defaults.appearance
            if a.get('palette'):
                items[0]['color'] = copy.deepcopy(a['palette'][call['index'] % len(a['palette'])])
            role=a.get('roles',{}).get(call['key'],{})
            for part,key in [('line','line_color'),('scatter','point_color'),('bar','fill_color')]:
                if key in role.get(part, {}):
                    items[0]['color'] = copy.deepcopy(role[part][key])
                    break
        # Public advanced chart properties and per-family style dictionaries
        # are explicit overrides, including values equal to old defaults.
        _restore_explicit(chart,original,{k:v for k,v in e.items() if k not in ('series','slices','categories')})
        if e.get('color') is not None or e.get('colors') is not None:
            for item, before in zip(
                chart.get('series', chart.get('slices', [])),
                original.get('series', original.get('slices', [])),
            ):
                item['color'] = copy.deepcopy(before['color'])
        if call['name'] in ('pie','donut'):
            for key in ('material','tilt','depth'):
                field={'material':'material','tilt':'tilt_degrees','depth':'depth'}[key]
                if key in e:
                    chart['style'][field] = copy.deepcopy(original['style'][field])
            _restore_explicit(chart['style'],original['style'],e)
    candidate=styles._resolve(fig,state,fig._style_defaults,finalize)
    state[kind]=candidate[kind]
    palette=fig._style_defaults.appearance.get('palette',[])
    items=state[kind].get('series',state[kind].get('slices',[]))
    if palette and len(items)>len(palette) and e.get('colors') is None and e.get('color') is None:
        warnings.warn('bounded palette exhausted; supply explicit colors or group series/slices',styles.StyleWarning,stacklevel=4)
    _mark_used(fig)
    return state


def annotation(fig,state,item):
    if fig._style_defaults is None:
        return item
    from ._charts import family

    kind = family(state)
    call = _construction(fig)
    original = copy.deepcopy(item)

    def finalize(candidate):
        owner=candidate[kind] if kind else candidate['config']
        body=next(v for v in owner['annotations']['items'] if v['id']==item['id'])['kind']
        tag = next(iter(body))
        body = body[tag]
        before = original['kind'][tag]
        e = call['explicit']
        if call['name']=='annotate':
            for key in e:
                if key in before:
                    body[key] = copy.deepcopy(before[key])
        else:
            if 'fontsize' in e and isinstance(body.get('text'), dict):
                body['text']['font_size'] = before['text']['font_size']
            if e.get('color') is not None:
                for path in [
                    ('text', 'color'),
                    ('style', 'color'),
                    ('style', 'line', 'color'),
                    ('fill',),
                ]:
                    _copy_path(body, before, path)
            if 'linewidth' in e:
                for path in [('style', 'width'), ('style', 'line', 'width')]:
                    _copy_path(body, before, path)
            for key in ('head_length','head_width'):
                if key in e:
                    _copy_path(body, before, ('style', key))
            if e.get('linestyle') is not None or e.get('ls') is not None:
                _copy_path(body, before, ('style', 'style'))
            if e.get('alpha') is not None:
                _copy_path(body, before, ('fill', 'a'))
                _copy_path(body, before, ('style', 'color', 'a'))
    candidate=styles._resolve(fig,state,fig._style_defaults,finalize)
    owner=candidate[kind] if kind else candidate['config']
    return copy.deepcopy(next(v for v in owner['annotations']['items'] if v['id']==item['id']))
