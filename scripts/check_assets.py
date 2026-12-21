"""Verify the exact upstream asset bytes without importing the extension."""
import hashlib
import json
import re
from pathlib import Path
import sys


def check_assets(assets):
    assets = Path(assets)
    provenance = json.loads((assets / "provenance.json").read_text())
    for name, record in provenance["assets"].items():
        path = assets / name
        data = path.read_bytes()
        actual = hashlib.sha256(data).hexdigest()
        if actual != record["sha256"] or len(data) != record["bytes"]:
            hint = " Check Git line-ending conversion (CRLF)." if name.endswith(".js") and b"\r\n" in data else ""
            raise ValueError(
                "Asset integrity failed for %s: expected sha256=%s, bytes=%s; "
                "actual sha256=%s, bytes=%s.%s"
                % (path, record["sha256"], record["bytes"], actual, len(data), hint)
            )


REGISTRY_SOURCE = "registry+https://github.com/rust-lang/crates.io-index"
NATIVE_PACKAGES = {"figgy-renderer": "crates/renderer", "figgy-model": "crates/model"}
HOST_PATCH = "scripts/wasm-host.patch"
HOST_PATCH_FILES = {
    "crates/web/src/web/chart/frame.rs",
    "crates/web/src/web/chart/state.rs",
    "crates/web/src/radial.rs",
}
SHARED_HOST_SOURCES = ("src/view_gesture.rs", "src/tick_policy.rs", "src/project_readback.rs")


