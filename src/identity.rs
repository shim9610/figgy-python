//! Persistent host addresses; visual state remains in the renderer model.
use super::*;
use std::collections::HashSet;

/// Enforce lifetime identities at the same boundary for Python and GUI edits.
/// Undo/redo/reset may restore an accepted historical object explicitly.
pub(super) fn track_identities(before: &Value, next: &mut Settings) -> PyResult<()> {
    fn objects(state: &Value) -> HashSet<String> {
        let mut ids = HashSet::new();
        if let Some(panels) = state["identity"]["panels"].as_array() {
            for panel in panels {
                if let Some(id) = panel["id"].as_str() {
                    ids.insert(format!("panel/{id}"));
                }
                if let Some(overlays) = panel["overlays"].as_array() {
                    for id in overlays.iter().filter_map(Value::as_str) {
                        ids.insert(format!("overlay/{id}"));
                    }
                }
            }
        }
        fn annotations(config: &Value, ids: &mut HashSet<String>) {
            if let Some(items) = config["annotations"]["items"].as_array() {
                for id in items.iter().filter_map(|v| v["id"].as_str()) {
                    ids.insert(format!("annotation/{id}"));
                }
            }
            if let Some(panels) = config["subplots"].as_array() {
                for panel in panels {
                    annotations(&panel["config"], ids);
                }
            }
        }
        let owner = ["radial", "categorical", "boxplot", "radar"]
            .into_iter()
            .find_map(|k| state.get(k))
            .unwrap_or(&state["config"]);
        annotations(owner, &mut ids);
        ids
    }
    let after = serde_json::to_value(&*next).map_err(runtime)?;
    let Some(meta) = next.identity.as_mut() else {
        return Ok(());
    };
    let active = objects(&after);
    let mut retired: std::collections::BTreeSet<String> = meta["retired"]
        .as_array()
        .ok_or_else(|| invalid("identity retired must be a list"))?
        .iter()
        .map(|v| {
            v.as_str()
                .map(str::to_owned)
                .ok_or_else(|| invalid("invalid retired identity"))
        })
        .collect::<PyResult<_>>()?;
    if before["identity"]["figure"] == meta["figure"] {
        if let Some(old) = before["identity"]["retired"].as_array() {
            retired.extend(old.iter().filter_map(Value::as_str).map(str::to_owned));
        }
        retired.extend(objects(before).difference(&active).cloned());
    }
    if retired.iter().any(|id| active.contains(id)) {
        return Err(invalid(
            "retired object IDs cannot be reused; assign a new ID",
        ));
    }
    meta["retired"] = json!(retired);
    Ok(())
}

pub(super) fn fit_member(config: &Config, id: &str, axis: &str, layer: renderer::LayerRef) -> bool {
    let (x, y) = config.series_fit_roles(layer, id);
    match axis {
        "x" => x,
        "y" => y,
        _ => {
            fn panel(layer: renderer::LayerRef) -> Option<usize> {
                match layer {
                    renderer::LayerRef::Subplot(i) | renderer::LayerRef::SubplotOverlay(i, _) => {
                        Some(i)
                    }
                    _ => None,
                }
            }
            panel(config.layer_of_series(id)) == panel(layer)
        }
    }
}

/// Render the automatic key with the renderer's series IDs, rich runs and
/// tab stops. Both an explicit legend() and an incremental update use this.
pub(super) fn legend_entries<'a>(
    series: impl IntoIterator<Item = &'a SeriesConfig>,
    map: Option<&renderer::colormap::ColorMap>,
) -> Vec<renderer::text::RichSegment> {
    let mut segments = Vec::new();
    for spec in series.into_iter().filter(|s| s.label.is_some()) {
        if !segments.is_empty() {
            segments.push(renderer::text::RichSegment::plain('\n'));
        }
        segments.extend(renderer::legend::series_legend_entry(spec, map));
    }
    segments
}

