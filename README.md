# figgyplot

**Plot with NumPy. Edit directly. Reuse the settings in Python.**

Python plotting powered by the Rust [figgy renderer](https://github.com/shim9610/figgy).
Open a native editor, adjust the view and layout, then copy executable Python
settings into a script or apply them across a batch of datasets.

[Quick start](#quick-start) · [Edit → copy → reuse](#edit-once-reuse-across-datasets) ·
[Gallery](#gallery) · [Jupyter](#jupyter) · [Examples](examples/README.md) ·
[Documentation](docs/README.md)

![Actual native editor: zoom the axes, move an overlapping legend, copy and paste Python, then reuse the layout across three datasets](docs/images/edit-and-reuse.gif)

*100,000 samples per series. Edit the native plot, copy Python, paste into
VS Code and run the same settings on three independent datasets.*
[Exported Python](docs/examples/chart_style.py) · [Run the demo](examples/edit_and_reuse.py) ·
[Recording details](docs/README_DEMO.md)

## Gallery

[Browse 47 plotting methods](docs/CHART_GALLERY.md) with data shapes, full-size images and
links to the Python code. Choose a preview below to open its section.

<table width="100%">
  <tr>
    <td width="33%" align="center">
      <strong>Timeline dependencies</strong><br>
      <a href="docs/CHART_GALLERY.md#intervals-and-finance"><img src="docs/images/charts/range_links.png" alt="Four project stages linked by dependencies" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Raincloud</strong><br>
      <a href="docs/CHART_GALLERY.md#categories-and-distributions"><img src="docs/images/charts/raincloud.png" alt="Observed processing times beside their densities" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Streamlines</strong><br>
      <a href="docs/CHART_GALLERY.md#fields-and-flow"><img src="docs/images/charts/streamplot.png" alt="Flow through a two-dimensional periodic field" width="100%"></a>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <strong>Triangulated surface</strong><br>
      <a href="docs/CHART_GALLERY.md#meshes-and-3d"><img src="docs/images/charts/plot_trisurf.png" alt="Two-source potential above a triangular mesh" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Energy levels</strong><br>
      <a href="docs/CHART_GALLERY.md#hierarchies-and-diagrams"><img src="docs/images/charts/energy_levels.png" alt="Transitions with color-matched wavelength labels" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Feynman diagram</strong><br>
      <a href="docs/CHART_GALLERY.md#hierarchies-and-diagrams"><img src="docs/images/charts/feynman.png" alt="An electron and a positron annihilate into a muon pair" width="100%"></a>
    </td>
  </tr>
</table>

All examples use synthetic data and show actual native Figgy output.
Run a recipe from the repository root after installation. Add `--show` to edit
it before saving. The other previews below link directly to their scripts.

```sh
python examples/chart_gallery.py energy_levels --formats png svg pdf
```

**Scientific plots**

<table width="100%">
  <tr>
    <td width="33%" align="center">
      <strong>Signals and references</strong><br>
      <a href="examples/line_signals.py"><img src="docs/images/gallery/line-signals.png" alt="Damped oscillation and reference envelopes" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Populations and markers</strong><br>
      <a href="examples/scatter_clusters.py"><img src="docs/images/gallery/scatter-clusters.png" alt="Three synthetic scatter populations" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Interpolated heatmap</strong><br>
      <a href="examples/heatmap_field.py"><img src="docs/images/gallery/heatmap-field.png" alt="Signed interference field" width="100%"></a>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <strong>Logarithmic axes</strong><br>
      <a href="examples/log_scales.py"><img src="docs/images/gallery/log-scales.png" alt="Power laws on logarithmic X and Y axes" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Correlation matrix</strong><br>
      <a href="examples/correlation_matrix.py"><img src="docs/images/gallery/correlation-matrix.png" alt="Twelve-channel correlation matrix" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Spectrogram</strong><br>
      <a href="examples/spectrogram.py"><img src="docs/images/gallery/spectrogram.png" alt="NumPy short-time spectrum of a chirp" width="100%"></a>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <strong>Parametric curves</strong><br>
      <a href="examples/parametric_curves.py"><img src="docs/images/gallery/parametric-curves.png" alt="Layered parametric traces" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Lines and measurements</strong><br>
      <a href="examples/line_markers.py"><img src="docs/images/gallery/line-markers.png" alt="Model curve and measured markers" width="100%"></a>
    </td>
    <td width="33%"></td>
  </tr>
</table>

**Draw styles**

<table width="100%">
  <tr>
    <td width="33%" align="center">
      <strong>Sketch / handwriting</strong><br>
      <a href="examples/sketch_style.py"><img src="docs/images/gallery/sketch-style.png" alt="Hand-drawn curves and Comic Neue lettering on warm ivory paper" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Constellation</strong><br>
      <a href="examples/constellation_style.py"><img src="docs/images/gallery/constellation-style.png" alt="Stars at source samples joined by lines" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Milkyway / lines only</strong><br>
      <a href="examples/milkyway_style.py"><img src="docs/images/gallery/milkyway-style.png" alt="Line-only star chains and nebula ribbons" width="100%"></a>
    </td>
  </tr>
</table>

**Pies, donuts and procedural materials**

<table width="100%">
  <tr>
    <td width="33%" align="center">
      <strong>Pie</strong><br>
      <a href="examples/pie_chart.py"><img src="docs/images/gallery/pie-chart.png" alt="Pie with labeled and exploded slices" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Raised ceramic donut</strong><br>
      <a href="examples/donut_chart.py"><img src="docs/images/gallery/donut-chart.png" alt="Raised ceramic donut with rounded corners" width="100%"></a>
    </td>
    <td width="33%" align="center">
      <strong>Procedural materials</strong><br>
      <a href="docs/images/gallery/material-paper.png">Paper</a> ·
      <a href="docs/images/gallery/material-wood.png">Wood</a> ·
      <a href="docs/images/gallery/material-hatch.png">Hatch</a> ·
      <a href="docs/images/gallery/material-pearl.png">Pearl</a><br><br>
      <a href="examples/material_textures.py">Python recipes</a> ·
      <a href="docs/CHART_TYPES.md">Material API</a>
    </td>
  </tr>
</table>

```bash
python examples/heatmap_field.py                  # Export output/gallery/heatmap-field.png
python examples/scatter_clusters.py --show        # Edit, then save when the window closes
python examples/donut_chart.py --show             # Edit slices, camera and material
python examples/material_textures.py --material pearl
python scripts/render_gallery.py                 # Reproduce all 17 gallery images
```

[Example index and commands](examples/README.md) ·
[Rendering provenance](docs/images/gallery/manifest.json).
[Chart and style API](docs/CHART_TYPES.md) documents every exposed constructor,
host coverage, materials and draw modes, including the line-only Milkyway restriction.

## What you can do

- **Edit the plot you are looking at.** Zoom each axis around the pointer, pan the
  view, drag the legend or titles, and adjust text, colors, line widths and ranges.
- **Keep the result as code.** Copy Python produces familiar calls such as
  `ax.set_title(...)` and `ax.set_xlim(...)`, plus readable patches for advanced
  layout and styling. Save the chart as PNG, SVG or PDF. SVG and PDF embed the
  chart's data as raster images and draw axes and text glyph outlines as vectors.
  Increase raster resolution with `fig.savefig("chart.pdf", scale=2)` or
  `fig.savefig("chart.pdf", dpi=300)` while keeping the page size.
  Use `transparent=True` on `savefig()` or `savefig_async()` for a transparent
  background without changing the open figure.
- **Reuse a layout across datasets.** Apply the exported code to figures with
  matching series IDs and DPI. Their data stays independent.
- **Work in separate windows or Jupyter.** Native figures share a GPU context;
  Jupyter renders through WASM/WebGPU in the browser.

## Install

These examples use **figgyplot 0.4.1** and Figgy renderer **0.19.8**.
For an existing installation, run `python -m pip install --upgrade figgyplot`.
See [Moving from 0.3.0 to 0.4.1](docs/README.md#moving-from-030-to-041)
for panel layout, editing and reuse of older settings.

Install from **PyPI** with **Python 3.8–3.15**:

```bash
python -m pip install figgyplot
# Interactive Jupyter editor:
python -m pip install 'figgyplot[notebook]'
```

A compatible Windows, macOS or Linux wheel needs no Rust compiler and includes
the notebook JS/WASM assets. TestPyPI is used to verify upcoming releases;
[the publishing guide](docs/PUBLISHING.md) documents that developer workflow.

Alternatively, install from source with **Python 3.8–3.15**, **Rust 1.99+**,
a system C/C++ toolchain and an available graphics driver:

```bash
git clone https://github.com/shim9610/figgy-python.git
cd figgy-python
python -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install .
```

On Windows, activate with `.venv\Scripts\Activate.ps1` and use MSVC C++ Build
Tools. On macOS, use Xcode Command Line Tools. Native desktop rendering uses
wgpu (Vulkan on Linux, DX12 on Windows, Metal on macOS); Metal support is
experimental. The native editor does not require Qt or PySide6.

Linux X11 windows additionally need the system keyboard libraries
`libxkbcommon0` and `libxkbcommon-x11-0` (Debian/Ubuntu package names), plus the
window system and GPU driver. Minimal/headless Linux images may omit these
libraries even when offscreen rendering works.

The distribution/import name is **figgyplot**, independent of the unrelated
`figgy` package on PyPI. The repository name remains `figgy-python`.
[Platform/Python coverage and release status](docs/DISTRIBUTION.md) distinguish
configured wheels from executed verification. Wheel CI remains manual only.

Contributions follow the [contributing guide](CONTRIBUTING.md) and
[code of conduct](CODE_OF_CONDUCT.md). For private vulnerability reports, see
[the security policy](SECURITY.md). [Repository setup and PR CI rollout](docs/REPOSITORY_SETUP.md)
describe the prepared security workflows and main-branch check names.

For a source checkout, add notebook support with
`python -m pip install ".[notebook]"`. The WASM assets are included in the package; normal installation does not require a WASM build.

## Quick start

```python
import numpy as np
import figgyplot as fg

x = np.linspace(0, 20, 100_000, dtype=np.float32)
fig, ax = fg.subplots(backend="native", figsize=(8, 5), dpi=120)
ax.plot(x, np.sin(x), color="#2467ad", label="Signal", id="signal")
ax.set_title("Interactive signal", fontsize=18)
ax.set_xlabel("Time (s)")
ax.set_ylabel("Amplitude")
ax.legend()

try:
    fig.show()                  # Edit the chart; close the window to continue.
    fig.savefig("edited.png")  # Saves the edited figure, without the editor UI.
finally:
    fig.close()
```

Use `import figgyplot.pyplot as plt` for the stateful plotting subset, including
`plt.plot()`, `plt.loglog()`, `plt.subplot()`, `plt.colorbar()`, `plt.savefig()`
and `plt.close("all")`. See the [supported subset](docs/MATPLOTLIB_API.md).

For a shared-X comparison, construct both panels in one Figure:

```python
import numpy as np
import figgyplot as fg

x = np.linspace(0, 20, 100_000, dtype=np.float32)
fig, axes = fg.subplots(2, 1, sharex=True, backend="native")
try:
    axes[0].plot(x, np.sin(x), label="Signal")
    axes[1].plot(x, np.cos(x), label="Reference")
    axes[1].set_xlabel("Time (s)")
    axes[0].legend(loc="upper left")
    fig.savefig("comparison.png")
finally:
    fig.close()
```

A [named grid](docs/RENDERER_019.md#work-with-an-editable-figure) can mix
Cartesian, categorical, box-plot and radar panels. Pie, donut and sunburst
charts each need a separate figure. See the [capability matrix](docs/RENDERER_018_FEATURES.md#construction-and-capability-matrix)
for restrictions when the first panel is polar.

| Native editor input | Action |
| --- | --- |
| Ctrl + wheel | Zoom X around the pointer |
| Shift + wheel | Zoom Y around the pointer |
| Wheel | Zoom X and Y around the pointer |
| Drag inside the plot | Pan the view |
| Drag a title or legend | Move that element |
| Click an element | Open its properties |
| Undo / Redo; Ctrl/Cmd + Z / Shift + Z | Restore a committed chart edit |
| Show / hide | Toggle titles and legend, including hidden elements |
| Esc / arrow keys | Clear / move the current selection |

Layout mode moves or resizes the plot area. The properties panel keeps the chart
size and aspect ratio; it overlays the chart in maximized/full-screen windows.

Select **Figure** in the object tree for named-grid placement, spacing and
**Reset edits**. Reset restores the initially presented document and can itself
be undone. Contextual controls and the same Python command API are described
in [Editor commands and history](docs/EDITOR_COMMANDS.md).

## Edit once, reuse across datasets

For an optional multi-Figure agent review workflow, use
[`figgyplot.review.Session`](docs/REVIEW_MODE.md) and the
[review controller example](examples/review_workflow.py). Review comments are
separate from chart annotations. Approval checkpoints exact SSOT edits and binary
source data before closing the view; the complete next round is published after
source execution and rendering validation. The ordinary editor needs no session.

Run the example shown in the GIF:

```bash
python examples/edit_and_reuse.py --output output/edit-and-reuse
```

1. The automatic upper-right legend covers the late response peak. Use Ctrl/Shift
   + wheel to adjust the axes, widen the left margin in Layout mode, position the
   Y-axis title and drag the legend into the empty upper-left corner.
2. **Copy Python** puts the edited settings on the clipboard. It includes axis
   ranges, text, visibility, legend position and series styling.
3. Close the first window. The example saves `chart_style.py`, applies it to three
   different datasets, writes three PNGs and opens the resulting figures.

The exported code uses setters for common properties:

```python
ax = fig.axes[0]
ax.set_title("Response / Run 01", fontsize=18)
ax.set_xlabel("Time (s)", fontsize=11)
ax.set_ylabel("Amplitude", fontsize=11)
ax.set_xlim(2.5, 17.5)
ax.set_ylim(0.0, 2.7)
# The complete export also preserves legend placement and advanced styling.
```

`fig.to_code()` and both editors' **Copy Python** prefer public Figure, Axes,
Axis and Artist setters for Cartesian appearance. The code targets matching
panels and source columns, retaining the destination Figure identity. Renderer
features without public setters remain in an explicit advanced block. Common bounded appearance uses named `ax.chart` controls.

Use `fig.to_code(mode="exact")` to restore the source identities, tick
policies, rich text and advanced layout on matching data. Both modes keep the
destination's values, including pie slices and their children. They restore
settings without uploading resident arrays again. Use `compact=False` to
expand the diagnostic form. See the
[Matplotlib-shaped API, scoped appearance controls and supported subset](docs/MATPLOTLIB_API.md) for object
handles, units, coordinate conventions and explicit limitations.

Ranges, ticks and titles:

- Property-panel edits and `fig.update("axis_bottom", major_spacing=2)` share
  changed fields with the opposite axis when the pair had exactly equal `min`,
  `max`, `scale` and `inverted` values before the edit. The same rule applies in
  either direction to bottom/top and left/right, including `tick_labels_*` edits.
  For example, `fig.update("tick_labels_right", format="Scientific",
  significant_digits=4)` changes only those label fields on a matching left/right
  pair. Unedited differences in fonts, colors or tick settings remain intact.
  Axis-line visibility, titles, margins and offsets remain independent. Different
  coordinate ranges/scales remain independent too; comparison uses exact values
  without rounding. Use the raw SSOT APIs below for a deliberate one-sided edit.
- `ax.set_xlim(a, b)` / `set_ylim` set the range and derive readable ticks for it.
  To keep tick spacing you chose explicitly, use `ax.set_xlim_without_tick_auto(a, b)`
  / `set_ylim_without_tick_auto`. These change only the paired axes' SSOT bounds;
  they do not create a persistent range lock. Plot-creation helpers fit the data
  again when adding a series, and `fig.fit()` explicitly fits all axes. Apply
  manual ranges after adding the series when they should be the final view.
- `fig.fit()` and both UI Fit buttons use zero padding for figures containing
  only heatmaps, contours or filled contours, including combinations. Mixing in
  lines, scatter or other Cartesian series uses 5%. Explicit padding overrides
  either default: `fig.fit(padding=0.05)` adds 5%, while `fig.fit(padding=0)` fits
  tightly to the rendered data extent.
- For a one-sided range edit that preserves ticks and formatting, use the
  existing boundary's public Axis handle:

  ```python
  ax.secondary_xaxis("bottom").xaxis.set_view_interval(20.0, 80.0)
  ```

  This leaves the top axis untouched. `get_settings`, `configure` and
  `apply_settings` remain advanced APIs for exact document state. In contrast,
  `set_xlim` / `set_ylim` choose ticks and label formatting, `fit` also derives
  bounds from data, and title helpers can enlarge the title band. Direct SSOT
  edits do not run these adjustments. Rendering still validates settings and
  applies safety limits; visible tick positions and label counts depend on range.
- A tick setting the renderer cannot draw as written is replaced: a spacing that
  would draw thousands of ticks falls back to automatic spacing, and `minor_count`
  is capped at 99. Each change is reported once as a `fg.RenderWarning` by the next
  native PNG/RGBA render (`render_rgba`, `to_png`, `savefig`, the PNG widget). Desktop
  windows and the browser (webgpu) backend do not report it.
- `ax.set_title("Line 1\nLine 2", multialignment="center")` aligns the
  lines of multi-line text (`left`, `center`, `right`); a title taller than its band
  grows the band instead of being clipped. Unicode super/subscripts such as `10⁻³`
  are drawn as super/subscript text.
- Bounded chart titles accept up to 512 rich characters / eight lines. The rich
  title holds the full wording; the legacy `title` field is a single-line,
  160-character compatibility fallback. Category labels and category/value axis
  names remain single-line. Axis names set before `bar`/`barh`/`boxplot`/`bxp`
  construction survive; explicit constructor axis names, including `""`, win.
- `ax.legend(loc="upper left")` places a Cartesian legend; the four supported
  locations are upper/lower left/right. `fig.update("legend", corner="TopLeft")`
  edits placement without rebuilding labels. Bars, boxes and radar charts also
  accept corner locations. Pie, donut and sunburst charts use slice labels.
- `ax.invert_xaxis()` / `ax.invert_yaxis()` toggle Cartesian direction while
  keeping increasing limits and existing ticks. On `twinx`, Y inversion affects
  only that secondary axis. Use `fig.update("axis_bottom", major_spacing=2)` for
  regular ticks; arbitrary `set_xticks`/`set_yticks` positions are not provided.
- `font=` must name an installed family or `"Liberation Sans"` (or `""` for the
  default); an unknown name raises `ValueError` on the native backend. The browser
  backend cannot see installed fonts and draws an unknown family with the bundled font.
  Characters a font lacks are drawn from another available font (natively including
  installed fonts).

To reuse the saved code yourself, from the repository root:

```python
from pathlib import Path
from examples.edit_and_reuse import make_figure

style_code = Path("output/edit-and-reuse/chart_style.py").read_text()
for run in range(3):
    with make_figure(run) as fig:
        exec(style_code, {"fig": fig})
        fig.axes[0].set_title(f"Response / Run {run + 1:02d}")
        fig.savefig(f"run-{run + 1:02d}.png")
```

You can also obtain the code directly with `edited_fig.to_code()`. Recreate
the plotted series with the same IDs, kinds and DPI before applying it.
Override axis ranges and titles afterward if the new data needs different
values. To include the plotted data, save a `.figgy` project or use
`edited_fig.to_code(mode="standalone")`. For a displayed WebGPU figure, use
`await edited_fig.to_code_async(mode="standalone")`. The [API guide](docs/MATPLOTLIB_API.md#complete-appearance-controls)
covers palettes, vectors, contours, annotations, colorbars and bounded materials.

## Multiple windows

Open each figure without blocking, then run the shared event loop:

```python
from figgyplot.desktop import run_events

fig.show(block=False)
fig2.show(block=False)
run_events()
```

Each window can close independently. Run window creation and event processing on
the Python main thread. For an external main-thread loop, call
`fg.desktop.poll_events()` regularly. See the complete
[multiple-window example](examples/multiple_windows.py).

## Reusable style tokens

Save a style from one chart and apply it to a second dataset. The destination
keeps its own axis ranges and labels.

```python
import figgyplot as fg

fig, ax = fg.subplots()
ax.plot([0, 1, 2], [2, 4, 3])
other, dest = fg.subplots()
dest.plot([0, 1, 2], [20, 15, 30])
fig.apply_style("paper")
style = fig.extract_style()
style.save("my-style.json")
other.apply_style(fg.StyleToken.load("my-style.json"), size_scale=1.25)
```

Declare defaults once for new figures. Each figure remembers its style when
you add data later. Explicit plot arguments take precedence.

```python
import figgyplot as fg

time = [0, 2, 4, 6, 8, 10]
latency = [80, 85, 126, 164, 157, 93]
fg.use_style("dashboard.operations")
fig, ax = fg.subplots()
ax.plot(time, latency, style_key="service-a", label="Service A")
ax.plot([0, 10], [150, 150], style_key="warning", label="Supplied limit")

with fg.style_context("publication.nature"):
    paper, paper_ax = fg.subplots(figsize=(89 / 25.4, 62 / 25.4), dpi=300)
paper_ax.errorbar(time, latency, yerr=5)
fg.use_style(None)
```

Twenty presets include fourteen task profiles for publication, measurement,
print, teaching, presentations and seven dashboard purposes. Screen profiles
offer light/dark and compact/comfortable variants. See the
[catalog with actual renders](docs/STYLE_PROFILES.md) and
[style token guide](docs/STYLE_TOKENS.md). Scale and wording changes require
explicit opt-in; declarations are local to the current execution context.

## Jupyter

```bash
python -m pip install jupyterlab ".[notebook]"
jupyter lab examples/interactive.ipynb
```

```python
import numpy as np
import figgyplot as fg

fig, ax = fg.subplots(backend="webgpu")
x = np.linspace(0, 20, 100_000, dtype=np.float32)
ax.plot(x, np.sin(x), id="signal", label="Signal")
ax.set_title("Edit in the browser")
ax.legend()
display(fig)
```

The browser owns rendering and interaction after the initial data transfer; a
GPU in the notebook kernel is not required. WebGPU needs a supported browser and
HTTPS or localhost. `backend="auto"` chooses WebGPU in an IPython kernel and
native rendering elsewhere.

Wait for pending browser edits before reading or exporting the Python state:

```python
await fig.sync()
code = fig.to_code()
await fig.savefig_async("edited.png", dpi=240, timeout=180)
```

The default timeout is 60 seconds. The example allows three minutes for
high-resolution output on software GPUs. The Jupyter toolbar groups the
save button, format and resolution scale.
Create all series before displaying the widget. Browser export is asynchronous;
there is no silent fallback when WebGPU is unavailable. An explicit kernel PNG
fallback is available when a native kernel GPU exists. See
[notebook and host details](docs/HOSTS.md).

## Examples

See the [complete example index](examples/README.md) for gallery recipes,
commands and expected outputs.

| Example | Purpose |
| --- | --- |
| [edit_and_reuse.py](examples/edit_and_reuse.py) | Edit one chart, export Python, apply it to three datasets |
| [desktop_editor.py](examples/desktop_editor.py) | Open a native editor with an adjusted example layout |
| [multiple_windows.py](examples/multiple_windows.py) | Edit independent figures in separate windows |
| [quickstart.py](examples/quickstart.py) | Plot and export a PNG |
| [interactive.ipynb](examples/interactive.ipynb) | Edit a signal and a level diagram, export print files and save an editable project in Jupyter |
| [chart_gallery.py](examples/chart_gallery.py) | Run one of the [47 examples](docs/CHART_GALLERY.md) or export them all |
| [renderer_019.py](examples/renderer_019.py) | Compare all built-in themes on four charts, including a waterfall |
| [renderer_019_editing.py](examples/renderer_019_editing.py) | Edit a Gantt chart, zoom inset, energy levels and Feynman diagram |

## Scope and performance

The Python API includes line and scatter plots, statistical and field plots,
Gantt charts, 3D meshes, energy levels and Feynman diagrams. Named grids can
combine Cartesian, categorical, box-plot and radar panels. Pie, donut and
sunburst charts use a dedicated Figure. Native desktop and Jupyter WebGPU offer
chart editing and PNG, SVG and PDF export. The [renderer 0.19 guide](docs/RENDERER_019.md)
lists constructors, layout controls and export behavior.

Cartesian plots support Precise, Sketch, Constellation and Milkyway draw modes.
Milkyway accepts line-only series. Constellation uses marker lines so stars
remain at source samples. Pie and donut properties include material, camera
tilt, extrusion, rounded corners, textures and slice appearance.

`figsize` is in inches; `fontsize`, `linewidth` and `markersize` use points.
Native Cartesian arrays are uploaded to a resident GPU column pool and reused during edits.
Source-array mutations do not change the figure after upload. There is no
automatic downsampling or streaming fallback; exceeding a device’s allocation
limit raises an error. `fig.close()` releases a figure’s resources;
`fg.release_gpu()` releases the shared native context after all figures close.

See the measured [Linux / Radeon 8060S results](benchmarks/LINUX_GPU_RESULTS.md)
and [Windows results](benchmarks/WINDOWS_GPU_RESULTS.md), including methodology,
first-frame cost and limitations. RGBA readback timings and surface submission
rates are reported separately; they are not monitor FPS measurements.

## Renderer and documentation

The native extension pins **figgy-renderer 0.19.8** and
**figgy-model 0.13.4** from crates.io. The packaged browser kernel is built
from the renderer release revision and includes the same model sources. The [integration guide](docs/RENDERER_019.md)
records the pin and rebuild command. Rust owns layout, rendering, picking and
drag behavior. This repository provides the Python and NumPy API, desktop host,
Jupyter widget, and Python settings export.

- [Renderer 0.19 API](docs/RENDERER_019.md) — charts, editing, export and local MCP tools
- [Share an editable chart with its data](docs/RENDERER_019.md#share-an-editable-chart-with-its-data)
- [Desktop editor guide](docs/DESKTOP_EDITOR.md) — controls and screenshots
- [Documentation index](docs/README.md) — user guides and validation reports
- [Chart and style API](docs/CHART_TYPES.md) — chart constructors, materials and draw modes
- [Host architecture](docs/HOSTS.md) — native and notebook integration
- [GPU preparation](docs/PREPARATION.md) — explicit first-use preparation
- [Native resource sharing](docs/NATIVE_SHARING.md) — ownership and memory limits
- [Validation records](docs/HOST_VALIDATION.md) — tested environments and coverage
- [Demo reproduction](docs/README_DEMO.md) — recording and batch verification

Licensed under [MIT](LICENSE-MIT) OR [Apache-2.0](LICENSE-APACHE). Bundled assets retain their respective
licenses; see [third-party notices](THIRD_PARTY_NOTICES.md).
