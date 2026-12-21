"""Stable document addresses and grid placement, independent of GPU storage."""
from collections.abc import Mapping
from contextlib import contextmanager
import copy
import json
import math
from numbers import Integral
import uuid


COORDINATE_FAMILIES = {"CategoryBars": "categorical", "BoxPlot": "boxplot", "Radar": "radar"}
_BOUNDED_FAMILIES = ("radial", *COORDINATE_FAMILIES.values())


def family(settings):
    """Standalone chart documents, including the pre-0.19 inline families."""
    return next((key for key in _BOUNDED_FAMILIES if settings.get(key) is not None), None)


def remap_annotation(target, before, after):
    """Bounded frames address annotations by position, documents by stable ID."""
    if not isinstance(target, str) or not target.startswith("annotation_"):
        return target
    kind = family(before)
    suffix = target[len("annotation_"):]
    if not kind or not suffix.isdecimal():
        return target  # A coordinate series may use the same name.
    index = int(suffix)
    previous = before[kind]["annotations"]["items"]
    if index >= len(previous) or family(after) != kind:
        return None
    identity = previous[index]["id"]
    for index, item in enumerate(after[kind].get("annotations", {}).get("items", [])):
        if item["id"] == identity:
            return f"annotation_{index}"
    return None


@contextmanager
def reading_settings():
    """Normalize structural errors while unpacking user-supplied settings."""
    try:
        yield
    except (AttributeError, KeyError, IndexError, TypeError, StopIteration, OverflowError) as exc:
        raise ValueError("invalid settings document structure") from exc


def identifier(value):
    if not isinstance(value, str) or not value:
        raise ValueError('IDs must be nonempty strings')
    return value


def initial_identity(figure_id=None):
    return dict(figure=identifier(figure_id or str(uuid.uuid4())),
                panels=[dict(id='main', overlays=[])], layout=None, groups={}, retired=[])


def panel_config(state, panel_id):
    return _panel_at(state, panel_index(state, panel_id))


def panel_index(state, panel_id):
    for index, panel in enumerate(state['identity']['panels']):
        if panel['id'] == panel_id:
            return index
    raise ValueError(f'subplot {panel_id!r} no longer exists')


def _panel_at(state, index):
    return state['config'] if index == 0 else state['config']['subplots'][index-1]['config']


def panel_configs(state):
    """Build a short-lived ID lookup from this snapshot, never cached across edits."""
    return {panel['id']: _panel_at(state, index)
            for index, panel in enumerate(state['identity']['panels'])}


def series_panel_id(state, series_id):
    """Panel owning an existing series; overlays share that panel's color scale."""
    for index, panel in enumerate(state['config'].get('subplots', []), start=1):
        if series_id in panel.get('series', []):
            return state['identity']['panels'][index]['id']
    return state['identity']['panels'][0]['id']


def overlay_config(state, panel_id, overlay_id):
    index = panel_index(state, panel_id)
    try:
        overlay = state['identity']['panels'][index]['overlays'].index(overlay_id)
    except ValueError:
        raise ValueError(f'overlay {overlay_id!r} no longer exists') from None
    return _panel_at(state, index)['overlays'][overlay]


def overlay_owns_axis(layer, dimension):
    """Unspecified overlays share X and draw an independent right Y."""
    return not layer.get("link_" + dimension, dimension == "x")


def overlay_style_axis(layer):
    """V1 style tokens hold one positional secondary axis per overlay."""
    if overlay_owns_axis(layer, "x") and not overlay_owns_axis(layer, "y"):
        return "x_axis"
    return "y_axis"


def target_layer(state, panel_id, overlay_id=None):
    index = panel_index(state, panel_id)
    if overlay_id is None:
        return 'Base' if index == 0 else {'Subplot': index-1}
    overlay = state['identity']['panels'][index]['overlays'].index(overlay_id)
    return {'Overlay': overlay} if index == 0 else {'SubplotOverlay': [index-1, overlay]}


def active_layer_indices(config):
    """Resolve renderer layer indices, including the parent of annotations."""
    layer = config.get('active_layer')
    if isinstance(layer, dict):
        if 'SubplotOverlay' in layer:
            panel, overlay = layer['SubplotOverlay']
            return panel + 1, overlay
        if 'Subplot' in layer:
            return layer['Subplot'] + 1, None
        if 'Overlay' in layer:
            return 0, layer['Overlay']
    return 0, None


def active_axes_ids(state):
    index, overlay = active_layer_indices(state['config'])
    panel = state['identity']['panels'][index]
    return panel['id'], None if overlay is None else panel['overlays'][overlay]


