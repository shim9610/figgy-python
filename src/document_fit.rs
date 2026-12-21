//! Fit each coordinate owner, unioning linked domains before choosing ranges.
use super::*;
use renderer::FitExtent;

/// One reduced domain per immutable series. Markers can expose an isolated
/// point, shading changes the cell lattice, and vector scale changes tips.
/// Offsets, stems, fill baselines and padding are applied after lookup.
pub(super) struct DrawnBounds {
    columns: [String; 2],
    mode: renderer::GpuSeriesFitMode,
    hexagonal: bool,
    factors: Option<VectorFactors>,
    pub errors: [Option<renderer::data_config::ErrorRef>; 2],
    pub bounds: [FitExtent; 2],
}

impl DrawnBounds {
    fn is_hexagonal(spec: &SeriesConfig) -> bool {
        matches!(&spec.render_type, renderer::DataRenderType::Field(field)
            if field.matrix.grid_layout == renderer::data_config::GridLayout::Hexagonal)
    }

    pub fn new(spec: &SeriesConfig, bounds: [FitExtent; 2]) -> Option<Self> {
        Some(Self {
            columns: [spec.x_column.clone(), spec.y_column.clone()],
            mode: renderer::GpuSeriesFitMode::from_render_type(&spec.render_type)?,
            hexagonal: Self::is_hexagonal(spec),
            factors: VectorFactors::for_series(spec),
            errors: identity::error_columns(spec).map(|e| e.cloned()),
            bounds,
        })
    }

    pub fn same_pair(&self, spec: &SeriesConfig) -> bool {
        self.columns[0] == spec.x_column && self.columns[1] == spec.y_column
    }

    pub fn get(&self, spec: &SeriesConfig) -> Option<[FitExtent; 2]> {
        (self.same_pair(spec)
            && Some(self.mode) == renderer::GpuSeriesFitMode::from_render_type(&spec.render_type)
            && self.hexagonal == Self::is_hexagonal(spec)
            && self.factors == VectorFactors::for_series(spec)
            && self.errors.each_ref().map(Option::as_ref) == identity::error_columns(spec))
        .then_some(self.bounds)
    }
}

/// Offsets from each anchor, in data units. The 0.19.8 fit kernel
/// measures origin + factor * component, ignoring the drawn pivot
/// (shim9610/figgy#712). Use tail-anchored copies only for fit queries.
/// Source columns, drawing, selection, and the saved document stay intact.
#[derive(Clone, Copy, PartialEq)]
pub(super) struct VectorFactors(pub f64, pub Option<f64>);

impl VectorFactors {
    pub fn for_series(spec: &SeriesConfig) -> Option<Self> {
        use renderer::data_config::{VectorComponents, VectorPivot, VectorScale};
        let renderer::DataRenderType::Vector(vector) = &spec.render_type else {
            return None;
        };
        let (VectorComponents::Points { .. }, VectorScale::Data { factor }) =
            (&vector.components, &vector.style.scale)
        else {
            return None;
        };
        Some(match vector.style.pivot {
            VectorPivot::Tail => Self(*factor, None),
            VectorPivot::Middle => Self(factor * 0.5, Some(factor * -0.5)),
            VectorPivot::Tip => Self(-factor, None),
        })
    }

    pub fn project(self, spec: &mut SeriesConfig) -> Option<SeriesConfig> {
        use renderer::data_config::{VectorPivot, VectorScale};
        let renderer::DataRenderType::Vector(vector) = &mut spec.render_type else {
            return None;
        };
        vector.style.pivot = VectorPivot::Tail;
        vector.style.scale = VectorScale::Data { factor: self.0 };
        let factor = self.1?;
        let mut other = spec.clone();
        if let renderer::DataRenderType::Vector(vector) = &mut other.render_type {
            vector.style.scale = VectorScale::Data { factor };
        }
        Some(other)
    }
}

/// Apply a series constructor's edits to shared axes before the renderer
/// normalizes a follower panel from its owner. Both hosts use this path.
pub(super) fn addition_config(json: &str, previous: &Config) -> PyResult<Config> {
    let mut config: Config = parse(json)?;
    config.sync_subplot_links(Some(previous));
    validate_config(&config)?;
    refit_subplots(&mut config);
    Ok(config)
}

