//! GPU-free document model for a browser-owned resident renderer.
use super::*;
use pyo3::types::PyDict;

type AxisExtent = renderer::FitExtent;
type ExtentInput = (f64, f64, Option<f64>);

// One metadata record per immutable browser column. All three domains must
// survive transfer release together, including later grid-shading changes.
struct NotebookColumn {
    len: usize,
    raw: AxisExtent,
    edge_samples: AxisExtent,
    center_cells: AxisExtent,
    all_finite: bool,
}

struct PairedExtents {
    points: [AxisExtent; 2],
    segments: [AxisExtent; 2],
}

/// Borrow the transfer snapshots during reduction. Only axis bounds and
/// their scale key survive acknowledgement by the browser.
struct VectorExtents {
    anchors: [AxisExtent; 2],
    tips: Option<(document_fit::VectorFactors, [AxisExtent; 2])>,
}

impl VectorExtents {
    fn current(&self, series: &SeriesConfig) -> Option<[AxisExtent; 2]> {
        let Some(factors) = document_fit::VectorFactors::for_series(series) else {
            return Some(self.anchors);
        };
        self.tips
            .filter(|(key, _)| *key == factors)
            .map(|(_, value)| value)
    }

    fn reduce(series: &SeriesConfig, snapshots: &Bound<'_, PyDict>) -> PyResult<Self> {
        use renderer::data_config::{VectorComponents, VectorSeries};
        let renderer::DataRenderType::Vector(VectorSeries {
            components: VectorComponents::Points { u, v, .. },
            ..
        }) = &series.render_type
        else {
            return Err(invalid("expected a point vector series"));
        };
        let read = |name: &str| -> PyResult<_> {
            let (dtype, values): (String, Bound<'_, PyBytes>) = snapshots
                .get_item(name)?
                .ok_or_else(|| invalid(format!("missing point vector column {name}")))?
                .extract()?;
            let stride = match dtype.as_str() {
                "float32" => 4,
                "float64" => 8,
                _ => return Err(invalid("expected f32/f64 point vectors")),
            };
            Ok((values, stride))
        };
        let columns = [
            read(&series.x_column)?,
            read(&series.y_column)?,
            read(u)?,
            read(v)?,
        ];
        let mut samples = columns
            .each_ref()
            .map(|(values, stride)| values.as_bytes().chunks_exact(*stride).map(read_float));
        let rows = samples[0].len();
        if !samples.iter().all(|it| it.len() == rows) {
            return Err(invalid("point vectors require equal x/y/u/v lengths"));
        }
        let mut anchors = [AxisExtent::EMPTY; 2];
        let factors = document_fit::VectorFactors::for_series(series);
        let mut tips = [AxisExtent::EMPTY; 2];
        for _ in 0..rows {
            let [x, y, u, v] = samples.each_mut().map(|it| it.next().unwrap());
            if !x.is_finite() || !y.is_finite() {
                continue;
            }
            anchors[0].union(&AxisExtent::point(x));
            anchors[1].union(&AxisExtent::point(y));
            // A missing component hides the arrow but leaves its anchor.
            if let Some(factors) = factors
                && u.is_finite()
                && v.is_finite()
            {
                for scale in [Some(factors.0), factors.1].into_iter().flatten() {
                    let (tx, ty) = (x + scale * u, y + scale * v);
                    if tx.is_finite() && ty.is_finite() {
                        tips[0].union(&AxisExtent::point(tx));
                        tips[1].union(&AxisExtent::point(ty));
                    }
                }
            }
        }
        for (axis, point) in tips.iter_mut().zip(anchors) {
            axis.union(&point);
        }
        Ok(Self {
            anchors,
            tips: factors.map(|key| (key, tips)),
        })
    }
}

fn read_float(bytes: &[u8]) -> f64 {
    if bytes.len() == 4 {
        f32::from_le_bytes(bytes.try_into().unwrap()) as f64
    } else {
        f64::from_le_bytes(bytes.try_into().unwrap())
    }
}

#[pyclass(module = "figgyplot._native")]
pub struct NotebookFigure {
    identity: Option<Value>,
    background: Option<Color>,
    document: Option<bounded::DocumentChart>,
    chart: Chart,
    series: Vec<SeriesConfig>,
    columns: HashMap<String, NotebookColumn>,
    range_endpoints: HashMap<String, (bool, Py<PyBytes>)>,
    revision: u64,
    history: edit_history::History,
    fit_extents: HashMap<String, [renderer::FitExtent; 2]>,
    paired_extents: HashMap<String, HashMap<String, PairedExtents>>,
    sources: identity::SeriesSources,
    vector_extents: HashMap<String, VectorExtents>,
    errorbar_extents: HashMap<String, document_fit::XyBounds>,
}
#[pymethods]
impl NotebookFigure {
    #[new]
    #[pyo3(signature=(width=960,height=600,pool_bytes=8388608))]
    fn new(width: u32, height: u32, pool_bytes: u64) -> PyResult<Self> {
        let _ = pool_bytes;
        let mut config = default::default_config();
        config.chart_area = ChartArea(Rect {
            x: 0,
            y: 0,
            width,
            height,
        });
        config.legend.visible = false;
        config.right_y.out_margin = 25.;
        config.top_x.out_margin = 25.;
        validate_config(&config)?;
        Ok(Self {
            identity: None,
            background: None,
            document: None,
            chart: Chart::new(config),
            series: vec![],
            columns: HashMap::new(),
            range_endpoints: HashMap::new(),
            revision: 0,
            history: Default::default(),
            fit_extents: HashMap::new(),
            paired_extents: HashMap::new(),
            sources: Default::default(),
            vector_extents: HashMap::new(),
            errorbar_extents: HashMap::new(),
        })
    }
    fn set_radial(&mut self, json: &str) -> PyResult<()> {
        self.set_document_model(bounded::DocumentChart::Radial(parse(json)?))
    }
    fn set_bounded(&mut self, family: &str, json: &str) -> PyResult<()> {
        self.set_document_model(match family {
            "categorical" => bounded::DocumentChart::Categorical(parse(json)?),
            "boxplot" => bounded::DocumentChart::BoxPlot(parse(json)?),
            "radar" => bounded::DocumentChart::Radar(parse(json)?),
            _ => return Err(invalid("unknown chart family")),
        })
    }
    #[pyo3(signature=(id, array, *, allow_missing=false))]
    fn upload_column(
        &mut self,
        id: &str,
        array: &Bound<'_, PyAny>,
        allow_missing: bool,
    ) -> PyResult<()> {
        if self.columns.contains_key(id) {
            return Err(invalid("column ID already exists"));
        }
        let column = if let Ok(a) = array.extract::<PyReadonlyArray1<'_, f64>>() {
            column_extents(a.as_slice().map_err(invalid)?, allow_missing)?
        } else if let Ok(a) = array.extract::<PyReadonlyArray1<'_, f32>>() {
            column_extents(a.as_slice().map_err(invalid)?, allow_missing)?
        } else {
            return Err(invalid("expected contiguous f32/f64"));
        };
        self.columns.insert(id.into(), column);
        Ok(())
    }
    fn register_composite_metadata(
        &mut self,
        id: &str,
        count: usize,
        min: f64,
        max: f64,
    ) -> PyResult<()> {
        if self.columns.contains_key(id) {
            return Err(invalid("resource ID already exists"));
        }
        let extent = renderer::FitExtent {
            min,
            max,
            min_positive: (min > 0.).then_some(min),
        };
        self.columns.insert(
            id.into(),
            NotebookColumn {
                len: count,
                raw: extent,
                edge_samples: extent,
                center_cells: extent,
                all_finite: false,
            },
        );
        Ok(())
    }
    fn cache_range_endpoint(&mut self, id: String, f32: bool, values: Py<PyBytes>) {
        self.range_endpoints.insert(id, (f32, values));
    }
    fn range_endpoint_bytes(&self, py: Python<'_>) -> usize {
        self.range_endpoints
            .values()
            .map(|(_, values)| values.bind(py).as_bytes().len())
            .sum()
    }
    fn migrate_range_links_json(&self, py: Python<'_>, document: &str) -> PyResult<String> {
        range_links::migrate(parse(document)?, |samples| {
            self.read_range_endpoints(py, samples)
        })
        .map(|value| value.to_string())
    }
    fn finish_layout_json(&self, py: Python<'_>, document: &str) -> PyResult<String> {
        let mut state: Settings = parse(document)?;
        range_links::update(&state.config, &mut state.series, None, false, |samples| {
            self.read_range_endpoints(py, samples)
        })?;
        serde_json::to_string(&state).map_err(runtime)
    }
    fn remove_column(&mut self, id: &str) {
        self.columns.remove(id);
        self.range_endpoints.remove(id);
        self.paired_extents.remove(id);
        self.paired_extents.retain(|_, pairs| {
            pairs.remove(id);
            !pairs.is_empty()
        });
        // A failed batch can leave precomputed bounds even if formatting
        // failed before add_series_batch. The caller rolls back its columns.
        // Only accepted series can still own a bound after that rollback.
        if !self.fit_extents.is_empty()
            || !self.errorbar_extents.is_empty()
            || !self.vector_extents.is_empty()
        {
            let live: std::collections::HashSet<_> =
                self.series.iter().map(|spec| &spec.series_id).collect();
            self.fit_extents.retain(|id, _| live.contains(id));
            self.vector_extents.retain(|id, _| live.contains(id));
            self.errorbar_extents.retain(|id, _| live.contains(id));
        }
    }
    fn add_series(&mut self, json: &str) -> PyResult<()> {
        let s: SeriesConfig = parse(json)?;
        validate_columns(
            std::slice::from_ref(&s),
            &self.columns.keys().cloned().collect(),
        )?;
        validate_model_numbers(&s, "series")?;
        if self.series.iter().any(|a| a.series_id == s.series_id) {
            return Err(invalid("series IDs must be unique"));
        }
        if !s.is_dataless()
            && s.render_type.range_links().is_none()
            && (!self.columns.contains_key(&s.x_column) || !self.columns.contains_key(&s.y_column))
        {
            return Err(invalid("unregistered source columns"));
        }
        self.series.push(s);
        if let Err(error) = validate_draw_style(self.chart.config(), &self.series).and_then(|()| {
            identity::validate_range_rows(&self.series, |id| self.column_row_count(id))
        }) {
            self.series.pop();
            return Err(error);
        }
        self.revision += 1;
        self.history = Default::default();
        Ok(())
    }
    fn settings_json(&self) -> PyResult<String> {
        serde_json::to_string(&Settings {
            schema_version: if self.identity.is_some() { 2 } else { 1 },
            identity: self.identity.clone(),
            radar: self.document.as_ref().and_then(|r| {
                if let bounded::DocumentChart::Radar(c) = r {
                    Some(c.clone())
                } else {
                    None
                }
            }),
            renderer_version: RENDERER_VERSION.into(),
            config: self.chart.config().clone(),
            series: self.series.clone(),
            radial: self.document.as_ref().and_then(|c| c.radial().cloned()),
            categorical: self.document.as_ref().and_then(|c| {
                if let bounded::DocumentChart::Categorical(c) = c {
                    Some(c.clone())
                } else {
                    None
                }
            }),
            boxplot: self.document.as_ref().and_then(|c| {
                if let bounded::DocumentChart::BoxPlot(c) = c {
                    Some(c.clone())
                } else {
                    None
                }
            }),
            background: self.background,
        })
        .map_err(runtime)
    }
    fn add_series_fitted(
        &mut self,
        json: &str,
        config: Option<&str>,
        bounds: Option<[f64; 4]>,
    ) -> PyResult<()> {
        let old_config = self.chart.config().clone();
        let old_series = self.series.clone();
        let revision = self.revision;
        let history = self.history.clone();
        let result = (|| {
            if let Some(config) = config {
                let config = document_fit::addition_config(config, &old_config)?;
                self.chart = Chart::new(config);
            }
            self.add_series(json)?;
            if let Some([xmin, xmax, ymin, ymax]) = bounds {
                self.set_range("x", xmin, xmax)?;
                self.set_range("y", ymin, ymax)?;
            } else {
                let active_only = document_fit::fit_added_panel(
                    self.chart.config(),
                    &self.series[old_series.len()..],
                );
                self.fit_domain(0.05, active_only, false)?;
            }
            validate_config(self.chart.config())?;
            Ok(())
        })();
        if let Err(error) = result {
            if let Ok(spec) = serde_json::from_str::<SeriesConfig>(json)
                && !old_series.iter().any(|s| s.series_id == spec.series_id)
            {
                self.fit_extents.remove(&spec.series_id);
                self.vector_extents.remove(&spec.series_id);
                self.errorbar_extents.remove(&spec.series_id);
            }
            self.chart = Chart::new(old_config);
            self.series = old_series;
            self.revision = revision;
            self.history = history;
            return Err(error);
        }
        self.revision = revision + 1;
        self.history = Default::default();
        Ok(())
    }
    #[pyo3(signature=(json, config, formatted=None, identity=None, category_columns=None))]
    fn add_series_batch(
        &mut self,
        json: &str,
        config: &str,
        formatted: Option<&str>,
        identity: Option<&str>,
        category_columns: Option<&str>,
    ) -> PyResult<()> {
        let previous_config = self.chart.config().clone();
        let previous_series = self.series.clone();
        let previous_identity = self.identity.clone();
        let revision = self.revision;
        let history = self.history.clone();
        let result = (|| {
            let config = document_fit::addition_config(config, &previous_config)?;
            if let Some(identity) = identity {
                let metadata = parse(identity)?;
                identity::validate_identity(Some(&metadata), &config, 2)?;
                self.identity = Some(metadata);
            }
            self.chart = Chart::new(config);
            if let Some(bindings) = category_columns {
                identity::rebind_category_columns(&mut self.series, bindings, |id| {
                    self.columns.get(id).map(|col| col.len)
                })?;
            }
            for spec in parse::<Vec<SeriesConfig>>(json)? {
                self.add_series(&serde_json::to_string(&spec).map_err(invalid)?)?;
            }
            if let Some(formatted) = formatted {
                let all: Vec<SeriesConfig> = parse(formatted)?;
                self.sources.validate(
                    &all,
                    &self.series,
                    self.chart.config(),
                    self.chart.config(),
                )?;
                validate_draw_style(self.chart.config(), &all)?;
                self.series = all;
            }
            identity::validate_percent_stacks(self.chart.config(), &self.series, |id| {
                self.column_extent(id).map(|v| v.min)
            })?;
            let active_only = document_fit::fit_added_panel(
                self.chart.config(),
                &self.series[previous_series.len()..],
            );
            self.fit_domain(0.05, active_only, false)
        })();
        if let Err(error) = result {
            self.chart = Chart::new(previous_config);
            self.series = previous_series;
            self.identity = previous_identity;
            self.revision = revision;
            self.history = history;
            return Err(error);
        }
        self.revision = revision + 1;
        self.history = Default::default();
        Ok(())
    }
    fn apply_settings(&mut self, json: &str) -> PyResult<()> {
        let before: Value = serde_json::from_str(&self.settings_json()?).map_err(runtime)?;
        let base_revision = self.revision;
        let mut s: Settings = parse(json)?;
        if let Some(c) = s.radial.as_mut() {
            c.normalize_labels();
        }
        if !self.history.restoring_identities() {
            identity::track_identities(&before, &mut s)?;
        }
        s.config.sync_subplot_links(Some(self.chart.config()));
        if !supported_settings_version(s.schema_version, &s.renderer_version) {
            return Err(invalid("unsupported settings/renderer version"));
        }
        validate_config(&s.config)?;
        validate_background(s.background)?;
        let document = s.document()?;
        if document.as_ref().map(|c| c.family()) != self.document.as_ref().map(|c| c.family()) {
            return Err(invalid("settings cannot change the Figure's chart family"));
        }
        if let Some(d) = &document {
            d.validate(s.config.chart_area.0)?;
            if !matches!(s.config.draw_style, renderer::config::DrawStyle::Precise) {
                return Err(invalid(
                    "bounded charts use materials, not Cartesian draw styles",
                ));
            }
        }
        validate_draw_style(&s.config, &s.series)?;
        validate_columns(&s.series, &self.columns.keys().cloned().collect())?;
        identity::validate_range_rows(&s.series, |id| self.column_row_count(id))?;
        identity::validate_percent_stacks(&s.config, &s.series, |id| {
            self.column_extent(id).map(|v| v.min)
        })?;
        for series in &s.series {
            validate_model_numbers(series, "series")?;
        }
        chart_api::hide_fill_boundaries(&mut s.series);
        self.sources
            .validate(&s.series, &self.series, &s.config, self.chart.config())?;
        if s.series != self.series
            || s.config != *self.chart.config()
            || s.config.colorbar.as_ref().map(|bar| &bar.colormap)
                != self
                    .chart
                    .config()
                    .colorbar
                    .as_ref()
                    .map(|bar| &bar.colormap)
        {
            identity::refresh_legends(&mut s.config, &s.series);
        }
        if s.series != self.series
            || s.config != *self.chart.config()
            || document != self.document
            || s.background != self.background
            || s.identity != self.identity
        {
            self.document = document;
            self.chart = Chart::new(s.config);
            self.series = s.series;
            self.background = s.background;
            self.identity = s.identity;
            self.revision += 1;
            let after: Value = serde_json::from_str(&self.settings_json()?).map_err(runtime)?;
            self.history
                .record(before, after, base_revision, self.revision, "Edit chart");
        }
        Ok(())
    }
    fn edit_history_json(&self) -> String {
        self.history.status().to_string()
    }
    fn column_extents_json(&self) -> String {
        json!(
            self.columns
                .iter()
                .map(|(name, col)| (name.clone(), json!([col.raw.min, col.raw.max])))
                .collect::<serde_json::Map<_, _>>()
        )
        .to_string()
    }
    fn column_row_count(&self, id: &str) -> Option<usize> {
        self.columns.get(id).map(|col| col.len)
    }
    fn _complete_pair_bounds(&self, x: &str, y: &str) -> Option<[ExtentInput; 2]> {
        let x = self.columns.get(x)?;
        let y = self.columns.get(y)?;
        // A single point has no line segment. Keep the distinct point and
        // segment extents for that case, unequal lengths and missing rows.
        (x.all_finite && y.all_finite && x.len == y.len && x.len >= 2)
            .then(|| [x.raw, y.raw].map(|e| (e.min, e.max, e.min_positive)))
    }
    fn edit_operations_json(&self) -> String {
        self.history.operations().to_string()
    }
    fn begin_edit(&mut self, label: &str) -> PyResult<()> {
        let state = serde_json::from_str(&self.settings_json()?).map_err(runtime)?;
        self.history.begin(state, self.revision, label);
        Ok(())
    }
    fn end_edit(&mut self) -> PyResult<()> {
        let state = serde_json::from_str(&self.settings_json()?).map_err(runtime)?;
        self.history.finish(state, self.revision);
        Ok(())
    }
    fn join_renderer_fit_edit(&mut self, base: u64, middle: u64) {
        self.history.join_adjacent(base, middle, self.revision);
    }
    fn undo(&mut self) -> PyResult<()> {
        self.replay_edit(false)
    }
    fn redo(&mut self) -> PyResult<()> {
        self.replay_edit(true)
    }
    fn reset_edits(&mut self) -> PyResult<()> {
        let current = serde_json::from_str(&self.settings_json()?).map_err(runtime)?;
        let target = self.history.reset_target(&current)?;
        self.begin_edit("Reset edits")?;
        self.history.set_restoring(true);
        let result = self.apply_settings(&target.to_string());
        self.history.set_restoring(false);
        self.end_edit()?;
        result
    }
    fn mark_edit_baseline(&mut self) -> PyResult<()> {
        let state = serde_json::from_str(&self.settings_json()?).map_err(runtime)?;
        self.history.mark_baseline(state)
    }
    #[pyo3(signature=(snapshots, spec=None))]
    fn _cache_vectors(
        &mut self,
        snapshots: &Bound<'_, PyDict>,
        spec: Option<&str>,
    ) -> PyResult<()> {
        if let Some(json) = spec {
            let series: SeriesConfig = parse(json)?;
            if self.series.iter().any(|s| s.series_id == series.series_id) {
                return Err(invalid("series IDs must be unique"));
            }
            let extents = VectorExtents::reduce(&series, snapshots)?;
            self.vector_extents.insert(series.series_id, extents);
        } else if !self.vector_extents.is_empty() {
            for series in &self.series {
                if let Some(bounds) = self.vector_extents.get_mut(&series.series_id)
                    && bounds.current(series).is_none()
                {
                    *bounds = VectorExtents::reduce(series, snapshots)?;
                }
            }
        }
        Ok(())
    }
    fn _vector_fit_request(&self, active_only: bool) -> PyResult<Option<String>> {
        // A factor changed after the last transfer. Only the browser owns
        // the data now. Query each affected owner, including linked axes.
        if self.vector_extents.is_empty() {
            return Ok(None);
        }
        let pending: Vec<_> = self
            .series
            .iter()
            .filter(|s| {
                self.vector_extents
                    .get(&s.series_id)
                    .is_some_and(|v| v.current(s).is_none())
            })
            .collect();
        if pending.is_empty() {
            return Ok(None);
        }
        let config = self.chart.config();
        let layers: Vec<_> = document_fit::layers(config, active_only)
            .into_iter()
            .filter(|layer| {
                pending
                    .iter()
                    .any(|s| config.series_fit_roles(*layer, &s.series_id) != (false, false))
            })
            .collect();
        if layers.is_empty() {
            return Ok(None);
        }
        let mut overrides = Vec::new();
        for s in &self.series {
            if let Some(key) = document_fit::VectorFactors::for_series(s)
                && let renderer::DataRenderType::Vector(v) = &s.render_type
                && v.style.pivot != renderer::data_config::VectorPivot::Tail
                && layers
                    .iter()
                    .any(|layer| config.series_fit_roles(*layer, &s.series_id) != (false, false))
            {
                overrides.push((&s.series_id, key.0, key.1));
            }
        }
        serde_json::to_string(&json!({"layers":layers, "factors":overrides}))
            .map(Some)
            .map_err(runtime)
    }
    #[pyo3(signature=(id, x, y))]
    fn cache_fit_extent(
        &mut self,
        id: String,
        x: Option<ExtentInput>,
        y: Option<ExtentInput>,
    ) -> PyResult<()> {
        self.fit_extents
            .insert(id, [fit_extent(x)?, fit_extent(y)?]);
        Ok(())
    }
    fn cache_paired_extents(
        &mut self,
        x: String,
        y: String,
        points: [Option<ExtentInput>; 2],
        segments: [Option<ExtentInput>; 2],
    ) -> PyResult<()> {
        let points = [fit_extent(points[0])?, fit_extent(points[1])?];
        let segments = [fit_extent(segments[0])?, fit_extent(segments[1])?];
        self.paired_extents
            .entry(x)
            .or_default()
            .insert(y, PairedExtents { points, segments });
        Ok(())
    }
    #[pyo3(signature=(spec, x, y))]
    fn cache_errorbar_extents(
        &mut self,
        spec: &str,
        x: Option<ExtentInput>,
        y: Option<ExtentInput>,
    ) -> PyResult<()> {
        let series: SeriesConfig = parse(spec)?;
        let bounds = document_fit::XyBounds::new(&series, [fit_extent(x)?, fit_extent(y)?])
            .filter(|entry| entry.errors != [None, None])
            .ok_or_else(|| invalid("expected a series with error bars"))?;
        self.errorbar_extents.insert(series.series_id, bounds);
        Ok(())
    }
    fn log_bounds(&self, axis: &str) -> PyResult<(f64, f64)> {
        self.log_bounds_at(
            axis,
            &serde_json::to_string(&self.chart.config().active_layer()).map_err(invalid)?,
        )
    }
    fn log_bounds_at(&self, axis: &str, layer: &str) -> PyResult<(f64, f64)> {
        let layer = parse(layer)?;
        let selected: Vec<_> = self
            .series
            .iter()
            .filter(|s| identity::fit_member(self.chart.config(), &s.series_id, axis, layer))
            .cloned()
            .collect();
        positive_data_bounds(
            axis,
            &selected,
            |spec| {
                if !matches!(axis, "x" | "y")
                    || !matches!(spec.render_type, renderer::DataRenderType::Xy(_))
                {
                    return None;
                }
                self.geometry_extent(spec)
                    .map(|range| range[usize::from(axis == "y")])
            },
            |id| {
                self.column_extent(id)
                    .copied()
                    .ok_or_else(|| invalid("unknown column"))
            },
        )
    }
    fn fit(&mut self, padding: f64) -> PyResult<()> {
        self.fit_domain(padding, false, true)
    }
    fn fit_active(&mut self, padding: f64) -> PyResult<()> {
        self.fit_domain(padding, true, true)
    }
    fn fit_domain(&mut self, padding: f64, active_only: bool, fit_exits: bool) -> PyResult<()> {
        if !padding.is_finite() || padding < 0. {
            return Err(invalid("padding must be finite and non-negative"));
        }
        let mut extents = Vec::new();
        for s in &self.series {
            let [mut a, mut b] = self.geometry_extent(s).unwrap_or_else(|| {
                [
                    self.column_extent(&s.x_column)
                        .copied()
                        .unwrap_or(renderer::FitExtent::EMPTY),
                    self.column_extent(&s.y_column)
                        .copied()
                        .unwrap_or(renderer::FitExtent::EMPTY),
                ]
            });
            // Category/box fits follow the public chart.rs statistics policy.
            // Source columns are immutable; retain only their scalar extents.
            if s.render_type.category_bars().is_some() {
                use renderer::{CategoryBarDirection, CategoryBarMode};
                let cfg = self.chart.config();
                let layer = cfg.layer_of_series(&s.series_id);
                let groups = cfg.bar_groups_of(layer);
                let horizontal = groups.direction == CategoryBarDirection::Horizontal;
                let zero = renderer::FitExtent::point(0.);
                let mut value = zero;
                match groups.mode {
                    CategoryBarMode::PercentStacked => {
                        value.union(&renderer::FitExtent::point(100.));
                    }
                    CategoryBarMode::Grouped => {
                        let id = if horizontal { &s.x_column } else { &s.y_column };
                        value.union(
                            self.column_extent(id)
                                .unwrap_or(&renderer::FitExtent::EMPTY),
                        );
                    }
                    CategoryBarMode::Stacked => {
                        for member in self.series.iter().filter(|v| {
                            v.render_type.category_bars().is_some()
                                && cfg.layer_of_series(&v.series_id) == layer
                        }) {
                            let id = if horizontal {
                                &member.x_column
                            } else {
                                &member.y_column
                            };
                            if let Some(e) = self.column_extent(id) {
                                if e.min.is_finite() {
                                    value.min += e.min.min(0.);
                                }
                                if e.max.is_finite() {
                                    value.max += e.max.max(0.);
                                }
                                value.min_positive = match (value.min_positive, e.min_positive) {
                                    (Some(a), Some(b)) => Some(a.min(b)),
                                    (a, b) => a.or(b),
                                };
                            }
                        }
                    }
                    _ => return Err(invalid("unsupported category bar mode for domain fitting")),
                }
                [a, b] = if horizontal {
                    [value, renderer::FitExtent::EMPTY]
                } else {
                    [renderer::FitExtent::EMPTY, value]
                };
            } else if s.render_type.box_plot().is_some() {
                let value = if a.min != 0. || a.max != 0. { a } else { b };
                let cfg = self.chart.config();
                let horizontal = cfg
                    .bar_groups_of(cfg.layer_of_series(&s.series_id))
                    .direction
                    == renderer::CategoryBarDirection::Horizontal;
                [a, b] = if horizontal {
                    [value, renderer::FitExtent::EMPTY]
                } else {
                    [renderer::FitExtent::EMPTY, value]
                };
            }
            // Use the renderer's fit-domain classification for every matrix
            // family, including SSOT shading changes after transfer release.
            use renderer::{GpuFieldExtentMode, GpuSeriesFitMode};
            if let Some(GpuSeriesFitMode::Field(mode)) =
                GpuSeriesFitMode::from_render_type(&s.render_type)
            {
                let field_extent = |id: &str| -> PyResult<AxisExtent> {
                    let col = self
                        .columns
                        .get(id)
                        .ok_or_else(|| invalid("unregistered grid coordinates"))?;
                    Ok(match mode {
                        GpuFieldExtentMode::EdgesSamples => col.edge_samples,
                        GpuFieldExtentMode::CentersCells => col.center_cells,
                        GpuFieldExtentMode::EdgesCells | GpuFieldExtentMode::CentersSamples => {
                            col.raw
                        }
                    })
                };
                let cached_hex = matches!(&s.render_type,renderer::DataRenderType::Field(field) if field.matrix.grid_layout == renderer::data_config::GridLayout::Hexagonal)
                    && self.fit_extents.contains_key(&s.series_id);
                if !cached_hex {
                    a = field_extent(&s.x_column)?;
                    b = field_extent(&s.y_column)?;
                }
            }
            if let renderer::DataRenderType::Histogram(renderer::data_config::HistogramSeries {
                bar,
                ..
            }) = &s.render_type
            {
                let base = renderer::FitExtent {
                    min: bar.baseline,
                    max: bar.baseline,
                    min_positive: (bar.baseline > 0.).then_some(bar.baseline),
                };
                if matches!(
                    bar.orientation,
                    renderer::data_config::BarOrientation::Vertical
                ) {
                    b.union(&base);
                } else {
                    a.union(&base);
                }
            }
            if let renderer::DataRenderType::Feynman(diagram) = &s.render_type {
                for [x, y] in diagram.positions().map_err(invalid)? {
                    a.union(&renderer::FitExtent::point(x));
                    b.union(&renderer::FitExtent::point(y));
                }
            }
            b.union(&document_fit::energy_extent(s, &self.series));
            extents.push([a, b]);
        }
        let mut fitted = document_fit::fit(
            self.chart.config(),
            &self.series,
            &extents,
            padding,
            active_only,
        );
        self.fit_extra_axes(&mut fitted, padding, active_only);
        validate_config(&fitted)?;
        let mut state: Value = serde_json::from_str(&self.settings_json()?).map_err(runtime)?;
        if fit_exits {
            let mut series = self.series.clone();
            Python::attach(|py| {
                range_links::update(&fitted, &mut series, None, active_only, |samples| {
                    self.read_range_endpoints(py, samples)
                })
            })?;
            state["series"] = serde_json::to_value(series).map_err(runtime)?;
        }
        state["config"] = serde_json::to_value(fitted).map_err(runtime)?;
        self.apply_settings(&state.to_string())
    }
    fn set_range(&mut self, axis: &str, min: f64, max: f64) -> PyResult<()> {
        if !min.is_finite() || !max.is_finite() || min >= max {
            return Err(invalid("range must be finite and increasing"));
        }
        let next = document_fit::set_range(self.chart.config(), axis, min, max)?;
        validate_config(&next)?;
        let mut state: Value = serde_json::from_str(&self.settings_json()?).map_err(runtime)?;
        state["config"] = serde_json::to_value(next).map_err(runtime)?;
        self.apply_settings(&state.to_string())
    }

    #[getter]
    fn revision(&self) -> u64 {
        self.revision
    }
    fn info_json(&self) -> String {
        json!({"backend":"webgpu","kernel_gpu":false,"columns":self.columns.len(),"allocation_mode":"resident","revision":self.revision,"rgba_readbacks":0,"png_encodes":0}).to_string()
    }
}
fn fit_extent(input: Option<ExtentInput>) -> PyResult<AxisExtent> {
    let Some((min, max, min_positive)) = input else {
        return Ok(AxisExtent::EMPTY);
    };
    if !min.is_finite()
        || !max.is_finite()
        || min > max
        || min_positive.is_some_and(|v| !v.is_finite() || v <= 0.)
    {
        return Err(invalid("invalid fit extent"));
    }
    Ok(AxisExtent {
        min,
        max,
        min_positive,
    })
}

