#![allow(deprecated)]
//! Python owns data input and UI; renderer models own accepted chart settings.
use numpy::PyReadonlyArray1;
use pyo3::sync::MutexExt;
use pyo3::{
    exceptions::{PyMemoryError, PyRuntimeError, PyValueError},
    prelude::*,
    types::PyBytes,
};
use renderer::{
    Chart, ChartId, Color, ColumnPairWriter, Config, CpuTextMeasure, GpuPickRequest,
    HiLoColumnSource, HitId, HitMap, Renderer, RendererDevice, Selectable, SeriesConfig, default,
    encode_png,
    gpu::create_instance,
    layout::{ChartArea, Rect, Side},
    resize::ResizeHandle,
    select::{
        AxisElement, AxisLabelElement, AxisTitleElement, ChartTitleElement, ColorBarAxisElement,
        ColorBarElement, ColorBarLabelElement, ColorBarTitleElement, DataAreaElement,
        LegendElement,
    },
    split_f64_to_f32_pair,
};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
mod range_links;
mod review_images;
use std::{
    cell::Cell,
    collections::HashMap,
    sync::{Arc, Mutex},
};

fn runtime(e: impl std::fmt::Display) -> PyErr {
    PyRuntimeError::new_err(e.to_string())
}
fn invalid(e: impl std::fmt::Display) -> PyErr {
    PyValueError::new_err(e.to_string())
}

fn parse<T: serde::de::DeserializeOwned>(json: &str) -> PyResult<T> {
    fn invalid_json(error: serde_json::Error) -> PyErr {
        let message = error.to_string();
        // With float_roundtrip, serde rejects overflow while reading an f32,
        // before validate_model_numbers can report it.
        if message.starts_with("number out of range") {
            return invalid(format!(
                "non-finite or out-of-range floating-point property ({message})"
            ));
        }
        invalid(message)
    }

    let raw = serde_json::from_str::<Value>(json).map_err(invalid_json)?;
    // Internally tagged serde enums buffer their fields before deserialization;
    // serde_ignored cannot observe unknown draw-style parameters inside them.
    if json.contains("\"draw_style\"") {
        fn styles(value: &Value) -> PyResult<()> {
            if let Some(fields) = value.as_object() {
                if let Some(style) = fields.get("draw_style") {
                    let parsed: renderer::config::DrawStyle =
                        serde_json::from_value(style.clone()).map_err(invalid)?;
                    if let Some(fields) = style.as_object() {
                        for key in fields.keys() {
                            if key != "mode"
                                && !draw_style_specs(&parsed).iter().any(|p| p.key == key)
                            {
                                return Err(invalid(format!(
                                    "unknown draw-style parameter: {key}"
                                )));
                            }
                        }
                    }
                }
                if let Some(config) = fields.get("config") {
                    styles(config)?;
                }
                if let Some(items) = fields.get("subplots").and_then(Value::as_array) {
                    for subplot in items {
                        if let Some(config) = subplot.get("config") {
                            styles(config)?;
                        }
                    }
                }
            }
            Ok(())
        }
        styles(&raw)?;
    }
    fn check_config_keys(value: &Value) -> PyResult<()> {
        if let Some(obj) = value.as_object() {
            if obj.contains_key("chart_area") && obj.contains_key("bottom_x") {
                const KEYS: &[&str] = &[
                    "version",
                    "chart_area",
                    "top_x",
                    "bottom_x",
                    "left_y",
                    "right_y",
                    "chart_title",
                    "grid",
                    "legend",
                    "picked_data",
                    "picked_points",
                    "colorbar",
                    "draw_style",
                    "polar",
                    "ternary",
                    "view_3d",
                    "parallel",
                    "overlays",
                    "subplots",
                    "active_layer",
                    "annotations",
                    "bar_groups",
                    "line_offsets",
                    "plot_background",
                    "background",
                    "layout_state",
                    "snap_to_guides",
                ];
                for key in obj.keys() {
                    if !KEYS.contains(&key.as_str()) {
                        return Err(invalid(format!("unknown settings field: {key}")));
                    }
                }
            }
            for v in obj.values() {
                check_config_keys(v)?;
            }
        } else if let Some(items) = value.as_array() {
            for v in items {
                check_config_keys(v)?;
            }
        }
        Ok(())
    }
    check_config_keys(&raw)?;
    drop(raw);
    let mut de = serde_json::Deserializer::from_str(json);
    let mut unknown = Vec::new();
    let value = serde_ignored::deserialize(&mut de, |path| unknown.push(path.to_string()))
        .map_err(invalid_json)?;
    de.end().map_err(invalid)?;
    if !unknown.is_empty() {
        return Err(invalid(format!(
            "unknown settings fields: {}",
            unknown.join(", ")
        )));
    }
    Ok(value)
}

// Compass names used by native editor gestures and Python settings.
const ALL_HANDLES: [ResizeHandle; 8] = {
    use ResizeHandle::*;
    [NW, N, NE, E, SE, S, SW, W]
};

/// Renderer version stamped into Settings documents. Previous compatible
/// documents are accepted explicitly by supported_settings_version.
const RENDERER_VERSION: &str = "0.19.0";

fn supported_settings_version(schema: u32, renderer: &str) -> bool {
    matches!(schema, 1 | 2) && matches!(renderer, "0.17.0" | "0.18.0" | "0.18.1" | RENDERER_VERSION)
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Settings {
    schema_version: u32,
    renderer_version: String,
    config: Config,
    series: Vec<SeriesConfig>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    radial: Option<renderer::RadialChart>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    background: Option<Color>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    categorical: Option<renderer::categorical::CategoricalChart>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    boxplot: Option<renderer::boxplot::BoxPlotChart>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    radar: Option<renderer::RadarChart>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    identity: Option<Value>,
}

impl Settings {
    fn document(&self) -> PyResult<Option<bounded::DocumentChart>> {
        validate_identity(self.identity.as_ref(), &self.config, self.schema_version)?;
        let docs = [
            self.radial.clone().map(bounded::DocumentChart::Radial),
            self.radar.clone().map(bounded::DocumentChart::Radar),
            self.categorical
                .clone()
                .map(bounded::DocumentChart::Categorical),
            self.boxplot.clone().map(bounded::DocumentChart::BoxPlot),
        ];
        if docs.iter().filter(|v| v.is_some()).count() > 1 {
            return Err(invalid("settings must contain one chart family"));
        }
        Ok(docs.into_iter().flatten().next())
    }
}

trait Number: Copy {
    const SINGLE_PRECISION: bool;
    fn f64(self) -> f64;
}
impl Number for f64 {
    const SINGLE_PRECISION: bool = false;
    fn f64(self) -> f64 {
        self
    }
}
impl Number for f32 {
    const SINGLE_PRECISION: bool = true;
    fn f64(self) -> f64 {
        self as f64
    }
}

/// Reads borrowed contiguous NumPy storage directly into renderer staging.
/// No Python list, temporary Vec, or retained CPU copy of source data.
struct BorrowedColumn<'a, T> {
    values: &'a [T],
    bounds: Cell<Result<ColumnBounds, usize>>,
}

#[derive(Clone, Copy)]
struct ColumnBounds {
    min: f64,
    max: f64,
    has_infinity: bool,
    all_finite: bool,
}

impl Default for ColumnBounds {
    fn default() -> Self {
        Self {
            min: f64::INFINITY,
            max: f64::NEG_INFINITY,
            has_infinity: false,
            all_finite: true,
        }
    }
}

impl<T: Number> HiLoColumnSource for BorrowedColumn<'_, T> {
    fn len(&self) -> usize {
        self.values.len()
    }
    fn write_pairs(&self, dst: &mut ColumnPairWriter<'_>) {
        let mut bounds = ColumnBounds::default();
        let mut overflow = None;
        for (index, value) in self.values.iter().enumerate() {
            let value = value.f64();
            let (hi, lo) = split_f64_to_f32_pair(value);
            if value.is_finite() {
                if !hi.is_finite() {
                    overflow.get_or_insert(index);
                }
                bounds.min = bounds.min.min(value);
                bounds.max = bounds.max.max(value);
            } else {
                bounds.all_finite = false;
                bounds.has_infinity |= value.is_infinite();
            }
            dst.write_pair(index, hi, lo);
        }
        self.bounds.set(overflow.map_or(Ok(bounds), Err));
    }
}

#[derive(Default)]
struct ColumnMetadata {
    len: usize,
    min: f64,
    max: f64,
    all_finite: bool,
}

struct FigureCore {
    identity: Option<Value>,
    background: Option<Color>,
    code_dpi: f64,
    default_config: Config,
    gpu: Arc<gpu::GpuContext>,
    figure_id: u64,
    chart: Chart,
    chart_id: ChartId,
    series: Vec<SeriesConfig>,
    hitmap: HitMap,
    elements: Vec<(String, HitId)>,
    columns: HashMap<String, ColumnMetadata>,
    sources: identity::SeriesSources,
    drawn_bounds: HashMap<String, document_fit::DrawnBounds>,
    single_precision: HashMap<String, Vec<String>>,
    revision: u64,
    history: edit_history::History,
    host_work: host_work::Profile,
    uploads: u64,
    readbacks: u64,
    png_encodes: u64,
    selection_value_readbacks: u64,
    preparation: Option<Value>,
    target: Option<RenderTarget>,
    /// Renderer state whose ink masks were prepared at document coordinates.
    pick_stamp: Option<PickStamp>,
    document: Option<bounded::BoundedDocument>,
    /// Warnings from the last raster preparation, and the messages not yet
    /// handed to Python. A changed list is reported once.
    render_warnings: Vec<renderer::RenderWarning>,
    pending_warnings: Vec<String>,
    /// Document revision the warnings above were derived for.
    warnings_revision: Option<u64>,
}

/// An operation holds the document lock, then the shared renderer lock.
/// Both guards outlive GPU recording, readback and error scopes.
struct FigureAccess<'a> {
    context: &'a gpu::GpuContext,
    renderer: &'a mut Renderer,
    data: &'a mut FigureCore,
}

#[derive(Clone, Copy, PartialEq, Eq)]
struct PickStamp {
    chart: renderer::ChartRenderStamp,
    // Deferred ink can outlive a shared pool relocation or a target format change.
    pool_generation: u32,
    target_generation: u64,
}

impl PickStamp {
    fn current(
        context: &gpu::GpuContext,
        renderer: &Renderer,
        chart_id: ChartId,
    ) -> PyResult<Self> {
        Ok(Self {
            chart: renderer.chart(chart_id).map_err(runtime)?.render_stamp(),
            pool_generation: renderer.pool().generation(),
            target_generation: context.target_generation(),
        })
    }
}

impl<'a> FigureAccess<'a> {
    fn new(
        context: &'a gpu::GpuContext,
        data: &'a mut FigureCore,
        renderer: &'a mut Renderer,
    ) -> Self {
        Self {
            context,
            renderer,
            data,
        }
    }
    fn gpu_series(&self, series: &[SeriesConfig]) -> Vec<SeriesConfig> {
        gpu::series(self.data.figure_id, series)
    }
    fn ensure_target_format(&mut self, format: wgpu::TextureFormat) -> PyResult<()> {
        self.context.ensure_target_format(self.renderer, format)
    }
}
impl Drop for FigureCore {
    fn drop(&mut self) {
        // Do not wait for a GPU lock from Python GC/finalization. The next
        // renderer operation drains this small ownership record before use.
        self.gpu.retire(
            self.chart_id,
            self.columns
                .keys()
                .map(|id| gpu::column_id(self.figure_id, id))
                .collect(),
        );
    }
}

/// Display-sized target and rasterized axes survive redraws. This is a host
/// render target; chart geometry and GPU pipelines still belong to renderer.
struct RenderTarget {
    width: u32,
    height: u32,
    row_bytes: u32,
    revision: u64,
    texture: wgpu::Texture,
    view: renderer::ChartView,
    readback: wgpu::Buffer,
    styles: Vec<renderer::ChartStyle>,
    scale: f32,
}