pub(super) fn has_legend(config: &Config) -> bool {
    let present = |cfg: &Config| {
        cfg.legend.visible
            || !cfg.legend.content.segments.is_empty()
            || cfg.overlays.iter().any(|o| o.legend.is_some())
    };
    present(config) || config.subplots.iter().any(|p| present(&p.config))
}

/// Update generated entries only while the key still matches its source.
/// An explicitly edited key owns its wording, even when it retains symbols.
pub(super) fn refresh_legends(
    config: &mut Config,
    series: &[SeriesConfig],
    previous: Option<&[SeriesConfig]>,
) {
    if !has_legend(config) {
        return;
    }
    let changed = previous.filter(|old| {
        old.len() != series.len() || old.iter().zip(series).any(|(a, b)| a.label != b.label)
    });
    let refresh = |legend: &mut renderer::legend::Legend,
                   map: Option<&renderer::colormap::ColorMap>,
                   owns: &dyn Fn(&String) -> bool| {
        if !legend.visible && legend.content.segments.is_empty() {
            return;
        }
        let member = |s: &&SeriesConfig| s.label.is_some() && owns(&s.series_id);
        if let Some(old) = changed
            && legend.content.segments == legend_entries(old.iter().filter(member), map)
        {
            legend.content.segments = legend_entries(series.iter().filter(member), map);
        } else if !legend.content.segments.is_empty() {
            // The renderer also supports older symbols paired by position.
            let labelled: Vec<_> = series.iter().filter(member).cloned().collect();
            renderer::legend::update_legend_symbols_preserving_text(
                &mut legend.content,
                &labelled,
                map,
            );
        }
    };
    let panel = |cfg: &mut Config, owns: &dyn Fn(&String) -> bool| {
        let map = cfg.colorbar.as_ref().map(|c| &c.colormap);
        refresh(&mut cfg.legend, map, owns);
        for overlay in &mut cfg.overlays {
            if let Some(legend) = overlay.legend.as_mut() {
                refresh(legend, map, &|id| owns(id) && overlay.series.contains(id));
            }
        }
    };
    // A panel key includes its twins. Each optional twin key has its own
    // entries. Do not clone unrelated series or scan them for an empty key.
    let assigned: HashSet<_> = config
        .subplots
        .iter()
        .flat_map(|p| p.series.iter().cloned())
        .collect();
    panel(config, &|id| !assigned.contains(id));
    for child in &mut config.subplots {
        panel(&mut child.config, &|id| child.series.contains(id));
    }
}

pub(super) fn error_columns(spec: &SeriesConfig) -> [Option<&renderer::data_config::ErrorRef>; 2] {
    if let renderer::DataRenderType::Xy(xy) = &spec.render_type
        && let Some(errors) = &xy.errors
    {
        [errors.x.as_ref(), errors.y.as_ref()]
    } else {
        [None, None]
    }
}

/// Scientific inputs are fixed for a document. Visual mappings (for example
/// a scatter colour column) can still be edited. Removing error strokes must
/// not grant permission to substitute different error data on a later edit.
#[derive(Default)]
pub(super) struct SeriesSources {
    hidden_errors: HashMap<String, [Option<renderer::data_config::ErrorRef>; 2]>,
}

impl SeriesSources {
    pub fn validate(
        &mut self,
        next: &[SeriesConfig],
        previous: &[SeriesConfig],
        config: &Config,
        old: &Config,
    ) -> PyResult<()> {
        if next.len() != previous.len()
            || !next
                .iter()
                .zip(previous)
                .all(|(a, b)| self.same(a, b, config, old))
        {
            return Err(invalid(
                "settings must address the same ordered series and source columns",
            ));
        }
        Ok(())
    }