/// Chart::new fits the whole document when the root is fitted. A fixed
/// document can still have panels opted into fitting by set_plot_bounds().
/// Measure them in context so the renderer uses the drawn subplot text scale
/// and linked axes. Keep the stored frames and all manually placed panels.
fn refit_subplots(config: &mut Config) {
    if config.layout_state.is_fitted()
        || !config
            .subplots
            .iter()
            .any(|p| p.config.layout_state.is_fitted())
    {
        return;
    }
    let measure = CpuTextMeasure::for_style(&config.draw_style);
    let fitted = renderer::layout::auto_layout(config, &measure);
    let before = config.has_insets().then(|| config.clone());
    for (panel, mut measured) in config.subplots.iter_mut().zip(fitted.subplots) {
        if panel.config.layout_state.is_fitted() {
            measured.config.chart_area = panel.config.chart_area.clone();
            panel.config = measured.config;
        }
    }
    if let Some(before) = before {
        config.follow_parent_areas(&before, None);
    }
}

/// Only the focused layer and highlighted data are transient. Compare
/// everything else, including subplot styles and linked axis geometry.
pub(super) fn same_draw_inputs(config: &mut Config, previous: &Config) -> bool {
    let active = config.active_layer();
    config.set_active_layer(previous.active_layer());
    let selection = std::mem::replace(&mut config.picked_data, previous.picked_data.clone());
    let unchanged = &*config == previous;
    config.picked_data = selection;
    config.set_active_layer(active);
    unchanged
}

/// Both hosts already hold the renderer's measured layout. Changing only
/// the pointer layer or highlighted datum preserves bands, legend and ink.
/// Return whether those draw inputs match the previously accepted chart.
pub(super) fn edited_chart(
    mut config: Config,
    previous: &Config,
    series: &[SeriesConfig],
    previous_series: Option<&[SeriesConfig]>,
) -> (Chart, bool) {
    if previous_series.is_none() && same_draw_inputs(&mut config, previous) {
        return (Chart::as_given(config), true);
    }
    identity::refresh_legends(&mut config, series, previous_series);
    refit_subplots(&mut config);
    (Chart::new(config), false)
}

/// Constructors bypass the settings transaction. Rebuild an existing
/// automatic key in the same registration as its new labelled series.
pub(super) fn extended_chart(
    config: &Config,
    series: &[SeriesConfig],
    start: usize,
) -> Option<Chart> {
    if !series[start..].iter().any(|s| s.label.is_some()) || !identity::has_legend(config) {
        return None;
    }
    let mut next = config.clone();
    identity::refresh_legends(&mut next, series, Some(&series[..start]));
    if &next == config {
        return None;
    }
    refit_subplots(&mut next);
    Some(Chart::new(next))
}

pub(super) fn fit_added_panel(config: &Config, added: &[SeriesConfig]) -> bool {
    let active = config.active_layer();
    !added.is_empty()
        && added
            .iter()
            .all(|spec| config.layer_of_series(&spec.series_id) == active)
}

fn energy_extent(spec: &SeriesConfig, series: &[SeriesConfig]) -> FitExtent {
    let Some(diagram) = spec.render_type.energy_levels() else {
        return FitExtent::EMPTY;
    };
    let source = diagram
        .source
        .as_ref()
        .and_then(|id| {
            series
                .iter()
                .find(|s| &s.series_id == id)?
                .render_type
                .energy_levels()
        })
        .unwrap_or(diagram);
    let Some((min, max)) = source.energy_extent(diagram.show) else {
        return FitExtent::EMPTY;
    };
    let min_positive = if min > 0. {
        Some(min)
    } else {
        source
            .levels
            .iter()
            .filter(|level| level.role.drawn_in(diagram.show))
            .map(|level| level.energy)
            .chain(source.limits.iter().map(|limit| limit.energy))
            .filter(|energy| energy.is_finite() && *energy > 0.)
            .reduce(f64::min)
    };
    FitExtent {
        min,
        max,
        min_positive,
    }
}

fn scaling_axes(
    config: &Config,
    layer: renderer::LayerRef,
) -> (
    &renderer::config::AxisOptions,
    &renderer::config::AxisOptions,
) {
    let panel = match layer {
        renderer::LayerRef::Subplot(i) | renderer::LayerRef::SubplotOverlay(i, _) => {
            &config.subplots[i].config
        }
        _ => config,
    };
    let overlay = match layer {
        renderer::LayerRef::Overlay(i) | renderer::LayerRef::SubplotOverlay(_, i) => Some(i),
        _ => None,
    };
    panel.scaling_axes(overlay)
}