impl FigureAccess<'_> {
    fn render(&mut self, scale: f32, clear: Option<Color>) -> PyResult<renderer::RasterImage> {
        self.data.readbacks += 1;
        let device = self.renderer.device().clone();
        let oom = device.push_error_scope(wgpu::ErrorFilter::OutOfMemory);
        let validation = device.push_error_scope(wgpu::ErrorFilter::Validation);
        let rendered = self.render_inner(scale, clear);
        self.renderer.wait_idle().map_err(runtime)?;
        let validation = pollster::block_on(validation.pop());
        let oom = pollster::block_on(oom.pop());
        if oom.is_some() || validation.is_some() || rendered.is_err() {
            self.data.target = None;
            self.data.pick_stamp = None;
        }
        if let Some(error) = oom {
            return Err(PyMemoryError::new_err(format!(
                "render allocation failed on {}: {error}",
                self.context.adapter_info["name"]
            )));
        }
        if let Some(error) = validation {
            return Err(runtime(format!(
                "GPU render failed on {}: {error}",
                self.context.adapter_info["name"]
            )));
        }
        rendered
    }
    fn note_render_warnings(&mut self, mut warnings: Vec<renderer::RenderWarning>) {
        self.data.warnings_revision = Some(self.data.revision);
        let prefix = gpu::column_id(self.data.figure_id, "");
        for warning in &mut warnings {
            if let renderer::RenderWarning::LegendSymbolMismatch { series_id, .. } = warning
                && let Some(id) = series_id.strip_prefix(&prefix)
            {
                *series_id = id.to_owned();
            }
        }
        if warnings != self.data.render_warnings {
            self.data.pending_warnings = warnings.iter().map(ToString::to_string).collect();
            self.data.render_warnings = warnings;
        }
    }
    fn render_inner(
        &mut self,
        scale: f32,
        clear: Option<Color>,
    ) -> PyResult<renderer::RasterImage> {
        if self.data.document.is_some() {
            return self.render_document(scale, clear);
        }
        self.ensure_target_format(wgpu::TextureFormat::Rgba8Unorm)?;
        let styled = !matches!(
            self.data.chart.config().draw_style,
            renderer::config::DrawStyle::Precise
        ) || self
            .data
            .chart
            .config()
            .subplots
            .iter()
            .any(|p| !matches!(p.config.draw_style, renderer::config::DrawStyle::Precise));
        if !styled
            && (!self.data.chart.config().subplots.is_empty()
                || !self.data.chart.config().overlays.is_empty()
                || scale != 1.0)
        {
            // Exports at another scale rasterize without a ChartView, so derive
            // this revision's tick warnings from a view of the document itself.
            if self.data.warnings_revision != Some(self.data.revision) {
                let chart =
                    Chart::as_given(gpu::config(self.data.figure_id, self.data.chart.config()));
                let view = self
                    .renderer
                    .create_chart_view(
                        &chart,
                        chart.config().chart_area.0,
                        renderer::ViewOptions::new(),
                    )
                    .map_err(runtime)?;
                self.note_render_warnings(view.render_warnings().to_vec());
            }
            return pollster::block_on(
                self.renderer.export_rgba(
                    renderer::ExportSource::Chart {
                        chart: &Chart::as_given(gpu::config(
                            self.data.figure_id,
                            self.data.chart.config(),
                        )),
                        series: &gpu::series(self.data.figure_id, &self.data.series),
                    },
                    renderer::ExportOptions::document(scale)
                        .with_clear(clear.or(self.data.background).unwrap_or(Color::WHITE)),
                ),
            )
            .map_err(runtime);
        }
        let mut config = gpu::config(self.data.figure_id, self.data.chart.config());
        if scale != 1.0 {
            let original = config.chart_area.0;
            config = config.scaled(scale);
            config.chart_area.0.width = (original.width as f32 * scale).round().max(1.) as u32;
            config.chart_area.0.height = (original.height as f32 * scale).round().max(1.) as u32;
        }
        let original = self.data.chart.config().document_area();
        let rect = Rect {
            x: 0,
            y: 0,
            width: (original.width as f32 * scale).round().max(1.) as u32,
            height: (original.height as f32 * scale).round().max(1.) as u32,
        };
        config = renderer::place_document(&config, 1., rect);
        let chart = Chart::as_given(config);
        if rect.width > self.renderer.device().limits().max_texture_dimension_2d
            || rect.height > self.renderer.device().limits().max_texture_dimension_2d
        {
            return Err(invalid("export size exceeds the GPU texture limit"));
        }
        if self
            .data
            .target
            .as_ref()
            .is_none_or(|t| t.width != rect.width || t.height != rect.height || t.scale != scale)
        {
            let device = self.renderer.device();
            let row_bytes = (rect.width * 4).div_ceil(wgpu::COPY_BYTES_PER_ROW_ALIGNMENT)
                * wgpu::COPY_BYTES_PER_ROW_ALIGNMENT;
            let texture = device.create_texture(&wgpu::TextureDescriptor {
                label: Some("figgy Python persistent target"),
                size: wgpu::Extent3d {
                    width: rect.width,
                    height: rect.height,
                    depth_or_array_layers: 1,
                },
                mip_level_count: 1,
                sample_count: 1,
                dimension: wgpu::TextureDimension::D2,
                format: wgpu::TextureFormat::Rgba8Unorm,
                usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
                view_formats: &[],
            });
            let readback = device.create_buffer(&wgpu::BufferDescriptor {
                label: Some("figgy Python persistent readback"),
                size: row_bytes as u64 * rect.height as u64,
                usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
                mapped_at_creation: false,
            });
            let view = self
                .renderer
                .create_chart_view(
                    &chart,
                    chart.config().chart_area.0,
                    renderer::ViewOptions::new(),
                )
                .map_err(runtime)?;
            self.data.target = Some(RenderTarget {
                width: rect.width,
                height: rect.height,
                row_bytes,
                revision: self.data.revision,
                texture,
                view,
                readback,
                styles: Vec::new(),
                scale,
            });
        }
        let target = self.data.target.as_mut().unwrap();
        let specs = gpu::series(self.data.figure_id, &self.data.series);
        if styled && (target.styles.is_empty() || target.revision != self.data.revision) {
            target.styles = specs
                .iter()
                .zip(&self.data.series)
                .map(|(gpu_spec, local)| {
                    let mut style_spec = gpu_spec.clone();
                    // Keep renderer scratch-cache IDs namespaced, but stable user
                    // IDs own sketch/star patterns across independent Figures.
                    style_spec.series_id = local.series_id.clone();
                    self.renderer
                        .create_style_for_series(
                            &style_spec,
                            renderer::StyleOptions::new().with_display_scale(scale),
                        )
                        .map_err(runtime)
                })
                .collect::<PyResult<Vec<_>>>()?;
        }
        if target.revision != self.data.revision {
            self.renderer
                .refresh_axis(
                    &mut target.view,
                    &chart,
                    chart.config().chart_area.0,
                    renderer::AxisRefresh::new(),
                )
                .map_err(runtime)?;
            target.revision = self.data.revision;
        }
        let drawn = specs
            .iter()
            .zip(&target.styles)
            .map(|(config, style)| renderer::Series { config, style })
            .collect::<Vec<_>>();
        let prepared = if styled {
            self.renderer
                .prepare(&mut [renderer::ChartDrawItem {
                    view: &mut target.view,
                    chart: &chart,
                    series: &drawn,
                }])
                .map_err(runtime)?
        } else {
            let prepared = self
                .renderer
                .prepare_registered(&mut [renderer::RegisteredChartDrawItem {
                    chart_id: self.data.chart_id,
                    view: &mut target.view,
                }])
                .map_err(runtime)?;
            // This branch prepares the registered document at 1×. Scaled
            // exports and styled draws use separate, unregistered views.
            self.data.pick_stamp = Some(PickStamp::current(
                self.context,
                self.renderer,
                self.data.chart_id,
            )?);
            prepared
        };
        let texture_view = target.texture.create_view(&Default::default());
        let mut encoder = self
            .renderer
            .device()
            .create_command_encoder(&Default::default());
        {
            let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &texture_view,
                    depth_slice: None,
                    resolve_target: None,
                    ops: wgpu::Operations {
                        load: wgpu::LoadOp::Clear(background_wgpu(clear.or(self.data.background))),
                        store: wgpu::StoreOp::Store,
                    },
                })],
                ..Default::default()
            });
            self.renderer
                .paint_prepared(&mut pass, (target.width, target.height), &prepared)
                .map_err(runtime)?;
        }
        encoder.copy_texture_to_buffer(
            wgpu::TexelCopyTextureInfo {
                texture: &target.texture,
                mip_level: 0,
                origin: wgpu::Origin3d::ZERO,
                aspect: wgpu::TextureAspect::All,
            },
            wgpu::TexelCopyBufferInfo {
                buffer: &target.readback,
                layout: wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(target.row_bytes),
                    rows_per_image: Some(target.height),
                },
            },
            wgpu::Extent3d {
                width: target.width,
                height: target.height,
                depth_or_array_layers: 1,
            },
        );
        self.renderer.queue().submit([encoder.finish()]);
        let (tx, rx) = std::sync::mpsc::channel();
        let slice = target.readback.slice(..);
        slice.map_async(wgpu::MapMode::Read, move |result| {
            let _ = tx.send(result);
        });
        self.renderer.wait_idle().map_err(runtime)?;
        rx.recv().map_err(runtime)?.map_err(runtime)?;
        let mapped = slice.get_mapped_range().map_err(runtime)?;
        let mut rgba = Vec::with_capacity((target.width * target.height * 4) as usize);
        for row in mapped
            .chunks(target.row_bytes as usize)
            .take(target.height as usize)
        {
            rgba.extend_from_slice(&row[..target.width as usize * 4]);
        }
        drop(mapped);
        target.readback.unmap();
        drop(prepared);
        self.renderer.end_gpu_frame();
        let image = renderer::RasterImage {
            width: target.width,
            height: target.height,
            rgba,
        };
        let warnings = target.view.render_warnings().to_vec();
        self.note_render_warnings(warnings);
        Ok(image)
    }
    fn upload<T: Number>(&mut self, id: &str, values: &[T], allow_missing: bool) -> PyResult<()> {
        if self.data.columns.contains_key(id) {
            return Err(invalid(format!("column already exists: {id}")));
        }
        if values.is_empty() {
            return Err(invalid("data must contain at least one value"));
        }
        let source = BorrowedColumn {
            values,
            bounds: Cell::new(Ok(ColumnBounds::default())),
        };
        // Publish the column only after validating what the staging writer saw.
        let result = match self
            .renderer
            .begin_upsert_hilo_column(gpu::column_id(self.data.figure_id, id), &source)
        {
            Ok(upload) => {
                let bounds = source.bounds.get().map_err(|index| {
                    invalid(format!(
                        "column {id:?} value at index {index} exceeds the f32 hi/lo representation range"
                    ))
                })?;
                if !(bounds.min.is_finite() || allow_missing && !bounds.has_infinity) {
                    return Err(invalid("data has no finite values"));
                }
                upload.commit();
                Ok(bounds)
            }
            Err(error) => Err(error),
        };
        let bounds = result.map_err(|error| {
            let message = format!(
                "upload failed: column={id:?}, values={}, requested_gpu_bytes={}, pool_used_bytes={}, pool_capacity_bytes={}, adapter_column_pool_limit_bytes={}, adapter={}; {error}",
                values.len(),
                (values.len() as u64).saturating_mul(8),
                self.renderer.pool().used_bytes(),
                self.renderer.pool().capacity(),
                self.context.adapter_info["maximum_column_pool_bytes"],
                self.context.adapter_info["name"]
            );
            match error {
                renderer::FiggyError::Pool(
                    renderer::AllocError::OutOfSpace { .. }
                    | renderer::AllocError::ResourceLimit { .. }
                    | renderer::AllocError::BudgetExceeded { .. }
                    | renderer::AllocError::AllocationFailed { .. },
                )
                | renderer::FiggyError::GpuResourceAllocationFailed { .. }
                | renderer::FiggyError::GpuResourceLimit { .. } => PyMemoryError::new_err(message),
                _ => runtime(message),
            }
        })?;
        self.data.columns.insert(
            id.to_owned(),
            ColumnMetadata {
                len: values.len(),
                min: bounds.min,
                max: bounds.max,
                all_finite: bounds.all_finite,
            },
        );
        if T::SINGLE_PRECISION {
            self.data.single_precision.insert(id.into(), Vec::new());
        }
        self.data.uploads += 1;
        Ok(())
    }
    fn element(&self, target: &str) -> PyResult<HitId> {
        self.active_element(target)
            .ok_or_else(|| invalid(format!("unknown decoration: {target}")))
    }
    fn commit_config(&mut self, config: Config) -> PyResult<()> {
        let started = self.data.host_work.start();
        if config == *self.data.chart.config() {
            return Ok(());
        }
        let mut state = self.snapshot();
        state.config = config;
        let result = self.apply_settings_model(state);
        self.data.host_work.finish("commit_config", started);
        result
    }
    fn snapshot(&self) -> Settings {
        Settings {
            schema_version: if self.data.identity.is_some() { 2 } else { 1 },
            identity: self.data.identity.clone(),
            radar: self.data.document.as_ref().and_then(|r| {
                if let bounded::DocumentChart::Radar(c) = &r.chart {
                    Some(c.clone())
                } else {
                    None
                }
            }),
            renderer_version: RENDERER_VERSION.into(),
            config: self.data.chart.config().clone(),
            series: self.data.series.clone(),
            radial: self
                .data
                .document
                .as_ref()
                .and_then(|r| r.chart.radial().cloned()),
            categorical: self.data.document.as_ref().and_then(|r| {
                if let bounded::DocumentChart::Categorical(c) = &r.chart {
                    Some(c.clone())
                } else {
                    None
                }
            }),
            boxplot: self.data.document.as_ref().and_then(|r| {
                if let bounded::DocumentChart::BoxPlot(c) = &r.chart {
                    Some(c.clone())
                } else {
                    None
                }
            }),
            background: self.data.background,
        }
    }
}

