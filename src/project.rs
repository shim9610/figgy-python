//! On-demand readback of one Figure's resident chart sources.
use super::*;
use renderer::ColumnHandle;

use super::project_readback::{Encoding, source_reads};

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
                for (index, (name, _)) in renderer::BOX_PLOT_RECORD.iter().enumerate() {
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
        let mut manifest = Vec::with_capacity(sources.len());
        let mut buffers = Vec::with_capacity(sources.len());
        // Read in bounded chunks so saving a project never stages every
        // (column, index) pair in memory at once.
        for source in sources {
            let mut data = Vec::new();
            let mut reads = Vec::new();
            for range in source_reads(source.handle) {
                reads.clear();
                reads.extend(range.map(|i| (source.handle, i)));
                let words = self
                    .renderer
                    .read_column_words_blocking(&reads)
                    .map_err(runtime)?;
                source.encoding.encode(&words, &mut data);
            }
            let mut descriptor = source.descriptor;
            descriptor["dtype"] = json!(source.encoding.name());
            descriptor["bytes"] = json!(data.len());
            manifest.push(descriptor);
            buffers.push(data);
        }
        Ok((
            settings,
            serde_json::to_string(&manifest).map_err(runtime)?,
            buffers,
        ))
    }
}