// After the browser acknowledges an upload only the extents survive. Compute
// the raw range and both possible matrix grids in one pass. Adjacent midpoints
// are shared by edge samples and the inner boundaries of center cells.
fn column_extents<T: Number>(a: &[T], allow_missing: bool) -> PyResult<NotebookColumn> {
    let mut raw = AxisExtent::EMPTY;
    let mut samples = AxisExtent::EMPTY;
    let mut previous = f64::NAN;
    let mut all_finite = true;
    let mut has_infinity = false;
    for (index, n) in a.iter().enumerate() {
        let v = n.f64();
        if v.is_finite() {
            if !(v as f32).is_finite() {
                return Err(invalid(format!(
                    "data value at index {index} exceeds the f32 hi/lo representation range"
                )));
            }
            raw.union(&AxisExtent::point(v));
            if previous.is_finite() {
                samples.union(&AxisExtent::point((previous + v) * 0.5));
            }
        } else {
            all_finite = false;
            has_infinity |= v.is_infinite();
        }
        previous = v;
    }
    if !(raw.min.is_finite() || allow_missing && !a.is_empty() && !has_infinity) {
        return Err(invalid("data has no finite values"));
    }
    let mut cells = samples;
    if a.len() >= 2 {
        let last = a.len() - 1;
        for value in [
            a[0].f64() + (a[0].f64() - a[1].f64()) * 0.5,
            a[last].f64() + (a[last].f64() - a[last - 1].f64()) * 0.5,
        ] {
            if value.is_finite() {
                cells.union(&AxisExtent::point(value));
            }
        }
    }
    Ok(NotebookColumn {
        len: a.len(),
        raw,
        edge_samples: samples,
        center_cells: cells,
        all_finite,
    })
}

