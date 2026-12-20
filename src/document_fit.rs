//! Fit each coordinate owner, unioning linked domains before choosing ranges.
use super::*;
use renderer::FitExtent;

/// Bounds for one immutable pair of source columns, before axis transforms,
/// offsets or padding. A change of primitive can make an isolated point visible.
pub(super) struct XyBounds {
    columns: [String; 2],
    mode: renderer::GpuSeriesFitMode,
    pub errors: [Option<renderer::data_config::ErrorRef>; 2],
    pub bounds: [FitExtent; 2],
}

impl XyBounds {
    pub fn new(spec: &SeriesConfig, bounds: [FitExtent; 2]) -> Option<Self> {
        let renderer::DataRenderType::Xy(xy) = &spec.render_type else {
            return None;
        };
        Some(Self {
            columns: [spec.x_column.clone(), spec.y_column.clone()],
            mode: renderer::GpuSeriesFitMode::from_render_type(&spec.render_type)?,
            errors: xy
                .errors
                .as_ref()
                .map_or([None, None], |e| [e.x.clone(), e.y.clone()]),
            bounds,
        })
    }

    pub fn same_pair(&self, spec: &SeriesConfig) -> bool {
        self.columns[0] == spec.x_column && self.columns[1] == spec.y_column
    }

    pub fn matches(&self, spec: &SeriesConfig) -> bool {
        let renderer::DataRenderType::Xy(xy) = &spec.render_type else {
            return false;
        };
        self.same_pair(spec)
            && Some(self.mode) == renderer::GpuSeriesFitMode::from_render_type(&spec.render_type)
            && match &xy.errors {
                None => self.errors == [None, None],
                Some(e) => self.errors[0] == e.x && self.errors[1] == e.y,
            }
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

/// Each series owns immutable input columns. Only one reduction is retained,
/// so changing the scale repeatedly does not grow the cache.
pub(super) enum DrawnBounds {
    Xy(XyBounds),
    Vector(VectorFactors, [FitExtent; 2]),
}

impl DrawnBounds {
    pub fn new(spec: &SeriesConfig, bounds: [FitExtent; 2]) -> Option<Self> {
        if let Some(factors) = VectorFactors::for_series(spec) {
            return Some(Self::Vector(factors, bounds));
        }
        XyBounds::new(spec, bounds).map(Self::Xy)
    }

    pub fn get(&self, spec: &SeriesConfig) -> Option<[FitExtent; 2]> {
        match self {
            Self::Xy(xy) if xy.matches(spec) => Some(xy.bounds),
            Self::Vector(factors, bounds) if Some(*factors) == VectorFactors::for_series(spec) => {
                Some(*bounds)
            }
            _ => None,
        }
    }
}

/// Apply a series constructor's edits to shared axes before the renderer
/// normalizes a follower panel from its owner. Both hosts use this path.
pub(super) fn addition_config(json: &str, previous: &Config) -> PyResult<Config> {
    let mut config: Config = parse(json)?;
    config.sync_subplot_links(Some(previous));
    validate_config(&config)?;
    Ok(config)
}

pub(super) fn fit_added_panel(config: &Config, added: &[SeriesConfig]) -> bool {
    let active = config.active_layer();
    matches!(
        active,
        renderer::LayerRef::Base | renderer::LayerRef::Subplot(_)
    ) && !added.is_empty()
        && added
            .iter()
            .all(|spec| config.layer_of_series(&spec.series_id) == active)
}

pub(super) fn energy_extent(spec: &SeriesConfig, series: &[SeriesConfig]) -> FitExtent {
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

pub(super) fn include_energy_levels(
    chart: &mut Chart,
    layer: renderer::LayerRef,
    series: &[SeriesConfig],
    padding: f64,
) {
    let config = chart.config();
    let mut extent = FitExtent::EMPTY;
    let mut has_other_data = false;
    for spec in series {
        if config.series_fit_roles(layer, &spec.series_id).1 {
            extent.union(&energy_extent(spec, series));
            has_other_data |= (!spec.is_dataless() && spec.render_type.range_links().is_none())
                || spec.render_type.feynman().is_some();
        }
    }
    if !extent.min.is_finite() {
        return;
    }
    let extent = drawable_extent(scaling_axes(config, layer).1, extent);
    if !has_other_data {
        chart.auto_fit_layer_extent(layer, &FitExtent::EMPTY, &extent, padding);
        return;
    }
    // The native renderer already fit the ordinary sources. Union the two
    // independently padded ranges so neither side receives padding twice.
    let bounds = |config: &Config| {
        let axis = scaling_axes(config, layer).1;
        (axis.min, axis.max)
    };
    let mut candidate = Chart::as_given(config.clone());
    candidate.auto_fit_layer_extent(layer, &FitExtent::EMPTY, &extent, padding);
    let (a, b) = bounds(config);
    let (c, d) = bounds(candidate.config());
    if c < a || d > b {
        let mut merged = FitExtent::point(a);
        for value in [b, c, d] {
            merged.union(&FitExtent::point(value));
        }
        chart.auto_fit_layer_extent(layer, &FitExtent::EMPTY, &merged, 0.);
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
    extents: &[[FitExtent; 2]],
    padding: f64,
    active_only: bool,
) -> Config {
    let mut result = Chart::new(config.clone());
    for layer in layers(config, active_only) {
        let mut x = FitExtent::EMPTY;
        let mut y = FitExtent::EMPTY;
        for (spec, extent) in series.iter().zip(extents) {
            let (fit_x, fit_y) = config.series_fit_roles(layer, &spec.series_id);
            let (member_x, member_y) =
                Chart::line_offset_fit_extents(config, &spec.series_id, extent[0], extent[1]);
            if let renderer::DataRenderType::Xy(xy) = &spec.render_type
                && let Some(stem) = &xy.stem
            {
                if stem.direction == renderer::data_config::CategoryBarDirection::Horizontal {
                    if fit_x {
                        x.union(&FitExtent::point(stem.baseline));
                    }
                } else if fit_y {
                    y.union(&FitExtent::point(stem.baseline));
                }
            }
            if fit_x {
                x.union(&member_x);
            }
            if fit_y {
                y.union(&member_y);
                if let renderer::DataRenderType::Xy(renderer::XySeries {
                    line: Some(line), ..
                }) = &spec.render_type
                    && let Some(renderer::data_config::LineFill::ToBaseline(baseline)) =
                        line.fill.as_ref()
                {
                    y.union(&FitExtent::point(*baseline));
                }
            }
        }
        let (x_axis, y_axis) = scaling_axes(config, layer);
        let x = drawable_extent(x_axis, x);
        let y = drawable_extent(y_axis, y);
        result.auto_fit_layer_extent(layer, &x, &y, padding);
    }
    result.config().clone()
}

pub(super) fn set_range(config: &Config, axis: &str, min: f64, max: f64) -> PyResult<Config> {
    let mut result = config.clone();
    let (panel, overlay) = match config.active_layer() {
        renderer::LayerRef::Subplot(i) => (i + 1, None),
        renderer::LayerRef::SubplotOverlay(i, o) => (i + 1, Some(o)),
        renderer::LayerRef::Overlay(i) => (0, Some(i)),
        _ => (0, None),
    };
    let cfg = if panel == 0 {
        &mut result
    } else {
        &mut result.subplots[panel - 1].config
    };
    let mut local = cfg.clone();
    let own_x = overlay.is_some_and(|i| !cfg.overlays[i].link_x);
    let own_y = overlay.is_some_and(|i| !cfg.overlays[i].link_y);
    if own_x && axis == "x" {
        local.bottom_x = cfg.overlays[overlay.unwrap()].x_axis.clone();
    }
    if own_y && axis == "y" {
        local.left_y = cfg.overlays[overlay.unwrap()].y_axis.clone();
    }
    let mut chart = Chart::new(local);
    match axis {
        "x" => chart.set_x_range(min, max),
        "y" => chart.set_y_range(min, max),
        _ => return Err(invalid("axis must be x or y")),
    };
    if own_x && axis == "x" {
        cfg.overlays[overlay.unwrap()].x_axis = chart.config().bottom_x.clone();
    } else if own_y && axis == "y" {
        cfg.overlays[overlay.unwrap()].y_axis = chart.config().left_y.clone();
    } else if axis == "y" && cfg.view_3d().is_some() {
        cfg.left_y = chart.config().left_y.clone();
    } else {
        *cfg = chart.config().clone();
    }
    result.sync_subplot_links(Some(config));
    Ok(result)
}