/// Positive range metadata only: source samples remain untouched, including noise.
fn positive_data_bounds(
    axis: &str,
    series: &[SeriesConfig],
    geometry: impl Fn(&SeriesConfig) -> Option<renderer::FitExtent>,
    mut column: impl FnMut(&str) -> PyResult<renderer::FitExtent>,
) -> PyResult<(f64, f64)> {
    if !matches!(axis, "x" | "y" | "z" | "height") {
        return Err(invalid(
            "log bounds axis must be x, y, z (color), or height",
        ));
    }
    let mut extent = renderer::FitExtent::EMPTY;
    for s in series {
        if let Some(drawn) = geometry(s) {
            extent.union(&drawn);
            continue;
        }
        if s.render_type.range_links().is_some() {
            continue;
        }
        if s.is_dataless() {
            if axis == "y"
                && let Some(levels) = s.render_type.energy_levels()
            {
                for energy in levels
                    .levels
                    .iter()
                    .map(|v| v.energy)
                    .chain(levels.limits.iter().map(|v| v.energy))
                {
                    extent.union(&renderer::FitExtent::point(energy));
                }
            }
            if let Some(diagram) = s.render_type.feynman()
                && matches!(axis, "x" | "y")
            {
                for at in diagram.positions().map_err(invalid)? {
                    extent.union(&renderer::FitExtent::point(at[usize::from(axis == "y")]));
                }
            }
            continue;
        }
        match axis {
            "x" => extent.union(&column(&s.x_column)?),
            "y" => extent.union(&column(&s.y_column)?),
            "height" => {
                if let renderer::DataRenderType::Field(field) = &s.render_type {
                    for id in &field.matrix.columns {
                        extent.union(&column(id)?);
                    }
                } else if let Some(id) = &s.z_column {
                    extent.union(&column(id)?);
                }
            }
            "z" => {
                let value = serde_json::to_value(&s.render_type).map_err(invalid)?;
                let style = value.as_object().unwrap().values().next().unwrap();
                for matrix in [&style["matrix"], &style["style"]["color_map"]["Grid"]] {
                    if let Some(columns) = matrix["columns"].as_array() {
                        for id in columns {
                            extent.union(&column(id.as_str().unwrap())?);
                        }
                    }
                }
                for id in [
                    &style["scatter"]["point_color_map"]["column"],
                    &style["style"]["color_map"]["Column"],
                ] {
                    if let Some(id) = id.as_str() {
                        extent.union(&column(id)?);
                    }
                }
            }
            _ => unreachable!("validated log bounds axis"),
        }
        if let renderer::DataRenderType::Histogram(renderer::data_config::HistogramSeries {
            bar,
            ..
        }) = &s.render_type
        {
            let dimension = match bar.orientation {
                renderer::data_config::BarOrientation::Vertical => "y",
                renderer::data_config::BarOrientation::Horizontal => "x",
            };
            if axis == dimension {
                extent.union(&renderer::FitExtent {
                    min: bar.baseline,
                    max: bar.baseline,
                    min_positive: (bar.baseline > 0.).then_some(bar.baseline),
                });
            }
        }
    }
    let Some(min) = extent.min_positive.filter(|v| *v > 0.) else {
        // A valid empty logarithmic view, not a fabricated data point.
        return Ok((1., 10.));
    };
    if extent.max > min {
        Ok((min, extent.max))
    } else {
        let lower = min / 10.;
        let upper = min * 10.;
        Ok((
            if lower > 0. { lower } else { min },
            if upper.is_finite() { upper } else { min },
        ))
    }
}

fn validate_config(config: &Config) -> PyResult<()> {
    validate_model_numbers(config, "config")?;
    for panel in std::iter::once(config).chain(config.subplots.iter().map(|p| &p.config)) {
        if let Some(camera) = panel.view_3d() {
            camera
                .validate()
                .map_err(|e| invalid(format!("invalid 3D camera: {e:?}")))?;
        }
    }
    let rect = config.chart_area.0;
    if (config.subplots.is_empty() && (rect.x != 0 || rect.y != 0))
        || rect.width == 0
        || rect.height == 0
        || rect.width > 8192
        || rect.height > 8192
    {
        return Err(invalid(
            "chart canvas must begin at (0, 0) and be 1..8192 pixels",
        ));
    }
    let document = config.document_area();
    if document.width > 8192 || document.height > 8192 {
        return Err(invalid(
            "complete document exceeds the 8192 pixel canvas limit",
        ));
    }
    for axis in [
        &config.bottom_x,
        &config.top_x,
        &config.left_y,
        &config.right_y,
    ]
    .into_iter()
    .chain(config.colorbar.as_ref().map(|bar| &bar.axis))
    {
        if !axis.min.is_finite()
            || !axis.max.is_finite()
            || axis.min >= axis.max
            || !axis.major_spacing.is_finite()
            || axis.major_spacing <= 0.0
        {
            return Err(invalid(
                "axes require finite increasing bounds and positive tick spacing",
            ));
        }
        let (min, max) = match axis.scale {
            renderer::config::AxisScale::Logarithmic => {
                if axis.min <= 0.0 {
                    return Err(invalid("logarithmic axes require positive bounds"));
                }
                (axis.min.log10(), axis.max.log10())
            }
            _ => (axis.min, axis.max),
        };
        if !(min as f32).is_finite()
            || !(max as f32).is_finite()
            || !((max - min) as f32).is_finite()
        {
            return Err(invalid(
                "axis bounds/span exceed the f32 hi/lo representation range",
            ));
        }
    }
    if config.chart_title.top_margin < 0. {
        return Err(invalid(
            "config.chart_title.top_margin must be nonnegative; use offset_y to move the title",
        ));
    }
    config
        .validate()
        .map_err(|e| invalid(format!("invalid layout: {e:?}")))?;
    Ok(())
}

fn validate_background(color: Option<Color>) -> PyResult<()> {
    if let Some(c) = color
        && [c.r, c.g, c.b, c.a]
            .iter()
            .any(|v| !v.is_finite() || !(0.0..=1.0).contains(v))
    {
        return Err(invalid("background must be finite RGBA in 0..1"));
    }
    Ok(())
}

fn background_wgpu(color: Option<Color>) -> wgpu::Color {
    let c = color.unwrap_or(Color::WHITE);
    wgpu::Color {
        r: c.r as f64,
        g: c.g as f64,
        b: c.b as f64,
        a: c.a as f64,
    }
}

fn draw_style_specs(
    style: &renderer::config::DrawStyle,
) -> &'static [renderer::config::StyleParamSpec] {
    use renderer::config::*;
    match style {
        DrawStyle::Precise => &[],
        DrawStyle::Sketch(_) => SketchOptions::PARAM_SPECS,
        DrawStyle::Milkyway(_) => MilkywayOptions::PARAM_SPECS,
        DrawStyle::Constellation(_) => ConstellationOptions::PARAM_SPECS,
        _ => &[],
    }
}

fn validate_draw_style(config: &Config, series: &[SeriesConfig]) -> PyResult<()> {
    if !config.subplots.is_empty() {
        let mut base = config.clone();
        base.subplots.clear();
        let owned: Vec<_> = series
            .iter()
            .filter(|s| !config.subplots.iter().any(|p| p.owns_series(&s.series_id)))
            .cloned()
            .collect();
        validate_draw_style(&base, &owned)?;
        for panel in &config.subplots {
            let owned: Vec<_> = series
                .iter()
                .filter(|s| panel.owns_series(&s.series_id))
                .cloned()
                .collect();
            validate_draw_style(&panel.config, &owned)?;
        }
        return Ok(());
    }
    config.validate_series(series).map_err(invalid)?;
    use renderer::{DataRenderType, config::DrawStyle};
    // A stylized style silently skips series it has no entry point for; the
    // renderer's own predicate says which, so none reaches it unrejected.
    if !series
        .iter()
        .all(|s| renderer::draw_style_supports(&config.draw_style, &s.render_type))
    {
        return Err(invalid(match config.draw_style {
            DrawStyle::Sketch(_) => {
                "Sketch draws line, scatter and errorbar series; bars, heatmaps and contours are not supported"
            }
            DrawStyle::Milkyway(_) => {
                "Milkyway supports line-only series; scatter and marker lines are disabled"
            }
            _ => "Constellation requires line series with markers (plot(..., marker='o'))",
        }));
    }
    // Product policy on top of the renderer: the binding offers Milkyway for
    // plain lines only (the renderer also draws its scatter and errorbars).
    if matches!(config.draw_style, DrawStyle::Milkyway(_))
        && series.iter().any(|s| {
            !matches!(
                s.render_type,
                DataRenderType::Xy(renderer::XySeries {
                    line: Some(_),
                    scatter: None,
                    errors: None,
                    stem: None,
                    ..
                })
            )
        })
    {
        return Err(invalid(
            "Milkyway supports line-only series; scatter and marker lines are disabled",
        ));
    }
    let values = serde_json::to_value(config.draw_style).map_err(invalid)?;
    for spec in draw_style_specs(&config.draw_style) {
        let value = values[spec.key]
            .as_f64()
            .ok_or_else(|| invalid("invalid draw-style parameter"))?;
        let maximum = if spec.integer {
            u32::MAX as f64
        } else {
            spec.max
        };
        if value < spec.min || value > maximum {
            return Err(invalid(format!(
                "draw_style.{} must be in {}..{}",
                spec.key, spec.min, maximum
            )));
        }
    }
    Ok(())
}

#[pyfunction]
fn draw_style_specs_json() -> PyResult<String> {
    use renderer::config::*;
    serde_json::to_string(&json!({
        "precise": [], "sketch": SketchOptions::PARAM_SPECS,
        "milkyway": MilkywayOptions::PARAM_SPECS,
        "constellation": ConstellationOptions::PARAM_SPECS,
    }))
    .map_err(runtime)
}

// serde accepts a finite f64 JSON number that overflows a renderer f32 field.
// Serialization then turns that infinity into null. Reject it before GPU use,
// including optional floats whose null would otherwise deserialize as None.
fn validate_model_numbers<T: Serialize + serde::de::DeserializeOwned + PartialEq>(
    model: &T,
    name: &str,
) -> PyResult<()> {
    fn visit(value: &Value, path: &mut String) -> PyResult<()> {
        use std::fmt::Write;
        let prefix = path.len();
        match value {
            Value::Object(fields) => {
                // Only inspect renderer models, never arbitrary input dictionaries.
                // Out-of-gamut channels would produce invalid hex in to_code().
                const RGBA: [&str; 4] = ["r", "g", "b", "a"];
                if fields.len() == RGBA.len() && RGBA.iter().all(|key| fields.contains_key(*key)) {
                    for key in RGBA {
                        if fields[key]
                            .as_f64()
                            .is_some_and(|v| !(0.0..=1.0).contains(&v))
                        {
                            return Err(invalid(format!("{path}.{key} must be in [0, 1]")));
                        }
                    }
                    return Ok(());
                }
                for (key, value) in fields {
                    if key == "font_size"
                        && let Some(size) = value.as_f64()
                    {
                        if size <= 0. {
                            return Err(invalid(format!(
                                "{path}.{key} must be greater than 0 pixels"
                            )));
                        }
                        // figgy-renderer 0.19.8 rejects glyph masks above this
                        // size (RuleKind::GlyphTooLarge). Empty text is a style
                        // template, so it does not request a glyph mask yet.
                        const MAX_GLYPH_PX: f64 = 4096.;
                        if size > MAX_GLYPH_PX
                            && fields
                                .get("segments")
                                .and_then(Value::as_array)
                                .is_some_and(|runs| {
                                    runs.iter().any(|run| {
                                        run["text"].as_str().is_some_and(|s| !s.trim().is_empty())
                                    })
                                })
                        {
                            return Err(invalid(format!(
                                "{path}.{key} exceeds the renderer glyph limit of {MAX_GLYPH_PX} pixels"
                            )));
                        }
                    }
                    if [
                        "line_width",
                        "point_size",
                        "major_x_width",
                        "major_y_width",
                        "minor_x_width",
                        "minor_y_width",
                    ]
                    .contains(&key.as_str())
                        && let Some(size) = value.as_f64()
                        && size < 0.
                    {
                        return Err(invalid(format!("{path}.{key} must be nonnegative")));
                    }
                    if value.is_object() || value.is_array() {
                        path.push('.');
                        path.push_str(key);
                        visit(value, path)?;
                        path.truncate(prefix);
                    }
                }
            }
            Value::Array(values) => {
                for (index, value) in values.iter().enumerate() {
                    if value.is_object() || value.is_array() {
                        write!(path, "[{index}]").unwrap();
                        visit(value, path)?;
                        path.truncate(prefix);
                    }
                }
            }
            _ => {}
        }
        Ok(())
    }
    let value = serde_json::to_value(model).map_err(invalid)?;
    visit(&value, &mut name.to_owned())?;
    let bad_number = || {
        invalid(format!(
            "{name} contains a non-finite or out-of-range floating-point property"
        ))
    };
    let restored: T = serde_json::from_value(value).map_err(|_| bad_number())?;
    if &restored != model {
        return Err(bad_number());
    }
    Ok(())
}

impl FigureCore {
    fn column_extents(&self) -> Value {
        Value::Object(
            self.columns
                .iter()
                .map(|(name, column)| (name.clone(), json!([column.min, column.max])))
                .collect(),
        )
    }