    fn same(&mut self, a: &SeriesConfig, b: &SeriesConfig, config: &Config, old: &Config) -> bool {
        use renderer::DataRenderType as Kind;
        if a.series_id != b.series_id || a.z_column != b.z_column {
            return false;
        }
        if a.x_column != b.x_column || a.y_column != b.y_column {
            // A category rotation swaps the two columns of the same group.
            let layer = config.layer_of_series(&a.series_id);
            return a.render_type.category_bars().is_some()
                && b.render_type.category_bars().is_some()
                && layer == old.layer_of_series(&b.series_id)
                && config.bar_groups_of(layer).direction != old.bar_groups_of(layer).direction
                && a.x_column == b.y_column
                && a.y_column == b.x_column;
        }
        match (&a.render_type, &b.render_type) {
            (Kind::Xy(_), Kind::Xy(_)) => {
                let new = error_columns(a);
                let current = error_columns(b);
                if new == current {
                    return true;
                }
                // Record only the previously accepted bindings, never the candidate.
                if current != [None, None] && !self.hidden_errors.contains_key(&a.series_id) {
                    self.hidden_errors
                        .insert(a.series_id.clone(), current.map(|e| e.cloned()));
                }
                self.hidden_errors
                    .get(&a.series_id)
                    .is_some_and(|original| {
                        new.into_iter()
                            .zip(original)
                            .all(|(n, o)| n.is_none() || n == o.as_ref())
                    })
            }
            (Kind::Vector(a), Kind::Vector(b)) => a.components == b.components,
            (Kind::Field(a), Kind::Field(b)) => a.matrix.columns == b.matrix.columns,
            (Kind::RgbImage(a), Kind::RgbImage(b)) => {
                a.red.columns == b.red.columns
                    && a.green.columns == b.green.columns
                    && a.blue.columns == b.blue.columns
            }
            (Kind::Ternary(a), Kind::Ternary(b)) => a.c_column == b.c_column,
            (Kind::Parallel(a), Kind::Parallel(b)) => a.columns == b.columns,
            (Kind::TriMesh(a), Kind::TriMesh(b)) => {
                a.triangles == b.triangles && a.values.column == b.values.column
            }
            (Kind::RangeBars(a), Kind::RangeBars(b)) => {
                a.start == b.start
                    && a.whiskers.as_ref().map(|w| (&w.low, &w.high))
                        == b.whiskers.as_ref().map(|w| (&w.low, &w.high))
            }
            (Kind::BoxPlot(a), Kind::BoxPlot(b)) => {
                a.plain_columns().eq(b.plain_columns()) && a.ragged_columns().eq(b.ragged_columns())
            }
            (a, b) => std::mem::discriminant(a) == std::mem::discriminant(b),
        }
    }
}

pub(super) fn validate_columns(series: &[SeriesConfig], names: &HashSet<String>) -> PyResult<()> {
    for series in series {
        let mut missing = None;
        let mut check = |id: &str| {
            if !id.is_empty() && !names.contains(id) {
                missing = Some(id.to_owned());
            }
        };
        series.visit_columns(&mut check);
        series.visit_composite_columns(&mut check);
        if let Some(id) = missing {
            return Err(invalid(format!("unregistered source column: {id}")));
        }
    }
    Ok(())
}

pub(super) fn validate_percent_stacks(
    config: &Config,
    series: &[SeriesConfig],
    minimum: impl Fn(&str) -> Option<f64>,
) -> PyResult<()> {
    for spec in series {
        let groups = config.bar_groups_of(config.layer_of_series(&spec.series_id));
        if spec.render_type.category_bars().is_some()
            && groups.mode == renderer::CategoryBarMode::PercentStacked
        {
            let (_, values) = spec.category_bar_columns(groups.direction);
            if minimum(values).is_some_and(|value| value.is_finite() && value < 0.) {
                return Err(invalid(format!(
                    "percent_stacked bars require nonnegative values (series {:?})",
                    spec.series_id
                )));
            }
        }
    }
    Ok(())
}

