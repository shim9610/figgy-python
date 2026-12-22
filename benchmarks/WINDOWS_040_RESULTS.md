# Windows RTX 4070 Ti benchmarks for the figgyplot 0.4.0 candidates

These December 2026 timings cover two development builds and the published
0.3.0 wheel. The 0.4.1 release includes a [later change to axis-limit edits](https://github.com/shim9610/figgy-python/commit/39f54b6534de01e5c60304df115edc83704c84c7).
We did not benchmark 0.4.1 in this comparison.

2026-12-17 (Asia/Seoul). Re-runs the [Windows GPU comparison](WINDOWS_GPU_RESULTS.md)
and [Windows heatmap comparison](WINDOWS_RESULTS.md) for the `figgyplot 0.4.0`
candidate at `cd9ff1af15992081202ea5cce2e97c31d4779d79` (PR #23 head,
renderer `0.19.6`, model `0.13.3`), on the same PC and driver as the October
0.1.0 campaign. The published `figgyplot 0.3.0` wheel ran on the same PC in three
interleaved rounds to separate version changes from run-to-run noise.

## Summary

- **Frame reuse makes unchanged redraws and PNG export much faster.** A
  `render_rgba()` without edits takes about 1.1 ms at every size (0.3.0:
  10–20 ms at five million samples). PNG export at five million samples went
  from 24–43 ms to 16–35 ms. Other libraries redraw on every call, so this
  report uses **axis-limit edit + redraw** as the comparable timing, as the
  [macOS report](MACOS_GPU_RESULTS.md) does.
- **Edits that redraw are about 1.9× slower than 0.3.0.** Axis-limit edits at
  five million samples: smooth line 12.3 → 24.0 ms, noisy line 21.0 → 42.6 ms,
  scatter 12.6 → 23.5 ms; 4M-cell heatmap 3.9 → 10.9 ms (2.8×). Color edits are
  1.5–1.8× slower at five million samples but 20% faster at 100,000.
- **Figgy is now the slowest GPU backend for five-million-sample edits.** In
  October, Figgy had the fastest scatter and beat fastplotlib on lines. Now
  fastplotlib, VisPy and pyqtgraph OpenGL are 1.6–3× faster on axis edits.
  Figgy stays 4–60× faster than matplotlib, and 10× faster on heatmaps.
- **First frame is 1.2–1.3× slower** (Windows) because `subplots()` gained a
  fixed ~105 ms (390 → 495 ms) and registration and first draw cost more per
  sample. The ratio is smaller than the 2× seen on macOS because device creation
  dominates first-frame time here.
- **Other libraries were stable.** matplotlib, VisPy, fastplotlib and pyqtgraph
  timings stayed within ±10% of October, so the changes above are in Figgy.

## Environment and method

- Windows 11 (10.0.26300); Intel Core i7-13700KF; ~64 GiB RAM; NVIDIA GeForce
  RTX 4070 Ti 12 GiB, driver 617.14 (same as October).
- Python 3.13.1; NumPy 2.5.5; matplotlib 3.11.2; fastplotlib 0.7.0 /
  pygfx 0.17.0 / wgpu-py 0.33.0; VisPy 0.17.0; pyqtgraph 0.14.0 / PySide6 6.12.1.
- figgyplot 0.4.0 candidate built from source with Rust 1.99.0 / MSVC;
  figgyplot 0.3.0 from the PyPI Windows wheel in a separate virtual environment.
- Figgy selected **Vulkan / DiscreteGpu**. VisPy and pyqtgraph use NVIDIA OpenGL.
- Harness: [`compare.py`](compare.py) with the version-recording change from the
  macOS campaign. Independent process per condition, identical float64 inputs,
  completed 960×600 RGBA readback, medians of five repetitions, no downsampling.
- The very first Figgy worker after the fresh build took 1.0 s for its first
  frame (cold driver pipeline cache); later runs of the same condition took
  0.52 s. Treat this first measurement as a cold start.

## Axis-limit edit + redraw (ms)

| Workload | Samples | Figgy 0.4.0 | Figgy 0.1.0 (Oct) | fastplotlib | VisPy | pyqtgraph OpenGL | matplotlib default |
|---|---:|---:|---:|---:|---:|---:|---:|
| Smooth line | 100,000 | 5.41 | 2.74 | 3.15 | 7.51 | 6.43 | 12.20 |
| Smooth line | 1,000,000 | 7.54 | 3.83 | 3.33 | 6.74 | 7.58 | 28.41 |
| Smooth line | 5,000,000 | 23.40 | 10.91 | 12.66 | 7.82 | 13.97 | 97.67 |
| Noisy line | 100,000 | 5.60 | 2.80 | 3.31 | 6.51 | 6.31 | 60.37 |
| Noisy line | 1,000,000 | 11.31 | 5.98 | 5.66 | 7.80 | 7.21 | 107.02 |
| Noisy line | 5,000,000 | 40.16 | 20.12 | 20.98 | 14.28 | 22.66 | 203.01 |
| Scatter | 100,000 | 5.16 | 2.60 | 3.29 | 6.65 | — | 37.54 |
| Scatter | 1,000,000 | 8.04 | 4.14 | 3.99 | 7.62 | — | 279.65 |
| Scatter | 5,000,000 | 22.51 | 10.48 | 12.63 | 13.82 | — | 1339.61 |
| Heatmap | 4,000,000 cells | 10.91 | 3.25 | — | — | — | 115.33 |

![Axis-limit edit comparison rendered with Figgy 0.4.0](results/windows-rtx4070ti-040-gpu-comparison.svg)

Other columns at five million samples (ms):

| Workload | Metric | Figgy 0.4.0 | fastplotlib | VisPy | pyqtgraph OpenGL | matplotlib default |
|---|---|---:|---:|---:|---:|---:|
| Smooth line | First frame | 685.86 | 1123.13 | 932.32 | 540.19 | 300.39 |
| Smooth line | Color edit | 21.12 | 12.25 | 4.98 | 44.97 | 99.68 |
| Noisy line | First frame | 640.64 | 1152.72 | 899.98 | 567.72 | 399.84 |
| Noisy line | Color edit | 36.48 | 20.07 | 11.87 | 54.64 | 202.12 |
| Scatter | First frame | 589.77 | 1210.97 | 1176.85 | — | 1475.24 |
| Scatter | Color edit | 19.11 | 12.46 | 291.07 | — | 1335.33 |

## Figgy 0.3.0 and 0.4.0 on the same PC

Medians of three interleaved rounds; each round is a five-repetition median.
Round-to-round spread was at most 16% for the five-million-sample and
4M-cell rows; 100,000-sample color edits varied by up to 34% between rounds.

| Workload | Samples | Metric | 0.3.0 (ms) | 0.4.0 (ms) | 0.4.0 / 0.3.0 |
|---|---:|---|---:|---:|---:|
| Noisy line | 5,000,000 | Initialize (`subplots`) | 391.7 | 504.2 | 1.29× |
| Noisy line | 5,000,000 | Register and fit | 63.4 | 89.8 | 1.42× |
| Noisy line | 5,000,000 | First draw | 23.0 | 43.0 | 1.87× |
| Noisy line | 5,000,000 | First frame total | 478.6 | 635.7 | 1.33× |
| Noisy line | 5,000,000 | Unchanged redraw | 19.95 | 1.17 | 0.06× |
| Noisy line | 5,000,000 | Axis edit + redraw | 21.0 | 42.6 | 2.02× |
| Noisy line | 5,000,000 | Color edit + redraw | 20.7 | 38.1 | 1.84× |
| Noisy line | 5,000,000 | PNG | 38.6 | 21.3 | 0.55× |
| Smooth line | 5,000,000 | Axis edit + redraw | 12.3 | 24.0 | 1.95× |
| Scatter (noisy) | 5,000,000 | Axis edit + redraw | 12.6 | 23.5 | 1.87× |
| Scatter (noisy) | 5,000,000 | Color edit + redraw | 12.4 | 19.2 | 1.54× |
| Heatmap | 4,000,000 cells | Axis edit + redraw | 3.88 | 10.92 | 2.81× |
| Any | 100,000 | Axis edit + redraw | 2.8–3.2 | 5.2–6.4 | 1.7–2.0× |
| Any | 100,000 | Color edit + redraw | 3.0–3.4 | 2.4–2.8 | 0.8× |
| Any | any | Peak RSS | — | +23 MiB | 1.08–1.12× |

## Where the edit regression comes from

A separate in-process split timed the setter and the following
`render_rgba()` separately (median of 11 edits, after two warm-up renders):

| Workload | Samples | Version | `set_xlim` | render after | `set(color=)` | render after |
|---|---:|---|---:|---:|---:|---:|
| Line | 100,000 | 0.3.0 | 0.19 | 3.16 | 0.45 | 3.15 |
| Line | 100,000 | 0.4.0 | 1.92 | 3.47 | 1.12 | 1.70 |
| Line | 5,000,000 | 0.3.0 | 0.21 | 21.12 | 0.48 | 20.70 |
| Line | 5,000,000 | 0.4.0 | 2.14 | 36.31 | 1.19 | 34.33 |
| Scatter | 5,000,000 | 0.3.0 | 0.19 | 11.01 | 0.46 | 10.85 |
| Scatter | 5,000,000 | 0.4.0 | 2.10 | 19.37 | 1.20 | 17.57 |
| Heatmap | 4,000,000 cells | 0.3.0 | 0.38 | 3.26 | — | — |
| Heatmap | 4,000,000 cells | 0.4.0 | 6.71 | 4.11 | — | — |

Three separate costs:

1. **Setter overhead (Python/native API).** `set_xlim` went from 0.2 ms to
   ~2 ms and `set(color=)` from 0.45 to 1.15 ms, independent of data size.
   This accounts for the whole regression at 100,000 samples.
2. **Per-sample draw cost after an edit is ~1.8× higher.** Subtracting the
   100,000-sample value, a line costs ~6.7 ns/sample after an edit in 0.4.0
   versus ~3.7 ns in 0.3.0; scatter ~3.3 versus ~1.7 ns. Column uploads stay at
   two, so data is not re-uploaded. The macOS campaign saw the same 1.5–1.9×
   with renderer 0.19.x, which points to the renderer's draw path rather than
   the platform.
3. **Heatmap `set_xlim` scales with cell count** (3.1 ms at 100K cells, 6.7 ms
   at 4M) while the render after it barely changed. Some CPU work proportional
   to the image size runs inside the setter.

Color edits at 100,000 samples render faster in 0.4.0 (1.7 vs 3.2 ms),
suggesting partial frame reuse helps when only style changes.

## Update 2026-12-18: renderer 0.19.8 candidate (figgy master `ef1487aa`)

On December 18, before figgy-renderer 0.19.8 was published on crates.io,
we built figgy-python `f0a5f5f` (PR #23) with the same `Cargo.toml` change as
the [macOS check](MACOS_GPU_RESULTS.md): renderer `=0.19.7` / model `=0.13.4`
plus a `[patch.crates-io]` entry for both crates at figgy master
`ef1487aaacb5adb475639cf7701a1e2e3dd6f856` (PRs #693 and #697). Only the two
figgy entries in `Cargo.lock` changed. Same PC, driver, harness and library
versions as above. The other libraries were measured again in the same run;
their line and scatter edit timings stayed within ±10% of both earlier
campaigns, while matplotlib heatmap edits were 5–17% slower than on 12-17.
A one-condition warm-up ran first so the new build's pipeline cache was warm.

### Summary of the update

- **The line and scatter edit regression is gone.** Axis-limit edits at five
  million samples: smooth line 23.4 → 14.1 ms, noisy line 40.2 → 23.2 ms,
  scatter 22.5 → 13.9 ms. Color edits returned to 0.3.0 levels (0.93–0.97×).
- **Against other libraries, Figgy is back near fastplotlib and pyqtgraph
  OpenGL for five-million-sample lines** (noisy: Figgy 23.2, pyqtgraph 24.1,
  fastplotlib 21.7, VisPy 13.1 ms) **and close for scatter** (Figgy 13.9,
  fastplotlib 11.3, VisPy 14.9 ms). It is still 1.1–1.3× slower than the
  October 0.1.0 build on those edits.
- **Heatmaps did not improve.** 4M-cell axis edits stay at 10.9 ms (0.3.0:
  3.9 ms), and the first draw rose from 9.8 to 16.2 ms.
- **`subplots()` is still about 60 ms slower than 0.3.0** (≈435 vs ≈377 ms; the
  0.4.0 build took ≈475 ms). The fixed edit overhead at 100,000 samples
  (≈5.2 vs 3.1 ms) is unchanged from 0.4.0.
- **First pick after a draw is 5× slower than 0.3.0** (36 vs 6.6 ms), as on
  macOS. Repeat picks recovered (0.7 ms; the 0.19.6 build took 19.5 ms).

### Axis-limit edit + redraw across campaigns (ms)

| Workload | Samples | Figgy 0.1.0 (Oct) | Figgy 0.4.0 `cd9ff1a` | Figgy `f0a5f5f`+`ef1487aa` | fastplotlib | VisPy | pyqtgraph OpenGL | matplotlib default |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Smooth line | 100,000 | 2.74 | 5.41 | 5.17 | 3.11 | 6.39 | 6.98 | 12.03 |
| Smooth line | 1,000,000 | 3.83 | 7.54 | 5.94 | 3.43 | 6.65 | 7.03 | 27.61 |
| Smooth line | 5,000,000 | 10.91 | 23.40 | 14.13 | 11.65 | 7.42 | 13.25 | 98.71 |
| Noisy line | 100,000 | 2.80 | 5.60 | 5.40 | 3.10 | 6.35 | 6.37 | 60.20 |
| Noisy line | 1,000,000 | 5.98 | 11.31 | 8.24 | 5.36 | 7.13 | 6.81 | 106.17 |
| Noisy line | 5,000,000 | 20.12 | 40.16 | 23.15 | 21.68 | 13.07 | 24.08 | 201.97 |
| Scatter | 100,000 | 2.60 | 5.16 | 5.27 | 3.09 | 6.24 | — | 37.51 |
| Scatter | 1,000,000 | 4.14 | 8.04 | 6.53 | 3.96 | 7.72 | — | 279.23 |
| Scatter | 5,000,000 | 10.48 | 22.51 | 13.85 | 11.32 | 14.85 | — | 1349.24 |
| Heatmap | 4,000,000 cells | 3.25 | 10.91 | 11.16 | — | — | — | 134.36 |

Other libraries' columns are from this run.

![Axis-limit edit comparison, renderer ef1487aa](results/windows-rtx4070ti-ef1487aa-gpu-comparison.svg)

### Five-million-sample stages, three interleaved rounds (ms)

| Workload | Metric | 0.3.0 | 0.4.0 `cd9ff1a` | `ef1487aa` | vs 0.3.0 | vs 0.4.0 |
|---|---|---:|---:|---:|---:|---:|
| Noisy line | Initialize | 380.4 | 476.4 | 434.7 | 1.14× | 0.91× |
| Noisy line | Register and fit | 63.4 | 88.0 | 61.2 | 0.96× | 0.70× |
| Noisy line | First draw | 22.2 | 40.9 | 28.2 | 1.27× | 0.69× |
| Noisy line | First frame total | 465.5 | 605.1 | 524.2 | 1.13× | 0.87× |
| Noisy line | Axis edit + redraw | 20.7 | 40.5 | 22.9 | 1.11× | 0.56× |
| Noisy line | Color edit + redraw | 20.5 | 37.0 | 19.4 | 0.95× | 0.52× |
| Noisy line | PNG | 38.5 | 21.9 | 21.8 | 0.57× | 0.99× |
| Scatter (noisy) | Axis edit + redraw | 11.9 | 22.1 | 13.8 | 1.16× | 0.62× |
| Scatter (noisy) | Color edit + redraw | 11.5 | 18.0 | 10.6 | 0.93× | 0.59× |
| Heatmap (4M cells) | First draw | 6.7 | 9.8 | 16.2 | 2.42× | 1.66× |
| Heatmap (4M cells) | Axis edit + redraw | 3.9 | 10.9 | 10.9 | 2.81× | 0.99× |
| Any | Peak RSS (MiB) | 267–270 | 290–293 | 279–282 | +12 | −11 |

### Single-line stage check (`renderer_692_check.py`, median of three rounds, ms)

| Stage | 0.3.0 | 0.4.0 `cd9ff1a` | `ef1487aa` |
|---|---:|---:|---:|
| First figure (`subplots()`) | 379.8 | 494.7 | 448.2 |
| y / x column upload | 27.9 / 27.8 | 34.4 / 37.8 | 27.1 / 24.1 |
| `ax.plot` total | 82.3 | 105.2 | 78.8 |
| First draw | 22.2 | 41.4 | 28.0 |
| xlim edit + redraw | 20.7 | 41.8 | 23.8 |
| First pick | 6.7 | 27.3 | 36.1 |
| Repeat pick | 0.4 | 19.5 | 0.7 |

The first 0.3.0 round's first pick took 622 ms (cold pick pipeline) and the
first 0.4.0 round's 140 ms; the medians above exclude neither. `ef1487aa` was
36.1–36.2 ms in all three rounds, so its first-pick cost is not a cold cache.
On this RTX 4070 Ti the first pick costs less than on the M4 (51 ms), but it
is the same deferred ink composite described in the macOS report.

### Why heatmaps are still slower

Profiled with `ef1487aa` against 0.3.0 on the same PC. In-process timings are
medians of 15 calls after a warm-up render.

**Axis-limit edits: the wrapper's settings round trip (0.4.0, not the
renderer).** 0.3.0's `set_xlim` called the native `set_range` once (0.15–0.3
ms). In 0.4.0 it goes through `_matplotlib._limits` → `Axes._set_bounds` →
`Figure.apply_settings` inside `batch_update`. One call reads the whole
settings document four times (`get_settings`, JSON decode or `deepcopy` of
the batch), deep-copies it seven times in total and validates it once in the
native `apply_settings`. A heatmap's document holds one entry per matrix
column (`series[0].render_type.Heatmap.matrix.columns`: 316, 1,000 and 2,000
entries), so each pass grows with the column count:

| Cells | One `deepcopy` | Native `apply_settings` | `set_xlim` 0.3.0 | `set_xlim` `ef1487aa` | Render after it, 0.3.0 → `ef1487aa` |
|---:|---:|---:|---:|---:|---:|
| 99,856 | 0.16 | 0.35 | 0.15 | 3.44 | 3.24 → 3.73 |
| 1,000,000 | 0.24 | 0.63 | 0.20 | 4.38 | 3.62 → 4.01 |
| 4,000,000 | 0.33 | 0.99 | 0.30 | 6.43 | 3.51 → 4.57 |

The same edit through the native `set_range`, which 0.4.0 still exposes, plus
a render took 3.8, 4.5 and 5.5 ms (through `set_xlim`: 6.2, 7.9 and 10.5 ms).
This was only a timing experiment: `set_range` skips the layer targeting,
batch and revision handling the Python path adds, so it is not a drop-in fix.
The render after an edit is also 0.5–1 ms slower than in 0.3.0; that part was
not traced further.

**First draw: a one-time shader compile moved out of `subplots()`.** In a fresh
process the first 4M-cell heatmap draw takes about 15 ms (0.3.0: about 6 ms),
independent of whether a psutil sampler or idle time precedes it. A second
heatmap in the same process draws its first frame in 5.4 ms (0.3.0: 3.9 ms),
and a 16 × 16 heatmap drawn first in a fresh process is just as slow (13.4
ms vs 6.4 ms), so the extra is a per-process cost, not per cell. renderer
#692 (in `ef1487aa`) stopped compiling all nine data shader modules when the
`Renderer` is created; each is now compiled when a pipeline first needs it
(CHANGELOG, *Shader modules*). The field module that heatmaps use is
therefore compiled by the first heatmap draw. `subplots()` got faster by about
the same amount (≈475 → ≈435 ms), and the 4M-cell first frame total is lower
than with the 0.19.6 build (714 vs 773 ms), although still above 0.3.0 (632
ms). The renderer's pipeline contract grew from 116 pipelines / 28 sources
(0.18.1) to 241 / 36 (0.19.x), and its WGSL from 490 KB to 844 KB, which makes
each lazily compiled module larger than in 0.3.0.

**Registration** (`imshow` of 4M cells) is unchanged within noise (252 → 261
ms).

## Reproduce

Run the commands below from the repository root. Use the wrapper revision
`cd9ff1a` for the December 17 build and the benchmark scripts from
`f0a5f5f`. For the December 18 build, use `f0a5f5f` with the renderer patch
described above and a separate virtual environment. Run one warm-up before
measuring that build.

The commands write fresh JSON, CSV and chart files to a temporary directory.
The SVGs in this report show the original runs.
Run [renderer_692_check.py](renderer_692_check.py) in three fresh processes
per build for the single-line stage timings. Pass the build name as its label. For the version tables, repeat the three `compare.py` commands with
`--backends figgy` in each environment, alternating builds for three rounds.
Choose a separate output directory for each build and round.

```powershell
$env:RUSTUP_TOOLCHAIN = '1.99.0'
$out = Join-Path $env:TEMP ("figgyplot-" + [guid]::NewGuid().ToString())
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install ".[desktop,notebook,benchmark,benchmark-gpu,test]"
.\.venv\Scripts\python.exe benchmarks/compare.py --sizes 100000 1000000 5000000 --kinds line --signals smooth noisy --backends figgy matplotlib-default matplotlib-unsimplified pyqtgraph-opengl fastplotlib vispy --repeats 5 --timeout 120 --output "$out/gpu-line.json"
.\.venv\Scripts\python.exe benchmarks/compare.py --sizes 100000 1000000 5000000 --kinds scatter --signals noisy --backends figgy matplotlib-default fastplotlib vispy --repeats 5 --timeout 120 --output "$out/gpu-scatter.json"
.\.venv\Scripts\python.exe benchmarks/compare.py --sizes 100000 1000000 4000000 --kinds heatmap --backends figgy matplotlib-default --repeats 5 --timeout 120 --output "$out/heatmap.json"
.\.venv\Scripts\python.exe benchmarks/plot_results.py "$out/gpu-line.json" "$out/gpu-scatter.json" "$out/heatmap.json" --metric view_change --output "$out/gpu-comparison" --subtitle "Windows 11 / RTX 4070 Ti, axis-limit edit + redraw, 5 repeats, 960 x 600 RGBA"
```