def host_patch_record(root):
    """Allow only additive changes to the unpublished WASM bridge."""
    import subprocess
    import tempfile
    path = Path(root) / HOST_PATCH
    data = path.read_bytes()
    if b"\r" in data or any(line.startswith((b"old mode ", b"new mode ", b"new file ",
            b"deleted file ", b"rename ", b"copy ", b"GIT binary patch")) for line in data.splitlines()):
        raise ValueError("WASM host patch must contain only LF text additions to existing bridge files")
    # git apply filters paths when cwd is a subdirectory of a surrounding
    # checkout (including pytest's repository-local --basetemp). Parse in an
    # isolated repository root; this also works when TMPDIR is inside a checkout.
    with tempfile.TemporaryDirectory(prefix="figgy-patch-check-") as isolated:
        subprocess.run(["git", "init", "-q", isolated], check=True,
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        result = subprocess.run(["git", "apply", "--numstat", "-z"], cwd=isolated,
                                input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if result.returncode:
        raise ValueError("WASM host patch is not a valid Git patch")
    entries = [entry.split("\t", 2) for entry in result.stdout.decode().split("\0") if entry]
    if (len(entries) != len(HOST_PATCH_FILES) or any(len(entry) != 3 or not entry[0].isdigit()
            or int(entry[0]) == 0 or entry[1] != "0" for entry in entries)
            or {entry[2] for entry in entries} != HOST_PATCH_FILES):
        raise ValueError("WASM host patch may only add code to the allowed unpublished bridge files")
    return {"path": HOST_PATCH, "sha256": hashlib.sha256(data).hexdigest(),
            "files": sorted(HOST_PATCH_FILES),
            "shared_sources": {source: hashlib.sha256((Path(root) / source).read_bytes()).hexdigest()
                               for source in SHARED_HOST_SOURCES}}


def read_toml(path):
    # Only source checks need a TOML reader. The installed-wheel integrity
    # check also runs on Python 3.8 without the test dependencies.
    try:
        import tomllib
    except ModuleNotFoundError:
        import tomli as tomllib
    with path.open("rb") as source:
        return tomllib.load(source)


def native_registry_packages(root):
    root = Path(root)
    cargo = read_toml(root / "Cargo.toml")
    lock = read_toml(root / "Cargo.lock")
    for overrides in cargo.get("patch", {}).values():
        for alias, value in overrides.items():
            if alias in NATIVE_PACKAGES or isinstance(value, dict) and value.get("package") in NATIVE_PACKAGES:
                raise ValueError("Native renderer/model registry sources must not have patch overrides")
    for name in cargo.get("replace", {}):
        if name.split(":")[0] in NATIVE_PACKAGES:
            raise ValueError("Native renderer/model registry sources must not have replace overrides")
    packages = {}
    for name in NATIVE_PACKAGES:
        matches = [entry for entry in lock["package"] if entry["name"] == name]
        if len(matches) != 1:
            raise ValueError("Expected exactly one native registry package: " + name)
        package = matches[0]
        if package.get("source", "").startswith("git+https://github.com/shim9610/figgy.git?"):
            if not re.search(r"#[0-9a-f]{40}$",package["source"]):raise ValueError("Git renderer source must pin a full commit")
            packages[name]={key:package[key] for key in ("version","source")}
            continue
        if package.get("source") != REGISTRY_SOURCE or not re.fullmatch(r"[0-9a-f]{64}", package.get("checksum", "")):
            raise ValueError("Native registry source/checksum is invalid: " + name)
        packages[name] = {key: package[key] for key in ("version", "source", "checksum")}
    dependency = cargo.get("dependencies", {}).get("renderer", {})
    git_revision=dependency.get('rev')
    if git_revision is not None:
        if dependency.get('package')!='figgy-renderer' or dependency.get('git')!='https://github.com/shim9610/figgy.git' or not re.fullmatch(r'[0-9a-f]{40}',git_revision):raise ValueError('Git renderer dependency must pin the upstream repository and a full commit')
        if any(not record['source'].endswith('#'+git_revision) for record in packages.values()):raise ValueError('Native model and renderer must use the same Git commit')
    elif (not isinstance(dependency, dict) or dependency.get('package')!='figgy-renderer' or dependency.get('version')!='='+packages['figgy-renderer']['version'] or any(key in dependency for key in ('git','path','registry'))):
        raise ValueError('Native renderer dependency must exactly pin its registry version or upstream Git commit')
    return packages


def check_renderer_revision(root):
    root = Path(root)
    provenance = json.loads((root / "python/figgyplot/assets/provenance.json").read_text())
    revision = provenance["upstream_revision"]
    if not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise ValueError("WASM upstream revision must be a full Git commit")
    records = provenance.get("native_packages", {})
    if set(records) != set(NATIVE_PACKAGES):
        raise ValueError("WASM provenance must record both native registry packages")
    script = (root / "scripts/build-wasm.sh").read_text()
    found = re.search(r'^revision=([0-9a-f]{40})$', script, re.MULTILINE)
    if not found or found.group(1) != revision:
        raise ValueError("WASM rebuild script and asset provenance must pin the same upstream revision")
    model_pin = re.search(r'^model_revision=([0-9a-f]{40})$', script, re.MULTILINE)
    for name, package in native_registry_packages(root).items():
        record = records[name]
        if any(record.get(key) != value for key, value in package.items()):
            raise ValueError("Native registry lockfile and WASM provenance differ: " + name)
        expected = revision
        if name == "figgy-model" and model_pin and package["source"] == REGISTRY_SOURCE:
            expected = model_pin.group(1)
        if record.get("upstream_revision") != expected or record.get("path_in_vcs") != NATIVE_PACKAGES[name]:
            raise ValueError("Native package provenance differs from its pinned revision: " + name)
    if provenance.get("renderer_version") != records["figgy-renderer"]["version"]:
        raise ValueError("WASM renderer version differs from native registry provenance")
    if provenance.get("wasm_host_patch") != host_patch_record(root):
        raise ValueError("WASM host patch and asset provenance differ; rebuild the packaged assets")


if __name__ == "__main__":
    assets = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "python/figgyplot/assets"
    check_assets(assets)
    check_renderer_revision(Path(__file__).resolve().parents[1])
    print("Upstream JS/WASM asset hashes and sizes passed: %s" % assets)