pub(super) fn rebind_category_columns(
    series: &mut [SeriesConfig],
    bindings: &str,
    count: impl Fn(&str) -> Option<usize>,
) -> PyResult<()> {
    let bindings: HashMap<String, [String; 2]> = parse(bindings)?;
    for (id, [x, y]) in bindings {
        let spec = series
            .iter_mut()
            .find(|spec| spec.series_id == id)
            .ok_or_else(|| invalid(format!("unknown category bar series: {id}")))?;
        let renderer::DataRenderType::CategoryBars(bars) = &mut spec.render_type else {
            return Err(invalid(
                "only category bars can extend their category columns",
            ));
        };
        let rows = count(&x)
            .filter(|rows| Some(*rows) == count(&y))
            .ok_or_else(|| invalid("category columns need the same number of rows"))?;
        if !bars.labels.text.is_empty() {
            bars.labels.text.resize(rows, String::new());
        }
        if !bars.labels.offsets.is_empty() {
            bars.labels.offsets.resize(rows, [0., 0.]);
        }
        spec.x_column = x;
        spec.y_column = y;
    }
    Ok(())
}

pub(super) fn subplot_element(target: &str) -> Option<(usize, &str)> {
    let (index, element) = target.strip_prefix("subplot_")?.split_once(':')?;
    Some((index.parse().ok()?, element))
}