def validate(state):
    """Reject invalid host metadata before native or notebook state changes."""
    meta = state.get('identity')
    if meta is None:
        return
    if set(meta)-{'tick_modes', 'energy_units', 'theme'} != {'figure', 'panels', 'layout', 'groups', 'retired'}:
        raise ValueError('unknown or missing identity metadata fields')
    panels = meta['panels']
    if len(panels) != len(state['config'].get('subplots', [])) + 1:
        raise ValueError('panel identities must match the document')
    seen = {identifier(meta['figure'])}
    retired = meta['retired']
    if not isinstance(retired, (list, tuple)) or any(
        not isinstance(value, str) or not value for value in retired
    ):
        raise ValueError('retired object IDs must be a list of nonempty strings')
    if len(set(retired)) != len(retired):
        raise ValueError('duplicate retired object identity')
    for i, panel in enumerate(panels):
        if set(panel) != {'id', 'overlays'}:
            raise ValueError('unknown panel identity fields')
        cfg = state['config'] if i == 0 else state['config']['subplots'][i-1]['config']
        if len(panel['overlays']) != len(cfg.get('overlays', [])):
            raise ValueError('overlay identities must match the document')
        for value in [panel['id'], *panel['overlays']]:
            if identifier(value) in seen:
                raise ValueError(f'duplicate object ID: {value}')
            seen.add(value)
    owners={p['id']:{'bottom_x','top_x','left_y','right_y'} for p in panels}
    owners.update({o:{'x_axis','y_axis'} for p in panels for o in p['overlays']})
    units = meta.get('energy_units', {})
    if not isinstance(units, dict) or set(units) - {p['id'] for p in panels} or any(
        not isinstance(unit, str) or not unit.strip() for unit in units.values()
    ):
        raise ValueError('energy units must reference existing panels')
    for group in meta['groups'].values():
        if group.get('axis') == 'y' and len({units[p].casefold() for p in group.get('members', []) if p in units}) > 1:
            raise ValueError('cannot share an energy axis across different energy units')
    modes=meta.get('tick_modes',{})
    if not isinstance(modes,dict) or any(owner not in owners or not isinstance(axes,dict)
        or set(axes)-owners[owner] or any(mode not in ('Auto','Fixed') for mode in axes.values())
        for owner,axes in modes.items()):
        raise ValueError('invalid tick mode or axes owner')
    if meta['layout'] is not None:
        layout = meta['layout']
        if set(layout) != {'grid', 'placement', 'row_weights', 'column_weights', 'gap', 'size'}:
            raise ValueError('unknown layout fields')
        slots = grid_slots(layout['grid'])
        placement = layout['placement']
        if set(placement) - set(slots):
            raise ValueError('placement references an unknown grid slot')
        if len(set(placement.values())) != len(placement):
            raise ValueError('a subplot cannot occupy multiple slots')
        placed = set(placement.values())
        panel_ids = {p['id'] for p in panels}
        insets = {
            p['id'] for p, subplot in zip(panels[1:], state['config'].get('subplots', []))
            if subplot.get('anchor') is not None
        }
        if not panel_ids - insets <= placed <= panel_ids:
            raise ValueError('each grid panel needs exactly one slot')
        dimensions = (len(layout['grid']), len(layout['grid'][0]))
        for key, count in zip(('row_weights', 'column_weights'), dimensions):
            weights = layout[key]
            if len(weights) != count or any(not math.isfinite(float(w)) or w <= 0 for w in weights):
                raise ValueError('grid weights must be positive and match the grid')
        if not math.isfinite(float(layout['gap'])) or layout['gap'] < 0:
            raise ValueError('grid gap must be nonnegative and finite')
    # Group membership is identity-only; axis values stay in the renderer SSOT.
    for group, definition in meta['groups'].items():
        identifier(group)
        if set(definition) != {'axis', 'members'} or definition['axis'] not in ('x', 'y'):
            raise ValueError('shared axis groups need an axis and member IDs')
        members = definition['members']
        if set(members) - {p['id'] for p in panels} or len(set(members)) != len(members):
            raise ValueError('invalid shared-axis group membership')
    validate_features(state)


def object_ids(state):
    result = set()
    for panel in state.get('identity', {}).get('panels', []):
        result.add('panel/'+panel['id'])
        result.update('overlay/'+value for value in panel['overlays'])
    kind = family(state)
    owner = state[kind] if kind else state['config']
    result.update('annotation/'+item['id'] for item in owner.get('annotations', {}).get('items', []))
    return result


