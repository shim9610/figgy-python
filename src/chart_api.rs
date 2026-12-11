#![allow(deprecated)]
//! Public model helpers shared by Python, native editing and notebook editing.
use super::*;
use renderer::data_config::MatrixRef;
use renderer::theme::{ChartKind, Theme, ThemeFamily, ThemeScope};
use renderer::{DataRenderType, LayerRef};

fn fill_boundary_indices(series: &[SeriesConfig]) -> Vec<usize> {
    use renderer::data_config::LineFill;
    let fill_targets: std::collections::HashSet<_> = series
        .iter()
        .filter_map(|spec| {
            let DataRenderType::Xy(xy) = &spec.render_type else {
                return None;
            };
            match xy.line.as_ref()?.fill.as_ref()? {
                LineFill::ToSeries(target) => Some(target.as_str()),
                _ => None,
            }
        })
        .collect();
    series
        .iter()
        .enumerate()
        .filter_map(|(i, spec)| {
            let DataRenderType::Xy(xy) = &spec.render_type else {
                return None;
            };
            let line = xy.line.as_ref()?;
            (line.line_width == 0.
                && (line.fill.is_some() || fill_targets.contains(spec.series_id.as_str())))
            .then_some(i)
        })
        .collect()
}

fn hide_boundaries(series: &mut [SeriesConfig], indices: Vec<usize>) {
    for i in indices {
        if let DataRenderType::Xy(xy) = &mut series[i].render_type
            && let Some(line) = &mut xy.line
        {
            // Zero-width strokes still have antialias coverage. Preserve the
            // fill brush before making the stroke transparent.
            if line.fill.is_some() && line.fill_color.is_none() {
                line.fill_color = Some(line.effective_fill_color());
            }
            line.line_width = 0.;
            line.line_color.a = 0.;
        }
    }
}

pub(super) fn hide_fill_boundaries(series: &mut [SeriesConfig]) {
    let indices = fill_boundary_indices(series);
    hide_boundaries(series, indices);
}

fn theme_chrome(name: &str, config: &mut Config, series: &[SeriesConfig]) -> PyResult<()> {
    for (layer, scope) in std::iter::once((LayerRef::Base, None))
        .chain((0..config.subplots.len()).map(|i| (LayerRef::Subplot(i), Some([i]))))
    {
        let mut theme = Theme::for_chart(name, config, series, layer).map_err(invalid)?;
        let panel = match layer {
            LayerRef::Subplot(i) => &config.subplots[i].config,
            _ => &*config,
        };
        if let Some(bar) = &panel.colorbar {
            theme.series.fields.colormap = bar.colormap.clone();
            theme.series.fields.nan_color = bar.nan_color;
        }
        theme
            .apply_chrome(
                config,
                series,
                scope
                    .as_ref()
                    .map_or(ThemeScope::Base, |indices| ThemeScope::Subplots(indices)),
            )
            .map_err(invalid)?;
    }
    Ok(())
}

#[pyfunction]
pub(crate) fn place_feynman_vertices_json(diagram: &str) -> PyResult<String> {
    let mut diagram: model::feynman::FeynmanSeries = parse(diagram)?;
    diagram
        .place_vertices()
        .map_err(|rule| invalid(format!("{rule:?}")))?;
    serde_json::to_string(&diagram).map_err(runtime)
}

fn retain_category_label_sizes(previous: &Config, themed: &mut Config) -> bool {
    let width = |config: &Config| config.data_area().map_or(0, |area| area.width);
    if width(themed) >= themed.chart_area.width / 2 || width(themed) >= width(previous) {
        return false;
    }
    let height = |config: &Config| {
        let margins = config.margins();
        config.chart_area.height as f32 - margins.top - margins.bottom
    };
    let (old_height, new_height) = (height(previous), height(themed));
    if old_height <= 0. || new_height <= 0. {
        return false;
    }
    // Preserve the previous text-to-row spacing ratio when larger themed
    // titles and ticks also reduce the room available for data rows.
    let row_scale = (new_height / old_height).min(1.);
    let mut changed = false;
    for (old, new) in [
        (&previous.left_y, &mut themed.left_y),
        (&previous.right_y, &mut themed.right_y),
    ] {
        if new.categories.is_some() && new.label_style.font_size > old.label_style.font_size {
            new.label_style.font_size = old.label_style.font_size * row_scale;
            changed = true;
        }
    }
    changed
}

