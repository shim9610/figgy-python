//! Inspect only the selected GPU samples; never retain source arrays on CPU.
use super::*;
use renderer::config::PickedDataRef;

impl FigureAccess<'_> {
    pub(super) fn selected_data(&self) -> Option<&PickedDataRef> {
        self.data
            .chart
            .config()
            .picked_data
            .as_ref()
            .and_then(|selection| selection.refs.first())
    }

    pub(super) fn read_samples(&mut self, samples: &[(String, usize)]) -> PyResult<Vec<f64>> {
        let scoped = samples
            .iter()
            .map(|(id, index)| (gpu::column_id(self.data.figure_id, id), *index))
            .collect::<Vec<_>>();
        self.read_gpu_samples(&scoped, false)
    }
    pub(super) fn read_gpu_samples(
        &mut self,
        samples: &[(String, usize)],
        indices: bool,
    ) -> PyResult<Vec<f64>> {
        if samples.is_empty() {
            return Ok(Vec::new());
        }
        let offsets = samples
            .iter()
            .map(|(column, index)| {
                let handle = self
                    .renderer
                    .pool()
                    .handle_for(column)
                    .ok_or_else(|| invalid("selected column no longer exists"))?;
                if *index >= handle.len_values {
                    return Err(invalid("selected index is outside the column"));
                }
                Ok(handle.offset + *index as u64 * 8)
            })
            .collect::<PyResult<Vec<_>>>()?;
        let buffer = self
            .renderer
            .device()
            .create_buffer(&wgpu::BufferDescriptor {
                label: Some("figgy selected values"),
                size: offsets.len() as u64 * 8,
                usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
                mapped_at_creation: false,
            });
        let mut encoder = self
            .renderer
            .device()
            .create_command_encoder(&Default::default());
        for (index, offset) in offsets.iter().enumerate() {
            encoder.copy_buffer_to_buffer(
                self.renderer.pool().buffer(),
                *offset,
                &buffer,
                index as u64 * 8,
                8,
            );
        }
        self.renderer.queue().submit([encoder.finish()]);
        let slice = buffer.slice(..);
        let (tx, rx) = std::sync::mpsc::channel();
        slice.map_async(wgpu::MapMode::Read, move |result| {
            let _ = tx.send(result);
        });
        self.renderer.wait_idle().map_err(runtime)?;
        rx.recv().map_err(runtime)?.map_err(runtime)?;
        let mapped = slice.get_mapped_range().map_err(runtime)?;
        let values = mapped
            .chunks_exact(8)
            .map(|p| {
                if indices {
                    return u32::from_le_bytes(p[..4].try_into().unwrap()) as f64;
                }
                f32::from_le_bytes(p[..4].try_into().unwrap()) as f64
                    + f32::from_le_bytes(p[4..].try_into().unwrap()) as f64
            })
            .collect();
        drop(mapped);
        buffer.unmap();
        self.data.selection_value_readbacks += 1;
        Ok(values)
    }

    pub(crate) fn selection_details(&mut self, reference: &PickedDataRef) -> PyResult<Value> {
        let series = self
            .data
            .series
            .iter()
            .find(|s| s.series_id == reference.series_id())
            .cloned()
            .ok_or_else(|| invalid("selected series no longer exists"))?;
        let mut result = json!({"identity":reference, "series_id":series.series_id});
        if self.selection_019(reference, &series, &mut result)? {
            return Ok(result);
        }
        match reference {
            PickedDataRef::Point { point_index, .. } => {
                let style = serde_json::to_value(&series.render_type).map_err(runtime)?;
                let style = style.as_object().unwrap().values().next().unwrap();
                let mut samples = vec![
                    (series.x_column.clone(), *point_index),
                    (series.y_column.clone(), *point_index),
                ];
                let mut fields = vec!["x", "y"];
                if let Some(z) = &series.z_column {
                    samples.push((z.clone(), *point_index));
                    fields.push("z");
                }
                for (field, node) in [
                    (
                        "color_value",
                        &style["scatter"]["point_color_map"]["column"],
                    ),
                    ("size_value", &style["scatter"]["point_size_map"]["column"]),
                    ("u", &style["components"]["Points"]["u"]),
                    ("v", &style["components"]["Points"]["v"]),
                    ("w", &style["components"]["Points"]["w"]),
                    ("c", &style["c_column"]),
                    ("color_value", &style["style"]["color_map"]["Column"]),
                ] {
                    if let Some(column) = node.as_str() {
                        samples.push((column.to_owned(), *point_index));
                        fields.push(field);
                    }
                }
                let values = self.read_samples(&samples)?;
                result["index"] = json!(point_index);
                for (field, value) in fields.into_iter().zip(values) {
                    result[field] = json!(value);
                }
                if series.render_type.radar().is_some() {
                    self.selection_category(&series, *point_index, &mut result);
                }
                if let Some(parallel) = series.render_type.parallel() {
                    let samples = parallel
                        .columns
                        .iter()
                        .map(|name| (name.clone(), *point_index))
                        .collect::<Vec<_>>();
                    result["values"] = json!(self.read_samples(&samples)?);
                }
            }
            PickedDataRef::HistogramBin { bin_index, .. } => {
                let renderer::DataRenderType::Histogram(renderer::data_config::HistogramSeries {
                    bar,
                }) = &series.render_type
                else {
                    return Err(invalid("selected series is not a histogram"));
                };
                let (edges, values) = match bar.orientation {
                    renderer::data_config::BarOrientation::Vertical => {
                        (&series.x_column, &series.y_column)
                    }
                    renderer::data_config::BarOrientation::Horizontal => {
                        (&series.y_column, &series.x_column)
                    }
                };
                let samples = self.read_samples(&[
                    (edges.clone(), *bin_index),
                    (edges.clone(), bin_index + 1),
                    (values.clone(), *bin_index),
                ])?;
                result["index"] = json!(bin_index);
                result["bin_start"] = json!(samples[0]);
                result["bin_end"] = json!(samples[1]);
                // Histograms, weighted/density histograms and stairs share the
                // same renderer type. The stored height is not always a count.
                result["value"] = json!(samples[2]);
                result["orientation"] = json!(bar.orientation);
            }
            PickedDataRef::MatrixCell {
                x_index, y_index, ..
            } => {
                let style = serde_json::to_value(&series.render_type).map_err(runtime)?;
                let body = style.as_object().unwrap().values().next().unwrap();
                let matrix = body
                    .get("matrix")
                    .or_else(|| body.get("red"))
                    .or_else(|| body["components"]["Grid"].get("u"))
                    .ok_or_else(|| invalid("selected series has no matrix lattice"))?;
                let across_x = matrix["orientation"] == "ColumnsAreY";
                let column_index = if across_x { *y_index } else { *x_index };
                let sample_index = if across_x { *x_index } else { *y_index };
                let column = matrix["columns"][column_index]
                    .as_str()
                    .ok_or_else(|| invalid("selected cell no longer exists"))?;
                let mut samples = vec![
                    (series.x_column.clone(), *x_index),
                    (series.y_column.clone(), *y_index),
                    (column.into(), sample_index),
                ];
                let edges = matrix["grid_layout"] == "Edges";
                if edges {
                    samples.extend([
                        (series.x_column, x_index + 1),
                        (series.y_column, y_index + 1),
                    ]);
                }
                let values = self.read_samples(&samples)?;
                result["x_index"] = json!(x_index);
                result["y_index"] = json!(y_index);
                result["x"] = json!(if edges {
                    (values[0] + values[3]) * 0.5
                } else {
                    values[0]
                });
                result["y"] = json!(if edges {
                    (values[1] + values[4]) * 0.5
                } else {
                    values[1]
                });
                result["value"] = json!(values[2]);
                if body.get("red").is_some() {
                    let samples = ["green", "blue"]
                        .into_iter()
                        .map(|channel| {
                            Ok((
                                body[channel]["columns"][column_index]
                                    .as_str()
                                    .ok_or_else(|| invalid("image channel no longer exists"))?
                                    .to_owned(),
                                sample_index,
                            ))
                        })
                        .collect::<PyResult<Vec<_>>>()?;
                    let colors = self.read_samples(&samples)?;
                    result["red"] = json!(values[2]);
                    result["green"] = json!(colors[0]);
                    result["blue"] = json!(colors[1]);
                    result.as_object_mut().unwrap().remove("value");
                } else if let Some(grid) = body["components"].get("Grid") {
                    let v = grid["v"]["columns"][column_index]
                        .as_str()
                        .ok_or_else(|| invalid("vector grid no longer exists"))?;
                    result["u"] = json!(values[2]);
                    result["v"] = json!(self.read_samples(&[(v.into(), sample_index)])?[0]);
                    result.as_object_mut().unwrap().remove("value");
                }
            }
            _ => {}
        }
        Ok(result)
    }

    pub(crate) fn step_selection(&mut self, dx: i32, dy: i32) -> PyResult<bool> {
        let mut cfg = self.data.chart.config().clone();
        let Some(reference) = cfg.picked_data.as_mut().and_then(|s| s.refs.first_mut()) else {
            return Ok(false);
        };
        let Some(position) = self
            .data
            .series
            .iter()
            .position(|s| s.series_id == reference.series_id())
        else {
            return Ok(false);
        };
        if self.data.series[position].z_column.is_some()
            || !matches!(
                self.data.series[position].render_type,
                renderer::DataRenderType::Xy(_)
                    | renderer::DataRenderType::Field(_)
                    | renderer::DataRenderType::Histogram(..)
            )
        {
            let changed = self
                .renderer
                .step_chart_selection(self.data.chart_id, dx, dy)
                .map_err(runtime)?;
            if changed {
                let next = gpu::local_config(
                    self.data.figure_id,
                    self.renderer
                        .chart_config(self.data.chart_id)
                        .map_err(runtime)?,
                );
                self.commit_config(next)?;
            }
            return Ok(changed);
        }
        let shift = |index: usize, delta: i32, count: usize| {
            index
                .saturating_add_signed(delta as isize)
                .min(count.saturating_sub(1))
        };
        match reference {
            PickedDataRef::Point {
                series_id,
                source_id,
                point_index,
            } => {
                let points = self
                    .data
                    .series
                    .iter()
                    .filter(|s| {
                        let style = serde_json::to_value(&s.render_type).unwrap();
                        style
                            .as_object()
                            .unwrap()
                            .values()
                            .next()
                            .is_some_and(|v| v["line"].is_object() || v["scatter"].is_object())
                    })
                    .collect::<Vec<_>>();
                let Some(index) = points.iter().position(|s| s.series_id == *series_id) else {
                    return Ok(false);
                };
                let series = points[shift(index, dy, points.len())];
                let count = self.data.columns[&series.x_column]
                    .0
                    .min(self.data.columns[&series.y_column].0);
                *series_id = series.series_id.clone();
                *source_id = series.source_id.clone();
                *point_index = shift(*point_index, dx, count);
            }
            PickedDataRef::HistogramBin {
                half: _,
                series_id,
                source_id,
                bin_index,
            } => {
                let renderer::DataRenderType::Histogram(renderer::data_config::HistogramSeries {
                    bar,
                }) = &self.data.series[position].render_type
                else {
                    return Ok(false);
                };
                let horizontal = matches!(
                    bar.orientation,
                    renderer::data_config::BarOrientation::Horizontal
                );
                let histograms = self
                    .data
                    .series
                    .iter()
                    .filter(|s| {
                        matches!(&s.render_type,
                        renderer::DataRenderType::Histogram(renderer::data_config::HistogramSeries { bar: other })
                        if other.orientation == bar.orientation)
                    })
                    .collect::<Vec<_>>();
                let index = histograms
                    .iter()
                    .position(|s| s.series_id == *series_id)
                    .unwrap();
                let (bin_delta, series_delta) = if horizontal { (dy, dx) } else { (dx, dy) };
                let series = histograms[shift(index, series_delta, histograms.len())];
                let (edges, values) = if horizontal {
                    (&series.y_column, &series.x_column)
                } else {
                    (&series.x_column, &series.y_column)
                };
                let count = self.data.columns[edges]
                    .0
                    .saturating_sub(1)
                    .min(self.data.columns[values].0);
                if count == 0 {
                    return Ok(false);
                }
                *series_id = series.series_id.clone();
                *source_id = series.source_id.clone();
                *bin_index = shift(*bin_index, bin_delta, count);
            }
            PickedDataRef::MatrixCell {
                x_index, y_index, ..
            } => {
                let series = &self.data.series[position];
                let style = serde_json::to_value(&series.render_type).map_err(runtime)?;
                let matrix = &style.as_object().unwrap().values().next().unwrap()["matrix"];
                let edges = usize::from(matrix["grid_layout"] == "Edges");
                let columns = matrix["columns"]
                    .as_array()
                    .ok_or_else(|| invalid("selected matrix no longer exists"))?;
                let depth = columns
                    .iter()
                    .filter_map(|c| self.data.columns.get(c.as_str()?))
                    .map(|c| c.0)
                    .min()
                    .unwrap_or(0);
                let (nx, ny) = if matrix["orientation"] == "ColumnsAreY" {
                    (depth, columns.len())
                } else {
                    (columns.len(), depth)
                };
                *x_index = shift(
                    *x_index,
                    dx,
                    nx.min(self.data.columns[&series.x_column].0.saturating_sub(edges)),
                );
                *y_index = shift(
                    *y_index,
                    dy,
                    ny.min(self.data.columns[&series.y_column].0.saturating_sub(edges)),
                );
            }
            _ => return Ok(false),
        }
        if cfg == *self.data.chart.config() {
            return Ok(false);
        }
        self.commit_config(cfg)?;
        Ok(true)
    }
}