    // A full finite XY pair paints every row. Only in this case do the
    // renderer's upload bounds equal the paired GPU reduction. In particular,
    // an isolated finite point in a line with gaps is not a drawn segment.
    fn needs_fit_reduction(&self, spec: &SeriesConfig) -> bool {
        use renderer::{GpuSeriesExtentMode, GpuSeriesFitMode};
        let Some(mode) = GpuSeriesFitMode::from_render_type(&spec.render_type) else {
            return false;
        };
        if !matches!(
            spec.render_type,
            renderer::DataRenderType::Xy(_)
                | renderer::DataRenderType::Vector(renderer::data_config::VectorSeries {
                    components: renderer::data_config::VectorComponents::Points { .. },
                    ..
                })
        ) {
            return true;
        }
        let min_rows = match mode {
            GpuSeriesFitMode::Paired(GpuSeriesExtentMode::Line) => 2,
            GpuSeriesFitMode::Paired(GpuSeriesExtentMode::Points) => 1,
            _ => return true,
        };
        !matches!((self.columns.get(&spec.x_column), self.columns.get(&spec.y_column)),
            (Some(x), Some(y)) if x.all_finite && y.all_finite && x.len == y.len && x.len >= min_rows)
    }

    fn new(py: Python<'_>, width: u32, height: u32, pool_bytes: u64) -> PyResult<Self> {
        py.detach(move || {
            let gpu = gpu::context(pool_bytes)?;
            let figure_id = gpu::figure_id()?;
            let mut renderer = gpu::lock(&gpu)?;
            let mut config = default::default_config();
            config.chart_area = ChartArea(Rect {
                x: 0,
                y: 0,
                width,
                height,
            });
            config.legend.visible = false;
            config.right_y.out_margin = 25.0;
            config.top_x.out_margin = 25.0;
            let default_config = config.clone();
            let chart = Chart::new(config);
            validate_config(chart.config())?;
            let chart_id = renderer
                .register_chart(chart.config().clone(), Vec::new())
                .map_err(runtime)?;
            let mut hitmap = HitMap::new();
            let mut elements = Vec::new();
            macro_rules! add {
                ($el:expr) => {{
                    let el = $el;
                    let name = el.element_id();
                    let id = hitmap.register(el);
                    elements.push((name, id));
                }};
            }
            add!(DataAreaElement);
            for side in [Side::Top, Side::Bottom, Side::Left, Side::Right] {
                add!(AxisElement { side });
            }
            for side in [Side::Top, Side::Bottom, Side::Left, Side::Right] {
                add!(AxisLabelElement { side });
            }
            for side in [Side::Top, Side::Bottom, Side::Left, Side::Right] {
                add!(AxisTitleElement { side });
            }
            add!(LegendElement);
            add!(ChartTitleElement);
            add!(ColorBarElement);
            add!(ColorBarAxisElement);
            add!(ColorBarLabelElement);
            add!(ColorBarTitleElement);
            Ok(Self {
                identity: None,
                background: None,
                code_dpi: 120.0,
                default_config,
                gpu: Arc::clone(&gpu),
                figure_id,
                chart,
                chart_id,
                series: Vec::new(),
                hitmap,
                elements,
                columns: HashMap::new(),
                sources: Default::default(),
                drawn_bounds: HashMap::new(),
                single_precision: HashMap::new(),
                revision: 0,
                history: Default::default(),
                host_work: Default::default(),
                uploads: 0,
                readbacks: 0,
                png_encodes: 0,
                selection_value_readbacks: 0,
                preparation: None,
                target: None,
                pick_stamp: None,
                document: None,
                render_warnings: Vec::new(),
                pending_warnings: Vec::new(),
                warnings_revision: None,
            })
        })
    }
}