def sync_staged_links(before, after):
    """Keep sequential edits to shared axes visible within a style batch."""
    current = after.get("subplots", [])
    if not any(p.get("link_x") is not None or p.get("link_y") is not None for p in current):
        return

    def coordinates(config):
        yield config["bottom_x"], config["left_y"]
        for panel in config.get("subplots", []):
            yield panel.get("link_x"), panel.get("link_y")
            yield panel["config"]["bottom_x"], panel["config"]["left_y"]

    if list(coordinates(before)) != list(coordinates(after)):
        from ._native import _sync_subplot_links_json
        after.update(json.loads(_sync_subplot_links_json(
            json.dumps(before, allow_nan=False), json.dumps(after, allow_nan=False)
        )))


def tick_owners(meta, owner, key):
    """Connected group members in linear membership work, including cycles."""
    dimension = {'bottom_x': 'x', 'left_y': 'y'}.get(key)
    if dimension is None:
        return {owner}
    membership = {}
    groups = []
    for group in meta['groups'].values():
        if group['axis'] != dimension:
            continue
        index = len(groups)
        members = group['members']
        groups.append(members)
        for member in members:
            membership.setdefault(member, []).append(index)
    owners, pending, visited = {owner}, [owner], set()
    while pending:
        for index in membership.get(pending.pop(), ()):
            if index in visited:
                continue
            visited.add(index)
            for member in groups[index]:
                if member not in owners:
                    owners.add(member)
                    pending.append(member)
    return owners


def set_tick_mode(state, panel_id, overlay_id, side, automatic, *, paired=True, spacing=None):
    if state.get('identity') is None:
        return
    from ._native import tick_mode_json

    layer = target_layer(state, panel_id, overlay_id)
    update = json.loads(tick_mode_json(
        json.dumps({'config': state['config'], 'identity': state['identity']}, allow_nan=False),
        json.dumps(layer), side, automatic, paired, spacing,
    ))
    state.update(update)


def manual_tick_patch(state, patch, panel_id=None, overlay_id=None, _claimed=None):
    """Configuration of a numeric major spacing explicitly selects fixed ticks."""
    panel_id=panel_id or state['identity']['panels'][0]['id']
    if _claimed is None:
        _claimed = set()
    for key in ('bottom_x','top_x','left_y','right_y','x_axis','y_axis'):
        if isinstance(patch.get(key),dict) and 'major_spacing' in patch[key]:
            # Full overlay snapshots include an unused y_axis on twiny().
            # Its saved defaults must not change the linked panel's ticks.
            if overlay_id is not None and key in ('x_axis', 'y_axis'):
                layer = overlay_config(state, panel_id, overlay_id)
                if not overlay_owns_axis(layer, key[0]):
                    continue
            owner = overlay_id or panel_id
            claim=(tuple(sorted(tick_owners(state['identity'],owner,key))),key)
            if claim in _claimed:
                continue
            _claimed.add(claim)
            set_tick_mode(state,panel_id,overlay_id,key,False,paired=False,spacing=patch[key]['major_spacing'])
    for i,overlay in enumerate(patch.get('overlays',[])):
        ids=next(p['overlays'] for p in state['identity']['panels'] if p['id']==panel_id)
        if i < len(ids):
            manual_tick_patch(state, overlay, panel_id, ids[i], _claimed)
    for i,panel in enumerate(patch.get('subplots',[])):
        if i+1<len(state['identity']['panels']):
            manual_tick_patch(state,panel.get('config',{}),state['identity']['panels'][i+1]['id'],_claimed=_claimed)


def track_identities(before, after):
    """Retired IDs cannot silently acquire a different object in the same document."""
    meta = after.get('identity')
    if meta is None:
        return
    retired = set(meta['retired'])
    active = object_ids(after)
    current = before.get('identity')
    if current and current['figure'] == meta['figure']:
        retired.update(current['retired'])
        retired.update(object_ids(before)-active)
    if retired & active:
        raise ValueError('retired object IDs cannot be reused; assign a new ID')
    meta['retired'] = sorted(retired)


def prune_tick_modes(before, after):
    old,new=before.get('identity'),after.get('identity')
    if not old or not new or old['figure'] != new['figure']:
        return

    def owners(meta):return {v for p in meta['panels'] for v in [p['id'],*p['overlays']]}
    for removed in owners(old)-owners(new):
        if isinstance(new.get('tick_modes'), dict):
            new['tick_modes'].pop(removed, None)
        if isinstance(new.get('energy_units'), dict):
            new['energy_units'].pop(removed, None)


