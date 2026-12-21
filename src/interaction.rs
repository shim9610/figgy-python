//! Host-owned panel focus and automatic routing of visible targets.
use super::*;
use renderer::LayerRef;

pub(super) fn panel_index(layer: LayerRef) -> usize {
    match layer {
        LayerRef::Subplot(i) | LayerRef::SubplotOverlay(i, _) => i + 1,
        _ => 0,
    }
}
pub(super) fn base_layer(index: usize) -> LayerRef {
    if index == 0 {
        LayerRef::Base
    } else {
        LayerRef::Subplot(index - 1)
    }
}
pub(super) fn panel(config: &Config, index: usize) -> &Config {
    if index == 0 {
        config
    } else {
        &config.subplots[index - 1].config
    }
}
pub(super) fn panel_id(identity: Option<&Value>, index: usize) -> String {
    identity
        .and_then(|v| v["panels"][index]["id"].as_str())
        .map(str::to_owned)
        .unwrap_or_else(|| format!("panel_{index}"))
}
pub(super) fn contains(rect: Rect, point: (f32, f32)) -> bool {
    point.0 >= rect.x as f32
        && point.1 >= rect.y as f32
        && point.0 < (rect.x + rect.width) as f32
        && point.1 < (rect.y + rect.height) as f32
}

/// An explicitly focused layer wins inside its own frame, including an
/// overlap. Elsewhere follow the renderer's topmost subplot routing.
pub(super) fn pointer_panel(config: &Config, point: (f32, f32)) -> usize {
    let active = config.active_layer();
    let focused = panel_index(active);
    if config.subplots.is_empty()
        || active == LayerRef::Annotations
        || (active != LayerRef::Base && contains(panel(config, focused).chart_area.0, point))
    {
        return focused;
    }
    config.subplot_at(point.0, point.1).map_or(0, |i| i + 1)
}

pub(super) fn panel_label(config: &Config, identity: Option<&Value>, index: usize) -> String {
    let title: String = panel(config, index)
        .chart_title
        .text
        .segments
        .iter()
        .map(|s| s.text)
        .collect();
    if title.trim().is_empty() {
        panel_id(identity, index)
    } else {
        title
    }
}
#[derive(Default)]
pub(super) struct Focus {
    pub id: Option<String>,
    observed_layer: Option<LayerRef>,
}
impl Focus {
    pub fn index(&self, config: &Config, identity: Option<&Value>) -> Option<usize> {
        self.id
            .as_ref()
            .and_then(|id| (0..=config.subplots.len()).find(|&i| panel_id(identity, i) == *id))
    }
    pub fn select(&mut self, config: &Config, identity: Option<&Value>, index: Option<usize>) {
        self.id = index.map(|i| panel_id(identity, i));
        self.observed_layer = Some(config.active_layer());
    }
    pub fn sync(&mut self, config: &Config, identity: Option<&Value>, selected: bool) {
        if config.subplots.is_empty() {
            self.id = None;
        } else if selected
            || self
                .observed_layer
                .is_some_and(|old| old != config.active_layer())
        {
            self.id = Some(panel_id(identity, panel_index(config.active_layer())));
        } else if self.index(config, identity).is_none() {
            self.id = None;
        }
        self.observed_layer = Some(config.active_layer());
    }
}

/// Every distinct visible decoration under the pointer, with shared elements
/// deduplicated back to their panel owner.
pub(super) fn decorations_at(
    config: &Config,
    index: usize,
    point: (f32, f32),
) -> Vec<(LayerRef, String)> {
    let measure = CpuTextMeasure::for_style(&config.draw_style);
    let mut hits = vec![];
    for layer in config
        .panel_layers()
        .into_iter()
        .filter(|l| panel_index(*l) == index)
        .rev()
    {
        let mut probe = config.clone();
        probe.set_active_layer(probe_layer(config, layer, [point.0, point.1]));
        let map = HitMap::for_active_layer(&probe);
        if let Some(target) = map
            .hit_test(&probe, &measure, point.0, point.1)
            .and_then(|id| map.get(id))
            .map(|e| e.element_id())
        {
            let owner = if target.contains("overlay_") {
                layer
            } else {
                base_layer(index)
            };
            if !hits.iter().any(|(_, t)| *t == target) {
                hits.push((owner, target));
            }
        }
    }
    // A plot background behind a title or axis is not an ambiguous target.
    if hits.iter().any(|(_, t)| !t.ends_with("data_area")) {
        hits.retain(|(_, t)| !t.ends_with("data_area"));
    }
    hits
}
pub(super) fn panels_at(config: &Config, point: (f32, f32)) -> Vec<usize> {
    (0..=config.subplots.len())
        .rev()
        .filter(|&i| contains(panel(config, i).chart_area.0, point))
        .collect()
}