impl FigureAccess<'_> {
    fn prepare(&mut self, py: Python<'_>) -> PyResult<String> {
        let report = py.detach(|| {
            let start = std::time::Instant::now();
            if let Some(family) = self.data.document.as_ref().map(|document| document.chart.family()) {
                let _ = self.render(1., None)?;
                return Ok(json!({"backend":"native", "ready":true, "elapsed_ms":start.elapsed().as_secs_f64()*1000.,
                    "target_format":"Rgba8Unorm", "stages":[{"scope":family, "stage":"first-frame", "phase":"Ready"}],
                    "persistent_cache_supported":false}));
            }
            self.ensure_target_format(wgpu::TextureFormat::Rgba8Unorm)?;
            let device = self.renderer.device().clone();
            let oom = device.push_error_scope(wgpu::ErrorFilter::OutOfMemory);
            let validation = device.push_error_scope(wgpu::ErrorFilter::Validation);
            let mut stages = Vec::new();
            let prepared = self.renderer.prewarm_all_blocking(renderer::PrewarmOptions::new().with_observer(&mut |event: renderer::InitEvent| {
                stages.push(json!({"scope":event.scope,"stage":event.stage,"phase":format!("{:?}",event.phase)}));
            })).map_err(runtime);
            self.renderer.wait_idle().map_err(runtime)?;
            let validation = pollster::block_on(validation.pop());
            let oom = pollster::block_on(oom.pop());
            if let Some(error) = oom { return Err(PyMemoryError::new_err(format!("GPU preparation allocation failed: {error}"))); }
            if let Some(error) = validation { return Err(runtime(format!("GPU preparation failed: {error}"))); }
            prepared?;
            // Execute the current document, not just create pipeline handles. No PNG encoding.
            let _ = self.render(1.0, None)?;
            Ok(json!({"backend":"native","ready":true,"elapsed_ms":start.elapsed().as_secs_f64()*1000.,
                "target_format":"Rgba8Unorm","stages":stages,"persistent_cache_supported":false}))
        })?;
        self.data.preparation = Some(report.clone());
        Ok(report.to_string())
    }
    fn upload_column(
        &mut self,
        id: &str,
        array: &Bound<'_, PyAny>,
        allow_missing: bool,
    ) -> PyResult<()> {
        if let Ok(data) = array.extract::<PyReadonlyArray1<'_, f64>>() {
            self.upload(
                id,
                data.as_slice()
                    .map_err(|_| invalid("array must be contiguous"))?,
                allow_missing,
            )
        } else if let Ok(data) = array.extract::<PyReadonlyArray1<'_, f32>>() {
            self.upload(
                id,
                data.as_slice()
                    .map_err(|_| invalid("array must be contiguous"))?,
                allow_missing,
            )
        } else {
            Err(invalid(
                "expected contiguous one-dimensional float32 or float64 NumPy array",
            ))
        }
    }
    fn remove_column(&mut self, id: &str) -> PyResult<()> {
        gpu::remove_resource(self.renderer, &gpu::column_id(self.data.figure_id, id))
            .map_err(runtime)?;
        self.data.columns.remove(id);
        // Removed names may be reused by a retry with different data.
        self.data.drawn_bounds.clear();
        self.data.single_precision.remove(id);
        Ok(())
    }
    fn settings_json(&self) -> PyResult<String> {
        serde_json::to_string(&self.snapshot()).map_err(runtime)
    }
    fn add_series(&mut self, json: &str) -> PyResult<()> {
        if self.data.document.is_some() {
            return Err(invalid(
                "a pie/donut Figure cannot contain Cartesian series",
            ));
        }
        let cfg: SeriesConfig = parse(json)?;
        validate_model_numbers(&cfg, "series")?;
        if self
            .data
            .series
            .iter()
            .any(|s| s.series_id == cfg.series_id)
        {
            return Err(invalid("series IDs must be unique"));
        }
        let mut next = self.data.series.clone();
        next.push(cfg);
        validate_draw_style(self.data.chart.config(), &next)?;
        self.renderer
            .chart_mut(self.data.chart_id)
            .and_then(|mut chart| chart.set_series(gpu::series(self.data.figure_id, &next)))
            .map_err(invalid)?;
        self.data.series = next;
        self.data.revision += 1;
        self.data.history = Default::default();
        Ok(())
    }
    // Upload rollback belongs to Python; document registration, fitting and
    // heatmap settings are one transaction under the document/GPU locks.
    fn add_series_fitted(
        &mut self,
        py: Python<'_>,
        json: &str,
        config: Option<&str>,
        bounds: Option<[f64; 4]>,
    ) -> PyResult<()> {
        let old = self.snapshot();
        let revision = self.data.revision;
        let history = self.data.history.clone();
        let result = (|| {
            if let Some(config) = config {
                self.commit_config(parse(config)?)?;
            }
            self.add_series(json)?;
            if let Some([xmin, xmax, ymin, ymax]) = bounds {
                self.set_range("x", xmin, xmax)?;
                self.set_range("y", ymin, ymax)?;
            } else {
                let active_only = document_fit::fit_added_panel(
                    self.data.chart.config(),
                    &self.data.series[old.series.len()..],
                );
                self.fit_domain(py, 0.05, active_only, false)?;
            }
            validate_config(self.data.chart.config())?;
            Ok(())
        })();
        if let Err(error) = result {
            self.renderer
                .chart_mut(self.data.chart_id)
                .and_then(|mut target| {
                    target.set_state(
                        gpu::config(self.data.figure_id, &old.config),
                        gpu::series(self.data.figure_id, &old.series),
                    )
                })
                .map_err(runtime)?;
            self.data.chart = Chart::as_given(old.config);
            self.data.series = old.series;
            self.data.revision = revision;
            self.data.history = history;
            return Err(error);
        }
        self.data.revision = revision + 1;
        self.data.history = Default::default();
        Ok(())
    }
    fn add_series_batch(
        &mut self,
        py: Python<'_>,
        json: &str,
        config: &str,
        identity: Option<&str>,
        category_columns: Option<&str>,
    ) -> PyResult<()> {
        if self.data.document.is_some() {
            return Err(invalid("bounded charts cannot contain coordinate series"));
        }
        let previous = self.snapshot();
        let revision = self.data.revision;
        let history = self.data.history.clone();
        let result = (|| {
            let mut series = self.data.series.clone();
            if let Some(bindings) = category_columns {
                identity::rebind_category_columns(&mut series, bindings, |id| {
                    self.data.columns.get(id).map(|v| v.len)
                })?;
            }
            series.extend(parse::<Vec<SeriesConfig>>(json)?);
            identity::validate_range_rows(&series, |id| self.data.columns.get(id).map(|v| v.len))?;
            let config = document_fit::addition_config(config, &previous.config)?;
            identity::validate_percent_stacks(&config, &series, |id| {
                self.data.columns.get(id).map(|v| v.min)
            })?;
            let metadata = identity.map(parse::<Value>).transpose()?;
            if let Some(metadata) = &metadata {
                identity::validate_identity(Some(metadata), &config, 2)?;
            }
            self.format_value_labels(&config, &mut series)?;
            validate_draw_style(&config, &series)?;
            let chart = Chart::new(config);
            self.renderer
                .chart_mut(self.data.chart_id)
                .and_then(|mut target| {
                    target.set_state(
                        gpu::config(self.data.figure_id, chart.config()),
                        gpu::series(self.data.figure_id, &series),
                    )
                })
                .map_err(invalid)?;
            self.data.chart = chart;
            self.refresh_addresses();
            self.data.series = series;
            if let Some(metadata) = metadata {
                self.data.identity = Some(metadata);
            }
            let active_only = document_fit::fit_added_panel(
                self.data.chart.config(),
                &self.data.series[previous.series.len()..],
            );
            self.fit_domain(py, 0.05, active_only, false)
        })();
        if let Err(error) = result {
            self.renderer
                .chart_mut(self.data.chart_id)
                .and_then(|mut target| {
                    target.set_state(
                        gpu::config(self.data.figure_id, &previous.config),
                        gpu::series(self.data.figure_id, &previous.series),
                    )
                })
                .map_err(runtime)?;
            self.data.chart = Chart::as_given(previous.config);
            self.data.series = previous.series;
            self.data.identity = previous.identity;
            self.data.revision = revision;
            self.data.history = history;
            return Err(error);
        }
        self.data.revision = revision + 1;
        self.data.history = Default::default();
        Ok(())
    }
    fn apply_settings(&mut self, json: &str) -> PyResult<()> {
        let started = self.data.host_work.start();
        let result = (|| {
            let next = if json.contains("\"exit_offset\"") {
                let migrated =
                    range_links::migrate(parse(json)?, |samples| self.read_samples(samples))?;
                parse(&migrated.to_string())?
            } else {
                parse(json)?
            };
            self.apply_settings_model(next)
        })();
        self.data.host_work.finish("apply_settings", started);
        result
    }
    fn apply_settings_model(&mut self, mut next: Settings) -> PyResult<()> {
        let before = serde_json::to_value(self.snapshot()).map_err(runtime)?;
        let base_revision = self.data.revision;
        if let Some(c) = next.radial.as_mut() {
            c.normalize_labels();
        }
        if !self.data.history.restoring_identities() {
            identity::track_identities(&before, &mut next)?;
        }
        next.config
            .sync_subplot_links(Some(self.data.chart.config()));
        if !supported_settings_version(next.schema_version, &next.renderer_version) {
            return Err(invalid("unsupported settings/renderer version"));
        }
        validate_config(&next.config)?;
        validate_background(next.background)?;
        identity::validate_range_rows(&next.series, |id| self.data.columns.get(id).map(|v| v.len))?;
        identity::validate_percent_stacks(&next.config, &next.series, |id| {
            self.data.columns.get(id).map(|v| v.min)
        })?;
        self.format_value_labels(&next.config, &mut next.series)?;
        validate_draw_style(&next.config, &next.series)?;
        let document = next.document()?;
        if document.as_ref().map(|d| d.family())
            != self.data.document.as_ref().map(|d| d.chart.family())
        {
            return Err(invalid("settings cannot change the Figure's chart family"));
        }
        if let Some(chart) = &document {
            if !matches!(next.config.draw_style, renderer::config::DrawStyle::Precise) {
                return Err(invalid(
                    "bounded charts use materials, not Cartesian draw styles",
                ));
            }
            chart.validate(next.config.chart_area.0)?;
        }
        for series in &next.series {
            validate_model_numbers(series, "series")?;
        }
        chart_api::hide_fill_boundaries(&mut next.series);
        // Settings cannot introduce, remove or silently reconnect source arrays.
        self.data.sources.validate(
            &next.series,
            &self.data.series,
            &next.config,
            self.data.chart.config(),
        )?;
        let old = self.data.series.clone();
        let series_changed = next.series != old;
        if series_changed
            || next.config != *self.data.chart.config()
            || next.config.colorbar.as_ref().map(|bar| &bar.colormap)
                != self
                    .data
                    .chart
                    .config()
                    .colorbar
                    .as_ref()
                    .map(|bar| &bar.colormap)
        {
            identity::refresh_legends(&mut next.config, &next.series);
        }
        let radial_changed = document.as_ref() != self.data.document.as_ref().map(|r| &r.chart);
        let chart = Chart::new(next.config);
        if chart.config() == self.data.chart.config()
            && !series_changed
            && !radial_changed
            && next.background == self.data.background
            && next.identity == self.data.identity
        {
            return Ok(());
        }
        let keep_pick = if !series_changed && self.data.pick_stamp.is_some() {
            let registered = PickStamp::current(self.context, self.renderer, self.data.chart_id)?;
            let mut previous = self.data.chart.config().clone();
            previous.picked_data.clone_from(&chart.config().picked_data);
            Some(registered) == self.data.pick_stamp && &previous == chart.config()
        } else {
            false
        };
        // Config and series can introduce or remove dependencies together
        // (for example, a point color map and its colorbar). Let the renderer
        // validate and commit the complete state without an invalid interim.
        self.renderer
            .chart_mut(self.data.chart_id)
            .and_then(|mut target| {
                target.set_state(
                    gpu::config(self.data.figure_id, chart.config()),
                    gpu::series(self.data.figure_id, &next.series),
                )
            })
            .map_err(invalid)?;
        // The selection highlight is drawn separately from the ink mask.
        if keep_pick {
            self.data.pick_stamp = Some(PickStamp::current(
                self.context,
                self.renderer,
                self.data.chart_id,
            )?);
        }
        self.data.chart = chart;
        self.refresh_addresses();
        self.data.series = next.series;
        self.data.background = next.background;
        self.data.identity = next.identity;
        if let Some(chart) = document {
            self.data.document.as_mut().unwrap().chart = chart;
        }
        self.data.revision += 1;
        let after = serde_json::to_value(self.snapshot()).map_err(runtime)?;
        self.data.history.record(
            before,
            after,
            base_revision,
            self.data.revision,
            "Edit chart",
        );
        Ok(())
    }
    fn log_bounds(&mut self, axis: &str) -> PyResult<(f64, f64)> {
        self.log_bounds_for(axis, self.data.chart.config().active_layer())
    }
    fn log_bounds_for(&mut self, axis: &str, layer: renderer::LayerRef) -> PyResult<(f64, f64)> {
        let selected: Vec<_> = self
            .data
            .series
            .iter()
            .filter(|s| identity::fit_member(self.data.chart.config(), &s.series_id, axis, layer))
            .cloned()
            .collect();
        let mut geometry = HashMap::new();
        if matches!(axis, "x" | "y") {
            let xy: Vec<_> = selected
                .iter()
                .filter(|s| matches!(s.render_type, renderer::DataRenderType::Xy(_)))
                .cloned()
                .collect();
            if !xy.is_empty() {
                let bounds = self.drawn_fit_extents(Some(&xy))?;
                for (spec, range) in xy.into_iter().zip(bounds) {
                    if let Some(range) = range {
                        geometry.insert(spec.series_id, range[usize::from(axis == "y")]);
                    }
                }
            }
        }
        positive_data_bounds(
            axis,
            &selected,
            |spec| geometry.get(&spec.series_id).copied(),
            |id| {
                Chart::slot_extent(
                    self.renderer.pool(),
                    &gpu::column_id(self.data.figure_id, id),
                )
                .map_err(runtime)
            },
        )
    }
    fn fit_range_link_exits(&mut self, state: &mut Settings, active_only: bool) -> PyResult<()> {
        let link_in_scope = |s: &SeriesConfig| {
            s.render_type.range_links().is_some()
                && (!active_only
                    || state.config.layer_of_series(&s.series_id) == state.config.active_layer())
        };
        if !state.series.iter().any(|s| {
            link_in_scope(s)
                && s.render_type
                    .range_links()
                    .unwrap()
                    .links
                    .iter()
                    .any(|l| l.exit_fraction.is_none())
        }) {
            return Ok(());
        }
        let config = gpu::config(self.data.figure_id, &state.config);
        let source = state
            .series
            .iter()
            .filter(|s| s.render_type.range_links().is_none() || link_in_scope(s))
            .cloned()
            .collect::<Vec<_>>();
        let mut specs = gpu::series(self.data.figure_id, &source);
        self.renderer
            .fit_link_exits(&config, &mut specs)
            .map_err(runtime)?;
        let exits = source
            .iter()
            .zip(specs)
            .filter_map(|(original, fitted)| {
                fitted
                    .render_type
                    .range_links()
                    .map(|links| (original.series_id.as_str(), links.links.clone()))
            })
            .collect::<HashMap<_, _>>();
        for spec in &mut state.series {
            if let Some(links) = exits.get(spec.series_id.as_str())
                && let Some(style) = spec.render_type.range_links_mut()
            {
                style.links.clone_from(links);
            }
        }
        Ok(())
    }
    fn finish_layout_json(&mut self, json: &str) -> PyResult<String> {
        let mut state: Settings = parse(json)?;
        self.fit_range_link_exits(&mut state, false)?;
        self.fit_polar_label_layout(&mut state, false)?;
        serde_json::to_string(&state).map_err(runtime)
    }
    fn fit_polar_label_layout(&self, state: &mut Settings, active_only: bool) -> PyResult<()> {
        let needs_fit = |config: &Config| {
            config.polar().is_some_and(|polar| {
                polar.radial_label_angle_degrees.is_none() || polar.radius_labels_skipped.is_none()
            })
        };
        if !needs_fit(&state.config)
            && !state
                .config
                .subplots
                .iter()
                .any(|panel| needs_fit(&panel.config))
        {
            return Ok(());
        }
        let active = state.config.active_layer();
        let bars = state
            .series
            .iter()
            .filter(|spec| {
                spec.render_type.category_bars().is_some()
                    && (!active_only || state.config.layer_of_series(&spec.series_id) == active)
            })
            .cloned()
            .collect::<Vec<_>>();
        if bars.is_empty() {
            return Ok(());
        }
        let mut config = gpu::config(self.data.figure_id, &state.config);
        let bars = gpu::series(self.data.figure_id, &bars);
        if self
            .renderer
            .fit_radial_labels(&mut config, &bars)
            .map_err(runtime)?
        {
            state.config = gpu::local_config(self.data.figure_id, &config);
        }
        Ok(())
    }
    fn fit(&mut self, py: Python<'_>, padding: f64) -> PyResult<()> {
        self.fit_domain(py, padding, false, true)
    }
    fn drawn_fit_extents(
        &mut self,
        subset: Option<&[SeriesConfig]>,
    ) -> PyResult<Vec<Option<[renderer::FitExtent; 2]>>> {
        use renderer::FitExtent;
        let data = &mut *self.data;
        let specs = subset.unwrap_or(&data.series);
        let renderer = &mut *self.renderer;
        let mut result = vec![None; specs.len()];
        let mut jobs = Vec::new();
        let mut started = None;
        let mut engine_ready = false;
        for (i, spec) in specs.iter().enumerate() {
            if !data.needs_fit_reduction(spec) {
                continue;
            }
            if let Some(bounds) = data
                .drawn_bounds
                .get(&spec.series_id)
                .and_then(|entry| entry.get(spec))
            {
                result[i] = Some(bounds);
                continue;
            }
            if !engine_ready {
                started = data.host_work.start();
                pollster::block_on(renderer.ensure_errorbar_extent_engine()).map_err(runtime)?;
                engine_ready = true;
            }
            let mut scoped = gpu::series(data.figure_id, std::slice::from_ref(spec));
            if let Some(factors) = document_fit::VectorFactors::for_series(spec)
                && let Some(other) = factors.project(&mut scoped[0])
            {
                scoped.push(other);
            }
            for query in &scoped {
                if let Some(job) = renderer.begin_series_fit_extent(query).map_err(runtime)? {
                    jobs.push((i, job));
                }
            }
        }
        if !jobs.is_empty() {
            renderer.wait_idle().map_err(runtime)?;
            data.host_work.finish("native_fit_reduction", started);
        }
        let mut jobs = jobs.into_iter().peekable();
        while let Some((i, job)) = jobs.next() {
            let extent = pollster::block_on(job.resolve()).map_err(runtime)?;
            let bounds = extent.map_or([FitExtent::EMPTY; 2], |e| {
                [e.x, e.y].map(|axis| FitExtent {
                    min: axis.min,
                    max: axis.max,
                    min_positive: axis.min_positive,
                })
            });
            let combined = result[i].get_or_insert([FitExtent::EMPTY; 2]);
            for (total, axis) in combined.iter_mut().zip(bounds) {
                total.union(&axis);
            }
            // A centred vector has two jobs. Publish only after both resolve.
            if jobs.peek().is_none_or(|(next, _)| *next != i)
                && let Some(cached) = document_fit::DrawnBounds::new(&specs[i], *combined)
            {
                data.drawn_bounds.insert(specs[i].series_id.clone(), cached);
            }
        }
        Ok(result)
    }
    fn fitted_series_extents(&mut self) -> PyResult<Vec<[renderer::FitExtent; 2]>> {
        let drawn = self.drawn_fit_extents(None)?;
        let specs = &self.data.series;
        let mut extents = Vec::with_capacity(specs.len());
        for (spec, bounds) in specs.iter().zip(drawn) {
            let mut bounds = match bounds {
                Some(bounds) => bounds,
                None => {
                    let extent = |id| {
                        Chart::slot_extent(
                            self.renderer.pool(),
                            &gpu::column_id(self.data.figure_id, id),
                        )
                        .map_err(runtime)
                    };
                    [extent(&spec.x_column)?, extent(&spec.y_column)?]
                }
            };
            if let renderer::DataRenderType::Histogram(renderer::data_config::HistogramSeries {
                bar,
                ..
            }) = &spec.render_type
            {
                let dimension = usize::from(matches!(
                    bar.orientation,
                    renderer::data_config::BarOrientation::Vertical
                ));
                bounds[dimension].union(&renderer::FitExtent {
                    min: bar.baseline,
                    max: bar.baseline,
                    min_positive: (bar.baseline > 0.).then_some(bar.baseline),
                });
            }
            extents.push(bounds);
        }
        Ok(extents)
    }
    fn fit_domain(
        &mut self,
        py: Python<'_>,
        padding: f64,
        active_only: bool,
        fit_exits: bool,
    ) -> PyResult<()> {
        if !padding.is_finite() || padding < 0.0 {
            return Err(invalid("padding must be finite and non-negative"));
        }
        if self.data.chart.config().view_3d().is_some()
            || self.data.chart.config().ternary().is_some()
            || self.data.chart.config().parallel().is_some()
            || self.data.series.iter().any(|s| {
                !matches!(
                    s.render_type,
                    renderer::DataRenderType::Xy(_)
                        | renderer::DataRenderType::Field(_)
                        | renderer::DataRenderType::Histogram(..)
                        | renderer::DataRenderType::Vector(..)
                )
            })
        {
            let specs = gpu::series(self.data.figure_id, &self.data.series);
            let mut chart = Chart::new(gpu::config(self.data.figure_id, self.data.chart.config()));
            let config = chart.config().clone();
            let mut layers = vec![renderer::LayerRef::Base];
            layers.extend((0..config.overlays.len()).map(renderer::LayerRef::Overlay));
            for (i, subplot) in config.subplots.iter().enumerate() {
                layers.push(renderer::LayerRef::Subplot(i));
                layers.extend(
                    (0..subplot.config.overlays.len())
                        .map(|o| renderer::LayerRef::SubplotOverlay(i, o)),
                );
            }
            for layer in layers {
                if !active_only || layer == config.active_layer() {
                    chart
                        .auto_fit_layer_union(self.renderer.pool(), layer, &specs, padding)
                        .map_err(runtime)?;
                    document_fit::include_energy_levels(&mut chart, layer, &specs, padding);
                    let local = match layer {
                        renderer::LayerRef::Subplot(i)
                        | renderer::LayerRef::SubplotOverlay(i, _) => &config.subplots[i].config,
                        _ => &config,
                    };
                    if local.view_3d().is_some()
                        && specs.iter().any(|s| {
                            matches!(s.render_type, renderer::DataRenderType::Vector(..)) && {
                                let (x, y) = config.series_fit_roles(layer, &s.series_id);
                                x || y
                            }
                        })
                    {
                        let (x, y) = py.detach(|| -> PyResult<_> {
                            pollster::block_on(self.renderer.ensure_errorbar_extent_engine())
                                .map_err(runtime)?;
                            let mut x = renderer::FitExtent::EMPTY;
                            let mut y = renderer::FitExtent::EMPTY;
                            for s in &specs {
                                let (fit_x, fit_y) = config.series_fit_roles(layer, &s.series_id);
                                if !(fit_x || fit_y)
                                    || s.is_dataless()
                                    || s.render_type.range_links().is_some()
                                {
                                    continue;
                                }
                                let mut a = Chart::slot_extent(self.renderer.pool(), &s.x_column)
                                    .map_err(runtime)?;
                                let mut b = Chart::slot_extent(self.renderer.pool(), &s.y_column)
                                    .map_err(runtime)?;
                                if let Some(job) =
                                    self.renderer.begin_series_fit_extent(s).map_err(runtime)?
                                {
                                    self.renderer.wait_idle().map_err(runtime)?;
                                    if let Some(e) =
                                        pollster::block_on(job.resolve()).map_err(runtime)?
                                    {
                                        a = renderer::FitExtent {
                                            min: e.x.min,
                                            max: e.x.max,
                                            min_positive: e.x.min_positive,
                                        };
                                        b = renderer::FitExtent {
                                            min: e.y.min,
                                            max: e.y.max,
                                            min_positive: e.y.min_positive,
                                        };
                                    }
                                }
                                if fit_x {
                                    x.union(&a);
                                }
                                if fit_y {
                                    y.union(&b);
                                }
                            }
                            Ok((x, y))
                        })?;
                        chart.auto_fit_layer_extent(layer, &x, &y, padding);
                    }
                }
            }
            let mut state = self.snapshot();
            state.config = gpu::local_config(self.data.figure_id, chart.config());
            if fit_exits {
                self.fit_range_link_exits(&mut state, active_only)?;
                self.fit_polar_label_layout(&mut state, active_only)?;
            }
            return self.apply_settings_model(state);
        }
        let extents = py.detach(|| self.fitted_series_extents())?;
        let config = document_fit::fit(
            self.data.chart.config(),
            &self.data.series,
            &extents,
            padding,
            active_only,
        );
        self.commit_config(config)
    }
    fn set_range(&mut self, axis: &str, min: f64, max: f64) -> PyResult<()> {
        if !min.is_finite() || !max.is_finite() || min >= max {
            return Err(invalid("range must be finite and increasing"));
        }
        let next = document_fit::set_range(self.data.chart.config(), axis, min, max)?;
        self.commit_config(next)
    }

    fn render_rgba<'py>(
        &mut self,
        py: Python<'py>,
        scale: f32,
    ) -> PyResult<(u32, u32, Bound<'py, PyBytes>)> {
        if !scale.is_finite() || !(0.25..=8.0).contains(&scale) {
            return Err(invalid("scale must be 0.25..8"));
        }
        let image = py.detach(|| self.render(scale, None))?;
        Ok((image.width, image.height, PyBytes::new(py, &image.rgba)))
    }
    fn render_png<'py>(&mut self, py: Python<'py>, scale: f32) -> PyResult<Bound<'py, PyBytes>> {
        let bytes = py.detach(|| self.export_format("png", scale, None))?;
        Ok(PyBytes::new(py, &bytes))
    }
    fn hit_test(&mut self, x: f32, y: f32) -> PyResult<Option<String>> {
        selection::validate_point(x, y)?;
        if self.data.document.is_some() {
            let frame = self.document_frame()?;
            let map = frame.decorations();
            let annotations = self.document_annotations()?;
            return Ok(
                match radial_compat::hit_test_layer(
                    &annotations,
                    self.data.document.as_ref().unwrap().chart.active_layer(),
                    map,
                    [x, y],
                ) {
                    Some(renderer::LayerHit::Annotation { index, .. }) => {
                        Some(format!("annotation_{index}"))
                    }
                    Some(renderer::LayerHit::Element(id)) => {
                        map.element(id).map(|e| e.id.element_id())
                    }
                    None => None,
                },
            );
        }
        if self.data.chart.config().active_layer() == renderer::LayerRef::Annotations {
            let view = self.annotation_view()?;
            if let Some(id) = view.annotation_map().hit_test([x, y]) {
                let index = view
                    .annotation_map()
                    .entries()
                    .find(|(hit, _)| *hit == id)
                    .map(|(_, item)| item.index)
                    .unwrap();
                return Ok(Some(format!(
                    "annotation:{}",
                    self.data.chart.config().annotations.items[index].id
                )));
            }
        }
        Ok(self
            .data
            .hitmap
            .hit_test(
                self.data.chart.config(),
                &CpuTextMeasure::for_style(&self.data.chart.config().draw_style),
                x,
                y,
            )
            .and_then(|id| self.data.hitmap.get(id))
            .map(|el| el.element_id()))
    }
    fn bounds_json(&mut self, target: &str) -> PyResult<String> {
        if self.data.document.is_some()
            && let Some(index) = target
                .strip_prefix("annotation_")
                .and_then(|v| v.parse::<usize>().ok())
        {
            let frame = self.document_annotations()?;
            let value = frame.annotations().find(index).and_then(|id|frame.annotations().selection_box(id)).map(|b|json!({"rect":[b.rect().x,b.rect().y,b.rect().width,b.rect().height],"handles":b.handles().iter().map(|r|vec![r.x,r.y,r.width,r.height]).collect::<Vec<_>>()}));
            return serde_json::to_string(&value).map_err(runtime);
        }

        if target.starts_with("annotation:") {
            let view = self.annotation_view()?;
            let map = view.annotation_map();
            let value = map.find(self.annotation_index(target)?).and_then(|id| map.selection_box(id)).map(|b| json!({"rect":[b.rect().x,b.rect().y,b.rect().width,b.rect().height],"handles":b.handles().iter().map(|r|vec![r.x,r.y,r.width,r.height]).collect::<Vec<_>>() }));
            return serde_json::to_string(&value).map_err(runtime);
        }

        if self.data.document.is_some() {
            let frame = self.document_frame()?;
            let map = frame.decorations();
            let (id, _) = map
                .entries()
                .find(|(_, e)| e.id.element_id() == target)
                .ok_or_else(|| invalid("unknown decoration"))?;
            let value=map.selection_box(id).map(|b|json!({"rect":[b.rect().x,b.rect().y,b.rect().width,b.rect().height],"handles":b.handles().iter().map(|r|vec![r.x,r.y,r.width,r.height]).collect::<Vec<_>>()}));
            return serde_json::to_string(&value).map_err(runtime);
        }
        let id = self.element(target)?;
        let measure = CpuTextMeasure::for_style(&self.data.chart.config().draw_style);
        let value = self.data.hitmap.selection_box(id, self.data.chart.config(), &measure).map(|b| json!({
            "rect": [b.rect().x, b.rect().y, b.rect().width, b.rect().height],
            "handles": b.handles().iter().map(|r| vec![r.x, r.y, r.width, r.height]).collect::<Vec<_>>()
        }));
        serde_json::to_string(&value).map_err(runtime)
    }
    fn resize_handle(&mut self, target: &str, x: f32, y: f32) -> PyResult<Option<String>> {
        if target.starts_with("annotation:") {
            let view = self.annotation_view()?;
            return Ok(view
                .annotation_map()
                .find(self.annotation_index(target)?)
                .and_then(|id| view.annotation_map().hit_resize_handle(id, [x, y]))
                .map(|h| format!("{h:?}")));
        }
        let id = self.element(target)?;
        Ok(self
            .data
            .hitmap
            .get(id)
            .and_then(|e| e.as_resizable())
            .and_then(|e| {
                e.hit_resize_handle(
                    self.data.chart.config(),
                    &CpuTextMeasure::for_style(&self.data.chart.config().draw_style),
                    x,
                    y,
                )
            })
            .map(|h| format!("{h:?}")))
    }
    fn drag(&mut self, target: &str, dx: f32, dy: f32, handle: Option<&str>) -> PyResult<bool> {
        let started = self.data.host_work.start();
        let result = self.drag_inner(target, dx, dy, handle, None);
        self.data.host_work.finish("drag", started);
        result
    }
    fn drag_inner(
        &mut self,
        target: &str,
        dx: f32,
        dy: f32,
        handle: Option<&str>,
        snap: Option<([f32; 2], &mut renderer::layout::DragSnap)>,
    ) -> PyResult<bool> {
        if !dx.is_finite() || !dy.is_finite() {
            return Err(invalid("drag must be finite"));
        }
        if self.data.document.is_some() {
            return self.document_drag(target, dx, dy, handle);
        }
        if target.starts_with("annotation:") {
            let view = self.annotation_view()?;
            return self.drag_annotation_with_map(
                view.annotation_map(),
                target,
                dx,
                dy,
                handle,
                snap.map(|(_, snap)| snap),
            );
        }

        let id = self.element(target)?;
        let el = self.data.hitmap.get(id).unwrap();
        let mut cfg = self.data.chart.config().clone();
        let result = if let Some(handle) = handle {
            let h: ResizeHandle = ALL_HANDLES
                .into_iter()
                .find(|h| format!("{h:?}") == handle)
                .ok_or_else(|| invalid("unknown resize handle"))?;
            el.as_resizable()
                .ok_or_else(|| invalid("element cannot be resized"))?
                .resize_by(&mut cfg, &CpuTextMeasure::default(), h, dx, dy)
        } else if let Some((at, snap)) = snap {
            let areas = cfg.snap_areas();
            let measure = CpuTextMeasure::for_style(&cfg.draw_style);
            self.data
                .hitmap
                .drag_snapped(id, &mut cfg, &measure, Some(at), dx, dy, areas, snap)
                .ok_or_else(|| invalid("element cannot be dragged"))?
        } else {
            el.as_draggable()
                .ok_or_else(|| invalid("element cannot be dragged"))?
                .drag_by(&mut cfg, &CpuTextMeasure::default(), dx, dy)
        };
        if result == renderer::layout::NudgeResult::Moved {
            self.commit_config(cfg)?;
            Ok(true)
        } else {
            Ok(false)
        }
    }
    /// The presented view already owns the renderer's measured anchor space.
    /// Deltas must be in that map's pixels (surface pixels for a native view).
    fn drag_annotation_with_map(
        &mut self,
        map: &renderer::AnnotationMap,
        target: &str,
        dx: f32,
        dy: f32,
        handle: Option<&str>,
        snap: Option<&mut renderer::layout::DragSnap>,
    ) -> PyResult<bool> {
        let started = self.data.host_work.start();
        if !dx.is_finite() || !dy.is_finite() {
            return Err(invalid("drag must be finite"));
        }
        let index = self.annotation_index(target)?;
        if map.layer().items.get(index).map(|item| &item.id)
            != self
                .data
                .chart
                .config()
                .annotations
                .items
                .get(index)
                .map(|item| &item.id)
        {
            return Err(invalid(
                "annotation frame must be refreshed after reordering",
            ));
        }
        let id = map
            .find(index)
            .ok_or_else(|| invalid("annotation is not visible"))?;
        let mut config = self.data.chart.config().clone();
        let moved = if let Some(handle) = handle {
            let handle = ALL_HANDLES
                .into_iter()
                .find(|h| format!("{h:?}") == handle)
                .ok_or_else(|| invalid("unknown resize handle"))?;
            map.resize_by(&mut config.annotations, id, handle, dx, dy)
        } else if let Some(snap) = snap {
            map.drag_snapped(&mut config.annotations, id, dx, dy, snap)
        } else {
            map.drag_by(&mut config.annotations, id, dx, dy)
        };
        let moved = moved == Some(renderer::layout::NudgeResult::Moved);
        if moved {
            self.commit_config(config)?;
        }
        self.data.host_work.finish("annotation_move", started);
        Ok(moved)
    }
    fn pick_json(&mut self, py: Python<'_>, x: f32, y: f32) -> PyResult<String> {
        selection::validate_point(x, y)?;
        if self.data.document.is_some() {
            return py.detach(|| self.pick_document(x, y));
        }
        // A pointer outside the canvas and its entire pick radius cannot
        // hit data. Avoid waking the GPU, but still clear an old selection.
        const RADIUS: f32 = 6.0;
        let area = self.data.chart.config().document_area();
        if x < area.x as f32 - RADIUS
            || x > (area.x + area.width) as f32 + RADIUS
            || y < area.y as f32 - RADIUS
            || y > (area.y + area.height) as f32 + RADIUS
        {
            self.clear_data_selection()?;
            return Ok("null".to_owned());
        }
        let picked = py.detach(|| {
            self.renderer
                .enable_gpu_picking_blocking(renderer::PickingOptions::new())
                .map_err(runtime)?;
            let stamp = PickStamp::current(self.context, self.renderer, self.data.chart_id)?;
            if Some(stamp) != self.data.pick_stamp {
                let started = self.data.host_work.start();
                let chart =
                    Chart::as_given(gpu::config(self.data.figure_id, self.data.chart.config()));
                let mut view = self
                    .renderer
                    .create_chart_view(
                        &chart,
                        chart.config().chart_area.0,
                        renderer::ViewOptions::new(),
                    )
                    .map_err(runtime)?;
                self.prepare_pick_view(&mut view)?;
                self.data.pick_stamp = Some(PickStamp::current(
                    self.context,
                    self.renderer,
                    self.data.chart_id,
                )?);
                self.data.host_work.finish("native_pick_prepare", started);
            }
            let request = GpuPickRequest::new([x, y], area, 1.0, RADIUS);
            let ticket = self
                .renderer
                .chart_mut(self.data.chart_id)
                .and_then(|mut chart| chart.pick_data(request))
                .map_err(runtime)?;
            ticket.resolve_blocking().map_err(runtime)
        })?;
        let picked = picked.map(|p| {
            let mut reference = p.to_ref();
            gpu::local_selection(self.data.figure_id, &mut reference);
            (p.distance_px(), reference)
        });
        let selected = picked
            .as_ref()
            .map(|p| renderer::config::DataSelectionsConfig::new().with_refs(vec![p.1.clone()]));
        if self.data.chart.config().picked_data != selected {
            let mut cfg = self.data.chart.config().clone();
            cfg.picked_data = selected;
            self.commit_config(cfg)?;
        }
        let value =
            picked.map(|p| json!({"target":p.1.series_id(), "distance_px":p.0, "identity":p.1}));
        serde_json::to_string(&value).map_err(runtime)
    }
    fn clear_data_selection(&mut self) -> PyResult<()> {
        if let Some(radial) = self.data.document.as_mut() {
            let old = radial.chart.clone();
            radial.chart.clear_selection();
            if radial.chart != old {
                self.data.revision += 1;
            }
            return Ok(());
        }
        if self.data.chart.config().picked_data.is_some() {
            let mut cfg = self.data.chart.config().clone();
            cfg.picked_data = None;
            self.commit_config(cfg)?;
        }
        Ok(())
    }
    fn selection_details_json(&mut self, py: Python<'_>) -> PyResult<String> {
        let reference = self.selected_data().cloned();
        let details = reference
            .map(|r| py.detach(|| self.selection_details(&r)))
            .transpose()?;
        serde_json::to_string(&details).map_err(runtime)
    }
    fn move_data_selection(&mut self, py: Python<'_>, dx: i32, dy: i32) -> PyResult<bool> {
        py.detach(|| self.step_selection(dx, dy))
    }
    fn info_json(&self) -> String {
        let host_bytes = self.data.target.as_ref().map_or(0, |t| {
            u64::from(t.width) * u64::from(t.height) * 4
                + u64::from(t.row_bytes) * u64::from(t.height)
        });
        json!({"adapter": self.context.adapter_info, "gpu_context_id":self.context.id,"figure_id":self.data.figure_id,"gpu_sharing":"process","active_figures":self.renderer.chart_order().len(),"figure_column_bytes":self.data.columns.values().map(|v|v.len as u64 * 8).sum::<u64>(), "revision": self.data.revision, "column_uploads": self.data.uploads, "rgba_readbacks": self.data.readbacks, "png_encodes": self.data.png_encodes, "columns": self.data.columns.len(),
            "host_work":self.data.host_work.snapshot(),"selection_value_readbacks":self.data.selection_value_readbacks,"pool_capacity_bytes": self.renderer.pool().capacity(), "pool_used_bytes": self.renderer.pool().used_bytes(),
            "known_gpu_bytes": self.renderer.gpu_memory_usage().total_bytes() + host_bytes + self.data.document.as_ref().map_or(0, |r| r.gpu_bytes()), "allocation_mode": if self.data.document.is_some() { "bounded" } else { "resident" }, "preparation": self.data.preparation}).to_string()
    }
}