def validate_features(state):
    """Host-independent guards for combinations the renderer cannot represent."""
    from ._color_scale import has_scalar_mapping

    config = state['config']
    series = {}
    for spec in state['series']:
        sid = identifier(spec['series_id'])
        if sid in series:
            raise ValueError('duplicate series ID')
        render_type = spec.get('render_type')
        if (not isinstance(render_type, dict) or len(render_type) != 1
                or not isinstance(next(iter(render_type.values())), dict)):
            raise ValueError(f"series {sid!r} requires one render_type with a settings mapping")
        series[sid] = spec
    bounded = [k for k in _BOUNDED_FAMILIES if state.get(k) is not None]
    if bounded and (config.get('subplots') or config.get('overlays') or config.get('polar') or series):
        raise ValueError('bounded chart families require a separate single-panel document')
    allowed_polar={'Line','Scatter','ScatterLine','Heatmap','Contour','HeatmapContour','CategoryBars','Radar'}
    if config.get('polar')is not None and any(not set(spec['render_type'])<=allowed_polar for spec in series.values()):
        raise ValueError('renderer registry requires a Cartesian root for these series kinds')
    owners = {}
    for index, panel in enumerate([None, *config.get('subplots', [])]):
        cfg = config if panel is None else panel['config']
        selected = set(series) - {sid for p in config.get('subplots', []) for sid in p.get('series', [])} if panel is None else set(panel.get('series', []))
        if panel is not None and (cfg.get('subplots') or cfg.get('annotations')):
            raise ValueError('nested subplots and subplot-local annotations are unsupported')
        overlay_owners = {}
        for o, overlay in enumerate(cfg.get('overlays', [])):
            for sid in overlay.get('series', []):
                if sid in overlay_owners or (sid in series and sid not in selected):
                    raise ValueError('series must belong to exactly one coordinate layer')
                overlay_owners[sid] = o
        if cfg.get('polar') is not None and cfg.get('overlays'):
            raise ValueError('polar does not support secondary Y axes')
        for sid in selected:
            if sid not in series:
                continue  # Renderer permits ownership references before upload.
            if sid in owners:
                raise ValueError('series cannot belong to more than one subplot')
            render_type = series[sid]['render_type']
            if (cfg.get('colorbar') is None and 'EnergyLevels' not in render_type
                    and has_scalar_mapping(render_type)):
                raise ValueError(
                    f"series {sid!r} needs its panel's colorbar for the color scale. "
                    "Use ax.clear_colorbar() to hide it."
                )
            owners[sid] = index, overlay_owners.get(sid)

        items = cfg.get('annotations', {}).get('items', [])
        if len({identifier(item['id']) for item in items}) != len(items):
            raise ValueError('duplicate annotation ID')
    for sid, spec in series.items():
        style = next(iter(spec['render_type'].values()))
        fill = style.get('line', {}).get('fill', {})
        if isinstance(fill, dict) and 'ToSeries' in fill:
            target = series.get(fill['ToSeries'])
            if target is None or target['x_column'] != spec['x_column'] or owners.get(sid) != owners.get(target['series_id']):
                raise ValueError('series-reference fills need a valid line in the same layer and shared X column')


_MIN_PANEL_SIZE = 100


def grid_dimensions(rows, cols):
    # Normalize NumPy indices before arithmetic to avoid fixed-width overflow.
    if any(isinstance(n, bool) or not isinstance(n, Integral) or n < 1 for n in (rows, cols)):
        raise ValueError("nrows and ncols must be positive integers")
    return int(rows), int(cols)


def regular_grid(rows, cols, size, *, first=None):
    # Avoid allocating a grid that cannot fit even with zero gaps.
    width, height = size
    if cols * _MIN_PANEL_SIZE > width or rows * _MIN_PANEL_SIZE > height:
        raise ValueError(f'grid panels must be at least {_MIN_PANEL_SIZE} logical pixels per dimension')
    grid = [[f'panel_{r}_{c}' for c in range(cols)] for r in range(rows)]
    if first is not None:
        grid[0][0] = first
    return grid


def grid_slots(grid):
    if not isinstance(grid, (list, tuple)) or not grid or not grid[0]:
        raise ValueError('grid must be a nonempty rectangular sequence')
    width = len(grid[0])
    if any(len(row) != width for row in grid):
        raise ValueError('grid rows must have equal lengths')
    slots = {}
    for r, row in enumerate(grid):
        for c, slot in enumerate(row):
            if slot is not None:
                identifier(slot)
                slots.setdefault(slot, []).append((r, c))
    for slot, cells in list(slots.items()):
        r0, c0 = map(min, zip(*cells))
        r1, c1 = map(max, zip(*cells))
        if len(cells) != (r1-r0+1)*(c1-c0+1):
            raise ValueError(f'grid slot {slot!r} must be rectangular')
        slots[slot] = (r0, c0, r1+1, c1+1)
    if not slots:
        raise ValueError('grid requires at least one occupied slot')
    if any(all(cell is None for cell in row) for row in (grid[0], grid[-1])) or any(
        all(row[c] is None for row in grid) for c in (0, width-1)):
        raise ValueError('renderer document bounds do not support completely empty outer grid rows or columns')
    return slots