impl NotebookFigure {
    fn column_extent(&self, id: &str) -> Option<&AxisExtent> {
        self.columns.get(id).map(|column| &column.raw)
    }

    fn geometry_extent(&self, spec: &SeriesConfig) -> Option<[AxisExtent; 2]> {
        if let Some(vector) = self.vector_extents.get(&spec.series_id) {
            return Some(vector.current(spec).unwrap_or(vector.anchors));
        }
        let renderer::DataRenderType::Xy(style) = &spec.render_type else {
            return self.fit_extents.get(&spec.series_id).copied();
        };
        let points = self.paired_extent(spec).copied();
        let Some(errors) = &style.errors else {
            return points;
        };
        let Some(cached) = self
            .errorbar_extents
            .get(&spec.series_id)
            .filter(|cached| cached.same_pair(spec))
        else {
            return points;
        };
        let actual = [&errors.x, &errors.y];
        let base = points.unwrap_or_else(|| {
            [&spec.x_column, &spec.y_column].map(|name| {
                self.column_extent(name)
                    .copied()
                    .unwrap_or(AxisExtent::EMPTY)
            })
        });
        Some(std::array::from_fn(|i| {
            if actual[i] == &cached.errors[i] {
                cached.bounds[i]
            } else {
                base[i]
            }
        }))
    }