mod annotation_edit;
mod axis_edit;
mod bounded;
mod chart_api;
mod composite;
mod desktop;
mod document_fit;
mod drawing;
mod edit_history;
mod editor;
mod gpu;
mod host_work;
mod identity;
mod interaction;
mod navigation;
mod notebook;
mod project;
mod project_readback;
mod property_catalog;
mod radial_compat;
mod target_chooser;
mod view_gesture;
use view_gesture::tick_policy;
mod ui_fonts;
use identity::{validate_columns, validate_identity};
mod selection;
mod selection_019;
mod value_labels;

#[pyclass(module = "figgyplot._native")]
struct NativeFigure {
    core: Arc<Mutex<FigureCore>>,
}

impl NativeFigure {
    fn lock(&self) -> PyResult<std::sync::MutexGuard<'_, FigureCore>> {
        Python::attach(|py| self.core.lock_py_attached(py))
            .map_err(|_| runtime("native Figure lock poisoned"))
    }
    fn with<R>(&self, operation: impl FnOnce(&mut FigureAccess<'_>) -> PyResult<R>) -> PyResult<R> {
        let mut data = self.lock()?;
        let gpu = Arc::clone(&data.gpu);
        let mut renderer = gpu::lock(&gpu)?;
        operation(&mut FigureAccess::new(&gpu, &mut data, &mut renderer))
    }
}
#[pymethods]
impl NativeFigure {
    #[new]
    #[pyo3(signature=(width=960, height=600, pool_bytes=8388608, dpi=120.0))]
    fn new(py: Python<'_>, width: u32, height: u32, pool_bytes: u64, dpi: f64) -> PyResult<Self> {
        if !dpi.is_finite() || dpi <= 0.0 {
            return Err(invalid("dpi must be positive and finite"));
        }
        let mut core = FigureCore::new(py, width, height, pool_bytes)?;
        core.code_dpi = dpi;
        Ok(Self {
            core: Arc::new(Mutex::new(core)),
        })
    }
    #[pyo3(signature=(id, array, *, allow_missing=false))]
    fn upload_column(
        &self,
        id: &str,
        array: &Bound<'_, PyAny>,
        allow_missing: bool,
    ) -> PyResult<()> {
        self.with(|core| core.upload_column(id, array, allow_missing))
    }
    fn upload_composite(
        &self,
        kind: &str,
        id: &str,
        data: &Bound<'_, pyo3::types::PyDict>,
    ) -> PyResult<()> {
        self.with(|c| c.upload_composite(kind, id, data))
    }
    #[pyo3(signature = (format, scale, *, transparent=false))]
    fn export_bytes<'py>(
        &self,
        py: Python<'py>,
        format: &str,
        scale: f32,
        transparent: bool,
    ) -> PyResult<Bound<'py, PyBytes>> {
        let clear = transparent.then_some(Color::new(0., 0., 0., 0.));
        let data = self.with(|c| py.detach(|| c.export_format(format, scale, clear)))?;
        Ok(PyBytes::new(py, &data))
    }
    fn remove_column(&self, id: &str) -> PyResult<()> {
        self.with(|core| core.remove_column(id))
    }
    fn settings_json(&self) -> PyResult<String> {
        self.with(|core| core.settings_json())
    }
    fn project_snapshot<'py>(
        &self,
        py: Python<'py>,
    ) -> PyResult<(String, String, Vec<Bound<'py, PyBytes>>)> {
        let (settings, manifest, buffers) =
            py.detach(|| self.with(|core| core.project_snapshot()))?;
        Ok((
            settings,
            manifest,
            buffers.iter().map(|b| PyBytes::new(py, b)).collect(),
        ))
    }
    fn add_series(&self, json: &str) -> PyResult<()> {
        self.with(|core| core.add_series(json))
    }
    fn add_series_fitted(
        &self,
        py: Python<'_>,
        json: &str,
        config: Option<&str>,
        bounds: Option<[f64; 4]>,
    ) -> PyResult<()> {
        self.with(|core| core.add_series_fitted(py, json, config, bounds))
    }
    #[pyo3(signature=(json, config, identity=None, category_columns=None))]
    fn add_series_batch(
        &self,
        py: Python<'_>,
        json: &str,
        config: &str,
        identity: Option<&str>,
        category_columns: Option<&str>,
    ) -> PyResult<()> {
        self.with(|core| core.add_series_batch(py, json, config, identity, category_columns))
    }
    fn category_column_values(&self, id: &str) -> PyResult<Vec<f64>> {
        self.with(|core| {
            let rows = core
                .data
                .columns
                .get(id)
                .ok_or_else(|| invalid("unknown category column"))?
                .len;
            let samples = (0..rows)
                .map(|index| (id.to_owned(), index))
                .collect::<Vec<_>>();
            core.read_samples(&samples)
        })
    }
    #[pyo3(signature=(json, dpi=None))]
    fn apply_settings(&self, json: &str, dpi: Option<f64>) -> PyResult<()> {
        if dpi.is_some_and(|v| !v.is_finite() || v <= 0.) {
            return Err(invalid("dpi must be positive and finite"));
        }
        self.with(|core| {
            core.apply_settings(json)?;
            if let Some(dpi) = dpi {
                core.data.code_dpi = dpi;
            }
            Ok(())
        })
    }
    fn migrate_range_links_json(&self, document: &str) -> PyResult<String> {
        self.with(|core| {
            range_links::migrate(parse(document)?, |samples| core.read_samples(samples))
                .map(|value| value.to_string())
        })
    }
    fn finish_layout_json(&self, document: &str) -> PyResult<String> {
        self.with(|core| core.finish_layout_json(document))
    }
    fn edit_history_json(&self) -> PyResult<String> {
        self.with(|core| Ok(core.data.history.status().to_string()))
    }
    fn column_extents_json(&self) -> PyResult<String> {
        Ok(self.lock()?.column_extents().to_string())
    }
    fn column_row_count(&self, id: &str) -> PyResult<Option<usize>> {
        self.with(|core| Ok(core.data.columns.get(id).map(|v| v.len)))
    }
    fn edit_operations_json(&self) -> PyResult<String> {
        self.with(|core| Ok(core.data.history.operations().to_string()))
    }
    fn undo(&self) -> PyResult<()> {
        self.with(|core| core.replay_edit(false))
    }
    fn redo(&self) -> PyResult<()> {
        self.with(|core| core.replay_edit(true))
    }
    fn reset_edits(&self) -> PyResult<()> {
        self.with(|core| core.reset_edits())
    }
    fn mark_edit_baseline(&self) -> PyResult<()> {
        self.with(|core| {
            let state = serde_json::to_value(core.snapshot()).map_err(runtime)?;
            core.data.history.mark_baseline(state)
        })
    }
    fn begin_edit(&self, label: &str) -> PyResult<()> {
        self.with(|core| {
            core.begin_edit(label);
            Ok(())
        })
    }
    fn end_edit(&self) -> PyResult<()> {
        self.with(|core| {
            core.end_edit();
            Ok(())
        })
    }
    fn set_bounded(&self, family: &str, json: &str) -> PyResult<()> {
        self.with(|core| core.set_bounded(family, json))
    }
    fn set_radial(&self, json: &str) -> PyResult<()> {
        self.with(|core| core.set_radial(json))
    }
    fn fit_active(&self, py: Python<'_>, padding: f64) -> PyResult<()> {
        self.with(|core| core.fit_domain(py, padding, true, true))
    }
    fn fit(&self, py: Python<'_>, padding: f64) -> PyResult<()> {
        self.with(|core| core.fit(py, padding))
    }
    fn log_bounds_at(&self, axis: &str, layer: &str) -> PyResult<(f64, f64)> {
        let layer = parse(layer)?;
        self.with(|core| core.log_bounds_for(axis, layer))
    }
    fn log_bounds(&self, axis: &str) -> PyResult<(f64, f64)> {
        self.with(|core| core.log_bounds(axis))
    }
    fn prepare_json(&self, py: Python<'_>) -> PyResult<String> {
        self.with(|core| core.prepare(py))
    }
    fn set_range(&self, axis: &str, min: f64, max: f64) -> PyResult<()> {
        self.with(|core| core.set_range(axis, min, max))
    }
    fn bounds_json(&self, target: &str) -> PyResult<String> {
        self.with(|core| core.bounds_json(target))
    }
    fn resize_handle(&self, target: &str, x: f32, y: f32) -> PyResult<Option<String>> {
        self.with(|core| core.resize_handle(target, x, y))
    }
    #[pyo3(signature=(target, dx, dy, handle=None))]
    fn drag(&self, target: &str, dx: f32, dy: f32, handle: Option<&str>) -> PyResult<bool> {
        self.with(|core| core.drag(target, dx, dy, handle))
    }
    #[getter]
    fn _has_document_chart(&self) -> PyResult<bool> {
        Ok(self.lock()?.document.is_some())
    }
    fn pick_json(&self, py: Python<'_>, x: f32, y: f32) -> PyResult<String> {
        self.with(|core| core.pick_json(py, x, y))
    }
    fn clear_data_selection(&self) -> PyResult<()> {
        self.with(|core| core.clear_data_selection())
    }
    fn selection_details_json(&self, py: Python<'_>) -> PyResult<String> {
        self.with(|core| core.selection_details_json(py))
    }
    fn move_data_selection(&self, py: Python<'_>, dx: i32, dy: i32) -> PyResult<bool> {
        self.with(|core| core.move_data_selection(py, dx, dy))
    }
    #[pyo3(signature=(scale=1.0))]
    fn render_rgba<'py>(
        &self,
        py: Python<'py>,
        scale: f32,
    ) -> PyResult<(u32, u32, Bound<'py, PyBytes>)> {
        self.with(|core| core.render_rgba(py, scale))
    }
    #[pyo3(signature=(scale=1.0))]
    fn render_png<'py>(&self, py: Python<'py>, scale: f32) -> PyResult<Bound<'py, PyBytes>> {
        self.with(|core| core.render_png(py, scale))
    }
    fn hit_test(&self, x: f32, y: f32) -> PyResult<Option<String>> {
        self.with(|core| core.hit_test(x, y))
    }
    fn info_json(&self) -> PyResult<String> {
        self.with(|core| Ok(core.info_json()))
    }
    /// Messages for tick settings the last rebuilt axis raster replaced, each
    /// returned once after the list changed.
    fn take_render_warnings(&self) -> PyResult<Vec<String>> {
        Ok(std::mem::take(&mut self.lock()?.pending_warnings))
    }
    #[getter]
    fn revision(&self) -> PyResult<u64> {
        Ok(self.lock()?.revision)
    }
    #[pyo3(signature=(block=true))]
    fn show(&self, py: Python<'_>, block: bool) -> PyResult<desktop::WindowHandle> {
        let core = self.core.clone();
        py.detach(move || desktop::show(core, block))
    }
}