// Figgy 0.19.8 expands constant extents before discarding nonpositive
// values for a log scale. When just one distinct positive value remains,
// give it the same extent as an all-positive constant data set.
fn drawable_extent(axis: &renderer::config::AxisOptions, extent: FitExtent) -> FitExtent {
    if axis.scale == renderer::config::AxisScale::Logarithmic
        && extent.min <= 0.
        && extent.min_positive == Some(extent.max)
    {
        FitExtent::point(extent.max)
    } else {
        extent
    }
}

/// Only source lookup depends on the host. Keep measured XY extents even
/// when other series in the same document use records or categorical axes.
impl FigureAccess<'_> {
    pub(super) fn native_fit_config(
        &mut self,
        padding: f64,
        active_only: bool,
    ) -> PyResult<Config> {
        use renderer::DataRenderType as Kind;
        let mut extents = self.drawn_fit_extents(None, active_only)?;
        let config = self.data.chart.config();
        let series = &self.data.series;
        let id = self.data.figure_id;
        let pool = self.renderer.pool();
        let special_axes = config.view_3d().is_some()
            || config.parallel().is_some()
            || config
                .subplots
                .iter()
                .any(|p| p.config.view_3d().is_some() || p.config.parallel().is_some())
            || series.iter().any(|s| s.render_type.feynman().is_some());
        let uses_groups = series.iter().any(|s| {
            matches!(
                s.render_type,
                Kind::CategoryBars(_) | Kind::RangeBars(_) | Kind::BoxPlot(_)
            )
        });
        let scoped = (special_axes || uses_groups)
            .then(|| (gpu::config(id, config), gpu::series(id, series)));
        let mut categories = std::collections::HashSet::new();
        for (index, (s, entry)) in series.iter().zip(&mut extents).enumerate() {
            if entry.is_some() || !in_scope(config, s, active_only) {
                continue;
            }
            if s.is_dataless()
                || s.render_type.range_links().is_some()
                || s.render_type.parallel().is_some()
            {
                continue;
            }
            if let Some((cfg, specs)) = &scoped {
                let item = &specs[index];
                let layer = cfg.layer_of_series(&item.series_id);
                let grouped = match &item.render_type {
                    Kind::CategoryBars(_) => {
                        if !categories.insert(layer) {
                            continue;
                        }
                        let (mut value, dir) =
                            renderer::category_bar_value_extent(pool, cfg, layer, specs)
                                .map_err(runtime)?;
                        self.data
                            .category_stacks
                            .refine(&mut value, config, layer, series);
                        Some((value, FitExtent::EMPTY, dir))
                    }
                    Kind::BoxPlot(_) => {
                        let (value, dir) = renderer::box_plot_value_extent(
                            pool,
                            cfg,
                            layer,
                            std::slice::from_ref(item),
                        )
                        .map_err(runtime)?;
                        Some((value, FitExtent::EMPTY, dir))
                    }
                    Kind::RangeBars(_) => {
                        Some(renderer::range_bar_extents(pool, cfg, item).map_err(runtime)?)
                    }
                    _ => None,
                };
                if let Some((value, position, dir)) = grouped {
                    *entry = Some(oriented(dir, position, value));
                    continue;
                }
            }
            let column =
                |name| Chart::slot_extent(pool, &gpu::column_id(id, name)).map_err(runtime);
            *entry = Some([column(&s.x_column)?, column(&s.y_column)?]);
        }
        let extents = extents
            .into_iter()
            .map(|entry| entry.unwrap_or([FitExtent::EMPTY; 2]))
            .collect();
        let result = fit(config, series, extents, padding, active_only)?;
        if !special_axes {
            return Ok(result);
        }
        // The renderer owns 3-D heights, parallel axes and the text layout
        // of Feynman diagrams. Limit those operations to their own layers.
        let (_, mut specs) = scoped.unwrap();
        // Use the same projection for the renderer's conservative Z bounds.
        // Neither query registers the additional half of a centred arrow.
        let extra: Vec<_> = specs
            .iter_mut()
            .filter(|s| s.z_column.is_some())
            .filter_map(|s| VectorFactors::for_series(s)?.project(s))
            .collect();
        specs.extend(extra);
        let mut chart = Chart::as_given(gpu::config(id, &result));
        for layer in layers(&result, active_only) {
            chart
                .auto_fit_view_3d_z(pool, layer, &specs, padding)
                .map_err(runtime)?;
            if specs.iter().any(|s| {
                s.render_type.feynman().is_some()
                    && chart.config().series_fit_roles(layer, &s.series_id) != (false, false)
            }) {
                chart
                    .auto_fit_layer_union(pool, layer, &specs, padding)
                    .map_err(runtime)?;
            }
            if matches!(
                layer,
                renderer::LayerRef::Base
                    | renderer::LayerRef::Annotations
                    | renderer::LayerRef::Subplot(_)
            ) {
                let local = match layer {
                    renderer::LayerRef::Subplot(i) => &chart.config().subplots[i].config,
                    _ => chart.config(),
                };
                if local.parallel().is_some() {
                    let own: Vec<_> = specs
                        .iter()
                        .filter(|s| chart.config().series_fit_roles(layer, &s.series_id).1)
                        .cloned()
                        .collect();
                    let mut panel = Chart::as_given(local.clone());
                    panel
                        .auto_fit_parallel_axes(pool, &own, padding)
                        .map_err(runtime)?;
                    if let renderer::LayerRef::Subplot(i) = layer {
                        chart.config_mut().subplots[i].config = panel.config().clone();
                    } else {
                        chart = panel;
                    }
                }
            }
        }
        Ok(gpu::local_config(id, chart.config()))
    }
}

