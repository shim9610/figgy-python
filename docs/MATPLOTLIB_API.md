# Matplotlib-shaped plotting API

Figgy implements a plotting subset with Figure, Axes, Axis, Text, Spine,
Legend and Artist handles. It uses NumPy for data and pypdf for the physical
page size of native PDF exports. Tests use Matplotlib as a reference.
Browse the [chart gallery](CHART_GALLERY.md) for data shapes and runnable
recipes or see [how to edit a figure](RENDERER_019.md#work-with-an-editable-figure).

```python
import figgyplot as fg
from figgyplot.ticker import MultipleLocator

fig, ax = fg.subplots(figsize=(7, 4), dpi=120)
line, = ax.plot([0, 1, 2], [2, 1, 4], lw=2, marker="o", label="Signal")
ax.set(title="Measured signal", xlabel="Time (s)", ylabel="Amplitude")
ax.set_xlim(-0.5, 2.5)
ax.xaxis.set_major_locator(MultipleLocator(0.5))
ax.tick_params(direction="out", labelsize=10)
ax.spines["top"].set_visible(False)
ax.grid(True, axis="y", color="gray", alpha=0.3)
legend = ax.legend(loc="upper left", fontsize=10)
ax.title.set_fontweight("bold")
line.set_color("C2")
fig.savefig("signal.png")
```

Font sizes, line widths, tick lengths and line-marker diameters use points.
Scalar **and array** `scatter(s=...)` values are marker areas in points squared.
Previously, array sizes were automatically normalized into a diameter range;
that was inconsistent with Matplotlib. Explicit `size_domain` / `size_range`
select Figgy's optional data-to-size mapping instead.

`scatter(c=...)` accepts a single color, explicit color lists/RGB(A) rows, or
numeric values for a scalar map. Explicit colors do not create a colorbar. CSS
named colors, grayscale strings, `C0` cycle references, short colors and hex
colors (`#RGB`, `#RGBA`, `#RRGGBB`, `#RRGGBBAA`) are
supported. Independent opacity for scalar-mapped points requires renderer
support and raises explicitly; uniform/explicit-color opacity is supported.

`set_title`, `set_xlabel` and `set_ylabel` return editable Text handles. `plot`
returns a list of artists, while `scatter` and `imshow` return one artist.
`ax.lines`, `ax.collections`, `get_legend()` and stable `fig.artist(id)` lookup
edit existing objects without uploading their source columns again.

Each axes lists its own lines and scatter plots, including when you use
`twinx()` or `twiny()`. The main panel's `ax.legend()` combines labelled
series from that panel and its twins. For a separate key on a twin, call
`twin.legend()`. Generated entries follow label changes and new labelled
series. Use `legend.get_texts()[0].set(text="Revenue", color="red")` to
edit a series entry, or `artist.set_label(None)` to remove it. A custom key
set with `legend.content.set(text=...)` keeps its own wording until you
rebuild it with `ax.legend()`.

```python
points = ax.scatter([0, 1], [2, 3], s=[16, 64], c=[10, 20], cmap="viridis")
bar = fig.colorbar(points, ax=ax, label="Temperature")
points.set_cmap("magma")
points.set_clim(5, 25)
bar.ax.tick_params(labelsize=10)

note = ax.text(0.05, 0.95, "Review", transform=ax.transAxes)
note.set_text("Reviewed")
ax.annotate("Peak", xy=(1, 3), xytext=(0.5, 0.8),
            textcoords="axes fraction", arrowprops={"arrowstyle": "->"})
```

`transAxes` and `axes fraction` use a bottom-left origin, as in Matplotlib.
The older Figgy `coords="ratio"` option keeps its top-left origin for existing
scripts. Text layout uses Figgy's renderer; this does not promise identical
font metrics, baseline placement or pixels to Matplotlib. Annotations currently
belong to the parent panel; subplot annotations are rejected.

For a label created with `note = ax.annotate(..., arrowprops={})`, moving
or hiding the label also updates its arrow. Use `note.arrow_patch.remove()`
to keep only the text. Undo restores the link for the original handle.
`note.get_visible()` reports the item's own flag. The separate
`fig.set_annotations_visible(False)` hides the entire layer and preserves
that flag for each item.

## Supported subset and extensions

Use `import figgyplot.pyplot as plt` for stateful calls. `plt.subplot(rows, cols, index)`
selects a grid cell in row-major order, starting at 1. Grid dimensions and
indices accept Python and NumPy integers. `subplots(sharex="none")` keeps
each panel's x limits independent, as does the default `sharex=False`.
`plt.gca()` follows the
active panel or overlay in the figure document. `plt.twinx()` and `plt.twiny()`
make the new axes current. `plt.colorbar()` selects the last
scalar-mapped series on that panel. Pass an artist for an explicit choice.
`plt.xlim()` and `plt.ylim()` read the current range. `plt.xticks(ticks)` and
`plt.yticks(ticks)` set regular major ticks covering that range.
`plt.close("all")` closes the figures created through pyplot.

```python
import figgyplot.pyplot as plt

with plt.figure(backend="native", figsize=(7, 6)) as fig:
    plt.subplot(2, 1, 1)
    plt.errorbar([1, 2, 3], [2, 4, 3], yerr=0.2, fmt="o", alpha=0.8)
    plt.axhline(3, ls="--", color="C1", label="Threshold")
    plt.subplot(2, 1, 2)
    plt.semilogy([1, 2, 3], [1, 10, 100], "C2s--")
    plt.savefig("measurements.pdf", dpi=300, transparent=True)
```

The renderer places reference lines in the parent panel. `axhline()` and
`axvline()` accept `ls` or `linestyle`, `alpha` and an inline `label`.
`errorbar()` draws connected circles by default. Use `fmt="o"` for markers,
`fmt="none"` for only the error strokes, or `fmt="rs--"` for connected red
squares. Explicit colors and sizes take priority over style defaults.

Use `linestyle="dashed"` or `linestyle="--"` for the same stroke. The other
name and symbol pairs are `solid` and `-`, `dotted` and `:`, and `dashdot` and
`-.`. Editor presets such as `ShortDash` and `LongDashDot` also work in Python.
For example, `ax.axvline(2, ls="ShortDash")` keeps that preset in `fig.to_code()`.
Grid and axis strokes are limited to the maximum canvas side of 8192 logical
pixels. This protects the rasterizer from extreme widths in imported settings.
Data-coordinate distances such as the width of a calendar bar keep their own units.

`savefig()` and `savefig_async()` accept file paths or binary streams.
SVG can also go to a text stream. `transparent=True` affects a single export.
`bbox_inches="tight"` issues a warning and keeps the full page. Call
`fig.tight_layout()` to fit the panel decorations before saving.

- The default series color cycle advances across the figure, including across
  subplots. Pass explicit colors such as `color="C0"` to match colors by panel.
- Histogram bars accept `alpha` and `edgecolor`. In `bar()`, `color` applies
  to the whole call and `colors` takes one entry per input series. Category
  and calendar bars require opaque colors. Edit individual bars through
  `ax.chart.cell(category_id, series_id).set_color(...)`. Category `width`
  is a fraction from 0.1 to 0.95. Further series keep the panel's existing
  width and gap unless you supply a new value.
- For regular grid data, use `imshow()` or `contourf()`. `semilogx()`, `semilogy()`
  and `loglog()` accept the same 2D data and styles as `plot()`. Use
  `set_xscale("log")` or `set_yscale("log")` to change an existing axis.
- `ax.plot(x, y, z, marker="D", ls="--", alpha=0.6)` draws a 3D line with
  markers and returns a one-item list. Set `ls="none"` for markers alone.
  3D lines use linear interpolation and do not accept area fills.
- `fig.tight_layout()` measures the current labels and fits the margins inside
  each panel. On a fixed layout, call it after setting the final labels.
  Use `Figure.set_layout(..., gap=...)` to control the grid gutters.
- For horizontal bars with long category names, call `ax.chart.set_plot_bounds()`
  after `ax.barh(...)` to keep fitting that panel as you rename or add categories.
  In a grid, restoring automatic layout on the first panel refits the whole
  document. Do that before placing other panels manually. Other panels can
  keep fitting independently in a fixed document. Dragging the plot, setting
  an axis margin or setting the title band height fixes its placement.
- Value labels can appear inside a tall bar. Hide them with
  `ax.chart.set_value_labels(position="none")`.
- Tuple, partial and descending Cartesian limits are accepted. With
  `sharex` or `sharey`, changing a member's limits also updates the group's
  direction. `twinx()` shares X and keeps its own Y. `twiny()` shares Y and
  keeps its own X. Adding a series to a twin fits its own axis and the
  shared axis, including all linked series. It leaves independent axes
  untouched. Set manual limits after adding the last series that uses
  those axes. To keep existing ticks and direction, pass increasing
  bounds to `set_xlim_without_tick_auto()` or `set_ylim_without_tick_auto()`.
  The axis handles follow the same links. For example, after
  `top = ax.twiny()`, `top.xaxis.set_major_locator(MultipleLocator(50))`
  edits the top axis and `top.yaxis.set_view_interval(10, 40)` updates
  the shared Y range. Use `top.spines["top"]` to style its line.
- Bars, boxes and radar plots expose their numeric limits. For example, use
  `ax.set_ylim(0, 10)` on vertical bars and `ax.set_xlim(0, 10)` on horizontal
  bars. Pie, donut and sunburst charts have no adjustable numeric axes.
- `tick_params` supports direction, lengths, label sizes/colors/font family,
  boundary visibility and grid styling. Regular, zero-aligned ticks are
  supported. Arbitrary positions/labels, tick padding and custom callable
  formatters require renderer capabilities that are not available yet.
- `MultipleLocator` accepts a regular locator's public `tick_values` protocol,
  including Matplotlib's locator. Figgy supplies `AutoLocator`, `AutoMinorLocator`,
  `LogLocator` and `SignificantFormatter` for renderer-supported rules. Explicit
  secondary-boundary locators affect only that boundary. Colorbar locators
  affect the colorbar without changing the main axes or data normalization.
- The renderer shares tick and spine color, width and line style. Spine edits
  therefore affect that boundary's ticks too. `tick_params` rejects a requested
  independent color/width change that would alter a visible spine implicitly.
- Existing lines accept `line.set(marker="s", ms=7)` without recreating or
  reuploading their data. Marker style is stored once a marker exists; latent
  marker sizes before that, and removing markers while retaining their hidden
  style, are outside the supported subset.
- Legends support corner locations, font sizes, family/size in `prop`, frame
  colors/alpha and border padding. Bars, boxes and radar panels support
  corner locations. Radial figures use slice labels.
- `secondary_xaxis` / `secondary_yaxis` expose an existing boundary. Arbitrary
  transformed secondary axes are rejected; use `twinx()` for a separate Y scale.
- `get_position` / `set_position` use normalized **data-area** bounds.
  `get_panel_position` / `set_panel_position` are Figgy extensions for the outer
  panel, including labels and title. Bounded automatic geometry is guarded.
- Title `set_offset`, `set_layout_height`, axis `set_layout_margin`,
  `set_ticklabel_offset`, and legend `set_offset` are named Figgy extensions;
  their lengths use points. `arrow()`'s legacy sizes also use points.

Use the panel's `ax.chart` controls for category bars, boxes and radar plots.
For example, on a category bar chart you can edit the first series and category.

```python
import figgyplot as fg

with fg.Figure(backend="native") as fig:
    ax = fig.axes[0]
    ax.bar(["A", "B", "C"], [4, 7, 5])
    series = next(iter(ax.chart.get_series()))
    category = next(iter(ax.chart.get_categories()))
    ax.chart.set_label_style(fontsize=12)
    ax.chart.set_series(series, color="C2", label="Observed")
    ax.chart.set_category_label(category, "Baseline")
    ax.chart.set_material("paper")
    ax.legend(loc="upper left")
    fig.savefig("observations.png")
```

These setters keep existing values and IDs. `set_label_style` updates axis
labels for coordinate charts. Pie label sizes are converted from points at
the figure DPI and must fit 8–64 logical pixels. The chart title has
independent typography. `set_orientation`, `set_group_width` and
`set_gap` control categorical bars/boxes; `set_slice`, `set_startangle` and
`set_inner_radius` control pies/donuts.

The advanced SSOT methods remain available; they are not required by the common
plotting example above.

## Plot size and computation limits

Both backends validate the following limits in Python. A request outside
these limits raises `ValueError` and leaves the figure unchanged.

| Operation | Limit | How to reduce the work |
| --- | --- | --- |
| Figure creation and resize | 1–8192 logical pixels per dimension, after rounding inches × DPI | Reduce the figure dimensions or DPI. |
| `hist` | 1,000,000 bins, including explicit edges and NumPy estimators | Set a smaller integer `bins` for data with extreme outliers. |
| `hexbin` | 2–8192 cells per dimension and at most 4,194,304 cells in total | Reduce `gridsize`. The grid is dense even when few samples are present. |
| `streamplot` | 4096 seeds, 65,536 potential steps per seed per direction, 250,000 actual steps across all paths | Lower `density`, supply fewer `start_points`, or reduce `maxlength`. Very small grid spacing increases the step count. |

`hexbin(mincnt=...)` accepts a nonnegative integer or `None`.
For `tripcolor`, `tricontour` and `tricontourf`, every triangle must have
finite, nonzero area. Either vertex winding is valid.

## Inspect a figure and edit its panels

| Task | Methods |
| --- | --- |
| Read the visible labels | `ax.get_title()`, `ax.get_xlabel()`, `ax.get_ylabel()`, `ax.get_zlabel()` |
| Inspect the view | `ax.get_xlim()`, `ax.get_ylim()`, `ax.xaxis_inverted()`, `ax.yaxis_inverted()` |
| Read the scale | `ax.get_xscale()`, `ax.get_yscale()`, and `ax.get_zscale()` for a 3D height axis |
| Look up handles | `ax.get_lines()`, `ax.get_xaxis()`, `ax.get_yaxis()`, `fig.artist(series_id)` |
| Check export size | `fig.get_dpi()`, `fig.get_size_inches()`, `fig.get_figwidth()`, `fig.get_figheight()`. Change the document with `fig.set_size_inches(8, 5)`. |
| Change an empty panel | `ax.set_projection("polar")` also accepts `"cartesian"`, `"ternary"`, `"parallel"` and `"3d"`. `ax.clear_polar()` removes the polar settings. Existing series must be compatible with the new axes. |
| Hide a key | `ax.clear_legend()` hides a primary legend and removes a secondary legend. |
| Edit annotations | `ax.activate_annotations()` routes pointer interaction to the document layer. `ax.activate()` returns to the data layer. `fig.clear_annotations()` removes all annotations. |
| Export bytes | Use `fig.to_png()` on the desktop or `await fig.to_png_async(scale=2)` with a mounted notebook widget. |

For example, select a native title by its object ID and read its rectangle in
logical pixels. Selecting an entire series gives no decoration rectangle.
Use `fig.selection_details()` for a picked data point. In a WebGPU widget,
select on the canvas and call `await fig.selection_details_async()`.

```python
import figgyplot as fg

with fg.Figure(backend="native") as fig:
    ax = fig.axes[0]
    ax.plot([0, 1, 2], [1, 0, 1], id="signal")
    ax.set_title("Channel A")
    fig.select_object("chart_title")
    x, y, width, height = fig.selection_bounds()["rect"]
    fig.select_object("signal")
    assert fig.selection_bounds() is None
```

## Editing and Python export

`fig.batch_update()` commits existing style/layout edits as one revision and
rolls back on an error. Nested blocks provide savepoints. Create/upload data
outside this block. Concurrent accepted native edits are detected at commit.

`fig.to_code()` and Copy Python prefer public object calls for Cartesian and
bounded appearance. Replay targets an existing Figure with matching panel
ownership, stable artist IDs, source bindings and DPI. Both forms of
`mode="api"` preserve the destination Figure ID. Replay applies a named
renderer theme before restoring individual color and label edits. Named Figgy
objects cover materials, decorations, palettes, sparse overrides,
fields, vectors, contours, polar projections, annotations and colorbar axes.
The library does not claim full Matplotlib API coverage; exact internal state
that lacks a visual authoring API retains a clearly marked recovery block. Style constants are shortened only
when they round-trip to the same renderer f32 value. Scientific values and arrays
are never rounded by export.

`fig.to_code(mode="exact")` restores accepted appearance settings, including
identities, editor metadata and advanced chart state. Like default replay,
it uses the destination's data. Use `mode="standalone"` to include the data.
`compact=False` expands that form for diagnostics. Exact recovery tests continue
to compare complete SSOT and arrays; public-API tests separately compare actual
Matplotlib properties, current native pixels and future automatic/fixed tick
behavior. Public replay preserves accepted tick spacing and the policy used by
subsequent zooms; it does not re-fit the source layout. `axis.set_tick_auto(True)`
selects future automatic ticks without changing the current spacing, `False`
selects fixed ticks, and `None` removes the explicit policy override.

An explicit colorbar `label=` or `bar.set_label(...)` shows the label by default;
`visible=False` keeps it hidden. The wrapper uses the renderer's text bounds to
reserve space between unpositioned labels and tick text. Explicit label offsets
and layout margins remain available for manual placement. Explicit face colors,
including white, remain part of the accepted document until style reset.

Editor startup is independent of public-code export: an export failure keeps the
chart available and provides a complete exact recovery recipe with its diagnostic.
The PNG editor waits for pending edits to be accepted before copying code.
Independent opposite-axis scales and angle/time tick formats use scoped Axis
setters and SignificantFormatter/TimestampFormatter.

## Complete appearance controls

Features outside Matplotlib's plotting subset have named Figgy objects. They
accept ordinary colors, marker symbols, point sizes and stable IDs. Passing a
renderer `render_type`, `matrix`, `color_map` or style-enum tree is not necessary.
These APIs use the same accepted document edits as the native and notebook UI.

| Object | Controls |
| --- | --- |
| `artist.markers` | Shared marker style, color/size mappings, palettes, individual overrides |
| `artist.errors` | Error strokes/caps, palettes and individual overrides |
| `artist.bins` | Bin fills/outlines, width, gap and individual overrides |
| `artist.vectors` | Stroke, arrowhead, pivot, data/pixel scaling and scalar coloring |
| `artist.contours` | Levels, strokes, per-level colors and inline labels |
| `artist.set_field_fill(...)` | Continuous/banded fields, flat/interpolated shading, opacity |
| `artist.set_grid(...)` | Registered scalar matrix, orientation and center/edge coordinates |
| `artist.legend_label` | One series' legend typography |
| `ax.legend_handle.content` | Custom rich legend keys, including hidden legends |
| `ax.get_overlay(id)` | Existing secondary X or Y axis and its optional independent legend |
| `ax.get_colorbar()` | Shared color scale, placement, outline, NaN color and independent axis |
| `ax.chart` | Materials, camera, labels, series/cell/slice styles and decoration placement |
| `fig.annotation(id)` | Existing text, line, span or arrow, retaining its ID |

```python
from figgyplot import MarkerStyle
import figgyplot as fg

with fg.Figure(backend="native") as fig:
    ax = fig.axes[0]
    points = ax.scatter([1, 2, 3, 4], [1, 3, 2, 4])
    fig.data.add("class_index", [0, 1, 1, 0])
    fig.data.add("temperature", [310, 320, 385, 300])
    fig.data.add("population", [50_000, 200_000, 100_000, 400_000])
    points.markers[2].set(color="red", marker="s", markersize=8)
    points.markers.set_palette([
        MarkerStyle(color="C0", marker="o"),
        MarkerStyle(color="C1", marker="s", fillstyle="none"),
    ], source=fig.data.column("class_index"))
    points.markers.map_color(fig.data.column("temperature"), clim=(250, 400), cmap="magma")
    points.markers.map_size(fig.data.column("population"), domain=(0, 1e6),
                            markersizes=(4, 16), scale="area")
    points.set_fillstyle("none")
    fig.savefig("markers.png")
```

`fig.data.add(name, values)` explicitly registers a new column outside a batch;
`fig.data.column(name)` references an existing column without copying data.
Constructors register their own columns. `artist.data.x`, `.y`, `.values`, `.u`,
`.v`, `.color`, `.size` and the applicable palette-index roles return resident
references. Rebinding a map does not replace scientific coordinates or values.
`fig.data.grid(columns, axis="y", coordinates="centers")` describes matrix
storage; it does not transpose, interpolate or resample the arrays.

Palette slots inherit missing properties. `markers.palette[i].set(...)` edits a
slot; `markers[i].set(...)` edits one point. Error bars have the same interfaces.
`set_overrides([(index, MarkerStyle(...)), ...])` preserves declaration order,
including repeated partial records. `set_palette(None)`, `set_overrides(None)`,
`map_color(None)` and `map_size(None)` explicitly clear those optional policies.
Native precedence remains shared style → palette → scalar mapping → point
override. An explicit point color therefore remains fixed when its colormap
changes. Filled/hollow markers use normal symbols and `fillstyle="full"/"none"`.
Bin overrides use `BinStyle`, with no palette because the renderer has none.

```python
import numpy as np
from figgyplot import ContourLabel
from figgyplot.ticker import SignificantFormatter
import figgyplot as fg

with fg.Figure(backend="native") as fig:
    ax = fig.axes[0]
    z = np.arange(20).reshape(4, 5)
    field = ax.contourf(z, levels=[1, 2, 5])
    field.contours.set_levels([1, 2, 5])
    field.contours.set_style(linewidth=1, linestyle="--", colors=["C0", "C1", "C2"])
    field.contours.set_labels(fontsize=9, formatter=SignificantFormatter(3),
        positions=[ContourLabel(1, x=2, y=3, tangent=(1, 0))],
        spacing=80, background="white", padding=2)
    field.set_field_fill(mode="bands", shading="interpolated", alpha=0.7)
    fig.savefig("contours.png")
```

Contour labels use explicit data positions/tangents; an empty positions list
restores automatic placement. `set_labels(None)` removes the optional label
configuration.

For point vectors, `units="data"` multiplies each component by `scale`.
The anchor can be the arrow's tail, middle or tip. `fit()` includes both
ends in data units. Pixel-scaled vectors and grid vectors fit their anchors.
After Jupyter releases the transfer buffers, a scale or pivot edit can
require a fit on the browser GPU. Await synchronization before reading
limits or saving the edited settings.

```python
import figgyplot as fg

fig, ax = fg.subplots(backend="webgpu")
x, y = [0, 1, 2], [0, 1, 2]
u, v = [1, 2, 3], [3, 2, 1]
arrows = ax.quiver(x, y, u, v, units="data")
display(fig.widget())
```

After the widget is ready, run the edits in a second cell.

```python
arrows.vectors.set(pivot="middle", scale=0.5)
ax.fit(padding=0.05)
await fig.sync()
```

`units="pixels"` uses logical pixels per component unit. Both scales are
multipliers. Matplotlib's `quiver(scale=...)` uses a reciprocal convention.

Polar projection uses `ax.set_polar_options(unit="radians", zero=90,
clockwise=True, interpolation="arc", pieces=8)`; zero/label angles are degrees,
sector endpoints use the selected unit. Unsupported polar plot combinations
remain rejected.

```python
from figgyplot.ticker import SignificantFormatter
import figgyplot as fg

with fg.Figure(backend="native") as fig:
    ax = fig.axes[0]
    image = ax.imshow([[255, 260, 265], [300, 302, 310]])
    fig.colorbar(image)
    bar = ax.get_colorbar()
    bar.set_layout(side="bottom", align="center", fraction=0.8,
                   thickness=12, gap=8, offset=(0, 4))
    bar.set_nan_color("gray")
    bar.set_outline(color="black", linewidth=0.5)
    bar.ax.yaxis.set_major_formatter(SignificantFormatter(4, style="scientific"))
    bar.set_cmap("magma")
    bar.set_clim(250, 400)
    fig.savefig("temperature.png")
```

Both orientations use the same colorbar axis object (`bar.ax.xaxis` aliases
`bar.ax.yaxis`). `ax.add_colorbar(...)` can create a standalone scale.
`ax.clear_colorbar()` deletes a standalone scale and hides one that maps
data values. Hidden scales retain their palette, limits and label. Call
`fig.colorbar(artist)` to show the scale again. Colors and
limits edited through an artist or colorbar share one update path. A combined
palette/domain edit validates the complete domain and fits its label once.
Colorbar `tick_params` uses the same option translator as plot axes; grid options
are rejected because colorbars have no grid, leaving the entire edit unapplied.
`plot(x, y)` and `fill_between(x, y1, y2)` accept Python dates and datetimes,
NumPy `datetime64` arrays, and ISO-8601 dates when passed as x values. These
charts store the dates as UTC seconds and use the timestamp axis.

`TimestampFormatter(unit="ms", timezone=540, pattern="%Y-%m-%d")` formats numeric
Unix timestamps, without converting their data. Degrees/radians are additional
`SignificantFormatter` styles. `Axis.set_scale` and `.line` edit just that
boundary, including independent secondary/colorbar axes.

```python
from figgyplot import TextRun
import figgyplot as fg

with fg.Figure(backend="native") as fig:
    ax = fig.axes[0]
    ax.plot([0, 1, 2, 3], [0, 1, 2, 10])
    note = ax.text(.1, .2, [TextRun("Temperature ", bold=True),
                          TextRun("T", italic=True), TextRun("max", script="sub")],
                   coords="ratio", id="peak-note")
    note.set_bbox(facecolor="#ffffffe6", edgecolor="gray", linewidth=0.5, pad=4)
    arrow = ax.arrow(0, 0, 1, 1, id="peak-arrow")
    arrow.set_endpoints((.2, .2), (3, 10), coords="ratio", endcoords="data")
    arrow.set_style(linestyle="--", head_length=8, head_width=6)
    arrow.set_label("Maximum", fontsize=10)
    fig.savefig("annotations.png")
```

`TextRun` works in titles, axis labels, legend entries and annotations. It also
supports per-span color/size, underline, superscript/subscript and rule marks.
`note.set_multialignment(...)` aligns multiline content. Reference lines expose
`set_value`, `set_style` and `set_label`; spans expose `set_bounds` and fill
`set_style`. Annotation frame padding uses points. Subplot-local annotation
spaces, curved arrows and unsupported transforms remain guarded.

On bar, box and radar panels, `ax.chart.get_style()` reads the first
matching series' appearance. Use `ax.chart.set_style(...)` to apply a change
across the series. The [named handles](RENDERER_019.md#named-category-chart-editing)
let you edit a single series or a bar or box cell. A series reset restores
the renderer defaults. A cell reset restores the series style.

For pie and donut charts, `ax.chart` and the returned artist expose
`get_style()` and `set_style(...)` for radial materials, lighting, camera,
corners and outlines. Use `chart = ax.chart` and `chart.slice(index)` to edit
one slice. `chart.get_slice_count(detail=True)` counts the detail slices.

| Chart | Choices for `ax.chart.set_value_labels(position=...)` |
| --- | --- |
| Bar | `none`, `inside`, `outside`, `auto` |
| Box | `none`, `median`, `median_and_count` |
| Pie | `none`, `inside`, `outside` |
| Radar | `none`, `values`, `emphasized` |

`chart.set_split(index, values, labels=..., colors=..., inner_radius=...)` creates
a pie detail chart whose child values must sum to the parent. Existing detail
slices are edited with `slice(i, detail=True)`. Replay checks the slice count,
split parent and child hierarchy before committing any changes. For example,
with `ax` and `other_ax` on two figures at the same DPI,

```python
import figgyplot as fg

with fg.Figure(backend="native") as fig, fg.Figure(backend="native") as other:
    ax = fig.axes[0]
    other_ax = other.axes[0]
    ax.pie([3, 3], label_format="percent")
    ax.chart.set_split(1, [1, 2], labels=["North", "South"])
    other_ax.pie([1, 4])
    other_ax.chart.set_split(1, [3, 1])
    exec(ax.figure.to_code(), {"fig": other_ax.figure})
    # The detail labels are North and South, with shares of 75% and 25%.
    other.savefig("detail.png")
```

Automatic text follows changes to values, names and formatting. These edits
preserve explicit slice text. A chart-level `reset_style()` returns value
labels to automatic formatting. Replaying appearance restores the source's
choice of automatic or explicit text.

`chart.decoration("title").set_offset((x, y))`, named
axis/value/spoke/slice labels and `chart.set_plot_bounds((left, top, width,
height))` use points; `set_plot_bounds(None)` restores automatic layout.

Exact checkpoint/recovery APIs remain available for identities, interaction
records, diagnostic snapshots and renderer fields outside these visual
controls. They are separate from ordinary chart authoring.
