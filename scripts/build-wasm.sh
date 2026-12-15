#!/usr/bin/env bash
# Rebuild the public web host plus the recorded, bridge-only host patch.
set -euo pipefail
revision=c5642d2db7fd9aa976a68e1be3c318d0a51acadf
model_revision=95ab670cf16fb655c3a1bf04f56ec45e84b60445
repo_root=$(cd "$(dirname "$0")/.." && pwd)
wasm_source=${FIGGY_WASM_SOURCE:-${TMPDIR:-/tmp}/figgy-web-kernel-$revision}
if ! git -C "$wasm_source" rev-parse --git-dir >/dev/null 2>&1; then
    git clone https://github.com/shim9610/figgy.git "$wasm_source"
fi
if [ "$(git -C "$wasm_source" rev-parse HEAD)" != "$revision" ]; then
    git -C "$wasm_source" checkout --detach "$revision"
fi
registry_provenance=$(mktemp)
build_source=$(mktemp -d)
trap 'rm -f "$registry_provenance"; rm -rf "$build_source"' EXIT
# Verify the pinned native renderer/model sources before compiling WASM.
python "$repo_root/scripts/record_registry_provenance.py" \
    "$repo_root" "$wasm_source" "$revision" "$registry_provenance" --model-revision "$model_revision"
# Never patch the verified checkout. Archive only tracked upstream files, then
# apply the validated bridge-only patch in a disposable build directory.
git -C "$wasm_source" archive "$revision" | tar -x -C "$build_source"
# Establish a repository root even when TMPDIR is inside another checkout;
# git apply otherwise silently filters paths outside that parent's subdirectory.
git -C "$build_source" init -q
git -C "$build_source" apply --check "$repo_root/scripts/wasm-host.patch"
git -C "$build_source" apply "$repo_root/scripts/wasm-host.patch"
cp "$repo_root"/src/{view_gesture,tick_policy,project_readback}.rs "$build_source/crates/web/src/web/chart/"
rustup target add wasm32-unknown-unknown
# Must match the pinned upstream Cargo.lock, independent of native Cargo.lock.
if [ "$(wasm-bindgen --version 2>/dev/null || true)" != "wasm-bindgen 0.2.129" ]; then
    cargo install wasm-bindgen-cli --version 0.2.129 --locked
fi
cargo build --manifest-path "$build_source/crates/web/Cargo.toml" --target wasm32-unknown-unknown --release --locked --features font-dashboard,serde_json/float_roundtrip
wasm_target=${CARGO_TARGET_DIR:-$build_source/target}
wasm-bindgen "$wasm_target/wasm32-unknown-unknown/release/figgy.wasm" \
    --target web --out-dir "$repo_root/python/figgyplot/assets" --out-name figgy
chmod 644 "$repo_root"/python/figgyplot/assets/*
python - "$repo_root/python/figgyplot/assets" "$registry_provenance" <<'PYPROVENANCE'
import hashlib,json,pathlib,sys
assets=pathlib.Path(sys.argv[1])
data=json.loads(pathlib.Path(sys.argv[2]).read_text())
data.update(wasm_bindgen_version='0.2.129',assets={p.name:{'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size} for p in assets.iterdir() if p.suffix in ('.js','.wasm')})
(assets/'provenance.json').write_text(json.dumps(data,indent=2)+'\n')
PYPROVENANCE
