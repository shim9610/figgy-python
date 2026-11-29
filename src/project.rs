//! On-demand readback of one Figure's resident chart sources.
use super::*;
use renderer::ColumnHandle;

use super::project_readback::{Encoding, copy_sources, pair_bytes};

struct Source {
    handle: ColumnHandle,
    encoding: Encoding,
    descriptor: Value,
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
        let mut manifest = Vec::with_capacity(sources.len());
        let mut buffers = Vec::with_capacity(sources.len());
        let mut collect = |mapped: &[u8]| {
            for source in &sources {
                let end = cursor + pair_bytes(source.handle) as usize;
                let mut data = Vec::new();
                source.encoding.encode(&mapped[cursor..end], &mut data);
                let mut descriptor = source.descriptor.clone();
                descriptor["dtype"] = json!(source.encoding.name());
                descriptor["bytes"] = json!(data.len());
                manifest.push(descriptor);
                buffers.push(data);
                cursor = end;
            }
        };
        if let Some(readback) =
            copy_sources(self.renderer, sources.iter().map(|source| source.handle))
        {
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
        } else {
            collect(&[]);
        }
        Ok((
            settings,
            serde_json::to_string(&manifest).map_err(runtime)?,
            buffers,
        ))
    }
}
