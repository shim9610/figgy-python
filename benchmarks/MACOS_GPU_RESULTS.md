# macOS Apple M4 benchmarks

2026-12-17 (Asia/Seoul). First macOS/Metal hardware campaign. It measures the
`figgyplot 0.4.0` candidate at
[`b756066`](https://github.com/shim9610/figgy-python/commit/b756066ca5ea63967409bb9f2be29633f1689ba3)
(PR #23 head) against fastplotlib, VisPy, pyqtgraph OpenGL and matplotlib with
the existing [`compare.py`](compare.py) harness. The same Mac also ran the
published `figgyplot 0.3.0` wheel so version changes can be separated from
hardware and operating-system differences.

## Summary

- **Figgy 0.4.0 reuses an unchanged frame.** A repeated `render_rgba()` without
  edits takes about 0.6 ms at every size, and `to_png()` drops to 3–8 ms at five
  million samples. The other libraries draw again on every call, so the
  "repeated" column no longer compares equal work. This report uses the
  **axis-limit edit + redraw** timing as the comparable number, because every
  backend must draw new pixels for it.
- **At five million samples, Figgy edits are slower than the other GPU paths.**
  Axis-limit edits took 65 ms (smooth line), 114 ms (noisy line) and 84 ms
  (scatter). fastplotlib took 47, 57 and 41 ms; VisPy took 7, 11 and 40 ms;
  pyqtgraph OpenGL took 12 and 11 ms for lines. Figgy remained 1.5–4.3× faster
  than default matplotlib, and 2.3–5.8× faster for heatmap axis edits.
- **0.4.0 is slower than 0.3.0 on the same Mac.** In three interleaved rounds,
  0.4.0 needed 1.9–2.0× the first-frame time and 1.5–1.9× the edit time of 0.3.0
  at one and five million samples. Initialization without data also doubled
  (17 → 36 ms). The spread between rounds was at most 6.4%.

## Environment and method

- Mac mini (Mac16,10), Apple M4: 4 performance + 6 efficiency cores, 10-core
  GPU, 16 GB unified memory. macOS 27.2.1, AC power, default energy settings.
- Python 3.12.16 (Homebrew), NumPy 2.5.5, matplotlib 3.11.2, fastplotlib 0.7.0 /
  pygfx 0.17.0 / wgpu-py 0.33.0, VisPy 0.17.0, pyqtgraph 0.14.0 /
  PySide6 6.12.1 / PyOpenGL 4.0.0.
- figgyplot 0.4.0 built from source at `b756066` with Rust 1.99.1;
  figgyplot 0.3.0 from the PyPI macOS arm64 wheel in a separate virtual
  environment. Both used the same harness files, which are identical on `main`.
- Figgy and fastplotlib use wgpu on **Metal**. VisPy and pyqtgraph use Apple's
  **OpenGL 2.1 Metal** compatibility context. matplotlib uses Agg on the CPU.
- Harness conditions are unchanged from the [Windows](WINDOWS_GPU_RESULTS.md)
  and [Linux](LINUX_GPU_RESULTS.md) campaigns: independent process per
  condition, identical float64 inputs and noise seed, completed 960×600 RGBA
  readback, medians of five repetitions, 2.5 px lines, 5 px scatter markers, no
  downsampling. Anti-aliasing and axis layout still differ between libraries.
- Plot viewports matched the Figgy reference rectangle (115, 62, 815, 453); the
  pyqtgraph viewport differed by 0.5 px. Every successful worker verified
  visible data after edits and a red color edit outside the timed interval.
- Peak RSS includes inputs, libraries and drivers. On unified memory it does
  not separate GPU allocations.

## Axis-limit edit + redraw (ms)

| Workload | Samples | Figgy 0.4.0 | fastplotlib | VisPy | pyqtgraph OpenGL | matplotlib default |
|---|---:|---:|---:|---:|---:|---:|
| Smooth line | 100,000 | 6.06 | 2.65 | 3.46 | 8.12 | 6.44 |
| Smooth line | 1,000,000 | 15.51 | 7.27 | 4.22 | 8.57 | 22.97 |
| Smooth line | 5,000,000 | 65.41 | 46.57 | 7.06 | 12.30 | 97.22 |
| Noisy line | 100,000 | 5.59 | 2.66 | 4.27 | 12.50 | 48.00 |
| Noisy line | 1,000,000 | 24.80 | 13.32 | 5.70 | 9.92 | 87.93 |
| Noisy line | 5,000,000 | 114.19 | 57.46 | 10.94 | 11.14 | 180.08 |
| Scatter | 100,000 | 5.14 | 2.69 | 4.26 | — | 11.91 |
| Scatter | 1,000,000 | 20.44 | 10.33 | 11.29 | — | 77.22 |
| Scatter | 5,000,000 | 84.17 | 40.81 | 40.34 | — | 365.45 |

![GPU library comparison rendered with Figgy](results/macos-m4-gpu-comparison.svg)

The chart plots the same axis-limit edit timing. It was rendered with Figgy
0.4.0 through `plot_results.py --metric view_change`; the SVG embeds PNG.

## Figgy 0.3.0 and 0.4.0 on the same Mac

Three interleaved rounds ran 0.3.0 and then 0.4.0 for noisy lines and scatter
at one and five million samples. Each value is the median of the three rounds;
every round already reports a five-repetition median.

| Workload | Samples | Metric | 0.3.0 (ms) | 0.4.0 (ms) | 0.4.0 / 0.3.0 |
|---|---:|---|---:|---:|---:|
| Noisy line | 1,000,000 | Initialize | 17.0 | 36.1 | 2.12× |
| Noisy line | 1,000,000 | Register and fit | 11.1 | 20.0 | 1.81× |
| Noisy line | 1,000,000 | First draw | 57.4 | 109.7 | 1.91× |
| Noisy line | 1,000,000 | First frame total | 85.7 | 165.6 | 1.93× |
| Noisy line | 1,000,000 | Unchanged redraw | 12.2 | 0.6 | 0.05× |
| Noisy line | 1,000,000 | Axis edit + redraw | 12.9 | 22.2 | 1.72× |
| Noisy line | 1,000,000 | Color edit + redraw | 12.9 | 20.1 | 1.56× |
| Noisy line | 1,000,000 | PNG | 17.0 | 5.4 | 0.32× |
| Noisy line | 5,000,000 | Initialize | 16.9 | 35.9 | 2.12× |
| Noisy line | 5,000,000 | Register and fit | 40.8 | 68.7 | 1.68× |
| Noisy line | 5,000,000 | First draw | 384.1 | 784.7 | 2.04× |
| Noisy line | 5,000,000 | First frame total | 442.0 | 890.6 | 2.01× |
| Noisy line | 5,000,000 | Unchanged redraw | 63.0 | 0.6 | 0.01× |
| Noisy line | 5,000,000 | Axis edit + redraw | 63.2 | 117.5 | 1.86× |
| Noisy line | 5,000,000 | Color edit + redraw | 66.1 | 112.7 | 1.71× |
| Noisy line | 5,000,000 | PNG | 68.9 | 5.3 | 0.08× |
| Scatter | 1,000,000 | Initialize | 17.1 | 36.1 | 2.11× |
| Scatter | 1,000,000 | Register and fit | 10.8 | 20.2 | 1.87× |
| Scatter | 1,000,000 | First draw | 34.0 | 60.8 | 1.79× |
| Scatter | 1,000,000 | First frame total | 62.1 | 116.8 | 1.88× |
| Scatter | 1,000,000 | Unchanged redraw | 10.7 | 0.6 | 0.05× |
| Scatter | 1,000,000 | Axis edit + redraw | 11.7 | 19.3 | 1.65× |
| Scatter | 1,000,000 | Color edit + redraw | 11.8 | 17.3 | 1.47× |
| Scatter | 1,000,000 | PNG | 18.4 | 8.3 | 0.45× |
| Scatter | 5,000,000 | Initialize | 17.1 | 36.3 | 2.12× |
| Scatter | 5,000,000 | Register and fit | 40.6 | 68.4 | 1.68× |
| Scatter | 5,000,000 | First draw | 209.6 | 427.8 | 2.04× |
| Scatter | 5,000,000 | First frame total | 267.1 | 534.5 | 2.00× |
| Scatter | 5,000,000 | Unchanged redraw | 51.1 | 0.6 | 0.01× |
| Scatter | 5,000,000 | Axis edit + redraw | 52.8 | 84.6 | 1.60× |
| Scatter | 5,000,000 | Color edit + redraw | 51.9 | 82.2 | 1.58× |
| Scatter | 5,000,000 | PNG | 57.8 | 7.7 | 0.13× |

All stages that draw or prepare the chart roughly doubled, including
`subplots()` before any data is registered. Edits that redraw took 1.5–1.9× as
long. Unchanged redraws and PNG encoding became much faster because 0.4.0 reuses
the previous frame. Column uploads stayed at two for lines and scatter in both
versions, so the regression is not caused by re-uploading data.

The full single-run comparison, including smooth lines and heatmaps:

| Workload | Samples | First frame 0.3.0 → 0.4.0 (ms) | Axis edit 0.3.0 → 0.4.0 (ms) | Unchanged redraw 0.3.0 → 0.4.0 (ms) |
|---|---:|---:|---:|---:|
| line smooth | 100,000 | 259.7 → 56.6 | 2.8 → 6.1 | 2.3 → 0.6 |
| line smooth | 1,000,000 | 65.9 → 136.6 | 9.5 → 15.5 | 8.9 → 0.6 |
| line smooth | 5,000,000 | 339.6 → 702.5 | 41.0 → 65.4 | 49.0 → 0.6 |
| line noisy | 100,000 | 52.5 → 57.9 | 4.3 → 5.6 | 2.9 → 1.0 |
| line noisy | 1,000,000 | 85.0 → 171.8 | 12.6 → 24.8 | 12.1 → 0.6 |
| line noisy | 5,000,000 | 444.4 → 902.8 | 64.2 → 114.2 | 62.9 → 0.7 |
| scatter noisy | 100,000 | 28.5 → 142.6 | 2.6 → 5.1 | 2.8 → 0.8 |
| scatter noisy | 1,000,000 | 59.6 → 122.1 | 11.5 → 20.4 | 10.8 → 0.6 |
| scatter noisy | 5,000,000 | 268.3 → 538.6 | 52.1 → 84.2 | 52.2 → 0.7 |
| heatmap smooth | 99,856 | 127.1 → 188.5 | 2.6 → 4.9 | 1.5 → 1.1 |
| heatmap smooth | 1,000,000 | 86.0 → 113.2 | 2.2 → 5.9 | 1.1 → 0.7 |
| heatmap smooth | 4,000,000 | 194.9 → 240.5 | 2.7 → 7.8 | 1.3 → 0.9 |

The 100,000-sample rows include the first GPU initialization of each campaign
and vary more between runs; use the repeated one- and five-million-sample table
for version comparisons.

## Interpretation

- Comparing across reports, the M4 integrated GPU is closer to the Linux
  Radeon 8060S than to the Windows RTX 4070 Ti. fastplotlib's five-million-point
  smooth-line edit was 46.6 ms here, 43.2 ms on Linux and 12.7 ms on Windows.
  Figgy's comparable edit was 65.4 ms here and 36.2 ms for Figgy 0.2 on Linux.
  Hardware, operating system and Figgy version all differ between those reports.
- The same-Mac comparison isolates the version change: under identical hardware
  and harness, 0.4.0 doubles first-frame time and adds 45–90% to redraw edits.
- VisPy and pyqtgraph stay nearly flat with sample count for lines on Metal's
  OpenGL layer. Both upload float32 coordinates; Figgy uses float64 hi/lo
  coordinates and shader anti-aliasing, so it does more work per sample.
- Frame reuse makes Figgy's unchanged redraw and PNG export fast. The harness
  docstring still says no Figgy screenshot-cache hits are used; that statement
  no longer describes 0.4.0, and the repeated-redraw column should not be read
  as a draw-speed comparison for this version.

## Suggested follow-up

1. Profile why 0.4.0 doubles `subplots()` and first-draw time on Metal. The
   doubling of data-free initialization suggests an additional surface, layer
   or pipeline setup per Figure rather than per-sample cost.
2. Profile edit redraws at one and five million samples, where 0.4.0 is
   1.6–1.9× slower than 0.3.0.
3. Repeat the same-version comparison on the Windows and Linux machines to
   check whether the regression is Metal-specific.
4. Decide how `compare.py` should report frame reuse, for example a separate
   forced-redraw metric, so later campaigns stay comparable.

## All measurements

| Workload | Signal | Samples | Backend | Status | First frame (ms) | Repeated (ms) | Axis edit (ms) | Color edit (ms) | PNG (ms) | Peak RSS (MiB) |
|---|---|---:|---|---|---:|---:|---:|---:|---:|---:|
| line | smooth | 100,000 | figgy | ok | 56.65 | 0.62 | 6.06 | 3.33 | 4.64 | 96.5 |
| line | smooth | 100,000 | matplotlib-default | ok | 17.39 | 6.68 | 6.44 | 6.41 | 15.16 | 77.8 |
| line | smooth | 100,000 | matplotlib-unsimplified | ok | 21.41 | 10.71 | 10.56 | 10.30 | 19.31 | 80.3 |
| line | smooth | 100,000 | pyqtgraph-opengl | ok | 241.26 | 7.78 | 8.12 | 8.49 | 11.49 | 230.5 |
| line | smooth | 100,000 | fastplotlib | ok | 567.76 | 2.57 | 2.65 | 2.45 | 9.95 | 163.0 |
| line | smooth | 100,000 | vispy | ok | 369.70 | 2.16 | 3.46 | 2.15 | 8.94 | 195.0 |
| line | smooth | 1,000,000 | figgy | ok | 136.58 | 0.64 | 15.51 | 16.40 | 3.36 | 126.2 |
| line | smooth | 1,000,000 | matplotlib-default | ok | 44.75 | 23.56 | 22.97 | 22.91 | 31.88 | 143.8 |
| line | smooth | 1,000,000 | matplotlib-unsimplified | ok | 82.84 | 60.08 | 59.57 | 59.12 | 69.02 | 145.7 |
| line | smooth | 1,000,000 | pyqtgraph-opengl | ok | 263.74 | 5.79 | 8.57 | 10.35 | 12.00 | 265.9 |
| line | smooth | 1,000,000 | fastplotlib | ok | 590.87 | 7.10 | 7.27 | 7.00 | 14.90 | 240.9 |
| line | smooth | 1,000,000 | vispy | ok | 372.64 | 3.06 | 4.22 | 2.76 | 9.57 | 250.6 |
| line | smooth | 5,000,000 | figgy | ok | 702.45 | 0.63 | 65.41 | 62.21 | 3.55 | 265.1 |
| line | smooth | 5,000,000 | matplotlib-default | ok | 167.10 | 95.81 | 97.22 | 95.76 | 102.98 | 446.1 |
| line | smooth | 5,000,000 | matplotlib-unsimplified | ok | 372.52 | 296.05 | 292.57 | 292.29 | 301.13 | 444.3 |
| line | smooth | 5,000,000 | pyqtgraph-opengl | ok | 266.28 | 6.19 | 12.30 | 14.80 | 13.36 | 423.1 |
| line | smooth | 5,000,000 | fastplotlib | ok | 908.19 | 46.41 | 46.57 | 44.98 | 52.63 | 632.8 |
| line | smooth | 5,000,000 | vispy | ok | 391.80 | 5.36 | 7.06 | 5.56 | 12.26 | 468.2 |
| line | noisy | 100,000 | figgy | ok | 57.90 | 0.96 | 5.59 | 3.10 | 5.69 | 101.7 |
| line | noisy | 100,000 | matplotlib-default | ok | 58.43 | 45.63 | 48.00 | 47.60 | 55.84 | 126.8 |
| line | noisy | 100,000 | matplotlib-unsimplified | ok | 118.65 | 104.53 | 104.44 | 103.41 | 110.80 | 164.0 |
| line | noisy | 100,000 | pyqtgraph-opengl | ok | 251.57 | 9.86 | 12.50 | 6.29 | 21.60 | 234.2 |
| line | noisy | 100,000 | fastplotlib | ok | 569.27 | 4.10 | 2.66 | 2.39 | 9.74 | 164.9 |
| line | noisy | 100,000 | vispy | ok | 357.50 | 2.66 | 4.27 | 2.48 | 8.42 | 196.8 |
| line | noisy | 1,000,000 | figgy | ok | 171.81 | 0.61 | 24.80 | 22.48 | 5.47 | 131.2 |
| line | noisy | 1,000,000 | matplotlib-default | ok | 107.03 | 83.40 | 87.93 | 87.46 | 95.82 | 217.2 |
| line | noisy | 1,000,000 | matplotlib-unsimplified | ok | 1135.58 | 1074.60 | 1079.65 | 1068.59 | 1080.64 | 949.1 |
| line | noisy | 1,000,000 | pyqtgraph-opengl | ok | 271.43 | 9.72 | 9.92 | 5.79 | 12.45 | 269.5 |
| line | noisy | 1,000,000 | fastplotlib | ok | 614.97 | 13.22 | 13.32 | 13.08 | 20.89 | 243.3 |
| line | noisy | 1,000,000 | vispy | ok | 377.44 | 3.97 | 5.70 | 4.16 | 9.88 | 243.2 |
| line | noisy | 5,000,000 | figgy | ok | 902.76 | 0.65 | 114.19 | 107.96 | 5.41 | 270.1 |
| line | noisy | 5,000,000 | matplotlib-default | ok | 247.38 | 174.81 | 180.08 | 179.49 | 185.75 | 491.0 |
| line | noisy | 5,000,000 | matplotlib-unsimplified | error | — | — | — | — | — | — |
| line | noisy | 5,000,000 | pyqtgraph-opengl | ok | 283.26 | 7.10 | 11.14 | 15.71 | 14.62 | 426.9 |
| line | noisy | 5,000,000 | fastplotlib | ok | 1013.54 | 57.11 | 57.46 | 58.63 | 81.23 | 628.6 |
| line | noisy | 5,000,000 | vispy | ok | 401.62 | 7.97 | 10.94 | 10.26 | 15.66 | 460.4 |
| scatter | noisy | 100,000 | figgy | ok | 142.65 | 0.81 | 5.14 | 3.04 | 10.11 | 101.9 |
| scatter | noisy | 100,000 | matplotlib-default | ok | 22.95 | 12.17 | 11.91 | 11.63 | 20.11 | 80.6 |
| scatter | noisy | 100,000 | fastplotlib | ok | 671.03 | 4.13 | 2.69 | 2.40 | 10.74 | 165.7 |
| scatter | noisy | 100,000 | vispy | ok | 471.77 | 3.32 | 4.26 | 4.51 | 15.32 | 217.9 |
| scatter | noisy | 1,000,000 | figgy | ok | 122.08 | 0.58 | 20.44 | 18.18 | 8.73 | 130.8 |
| scatter | noisy | 1,000,000 | matplotlib-default | ok | 97.58 | 77.55 | 77.22 | 76.74 | 84.99 | 146.4 |
| scatter | noisy | 1,000,000 | fastplotlib | ok | 597.49 | 10.12 | 10.33 | 10.08 | 18.24 | 249.8 |
| scatter | noisy | 1,000,000 | vispy | ok | 414.89 | 8.49 | 11.29 | 28.27 | 23.85 | 431.5 |
| scatter | noisy | 5,000,000 | figgy | ok | 538.62 | 0.66 | 84.17 | 83.49 | 8.02 | 270.0 |
| scatter | noisy | 5,000,000 | matplotlib-default | ok | 421.87 | 367.55 | 365.45 | 363.04 | 372.78 | 452.9 |
| scatter | noisy | 5,000,000 | fastplotlib | ok | 862.56 | 39.13 | 40.81 | 40.34 | 48.67 | 628.6 |
| scatter | noisy | 5,000,000 | vispy | ok | 669.07 | 40.33 | 40.34 | 137.85 | 48.20 | 1431.2 |
| heatmap | smooth | 99,856 | figgy | ok | 188.51 | 1.07 | 4.87 | — | 18.61 | 136.5 |
| heatmap | smooth | 99,856 | matplotlib-default | ok | 28.21 | 11.78 | 11.29 | — | 23.93 | 105.0 |
| heatmap | smooth | 1,000,000 | figgy | ok | 113.18 | 0.72 | 5.95 | — | 47.93 | 152.2 |
| heatmap | smooth | 1,000,000 | matplotlib-default | ok | 40.10 | 19.76 | 19.24 | — | 39.84 | 200.0 |
| heatmap | smooth | 4,000,000 | figgy | ok | 240.49 | 0.93 | 7.77 | — | 47.08 | 190.9 |
| heatmap | smooth | 4,000,000 | matplotlib-default | ok | 82.02 | 45.02 | 44.85 | — | 65.04 | 504.2 |

ok 53 of 54

Of 54 conditions, 53 succeeded, one errored and none timed out.

- `matplotlib-unsimplified / line / noisy / 5,000,000`: Agg `OverflowError`
  ("Exceeded cell block limit"), as in the Windows campaign. The message is
  retained in JSON.

## Reproduce

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install ".[benchmark,benchmark-gpu]"
.venv/bin/python benchmarks/compare.py --sizes 100000 1000000 5000000 --kinds line --signals smooth noisy --backends figgy matplotlib-default matplotlib-unsimplified pyqtgraph-opengl fastplotlib vispy --repeats 5 --timeout 120 --output benchmarks/results/macos-m4-gpu-line.json
.venv/bin/python benchmarks/compare.py --sizes 100000 1000000 5000000 --kinds scatter --signals noisy --backends figgy matplotlib-default fastplotlib vispy --repeats 5 --timeout 120 --output benchmarks/results/macos-m4-gpu-scatter.json
.venv/bin/python benchmarks/compare.py --sizes 100000 1000000 4000000 --kinds heatmap --backends figgy matplotlib-default --repeats 5 --timeout 120 --output benchmarks/results/macos-m4-heatmap.json
.venv/bin/python benchmarks/plot_results.py benchmarks/results/macos-m4-gpu-line.json benchmarks/results/macos-m4-gpu-scatter.json benchmarks/results/macos-m4-heatmap.json --metric view_change --output benchmarks/results/macos-m4-gpu-comparison --subtitle "macOS 27.2 / Apple M4 (Mac mini), Metal + OpenGL 2.1, axis-limit edit + redraw, 5 repeats, 960 x 600 RGBA"
```

For the version comparison, install `figgyplot==0.3.0` in a second virtual
environment with `matplotlib psutil pillow`, then run the Figgy-only commands
recorded in the [environment record](results/macos-m4-environment.json).

[Line JSON](results/macos-m4-gpu-line.json) ·
[Scatter JSON](results/macos-m4-gpu-scatter.json) ·
[Heatmap JSON](results/macos-m4-heatmap.json) ·
[0.3.0 JSON](results/macos-m4-figgy030-line-scatter.json) ·
[Version repeats](results/macos-m4-figgy-version-repeats.json) ·
[Environment](results/macos-m4-environment.json) ·
[Chart rendering record](results/macos-m4-gpu-comparison.rendering.json)
