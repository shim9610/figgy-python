# Manual TestPyPI and PyPI publication

The workflow file is **`.github/workflows/publish.yml`**, named
**Publish figgyplot (manual only)**. Choose `target=testpypi` to build and test a
preview, then `target=pypi` to promote that successful run's exact files to the
production index. `target=verify-testpypi` checks an already uploaded release
without rebuilding or uploading it. The default is TestPyPI. There are no automatic push, PR, tag
or release publication triggers. No API token or password needs to be added to GitHub.

## Trusted Publisher setup

The 0.2.1 publication already verified the TestPyPI and PyPI publishers below.
Retain those registrations for subsequent releases; this setup is needed only when configuring
or repairing a publisher.

On [TestPyPI's publishing page](https://test.pypi.org/manage/account/publishing/),
use the GitHub tab:

| Field | Exact value |
| --- | --- |
| TestPyPI Project Name | `figgyplot` |
| Owner | `shim9610` |
| Repository name | `figgy-python` |
| Workflow name | **`publish.yml`** (just the filename) |
| Environment name | **`testpypi`** |

Register a **separate** publisher on
[production PyPI](https://pypi.org/manage/account/publishing/) with the same
project/owner/repository/workflow fields, but environment **`pypi`**.
Click **Add** there as well; merely filling in the form does not register it.

Click **Add**. The workflow filename and environment must match exactly;
`workflow.yml` is only the form's example and is not this repository's filename.
The pending publisher creates the project when the first upload succeeds.
See the [official Trusted Publisher guide](https://docs.pypi.org/trusted-publishers/using-a-publisher/).

In GitHub **Settings → Environments → New environment**, create **`testpypi`**
and **`pypi`**.
Under deployment branches/tags, select **Selected branches and tags** and allow
the **`main` branch**. The production environment requires a reviewer.
Review the promotion checks on the run page before approving `pypi` under
**Review deployments**. The workflow also rejects dispatches from
other branches before building. This does not change main's branch protection.

## Versions and coordinated release order

| Component | Version in this release | Registry |
| --- | --- | --- |
| `figgy-model` | 0.13.4 | [crates.io](https://crates.io/crates/figgy-model/0.13.4) |
| `figgy-renderer` | 0.19.8 | [crates.io](https://crates.io/crates/figgy-renderer/0.19.8) |
| `figgyplot` | 0.4.2 | [PyPI release history](https://pypi.org/project/figgyplot/#history) |
| `figgy` WASM wrapper | 0.16.1 | Built from source (`publish = false`) |

The 0.4.2 build pins the renderer and model to exact crates.io versions. The browser bundle
uses the renderer tag. Both crate archives match their source trees at that
revision. The published model comes from an earlier commit with the same
model tree. The private WASM wrapper has its own version.
See the [integration guide](RENDERER_019.md) for the source revisions.

The [integration audit](RENDERER_019_AUDIT.md) records the editing, style, label
formatting and physical export-size repairs and their validation.

For each coordinated release, publish the model first, then the renderer,
then the Python package. Update the renderer and model pins and regenerate
the registry lockfile. Rebuild WASM from the matching clean release revision.
Check native versions, registry checksums, WASM revision and asset hashes
together. Run the regression suite and the native and Jupyter host checks
on the proposed release, then merge the tested changes to main. Start a
TestPyPI run and promote the verified artifacts as described below.

The rebuild applies `scripts/wasm-host.patch` only to a disposable web host
copy, exposing GPU completion, interaction preparation and label formatting through
public renderer/model APIs. Provenance records its hash; preflight rejects a mismatched
patch or changes outside the permitted web host files. Do not edit provenance
by hand to bypass a source mismatch. Source builds use the published Rust packages
pinned in `Cargo.lock`.
Wheels contain the compiled extension and need neither Git nor Cargo to install.

## Run publication

1. Set the intended version in `Cargo.toml` (`[package] version`), the single version
   source. `pyproject.toml` keeps `dynamic = ["version"]` and `figgyplot.__version__`
   comes from the extension, so neither holds a version of its own. Keep the
   exact renderer version and registry `Cargo.lock` entries paired with the
   packaged WASM provenance. Publishing a new Rust version does not automatically
   update these pinned dependencies or existing Python installations.
2. Open **Actions → Publish figgyplot (manual only) → Run workflow**.
3. Select **main**, **target `testpypi`** and the new, unpublished version
   from step 1. Leave the run-ID input empty.
4. Run it. This is an actual public TestPyPI upload, not a build-only dry run.

The pipeline runs these gates in order:

- Reuse `wheels.yml` at the same commit: all 74 native wheels, the sdist,
  binary-only installation checks and the Linux software-GPU functional suite.
  `workflow_call` enables this reuse; standalone wheel builds remain manual.
- Require every expected platform/interpreter/ABI artifact, exactly one file per
  artifact, matching package/version/Python requirements and native extensions.
  Inspect wheel tags and compare all packaged Python/JS/CSS/WASM/license files
  with this source checkout. Git attributes keep package text LF on Windows;
  upstream assets remain byte-preserved. Validate the sdist as well.
- Compare the Markdown description in every wheel and the source archive with
  `PYPI_README.md`. Check that the source archive contains the current manual,
  gallery images, examples, notebook and NIST data. Run these checks before
  uploading to TestPyPI and again when promoting the same files to PyPI.
- Run strict Twine metadata validation; retain the exact 75 distribution files
  and their SHA-256/size manifest as separate artifacts for 30 days.
- Upload those files through PyPA's pinned publishing Action and OIDC, with
  attestations. Only this job has `id-token: write` and the selected environment.
  Build/test jobs have no publishing permission; there is no inherited secret.
- Download actual wheels from **TestPyPI only**, compare each with this run's
  release manifest, execute the public index `pip install` command in a fresh
  environment, compare installed package files (including native code) with the
  verified wheel and check imports, NumPy/model
  operations and packaged JS/WASM. Nine post-upload jobs cover six native
  OS/architecture combinations at Python 3.12 plus Linux 3.8, Linux 3.15t and
  Windows ARM64 3.15t. All 74 combinations, including musl, are already checked
  before publication. Post-upload checks do not repeat native/browser GPU tests.

The installation jobs read the runtime and notebook dependencies from
`pyproject.toml` and install them from PyPI first. This includes the
Python-specific `pypdf` requirement. Each job runs `pip check` after installing
the verified wheel. The package download uses
`--isolated --no-cache-dir --only-binary=:all: --no-deps` with TestPyPI as the
only index. No `--extra-index-url` or silent fallback to a PyPI `figgyplot` is used.
Index propagation/download errors retry at most six times, ten seconds apart;
wrong hashes/versions fail immediately. This changes no production GPU waits.

## Promote the successful preview to PyPI

1. Wait for the **entire** TestPyPI run to finish successfully, including all
   nine index installation jobs. Copy its numeric ID from the run URL.
2. Run `publish.yml` again on **main**, select **target `pypi`**, the same version
   and that **testpypi-run-id**.
3. The workflow requires the same repository, workflow, package inputs, version,
   successful TestPyPI upload/recheck and all expected successful installation jobs.
   A PR test run, failed run, production-only run, changed package inputs or missing
   installation is rejected.
4. It downloads the original release files/manifest, verifies every hash,
   packaged source/asset and all 74 wheel combinations plus one sdist, and
   uploads **without rebuilding** through the `pypi` environment.
5. Nine jobs download from production **PyPI only** and repeat the byte-level
   and import/model/assets installation checks.

Keep package inputs unchanged until promotion. Only the exact publishing
workflow, release-verification scripts/tests and this release guide may change;
the verifier checks Git ancestry and the complete diff against a narrow allowlist.
Changes to Rust/Python code, Cargo inputs, pyproject, the package description,
Git attributes or wheel-build configuration require a new tested release.
The old `0.2.0` run cannot promote `0.2.1` sources. Artifacts expire after 30 days. Do not upload twice
under one version or use `skip-existing` to conceal mixed builds.

## Verify an already uploaded preview

The following records the completed 0.2.1 recovery. Each release requires
its own successful upload or verification run ID.

If a successful upload's installation jobs were skipped, do **not** rebuild and
upload the same version. Run the workflow on **main** with:

- **target:** `verify-testpypi`
- **version:** the uploaded version (`0.2.1` in this historical example)
- **testpypi-run-id:** the original upload's numeric ID, **`38605305486`** for the
  first 0.2.1 upload (from its `/actions/runs/38605305486` URL, not the label `#2`).

This path verifies the original immutable files/manifest and runs all nine
real index installation jobs without an upload or rebuild. It retains the
original build commit, run ID and file hashes, adding only the verification run
ID to the manifest. After the whole recheck succeeds, select `target=pypi` and
enter **the new recheck run ID**, not the original incomplete-verification ID.
PyPI promotion still rejects missing/failed/skipped installation jobs.

The original 0.2.1 TestPyPI run `38605305486` uploaded successfully but its
installation matrix was skipped because the downstream job's implicit
`success()` considered a deliberately skipped ancestor. The installation job
now explicitly uses `always()`, cancellation handling and success of the selected
preparation/upload branch. The failed PyPI run `38612755099` had an empty source
run-ID input and stopped in the gate; it made no production upload.

An authorized maintainer dispatches the workflow through GitHub Actions or an
authenticated GitHub CLI. OIDC supplies the registry identity; no PyPI API key
needs to be placed in the repository.

The free-threaded wheels may enable the GIL on import, as declared by the native
extension. That warning is expected. Native/browser GPU behavior still depends
on the target driver/browser; successful installation is not hardware certification.

## Failure and rerun behavior

A failed build or validation prevents any upload. If upload succeeds but an
installation check fails, the files are already public; examine the installation
log and rerun only the failed jobs. There is no rollback of a published version.

`skip-existing` is deliberately false: a new build must not silently mix with
another build under the same version. If an upload partially succeeds, inspect
which files exist before recovery. A fresh complete release should use a new
version in `Cargo.toml`. Re-running the entire publication against an
already uploaded version fails instead of replacing immutable files. Artifact
retention is temporary; archive verified release files/manifest if needed later.

For OIDC errors, check the five fields above and the job's environment. Adding a
PyPI publisher instead of a TestPyPI publisher will not authorize TestPyPI.
Production PyPI publication uses its own publisher/environment and the explicit
`target=pypi` promotion path; the default selection remains TestPyPI.

## Validation performed for this change

The workflow, ShellCheck, reusable-build contract and release regressions are
checked locally. Existing real glibc/musl wheels and a newly built sdist are
inspected with the release validator; no filenames or binary tags are repaired.
Local tests cannot prove GitHub OIDC issuance or TestPyPI upload/index behavior.
Those require the configured publisher and an actual workflow execution.

The [first complete TestPyPI publication run](https://github.com/shim9610/figgy-python/actions/runs/38590006371)
at `35200d1` subsequently succeeded, including all build gates, upload and the
nine post-upload installation jobs. That run published `0.2.0`.
During that initial 0.2.0 release session, a fresh-venv installation from TestPyPI
was blocked with HTTP 403 by that environment's network proxy. It was not
reported as a successful local index install; the actual nine GitHub index
installation results are the remote evidence. The [0.2.1 recovery run](https://github.com/shim9610/figgy-python/actions/runs/38618489720)
subsequently passed all nine TestPyPI installation jobs. The
[0.2.1 production run](https://github.com/shim9610/figgy-python/actions/runs/38620599251)
completed successfully, publishing all 74 wheels and one sdist to PyPI and
passing all nine production-index installation jobs. PyPI's public JSON metadata
also confirms version 0.2.1 with 75 distribution files.

The published 0.3.0 release uses figgy-renderer 0.17.0 and includes the fixes
reported against 0.2.1. It also carries the installation instructions prepared
as 0.2.2, which was never uploaded. The [0.4.0 TestPyPI run](https://github.com/shim9610/figgy-python/actions/runs/50803089809)
verified the complete build and nine index installations.
The [0.4.0 deployment review](https://github.com/shim9610/figgy-python/actions/runs/50843426649)
stopped before upload. The new gallery, notebook and package description
are included in 0.4.1. Use a fresh TestPyPI run for each new version. [PR #27](https://github.com/shim9610/figgy-python/pull/27)
changed only how the publishing workflow reads GitHub job history. A single
90-job response timed out with HTTP 502, so the workflow requests pages of
20 and checks the combined list. No package files changed.

The PyPI description comes from `PYPI_README.md` at build time. Review it
and the chart gallery before dispatching the TestPyPI build. Changes to
documentation on main do not change the metadata of files already uploaded.
The preflight checks its versions and `THIRD_PARTY_NOTICES.md` against the
package metadata and bundled renderer provenance.

For every new pin, run the native and notebook tests for energy levels,
ternary and parallel subplots beside a Cartesian root
([figgy #325](https://github.com/shim9610/figgy/issues/325)). Verify transition
selection and stroke editing ([figgy #321](https://github.com/shim9610/figgy/issues/321))
and run the radar pointer scenario in both real hosts
([figgy #327](https://github.com/shim9610/figgy/issues/327)). Check the first
pick and subsequent picks separately on the same adapter.
