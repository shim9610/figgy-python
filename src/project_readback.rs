//! Read the same typed source bytes from the native and browser column pools.
use renderer::ColumnHandle;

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

    pub(super) fn encode(&self, pairs: &[[u8; 8]], output: &mut Vec<u8>) {
        if matches!(self, Self::Float64) {
            output.extend(pairs.iter().flat_map(|pair| {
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
        output.extend(pairs.iter().flat_map(|p| p[..4].iter().copied()));
    }
}

pub(super) fn source_reads(handle: ColumnHandle) -> impl Iterator<Item = std::ops::Range<usize>> {
    const WORDS_PER_CHUNK: usize = 32 * 1024;
    let len = handle.len_values();
    (0..len)
        .step_by(WORDS_PER_CHUNK)
        .map(move |start| start..(start + WORDS_PER_CHUNK).min(len))
}