// Base routes into any subplot under the pointer. The annotation layer uses
// the root data axes without that automatic routing. Decorations and data
// queries use it only while probing the panel the host explicitly selected.
fn probe_layer(config: &Config, layer: LayerRef, point: [f32; 2]) -> LayerRef {
    if layer == LayerRef::Base && config.subplot_at(point[0], point[1]).is_some() {
        LayerRef::Annotations
    } else {
        layer
    }
}
pub(super) fn overlapping_panels(config: &Config, index: usize) -> Vec<usize> {
    let a = panel(config, index).chart_area.0;
    (0..=config.subplots.len())
        .rev()
        .filter(|&i| {
            let b = panel(config, i).chart_area.0;
            a.x < b.x + b.width
                && b.x < a.x + a.width
                && a.y < b.y + b.height
                && b.y < a.y + a.height
        })
        .collect()
}
#[derive(Clone)]
pub(super) struct DataHit {
    pub layer: LayerRef,
    pub reference: renderer::config::PickedDataRef,
    pub distance: f32,
    pub extent: Option<f32>,
}
// A fill to an excluded series cannot be drawn by the temporary registry.
fn picker_series(
    input: &[SeriesConfig],
    excluded: &std::collections::HashSet<String>,
) -> Vec<SeriesConfig> {
    use renderer::data_config::{DataRenderType as T, LineFill};
    input
        .iter()
        .filter(|s| {
            !excluded.contains(&s.series_id)
                && !s.render_type.range_links().is_some_and(|link| excluded.contains(&link.bars))
        })
        .cloned()
        .map(|mut s| {
            match &mut s.render_type {
                T::Xy(renderer::XySeries {
                    line: Some(line), ..
                }) if matches!(&line.fill, Some(LineFill::ToSeries(target)) if excluded.contains(target.as_str())) => {
                    line.fill = None;
                }
                _ => {}
            }
            s
        })
        .collect()
}
impl FigureAccess<'_> {
    pub(super) fn prepare_pick_view(&mut self, view: &mut renderer::ChartView) -> PyResult<()> {
        self.renderer
            .prepare_registered(&mut [renderer::RegisteredChartDrawItem {
                chart_id: self.data.chart_id,
                view,
            }])
            .map_err(runtime)?;
        Ok(())
    }

    /// Enumerate all nearby series, including coincident series on the same
    /// axis. Only renderer metadata and compact pick identities change. The
    /// authoritative document, columns, legend and order are restored exactly.
    pub(super) fn pick_panel_candidates(
        &mut self,
        index: usize,
        request: GpuPickRequest,
    ) -> PyResult<Vec<DataHit>> {
        // The probes below can replace the document-coordinate ink masks
        // with masks for a temporary placement or a subset of the series.
        self.data.pick_stamp = None;
        self.renderer
            .enable_gpu_picking_blocking(renderer::PickingOptions::new())
            .map_err(runtime)?;
        let original = self.data.chart.config().clone();
        let original_gpu = gpu::config(self.data.figure_id, &original);
        let offset_panel = panel(&original, index).line_offsets.is_some();
        let mut displayed = renderer::place_document(
            &original_gpu,
            request.display_scale,
            request.display_panel_px,
        );
        let series = self.gpu_series(&self.data.series);
        // The picker reads ink in the same physical placement in which it was
        // recorded. Desktop uses its own document placement within the window.
        displayed.layout_state = renderer::LayoutState::Fixed;
        displayed.picked_data = None;
        let chart = Chart::new(displayed.clone());
        let mut view = self
            .renderer
            .create_chart_view(&chart, displayed.chart_area.0, renderer::ViewOptions::new())
            .map_err(runtime)?;
        let request = GpuPickRequest::new(
            request.canvas_position_px,
            displayed.document_area(),
            1.,
            request.max_distance_px,
        );

        let result = (|| {
            self.renderer
                .chart_mut(self.data.chart_id)
                .and_then(|mut chart| chart.set_config(displayed.clone()))
                .map_err(runtime)?;
            let mut hits = vec![];
            let mut excluded = std::collections::HashSet::new();
            for layer in original
                .panel_layers()
                .into_iter()
                .filter(|l| panel_index(*l) == index)
                .rev()
            {
                self.renderer
                    .chart_mut(self.data.chart_id)
                    .and_then(|mut chart| {
                        chart.set_active_layer(probe_layer(
                            &displayed,
                            layer,
                            request.canvas_position_px,
                        ))
                    })
                    .map_err(runtime)?;
                loop {
                    let remaining = self
                        .renderer
                        .chart(self.data.chart_id)
                        .map(|chart| chart.series())
                        .map_err(runtime)?;
                    if !remaining
                        .iter()
                        .any(|s| original_gpu.layer_of_series(&s.series_id) == layer)
                    {
                        break;
                    }
                    self.prepare_pick_view(&mut view)?;
                    let ticket = self
                        .renderer
                        .chart_mut(self.data.chart_id)
                        .and_then(|mut chart| chart.pick_data(request))
                        .map_err(runtime)?;
                    let Some(pick) = ticket.resolve_blocking().map_err(runtime)? else {
                        break;
                    };
                    let mut reference = pick.to_ref();
                    let extent = match &pick {
                        renderer::PickedData::HistogramBin { extent_px, .. } => *extent_px,
                        _ => None,
                    };
                    if !excluded.insert(reference.series_id().to_owned()) {
                        return Err(runtime("picker repeated an excluded series"));
                    }
                    let hit_layer = original_gpu.layer_of_series(reference.series_id());
                    gpu::local_selection(self.data.figure_id, &mut reference);
                    hits.push(DataHit {
                        layer: hit_layer,
                        reference,
                        distance: pick.distance_px(),
                        extent,
                    });
                    if offset_panel {
                        break;
                    }
                    self.renderer
                        .chart_mut(self.data.chart_id)
                        .and_then(|mut chart| chart.set_series(picker_series(&series, &excluded)))
                        .map_err(runtime)?;
                }
                if offset_panel && !hits.is_empty() {
                    break;
                }
            }
            hits.sort_by(|a, b| a.distance.total_cmp(&b.distance));
            Ok(hits)
        })();
        // Attempt both restorations even after a rejected probe.
        let restore_series = self
            .renderer
            .chart_mut(self.data.chart_id)
            .and_then(|mut chart| chart.set_series(series))
            .map_err(runtime);
        let restore_config = self
            .renderer
            .chart_mut(self.data.chart_id)
            .and_then(|mut chart| chart.set_config(original_gpu))
            .map_err(runtime);
        restore_series?;
        restore_config?;
        result
    }
}

