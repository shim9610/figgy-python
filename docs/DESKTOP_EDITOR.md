# Native desktop editor

The desktop editor uses Rust winit, egui and a wgpu surface. It opens directly
without Qt/PySide6 or a browser. The screenshots below were captured from actual
Linux X11 windows using software Vulkan. Window decorations and fonts vary by
platform; the new host has not yet been verified on Windows/macOS hardware.

winit creates the OS window and handles input. egui draws the toolbar, property
forms and popups inside that window. Figgy owns panel focus and routes visible
objects to their owners. The upstream renderer draws the chart and supplies
layout, hit geometry, GPU picking and drag policies.

| Component | Role |
| --- | --- |
| winit | OS windows, input events and main-thread event loop |
| wgpu | GPU surface, submission and presentation |
| figgy-renderer | Chart model, rendering, picking and drag policies |
| egui | Toolbar, property forms, text fields, buttons and color picker |

For a runnable example, open the [energy-level recipe](CHART_GALLERY.md#hierarchies-and-diagrams)
with `python examples/chart_gallery.py energy_levels --show`. The selected
wavelengths use the colors of the corresponding transitions.

![Energy levels with color-matched wavelength labels in the desktop editor](images/renderer-019-desktop-energy.png)

## Launch

From an existing checkout with an active virtual environment:

```bash
python -m pip install .
python examples/desktop_editor.py
```

For a new Windows PowerShell checkout:

```powershell
git clone https://github.com/shim9610/figgy-python.git
cd figgy-python
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install .
python examples/desktop_editor.py
```

Source builds require Rust 1.99 or later and a system C/C++ toolchain: MSVC Build
Tools on Windows, Xcode Command Line Tools on macOS, or a compiler/linker on
Linux. This checkout includes the [renderer 0.19 integration](RENDERER_019.md).
Compatible prebuilt wheels
do not require Rust. PR CI checks native/Jupyter interaction parity and packaged assets; see
[validation records](HOST_VALIDATION.md) for tested builds.

A minimal script:

```python
import numpy as np
import figgyplot as figgy

x = np.linspace(0, 20, 100_000, dtype=np.float32)
fig, ax = figgy.subplots(backend="native")
ax.plot(x, np.sin(x), label="Signal", id="signal")
ax.set_title("Interactive chart", fontsize=18)
ax.set_xlabel("Time (s)")
ax.set_ylabel("Amplitude")
ax.legend()
try:
    fig.show()
finally:
    fig.close()
```

Explicit `backend="native"` also selects native rendering in IPython/Jupyter.
The window opens on the desktop of the machine running the kernel. To display
inside a browser with a remote kernel, use `backend="webgpu"` and `display(fig)`.

## Draw and edit annotations

Open **Draw** to reveal a tool strip: Text, Arrow, horizontal/vertical lines,
and horizontal/vertical bands. Click with **Text** and type directly on the chart;
double-click existing text to edit it in place. **Enter** applies, **Shift+Enter**
inserts a line break and **Esc** cancels. Clicking outside the input applies a
nonempty draft. Empty or canceled drafts leave the document unchanged. Text
editing does not automatically open Properties; use Properties for detailed
formatting. Editing retains font and color; unchanged leading and trailing characters retain
their character formatting.

Drag to draw the other shapes. A preview follows the pointer without changing
saved settings. Release creates one annotation and opens its Properties. Esc
cancels an unfinished gesture. Switching windows retains the selected tool; an
interrupted drag is canceled. Drawing a zero-length arrow/band creates nothing.
Text drafts stay in the host until confirmation, so typing and cancellation do
not create saved annotations or intermediate document revisions.

![Text input at the annotation position, without opening Properties](images/desktop-editor-inline-text.png)

**Follow data** stores text/arrow anchors in data coordinates so they follow
zooming; otherwise anchors stay at a fraction of the plot area. Numeric lines
and bands always follow their value axis. Unsupported directions are disabled:
bar/box charts have one value axis; pie/donut, radar and polar accept ratio
text/arrows. Upstream annotations currently belong to the first panel. In a
multi-panel document, the drawing palette names the supported chart and disables
drawing elsewhere. Drawing stays inside that panel rather than creating invisible
annotations in another grid cell.

Select an annotation on the canvas or in Objects to edit its content, coordinates,
visibility, colors and size. Arrow forms include head dimensions and stroke;
text supports character formatting and an optional background/border box.
Reference lines and arrows can have labels. Drag existing annotations or their
renderer-provided handles to move/resize them. **Delete annotation** removes the
selected item; Delete/Backspace does the same when the chart has keyboard focus.
These tools and forms are also available in Jupyter WebGPU. Completed edits are
part of the same settings/replay/export document as Python-created annotations.

## Properties and layout

The initial view contains the chart and toolbar, with properties closed. In a
multi-panel figure, click a chart once to select it. A blue outline marks the
whole selected panel, including its title and axes; the status strip names it.
That first click does not move decorations, select data or pan. Subsequent
clicks and drags edit inside that chart. Click another chart to switch; click a
grid gutter or press Esc to leave it. Wheel zoom is inactive until a chart is
selected. Single-panel figures retain immediate interaction.

Click a visible title, axis, legend or series to open its form on the right.
Secondary axes and data automatically select their owning axis, so editing a
secondary series does not require finding its layer in a tree. Only the selected
panel is probed, using renderer hit maps and GPU picks; source arrays stay in
the GPU pool. **Properties** also opens or closes the sidebar. Toolbar icons
have name tooltips.

All visible coordinate layers in that panel participate in input. For example,
while the primary axes are active, click a secondary Y axis to edit its range,
or drag its title directly. Clicking a primary axis routes input back to its
owner. This routing does not require selecting a layer first.

When several nearby series coincide, **Choose what to edit** appears next to the
click. Its rows show the label, color, stable ID and owning chart/axis, including
series that coincide on the same axes. Hover or Up/Down previews a target; click
or Enter selects it. Esc or an outside canvas click cancels without saving the
preview. A plot-area drag still pans. Coincident decorations from different
coordinate layers use the same chooser.

Overlapping chart rectangles are a separate case: choose the chart first and it
keeps ownership of following input. **Switch chart (N)** lets you select another
intersecting chart. Neither operation changes data positions or draw order.
See the [selection design and reference applications](EDITOR_SELECTION_DESIGN.md).

These captures show a secondary-axis title selected by dragging it while the
primary coordinate layer was active. Its Properties form identifies the owning
secondary Y axis; the primary axis range remains unchanged.

![Native direct interaction with an inactive overlay object](images/desktop-editor-overlay-objects.png)

![Jupyter direct interaction with an inactive overlay object](images/jupyter-editor-overlay-objects.png)

For coincident-series selection, see the
[native candidate chooser](images/desktop-editor-overlap-chooser.png) and
[Jupyter candidate chooser](images/jupyter-editor-overlap-chooser.png).

The Properties sidebar starts with an **Objects** tree. Panels contain their
axes, titles, legend, series, secondary Y axes and annotations. Search by a
human label or object ID, expand/collapse branches, then select the object to
edit. The path above the form shows its owner. Clicking an object in the chart
reveals the corresponding tree item; clicking another panel routes subsequent
edits to that panel. Object and layer selection do not use dropdowns.

The same panel/axis interaction is available in Jupyter WebGPU. These actual
host captures show a direct click on the red secondary-axis series in a 2×2 grid:

![Native panel and direct series selection](images/desktop-editor-grid-direct-selection.png)

![Jupyter panel and direct series selection](images/jupyter-editor-grid-direct-selection.png)

Tree arrow keys move focus and expand/collapse branches; Enter selects an
object. Chart arrow keys retain their sample-stepping/decoration-nudge meaning.
Search and branch expansion are view state and do not modify saved settings.

Opening properties expands a normal window horizontally while preserving the
chart's displayed size and aspect ratio. Closing it restores the previous width.
Maximized/fullscreen windows, or windows without enough adjacent space, show
properties as an overlay. Manual window resizing preserves the document aspect
ratio with surrounding space. PNG document dimensions stay unchanged.

![Chart and toolbar](images/desktop-editor-overview.png)

| Control or selected object | Action |
| --- | --- |
| Fit view | Fit axis ranges to current data |
| Show / hide | Toggle chart title, legend and axis titles; restore hidden objects |
| Style | Choose Precise, Sketch, Milkyway or Constellation and edit its parameters; incompatible choices are disabled |
| Select | Select data or decorations; default mode |
| Layout | Move and resize the plot area |
| Properties / Close | Open or close properties |
| Objects tree / search | Navigate panels, axes, series, secondary Y and annotations; select the target and see its ownership path |
| Title, axis title, legend | Visibility, text, font family, size and color; individual legend labels |
| Tick labels | Decimal, scientific or power notation; significant digits; font family, size and color |
| Line series | Color and width |
| Scatter series | Color and marker size |
| Matrix series / colorbar | Shared color limits, linear/log scale, palette, number format and significant digits |
| Box plot value range | Set limits or use the wheel over the plot. Fit restores automatic bounds. |
| Radar value range | Set the radial limits in Properties or with `ax.set_ylim(lo, hi)`. The wheel leaves the range unchanged. |
| Annotation | Visibility, text, anchors/endpoints, line and fill properties |
| Axis | Limits, scale, tick spacing/direction/visibility, number format, significant digits, line width and color |
| Copy Python | Export common setters and readable `fig.configure(...)` patches |
| Export | Choose PNG, SVG or PDF, then set scale and path and select Save image |
| Advanced settings… | Open full settings JSON in a separate OS window; Apply settings commits it |
| Esc, empty-space click or repeated data click | Clear selection |
| Arrow keys | Step samples or histogram bins, switch compatible series, step matrix cells or nudge decorations |
| Shift + arrow keys | Move samples or decorations by ten steps |
| F11 | Toggle fullscreen |

Enabling an empty chart or axis title creates visible default text and opens its
Properties editor. Empty titles appear unchecked even if their visibility flag
was already true. Existing text and rich formatting survive hide/show. This UI
action fits the title band when needed; direct SSOT edits retain explicit layout.

Number format and significant digits (1–15) are available from an axis, its tick
labels, and a colorbar or matrix series in both desktop and Jupyter. Formatting
changes preserve limits and tick spacing. Decimal labels use uniform precision
with enough places to distinguish adjacent ticks; scientific and power notation
help display wide value ranges. Copy Python retains these settings.

Text, numeric and color changes immediately update the Figure. Numeric controls
support dragging and double-click entry. Invalid advanced JSON preserves the
current chart and reports an error in the settings window. Closing that window
leaves the chart open. Relative export paths resolve against the working directory.
Saving replaces existing files. Create parent directories first.

Clicking a title shows its text, font, size and color:

![Title properties](images/desktop-editor-title.png)

Clicking a line exposes its series style. Selected data is highlighted without
reuploading source arrays:

![Series properties](images/desktop-editor-series.png)

Histogram selection shows the bin index, start, end and stored value in
**SELECTED DATA** in both hosts. The value can be a count, weighted total, density
or an explicit stairs height. Left/right moves through vertical bins; up/down
moves through horizontal bins. The perpendicular arrows switch compatible
histogram series; Esc clears the selection. Values come from resident GPU data,
so changing the original NumPy array after upload does not change the readout.

## Zoom, pan and selection

The window displays these instructions above the graph:

- **Ctrl + wheel:** zoom X around the pointer.
- **Shift + wheel:** zoom Y around the pointer.
- **Wheel:** zoom X and Y around the pointer.
- **Drag inside the plot:** pan horizontally and vertically.
- **Drag a title, axis title or legend:** move that element.
- **Layout mode:** move or resize the plot area with the renderer's handles.

Wheel zoom only applies while the pointer is inside the data area. Over titles,
axes, colorbars or canvas margins, Jupyter keeps normal notebook scrolling.
Fit uses zero padding when every series is a heatmap, contour or filled contour,
including combinations of these matrix families. A figure containing a line,
scatter or another Cartesian series uses 5% padding. An explicit argument such
as `fig.fit(padding=0.05)` requests 5% for any of these figures; use `padding=0`
to request a tight fit even with mixed series.

Contours and interpolated fills fit the rendered sample extent. Flat fills fit
the cell edges: edge grids use their supplied boundaries, while center grids
extend by half the outer sample spacing. For a fill combined with contours, Fit
covers both. Both Fit buttons and `fig.fit()` use the same policy, including
after the browser releases its transfer buffers.

Zoom supports linear, logarithmic and inverted axes. Movement and resize support
depend on the selected object's renderer policies. Data selection edits series
appearance; dragging samples does not modify their source values.

Properties show the selected index, X/Y coordinates and heatmap value. Only the
selected samples are read from resident GPU storage; original NumPy arrays are
not retained. These reads use `selection_value_readbacks`, independently of
RGBA/PNG counters. Hidden titles and legends remain accessible from **Show /
hide** and the object's Visible toggle.

## Copy settings into Python

Copy Python exports `ax.set_title(...)`, `ax.set_xlabel(...)`,
`ax.set_ylabel(...)`, ranges and other common setters. Advanced positions and
styles use ordinary Python values in `fig.configure(...)`. Font sizes convert
renderer pixels to Python points at the Figure's DPI.

The export contains settings rather than arrays. Recreate the same ordered
series IDs/kinds and data-column connections at the same DPI before replaying
it. Interactive edits are reflected in the Figure. Styling reuses uploaded data.
See [edit and reuse](README_DEMO.md) for the complete workflow.

## Multiple windows and resource lifetime

Pies and donuts use a dedicated native property form for slice values/colors,
materials, textures, camera tilt and extrusion. They support hover, click/toggle selection, arrow-key navigation, title/label
dragging, plot-area resizing, Copy Python and PNG, SVG or PDF export.
Category bars, boxplots and radar charts use the coordinate editor and can
share a grid with other charts. These gestures also apply
in the Jupyter WebGPU widget, with properties initially hidden until selection. See [chart and style API](CHART_TYPES.md) and the
[gallery recipes](CHART_GALLERY.md) for construction and host coverage.

```python
from figgyplot.desktop import run_events

window = fig.show(block=False)
window2 = fig2.show(block=False)
run_events()  # Process all open Figgy windows on the main thread.
```

Window creation and event processing must run on Python's main thread. Blocking
`show()` returns when all currently open Figgy windows close. Nonblocking
`show(block=False)` requires regular main-thread `poll_events()` calls or
`run_events()`; it does not start a background event loop. Automatic Qt/Tk or
`%gui qt` integration is not provided.

Calling `show()` again creates another view of the same Figure. Independent
Figures can also be displayed together; see
[multiple_windows.py](../examples/multiple_windows.py). Each Figure currently
has one Axes; multi-panel calls such as `subplots(2, 2)` are unsupported.

Native Figures share a GPU device, renderer and column pool. Exceeding the
adapter's storage-buffer limit raises `MemoryError`; there is no automatic
downsampling, streaming transition or eviction. Closing a window retains its
Figure data. `fig.close()` releases that Figure's ownership; after closing all
native Figures, `figgy.release_gpu()` releases the shared context.

## Fonts, preparation and coverage

- Font entries accept installed family names, not file paths. While typing in
  the editor, a missing family falls back to the renderer's bundled font; the
  Python API (`update(..., font=...)`) rejects one with `ValueError` on the
  native backend. Characters the chosen font lacks are drawn per character from
  the bundled font or an installed font that has them; text in other scripts
  still needs such a font, for example `Malgun Gothic` on Windows.
- Property sizes use renderer document units. Python `fontsize`/`linewidth`
  values use points, converted by `dpi / 72`. At 120 DPI, `fontsize=18` appears
  as 30 pixels in properties.
- Heatmap controls edit the document's shared colorbar. Independent per-series
  colorbar controls and a custom colormap UI are not exposed.
- First GPU initialization or new pipelines can take time. Optional
  `fig.prepare()` warms the current process; it does not guarantee persistent
  shader caching or compilation during installation.
- Automated input checks used isolated X11/software Vulkan. Selected GPU value
  reads and native Wayland launch were also checked on Radeon 8060S. Windows,
  macOS and physical monitor DPI transitions need separate host verification.

See [host architecture](HOSTS.md), [native sharing](NATIVE_SHARING.md),
[GPU preparation](PREPARATION.md) and [randomized validation](RANDOMIZED_VALIDATION.md)
for implementation details and test boundaries.

## Axis ticks and character formatting

In an axis property panel, **Axis line**, **Tick marks** and **Tick labels** are
independent controls. Hiding the line keeps ticks if Tick marks is still enabled.
Tick direction supports **Outside**, **Inside**, **Both sides** and **Hidden**.
Tick and label edits also patch the opposite edge when both axes had exactly the
same minimum, maximum, scale and inversion before the edit. Only changed fields
are shared: a font-size change preserves an existing opposite-side color, for
example. Axis-line visibility, titles, margins and offsets remain independent.
Different coordinate systems remain independent; no rounded comparison or
persistent link flag is used. Raw advanced settings preserve exact one-sided edits.
The Jupyter property panel exposes the same fields and directions.

Select characters in a title or axis-title text field, then use **B**, **I**,
**U**, **x²**, **x₂** or **αβ** for bold, italic, underline, superscript,
subscript or the renderer's Latin-to-Greek mapping. With no selected range, the
button applies to the whole text. Superscript and subscript are mutually
exclusive. Existing character formatting survives edits to other characters.
Legend entries also support rich character formatting. Copy Python retains these
rich segments for reuse; it does not flatten them into plain text.

## Axis and color scales

Select an X/Y axis and use **Scale → Linear / Logarithmic (base 10)**.
This edits the selected axis and its opposite when their pre-edit coordinate
settings match, including any fitted positive bounds and derived tick spacing.
Select **Color scale**, its axis, or a heatmap
series to change the color scale independently of X/Y. Color-scale logarithms
change the mapping of data values to colors as well as the colorbar ticks.

Zero or negative samples do not prevent switching to logarithmic display. They
are omitted from the log view; the original data is preserved. If the current
limits cross zero, the scale selector fits the positive data range automatically.
For X and Y data containing zero or negative values and at least two distinct
positive values, this fit adds 5% of the positive log span at each end to
keep endpoint markers visible. Color limits receive no extra padding.
With no positive samples it opens an empty log view from 1 to 10. Existing
positive limits are preserved. The same rule applies to color values and to
Python's `set_xscale("log")` / `set_yscale("log")` helpers. These Python axis
helpers explicitly update both edges of their dimension. For a selected-object
edit with the conditional pairing rule, use `fig.update("axis_bottom",
scale="Logarithmic")`; for exact one-sided settings use `fig.configure(...)`.

Switching scale selects a tick spacing of one decade for logarithmic scales,
or one fifth of the range for linear scales. Direct SSOT range edits still
require positive bounds for a logarithmic axis. Copy Python preserves the
chosen scales. Both desktop and Jupyter expose these controls.

## Shared legend typography and automatic tick spacing

The legend form starts with **All legend entries**: font family, font size and
color. Individual entry text and character formatting follow those common
controls. A common font change preserves superscripts, subscripts and other
character formatting. Native text fields use installed system fallback fonts
for characters missing from the UI font, independently of the chart font.

Wheel zoom recalculates tick spacing by default for the selected panel or
secondary Y axis. Linear axes use the renderer's 1/2/5 spacing rule;
logarithmic axes use whole decades. Panning preserves the current spacing.
In the axis form, **Automatic tick spacing** restores automatic spacing at the
current limits. Entering a numeric major spacing switches that axis to fixed
spacing, which subsequent zooms preserve. Python `configure(...)` and
`update(..., major_spacing=...)` also select fixed spacing; `set_xlim(...)` and
`set_ylim(...)` fit the range and restore automatic spacing for that dimension.
The conditional opposite-edge pairing rule above also applies to edits in the
axis form; raw `configure(...)` patches remain one-sided.

Saved schema-2 settings optionally include `identity.tick_modes`, addressed by
persistent panel or overlay IDs. Panel entries use `bottom_x`, `top_x`, `left_y`
and `right_y`; overlay entries use `y_axis`. Values are `Auto` or `Fixed`, and
an absent entry means `Auto`. Numeric `major_spacing` remains in the renderer
configuration in both modes. Full settings replay and Copy Python retain the
mode along with the displayed spacing. Removing an owner removes its tick
policy; unknown owner IDs and unknown modes are rejected.

The current renderer does not label intermediate log values inside a decade.
Automatic spacing therefore cannot yet add labels such as `2 × 10⁴` and
`5 × 10⁴` when a log view is narrow. This renderer limitation is tracked in
[figgy#42](https://github.com/shim9610/figgy/issues/42).

Members of an explicitly shared X/Y group also share the primary axis's
automatic/fixed tick policy. A numeric spacing edit from any member updates the
shared spacing; enabling automatic spacing from any member restores it for the
group. Opposite-edge styling and secondary Y axes remain locally owned.

## Figure, panel and plot geometry

Use **Layout**, then click a chart. The first click selects its plot area and
opens its resize handles and geometry controls. **Panel geometry** changes the
outer chart rectangle; **Plot area** changes the inner region used by its axes
and data. X/Y/width/height use logical document pixels, independent of window
DPI. Moving plot edges preserves axis ranges and resident data. Bounded charts
show their current measured plot rectangle while automatic, materialize a manual
rectangle on the first edit, and offer **Use automatic plot layout**.

Select the parent panel in **Objects** and press **Plot area → Add inset**.
Select the new inset in **Objects** to adjust its frame and text scaling.
Configure its zoom range on the inset axes. The same controls are available
in Jupyter WebGPU. [Runnable inset and timeline example](../examples/renderer_019_editing.py)

![Plot geometry controls in the actual Jupyter editor](images/layout-plot-controls.png)

Select **Figure** in Objects to change document width/height. Grid documents
reflow their named slots and preserve their row/column weights and gaps. Manual
panel layouts scale their outer rectangles. These are accepted SSOT edits with
Undo/Redo and code replay. Window resizing scales the document view to the
available stage while preserving its aspect ratio. Widen the properties pane by
dragging its separator in native windows or its resize grip in the browser.

Polar and radar charts do not use wheel zoom, including modifier-wheel input.
Change their declared radial ranges explicitly in Properties. Cartesian and
box-plot wheel navigation retain their existing behavior.

Dragging reuses native property descriptions and defers browser property-form
reconstruction until release. Chart edits and their final values still commit;
this is a host UI optimization, not a change to renderer drawing or caches.
Dragging an annotation changes only that annotation's coordinates; other
annotations, series, axes and layout stay unchanged. Renderer redraw policy
remains upstream-owned. The host regression checks dump and compare complete
SSOT snapshots and verify no additional column upload during the gesture.