def place_grid(state):
    layout = state['identity']['layout']
    if layout is None:
        return
    slots = grid_slots(layout['grid'])
    width, height = layout['size']
    gap = float(layout['gap'])
    def positions(weights, size):
        available = size-gap*(len(weights)-1)
        if available <= 0:
            raise ValueError('grid gaps exceed the document size')
        edges = [0.]
        total = sum(weights)
        for weight in weights:
            edges.append(edges[-1]+available*weight/total+gap)
        return edges
    xs = positions(layout['column_weights'], width)
    ys = positions(layout['row_weights'], height)
    configs = panel_configs(state)
    before = json.dumps(state['config']) if any(
        p.get('anchor') for p in state['config'].get('subplots', [])
    ) else None
    for slot, panel in layout['placement'].items():
        r0, c0, r1, c1 = slots[slot]
        rect = dict(x=round(xs[c0]), y=round(ys[r0]),
                    width=round(xs[c1]-gap)-round(xs[c0]),
                    height=round(ys[r1]-gap)-round(ys[r0]))
        if min(rect['width'], rect['height']) < _MIN_PANEL_SIZE:
            raise ValueError(f'grid panels must be at least {_MIN_PANEL_SIZE} logical pixels per dimension')
        configs[panel]['chart_area'] = rect
    if before is not None:
        from ._native import follow_insets_json
        state['config'] = json.loads(follow_insets_json(before, json.dumps(state['config'])))


class Subplot:
    """One stable panel, with locally owned coordinate axes."""
    def __init__(self, figure, id):
        self.figure, self.id = figure, id

    @property
    def axes(self):
        return self.figure._axes_for(self.id)

    def __getattr__(self, key):
        return getattr(self.axes, key)

    def set_rect(self, x, y, width, height):
        state = self.figure.get_settings()
        from ._native import reposition_panel_json
        index = panel_index(state, self.id)
        area = dict(x=x, y=y, width=width, height=height)
        state['config'] = json.loads(reposition_panel_json(
            json.dumps(state['config']), index, json.dumps(area)
        ))
        state['identity']['layout'] = None
        self.figure.apply_settings(state)
        return self

    def set_text_scale(self, mode):
        """Choose 'auto' for proportional text or 'fixed' for stored text sizes."""
        mode = str(mode).title()
        if mode not in ('Auto', 'Fixed'):
            raise ValueError("text scale must be 'auto' or 'fixed'")
        self.figure.edit_property('panel/' + self.id, 'Inset/Text scale', mode)
        return self

    def set_inset_marker(self, window=..., *, color=None, linewidth=None,
                         connectors=None, visible=True):
        """Mark an inset's range on the parent using data-space X and Y bounds."""
        from .figure import _color

        with self.figure._lock:
            state = self.figure.get_settings()
            index = panel_index(state, self.id)
            if not index:
                raise ValueError("an inset marker belongs to a subplot")
            subplot = state['config']['subplots'][index - 1]
            if visible:
                marker = subplot.setdefault('marker', {})
                if window is not ...:
                    marker['window'] = window
                if connectors is not None:
                    marker['connectors'] = bool(connectors)
                if color is not None or linewidth is not None:
                    line = marker.setdefault('line', {})
                    if color is not None:
                        line['color'] = _color(color)
                    if linewidth is not None:
                        line['width'] = float(linewidth) * self.figure.dpi / 72
            else:
                subplot.pop('marker', None)
            self.figure.apply_settings(state)
        return self


class Subplots(Mapping):
    def __init__(self, figure):
        self.figure = figure

    def __iter__(self):
        return iter(p['id'] for p in self.figure.get_settings()['identity']['panels'])

    def __len__(self):
        return len(self.figure.get_settings()['identity']['panels'])

    def __getitem__(self, key):
        state = self.figure.get_settings()
        panel_index(state, key)
        return Subplot(self.figure, key)

    @property
    def placement(self):
        layout = self.figure.get_settings()['identity']['layout']
        return {} if layout is None else copy.deepcopy(layout['placement'])
