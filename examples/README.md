# Python examples

Start with [edit_and_reuse.py](edit_and_reuse.py) to edit a chart, copy executable
Python and apply the result to independent datasets. The
[README animation](../README.md) shows the complete workflow, including an actual
VS Code paste and terminal run.

Run commands from the repository root after installing the package:

```bash
python -m pip install .
python examples/edit_and_reuse.py --output output/edit-and-reuse
```

## Chart gallery

[Browse 47 chart examples](../docs/CHART_GALLERY.md) by input type.
Each preview links to its source in [chart_gallery.py](chart_gallery.py).
Pass one method name for interactive editing or `--all` for batch output.

```bash
python examples/chart_gallery.py range_links --show
python examples/chart_gallery.py energy_levels --formats png svg pdf figgy
python examples/chart_gallery.py --all --output output/charts
```

The `figgy` format saves an [editable project with its data](../docs/RENDERER_019.md#share-an-editable-chart-with-its-data).

To refresh the committed gallery after a recipe change, export the affected
PNG with `--output docs/images/charts` and run
`python scripts/update_chart_gallery.py` to refresh the source links.

## Additional examples and styles

[renderer_018.py](renderer_018.py) demonstrates ID-addressed grids, mapped points,
vectors, reference fills, steps, secondary Y, polar/radar and annotations on both
hosts. See the [feature guide](../docs/RENDERER_018_FEATURES.md) for APIs and guards.

Each chart in the preview table has a `make_figure()` entry point and uses synthetic data. Random
examples use a fixed seed. The checked-in images are native renderer exports,
not mockups or upstream Rust screenshots.

| Preview | Python source | What it demonstrates |
| --- | --- | --- |
| [![Pie](../docs/images/gallery/pie-chart.png)](pie_chart.py) | [pie_chart.py](pie_chart.py) | Bounded category values, outside labels and exploded slices |
| [![Donut](../docs/images/gallery/donut-chart.png)](donut_chart.py) | [donut_chart.py](donut_chart.py) | Ceramic, tilt, depth, rounded corners, bevel and shadow |
| [![Wood](../docs/images/gallery/material-wood.png)](material_textures.py) | [material_textures.py](material_textures.py) | Procedural paper/wood/hatch/pearl; choose `--material` |
| [![Sketch](../docs/images/gallery/sketch-style.png)](sketch_style.py) | [sketch_style.py](sketch_style.py) | Warm ivory canvas, deterministic path wobble and bundled Dewdrop Pen handwriting |
| [![Constellation](../docs/images/gallery/constellation-style.png)](constellation_style.py) | [constellation_style.py](constellation_style.py) | Stars at marker-line samples with translucent connections |
| [![Milkyway](../docs/images/gallery/milkyway-style.png)](milkyway_style.py) | [milkyway_style.py](milkyway_style.py) | Line-only star chains and nebula ribbons; scatter is disabled |
| [![Damped signal](../docs/images/gallery/line-signals.png)](line_signals.py) | [line_signals.py](line_signals.py) | 100,000 samples, multiple lines and dashed envelopes |
| [![Point populations](../docs/images/gallery/scatter-clusters.png)](scatter_clusters.py) | [scatter_clusters.py](scatter_clusters.py) | Seeded clouds, transparency and marker shapes |
| [![Parametric curves](../docs/images/gallery/parametric-curves.png)](parametric_curves.py) | [parametric_curves.py](parametric_curves.py) | Parametric X/Y coordinates, palettes and a grid-free view |
| [![Log scales](../docs/images/gallery/log-scales.png)](log_scales.py) | [log_scales.py](log_scales.py) | Positive limits, logarithmic X/Y and line styles |
| [![Lines and markers](../docs/images/gallery/line-markers.png)](line_markers.py) | [line_markers.py](line_markers.py) | Smooth model, connected measurements and legend placement |
| [![Interpolated field](../docs/images/gallery/heatmap-field.png)](heatmap_field.py) | [heatmap_field.py](heatmap_field.py) | Float32 matrix, physical extent, bilinear shading and RdBu |
| [![Correlation matrix](../docs/images/gallery/correlation-matrix.png)](correlation_matrix.py) | [correlation_matrix.py](correlation_matrix.py) | Discrete matrix cells, inverted Y and a shared color range |
| [![Spectrogram](../docs/images/gallery/spectrogram.png)](spectrogram.py) | [spectrogram.py](spectrogram.py) | NumPy windowed FFT and a Magma heatmap; no SciPy required |

Export a single chart:

```bash
python examples/line_signals.py
python examples/heatmap_field.py --output output/field.png
```

Open a native window, edit, then close it to save the current chart:

```bash
python examples/scatter_clusters.py --show
```

The preview-table scripts accept `--output` and `--show`. Their default exports go to
`output/gallery/`. Shared argument handling and title/label setup live in
[_gallery.py](_gallery.py); the chart/data construction is in each linked script.
Gallery examples require NumPy and the installed native package only.

```bash
python examples/donut_chart.py --show
python examples/material_textures.py --material pearl --show
python examples/sketch_style.py
python examples/constellation_style.py
python examples/milkyway_style.py
```

Reproduce the checked-in images and their adapter/hash metadata:

```bash
python scripts/render_gallery.py
# Keep the checked-in gallery intact and export elsewhere:
python scripts/render_gallery.py --output output/gallery
```

The [manifest](../docs/images/gallery/manifest.json) records each source/image
pair, canvas dimensions, GPU adapter and PNG SHA-256. The gallery currently
contains 17 images built from the exposed Python chart/style APIs. It includes
four separate material variants from `material_textures.py`. See the
[chart and style reference](../docs/CHART_TYPES.md) for all constructors and
supported combinations. Pies/donuts, categorical bars, boxplots, histograms and
contours are available in both native windows and Jupyter WebGPU; the gallery
is a selection of examples, not the complete API surface.

## Editing and host examples

| Example | Command | Result |
| --- | --- | --- |
| [Edit and reuse](edit_and_reuse.py) | `python examples/edit_and_reuse.py` | Edit one chart; closing it exports code and opens three styled datasets |
| [Desktop editor](desktop_editor.py) | `python examples/desktop_editor.py` | Open the native editor with an adjusted layout |
| [Multiple windows](multiple_windows.py) | `python examples/multiple_windows.py` | Independent figures on a shared main-thread event loop |
| [Quick start](quickstart.py) | `python examples/quickstart.py` | Write `signal.png`, then open a chart window |
| [Style profiles](style_gallery.py) | `python examples/style_gallery.py --output output/styles` | Fourteen task-specific native renders, tokens, source/contrast manifest and overview sheets (requires Pillow) |
| [Jupyter notebook](interactive.ipynb) | `jupyter lab examples/interactive.ipynb` | Edit in the browser using WASM/WebGPU |
| [Notebook cells](notebook.py) | Run cells in an IPython kernel | Script-form notebook example with async export |

For Jupyter, install `python -m pip install jupyterlab ".[notebook]"`. Native
window creation/event processing belongs on Python's main thread. See the
[desktop guide](../docs/DESKTOP_EDITOR.md), [host guide](../docs/HOSTS.md) and
[demo reproduction](../docs/README_DEMO.md) for controls and lifecycle details.

## Renderer 0.19

[renderer_019.py](renderer_019.py) renders stem, violin, waterfall with
connectors, and RGB images in every installed [renderer theme](../docs/RENDERER_019.md#themes-layout-and-axes).
[renderer_019_editing.py](renderer_019_editing.py) opens or exports one figure
with a zoom inset, a Gantt timeline with progress and dependencies, an energy
level diagram with wavelength labels, and a Feynman diagram.

```bash
python examples/renderer_019.py --output output/themes --formats png svg pdf figgy
python examples/renderer_019_editing.py --formats png svg pdf figgy
python examples/renderer_019_editing.py --show --theme cool-slate
```

The editing example writes `renderer-019-editing.png` under
`output/renderer-019-editing/` by default. With `--show`, edits made in the
native window are saved after it closes.

![Figgy output showing a zoom inset, a Gantt timeline, labelled energy levels and a Feynman diagram](../docs/images/renderer-019-editing.png)

In JupyterLab started from the repository root, use the same figure builder.

```python
from examples.renderer_019_editing import make_figure

fig = make_figure(backend="webgpu")
display(fig.widget())
```

Run the export in a later cell, with the widget still open.

```python
await fig.savefig_async("renderer-019-editing.pdf")
```

See the [API guide](../docs/RENDERER_019.md) for the controls, an offline NIST
CSV recipe and Model Context Protocol (MCP) arguments.