#[pymodule(gil_used = true)]
fn _native(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_class::<NativeFigure>()?;
    m.add_function(wrap_pyfunction!(value_labels::format_value_labels_json, m)?)?;
    m.add_function(wrap_pyfunction!(chart_api::series_template_json, m)?)?;
    m.add_function(wrap_pyfunction!(chart_api::format_radial_labels_json, m)?)?;
    m.add_function(wrap_pyfunction!(chart_api::coordinate_defaults_json, m)?)?;
    m.add_function(wrap_pyfunction!(chart_api::transform_settings_json, m)?)?;
    m.add_function(wrap_pyfunction!(chart_api::place_feynman_vertices_json, m)?)?;
    m.add_function(wrap_pyfunction!(chart_api::convert_legacy_chart_json, m)?)?;
    m.add_function(wrap_pyfunction!(gpu::release_gpu, m)?)?;
    m.add_function(wrap_pyfunction!(gpu::collect_gpu, m)?)?;
    m.add_class::<notebook::NotebookFigure>()?;
    m.add_class::<desktop::WindowHandle>()?;
    m.add_function(wrap_pyfunction!(desktop::poll_events, m)?)?;
    m.add_function(wrap_pyfunction!(desktop::run_events, m)?)?;
    m.add_function(wrap_pyfunction!(persistent_settings_json, m)?)?;
    m.add_function(wrap_pyfunction!(default_colorbar_json, m)?)?;
    m.add_function(wrap_pyfunction!(color_palettes_json, m)?)?;
    m.add_function(wrap_pyfunction!(canonical_style_state_json, m)?)?;
    m.add_function(wrap_pyfunction!(rebuild_legend_json, m)?)?;
    m.add_function(wrap_pyfunction!(bounded::default_radial_json, m)?)?;
    m.add_function(wrap_pyfunction!(bounded::default_bounded_json, m)?)?;
    m.add_function(wrap_pyfunction!(draw_style_specs_json, m)?)?;
    m.add_function(wrap_pyfunction!(theme_names, m)?)?;
    m.add_function(wrap_pyfunction!(font_family_available, m)?)?;
    m.add_function(wrap_pyfunction!(review_font_data, m)?)?;
    m.add_function(wrap_pyfunction!(text_segments_json, m)?)?;
    m.add_function(wrap_pyfunction!(segments_plain_text, m)?)?;
    m.add_function(wrap_pyfunction!(fitted_chart_title_margin, m)?)?;
    m.add_function(wrap_pyfunction!(fitted_colorbar_title_margin, m)?)?;
    m.add_function(wrap_pyfunction!(fitted_range_json, m)?)?;
    m.add_function(wrap_pyfunction!(navigation::object_outline_json, m)?)?;
    m.add_function(wrap_pyfunction!(
        property_catalog::layout::reposition_panel_json,
        m
    )?)?;
    m.add_function(wrap_pyfunction!(
        property_catalog::layout::follow_insets_json,
        m
    )?)?;
    m.add_function(wrap_pyfunction!(
        property_catalog::layout::add_inset_json,
        m
    )?)?;
    m.add_function(wrap_pyfunction!(
        property_catalog::diagrams::spectral_colors_json,
        m
    )?)?;
    m.add_function(wrap_pyfunction!(
        property_catalog::diagrams::wavelength_labels_json,
        m
    )?)?;
    m.add_function(wrap_pyfunction!(property_catalog::editor_catalog_json, m)?)?;
    m.add_function(wrap_pyfunction!(
        property_catalog::review_object_bindings_json,
        m
    )?)?;
    m.add_function(wrap_pyfunction!(review_images::review_image_json, m)?)?;
    m.add_function(wrap_pyfunction!(property_catalog::editor_property_json, m)?)?;
    m.add_function(wrap_pyfunction!(navigation::bounded_view_json, m)?)?;
    m.add_function(wrap_pyfunction!(axis_edit::axis_address_json, m)?)?;
    m.add_function(wrap_pyfunction!(axis_edit::complete_axis_edit_json, m)?)?;
    m.add_function(wrap_pyfunction!(axis_edit::scale_axes_json, m)?)?;
    m.add_function(wrap_pyfunction!(axis_edit::tick_mode_json, m)?)?;
    m.add(
        "_LINE_STYLES",
        pyo3::types::PyTuple::new(m.py(), property_catalog::LINE_STYLES.iter().copied())?,
    )?;
    m.add("__version__", env!("CARGO_PKG_VERSION"))?;
    Ok(())
}

