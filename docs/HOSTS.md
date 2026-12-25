# Native surface / notebook WebGPU hosts

The figgyplot 0.4.2 integration uses `figgy-renderer 0.19.8` and
`figgy-model 0.13.4`. The native extension and bundled WebAssembly
(WASM) use the same renderer and model source files. Figgy provides chart layout, drawing,
hit testing and drag behavior. See the [renderer 0.19 guide](RENDERER_019.md).

## Desktop

`Figure(backend="native")` uploads NumPy columns through the original borrowed
f32/f64 → hi/lo staging path. `NativeFigure` and the desktop host share one
`Arc<Mutex<FigureCore>>`; window views are weak references to that document.
All native Figures in this process now share one GPU instance/adapter,
device/queue, renderer, resident column pool and pipeline/picking resources.
Each Figure owns its chart registration, settings, columns and export target.
Category bars, boxplots and radar charts use the same resident column pool as
line charts. Pie, donut and sunburst figures store slice values in their radial
document. They share the device and queue and use no Cartesian source columns.
Radial windows paint frames to a GPU texture embedded in egui without PNG or
RGBA transfer during redraw.
Cartesian uploads retain no CPU array copy. See [native sharing](NATIVE_SHARING.md)
for ownership, capacity, synchronization and explicit release behavior.