impl FigureAccess<'_> {
    /// Route diagram gestures through the renderer model's public movement API.
    /// Only configuration is copied; source columns stay resident.
    pub(super) fn drag_selected_record(
        &mut self,
        reference: &renderer::config::PickedDataRef,
        dx: f32,
        dy: f32,
        extent: Option<f32>,
    ) -> PyResult<()> {
        use renderer::config::PickedDataRef as R;
        let id = reference.series_id();
        let mut next = self.snapshot();
        let layer = next.config.layer_of_series(id);
        let overlay = match layer {
            LayerRef::Overlay(i) | LayerRef::SubplotOverlay(_, i) => Some(i),
            _ => None,
        };
        let (x, y) = next.config.series_chart(id).scaling_axes(overlay);
        let horizontal = next.config.bar_groups_of(layer).direction
            == renderer::CategoryBarDirection::Horizontal;
        let along = if horizontal {
            if x.inverted { -dx } else { dx }
        } else if y.inverted {
            dy
        } else {
            -dy
        };
        let Some(series) = next.series.iter_mut().find(|s| s.series_id == id) else {
            return Ok(());
        };
        let moved = if let R::HistogramBin { bin_index, .. } = reference {
            let Some(links) = series.render_type.range_links_mut() else {
                return Ok(());
            };
            links.drag_link_exit(*bin_index, along, extent)
        } else if let R::FeynmanLabel { part, index, .. } = reference {
            let Some(diagram) = series.render_type.feynman_mut() else {
                return Ok(());
            };
            diagram.drag_label(*part, *index, dx, dy)
        } else if let R::ValueLabel {
            category_index,
            part,
            ..
        } = reference
        {
            if let (Some(part), Some(levels)) = (part, series.render_type.energy_levels_mut()) {
                levels.drag_label(*part, *category_index, dx, dy)
            } else {
                let count = series.value_label_text().map_or(0, <[String]>::len);
                series.drag_value_label(*category_index, count, dx, dy)
            }
        } else {
            let hit = match reference {
                R::FeynmanVertex { vertex_index, .. } => {
                    renderer::FeynmanHit::Vertex(*vertex_index)
                }
                R::FeynmanPropagator {
                    propagator_index, ..
                } => renderer::FeynmanHit::Propagator(*propagator_index),
                _ => return Ok(()),
            };
            let gpu_id = gpu::column_id(self.data.figure_id, id);
            let moved = self
                .renderer
                .chart_mut(self.data.chart_id)
                .and_then(|mut chart| chart.drag_feynman(&gpu_id, hit, dx, dy))
                .map_err(runtime)?;
            if moved == renderer::layout::NudgeResult::Moved {
                let result = self
                    .renderer
                    .chart(self.data.chart_id)
                    .map(|chart| chart.series())
                    .map_err(runtime)?
                    .iter()
                    .find(|s| s.series_id == gpu_id)
                    .map(|s| s.render_type.clone());
                // Commit through the normal SSOT transaction and history below.
                self.renderer
                    .chart_mut(self.data.chart_id)
                    .and_then(|mut chart| {
                        chart.set_series(gpu::series(self.data.figure_id, &self.data.series))
                    })
                    .map_err(runtime)?;
                series.render_type = result.ok_or_else(|| runtime("dragged series disappeared"))?;
            }
            moved
        };
        if moved == renderer::layout::NudgeResult::Moved {
            self.apply_settings_model(next)?;
        }
        Ok(())
    }
}