#[pyfunction]
fn persistent_settings_json(settings: &str) -> PyResult<String> {
    let state: Value = parse(settings)?;
    serde_json::to_string(&edit_history::persistent(state)).map_err(runtime)
}

/// Whether a font family resolves to a registered or installed face rather
/// than the bundled fallback (native text stack).
#[pyfunction]
fn font_family_available(family: &str) -> bool {
    renderer::font_family_available(family)
}

/// The renderer's plain-text segments for `text`, including its
/// superscript/subscript character mapping.
#[pyfunction]
fn text_segments_json(text: &str) -> PyResult<String> {
    serde_json::to_string(&renderer::text::rich_segments_from_label(text)).map_err(runtime)
}

/// The text whose renderer segments are exactly `json`, when there is one.
/// Lets code export write `text_segments("10⁻³")` back instead of raw dicts.
#[pyfunction]
fn segments_plain_text(json: &str) -> PyResult<Option<String>> {
    let segments: Vec<renderer::text::RichSegment> = parse(json)?;
    Ok(plain_text_of(&segments))
}

/// The text whose renderer segments are exactly `segments`, when there is one:
/// the inverse of `rich_segments_from_text`, so editors can show and re-map
/// "10⁻³" without losing its superscripts.
pub(crate) fn plain_text_of(segments: &[renderer::text::RichSegment]) -> Option<String> {
    use renderer::text::{RichSegment, rich_segments_from_text};
    use std::sync::OnceLock;
    // Characters the renderer maps to styled segments, found by asking the
    // renderer itself over the blocks that hold super/subscript forms.
    static STYLED: OnceLock<Vec<(RichSegment, char)>> = OnceLock::new();
    let styled = STYLED.get_or_init(|| {
        ('\u{a0}'..='\u{2fff}')
            .chain('\u{1d00}'..='\u{1dbf}')
            .filter_map(|c| {
                let segment = rich_segments_from_text(&c.to_string()).pop()?;
                (segment.text != c).then_some((segment, c))
            })
            .collect()
    });
    let text: String = segments
        .iter()
        .map(|segment| {
            styled
                .iter()
                .find(|(styled, _)| styled == segment)
                .map_or(segment.text, |(_, c)| *c)
        })
        .collect();
    (rich_segments_from_text(&text) == segments).then_some(text)
}

/// `chart_title.top_margin` after the renderer's title-band fit: grown to the
/// measured title when the title is taller than its band, otherwise as given.
/// The title helpers call it; settings applied directly keep their margin.
#[pyfunction]
fn fitted_chart_title_margin(config: &str) -> PyResult<f32> {
    let mut config: Config = parse(config)?;
    let measure = renderer::CpuTextMeasure::for_style(&config.draw_style);
    renderer::layout::fit_chart_title_margin(&mut config, &measure);
    Ok(config.chart_title.top_margin)
}

/// Grow the default colourbar label band using the renderer's painted bounds.
/// Python uses this CPU-only helper for both native and notebook label setters.
/// Manual title offsets and explicit layout edits stay owned by the caller.
#[pyfunction]
fn fitted_colorbar_title_margin(config: &str) -> PyResult<f32> {
    use renderer::SelectionGeometry;
    let config: Config = parse(config)?;
    let bar = config
        .colorbar
        .as_ref()
        .ok_or_else(|| invalid("no colorbar"))?;
    let margin = bar.axis.out_margin;
    let measure = CpuTextMeasure::for_style(&config.draw_style);
    let (Some(title), Some(ticks)) = (
        ColorBarTitleElement.bounds(&config, &measure),
        ColorBarLabelElement.bounds(&config, &measure),
    ) else {
        return Ok(margin);
    };
    let gap = (bar.axis.title_option.text.font_size * 0.25).max(4.0);
    let overlap = match bar.side {
        Side::Right => ticks.x + ticks.width + gap - title.x,
        Side::Left => title.x + title.width + gap - ticks.x,
        Side::Bottom => ticks.y + ticks.height + gap - title.y,
        Side::Top => title.y + title.height + gap - ticks.y,
    };
    // The renderer centers the title halfway through out_margin; doubling
    // the missing separation moves its inner edge past the tick labels.
    Ok(margin + 2.0 * overlap.max(0.0))
}

#[pyfunction]
fn fitted_range_json(config: &str, axis: &str, min: f64, max: f64) -> PyResult<String> {
    if !min.is_finite() || !max.is_finite() || min >= max {
        return Err(invalid("range must be finite and increasing"));
    }
    let config: Config = parse(config)?;
    let fitted = document_fit::set_range(&config, axis, min, max)?;
    validate_config(&fitted)?;
    serde_json::to_string(&fitted).map_err(invalid)
}

#[pyfunction(signature = (energy_theme=None))]
fn default_colorbar_json(energy_theme: Option<&str>) -> PyResult<String> {
    use renderer::theme::{ChartKind, ThemeFamily, ThemeScope};

    let bar = default::default_colorbar_options();
    if let Some(name) = energy_theme {
        let mut config = default::default_config();
        config.colorbar = Some(bar);
        ThemeFamily::parse(name)
            .map_err(invalid)?
            .theme(ChartKind::EnergyLevels)
            .apply_chrome(&mut config, &[], ThemeScope::Base)
            .map_err(invalid)?;
        return serde_json::to_string(&config.colorbar).map_err(runtime);
    }
    serde_json::to_string(&bar).map_err(runtime)
}

#[pyfunction]
fn theme_names() -> Vec<&'static str> {
    renderer::theme::ThemeFamily::NAMES.to_vec()
}

#[pyfunction]
fn color_palettes_json() -> PyResult<String> {
    let palettes: std::collections::BTreeMap<_, _> = model::preset::ColorCycle::ALL
        .iter()
        .map(|palette| (palette.name(), palette.colors()))
        .collect();
    serde_json::to_string(&palettes).map_err(runtime)
}

/// Canonical CPU serialization used by the public-setter export compiler.
/// Apply the same f32/default omission rules as accepted native/browser state;
/// never fit ranges, inspect columns, acquire a Figure lock, or render here.
#[pyfunction]
fn canonical_style_state_json(settings: &str) -> PyResult<String> {
    // Keep the exact typed serializer used by accepted settings_json.
    // to_value(f32) would expose promoted binary approximation digits.
    let state: Settings = parse(settings)?;
    serde_json::to_string(&state).map_err(invalid)
}

#[pyfunction]
#[pyo3(signature = (series, rich, colormap=None))]
fn rebuild_legend_json(series: &str, rich: &str, colormap: Option<&str>) -> PyResult<String> {
    let series: Vec<SeriesConfig> = parse(series)?;
    let mut rich: renderer::text::RichText = parse(rich)?;
    let colormap: Option<renderer::colormap::ColorMap> = colormap.map(parse).transpose()?;
    rich.segments.clear();
    for spec in series {
        if let Some(label) = &spec.label {
            renderer::legend::append_legend_entry_rich(
                &mut rich,
                renderer::legend::series_symbol_segments(&spec, colormap.as_ref()),
                label.segments.clone(),
            );
        }
    }
    serde_json::to_string(&rich).map_err(runtime)
}

#[pyfunction]
fn review_font_data(py: Python<'_>, family: &str) -> PyResult<(Py<PyBytes>, u32)> {
    let (bytes, index) = ui_fonts::resolve(family).map_err(invalid)?;
    Ok((PyBytes::new(py, &bytes).unbind(), index))
}
