# Documentation

## Moving from 0.3.0 to 0.4.2

The 0.4 series uses Figgy renderer 0.19.8 for the native editor and the
Jupyter widget. Both edit the same document structure. The 0.4.0 preview
was published only on TestPyPI. Version 0.4.1 includes the illustrated guide,
runnable examples and an updated notebook.

Version 0.4.2 keeps endpoint markers visible when switching mixed-sign
data to logarithmic axes. It rejects zero-area triangles, negative hexbin
counts and oversized canvases. See the [plotting limits](MATPLOTLIB_API.md#plot-size-and-computation-limits)
for histogram, hexbin and streamline budgets and ways to reduce them.

| Goal | Start here |
| --- | --- |
| Choose a chart for existing data | Use the [gallery](CHART_GALLERY.md) to compare 47 plotting methods. Each preview links to the input and the Python calls. |
| Edit a mixed grid | Bars, boxes and radar share the [coordinate document](RENDERER_019.md#work-with-an-editable-figure). Keep a panel handle across layout changes. Use [`ax.chart`](RENDERER_019.md#named-category-chart-editing) for series and cell styles. |
| Replay older code | Plot the destination data first for [Copy Python](RENDERER_019.md#saved-settings). Import a complete legacy settings document into an empty figure. |
| Reopen data and styling together | Save a [`.figgy` project](RENDERER_019.md#share-an-editable-chart-with-its-data). Use the asynchronous save method in a live notebook. |
| Port a Matplotlib script | Use [`figgyplot.pyplot`](MATPLOTLIB_API.md#supported-subset-and-extensions) for stateful calls or `figgyplot.subplots()` for explicit handles. |
| Prepare print output | Choose [PNG, SVG or PDF](RENDERER_019.md#png-svg-and-pdf). The last two retain vector axes and glyph outlines. Increase `dpi` or `scale` for their raster layers. |
| Review or automate work | Start a [review session](REVIEW_MODE.md) to record comments and approved changes, or use the [local MCP server](RENDERER_019.md#local-mcp-server) to create, edit and export figures. |

## Using Figgy from Python

| Guide | Contents |
| --- | --- |
| [Project README](../README.md) | Installation, quick start, interactive demo and chart gallery |
| [Chart gallery](CHART_GALLERY.md) | 47 rendered examples with input shapes, source links and export commands |
| [Figure and panel workflow](RENDERER_019.md#work-with-an-editable-figure) | Choose handles, update settings, export or reopen the data |
| [Example index](../examples/README.md) | Runnable chart recipes, image links and commands |
| [Matplotlib-shaped API](MATPLOTLIB_API.md) | Public plotting objects, argument conventions, export modes and supported subset |
| [Chart and style API](CHART_TYPES.md) | All chart constructors, host coverage, procedural materials and draw modes |
| [Renderer 0.19 API](RENDERER_019.md) | Gantt, diagrams, insets, themes, SVG/PDF, NumPy types and MCP |
| [Renderer 0.19 audit](RENDERER_019_AUDIT.md) | Current integration checks and earlier migration results |
| [Style tokens](STYLE_TOKENS.md) | Appearance presets, extraction, JSON reuse, DPI scaling and opt-in axes/text |
| [Style profiles](STYLE_PROFILES.md) | Execution-local defaults, publication targets and dashboard task catalog with actual renders |
| [Preset research](STYLE_PRESET_RESEARCH.md) | Verified source guidance, measured palette gaps and profile design decisions |
| [Panels, axes and annotations](RENDERER_018_FEATURES.md) | ID-addressed grids, polar/radar, vectors, maps, fills, layers, annotations and complete-document replay |
| [Desktop editor](DESKTOP_EDITOR.md) | Zoom/pan, selection, visibility, properties, code export and windows |
| [Editor commands and history](EDITOR_COMMANDS.md) | Shared property commands, Undo/Redo, reset, atomic validation and field inventory |
| [Review sessions](REVIEW_MODE.md) | Desktop and notebook review, submitting feedback, restoring a session and regenerating figures |
| [Review feedback views](REVIEW_FEEDBACK_VIEWS.md) | Object summaries, exact snapshot changes, targeted comments and agent detail queries |
| [Edit and reuse demo](README_DEMO.md) | Real clipboard paste, batch application and recording reproduction |
| [Hosts](HOSTS.md) | Native surface and browser WebGPU behavior, data transfer and export |
| [GPU preparation](PREPARATION.md) | Explicit prewarming and cache boundaries |
| [Native resource sharing](NATIVE_SHARING.md) | Ownership, pool capacity, synchronization and release |

## Validation and performance

The [renderer 0.18 integration design](RENDERER_018_INTEGRATION_DESIGN.md)
records the proposed document, identity and host contracts for the new feature
integration. It describes planned APIs, not additional released functionality.

| Record | Environment and scope |
| --- | --- |
| [Host validation](HOST_VALIDATION.md) | Installed packages, native input and notebook checks by checkpoint |
| [Randomized validation](RANDOMIZED_VALIDATION.md) | Invalid state, recovery, concurrency and real-host campaigns |
| [Linux GPU benchmarks](../benchmarks/LINUX_GPU_RESULTS.md) | Radeon 8060S / Vulkan and OpenGL |
| [Windows GPU comparison](../benchmarks/WINDOWS_GPU_RESULTS.md) | RTX 4070 Ti, Figgy and other GPU plotting paths |
| [macOS GPU comparison](../benchmarks/MACOS_GPU_RESULTS.md) | Apple M4 / Metal, 0.4.0 candidate versus other GPU paths and 0.3.0, and the renderer #692 fix (figgy `ef1487aa`) |
| [Earlier Windows benchmarks](../benchmarks/WINDOWS_RESULTS.md) | RTX 4070 Ti, Agg and QPainter comparison |
| [Software Vulkan benchmarks](../benchmarks/RESULTS.md) | llvmpipe campaign and historical package checks |
| [First-frame reuse](../benchmarks/FIRST_FRAME_REUSE_RESULTS.md) | Process-local shared context versus reset |

Validation records describe the build and environment at each checkpoint.
Historical Qt desktop checks do not establish coverage of the current winit
host. Rendering benchmarks, surface submission rates and display latency are
separate measurements.

The Python package uses the upstream [Figgy renderer](https://github.com/shim9610/figgy).
For renderer internals and lower-level Rust APIs, see the upstream
documentation. Asset licenses and provenance are listed in
[third-party notices](../THIRD_PARTY_NOTICES.md).

[Distribution and platform compatibility](DISTRIBUTION.md) covers the figgyplot name, Python versions, manual wheel matrix and release gates.
[TestPyPI publishing](PUBLISHING.md) gives the exact Trusted Publisher form values,
GitHub environment settings and manual build/upload/installation sequence.