    fn paired_extent(&self, spec: &SeriesConfig) -> Option<&[AxisExtent; 2]> {
        let renderer::DataRenderType::Xy(style) = &spec.render_type else {
            return None;
        };
        let extents = self
            .paired_extents
            .get(&spec.x_column)?
            .get(&spec.y_column)?;
        if style.scatter.is_some() {
            Some(&extents.points)
        } else if style.line.is_some() {
            Some(&extents.segments)
        } else {
            None
        }
    }

    fn fit_extra_axes(&self, config: &mut Config, padding: f64, active_only: bool) {
        use renderer::FitExtent;
        use renderer::data_config::{VectorComponents, VectorScale};
        let original = config.clone();
        let axis_fit = |axis: &renderer::config::AxisOptions, extent: &FitExtent| {
            let mut cfg = default::default_config();
            cfg.left_y = axis.clone();
            cfg.right_y = axis.clone();
            let mut chart = Chart::new(cfg);
            chart.auto_fit_y_extent(extent, padding);
            chart.config().left_y.clone()
        };
        let active_panel = match original.active_layer() {
            renderer::LayerRef::Subplot(i) | renderer::LayerRef::SubplotOverlay(i, _) => i + 1,
            _ => 0,
        };
        for panel in 0..=original.subplots.len() {
            if active_only && panel != active_panel {
                continue;
            }
            let cfg = if panel == 0 {
                &mut *config
            } else {
                &mut config.subplots[panel - 1].config
            };
            let owned = self
                .series
                .iter()
                .filter(|s| {
                    original
                        .subplots
                        .iter()
                        .position(|p| p.owns_series(&s.series_id))
                        .map_or(0, |i| i + 1)
                        == panel
                })
                .collect::<Vec<_>>();
            if cfg.view_3d().is_some() {
                let mut z = FitExtent::EMPTY;
                for series in &owned {
                    if let renderer::DataRenderType::Field(field) = &series.render_type {
                        for name in &field.matrix.columns {
                            if let Some(e) = self.column_extent(name) {
                                z.union(e);
                            }
                        }
                    } else if let Some(name) = &series.z_column
                        && let Some(anchors) = self.column_extent(name)
                    {
                        z.union(anchors);
                        if let renderer::DataRenderType::Vector(
                            renderer::data_config::VectorSeries {
                                components: VectorComponents::Points { w: Some(w), .. },
                                style,
                                ..
                            },
                        ) = &series.render_type
                            && let (VectorScale::Data { factor }, Some(w)) =
                                (&style.scale, self.column_extent(w))
                        {
                            let (low, high) = if *factor >= 0. {
                                (w.min, w.max)
                            } else {
                                (w.max, w.min)
                            };
                            for value in [anchors.min + factor * low, anchors.max + factor * high] {
                                if value.is_finite() {
                                    z.union(&FitExtent::point(value));
                                }
                            }
                        }
                    }
                }
                cfg.right_y = axis_fit(&cfg.right_y, &z);
            }
            if let Some(parallel) = cfg.parallel().cloned() {
                for (index, axis) in parallel.axes.iter().enumerate() {
                    let mut extent = FitExtent::EMPTY;
                    for s in &owned {
                        if let Some(name) =
                            s.render_type.parallel().and_then(|p| p.columns.get(index))
                            && let Some(e) = self.column_extent(name)
                        {
                            extent.union(e);
                        }
                    }
                    let fitted = axis_fit(&axis.axis_options(&cfg.left_y), &extent);
                    if let Some(parallel) = cfg.parallel_mut() {
                        parallel.axes[index].min = fitted.min;
                        parallel.axes[index].max = fitted.max;
                    }
                }
            }
        }
    }
    fn replay_edit(&mut self, redo: bool) -> PyResult<()> {
        let current = serde_json::from_str(&self.settings_json()?).map_err(runtime)?;
        let target = self.history.target(redo, &current)?;
        let result = self.apply_settings(&target.to_string());
        self.history.complete(redo, result.is_ok());
        result
    }
    fn set_document_model(&mut self, mut document: bounded::DocumentChart) -> PyResult<()> {
        if let bounded::DocumentChart::Radial(c) = &mut document {
            c.normalize_labels();
        }
        if self
            .document
            .as_ref()
            .is_some_and(|d| d.family() == document.family())
        {
            let mut state: Value = serde_json::from_str(&self.settings_json()?).map_err(runtime)?;
            state[document.family()] = document.value();
            return self.apply_settings(&state.to_string());
        }
        if !self.series.is_empty()
            || !self.columns.is_empty()
            || !self.chart.config().subplots.is_empty()
            || !self.chart.config().overlays.is_empty()
            || self.chart.config().polar().is_some()
        {
            return Err(invalid("create a separate Figure for bounded charts"));
        }
        if !matches!(
            self.chart.config().draw_style,
            renderer::config::DrawStyle::Precise
        ) {
            return Err(invalid(
                "bounded charts use materials, not Cartesian draw styles",
            ));
        }
        if self
            .document
            .as_ref()
            .is_some_and(|d| d.family() != document.family())
        {
            return Err(invalid("cannot change chart family"));
        }
        document.validate(self.chart.config().chart_area.0)?;
        self.document = Some(document);
        self.revision += 1;
        self.history = Default::default();
        Ok(())
    }
}

impl NotebookFigure {
    fn read_range_endpoints(
        &self,
        py: Python<'_>,
        samples: &[(String, usize)],
    ) -> PyResult<Vec<f64>> {
        samples
            .iter()
            .map(|(id, index)| {
                let (f32, data) = self.range_endpoints.get(id).ok_or_else(|| {
                    invalid(format!("range-bar endpoint column {id} is unavailable"))
                })?;
                let stride = if *f32 { 4 } else { 8 };
                let bytes = data
                    .bind(py)
                    .as_bytes()
                    .chunks_exact(stride)
                    .nth(*index)
                    .ok_or_else(|| invalid("range link row is outside its bars"))?;
                Ok(read_float(bytes))
            })
            .collect()
    }
}