pub(super) fn validate_range_rows(
    series: &[SeriesConfig],
    count: impl Fn(&str) -> Option<usize>,
) -> PyResult<()> {
    for spec in series {
        if let Some(progress) = spec
            .render_type
            .range_bars()
            .and_then(|bars| bars.progress.as_ref())
            && let Some(rows) = count(&spec.x_column)
            && count(&progress.column) != Some(rows)
        {
            return Err(invalid(format!(
                "series {} needs one progress value per bar ({} rows)",
                spec.series_id, rows
            )));
        }
        let Some(links) = spec.render_type.range_links() else {
            continue;
        };
        let Some(bars) = series.iter().find(|s| s.series_id == links.bars) else {
            return Err(invalid(format!("unknown range bar series: {}", links.bars)));
        };
        let Some(range) = bars.render_type.range_bars() else {
            return Err(invalid(format!("{} is not a range bar series", links.bars)));
        };
        let Some(rows) = [&bars.x_column, &bars.y_column, &range.start]
            .into_iter()
            .map(|id| count(id))
            .collect::<Option<Vec<_>>>()
            .and_then(|counts| counts.into_iter().min())
        else {
            continue;
        };
        for link in &links.links {
            if link.from as usize >= rows || link.to as usize >= rows {
                return Err(invalid(format!(
                    "range link {} → {} is outside series {} ({} rows)",
                    link.from, link.to, links.bars, rows,
                )));
            }
        }
    }
    Ok(())
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Identity {
    figure: String,
    panels: Vec<Panel>,
    layout: Option<Grid>,
    groups: HashMap<String, Shared>,
    retired: Vec<String>,
    #[serde(default)]
    tick_modes: HashMap<String, HashMap<String, TickMode>>,
    #[serde(default)]
    energy_units: HashMap<String, String>,
    #[serde(default)]
    theme: Option<String>,
}
#[derive(Deserialize)]
enum TickMode {
    Auto,
    Fixed,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Panel {
    id: String,
    overlays: Vec<String>,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Shared {
    axis: String,
    members: Vec<String>,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Grid {
    grid: Vec<Vec<Option<String>>>,
    placement: HashMap<String, String>,
    row_weights: Vec<f64>,
    column_weights: Vec<f64>,
    gap: f64,
    size: [u32; 2],
}

pub(super) fn validate_identity(
    value: Option<&Value>,
    config: &Config,
    schema: u32,
) -> PyResult<()> {
    let Some(value) = value else {
        return if schema == 1 {
            Ok(())
        } else {
            Err(invalid("schema 2 requires identity metadata"))
        };
    };
    if schema != 2 {
        return Err(invalid("identity metadata requires schema version 2"));
    }
    let meta: Identity = serde_json::from_value(value.clone()).map_err(invalid)?;
    if let Some(theme) = &meta.theme {
        renderer::theme::ThemeFamily::parse(theme).map_err(invalid)?;
    }
    let mut ids = HashSet::new();
    let mut register = |id: &str| -> PyResult<()> {
        if id.is_empty() {
            return Err(invalid("object IDs must be nonempty strings"));
        }
        if !ids.insert(id.to_owned()) {
            return Err(invalid("duplicate document object ID"));
        }
        Ok(())
    };
    register(&meta.figure)?;
    if meta.panels.len() != config.subplots.len() + 1 {
        return Err(invalid("panel identities must match document panels"));
    }
    for (i, panel) in meta.panels.iter().enumerate() {
        register(&panel.id)?;
        let cfg = if i == 0 {
            config
        } else {
            &config.subplots[i - 1].config
        };
        if panel.overlays.len() != cfg.overlays.len() {
            return Err(invalid("overlay identities must match document overlays"));
        }
        for id in &panel.overlays {
            register(id)?;
        }
    }
    let panel_ids: HashSet<_> = meta.panels.iter().map(|p| p.id.as_str()).collect();
    if meta
        .energy_units
        .iter()
        .any(|(owner, unit)| !panel_ids.contains(owner.as_str()) || unit.trim().is_empty())
    {
        return Err(invalid("energy units must reference existing panels"));
    }
    for (owner, modes) in &meta.tick_modes {
        let sides: &[&str] = if panel_ids.contains(owner.as_str()) {
            &["bottom_x", "top_x", "left_y", "right_y"]
        } else if meta.panels.iter().any(|p| p.overlays.contains(owner)) {
            &["x_axis", "y_axis"]
        } else {
            return Err(invalid("tick mode references unknown axes owner"));
        };
        if modes.keys().any(|key| !sides.contains(&key.as_str())) {
            return Err(invalid("unknown tick mode axis"));
        }
    }
    if meta.retired.iter().collect::<HashSet<_>>().len() != meta.retired.len() {
        return Err(invalid("duplicate retired identity"));
    }
    for group in meta.groups.values() {
        if !matches!(group.axis.as_str(), "x" | "y")
            || group.members.len() < 2
            || group.members.iter().collect::<HashSet<_>>().len() != group.members.len()
            || group
                .members
                .iter()
                .any(|id| !panel_ids.contains(id.as_str()))
        {
            return Err(invalid("invalid shared-axis group"));
        }
    }
    if let Some(layout) = meta.layout {
        let rows = layout.grid.len();
        let cols = layout.grid.first().map_or(0, Vec::len);
        if rows == 0 || cols == 0 || layout.grid.iter().any(|r| r.len() != cols) {
            return Err(invalid("grid must be nonempty and rectangular"));
        }
        if layout.row_weights.len() != rows
            || layout.column_weights.len() != cols
            || layout
                .row_weights
                .iter()
                .chain(&layout.column_weights)
                .any(|v| !v.is_finite() || *v <= 0.)
            || !layout.gap.is_finite()
            || layout.gap < 0.
            || layout.size.iter().any(|v| *v == 0 || *v > MAX_CANVAS_PX)
        {
            return Err(invalid("invalid grid weights, size or gap"));
        }
        let mut cells: HashMap<&str, Vec<(usize, usize)>> = HashMap::new();
        for (r, row) in layout.grid.iter().enumerate() {
            for (c, slot) in row.iter().enumerate() {
                if let Some(id) = slot {
                    if id.is_empty() {
                        return Err(invalid("slot IDs must be nonempty"));
                    }
                    cells.entry(id).or_default().push((r, c));
                }
            }
        }
        for cells in cells.values() {
            let min_r = cells.iter().map(|p| p.0).min().unwrap();
            let max_r = cells.iter().map(|p| p.0).max().unwrap();
            let min_c = cells.iter().map(|p| p.1).min().unwrap();
            let max_c = cells.iter().map(|p| p.1).max().unwrap();
            if cells.len() != (max_r - min_r + 1) * (max_c - min_c + 1) {
                return Err(invalid("grid spans must be rectangular"));
            }
        }
        let placed: HashSet<_> = layout.placement.values().map(String::as_str).collect();
        let missing_slot = meta.panels.iter().enumerate().any(|(i, p)| {
            !placed.contains(p.id.as_str()) && (i == 0 || config.subplots[i - 1].anchor.is_none())
        });
        if missing_slot
            || !placed.is_subset(&panel_ids)
            || placed.len() != layout.placement.len()
            || layout
                .placement
                .keys()
                .any(|id| !cells.contains_key(id.as_str()))
        {
            return Err(invalid("grid must place each subplot once in a valid slot"));
        }
    }
    Ok(())
}

impl FigureAccess<'_> {
    pub(super) fn refresh_addresses(&mut self) {
        let config = self.data.chart.config();
        let map = HitMap::for_active_layer(config);
        let panel = match config.active_layer() {
            renderer::LayerRef::Subplot(i) | renderer::LayerRef::SubplotOverlay(i, _) => {
                format!("subplot_{i}:")
            }
            _ => String::new(),
        };
        let overlay = match config.active_layer() {
            renderer::LayerRef::Overlay(i) | renderer::LayerRef::SubplotOverlay(_, i) => Some(i),
            _ => None,
        };
        let mut names = vec![
            "data_area".to_string(),
            "chart_title".into(),
            "legend".into(),
            "colorbar".into(),
            "colorbar_axis".into(),
            "colorbar_tick_labels".into(),
            "colorbar_title".into(),
        ];
        for side in ["bottom", "top", "left", "right"] {
            for prefix in ["axis_", "axis_title_", "tick_labels_"] {
                names.push(format!("{prefix}{side}"));
            }
        }
        let mut elements = Vec::new();
        for name in names {
            let local = format!("{panel}{name}");
            if let Some(id) = map.find(&local) {
                elements.push((local, id));
            }
            if let Some(overlay) = overlay {
                let local = format!("{panel}overlay_{overlay}:{name}");
                if let Some(id) = map.find(&local) {
                    elements.push((local, id));
                }
            }
        }
        self.data.hitmap = map;
        self.data.elements = elements;
    }

    pub(super) fn active_element(&self, target: &str) -> Option<HitId> {
        self.data.hitmap.find(target).or_else(|| {
            let panel = match self.data.chart.config().active_layer() {
                renderer::LayerRef::Subplot(i) | renderer::LayerRef::SubplotOverlay(i, _) => {
                    format!("subplot_{i}:")
                }
                _ => String::new(),
            };
            self.data.hitmap.find(&format!("{panel}{target}"))
        })
    }

    pub(super) fn annotation_index(&self, target: &str) -> PyResult<usize> {
        let id = target
            .strip_prefix("annotation:")
            .ok_or_else(|| invalid("unknown annotation target"))?;
        self.data
            .chart
            .config()
            .annotations
            .items
            .iter()
            .position(|a| a.id == id)
            .ok_or_else(|| invalid("annotation no longer exists"))
    }

    pub(super) fn annotation_view(&self) -> PyResult<renderer::ChartView> {
        let started = self.data.host_work.start();
        let chart = Chart::new(gpu::config(self.data.figure_id, self.data.chart.config()));
        let result = self
            .renderer
            .create_chart_view(
                &chart,
                chart.config().chart_area.0,
                renderer::ViewOptions::new(),
            )
            .map_err(runtime);
        self.data.host_work.finish("annotation_view", started);
        result
    }
}
