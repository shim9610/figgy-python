//! Read the same typed source bytes from the native and browser column pools.
use renderer::{ColumnHandle, Renderer};

pub(super) enum Encoding {
    Float32,
    Float64,
    Index,
}

impl Encoding {
    #[cfg(not(target_arch = "wasm32"))]
    pub(super) fn name(&self) -> &'static str {
        match self {
            Self::Float32 => "float32",
            Self::Float64 => "float64",
            Self::Index => "uint32",
        }
    }

    pub(super) fn encode(&self, pairs: &[u8], output: &mut Vec<u8>) {
        if matches!(self, Self::Float64) {
            output.extend(pairs.chunks_exact(8).flat_map(|pair| {
                let hi = f32::from_le_bytes(pair[..4].try_into().unwrap());
                let lo = f32::from_le_bytes(pair[4..].try_into().unwrap());
                let value = if lo == 0.0 {
                    hi as f64
                } else {
                    hi as f64 + lo as f64
                };
                value.to_le_bytes()
            }));
            return;
        }
        output.extend(pairs.chunks_exact(8).flat_map(|p| p[..4].iter().copied()));
    }
}

pub(super) fn pair_bytes(handle: ColumnHandle) -> u64 {
    handle.len_values as u64 * 8
}

pub(super) fn copy_sources(
    renderer: &Renderer,
    handles: impl Iterator<Item = ColumnHandle> + Clone,
) -> Option<wgpu::Buffer> {
    let size = handles.clone().map(pair_bytes).sum();
    if size == 0 {
        return None;
    }
    let device = renderer.device();
    let readback = device.create_buffer(&wgpu::BufferDescriptor {
        label: Some("figgy project sources"),
        size,
        usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
        mapped_at_creation: false,
    });
    let mut encoder = device.create_command_encoder(&Default::default());
    let mut offset = 0;
    for handle in handles {
        let size = pair_bytes(handle);
        if size != 0 {
            encoder.copy_buffer_to_buffer(
                renderer.pool().buffer(),
                handle.offset,
                &readback,
                offset,
                size,
            );
            offset += size;
        }
    }
    renderer.queue().submit([encoder.finish()]);
    Some(readback)
}