pub(super) fn uses_paired_xy(spec: &SeriesConfig) -> bool {
    matches!(
        renderer::GpuSeriesFitMode::from_render_type(&spec.render_type),
        Some(renderer::GpuSeriesFitMode::Paired(_))
    ) && !matches!(spec.render_type, renderer::DataRenderType::Vector(_))
}

// The renderer fits a linked Y through its overlay, but a linked X
// through its parent. When fitting just that overlay, include the X
// domain of the parent group without changing the parent's Y range.
fn shared_x_owner(config: &Config) -> Option<renderer::LayerRef> {
    let layer = config.active_layer();
    config
        .overlay_of_layer(layer)
        .filter(|overlay| overlay.link_x)?;
    Some(interaction::base_layer(interaction::panel_index(layer)))
}

pub(super) fn in_scope(config: &Config, series: &SeriesConfig, active_only: bool) -> bool {
    !active_only
        || config.series_fit_roles(config.active_layer(), &series.series_id) != (false, false)
        || shared_x_owner(config)
            .is_some_and(|owner| config.series_fit_roles(owner, &series.series_id).0)
}

pub(super) fn oriented(
    direction: renderer::CategoryBarDirection,
    position: FitExtent,
    value: FitExtent,
) -> [FitExtent; 2] {
    if direction == renderer::CategoryBarDirection::Horizontal {
        [value, position]
    } else {
        [position, value]
    }
}

pub(super) fn layers(config: &Config, active_only: bool) -> Vec<renderer::LayerRef> {
    if active_only {
        return vec![config.active_layer()];
    }
    let mut layers = vec![renderer::LayerRef::Base];
    layers.extend((0..config.overlays.len()).map(renderer::LayerRef::Overlay));
    for (i, subplot) in config.subplots.iter().enumerate() {
        layers.push(renderer::LayerRef::Subplot(i));
        layers.extend(
            (0..subplot.config.overlays.len()).map(|o| renderer::LayerRef::SubplotOverlay(i, o)),
        );
    }
    layers
}