The host uses winit 0.30.13, egui 0.36.2 and wgpu 30. The upstream
[`WindowedRenderer` and winit example](https://github.com/shim9610/figgy/blob/84aa2783caa97d679c72b5c079fb4aea8bf1040e/crates/renderer/examples/winit_simple.rs)
were inspected first. That convenience owner creates a new device and exposes no
constructor for attaching an existing `Renderer`. To preserve resident uploads,
this host creates a surface on the figure's existing instance/adapter and uses
public `ensure_target_format`, `display_config_for_surface`, `prepare` and
`paint_prepared`. Target-format changes rebuild final composition pipelines,
not columns. Each window owns its surface, egui state, views and display-scaled
styles. The chart document/export size stays unchanged by window resize/DPI.

A normal frame prepares and paints the chart plus egui into the swapchain,
submits and presents. It performs no RGBA mapping, PNG encoding, QWebChannel,
JavaScript or image transfer. GPU picking reads a small result on explicit picks.
Image export reads back the raster content.

The chart-centered toolbar uses vector icons with tooltips and leaves properties
hidden until an element is selected.
The contextual panel edits title/axis/legend text, font size/family and color, axes and series
styles, tick-label format/significant digits/font size/family/color, and matrix
color range, logarithmic mapping and palettes. The font entry is a family name,
not a TTF path. Native uses renderer system/registered fonts; a missing family
falls back to the bundled font.
The toolbar offers chrome and series selection, dragging, wheel zoom,
Copy Python and Export. The full JSON settings cover additional renderer fields.
Copy Python exports common Python setters and readable `fig.configure(...)`
patches through the shared Python exporter, preserving advanced settings.
**Export** opens a format and file-path popover. **Advanced settings** opens the
full JSON form.
Opening properties expands a normal window while preserving chart display size
and aspect ratio; maximized/fullscreen windows use an overlay. The document/export
canvas remains unchanged. UI names show labels rather than renderer field keys.

```python
from figgyplot.desktop import poll_events, run_events
window = fig.show(block=False)
# Integrate into a main-thread application loop:
while not window.closed:
    poll_events()
# Or use run_events() to run all current windows until they close.
```

All window creation/event pumping must run on Python's main thread, including
macOS. `show()` runs until **all currently open Figgy windows** close, and returns
a closed handle. `show(block=False)` creates/pumps the initial window and returns;
call `poll_events()` frequently or use `run_events()`. A worker thread cannot own
the winit event loop. Python mutations and Rust frames lock the same core. The GIL
is released during each event-loop pump and native rendering. Operations acquire
the Figure document lock then the global renderer lock; renderer error scopes,
preparation, recording and submission are serialized across Figures. PyO3 mutex
waits use `MutexExt::lock_py_attached` so concurrent callers cannot deadlock the
GIL. The blocking loop
checks Python signals between pumps. Each window can close independently.
`fig.close()` requests window closure, pumps on the main thread, and drops the
figure core and collects its retired chart/columns, retaining the global context.
`WindowHandle.close()` requests closure; event pumping completes it. Closing just
a window retains its Figure data.
The process keeps one reusable main-thread winit loop for close/reopen. These
APIs do not integrate automatically with a foreign Qt/Tk event loop or `%gui qt`.

Native `fig.info` counts `column_uploads`, `rgba_readbacks`, `png_encodes`.
Radial figures report `allocation_mode="bounded"`. Coordinate figures,
including category bars and boxes, report `allocation_mode="resident"`.
These counters and `columns`/`figure_column_bytes` are per Figure. The
`gpu_context_id`, `gpu_sharing="process"`, `active_figures`, `pool_capacity_bytes`
and `pool_used_bytes` describe the shared context. `known_gpu_bytes` includes
shared renderer resources plus this Figure's export target; do not sum it across
Figures as independent VRAM. Window info also exposes context/Figure ids.
`window.info_json()` additionally counts surface frames and reports the last
input-to-submission time. That time ends at CPU queue submission, not monitor
presentation or completed GPU execution. `benchmarks/ui_surface.py` measures
surface submission rate; the existing `compare.py` measures completed RGBA
readback. Do not compare the two as the same FPS metric.

Both native chart families also report `pointer_sequence` and `pointer_input`
for the last cursor-motion or mouse-button event included in a submitted surface frame. The event
records its kind, physical client coordinates, button/state and egui's consumed
flag. These diagnose delivered input independently of chart SSOT or selection;
a surface-frame increment alone does not identify which input was processed.
The UI harness retains bounded before/after input records and timestamps.

## Jupyter

The desktop and browser share the [plotting methods](CHART_TYPES.md#python-constructors-and-host-coverage),
including diagrams, distributions, triangle meshes and 3D views. Both hosts
support click selection, hover, decoration dragging and plot-area handles.
See the [ternary example](CHART_GALLERY.md#run-a-recipe) for the notebook
cells that produce this view.

![Ternary plot and export controls in JupyterLab](images/renderer-019-jupyter-ternary.png)

`backend="auto"` selects `webgpu` inside an IPython kernel and `native` elsewhere.
Use `Figure(backend="webgpu")` explicitly in shared scripts. Its PyO3
`NotebookFigure` constructs only the common renderer's `Chart`/settings model;
it creates no adapter, device or native GPU pool. Initial min/max metadata is
computed while scanning inputs; errorbar endpoint extents and positive bounds
are retained as metadata after upload buffers are released. The renderer's
`Chart.auto_fit_*_extent` helpers own range/tick fitting. The browser Fit action
uses upstream GPU fit. Both paths cover plot/scatter/errorbar/histogram/heatmap/
contour APIs and use zero padding for matrix-only figures, or 5% when other
Cartesian series are present. An explicit `fig.fit(padding=...)` overrides this
binding default.

The browser creates upstream `FiggyChart` on a real WebGPU canvas. Float32 and
float64 NumPy snapshots cross anywidget as binary buffers, then typed arrays
enter wasm-bindgen and upload into a separate browser GPU pool. They are not JSON
number arrays or base64. f64 uses upstream hi/lo registration. Upstream's initial
browser pool is 16 MiB and grows on allocation failure; `pool_bytes` currently
controls only the initial shared native pool. Browser views still have separate
`FiggyChart` devices/pools; this native sharing change does not alter that host.
No automatic stream/downsample/chunk
transition is called by either host.

The kernel, browser JS, WASM linear memory and GPU are different memory domains.
Initial NumPy snapshot, Jupyter comm transfer, WASM input and GPU staging involve
copies. This is **not zero-copy**. The caller still owns its NumPy arrays. The
wrapper's temporary binary snapshots are independent, so later NumPy mutations
do not change the chart. The browser shows `Ready` when its first frame is
complete. The kernel clears the default transfer snapshots and widget buffers
when it receives the browser's acknowledgement. That message can arrive just
after the status changes. To inspect `fig.info["transfer_snapshot_bytes"]`,
call `await fig.sync()` first. With automatic preparation, `savefig_async()`
waits for the view itself, so you can call it directly after display.
JS input buffers then become collectible. Freeing WASM input allocations
does not shrink the WASM linear memory's reserved capacity.
Browser GPU resources remain until the widget view is disposed.
Closing a widget releases its own buffers even if the notebook still references
it. If you cancel before upload or create the Figure with
`retain_notebook_data=True`, displaying the Figure again sends its snapshots
to a new widget. Closing the Figure also releases those snapshots.
The browser font-family entry uses fonts available to the WASM renderer; it
cannot scan the user's system fonts. Without a registered family, renderer
fallback remains in effect. This change adds family editing, not custom-font
upload.

Data topology is sealed once a widget is displayed. Create a new Figure for new
source data. A released model cannot supply columns to a new view after reload.
Use `retain_notebook_data=True` to retain transfer buffers/assets for repeated
views/reload, or recreate and execute the cell. This option applies only to the
notebook backend; native does not retain original arrays. Initialization failure
retains snapshots for retry and reports a visible WebGPU error. Device loss
requires recreating the view/figure, with retained snapshots if desired.

Zoom, GPU picking, drag and style changes use resident browser resources. Pointer
moves update the canvas locally; a settings edit is sent on pointer release,
not each movement. Settings changes send a CAS base revision and sequence, with
one in-flight edit and a latest-edit queue. The kernel validates and acknowledges
the canonical document. Stale browser edits are rejected and the current kernel
state is restored visibly. Python edits push new revisioned settings, with no
column retransmission. Browser validation failures roll settings back through a
revision-checked rejection message. Browser display can be optimistic until ack;
`get_settings()` / `to_code()` read the kernel's last accepted revision.

```python
import figgyplot as fg

fig, ax = fg.subplots(backend="webgpu")
ax.plot([0, 1, 2], [1, 3, 2], id="signal")
display(fig.widget())
```

After editing the chart, run the next cell with the widget still open.

```python
await fig.sync()               # wait for pending browser edits/ack
print(fig.to_code())
await fig.savefig_async("edited.pdf")
```

In the WebGPU toolbar, choose PNG, SVG or PDF and 1×, 2× or 3× beside the
save button. The button label follows the format. Higher scales add raster
detail at the same physical page size in SVG and PDF. See the
[export guide](RENDERER_019.md#png-svg-and-pdf) for raster and vector content.

Synchronous `savefig` and `render_rgba` run on the native host. Use
`await fig.savefig_async(path)` or `await fig.export_async(format)` for
PNG, SVG and PDF through Jupyter WebGPU. The browser acknowledges pending
settings before exporting. Keep a widget view mounted while the request runs.
The default export timeout is 60 seconds. Large series and high-resolution
images can take longer on a software GPU. For example,
`await fig.savefig_async("edited.png", dpi=240, timeout=180)` allows three
minutes for the browser response. Increasing the timeout does not change
the data, image resolution or page size.

Closing a view interrupts requests addressed to that view. Other open views
can still export. After closing the last view, redisplay the figure if you
created it with `retain_notebook_data=True`. Otherwise rerun the creation cell.

WebGPU needs a supported browser and secure origin (HTTPS or localhost), with a
usable GPU driver. No native GPU is required in the remote kernel. Unsupported
WebGPU/initialization failures appear in the output and widget status; they do
not silently switch backend. Explicit `Figure(backend="native").widget(backend="png")`
retains the older kernel PNG editor and is labeled **Kernel PNG fallback**. It
requires a usable kernel GPU and performs image transfers.

## Saved settings compatibility

Native and browser settings migrate schema 1 documents stamped with renderer
0.17.0, 0.18.0 or 0.18.1. Current snapshots use schema 2 and the renderer
stamp `0.19.0` with stable identities and grid metadata. The Python API can
import legacy inline category-bar, box-plot and radar settings into an empty
Figure. See [saved settings and replay](RENDERER_019.md#saved-settings).

## Assets and builds

`python/figgyplot/assets/figgy.js` and `figgy_bg.wasm` are generated from upstream
`crates/web`. `scripts/build-wasm.sh` checks the source pairing, applies the
recorded host patch and rebuilds with the upstream lockfile and wasm-bindgen
0.2.129. The [asset provenance](../python/figgyplot/assets/provenance.json)
records the commit, package sources and asset hashes. Published crate pins
also verify registry checksums against the upstream checkout. Python wheels
ship the generated assets. See [publishing](PUBLISHING.md).

The wheel/sdist include native bindings, local JS/WASM, CSS and font notices.
Anywidget sends the packaged JS text and WASM binary to its frontend; a local blob
module initializes from those bytes. No developer server or external asset CDN
is required. In remote-kernel setups, install Jupyter's widget/anywidget frontend
extension in the server environment too.

Linux software Vulkan + Xvfb/Chromium verification is recorded separately in
`HOST_VALIDATION.md`. Windows RTX 4070 Ti results already in the repository are
**the previous completed RGBA readback measurements**, not validation of these
new hosts. Windows hardware, macOS Metal, physical monitor DPI changes and actual
hardware display/input latency must still be verified there.
