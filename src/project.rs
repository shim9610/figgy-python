//! On-demand readback of one Figure's resident chart sources.
use super::*;
use renderer::ColumnHandle;

enum Encoding {
    Float32,
    Float64,
    Index,
}

impl Encoding {
    fn name(&self) -> &'static str {
        match self {
            Self::Float32 => "float32",
            Self::Float64 => "float64",
            Self::Index => "uint32",
        }
    }

    fn encode(&self, pairs: &[u8]) -> Vec<u8> {
        if matches!(self, Self::Float64) {
            return pairs
                .chunks_exact(8)
                .flat_map(|pair| {
                    let hi = f32::from_le_bytes(pair[..4].try_into().unwrap());
                    let lo = f32::from_le_bytes(pair[4..].try_into().unwrap());
                    let value = if lo == 0.0 {
                        hi as f64
                    } else {
                        hi as f64 + lo as f64
                    };
                    value.to_le_bytes()
                })
                .collect();
        }
        pairs
            .chunks_exact(8)
            .flat_map(|p| p[..4].iter().copied())
            .collect()
    }
}

struct Source {
    handle: ColumnHandle,
    encoding: Encoding,
    descriptor: Value,
}

impl Source {
    fn size(&self) -> u64 {
        self.handle.len_values as u64 * 8
    }
}

impl FigureAccess<'_> {
    pub(super) fn project_snapshot(&mut self) -> PyResult<(String, String, Vec<Vec<u8>>)> {
        let pool = self.renderer.pool();
        let mut ids = self.data.columns.keys().collect::<Vec<_>>();
        ids.sort_unstable();
        let mut sources = Vec::new();
        for id in ids {
            let gpu_id = gpu::column_id(self.data.figure_id, id);
            let single = self.data.single_precision.get(id);
            let mut field = |kind: &str, name: &str, handle: ColumnHandle, index: bool| {
                let encoding = if index {
                    Encoding::Index
                } else if single.is_some_and(|fields| fields.iter().any(|f| f == name)) {
                    Encoding::Float32
                } else {
                    Encoding::Float64
                };
                sources.push(Source {
                    handle,
                    encoding,
                    descriptor: json!({"resource":id,"kind":kind,"field":name}),
                });
            };
            if let Some(record) = pool.record(&gpu_id) {
                for (index, (name, _)) in record.slot().schema.iter().enumerate() {
                    if let Some(handle) = record.field_at(index) {
                        field("record", name, handle, false);
                    }
                }
            } else if let Some(ragged) = pool.ragged(&gpu_id) {
                let values = ragged
                    .values()
                    .ok_or_else(|| runtime("missing ragged values"))?;
                let offsets = ragged
                    .offsets()
                    .ok_or_else(|| runtime("missing ragged offsets"))?;
                field("ragged", "values", values, false);
                field("ragged", "offsets", offsets, true);
            } else if let Some(mesh) = pool.triangles(&gpu_id) {
                let indices = mesh
                    .indices()
                    .ok_or_else(|| runtime("missing triangle indices"))?;
                field("triangles", "indices", indices, true);
            } else {
                let handle = pool
                    .handle_for(&gpu_id)
                    .ok_or_else(|| runtime(format!("missing project column {id:?}")))?;
                let encoding = if single.is_some() {
                    Encoding::Float32
                } else {
                    Encoding::Float64
                };
                sources.push(Source {
                    handle,
                    encoding,
                    descriptor: json!({"id":id}),
                });
            }
        }

        let settings = self.settings_json()?;
        let mut cursor = 0;
        let size = sources.iter().map(Source::size).sum::<u64>();
        let mut manifest = Vec::with_capacity(sources.len());
        let mut buffers = Vec::with_capacity(sources.len());
        let mut collect = |mapped: &[u8]| {
            for source in &sources {
                let end = cursor + source.size() as usize;
                let data = source.encoding.encode(&mapped[cursor..end]);
                let mut descriptor = source.descriptor.clone();
                descriptor["dtype"] = json!(source.encoding.name());
                descriptor["bytes"] = json!(data.len());
                manifest.push(descriptor);
                buffers.push(data);
                cursor = end;
            }
        };
        if size == 0 {
            collect(&[]);
        } else {
            let device = self.renderer.device();
            let readback = device.create_buffer(&wgpu::BufferDescriptor {
                label: Some("figgy project sources"),
                size,
                usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
                mapped_at_creation: false,
            });
            let mut encoder = device.create_command_encoder(&Default::default());
            let mut offset = 0;
            for source in &sources {
                let size = source.size();
                if size != 0 {
                    encoder.copy_buffer_to_buffer(
                        pool.buffer(),
                        source.handle.offset,
                        &readback,
                        offset,
                        size,
                    );
                    offset += size;
                }
            }
            self.renderer.queue().submit([encoder.finish()]);
            let slice = readback.slice(..);
            let (tx, rx) = std::sync::mpsc::channel();
            slice.map_async(wgpu::MapMode::Read, move |result| {
                let _ = tx.send(result);
            });
            self.renderer.wait_idle().map_err(runtime)?;
            rx.recv().map_err(runtime)?.map_err(runtime)?;
            let mapped = slice.get_mapped_range().map_err(runtime)?;
            collect(&mapped);
            drop(mapped);
            readback.unmap();
        }
        Ok((
            settings,
            serde_json::to_string(&manifest).map_err(runtime)?,
            buffers,
        ))
    }
}