#[pyfunction(signature = (kind, theme=None, wavelength_labels=false))]
pub fn series_template_json(
    kind: &str,
    theme: Option<&str>,
    wavelength_labels: bool,
) -> PyResult<String> {
    if kind == "surface_style" {
        return serde_json::to_string(&model::view3d::SurfaceStyle::default()).map_err(runtime);
    }
    let matrix = || MatrixRef::columns_are_y(["values"]);
    let mut s = match kind {
        "stem" => SeriesConfig::stem("s", "x", "y"),
        "streamlines" => SeriesConfig::streamlines("s", "x", "y"),
        "category_bars" => SeriesConfig::category_bars("s", "x", "y"),
        "box_plot" => SeriesConfig::box_plot("s", "x", "y"),
        "range_bars" => SeriesConfig::range_bars("s", "x", "start", "y"),
        "timeline_bars" => SeriesConfig::timeline_bars("s", "x", "start", "y"),
        "range_links" => SeriesConfig::range_links("s", "bars", []),
        "radar" => SeriesConfig::radar("s", "x", "y"),
        "ternary" => SeriesConfig::ternary("s", "x", "y", "c"),
        "parallel" => SeriesConfig::parallel("s", ["x", "y"]),
        "rgb_image" => SeriesConfig::rgb_image("s", "x", "y", matrix(), matrix(), matrix()),
        "hexbin" => SeriesConfig::hexbin("s", "x", "y", matrix()),
        "tri_mesh" => SeriesConfig::tri_mesh(
            "s",
            "x",
            "y",
            "triangles",
            model::tri_mesh::MeshValues::new(
                "values",
                model::tri_mesh::MeshValueLocation::Vertices,
            ),
        ),
        "energy_levels" => {
            let mut diagram = model::energy_levels::EnergyLevelSeries::default();
            if wavelength_labels {
                diagram.style.wavelength_labels = Some(Default::default());
            }
            SeriesConfig::energy_levels("s", diagram)
        }
        "feynman" => SeriesConfig::feynman("s", Default::default()),
        _ => return Err(invalid("unknown series template")),
    };
    if let Some(name) = theme {
        let kind = match kind {
            "energy_levels" => ChartKind::EnergyLevels,
            "feynman" => ChartKind::Feynman,
            _ => return Err(invalid("this series template does not accept a theme")),
        };
        ThemeFamily::parse(name)
            .map_err(invalid)?
            .theme(kind)
            .style_series(&mut s, 0);
    }
    let mut value = serde_json::to_value(&s).map_err(runtime)?;
    match &s.render_type {
        DataRenderType::EnergyLevels(diagram) => {
            value["render_type"]["EnergyLevels"]["style"] =
                serde_json::to_value(&diagram.style).map_err(runtime)?;
        }
        DataRenderType::Feynman(diagram) => {
            value["render_type"]["Feynman"]["style"] =
                serde_json::to_value(&diagram.style).map_err(runtime)?;
        }
        _ => {}
    }
    serde_json::to_string(&value).map_err(runtime)
}
#[pyfunction]
pub fn coordinate_defaults_json(kind: &str) -> PyResult<String> {
    let mut config = default::default_config();
    match kind {
        "polar" => config.set_polar(Some(Default::default())),
        "ternary" => config.set_ternary(Some(Default::default())),
        "3d" => config.set_view_3d(Some(Default::default())),
        "parallel" => config.set_parallel(Some(Default::default())),
        "cartesian" => {}
        "timeline" => config = default::default_timeline_config(),
        _ => return Err(invalid("unknown projection")),
    };
    serde_json::to_string(&config).map_err(runtime)
}
#[pyfunction]
pub fn transform_settings_json(
    settings: &str,
    operation: &str,
    argument: &str,
) -> PyResult<String> {
    let mut state: Settings = parse(settings)?;
    if operation == "annotation_offset" {
        use renderer::drag::DragConfig;
        use renderer::text::MeasureText;
        let arg: Value = parse(argument)?;
        let panel = arg["panel"]
            .as_u64()
            .ok_or_else(|| invalid("missing panel"))? as usize;
        let index = arg["index"]
            .as_u64()
            .ok_or_else(|| invalid("missing annotation index"))? as usize;
        let cfg = if panel == 0 {
            &mut state.config
        } else {
            &mut state
                .config
                .subplots
                .get_mut(panel - 1)
                .ok_or_else(|| invalid("unknown panel"))?
                .config
        };
        let item = cfg
            .annotations
            .items
            .get(index)
            .ok_or_else(|| invalid("annotation index out of range"))?;
        let measure = CpuTextMeasure::for_style(&cfg.draw_style);
        use model::annotation::{AnnotationElement, AnnotationKind, MeasuredText};
        let (rich, padding) = match &item.kind {
            AnnotationKind::Text {
                text, box_style, ..
            } => (Some(text), box_style.as_ref().map_or(0., |s| s.padding)),
            AnnotationKind::Arrow { text, .. } => (text.as_ref(), 0.),
            AnnotationKind::ReferenceLine { label, .. } => (label.as_ref(), 0.),
            _ => (None, 0.),
        };
        let text = rich.map(|rt| {
            let e = measure.measure_rich(rt);
            MeasuredText::new(
                [e.width + padding * 2., e.ascent + e.descent + padding * 2.],
                e.ascent,
                padding,
                rt.font_size,
            )
        });
        let element =
            AnnotationElement::new(index, renderer::pixel_space_for_config(cfg), text, None);
        let number = |key: &str| {
            arg[key]
                .as_f64()
                .filter(|v| v.is_finite())
                .map(|v| v as f32)
                .ok_or_else(|| invalid("offset must be finite"))
        };
        let result = cfg
            .annotations
            .nudge(element, &measure, number("dx")?, number("dy")?);
        if result != renderer::layout::NudgeResult::Moved {
            return Err(invalid(format!("annotation move rejected: {result:?}")));
        }
        return serde_json::to_string(&state).map_err(runtime);
    }
    if let Some(radial) = state.radial.as_mut() {
        if matches!(operation, "theme" | "theme_chrome") {
            if operation == "theme_chrome" {
                let mut theme = ThemeFamily::parse(argument).map_err(invalid)?.radial();
                theme.palette.clear();
                theme.child_tint = None;
                theme.apply(radial);
            } else {
                radial.apply_theme(argument).map_err(invalid)?;
            }
            state.background = Some(radial.background);
        } else if operation == "layout" {
            radial.decorations.data_area = None;
        } else {
            return Err(invalid("unknown document operation"));
        }
    } else {
        let previous = matches!(operation, "theme" | "theme_chrome").then(|| state.config.clone());
        let mut chart = Chart::new(state.config);
        match operation {
            "theme" | "theme_chrome" => {
                if operation == "theme_chrome" {
                    theme_chrome(argument, chart.config_mut(), &state.series)?;
                } else {
                    let hidden_boundaries = fill_boundary_indices(&state.series);
                    Theme::apply_named(
                        argument,
                        chart.config_mut(),
                        &mut state.series,
                        ThemeScope::All,
                    )
                    .map_err(invalid)?;
                    hide_boundaries(&mut state.series, hidden_boundaries);
                }
                chart.fit_layout();
                let previous = previous.as_ref().unwrap();
                let themed = chart.config_mut();
                let mut changed = retain_category_label_sizes(previous, themed);
                for (old, new) in previous.subplots.iter().zip(&mut themed.subplots) {
                    changed |= retain_category_label_sizes(&old.config, &mut new.config);
                }
                if changed {
                    chart.fit_layout();
                }
                state.background = chart.config().background;
            }
            "layout" => chart.fit_layout(),
            _ => return Err(invalid("unknown document operation")),
        }
        state.config = chart.config().clone();
    }
    if matches!(operation, "theme" | "theme_chrome")
        && let Some(identity) = state.identity.as_mut()
    {
        identity["theme"] = json!(argument);
    }
    serde_json::to_string(&state).map_err(runtime)
}
#[pyfunction]
pub fn convert_legacy_chart_json(kind: &str, input: &str) -> PyResult<String> {
    use renderer::{SeriesUpload, UploadValues};
    fn bundle(
        mut config: Config,
        series: Vec<SeriesConfig>,
        uploads: Vec<SeriesUpload<'_>>,
        background: Color,
    ) -> PyResult<String> {
        let values = |column: &renderer::BoxColumn<'_>| {
            (0..column.len())
                .map(|i| json!(column.value(i)))
                .collect::<Vec<_>>()
        };
        let mut columns = vec![];
        for upload in uploads {
            let id = upload.column;
            match upload.values {
                UploadValues::BoxRecord(_)=>{
                    let fields=upload.values.box_fields().unwrap();
                    let data=renderer::BOX_PLOT_RECORD.iter().zip(fields).map(|((name,_),column)|(name.to_string(),json!(values(&column)))).collect::<serde_json::Map<_,_>>();
                    columns.push(json!({"kind":"record","id":id,"data":data}));
                },
                UploadValues::BoxOutliers(_)=>{
                    let (v,o)=upload.values.box_outliers().unwrap();
                    columns.push(json!({"kind":"ragged","id":id,"data":{"values":values(&v),"offsets":values(&o)}}));
                },
                _=>columns.push(json!({"kind":"column","id":id,"data":(0..upload.values.len()).map(|i|json!(upload.values.value(i))).collect::<Vec<_>>()})),
            }
        }
        config.background = Some(background);
        serde_json::to_string(&json!({"config":config,"series":series,"uploads":columns}))
            .map_err(runtime)
    }
    match kind {
        "categorical" => {
            let c: renderer::CategoricalChart = parse(input)?;
            c.validate().map_err(invalid)?;
            let (cfg, s, u) = Config::from_categorical(&c);
            bundle(cfg, s, u, c.background)
        }
        "boxplot" => {
            let c: renderer::BoxPlotChart = parse(input)?;
            c.validate().map_err(invalid)?;
            let (cfg, s, u) = Config::from_boxplot(&c);
            bundle(cfg, s, u, c.background)
        }
        "radar" => {
            let c: renderer::RadarChart = parse(input)?;
            c.validate().map_err(invalid)?;
            let (cfg, s, u) = Config::from_radar(&c);
            bundle(cfg, s, u, c.background)
        }
        _ => Err(invalid("unknown legacy chart")),
    }
}

#[pyfunction]
pub fn format_radial_labels_json(input: &str) -> PyResult<String> {
    let mut chart: renderer::RadialChart = parse(input)?;
    chart.format_labels();
    serde_json::to_string(&chart).map_err(runtime)
}