pub(super) fn fit(
    config: &Config,
    series: &[SeriesConfig],
    mut extents: Vec<[FitExtent; 2]>,
    padding: f64,
    active_only: bool,
) -> PyResult<Config> {
    use renderer::data_config::{BarOrientation, CategoryBarDirection, LineFill};
    // Add baselines and diagram coordinates before applying offsets. Do
    // this once per series, independent of how many layers share its axes.
    for (s, [x, y]) in series.iter().zip(&mut extents) {
        if !in_scope(config, s, active_only) {
            continue;
        }
        match &s.render_type {
            renderer::DataRenderType::Histogram(hist) => {
                let axis = if hist.bar.orientation == BarOrientation::Vertical {
                    y
                } else {
                    x
                };
                axis.union(&FitExtent::point(hist.bar.baseline));
            }
            renderer::DataRenderType::Feynman(diagram) => {
                for [a, b] in diagram.positions().map_err(invalid)? {
                    x.union(&FitExtent::point(a));
                    y.union(&FitExtent::point(b));
                }
            }
            renderer::DataRenderType::EnergyLevels(_) => y.union(&energy_extent(s, series)),
            renderer::DataRenderType::Xy(xy) => {
                if let Some(stem) = &xy.stem {
                    let base = FitExtent::point(stem.baseline);
                    if stem.direction == CategoryBarDirection::Horizontal {
                        x.union(&base);
                    } else {
                        y.union(&base);
                    }
                }
                if let Some(LineFill::ToBaseline(base)) =
                    xy.line.as_ref().and_then(|line| line.fill.as_ref())
                {
                    y.union(&FitExtent::point(*base));
                }
            }
            _ => {}
        }
    }
    let mut result = Chart::new(config.clone());
    // For a full fit the parent is already included in layers().
    let shared_x = if active_only {
        shared_x_owner(config)
    } else {
        None
    };
    for layer in layers(config, active_only) {
        let mut x = FitExtent::EMPTY;
        let mut y = FitExtent::EMPTY;
        for (spec, extent) in series.iter().zip(&extents) {
            let (mut fit_x, fit_y) = config.series_fit_roles(layer, &spec.series_id);
            if let Some(owner) = shared_x {
                fit_x = config.series_fit_roles(owner, &spec.series_id).0;
            }
            if !fit_x && !fit_y {
                continue;
            }
            let (member_x, member_y) =
                Chart::line_offset_fit_extents(config, &spec.series_id, extent[0], extent[1]);
            if fit_x {
                x.union(&member_x);
            }
            if fit_y {
                y.union(&member_y);
            }
        }
        let (x_axis, y_axis) = scaling_axes(config, layer);
        let x = drawable_extent(x_axis, x);
        let y = drawable_extent(y_axis, y);
        if let Some(owner) = shared_x {
            result.auto_fit_layer_extent(owner, &x, &FitExtent::EMPTY, padding);
        }
        result.auto_fit_layer_extent(layer, &x, &y, padding);
    }
    Ok(result.config().clone())
}

pub(super) fn set_range(
    config: &Config,
    axis: &str,
    min: f64,
    max: f64,
    inverted: Option<bool>,
) -> PyResult<Config> {
    let mut result = config.clone();
    let (subplot, overlay) = view_gesture::layer_parts(config.active_layer());
    let cfg = if let Some(index) = subplot {
        &mut result
            .subplots
            .get_mut(index)
            .ok_or_else(|| invalid("unknown range subplot"))?
            .config
    } else {
        &mut result
    };
    if overlay.is_some_and(|i| i >= cfg.overlays.len()) {
        return Err(invalid("unknown range overlay"));
    }
    let mut local = cfg.clone();
    let own_x = overlay.filter(|&i| axis == "x" && !cfg.overlays[i].link_x);
    let own_y = overlay.filter(|&i| axis == "y" && !cfg.overlays[i].link_y);
    if let Some(i) = own_x {
        local.bottom_x = cfg.overlays[i].x_axis.clone();
    }
    if let Some(i) = own_y {
        local.left_y = cfg.overlays[i].y_axis.clone();
    }
    // Range and direction must reach the link root together. Once a range
    // has reached the root, its direction wins over a subsequent member edit.
    if let Some(inverted) = inverted {
        let (primary, opposite) = if axis == "x" {
            (&mut local.bottom_x, &mut local.top_x)
        } else {
            (&mut local.left_y, &mut local.right_y)
        };
        primary.inverted = inverted;
        opposite.inverted = inverted;
    }
    let mut chart = Chart::new(local);
    match axis {
        "x" => chart.set_x_range(min, max),
        "y" => chart.set_y_range(min, max),
        _ => return Err(invalid("axis must be x or y")),
    };
    if let Some(i) = own_x {
        cfg.overlays[i].x_axis = chart.config().bottom_x.clone();
    } else if let Some(i) = own_y {
        cfg.overlays[i].y_axis = chart.config().left_y.clone();
    } else if axis == "y" && (cfg.view_3d().is_some() || cfg.ternary().is_some()) {
        cfg.left_y = chart.config().left_y.clone();
    } else {
        *cfg = chart.config().clone();
    }
    result.sync_subplot_links(Some(config));
    Ok(result)
}
