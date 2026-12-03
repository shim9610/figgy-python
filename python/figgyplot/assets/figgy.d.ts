/* tslint:disable */
/* eslint-disable */
/**
 * Axis frame presets (mirror of `model::AxisPreset`), passed as a string:
 * `"BoxedInward"`, `"BoxedOutward"`, `"OpenOutward"`, `"OpenInward"`,
 * `"Minimal"`, `"Hidden"` or `"Grotrian"`. Any other string throws `code`
 * `"invalid_argument"`.
 */

export type AxisPreset = "BoxedInward" | "BoxedOutward" | "OpenOutward" | "OpenInward" | "Minimal" | "Hidden" | "Grotrian";
/**
 * Series color rotations (mirror of `model::ColorCycle`), passed as a
 * string (#499): `"Classic"`, `"Vivid"`, `"Balanced"`, ... `Balanced` is
 * the default cycle a new series takes. The categorical presets from
 * public palettes (#357) are `Balanced` (D3 category10 / matplotlib
 * tab10), `ColorblindSafe` (Okabe–Ito), `Tableau10`, `Set2` and `Dark2`
 * (ColorBrewer, Apache-2.0), `Plotly` and `HighContrast` (plotly.py
 * Dark24); `crates/renderer/USAGE.md` ("Palette presets") lists each source and
 * licence. Any other string throws `code` `"invalid_argument"`.
 */

export type ColorCycle = "Classic" | "Vivid" | "Balanced" | "ColorblindSafe" | "Monochrome" | "Tableau10" | "Set2" | "Dark2" | "Plotly" | "HighContrast";
// TypeScript types of figgy's web API (#499): the documents the kernel
// (`FiggyChart`, `FiggyBoundedChart`) and `<figgy-chart>` take and return,
// and the results of their queries. The generated `pkg/figgy.d.ts` embeds
// this file; `figgy-chart.d.ts` imports it.
//
// Hand-written and kept in step with the serde types of `figgy-model` and
// the results of the web wrapper: `src/typescript_samples.rs` writes real
// outputs (the default config, the released documents, the series of every
// family) to `tests/types/samples.ts`, and `tests/typescript.test.mjs`
// type-checks them against these declarations with `tsc --strict`.
//
// Document JSON keeps the field names of the Rust model (snake_case), as
// `SCHEMA.md` documents them. Option objects a method takes (`{ fontSize }`,
// `{ maxChunkBytes }`) are camelCase JavaScript.
//
// Units: `FiggyChart` and `FiggyBoundedChart` take pointer positions and
// deltas in physical canvas pixels (the canvas's `width`/`height` space,
// not CSS pixels), and report rectangles in physical canvas pixels unless
// a field says document (logical) pixels.

/**
 * JSON text of the streaming protocol between `figgy-chart.js` and the
 * kernel: a `string`, which the element parses. Every other method takes
 * and returns objects.
 */
export type FiggyJson = string;

/** `[x, y, width, height]`. */
export type FiggyRectTuple = [number, number, number, number];

/** A rectangle in document pixels and in physical canvas pixels. */
export interface FiggyRectPair {
    document: FiggyRectTuple;
    canvas: FiggyRectTuple;
}

// ---- results of queries -------------------------------------------------

/** Background pipeline compiles of one scope (#299). */
export interface FiggyPipelineCounts {
    total: number;
    ready: number;
    /** Waiting or compiling. */
    compiling: number;
    failed: number;
}

/** `FiggyChart.pipelineStatus()`. */
export interface FiggyPipelineStatus {
    /** What the last frame needed. */
    screen: FiggyPipelineCounts;
    /** Every compile scheduled so far. */
    all: FiggyPipelineCounts;
    /** Whether the last frame drew every series. */
    frame_complete: boolean;
}

/** `FiggyReadiness.status()` (#315). */
export interface FiggyReadinessStatus {
    screen: FiggyPipelineCounts;
    all: FiggyPipelineCounts;
    /** The chart was freed; the counts are zero then. */
    disposed: boolean;
}

/** One failed background compile, from `FiggyChart.pipelineFailures()`. */
export interface FiggyPipelineFailure {
    label: string;
    kind: "validation" | "internal" | "rejected" | "device_lost" | "cancelled";
    message: string;
}

/** `validateConfig`: the first refusal, if any; it never throws for one. */
export interface FiggyValidationReport {
    valid: boolean;
    errors: FiggyValidationError[];
}

export interface FiggyValidationError {
    stage: "parse" | "chart" | "series";
    /** `"bottom_x"`, `"colorbar.axis"`, `"series[2]"`, or `"config"` / `"series"` for a value that does not read. */
    path: string;
    field: string | null;
    series_id: string | null;
    series_index: number | null;
    /** The rule's snake_case code, `"json"` for a parse error. */
    code: string;
    message: string;
    /** For a parse error. */
    line?: number;
    column?: number;
}

/** A column a legacy document conversion uploads, without its values. */
export type FiggyUploadDescriptor =
| { column: string; role: "positions" | "values"; len: number }
| { column: string; role: "box_record"; rows: number; fields: string[] }
| { column: string; role: "box_outliers"; len: number; groups: number };

/** `convertCategoricalDocument` and its siblings. */
export interface FiggyConvertedDocument {
    config: FiggyConfig;
    series: FiggySeriesConfig[];
    uploads: FiggyUploadDescriptor[];
    columns: FiggyConvertedColumn[];
    notes: FiggyConversionNote[];
}

/** What `setCategoricalDocument` and its siblings return. */
export interface FiggyConversionReport {
    config: FiggyConfig;
    series: FiggySeriesConfig[];
    columns: FiggyConvertedColumn[];
    notes: FiggyConversionNote[];
    [key: string]: unknown;
}

/** The point fields of a pick. */
export interface FiggyPointFields {
    source_id: string | null;
    series_id: string;
    point_index: number;
    distance_px: number;
}

/** Every pickable series' datum nearest to the cursor (#381). */
export interface FiggyNearestDatum extends FiggyPointFields {
    layer: FiggyLayerRef;
}

/**
 * `pickPoint`: the hit's point fields (all `null` on a miss) and
 * `nearest`; a value label hit names its `label_id`; a streamed display
 * answers the point fields alone.
 */
export interface FiggyPointPick {
    source_id: string | null;
    series_id: string | null;
    point_index: number | null;
    distance_px: number | null;
    nearest?: FiggyNearestDatum[];
    label_id?: string;
}

/** `pickData`: the typed hit, tagged by `kind`. */
export type FiggyDataPick =
| ({ kind: "point" } & FiggyPointFields)
| {
    kind: "histogram_bin";
    source_id: string | null;
    series_id: string;
    bin_index: number;
    distance_px: number;
    half?: FiggyViolinHalf;
    extent_px?: number;
}
| { kind: "matrix_cell"; source_id: string | null; series_id: string; x_index: number; y_index: number; distance_px: number }
| { kind: "contour_level"; source_id: string | null; series_id: string; level_index: number; x_index: number; y_index: number; distance_px: number }
| { kind: "value_label"; source_id: string | null; series_id: string; category_index: number; label_id: string; distance_px: number; part?: unknown }
| { kind: "mesh_triangle"; source_id: string | null; series_id: string; triangle_index: number; vertex_index: number; distance_px: number }
| { kind: "feynman_vertex" | "feynman_propagator"; source_id: string | null; series_id: string; index: number; distance_px: number }
| { kind: "feynman_label"; source_id: string | null; series_id: string; part: unknown; index: number; distance_px: number };

/** `selectionDetails`: the selection's identity and the fields its family reads back. */
export interface FiggySelectionDetails {
    identity: FiggyPickedDataRef;
    series_id: string;
    [key: string]: unknown;
}

/** `panelAt`: the panel on top at a canvas point. */
export interface FiggyPanelHit {
    layer: FiggyLayerRef;
    panel: number;
    subplot: number | null;
    active: boolean;
    in_data_area: boolean;
    /** The point in document pixels. */
    document: [number, number];
}

/** One panel of `inspectDocumentLayout`. */
export interface FiggyLayoutPanel {
    index: number;
    layer: FiggyLayerRef;
    subplot: number | null;
    member: string | null;
    frame: FiggyRectPair | null;
    data_area: FiggyRectPair | null;
}

/** `inspectDocumentLayout` and `inspectConfigLayout`. */
export interface FiggyDocumentLayout {
    /** Canvas pixels per document pixel. */
    scale: number;
    surface: [number, number];
    document_area: FiggyRectPair;
    active_layer: FiggyLayerRef;
    panels: FiggyLayoutPanel[];
}

/** `dataAreaRect`: the active layer's exact data area. */
export interface FiggyDataAreaRect extends FiggyRectPair {
    layer: FiggyLayerRef;
    panel: number;
}

/** One warning of the last drawn frame (`renderWarnings`), tagged by `kind`. */
export interface FiggyRenderWarning {
    kind:
    | "MajorSpacingReplaced"
    | "MinorCountClamped"
    | "LogDecadeStepAdjusted"
    | "AnnotationSkipped"
    | "LegendSymbolMismatch"
    | "Other";
    message: string;
    axis?: string;
    requested?: number | null;
    used?: number | null;
    reason?: string;
    limit?: number;
    index?: number;
    legend?: string;
    entry?: number;
    series_id?: string;
}

/** An annotation the current frame skipped. */
export interface FiggyAnnotationWarning {
    /** The skipped item's id, as the annotation calls take it. */
    id: string | null;
    /** Its position in `config.annotations.items`. */
    index: number;
    reason: "NonFinite" | "NoValueAxis" | "OutOfRange" | "EmptyText" | string;
}

/** One drawn annotation (`annotations()`), rects in physical canvas pixels. */
export interface FiggyDrawnAnnotation {
    /** Its place in the document's annotation list. */
    index: number;
    /** The id the annotation methods take (`""` for an item without one). */
    id: string;
    /** The `hitTest` id of the drawn item: `"annotation_<index>"`. */
    element: string;
    kind: "ReferenceLine" | "Span" | "Text" | "Arrow" | "Rect" | "Ellipse" | "Polygon" | "Annotation";
    rect: FiggyRectTuple;
    handles: FiggyRectTuple[];
    selected: boolean;
}

/** A placed annotation shape in one unit system. */
export type FiggyAnnotationShape = (
| { shape: "line" | "arrow" | "polygon"; points: [number, number][] }
| { shape: "span" | "text"; rect: FiggyRectTuple }
) & { bounds: FiggyRectTuple };

/** `annotationPreview`. */
export type FiggyAnnotationPreview =
| { kind: string; visible: boolean; drawn: true; canvas: FiggyAnnotationShape; document: FiggyAnnotationShape | null }
| { kind: string; visible: boolean; drawn: false; reason: string };

/** `decorationBounds`, in physical canvas pixels. */
export interface FiggyDecorationBounds {
    rect: FiggyRectTuple;
    handles: FiggyRectTuple[];
    outline?: [number, number][];
    ring?: { center: [number, number]; radius: number };
}

/** One decoration of `FiggyBoundedChart.decorations()`. */
export interface FiggyDecorationBox {
    /** The id `hitTest` reports and `selectDecoration` takes. */
    id: string;
    rect: FiggyRectTuple;
    handles: FiggyRectTuple[];
}

/** `seriesDrawInfo`: counts, not pixels. */
export interface FiggySeriesDrawInfo {
    drawn_count: number;
    cols: number;
    rows: number;
    truncated: boolean;
}

/** `gpuMemoryStatus` and `releaseUnusedGpuMemory`, in bytes. */
export interface FiggyGpuMemoryStatus {
    total_bytes: number;
    live_bytes: number;
    retired_bytes: number;
    memory_budget_bytes: number;
    pool: {
        capacity_bytes: number;
        used_bytes: number;
        free_bytes: number;
        largest_free_bytes: number;
        backup_bytes: number;
        retired_bytes: number;
        auto_growth: boolean;
    };
    resources: { kind: string; live_bytes: number; retired_bytes: number }[];
    sources: {
        id: string;
        length: number;
        /** A decimal string: revisions can pass 2^53. */
        revision: string | null;
        residency: "resident" | "streamed";
        encoded_bytes: number | null;
    }[];
}

/** One parameter of a draw style mode (`drawStyleParamSpecs`). */
export interface FiggyDrawStyleParamSpec {
    key: string;
    min: number;
    max: number;
    default: number;
    integer: boolean;
}

/** What a monotonic full or append call did (#271). */
export interface FiggyMonotonicUpdate {
    len: number;
    truncated: boolean;
    dropped: number;
    x_range: [number, number];
    pixel_offset: number;
}

/** A monotonic series that waits for its group's source. */
export interface FiggyMonotonicNeed {
    series_id: string;
    group: string;
    change: string;
}

// ---- arguments ----------------------------------------------------------

/** `richTextFromTex`'s options. */
export interface FiggyTexOptions {
    /** Logical pixels. */
    fontSize: number;
    /** `""` (the default) is the renderer's font. */
    font?: string;
    /** Default opaque black. */
    color?: FiggyColor;
}

/** The loss policy of `setCategoricalDocument` and its siblings (#334). */
export interface FiggyDocumentOptions {
    /** Refuse the conversion when it drops or changes these paths, or any. */
    refuse?: string[] | "any";
}

/** `convertCategoricalDocument`'s options: the chart area to convert on. */
export interface FiggyConvertOptions {
    chart_area?: FiggyRectTuple;
}

/** `fitConfigScoped`'s scope (#334). */
export interface FiggyFitScope {
    layer: FiggyLayerRef;
    axes: ("x" | "y" | "z")[];
    linked?: "group" | "target";
    keep?: { layer: FiggyLayerRef; axis: "x" | "y" | "z" }[];
}

/** The charts a theme call themes: all, the base chart, subplots, or the base chart and subplots. */
export type FiggyThemeScope = "all" | "base" | (number | "base")[];

/** `beginColumnUpload`'s column. */
export interface FiggyColumnUpload {
    id: string;
    length: number;
    encoding: "f32" | "f64";
    /** `columnRevision(id)`, or `null` / absent for an id that is not registered. */
    sourceRevision?: number | null;
    maxChunkBytes: number;
}

/** A `ColumnTransaction.stage` column. */
export type FiggyColumnStage = Omit<FiggyColumnUpload, "maxChunkBytes">;

/** Typed arrays a monotonic source reads. */
export type FiggyMonotonicArray =
| Float64Array
| Float32Array
| Int32Array
| Int16Array
| Uint16Array
| Uint8Array;

/** One monotonic group's source (#271): samples at `start + i * interval`. */
export interface FiggyMonotonicSource {
    group: string;
    start: number;
    interval: number;
    /** One typed array per channel, or one interleaved array with `stride`. */
    data: FiggyMonotonicArray[] | FiggyMonotonicArray;
    stride?: number;
    columns?: ArrayLike<number>;
}

/** The new samples of `appendMonotonic`: they continue the full call's grid. */
export type FiggyMonotonicSamples = Omit<FiggyMonotonicSource, "start" | "interval">;

/** `appendMonotonic`'s options. */
export interface FiggyAppendOptions {
    sliding?: boolean;
}

/** `setMonotonic`'s range: the x range, or a fit to the samples. */
export type FiggyMonotonicRange = [number, number] | "autoscale";

/** `configureStreaming`'s limits; byte limits are safe integers. */
export interface FiggyStreamingLimits {
    maxActiveCharts: number;
    maxInFlightChunks: number;
    maxColumnsPerChunk: number;
    maxChunkInputBytes: number;
    maxInFlightGpuBytes: number;
}

/**
 * One init stage reported by `createWithProgress`, the `onProgress` of
 * `createWithOptions`, `prewarmAllWithProgress` and the element's
 * `figgy-init-progress` event. An output: `scope` and `stage` name the
 * renderer's stages and gain values as it changes, so a host keeps a
 * default branch when it switches on them.
 */
export interface FiggyInitProgressEvent {
    scope: string;
    stage: string;
    phase: "started" | "finished";
}

/**
 * The callback of `createWithProgress`, the `onProgress` of
 * `createWithOptions` and `prewarmAllWithProgress`. It must not call the
 * chart; an exception it throws rejects the call that reported the stage.
 */
export type FiggyInitProgressCallback = (event: FiggyInitProgressEvent) => void;

/** `FiggyChart.createWithOptions`: both optional; any other key is refused. */
export interface FiggyCreateOptions {
    shaders?: "basic" | "full";
    onProgress?: FiggyInitProgressCallback;
}

/** A radial document (`FiggyBoundedChart`). */
export type FiggyRadialDocument = FiggyRadialChart;

// ---- documents (the figgy-model serde types) ----------------------------

/** A chart document (`getConfig`). */
export interface FiggyConfig {
    /** The document version (#499): written on every save, optional on read. */
    version?: number;
    chart_area: FiggyChartArea;
    top_x: FiggyAxisOptions;
    bottom_x: FiggyAxisOptions;
    left_y: FiggyAxisOptions;
    right_y: FiggyAxisOptions;
    chart_title: FiggyChartTitleOptions;
    grid: FiggyGridOptions;
    legend: FiggyLegend;
    colorbar?: FiggyColorBarOptions | null;
    draw_style?: FiggyDrawStyle;
    overlays?: FiggyOverlayLayer[];
    subplots?: FiggySubplot[];
    active_layer?: FiggyLayerRef;
    annotations?: FiggyAnnotationLayer;
    bar_groups?: FiggyBarGroups | null;
    line_offsets?: FiggyLineOffsets | null;
    plot_background?: FiggyColor | null;
    background?: FiggyColor | null;
    layout_state?: FiggyLayoutState;
    snap_to_guides?: boolean | null;
    /** The chart's selection and its highlight. */
    picked_data?: FiggyDataSelectionsConfig | null;
    /** The coordinate system: at most one of these keys (rectangular without any). */
    polar?: FiggyPolarOptions;
    ternary?: FiggyTernaryOptions;
    view_3d?: FiggyView3d;
    parallel?: FiggyParallelOptions;
}

/** One series (`getSeries()[i]`). */
export interface FiggySeriesConfig {
    /** The document version (#499): written on every save, optional on read. */
    version?: number;
    series_id: string;
    source_id?: string | null;
    label?: FiggyRichText | null;
    x_column: string;
    y_column: string;
    z_column?: string | null;
    render_type: FiggyDataRenderType;
}

export interface FiggyAnnotation {
    id?: string;
    visible?: boolean;
    kind: FiggyAnnotationKind;
}

export interface FiggyRichText {
    segments: FiggyRichSegment[];
    color: FiggyColor;
    font_size: number;
    font: string;
    align?: FiggyTextAlign;
}

export type FiggyLayerRef =
| "Base"
| { Overlay: number }
| "Annotations"
| { Subplot: number }
| { SubplotOverlay: [number, number] };

export interface FiggyDataSelectionsConfig {
    visible: boolean;
    refs: FiggyPickedDataRef[];
    highlight_color: FiggyColor;
    outline_width_px: number;
    point_radius_extra_px: number;
    contour_width_extra_px: number;
}

export interface FiggyRadialChart {
    decorations?: FiggyDecorationLayout;
    chart_title?: FiggyBoundedTitleOptions | null;
    active_layer?: FiggyLayerRef;
    annotations?: FiggyAnnotationLayer;
    slices: FiggyRadialSlice[];
    kind: FiggyRadialKind;
    start_angle_degrees: number;
    split?: FiggyRadialSplit | null;
    style: FiggyRadialStyle;
    labels: FiggyRadialLabels;
    label_format?: FiggyRadialLabelFormat;
    label_decimals?: number;
    value_suffix?: string;
    interaction?: FiggyRadialInteraction;
    font_family: string;
    font_size: number;
    label_color: FiggyColor;
    background: FiggyColor;
    inner_label_fallback?: FiggyInnerLabelFallback;
}

export interface FiggyRadialTarget {
    group: number;
    index: number;
}

export interface FiggyTheme {
    kind: FiggyChartKind;
    chrome: FiggyChromeTheme;
    series: FiggySeriesTheme;
}

export interface FiggyCategoricalChart {
    decorations?: FiggyDecorationLayout;
    title: string;
    chart_title?: FiggyBoundedTitleOptions | null;
    active_layer?: FiggyLayerRef;
    annotations?: FiggyAnnotationLayer;
    categories: FiggyCategory[];
    series: FiggyBarSeries[];
    mode: FiggyCategoryBarMode;
    direction: FiggyCategoryBarDirection;
    style: FiggyCategoryBarStyle;
    overrides: FiggyCategoryBarOverride[];
    hovered?: FiggyCategoryBarTarget | null;
    selected?: FiggyCategoryBarTarget | null;
    labels: FiggyCategoryBarLabels;
    label_format: FiggyCategoryBarLabelFormat;
    label_decimals: number;
    value_suffix: string;
    value_title: string;
    category_title: string;
    grid: boolean;
    legend: boolean;
    group_width: number;
    bar_gap: number;
    font_family: string;
    font_size: number;
    text_sizes?: FiggyDocumentTextSizes | null;
    text_color: FiggyColor;
    background: FiggyColor;
}

export interface FiggyBoxPlotChart {
    decorations?: FiggyDecorationLayout;
    title: string;
    chart_title?: FiggyBoundedTitleOptions | null;
    active_layer?: FiggyLayerRef;
    annotations?: FiggyAnnotationLayer;
    categories: FiggyCategory[];
    series: FiggyBoxPlotSeries[];
    direction: FiggyBoxPlotDirection;
    style: FiggyBoxPlotStyle;
    overrides: FiggyBoxPlotOverride[];
    hovered?: FiggyBoxPlotTarget | null;
    selected?: FiggyBoxPlotTarget | null;
    labels: FiggyBoxPlotLabels;
    label_decimals: number;
    value_suffix: string;
    value_title: string;
    category_title: string;
    value_range?: [number, number] | null;
    grid: boolean;
    legend: boolean;
    group_width: number;
    box_gap: number;
    font_family: string;
    font_size: number;
    text_sizes?: FiggyDocumentTextSizes | null;
    text_color: FiggyColor;
    background: FiggyColor;
}

export interface FiggyRadarChart {
    decorations?: FiggyDecorationLayout;
    title: string;
    chart_title?: FiggyBoundedTitleOptions | null;
    active_layer?: FiggyLayerRef;
    annotations?: FiggyAnnotationLayer;
    categories: FiggyCategory[];
    series: FiggyRadarSeries[];
    style: FiggyRadarStyle;
    hovered?: FiggyRadarTarget | null;
    selected?: FiggyRadarTarget | null;
    labels: FiggyRadarLabels;
    label_decimals: number;
    value_suffix: string;
    value_range?: [number, number] | null;
    ring_spacing?: number | null;
    grid: boolean;
    legend: boolean;
    font_family: string;
    font_size: number;
    text_sizes?: FiggyDocumentTextSizes | null;
    text_color: FiggyColor;
    background: FiggyColor;
}

export interface FiggyConversionNote {
    path: string;
    kind: FiggyConversionNoteKind;
    reason: string;
}

export interface FiggyConvertedColumn {
    series_id?: string | null;
    role: FiggyConvertedColumnRole;
    column: string;
}

export interface FiggyAxisOptions {
    scale: FiggyAxisScale;
    min: number;
    max: number;
    major_spacing: number;
    minor_count: number;
    inverted: boolean;
    label_style: FiggyLabelStyle;
    tick: FiggyTickVisibility;
    title_option: FiggyAxisTitleOptions;
    out_margin: number;
    line_offset: number;
    line_visible: boolean;
    line_color: FiggyColor;
    line_width: number;
    line_style: FiggyLineStylePreset;
    major_tick_length: number;
    minor_tick_length: number;
    categories?: FiggyCategory[] | null;
    category_window?: [number, number] | null;
    category_groups?: FiggyCategoryGroups | null;
    cross_at?: number | null;
    log_ticks?: FiggyLogTickPolicy;
    breaks?: FiggyAxisBreaks | null;
    unit?: FiggyAxisUnit | null;
    category_bands?: FiggyCategoryBands | null;
}

export interface FiggyColor {
    r: number;
    g: number;
    b: number;
    a: number;
}

export interface FiggyRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface FiggyBoundedTitleOptions {
    visible: boolean;
    text: FiggyRichText;
}

export interface FiggyAnnotationLayer {
    visible: boolean;
    items?: FiggyAnnotation[];
}

export interface FiggyBarGroups {
    mode: FiggyCategoryBarMode;
    direction: FiggyCategoryBarDirection;
    group_width: number;
    bar_gap: number;
}

export type FiggyChartArea = FiggyRect;

export interface FiggyChartTitleOptions {
    text: FiggyRichText;
    visible: boolean;
    offset_x: number;
    offset_y: number;
    top_margin: number;
}

export interface FiggyColorBarOptions {
    visible: boolean;
    side: FiggySide;
    thickness_px: number;
    gap_px: number;
    length_frac: number;
    align: FiggyBarAlign;
    offset_x: number;
    offset_y: number;
    colormap: FiggyColorMap;
    nan_color: FiggyColor;
    border_color: FiggyColor;
    border_width: number;
    axis: FiggyAxisOptions;
}

export type FiggyDrawStyle =
| { mode: "precise" }
| { mode: "sketch" } & FiggySketchOptions
| { mode: "milkyway" } & FiggyMilkywayOptions
| { mode: "constellation" } & FiggyConstellationOptions;

export interface FiggyGridOptions {
    show_major_x: boolean;
    major_x_color: FiggyColor;
    major_x_width: number;
    major_x_style: FiggyLineStylePreset;
    show_major_y: boolean;
    major_y_color: FiggyColor;
    major_y_width: number;
    major_y_style: FiggyLineStylePreset;
    show_minor_x: boolean;
    minor_x_color: FiggyColor;
    minor_x_width: number;
    minor_x_style: FiggyLineStylePreset;
    show_minor_y: boolean;
    minor_y_color: FiggyColor;
    minor_y_width: number;
    minor_y_style: FiggyLineStylePreset;
}

export type FiggyLayoutState =
| "fixed"
| "fitted";

export interface FiggyLegend {
    visible: boolean;
    content: FiggyRichText;
    corner: FiggyLegendCorner;
    offset_x: number;
    offset_y: number;
    padding: number;
    bg_color: FiggyColor;
    border_color: FiggyColor;
}

export interface FiggyLineOffsets {
    series: string[];
    step_y: number;
    step_x?: number;
}

export interface FiggyOverlayLayer {
    y_axis: FiggyAxisOptions;
    link_x?: boolean;
    x_axis?: FiggyAxisOptions;
    link_y?: boolean;
    series?: string[];
    legend?: FiggyLegend | null;
}

export interface FiggySubplot {
    config: FiggyConfig;
    series?: string[];
    link_x?: FiggyCellRef | null;
    link_y?: FiggyCellRef | null;
    marker?: FiggyInsetMarker | null;
    text_scale?: FiggySubplotTextScale;
    anchor?: FiggyInsetAnchor | null;
}

export type FiggyDataRenderType =
| { Scatter: { scatter: FiggyDataScatterStyleConfig; stem?: FiggyStem | null; } }
| { Line: { line: FiggyDataLineStyleConfig; } }
| { ScatterLine: { scatter: FiggyDataScatterStyleConfig; line: FiggyDataLineStyleConfig; stem?: FiggyStem | null; } }
| { ScatterErrorbarX: { scatter: FiggyDataScatterStyleConfig; err_x: FiggyErrorRef; err_style: FiggyDataErrorBarStyleConfig; stem?: FiggyStem | null; } }
| { ScatterErrorbarY: { scatter: FiggyDataScatterStyleConfig; err_y: FiggyErrorRef; err_style: FiggyDataErrorBarStyleConfig; stem?: FiggyStem | null; } }
| { ScatterErrorbarXY: { scatter: FiggyDataScatterStyleConfig; err_x: FiggyErrorRef; err_y: FiggyErrorRef; err_style: FiggyDataErrorBarStyleConfig; stem?: FiggyStem | null; } }
| { LineScatterErrorbarX: { scatter: FiggyDataScatterStyleConfig; line: FiggyDataLineStyleConfig; err_x: FiggyErrorRef; err_style: FiggyDataErrorBarStyleConfig; stem?: FiggyStem | null; } }
| { LineScatterErrorbarY: { scatter: FiggyDataScatterStyleConfig; line: FiggyDataLineStyleConfig; err_y: FiggyErrorRef; err_style: FiggyDataErrorBarStyleConfig; stem?: FiggyStem | null; } }
| { LineScatterErrorbarXY: { scatter: FiggyDataScatterStyleConfig; line: FiggyDataLineStyleConfig; err_x: FiggyErrorRef; err_y: FiggyErrorRef; err_style: FiggyDataErrorBarStyleConfig; stem?: FiggyStem | null; } }
| { Histogram: FiggyHistogramSeries }
| { Heatmap: { matrix: FiggyMatrixRef; fill: FiggyFieldFillConfig; surface?: FiggySurfaceStyle | null; } }
| { RgbImage: FiggyRgbImageSeries }
| { Contour: { matrix: FiggyMatrixRef; contour: FiggyContourConfig; } }
| { HeatmapContour: { matrix: FiggyMatrixRef; fill: FiggyFieldFillConfig; contour: FiggyContourConfig; surface?: FiggySurfaceStyle | null; } }
| { Vector: FiggyVectorSeries }
| { CategoryBars: FiggyCategoryBarSeries }
| { BoxPlot: FiggyBoxSeries }
| { RangeBars: FiggyRangeBarSeries }
| { RangeLinks: FiggyRangeLinkSeries }
| { Radar: FiggyRadarPolygonSeries }
| { Ternary: FiggyTernarySeries }
| { Streamlines: FiggyStreamlineSeries }
| { Parallel: FiggyParallelSeries }
| { EnergyLevels: FiggyEnergyLevelSeries }
| { TriMesh: FiggyTriMeshSeries }
| { Feynman: FiggyFeynmanSeries }
| { MonotonicLine: FiggyMonotonicLineSeries };

export type FiggyAnnotationKind =
| { ReferenceLine: { axis: FiggyAnnotationAxis; value: number; style: FiggyAnnotationLineStyle; label?: FiggyRichText | null; } }
| { Span: { axis: FiggyAnnotationAxis; from: number; to: number; fill: FiggyColor; } }
| { Text: { anchor: FiggyAnchor; text: FiggyRichText; box_style?: FiggyBoxStyle | null; align?: FiggyNoteAlign; } }
| { Arrow: { from: FiggyAnchor; to: FiggyAnchor; style: FiggyArrowStyle; text?: FiggyRichText | null; } }
| { Rect: { from: FiggyAnchor; to: FiggyAnchor; style?: FiggyShapeStyle; } }
| { Ellipse: { from: FiggyAnchor; to: FiggyAnchor; style?: FiggyShapeStyle; } }
| { Polygon: { vertices: FiggyAnchor[]; style?: FiggyShapeStyle; } };

export interface FiggyRichSegment {
    text: string;
    bold: boolean;
    italic: boolean;
    underline: boolean;
    superscript: boolean;
    subscript: boolean;
    greek: boolean;
    math?: boolean;
    color?: FiggyColor | null;
    font_size?: number | null;
    field_em?: number | null;
    rule?: boolean;
    rule_dash?: number[] | null;
    rule_thickness_em?: number | null;
    rule_band?: FiggyColor | null;
    math_node?: FiggyMathNode | null;
    math_parent?: FiggyMathSlot | null;
    series_id?: string | null;
}

export type FiggyTextAlign =
| "Left"
| "Center"
| "Right";

export type FiggyPickedDataRef =
| { kind: "point" } & { source_id?: string | null; series_id: string; point_index: number; }
| { kind: "histogram_bin" } & { source_id?: string | null; series_id: string; bin_index: number; half?: FiggyViolinSide | null; }
| { kind: "matrix_cell" } & { source_id?: string | null; series_id: string; x_index: number; y_index: number; }
| { kind: "contour_level" } & { source_id?: string | null; series_id: string; level_index: number; x_index: number; y_index: number; }
| { kind: "value_label" } & { source_id?: string | null; series_id: string; category_index: number; part?: FiggyLabelPart | null; }
| { kind: "mesh_triangle" } & { source_id?: string | null; series_id: string; triangle_index: number; }
| { kind: "feynman_vertex" } & { source_id?: string | null; series_id: string; vertex_index: number; }
| { kind: "feynman_propagator" } & { source_id?: string | null; series_id: string; propagator_index: number; }
| { kind: "feynman_label" } & { source_id?: string | null; series_id: string; part: FiggyFeynmanLabelPart; index: number; };

export interface FiggyDecorationLayout {
    data_area?: FiggyRectF | null;
    offsets: FiggyDecorationOffset[];
    selected?: FiggyDecorationId | null;
}

export type FiggyInnerLabelFallback =
| "Hide"
| "Outside";

export interface FiggyRadialInteraction {
    hovered?: FiggyRadialTarget | null;
    selected?: FiggyRadialTarget | null;
    hover_progress: number;
}

export type FiggyRadialKind =
| "Pie"
| { Donut: { inner_radius: number; } };

export type FiggyRadialLabelFormat =
| "Name"
| "Value"
| "Percent"
| "NamePercent"
| "NameValue"
| "ValuePercent"
| "NameValuePercent";

export type FiggyRadialLabels =
| "None"
| "Inside"
| "Outside";

export interface FiggyRadialSlice {
    label: string;
    value: number;
    color: FiggyColor;
    explode: number;
    style?: FiggyRadialStyle | null;
    labels?: FiggyRadialLabels | null;
    label_format?: FiggyRadialLabelFormat | null;
    label_color?: FiggyColor | null;
    text?: string | null;
    text_generated?: boolean;
    children?: FiggyRadialSlice[];
}

export interface FiggyRadialSplit {
    slice_index: number;
    children: FiggyRadialSlice[];
    kind: FiggyRadialKind;
}

export interface FiggyRadialStyle {
    material: FiggyMaterial;
    tilt_degrees: number;
    depth: number;
    bevel: number;
    gap_degrees: number;
    roughness: number;
    texture_strength: number;
    texture_scale: number;
    light: [number, number, number];
    shadow: boolean;
    inner_corner: number;
    outer_corner: number;
    outline: FiggyRadialOutline;
    hover_lift: number;
    hover_brightness: number;
    gloss: number;
    texture_angle_degrees: number;
}

export type FiggyChartKind =
| "line"
| "scatter"
| "error-bars"
| "histogram"
| "category-bars"
| "distribution"
| "range-bars"
| "stem"
| "field"
| "vector-field"
| "surface-3d"
| "tri-mesh"
| "polar"
| "radar"
| "parallel"
| "ternary"
| "probability"
| "energy-levels"
| "feynman";

export interface FiggyChromeTheme {
    background?: FiggyColor | null;
    plot_background?: FiggyColor | null;
    draw_style: FiggyDrawStyle;
    axis_preset: FiggyAxisPreset;
    ticks: boolean;
    ink: FiggyColor;
    frame_ink: FiggyColor;
    label_ink: FiggyColor;
    legend_ink?: FiggyColor | null;
    axis_width: number;
    major_tick_length: number;
    minor_tick_length: number;
    /** The family of every chrome text; empty is the default face. */
    font: string;
    /** One family per text role (#527), replacing `font` for the roles it names. */
    typeface?: FiggyTypeface | null;
    title_size: number;
    axis_title_size: number;
    tick_label_size: number;
    legend_size: number;
    grid: FiggyGridTheme;
    legend_fill: FiggyColor;
    legend_border: FiggyColor;
    legend_padding: number;
    colorbar: FiggyColorBarTheme;
    highlight: FiggyHighlightTheme;
}

/**
 * The font families a theme gives each role of its chrome texts (#527), as
 * `FiggyRichText.font` names them; an omitted or empty role is the default
 * face, and a family the renderer cannot resolve falls back like any
 * unknown family.
 */
export interface FiggyTypeface {
    /** The chart title and every subplot's title. */
    title?: string;
    /** The headings inside a chart: an energy-level chart's term columns and group headers. */
    heading?: string;
    /** Axis titles, the colourbar's title and the legend entries. */
    text?: string;
    /** Axis and colourbar tick labels. */
    tick_labels?: string;
}

export interface FiggySeriesTheme {
    palette: FiggyColor[];
    lines: FiggyLineTheme;
    bars: FiggyBarTheme;
    boxes: FiggyBoxTheme;
    fields: FiggyFieldTheme;
    vectors: FiggyVectorTheme;
    radar: FiggyRadarTheme;
    range_bars: FiggyRangeBarTheme;
    ternary: FiggyTernaryTheme;
    parallel: FiggyParallelTheme;
    surfaces: FiggySurfaceTheme;
    energy_levels: FiggyEnergyLevelTheme;
    feynman: FiggyFeynmanTheme;
}

export interface FiggyBarSeries {
    id: string;
    label: string;
    values: (number | null)[];
    color: FiggyColor;
    style?: FiggyCategoryBarStyle | null;
}

export interface FiggyCategory {
    id: string;
    label: string;
    rich_label?: FiggyRichText | null;
    label_offset?: [number, number];
}

export type FiggyCategoryBarDirection =
| "Vertical"
| "Horizontal";

export type FiggyCategoryBarLabelFormat =
| "Value"
| "Percent"
| "ValuePercent"
| "CategoryValue";

export type FiggyCategoryBarLabels =
| "None"
| "Inside"
| "Outside"
| "Auto"
| "InsideOrBeside";

export type FiggyCategoryBarMode =
| "Grouped"
| "Stacked"
| "PercentStacked";

export interface FiggyCategoryBarOverride {
    target: FiggyCategoryBarTarget;
    color?: FiggyColor | null;
    style?: FiggyCategoryBarStyle | null;
    labels?: FiggyCategoryBarLabels | null;
    label_format?: FiggyCategoryBarLabelFormat | null;
}

export interface FiggyCategoryBarStyle {
    material: FiggyMaterial;
    corner_radius: number;
    outline: boolean;
    outline_width: number;
    outline_color: FiggyColor;
    texture_strength: number;
    texture_scale: number;
    gloss: number;
    emphasis_brightness: number;
}

export interface FiggyCategoryBarTarget {
    category_id: string;
    series_id: string;
}

export interface FiggyDocumentTextSizes {
    title: number;
    axis_title: number;
    tick_label: number;
    legend: number;
}

export type FiggyBoxPlotDirection =
| "Vertical"
| "Horizontal";

export type FiggyBoxPlotLabels =
| "None"
| "Median"
| "MedianAndCount";

export interface FiggyBoxPlotOverride {
    target: FiggyBoxPlotTarget;
    color?: FiggyColor | null;
    style?: FiggyBoxPlotStyle | null;
    labels?: FiggyBoxPlotLabels | null;
}

export interface FiggyBoxPlotSeries {
    id: string;
    label: string;
    values: (FiggyBoxSummary | null)[];
    color: FiggyColor;
    style?: FiggyBoxPlotStyle | null;
}

export interface FiggyBoxPlotStyle {
    material: FiggyMaterial;
    corner_radius: number;
    outline: boolean;
    outline_width: number;
    outline_color: FiggyColor;
    median_width: number;
    median_color: FiggyColor;
    whisker_width: number;
    whisker_color: FiggyColor;
    caps: boolean;
    cap_ratio: number;
    notched: boolean;
    notch_depth: number;
    show_mean: boolean;
    mean_size: number;
    mean_color: FiggyColor;
    show_outliers: boolean;
    outlier_size: number;
    outlier_color: FiggyColor;
    outlier_shape: FiggyBoxOutlierShape;
    outlier_filled: boolean;
    texture_strength: number;
    texture_scale: number;
    gloss: number;
    emphasis_brightness: number;
}

export interface FiggyBoxPlotTarget {
    category_id: string;
    series_id: string;
}

export type FiggyRadarLabels =
| "None"
| "Values"
| "Emphasized";

export interface FiggyRadarSeries {
    id: string;
    label: string;
    values: number[];
    color: FiggyColor;
    style?: FiggyRadarSeriesStyle | null;
}

export interface FiggyRadarStyle {
    start_angle_degrees: number;
    clockwise: boolean;
    grid_shape: FiggyRadarGridShape;
    spoke_color: FiggyColor;
    ring_color: FiggyColor;
    line_width_px: number;
    fill_opacity: number;
    marker: FiggyRadarMarker;
    marker_size_px: number;
    emphasis_brightness: number;
}

export interface FiggyRadarTarget {
    series_id: string;
    category_id?: string | null;
}

export type FiggyConversionNoteKind =
| "dropped"
| "changed";

export type FiggyConvertedColumnRole =
| "positions"
| "values"
| "box_record"
| "box_outliers";

export interface FiggyAxisBreaks {
    ranges: FiggyAxisBreak[];
    style: FiggyAxisBreakStyle;
    gap_px: number;
    mark: FiggyBreakMark;
    frame_each_panel: boolean;
    sizing?: FiggyPieceSizing;
}

export type FiggyAxisScale =
| "Linear"
| "Logarithmic"
| { Probability: FiggyProbabilityScale };

export interface FiggyAxisTitleOptions {
    text: FiggyRichText;
    visible: boolean;
    offset_x: number;
    offset_y: number;
}

export interface FiggyAxisUnit {
    scale: number;
    offset: number;
}

export interface FiggyCategoryBands {
    fill: FiggyColor;
    every: FiggyCategoryBandEvery;
}

export interface FiggyCategoryGroups {
    groups: FiggyCategoryGroup[];
    offset?: [number, number];
}

export interface FiggyLabelStyle {
    visible: boolean;
    color: FiggyColor;
    font_size: number;
    label_visible: boolean;
    label_font: string;
    label_offset_x: number;
    label_offset_y: number;
    format: FiggyLabelFormat;
    significant_digits: number;
    clearance?: FiggyLabelClearanceMode;
}

export type FiggyLineStylePreset =
| "Solid"
| "Dash"
| "Dot"
| "DashDot"
| "DashDotDot"
| "ShortDash"
| "ShortDot"
| "ShortDashDot"
| "LongDash"
| "LongDashDot"
| "LongDashDotDot";

export type FiggyLogTickPolicy =
| "Decades"
| "Adaptive";

export type FiggyTickVisibility =
| "None"
| "Outside"
| "Inside"
| "Both";

export type FiggyBarAlign =
| "Start"
| "Center"
| "End";

export type FiggyColorMap =
| "Viridis"
| "Magma"
| "Turbo"
| "GrayScale"
| "RdBu"
| { Custom: { stops: FiggyColor[]; } };

export type FiggySide =
| "Top"
| "Bottom"
| "Left"
| "Right";

export interface FiggyParallelOptions {
    axes: FiggyParallelAxis[];
    names_on_top?: boolean;
    label_backdrop?: FiggyColor | null;
}

export interface FiggyPolarOptions {
    zero_angle_degrees: number;
    clockwise: boolean;
    angle_unit: FiggyAngleUnit;
    sector?: [number, number] | null;
    inner_radius_fraction: number;
    interpolation: FiggyPolarInterpolation;
    radial_label_angle_degrees?: number | null;
    grid_shape?: FiggyGridShape | null;
    hide_first_radius_label?: boolean;
    radius_labels_skipped?: number | null;
}

export interface FiggyTernaryOptions {

}

export interface FiggyView3d {
    azimuth_degrees: number;
    elevation_degrees: number;
    distance: number;
    projection: FiggyProjection3d;
    box_aspect?: [number, number, number] | null;
}

export interface FiggyConstellationOptions {
    star_opacity: number;
    line_opacity: number;
}

export interface FiggyMilkywayOptions {
    star_density: number;
    ribbon_width_px: number;
    ribbon_intensity: number;
    star_scale: number;
    star_brightness: number;
    spread_px: number;
    structure_scale: number;
    faint_bias: number;
    glow: number;
    nebula: number;
    dust: number;
    planet_rim: number;
    seed: number;
}

export interface FiggySketchOptions {
    amplitude_px: number;
    wavelength_px: number;
    seed: number;
}

export type FiggyLegendCorner =
| "TopLeft"
| "TopRight"
| "BottomLeft"
| "BottomRight";

export type FiggyCellRef =
| "Parent"
| { Subplot: number };

export interface FiggyInsetAnchor {
    parent: FiggyCellRef;
    frame: [[number, number], [number, number]];
}

export interface FiggyInsetMarker {
    window?: [[number, number], [number, number]] | null;
    line: FiggyAnnotationLineStyle;
    connectors: boolean;
}

export type FiggySubplotTextScale =
| "Auto"
| "Fixed";

export interface FiggyBoxSeries {
    color: FiggyColor;
    style?: FiggyBoxPlotStyle;
    labels?: FiggyBoxPlotSeriesLabels;
    outliers?: string | null;
    overrides?: FiggyBoxPlotOverride[] | null;
    violin?: FiggyViolin | null;
    points?: FiggyBoxPoints | null;
}

export interface FiggyCategoryBarSeries {
    color: FiggyColor;
    style?: FiggyCategoryBarStyle;
    labels?: FiggyCategoryBarSeriesLabels;
    label_format?: FiggyCategoryBarLabelFormat;
    overrides?: FiggyCategoryBarOverride[] | null;
}

export interface FiggyContourConfig {
    levels: number[];
    line: FiggyDataLineStyleConfig;
    per_level_color?: FiggyColor[] | null;
    labels?: FiggyContourLabelConfig | null;
}

export interface FiggyDataErrorBarStyleConfig {
    error_bar_color: FiggyColor;
    error_bar_width: number;
    error_bar_cap_size: number;
    cap_width: number;
    error_bar_style_table?: FiggyDataErrorBarPointStyleConfig[] | null;
    error_bar_style_index_column?: string | null;
    error_bar_style_overrides?: FiggyDataErrorBarPointStyleOverride[] | null;
}

export interface FiggyDataLineStyleConfig {
    line_style: FiggyLineStylePreset;
    line_color: FiggyColor;
    line_width: number;
    fill?: FiggyLineFill | null;
    fill_color?: FiggyColor | null;
    interpolation?: FiggyLineInterpolation;
}

export interface FiggyDataScatterStyleConfig {
    point_color: FiggyColor;
    point_shape: FiggyScatterShape;
    point_size: number;
    point_style_table?: FiggyDataScatterPointStyleConfig[] | null;
    point_style_index_column?: string | null;
    point_style_overrides?: FiggyDataScatterPointStyleOverride[] | null;
    point_color_map?: FiggyPointColorMap | null;
    point_size_map?: FiggyPointSizeMap | null;
}

export interface FiggyEnergyLevelSeries {
    levels?: FiggyEnergyLevel[];
    limits?: FiggyIonizationLimit[];
    transitions?: FiggyTransition[];
    bands?: FiggyLevelBand[];
    style?: FiggyEnergyLevelStyle;
    show?: FiggyLevelView;
    source?: string | null;
}

export type FiggyErrorRef =
| { Symmetric: { column: string; } }
| { Asymmetric: { lower: string; upper: string; } };

export interface FiggyFeynmanSeries {
    vertices?: FiggyFeynmanVertex[];
    propagators?: FiggyPropagator[];
    style?: FiggyFeynmanStyle;
    layout?: FiggyFeynmanLayout;
}

export interface FiggyFieldFillConfig {
    mode: FiggyFillMode;
    shading: FiggyShading;
    opacity: number;
}

export interface FiggyHistogramSeries {
    bar: FiggyDataBarStyleConfig;
}

export interface FiggyMatrixRef {
    columns: string[];
    orientation: FiggyMatrixOrientation;
    grid_layout: FiggyGridLayout;
}

export interface FiggyMonotonicLineSeries {
    group: string;
    channel: number;
    line: FiggyDataLineStyleConfig;
}

export interface FiggyParallelSeries {
    columns: string[];
    line: FiggyDataLineStyleConfig;
    color_column?: string | null;
}

export interface FiggyRadarPolygonSeries {
    color: FiggyColor;
    style?: FiggyRadarSeriesStyle;
    labels?: FiggyRadarSeriesLabels;
}

export interface FiggyRangeBarSeries {
    color: FiggyColor;
    style?: FiggyCategoryBarStyle;
    start: string;
    whiskers?: FiggyRangeWhiskers | null;
    color_by?: FiggyRangeColor;
    progress?: FiggyRangeProgress | null;
    connector?: FiggyRangeConnector | null;
    slot_width?: number | null;
    labels?: FiggyCategoryBarSeriesLabels;
}

export interface FiggyRangeLinkSeries {
    bars: string;
    color: FiggyColor;
    width: number;
    head: number;
    inset: number;
    links?: FiggyRangeLink[];
}

export interface FiggyRgbImageSeries {
    red: FiggyMatrixRef;
    green: FiggyMatrixRef;
    blue: FiggyMatrixRef;
    range?: [number, number];
    shading?: FiggyShading;
    opacity?: number;
}

export interface FiggyStem {
    baseline: number;
    direction?: FiggyCategoryBarDirection;
    color: FiggyColor;
    width: number;
    line_style?: FiggyLineStylePreset;
}

export interface FiggyStreamlineSeries {
    line: FiggyDataLineStyleConfig;
    arrows?: FiggyStreamlineArrows | null;
    color_map?: FiggyPointColorMap | null;
}

export interface FiggySurfaceStyle {
    color_matrix?: FiggyMatrixRef | null;
    wireframe?: FiggySurfaceWireframe | null;
    material: FiggyMaterial;
    gloss: number;
    texture_strength: number;
    texture_scale: number;
    emphasis_brightness: number;
}

export interface FiggyTernarySeries {
    c_column: string;
    scatter?: FiggyDataScatterStyleConfig | null;
    line?: FiggyDataLineStyleConfig | null;
    region?: FiggyTernaryRegionStyle | null;
}

export interface FiggyTriMeshSeries {
    triangles: string;
    values: FiggyMeshValues;
    fill?: FiggyFieldFillConfig | null;
    contour?: FiggyContourConfig | null;
    surface?: FiggySurfaceStyle | null;
}

export interface FiggyVectorSeries {
    components: FiggyVectorComponents;
    style: FiggyVectorStyle;
}

export type FiggyAnchor =
| { Data: { x: number; y: number; } }
| { Ratio: { x: number; y: number; } };

export type FiggyAnnotationAxis =
| "X"
| "Y";

export interface FiggyAnnotationLineStyle {
    color: FiggyColor;
    width: number;
    style: FiggyLineStylePreset;
}

export interface FiggyArrowStyle {
    line: FiggyAnnotationLineStyle;
    head_length: number;
    head_width: number;
}

export interface FiggyBoxStyle {
    fill: FiggyColor;
    border_color: FiggyColor;
    border_width: number;
    padding: number;
}

export type FiggyNoteAlign =
| "TopLeft"
| "Top"
| "TopRight"
| "Left"
| "Center"
| "Right"
| "BottomLeft"
| "Bottom"
| "BottomRight";

export interface FiggyShapeStyle {
    fill?: FiggyColor | null;
    border: FiggyAnnotationLineStyle;
    below: boolean;
}

export interface FiggyMathNode {
    id: number;
    kind: FiggyMathKind;
}

export interface FiggyMathSlot {
    id: number;
    slot: number;
}

export type FiggyFeynmanLabelPart =
| "vertex"
| "propagator"
| "momentum";

export type FiggyLabelPart =
| "level"
| "transition"
| "limit"
| "band";

export type FiggyViolinSide =
| "Both"
| "Low"
| "High";

export type FiggyDecorationId =
| "DataArea"
| { DataAreaEdge: FiggySide }
| "ChartTitle"
| { Axis: FiggySide }
| { AxisLabel: FiggySide }
| { AxisTitle: FiggySide }
| "Legend"
| { RadialLabel: FiggyRadialTarget }
| { DataLabel: { category_id: string; series_id: string; } }
| { SpokeLabel: { category_id: string; } }
| { Overlay: { layer: number; inner: FiggyDecorationId; } }
| { Annotation: number };

export interface FiggyDecorationOffset {
    element: FiggyDecorationId;
    offset: [number, number];
}

export interface FiggyRectF {
    x: number;
    y: number;
    width: number;
    height: number;
}

export type FiggyMaterial =
| "Flat"
| "Matte"
| "Ceramic"
| "BrushedMetal"
| "Paper"
| "Wood"
| "SatinMetal"
| "Toon"
| "Enamel"
| "Hatch"
| "Pearl";

export interface FiggyRadialOutline {
    rim: boolean;
    separators: boolean;
    emphasis: boolean;
    width: number;
    color: FiggyColor;
}

export type FiggyAxisPreset =
| "BoxedInward"
| "BoxedOutward"
| "OpenOutward"
| "OpenInward"
| "Minimal"
| "Hidden"
| "Grotrian";

export interface FiggyColorBarTheme {
    border: FiggyColor;
    border_width: number;
    thickness: number;
    length: number;
    gap: number;
    ticks: FiggyTickVisibility;
    label_size: number;
    title_size: number;
}

export interface FiggyGridTheme {
    major_x: FiggyGridLine;
    major_y: FiggyGridLine;
    minor_x: FiggyGridLine;
    minor_y: FiggyGridLine;
}

export interface FiggyHighlightTheme {
    color: FiggyColor;
    outline_width_px: number;
    point_radius_extra_px: number;
    contour_width_extra_px: number;
}

export interface FiggyBarTheme {
    border_color: FiggyColor;
    border_width: number;
    gap: number;
    material: FiggyMaterial;
    corner_radius: number;
    texture_strength: number;
    gloss: number;
    outline: boolean;
    outline_width: number;
    outline_color: FiggyColor;
    color_by_category: boolean;
}

export interface FiggyBoxTheme {
    material: FiggyMaterial;
    gloss: number;
    ink: FiggyColor;
    outline: boolean;
    outline_width: number;
    median_width: number;
    whisker_width: number;
    caps: boolean;
    violin_outline: boolean;
    mean_color: FiggyColor;
    outlier_color: FiggyColor;
    point_size: number;
    point_opacity?: number | null;
    color_by_category: boolean;
}

export interface FiggyEnergyLevelTheme {
    axis_preset: FiggyAxisPreset;
    level_width: number;
    limit_color: FiggyColor;
    limit_width: number;
    transition_color: FiggyColor;
    transition_width: number;
    head_length?: number | null;
    head_width?: number | null;
    band_fill: FiggyColor;
    level_labels?: FiggyTextLook | null;
    transition_labels?: FiggyTextLook | null;
    limit_labels?: FiggyTextLook | null;
    band_labels?: FiggyTextLook | null;
    group_headers?: FiggyTextLook | null;
    column_labels?: FiggyTextLook | null;
    continuum_fill?: FiggyColor | null;
}

export interface FiggyFeynmanTheme {
    axis_preset: FiggyAxisPreset;
    width: number;
    wave: FiggyWiggle;
    coil: FiggyWiggle;
    head_length: number;
    head_width: number;
    dot_radius: number;
    label_scale: number;
    photon?: FiggyColor | null;
    gluon?: FiggyColor | null;
    boson?: FiggyColor | null;
    scalar?: FiggyColor | null;
    vertex_labels?: FiggyTextLook | null;
    line_labels?: FiggyTextLook | null;
}

export interface FiggyFieldTheme {
    colormap: FiggyColorMap;
    nan_color: FiggyColor;
    fill_opacity?: number | null;
    contour_color?: FiggyColor | null;
    contour_width: number;
    contour_shade?: number | null;
    contour_label_color: FiggyColor;
    contour_label_size: number;
    contour_label_padding: number;
    contour_label_background?: FiggyColor | null;
    unfilled_contour_color?: FiggyColor | null;
    unfilled_contour_label_color?: FiggyColor | null;
}

export interface FiggyLineTheme {
    line_width: number;
    fill_opacity?: number | null;
    marker_size: number;
    marker_opacity?: number | null;
    stem_width: number;
    stem_opacity?: number | null;
    error_bar_width: number;
    error_cap_width: number;
    error_cap_size: number;
}

export interface FiggyParallelTheme {
    name_size: number;
    label_backdrop?: FiggyColor | null;
    line_opacity?: number | null;
}

export interface FiggyRadarTheme {
    line_width_px?: number | null;
    marker_size_px?: number | null;
    fill_opacity?: number | null;
}

export interface FiggyRangeBarTheme {
    up?: FiggyColor | null;
    down?: FiggyColor | null;
    total?: FiggyColor | null;
    states: FiggyColor[];
    whisker_width: number;
    connector_color: FiggyColor;
    connector_width: number;
    remaining_opacity?: number | null;
}

export interface FiggySurfaceTheme {
    material: FiggyMaterial;
    gloss: number;
    wireframe: boolean;
    wireframe_color: FiggyColor;
    wireframe_width: number;
}

export interface FiggyTernaryTheme {
    regions: FiggyColor[];
    region_opacity: number;
    region_outline?: [FiggyColor, number] | null;
}

export interface FiggyVectorTheme {
    width_px: number;
    head_length_px: number;
    head_width_px: number;
}

export interface FiggyBoxSummary {
    q1: number;
    median: number;
    q3: number;
    whisker_low: number;
    whisker_high: number;
    mean?: number | null;
    sample_count?: number | null;
    median_ci?: [number, number] | null;
    outliers?: number[];
}

export type FiggyBoxOutlierShape =
| "Circle"
| "Square";

export interface FiggyRadarSeriesStyle {
    line_width_px?: number | null;
    fill?: FiggyColor | null;
    marker?: FiggyRadarMarker | null;
    marker_size_px?: number | null;
    fill_opacity?: number | null;
}

export type FiggyRadarGridShape =
| "Polygon"
| "Circle";

export type FiggyRadarMarker =
| "None"
| "Circle"
| "Square";

export interface FiggyAxisBreak {
    from: number;
    to: number;
}

export type FiggyAxisBreakStyle =
| "Continuous"
| "Panels";

export type FiggyBreakMark =
| "None"
| { Slash: { size: number; color?: FiggyColor | null; width: number; } };

export type FiggyPieceSizing =
| "by_value"
| "equal"
| { weights: number[] };

export type FiggyProbabilityScale =
| "Normal"
| "Weibull"
| "Logistic";

export type FiggyCategoryBandEvery =
| "Alternate";

export interface FiggyCategoryGroup {
    label: FiggyRichText;
    first: string;
    last: string;
    bracket?: boolean;
}

export type FiggyLabelClearanceMode =
| "Auto"
| "Keep";

export type FiggyLabelFormat =
| "Decimal"
| "Scientific"
| "Power"
| { Timestamp: FiggyTimestampLabelFormat }
| "Degrees"
| "Radians"
| "Percent"
| { Plain: FiggyPlainNumberFormat }
| { Auto: FiggyAutoNumberFormat };

export interface FiggyParallelAxis {
    min: number;
    max: number;
    inverted?: boolean;
    scale?: FiggyAxisScale;
    label_offset?: [number, number];
}

export type FiggyAngleUnit =
| "Degrees"
| "Radians";

export type FiggyGridShape =
| "Circle"
| "Polygon";

export type FiggyPolarInterpolation =
| "Chord"
| { Arc: { pieces: number; } };

export type FiggyProjection3d =
| "Orthographic"
| "Perspective";

export interface FiggyBoxPlotSeriesLabels {
    placement: FiggyBoxPlotLabels;
    decimals: number;
    value_suffix: string;
    text?: string[];
    offsets?: [number, number][];
}

export interface FiggyBoxPoints {
    positions: string;
    values: string;
    style?: FiggyBoxPointsStyle;
}

export interface FiggyViolin {
    body: FiggyViolinBody;
    box_width?: number;
}

export interface FiggyCategoryBarSeriesLabels {
    placement: FiggyCategoryBarLabels;
    decimals: number;
    value_suffix: string;
    text?: string[];
    offsets?: [number, number][];
    contrast_ink?: [FiggyColor, FiggyColor] | null;
}

export interface FiggyContourLabelConfig {
    visible: boolean;
    font_size: number;
    color?: FiggyColor;
    format: FiggyLabelFormat;
    significant_digits: number;
    spacing_px: number;
    anchors: FiggyContourLabelAnchor[];
    bg_color?: FiggyColor | null;
    bg_padding_px?: number;
}

export interface FiggyDataErrorBarPointStyleConfig {
    error_bar_color?: FiggyColor | null;
    error_bar_width?: number | null;
    error_bar_cap_size?: number | null;
    cap_width?: number | null;
}

export type FiggyDataErrorBarPointStyleOverride = {
    index: number;
} & FiggyDataErrorBarPointStyleConfig;

export type FiggyLineFill =
| { ToBaseline: number }
| { ToSeries: string };

export type FiggyLineInterpolation =
| "Linear"
| "StepPre"
| "StepPost"
| "StepMid";

export interface FiggyDataScatterPointStyleConfig {
    point_color?: FiggyColor | null;
    point_shape?: FiggyScatterShape | null;
    point_size?: number | null;
}

export type FiggyDataScatterPointStyleOverride = {
    index: number;
} & FiggyDataScatterPointStyleConfig;

export interface FiggyPointColorMap {
    column: string;
}

export interface FiggyPointSizeMap {
    column: string;
    domain_min: number;
    domain_max: number;
    min_px: number;
    max_px: number;
    scale?: FiggySizeScale;
}

export type FiggyScatterShape =
| "Circle"
| "Square"
| "Triangle"
| "Diamond"
| "Cross"
| "CircleFilled"
| "SquareFilled"
| "TriangleFilled"
| "DiamondFilled"
| "TriangleDown"
| "TriangleLeft"
| "TriangleRight"
| "Plus"
| "Pentagon"
| "Hexagon"
| "Octagon"
| "Star"
| "TriangleDownFilled"
| "TriangleLeftFilled"
| "TriangleRightFilled"
| "PlusFilled"
| "CrossFilled"
| "PentagonFilled"
| "HexagonFilled"
| "OctagonFilled"
| "StarFilled";

export interface FiggyEnergyLevel {
    id: string;
    column: string;
    configuration?: string;
    term?: string;
    j?: string;
    g?: number | null;
    prefix?: string;
    energy: number;
    suffix?: string;
    uncertainty?: number | null;
    reference?: string;
    role?: FiggyLevelRole;
    label?: FiggyRichText | null;
    label_offset?: [number, number];
}

export interface FiggyEnergyLevelStyle {
    level?: FiggyLevelStrokeStyle;
    limit?: FiggyAnnotationLineStyle;
    transition?: FiggyTransitionArrowStyle;
    label_side?: FiggyLevelLabelSide;
    picked_width_scale?: number;
    band?: FiggyLevelBandStyle;
    wavelength_labels?: FiggyWavelengthLabels | null;
}

export interface FiggyIonizationLimit {
    id: string;
    energy: number;
    label?: FiggyRichText | null;
    label_offset?: [number, number];
    uncertainty?: number | null;
    reference?: string;
}

export interface FiggyLevelBand {
    id: string;
    column: string;
    first: string;
    last: string;
    label?: FiggyRichText | null;
    label_offset?: [number, number];
}

export type FiggyLevelView =
| "Main"
| "Components";

export interface FiggyTransition {
    id: string;
    lower: string;
    upper: string;
    label?: FiggyRichText | null;
    label_offset?: [number, number];
    value?: number | null;
    x_offset?: number;
    color?: FiggyColor | null;
    /** Shaft width override in logical pixels, finite and positive; omitted inherits `style.transition.width`. */
    width_px?: number | null;
    wavelength?: number | null;
    wavelength_uncertainty?: number | null;
    intensity?: string;
    aki?: number | null;
    accuracy?: string;
    line_type?: string;
    tp_reference?: string;
    line_reference?: string;
}

export interface FiggyFeynmanLayout {
    direction?: FiggyTimeDirection;
}

export interface FiggyFeynmanStyle {
    color: FiggyColor;
    width: number;
    wave: FiggyWiggle;
    coil: FiggyWiggle;
    head_length: number;
    head_width: number;
    dot_radius: number;
    loop_radius: number;
    fan_step: number;
    picked: FiggyFeynmanPicked;
    label_scale?: number;
}

export interface FiggyFeynmanVertex {
    id: string;
    role?: FiggyVertexRole;
    at?: [number, number] | null;
    marker?: FiggyVertexMarker | null;
    label?: FiggyRichText | null;
    label_offset?: [number, number];
}

export interface FiggyPropagator {
    id: string;
    from: string;
    to: string;
    particle: FiggyParticleLine;
    bend?: number | null;
    label?: FiggyRichText | null;
    label_offset?: [number, number];
    momentum?: FiggyMomentumArrow | null;
    color?: FiggyColor | null;
    width_px?: number | null;
}

export type FiggyFillMode =
| "Continuous"
| "Bands";

export type FiggyShading =
| "Flat"
| "Interpolated";

export interface FiggyDataBarStyleConfig {
    fill_color: FiggyColor;
    border_color: FiggyColor;
    border_width: number;
    baseline: number;
    gap_px: number;
    width_ratio?: number;
    orientation: FiggyBarOrientation;
    bar_style_overrides?: FiggyDataBarStyleOverride[] | null;
}

export type FiggyGridLayout =
| "Edges"
| "Centers"
| "Hexagonal";

export type FiggyMatrixOrientation =
| "ColumnsAreX"
| "ColumnsAreY";

export interface FiggyRadarSeriesLabels {
    placement: FiggyRadarLabels;
    decimals: number;
    value_suffix: string;
    text?: string[];
    offsets?: [number, number][];
}

export type FiggyRangeColor =
| "Single"
| { Direction: { up: FiggyColor; down: FiggyColor; total?: FiggyRangeTotal | null; } }
| { State: { column: string; styles: FiggyRangeStateStyle[]; } }
| { ByRow: { colors: FiggyColor[]; } };

export interface FiggyRangeConnector {
    color: FiggyColor;
    width: number;
}

export interface FiggyRangeProgress {
    column: string;
    remaining_opacity: number;
}

export interface FiggyRangeWhiskers {
    low: string;
    high: string;
    width: number;
    color?: FiggyColor | null;
}

export interface FiggyRangeLink {
    from: number;
    to: number;
    exit_fraction?: number | null;
}

export interface FiggyStreamlineArrows {
    spacing_px: number;
    head_length_px: number;
    head_width_px: number;
}

export interface FiggySurfaceWireframe {
    color: FiggyColor;
    width: number;
}

export interface FiggyTernaryRegionStyle {
    color: FiggyColor;
    opacity: number;
}

export interface FiggyMeshValues {
    column: string;
    at: FiggyMeshValueLocation;
}

export type FiggyVectorComponents =
| { Points: { u: string; v: string; w?: string | null; } }
| { Grid: { u: FiggyMatrixRef; v: FiggyMatrixRef; } };

export interface FiggyVectorStyle {
    color: FiggyColor;
    width_px: number;
    scale: FiggyVectorScale;
    pivot?: FiggyVectorPivot;
    head_length_px: number;
    head_width_px: number;
    min_length_px?: number;
    color_map?: FiggyVectorColorMap | null;
    auto_scale?: boolean;
}

export type FiggyMathKind =
| { Math: FiggyMathStyle }
| { Frac: FiggyFracStyle }
| { Binom: FiggyFracStyle }
| "Sqrt"
| "Scripts"
| { BigOp: FiggyLimits }
| { OpName: FiggyLimits }
| { Delim: { open: string; close: string; } }
| "Middle"
| { Sized: { level: number; class: FiggyMathClass; } }
| { Accent: FiggyAccentKind }
| { Over: FiggyOverUnder }
| { Under: FiggyOverUnder };

export interface FiggyGridLine {
    show: boolean;
    color: FiggyColor;
    width: number;
    style: FiggyLineStylePreset;
}

export interface FiggyTextLook {
    color: FiggyColor;
    size: number;
}

export interface FiggyWiggle {
    amplitude: number;
    wavelength: number;
}

export interface FiggyAutoNumberFormat {
    uniform_decimals?: boolean;
    notation?: FiggyExponentNotation;
    exponent_low?: number;
    exponent_high?: number;
}

export interface FiggyPlainNumberFormat {
    decimals?: number | null;
    trim_zeros?: boolean;
}

export interface FiggyTimestampLabelFormat {
    unit: FiggyTimestampUnit;
    timezone: FiggyTimestampZone;
    label: FiggyTimestampLabelMode;
    fractional: FiggyFractionalSecondDigits;
    tick_policy: FiggyTimestampTickPolicy;
    step?: FiggyCalendarStep | null;
    period_labels?: boolean;
}

export interface FiggyBoxPointsStyle {
    color: FiggyColor;
    size: number;
    shape: FiggyBoxOutlierShape;
    filled: boolean;
    jitter: number;
    offset: number;
}

export type FiggyViolinBody =
| { Symmetric: FiggyViolinHalf }
| { Split: { low?: FiggyViolinHalf | null; high?: FiggyViolinHalf | null; } };

export interface FiggyContourLabelAnchor {
    level_index: number;
    x: number;
    y: number;
    tx: number;
    ty: number;
}

export type FiggySizeScale =
| "Area"
| "Radius";

export type FiggyLevelRole =
| "Level"
| "Centroid"
| { Component: { multiplet: string; } };

export interface FiggyLevelBandStyle {
    fill: FiggyColor;
    inner_width: number;
}

export type FiggyLevelLabelSide =
| "Right"
| "Left"
| "Above";

export interface FiggyLevelStrokeStyle {
    color: FiggyColor;
    width: number;
    slot_fraction: number;
}

export interface FiggyTransitionArrowStyle {
    color: FiggyColor;
    width: number;
    head_length: number;
    head_width: number;
    direction: FiggyTransitionDirection;
    color_by_value?: boolean;
    label_knockout?: boolean;
    color_by_wavelength?: FiggySpectralColors | null;
}

export interface FiggyWavelengthLabels {
    format?: FiggyPlainNumberFormat;
    unit?: string | null;
    text: FiggyRichText;
}

export type FiggyTimeDirection =
| "LeftToRight"
| "BottomToTop";

export interface FiggyFeynmanPicked {
    color: FiggyColor;
    width_extra_px: number;
}

export type FiggyVertexMarker =
| "Hidden"
| "Dot"
| { Blob: { radius_px: number; fill?: FiggyColor | null; } }
| "Cross"
| "CircledCross";

export type FiggyVertexRole =
| "Internal"
| "Incoming"
| "Outgoing";

export interface FiggyMomentumArrow {
    label: FiggyRichText;
    side?: FiggyMomentumSide;
    reversed?: boolean;
    label_offset?: [number, number];
}

export type FiggyParticleLine =
| "Plain"
| "Fermion"
| "AntiFermion"
| "Photon"
| "ChargedBoson"
| "Gluon"
| "Scalar"
| "ChargedScalar"
| "Ghost"
| "Majorana"
| "Graviton"
| "DoubleLine";

export type FiggyBarOrientation =
| "Vertical"
| "Horizontal";

export type FiggyDataBarStyleOverride = {
    index: number;
} & FiggyDataBarBinStyleConfig;

export interface FiggyRangeStateStyle {
    color: FiggyColor;
}

export interface FiggyRangeTotal {
    column: string;
    color: FiggyColor;
}

export type FiggyMeshValueLocation =
| "Vertices"
| "Faces";

export type FiggyVectorColorMap =
| { Column: string }
| { Grid: FiggyMatrixRef };

export type FiggyVectorPivot =
| "Tail"
| "Middle"
| "Tip";

export type FiggyVectorScale =
| { Data: { factor: number; } }
| { Pixels: { px_per_unit: number; } };

export type FiggyAccentKind =
| "Fixed"
| "Wide";

export type FiggyFracStyle =
| "Auto"
| "Display"
| "Text";

export type FiggyLimits =
| "Auto"
| "Limits"
| "NoLimits";

export type FiggyMathClass =
| "Normal"
| "Alphabetic"
| "Binary"
| "Closing"
| "Diacritic"
| "Fence"
| "GlyphPart"
| "Large"
| "Opening"
| "Punctuation"
| "Relation"
| "Space"
| "Unary"
| "Vary"
| "Special";

export type FiggyMathStyle =
| "Text"
| "Display";

export type FiggyOverUnder =
| "Line"
| "Brace"
| "Arrow"
| "Set";

export type FiggyExponentNotation =
| "Scientific"
| "Engineering"
| "Power";

export type FiggyCalendarStep =
| "Day"
| { Week: { start: FiggyWeekday; } }
| "Month"
| "Quarter"
| "Year";

export type FiggyFractionalSecondDigits =
| "Auto"
| { Fixed: number };

export type FiggyTimestampLabelMode =
| "Auto"
| { Pattern: string }
| { Relative: { origin: number; prefix: string; } }
| { Custom: { origin: number; labels: string[]; } };

export type FiggyTimestampTickPolicy =
| "AutoCalendar"
| "NumericSpacing";

export type FiggyTimestampUnit =
| "Seconds"
| "Milliseconds"
| "Microseconds"
| "Nanoseconds";

export type FiggyTimestampZone =
| "Utc"
| { FixedOffsetMinutes: number };

export interface FiggyViolinHalf {
    curve: string;
    density: string;
    density_scale: number;
    style?: FiggyViolinStyle;
}

export interface FiggySpectralColors {
    unit: FiggyWavelengthUnit;
    ultraviolet: FiggyColor;
    infrared: FiggyColor;
}

export type FiggyTransitionDirection =
| "Emission"
| "Absorption"
| "None";

export type FiggyMomentumSide =
| "Left"
| "Right";

export interface FiggyDataBarBinStyleConfig {
    fill_color?: FiggyColor | null;
    border_color?: FiggyColor | null;
    border_width?: number | null;
    gap_px?: number | null;
    width_ratio?: number | null;
}

export type FiggyWeekday =
| "Monday"
| "Tuesday"
| "Wednesday"
| "Thursday"
| "Friday"
| "Saturday"
| "Sunday";

export interface FiggyViolinStyle {
    fill?: FiggyColor | null;
    outline: boolean;
    outline_width: number;
    outline_color: FiggyColor;
}

export type FiggyWavelengthUnit =
| "Nm"
| "Angstrom"
| "Um";



/**
 * Exact range selected by the renderer-owned automatic cursor.
 */
export class AutoStreamingRangeRequestResult {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    sameSelectionRequest(other: AutoStreamingRangeRequestResult): boolean;
    readonly encodings: string[];
    readonly lengths: Float64Array;
    readonly offsets: Float64Array;
    readonly revision: string;
    readonly sourceIds: string[];
    readonly sourceLengths: Float64Array;
    readonly sourceRevisions: Float64Array;
    readonly status: string;
    readonly submittedPrimitives: number;
    readonly totalPrimitives: number;
}

/**
 * Result of asking the renderer to start or coalesce one automatic draw.
 */
export class AutoStreamingRequestResult {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly jobId: string | undefined;
    readonly revision: string;
    readonly sourceIds: string[];
    readonly sourceRevisions: Float64Array;
    readonly status: string;
    readonly submittedPrimitives: number;
    readonly totalPrimitives: number;
}

/**
 * An open column transaction (#334), returned by
 * `FiggyChart.beginColumnsTransaction`: several chunked uploads, each
 * with its own mapped GPU staging buffer, and optionally the chart's next
 * Config and Series, installed by `commit(chart)` together or not at all.
 *
 * - `stage(chart, id, length, encoding, source_revision)` begins one
 *   column's upload, as `beginColumnUpload` begins one, on the chart that
 *   began the transaction. An id staged twice is refused.
 * - `push(id, offset, values)` writes a chunk into that column's staging,
 *   in index order, with the checks and codes of `ColumnUploadHandle.push`.
 * - `setState(config, series?)` stages the next Config and,
 *   when given, the next Series, which may read the staged columns.
 * - `commit(chart)` installs every column, the state and the picker in one
 *   renderer transaction; `cancel()` releases every staging buffer.
 *
 * A refused `stage`, `push` or `setState` changes nothing and leaves the
 * transaction open. After a commit, a cancel or a commit that failed, the
 * transaction is closed and every call but `cancel` throws with `code`
 * `"upload_closed"`. Every error carries `code` (the refusal's own, or
 * `"transaction_failed"` when it had none), `stage` (`"stage"`, `"push"`,
 * `"state"` or `"commit"`) and `column` (the id it concerns, or `null`); a
 * memory refusal keeps its `requested_bytes` and `limit_bytes` (and
 * `largest_free_bytes` and `total_free_bytes` where they apply). The number
 * of staged columns is not limited.
 */
export class ColumnTransaction {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Abandon the transaction and release every staging buffer. Nothing
     * was registered. Calling it on a closed transaction does nothing.
     */
    cancel(): void;
    /**
     * Install every staged column and the staged state on `chart`, the
     * chart that began the transaction, in one commit: the columns, the
     * Config and Series and the picker publish together, or nothing
     * changes — values, revisions, Config, Series, selection and the drawn
     * pixels stay as they were. Refused when a column is not complete
     * (`"invalid_chunk"`) or changed since it was staged (`"stale"`, its
     * `column` named), when the GPU cannot hold the columns
     * (`"budget_exceeded"`, `"pool_space"`, `"device_limit"`,
     * `"allocation_failed"`), or when the state, or without one the
     * chart's own Config and Series, does not hold against the staged
     * columns (`stage` `"state"`, with the code the setters give). A
     * monotonic chart takes no state here (`"monotonic_chart"`). The
     * transaction is closed either way.
     */
    commit(chart: FiggyChart): void;
    /**
     * Whether a state was staged with `setState`.
     */
    hasState(): boolean;
    /**
     * Whether the transaction is still open.
     */
    isOpen(): boolean;
    /**
     * The length in values of staged column `id`; `undefined` for an id
     * that is not staged.
     */
    length(id: string): number | undefined;
    /**
     * Write one chunk of staged column `id` at value `offset`: a
     * `Float32Array` for an `"f32"` column, a `Float64Array` for an `"f64"`
     * one, at most `max_chunk_bytes` bytes, starting at `written(id)`.
     * Refused with `code` `"invalid_chunk"` as `ColumnUploadHandle.push`
     * refuses a chunk, and for an id that is not staged; a refused chunk
     * changes nothing and the transaction stays open. The array is read in
     * place into the mapped staging buffer; nothing is copied on the way.
     */
    push(id: string, offset: number, values: Float32Array | Float64Array): void;
    /**
     * Stage the chart's next config (a `getConfig` object) and, when
     * `series` is given, its next series (a `getSeries` array); without
     * it the chart keeps its series. The commit installs them as
     * `setConfig` followed by `setSeries` would, legend included, after
     * checking them against the staged columns. A second call replaces
     * the first. A value that does not read is refused here and the
     * staged state stays as it was.
     */
    setState(config: FiggyConfig, series?: FiggySeriesConfig[]): void;
    /**
     * Stage a column on `chart`, the chart that began the transaction
     * (#499: `{ id, length, encoding, sourceRevision? }`, the object
     * `beginColumnUpload` takes without `maxChunkBytes`): `length` values
     * of `encoding` (`"f32"` or `"f64"`), replacing the column at
     * `sourceRevision` (`columnRevision(id)`, or `null` / absent for an
     * id that is not registered). One GPU staging
     * buffer of the column's size is created and held until the commit or
     * the cancel, as `beginColumnUpload` creates one; the codes are its
     * codes (`"stale"`, `"budget_exceeded"`, `"device_limit"`, …). An id
     * already staged is refused (`"registration_failed"`), as are a
     * streamed and a reserved id. The `<figgy-chart>` element passes its
     * chart itself: there it is `stage(column)`.
     */
    stage(chart: FiggyChart, column: FiggyColumnStage): void;
    /**
     * How many columns are staged.
     */
    stagedCount(): number;
    /**
     * How many values of staged column `id` were written: the offset of
     * its next chunk. `undefined` for an id that is not staged.
     */
    written(id: string): number | undefined;
}

/**
 * An open chunked column upload (#311), returned by
 * `FiggyChart.beginColumnUpload`. It owns a mapped GPU staging buffer the
 * size of the column; `push` writes typed array chunks straight into it in
 * index order, and `commit(chart)` installs the column at once. Nothing is
 * registered before the commit. `cancel` (or dropping the handle with
 * `free()`) releases the staging buffer. After a commit, a cancel or a
 * commit that failed, the handle is closed and every call but `cancel`
 * throws with `code` `"upload_closed"`.
 */
export class ColumnUploadHandle {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Abandon the upload and release its staging buffer. Nothing was
     * registered. Calling it on a closed handle does nothing.
     */
    cancel(): void;
    /**
     * Install the column on `chart`, the chart that began the upload, as
     * one atomic insert or replacement: the series that read it redraw with
     * the new values. Refused, changing nothing, when a value was not
     * written (`"invalid_chunk"`), when `chart` is not the chart that began
     * the upload or the column changed since (`"stale"`), or when the GPU
     * cannot hold the column (the codes of `registerColumnF32`:
     * `"budget_exceeded"`, `"pool_space"`, `"device_limit"`,
     * `"allocation_failed"`). The handle is closed either way.
     */
    commit(chart: FiggyChart): void;
    /**
     * Whether the upload is still open.
     */
    isOpen(): boolean;
    /**
     * The column's length in values.
     */
    length(): number;
    /**
     * Write one chunk at value `offset`: a `Float32Array` for an `"f32"`
     * upload, a `Float64Array` for an `"f64"` one, at most
     * `max_chunk_bytes` bytes. Chunks arrive in order: `offset` must be
     * `written()`, so a chunk that overlaps written values, leaves a gap
     * or runs past the length is refused (`code` `"invalid_chunk"`), as is
     * one of the other array type. A refused chunk changes nothing; the
     * upload stays open. The array's values are read in place and written
     * into the mapped staging buffer; nothing is copied on the way.
     */
    push(offset: number, values: Float32Array | Float64Array): void;
    /**
     * How many values were written: the offset of the next chunk.
     */
    written(): number;
}

/**
 * The browser host of one radial document, exported to JavaScript as
 * `FiggyBoundedChart`.
 *
 * A chart made by [`Self::create`] requests its own adapter and device. A
 * chart made by [`Self::create_on`] draws on a `FiggyChart`'s device and
 * queue instead (#313): its own surface on its own canvas, the same
 * device-loss record, and the same GPU ledger and memory budget. Disposing
 * either chart (`free()`) drops only its own handles: the device lives while
 * the other holds it, and a dispose never destroys a device another chart
 * still draws on. Disposing the last chart on the device destroys it, since
 * figgy requested it, once the work submitted on it completes (#322).
 */
export class FiggyBoundedChart {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * The layer that receives pointer interaction.
     */
    activeLayer(): FiggyLayerRef;
    /**
     * Append an `Annotation` object and return its id (#499): an item
     * without one takes the first free `"annotation-<n>"`; an id another
     * annotation has throws `code` `"duplicate_id"`.
     */
    addAnnotation(item: FiggyAnnotation): string;
    /**
     * Append a text note at the plot's `corner` (a `NoteAlign` name:
     * `"TopLeft"`, `"Top"`, ..., `"BottomRight"`), its block inside the
     * plot, and return its id (#258, #499). `text` is a `RichText`
     * object; the note owns it. It is an ordinary text annotation.
     */
    addCornerNote(text: FiggyRichText, corner: string): string;
    /**
     * The compass name of annotation `id`'s live handle under a point.
     */
    annotationHandle(id: string, x: number, y: number): string | undefined;
    /**
     * The `id` of every annotation, in drawing order, as an array of
     * strings: `""` for an item without one (#315). Like
     * `FiggyChart.annotationIds`.
     */
    annotationIds(): string[];
    /**
     * Where an annotation that is not part of the document yet would be
     * drawn (#334), with the contract of `FiggyChart.annotationPreview`:
     * placed by the annotation layer's own placement code in the current
     * frame's anchor space, its text measured at the scale the canvas
     * shows the chart at. The document, the selection and the raster stay
     * as they are. `item` is an `Annotation`, the shape `addAnnotation`
     * takes, checked like `FiggyChart.annotationPreview` checks it
     * (codes `annotation_json`, `annotation_invalid`).
     *
     * Returns `{ kind, visible, drawn, canvas, document }`. `canvas`
     * is the shape in physical canvas pixels and `document` in document
     * logical pixels, each `{ shape, points | rect, bounds }`: `shape` is
     * `"text"` (`rect` `[x, y, w, h]`), `"arrow"` (`points`, its two ends)
     * or `"polygon"` (a shape's outline), and `bounds` is everything the
     * raster paints for it, labels included. The radial chart has no value
     * axes, so a reference line, a span and a data anchor are never drawn.
     * An item the raster would skip has `drawn: false` and the `reason`
     * `annotationWarnings` would give (`NonFinite`, `NoValueAxis`,
     * `OutOfRange`, `EmptyText`). `visible: false` (a hidden item) is
     * placed as it is drawn once shown.
     * JS: `const p = chart.annotationPreview(item);`
     */
    annotationPreview(item: FiggyAnnotation): FiggyAnnotationPreview;
    /**
     * The vertex handle (`"v<i>"`) of polygon annotation `id` under a
     * point.
     */
    annotationVertex(id: string, x: number, y: number): string | undefined;
    /**
     * Annotations the current frame skipped, as `[{ index, reason }]`.
     */
    annotationWarnings(): FiggyAnnotationWarning[];
    /**
     * The drawn annotations: `index`, `id`, `element`, `kind`, the
     * selection box `rect` and `handles` in physical canvas pixels, and
     * `selected`. Skipped items are listed by `annotationWarnings` instead.
     */
    annotations(): FiggyDrawnAnnotation[];
    /**
     * [`Self::apply_theme`] with the palette preset `cycle` on the
     * top-level slices instead of the family's colours (#357). Refused,
     * changing nothing, as [`Self::apply_theme`] refuses the name.
     */
    applyThemeWithPalette(name: string, cycle: ColorCycle): void;
    /**
     * Apply the radial member of the theme family `name` (#291, #295:
     * `gallery`, `cool-slate`, `midnight`, `warm-paper`, `dashboard` or
     * `dashboard-dark`, as
     * [`Self::theme_names`] lists them): the background, label look, material, view,
     * slice shape and outline, the palette on the top-level slices and the
     * theme's tint on the slices below them. Values, labels, the slice
     * structure and the kind stay. A name that is not a family changes
     * nothing and throws `code` `"theme_unknown_name"` with the family
     * `names`.
     */
    applyTheme(name: string): void;
    /**
     * Clear the decoration and data selections. The guides of a drag in
     * progress go with them (#440): they belong to the element they were
     * shown for.
     */
    clearSelection(): void;
    /**
     * A radial chart on `parent`'s device and queue (#313), drawn to its
     * own `canvas`: a promise of the `FiggyBoundedChart`, which validates
     * the document as [`Self::create`] does but requests no adapter and no
     * device.
     *
     * Lifetime: the chart holds clones of the parent's handles. Disposing
     * it (`free()`) never destroys the parent's device, and disposing the
     * parent leaves this chart drawing; the device lives while either
     * holds it, and disposing the last of them destroys it (#322). Both share one device-loss record, so a lost device fails
     * the next frame, export or pick of each with the loss, and one GPU
     * ledger and memory budget: the parent's `gpuMemoryStatus` counts
     * this chart's allocations, and the one budget bounds both charts.
     * Both submit to the one queue in call order; a wait on
     * either (`firstFrameReady`, an export) completes with the work
     * submitted before it, the other chart's included. An async call
     * (an export, a pick) borrows only this chart: while it is pending,
     * `free()` on this chart throws as on every wasm-bindgen object
     * (await it first), and disposing the parent does not cancel it.
     */
    static createOn(parent: FiggyChart, canvas: HTMLCanvasElement, family: string, document: FiggyRadialDocument, width: number, height: number): Promise<FiggyBoundedChart>;
    /**
     * A radial chart on its own device, drawn to `canvas`: `document` is
     * the radial document object (`getDocument`'s shape) and `width` x
     * `height` its logical size. One GPU surface; no kernel PNG transport
     * is used for interactive frames.
     */
    static create(canvas: HTMLCanvasElement, family: string, document: FiggyRadialDocument, width: number, height: number): Promise<FiggyBoundedChart>;
    /**
     * Renderer-measured bounds and resize handles of every decoration:
     * `[{ id, rect, handles }]`, rects `[x, y, width, height]` in physical
     * canvas pixels, as `FiggyChart.decorationBounds` reports them (#499).
     */
    decorations(): FiggyDecorationBox[];
    /**
     * Move annotation `id`, or one of its handles (a compass name or a
     * polygon vertex `"v<i>"`), by a pointer delta in physical canvas
     * pixels. Returns `false` for a rejected move; the document is
     * unchanged then.
     */
    dragAnnotation(id: string, dx: number, dy: number, handle?: string | null): boolean;
    /**
     * Move decoration (or annotation) `target`, or its resize `handle`, by
     * a pointer delta in physical canvas pixels; returns whether the
     * document changed. Inside a pointer gesture (`onPress` ..
     * `onRelease`) a move snaps to guides; outside one it is the delta.
     */
    dragDecoration(target: string, dx: number, dy: number, handle?: string | null): boolean;
    /**
     * [`Self::export_svg`] as one-page PDF bytes.
     */
    exportPdf(scale: number): Promise<Uint8Array>;
    /**
     * [`Self::export_png`] over another background (#313): `"document"`
     * (the chart's own, as `exportPng` draws it), `"transparent"` (no
     * background: only the slices, labels and annotations) or a colour
     * object `{ r, g, b, a }` (components `0..=1`). The override is the
     * export's alone: the document, its selection and the image on screen
     * are unchanged. Any other value throws `code` `"export_background"`
     * before anything is drawn.
     */
    exportPngWithBackground(scale: number, background: "document" | "transparent" | FiggyColor): Promise<Uint8Array>;
    /**
     * The chart as PNG bytes at `scale ×` its logical size, over the
     * document's own background.
     */
    exportPng(scale: number): Promise<Uint8Array>;
    /**
     * The chart as an SVG document at `scale ×` resolution: the slices and
     * background as one image, the title, labels, leader lines and
     * annotations as vector content.
     */
    exportSvg(scale: number): Promise<string>;
    /**
     * Submit one frame and wait for actual GPU completion. Hosts must await
     * this before publishing Ready; rejected completion (including device
     * loss) is returned to the caller instead of reporting an unusable chart.
     */
    firstFrameReady(): Promise<void>;
    frame(): void;
    /**
     * [`Self::get_document`] as JSON text, the saved form
     * `setDocumentJson` and `create` (after `JSON.parse`) read back.
     */
    getDocumentJson(): string;
    /**
     * The radial document as an object (`FiggyRadialDocument`, #499).
     */
    getDocument(): FiggyRadialDocument;
    /**
     * Fence display work independently of the host's serialized edits.
     */
    gpu_ready(): Promise<any>;
    /**
     * `true` while a decoration, an annotation or a slice is selected.
     */
    hasSelection(): boolean;
    /**
     * The id of the topmost drawn annotation under a point, or
     * `undefined`; `""` for an item without an id, as
     * `FiggyChart.hitAnnotation` reports it.
     */
    hitAnnotation(x: number, y: number): string | undefined;
    /**
     * The topmost decoration under a point, as its stable id, or
     * `undefined` (#499: the name and units of `FiggyChart.hitTest`).
     * While the annotation layer is active (and shown) its drawn items sit
     * on top of every decoration and answer as `"annotation_<n>"`, `<n>`
     * the item's place in the annotation list; on the base layer they are
     * not registered and clicks pass through them. Over drawn data the
     * plot area answers only while it is selected, so a press there picks
     * the data instead.
     *
     * Asynchronous: over the plot area it asks whether data is drawn
     * there, which the radial chart answers with its GPU pick.
     *
     * `x`, `y` are physical canvas pixels. Resolves to the plain id
     * string, not JSON.
     */
    hitTest(x: number, y: number): Promise<string | undefined>;
    /**
     * Let the host's layout mode target the plot area over plotted data.
     */
    hit_decoration(x: number, y: number, edit_area: boolean): Promise<string | undefined>;
    /**
     * Hover the data under a physical canvas point (`undefined` leaves the
     * chart) and advance the hover animation by `dt` seconds; resolves to
     * whether the chart changed. Asynchronous: the radial chart picks on
     * the GPU.
     */
    hover(x: number | null | undefined, y: number | null | undefined, dt: number): Promise<boolean>;
    /**
     * Pointer move by a physical canvas delta (#499, as `FiggyChart.onMove`):
     * drags or resizes what `onPress` pressed. A move without a press, or
     * one the element refuses, changes nothing.
     */
    onMove(dx: number, dy: number): void;
    /**
     * Pointer press at a physical canvas point (#499, as `FiggyChart.onPress`):
     * starts a gesture. A resize handle of the selected decoration or
     * annotation wins, then the decoration or annotation `hitTest` finds
     * is selected; `onMove` drags what was pressed until `onRelease`.
     * While the gesture lasts, moves snap to the canvas and plot centres
     * and to the other decorations (or annotations) within 6 px, and
     * `frame` draws the guides with the selection box (#440, #465); handle
     * drags do not snap. A press on nothing clears the decoration
     * selection. Resolves to whether something is selected.
     *
     * Asynchronous: over the plot area it asks the GPU pick whether data
     * is drawn there.
     */
    onPress(x: number, y: number): Promise<boolean>;
    /**
     * Pointer release (#499, as `FiggyChart.onRelease`): ends the gesture;
     * the guides go and the next `frame` draws without them.
     */
    onRelease(): void;
    /**
     * Select the data under a physical canvas point (or, with `toggle`,
     * toggle it off) and resolve to the selection: the slice, or `null`.
     * Asynchronous: the radial chart picks on the GPU, like
     * `FiggyChart.pickData`.
     */
    pick(x: number, y: number, toggle: boolean): Promise<FiggyRadialTarget | null>;
    /**
     * The `Anchor` at a physical canvas point for `"Data"` or `"Ratio"`;
     * `null` when the point has no such position (a radial chart has no
     * data anchors).
     */
    pointerToAnchor(x: number, y: number, kind: string): FiggyAnchor | null;
    /**
     * Rewrite the automatic slice labels from the document's values and
     * label format (#313): each generated text (`text_generated`) and each
     * missing one, as `RadialChart::regenerate_labels` writes them; a text
     * the host wrote stays. With `rewrite_user_text`, every text is
     * rewritten, the host's included (`RadialChart::format_labels`).
     * `setDocument` already regenerates the generated texts of the
     * document it is given; this is the call for an explicit rewrite.
     */
    regenerateLabels(rewriteUserText: boolean): void;
    /**
     * Remove annotation `id`; the selection follows or clears.
     */
    removeAnnotation(id: string): void;
    /**
     * Put the decoration `id` (an id [`Self::decorations`] lists, such as
     * `"chart_title"` or `"radial_label_0_1"`) back where the layout places
     * it (#313): its stored offset is removed, and for `"data_area"` the
     * explicit plot region too (`DecorationLayout::reset`). Not a drag by
     * the negative offset: nothing is left stored. Returns whether the
     * document changed. An unknown id, and an annotation (which has a
     * position of its own, not an offset), throw.
     */
    resetDecorationPosition(id: string): boolean;
    /**
     * The compass name of decoration (or annotation) `target`'s resize
     * handle under a point, or `undefined`. `x`, `y` are physical canvas
     * pixels.
     */
    resizeHandle(target: string, x: number, y: number): string | undefined;
    resize(width: number, height: number): void;
    /**
     * Select annotation `id` (`decorations.selected = Annotation(index)`)
     * or none. Clears the data and decoration selections like
     * `selectDecoration`. An unknown id throws `code` `"not_found"`.
     */
    selectAnnotation(id?: string | null): void;
    /**
     * Select a decoration by the id `hitTest` reported, or none.
     * An `"annotation_<n>"` id selects that drawn annotation
     * (`decorations.selected = Annotation(n)`).
     */
    selectDecoration(target?: string | null): void;
    /**
     * The id of the selected annotation, or `undefined`.
     */
    selectedAnnotation(): string | undefined;
    /**
     * Set the layer that receives pointer interaction: `"Base"` or
     * `"Annotations"` (the radial chart has no overlays, so an
     * `{ "Overlay": n }` is stored as `"Base"`). A change clears the
     * decoration selection (`decorations.selected`, an annotation
     * included); the data selection is kept. Returns the stored layer.
     * Drawn pixels never depend on it.
     */
    setActiveLayer(layer: FiggyLayerRef): FiggyLayerRef;
    /**
     * Replace annotation `id` with an `Annotation` object; the item keeps
     * `id` when it has none. Refused, changing nothing, as
     * `FiggyChart.setAnnotation` refuses.
     */
    setAnnotation(id: string, item: FiggyAnnotation): void;
    /**
     * Show or hide the whole annotation layer without re-rasterizing it.
     */
    setAnnotationsVisible(visible: boolean): void;
    /**
     * [`Self::set_document`] from JSON text, the form `getDocumentJson`
     * writes.
     */
    setDocumentJson(text: string, width: number, height: number): void;
    /**
     * Replace the document with `document` (an object) at logical size
     * `width` x `height`: validated and prepared before the SSOT changes,
     * so the old chart stays on failure.
     */
    setDocument(document: FiggyRadialDocument, width: number, height: number): void;
    /**
     * Hold or release the snap modifier (Alt / Option, #440): while it is
     * held, a drag follows the pointer exactly and shows no guide;
     * released, the gesture in progress snaps again. A host calls it from
     * its key or pointer events (`event.altKey`).
     *
     * JS: `chart.setSnapModifier(event.altKey);`
     */
    setSnapModifier(held: boolean): void;
    /**
     * Move the data selection to the next slice with a value (#499, the
     * signature of `FiggyChart.stepSelection`): `dx` or, when `dx` is 0,
     * `dy` gives the direction (positive steps forward, negative back),
     * wrapping at either end. Returns whether the selection moved;
     * `(0, 0)` moves nothing.
     */
    stepSelection(dx: number, dy: number): boolean;
    /**
     * The chart families `create` opens, as an array of strings (#315):
     * `["radial"]`. The categorical, box plot and radar families moved to
     * `FiggyChart` (`setCategoricalDocument`, `setBoxplotDocument`,
     * `setRadarDocument`); passing one of them to `create` is an error
     * naming that method.
     *
     * JS: `FiggyBoundedChart.supportedFamilies() // ["radial"]`
     */
    static supportedFamilies(): string[];
    /**
     * The theme names (#291, #295), as an array of strings: the four
     * families.
     */
    themeNames(): string[];
}

export class FiggyChart {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Reserve or inspect the next exact range request. Repeated calls
     * return the same ranges until `_autoStreamChartSubmitRanges`.
     */
    _autoStreamChartRequestRanges(): AutoStreamingRangeRequestResult;
    /**
     * Advance at most one renderer-selected automatic chunk. The typed
     * arrays are borrowed only for this call.
     */
    _autoStreamChartStep(ids: string[], revisions: Float64Array, sources: Array<any>): StreamingStepResult;
    /**
     * Submit exactly the typed-array chunks named by the pending range
     * request. The arrays are borrowed for this call only.
     */
    _autoStreamChartSubmitRanges(ids: string[], revisions: Float64Array, sourceLengths: Float64Array, offsets: Float64Array, sources: Array<any>): StreamingStepResult;
    /**
     * Begin an independent replay of the completed stream. The facade
     * supplies only renderer-requested ranges between these calls.
     */
    _beginStreamExport(scale: number, maxPrimitivesPerChunk: number): StreamingOperationHandle;
    /**
     * Start or restart this chart's exact streaming surface and renderer-
     * owned CPU cursor. No LOD or downsampling is performed.
     */
    _beginStreaming(maxPrimitivesPerChunk: number): void;
    _cancelStreamOperationAndWait(handle: StreamingOperationHandle): Promise<void>;
    /**
     * Cancel this chart and resolve only after its submitted work and
     * retired renderer-owned surfaces have crossed the completion fence.
     */
    _cancelStreamingAndWait(): Promise<void>;
    _cancelStreaming(): void;
    _discardStreamSelectionRequest(request: AutoStreamingRangeRequestResult): void;
    _finishStreamExport(handle: StreamingOperationHandle): Promise<Uint8Array>;
    /**
     * Ask the renderer to draw the latest chart state. Decoration-only
     * changes reuse the active accumulation; data, series, view, target,
     * and chunk-budget changes replace it after successful preflight.
     */
    _requestAutoStreamingChart(maxPrimitivesPerChunk: number): AutoStreamingRequestResult;
    /**
     * Start a two-phase resident or mixed closure replacement. Existing
     * authority remains live until the range cursor completes.
     */
    _requestResidentStreamHandoff(ids: string[], revisions: Float64Array, lengths: Float64Array, encodings: string[], maxPrimitivesPerChunk: number): AutoStreamingRequestResult;
    /**
     * Synchronous fit request routing, allowing the facade to wait for
     * renderer progress without holding a wasm mutable borrow.
     */
    _requestStreamAutoFit(padding: number): boolean;
    _setStreamChunkBudget(primitives: number): void;
    _setStreamOperationChunkBudget(handle: StreamingOperationHandle, maxPrimitives: number): void;
    _streamOperationRequestRanges(handle: StreamingOperationHandle): AutoStreamingRangeRequestResult;
    _streamOperationSubmitRanges(handle: StreamingOperationHandle, ids: string[], revisions: Float64Array, sourceLengths: Float64Array, offsets: Float64Array, sources: Array<any>): StreamingStepResult;
    /**
     * Independent selected-row request; it never advances the data cursor.
     */
    _streamSelectionRequestRanges(): AutoStreamingRangeRequestResult;
    _streamSelectionSubmitRanges(request: AutoStreamingRangeRequestResult, ids: string[], revisions: Float64Array, sourceLengths: Float64Array, offsets: Float64Array, sources: Array<any>): void;
    /**
     * Advance at most one renderer-selected chunk. `sources` contains the
     * original replayable typed arrays; only the requested range is read
     * directly into mapped staging, and no owned CPU data mirror is made.
     */
    _streamStep(ids: string[], revisions: Float64Array, sources: Array<any>): StreamingStepResult;
    /**
     * Wake after work already submitted to this queue completes. The
     * returned promise owns only its completion receiver, not a chart or
     * renderer borrow. Resolving does not service receipts or draw a frame.
     */
    _streamingGpuReady(): Promise<void>;
    _suspendStreamSelection(): void;
    /**
     * The layer that receives pointer interaction, with the out-of-range
     * fallback applied.
     * JS: `chart.activeLayer()`
     */
    activeLayer(): FiggyLayerRef;
    /**
     * Append an `Annotation` (an object, the shape `getConfig` holds) and
     * return its id (#499). An item without an `id` takes the first free
     * `"annotation-<n>"`; an id another annotation has throws `code`
     * `"duplicate_id"` and changes nothing.
     */
    addAnnotation(item: FiggyAnnotation): string;
    /**
     * Append a text note at the plot's `corner` (a `NoteAlign` name:
     * `"TopLeft"`, `"Top"`, ..., `"BottomRight"`), its block inside the
     * plot, and return its id (#258, #499: the first free
     * `"annotation-<n>"`). `text` is a `RichText` object, the shape
     * `getConfig` holds; the note owns it, such as the unit of the
     * chart's values. It is an ordinary text annotation: move, hide or
     * edit it as one.
     * JS: `const id = chart.addCornerNote(text, "BottomRight");`
     */
    addCornerNote(text: FiggyRichText, corner: FiggyNoteAlign): string;
    /**
     * The compass name (`"W"`, `"E"`, ...) of annotation `id`'s handle
     * under a point, or none. Only the handles `annotations` lists are
     * live: a span's two edges, a line's two value handles, an arrow's
     * two endpoints.
     *
     * `x`, `y` are physical canvas pixels. Returns a plain string, not JSON.
     */
    annotationHandle(id: string, x: number, y: number): string | undefined;
    /**
     * The `id` of every annotation, in drawing order, as an array of
     * strings: `""` for an item without one (#315). An id is the host's
     * label (`Annotation.id`), kept by every edit and by serialization,
     * so it survives reordering and removal of other items. Every
     * annotation method takes it (#499).
     *
     * JS: `const ids = chart.annotationIds(); // ["peak", "", "note-1"]`
     */
    annotationIds(): string[];
    /**
     * Where an annotation that is not part of the document yet would be
     * drawn (#312), placed by the annotation layer's own placement code
     * from the document as the canvas shows it: the document, the
     * selection, the undo state and the raster stay as they are. `item` is
     * an `Annotation`, the shape `addAnnotation` takes.
     *
     * Returns `{ kind, visible, drawn, canvas, document }`. `canvas`
     * is the shape in physical canvas pixels and `document` in document
     * pixels, each `{ shape, points | rect, bounds }`: `shape` is `"line"`
     * (a reference line's two ends), `"span"` or `"text"` (`rect`
     * `[x, y, w, h]`), `"arrow"` (`from`, `to`) or `"polygon"` (a shape's
     * outline clipped to the plot), and `bounds` is everything the raster
     * paints for it, labels included. A span or a reference line on a
     * broken axis is reported whole, before its gaps are cut out. An item
     * the raster would skip has `drawn: false` and the `reason`
     * `annotationWarnings` would give (`NonFinite`, `NoValueAxis`,
     * `OutOfRange`, `EmptyText`). `visible: false` (a hidden item) is
     * placed as it is drawn once shown.
     * JS: `const p = chart.annotationPreview(item);`
     */
    annotationPreview(item: FiggyAnnotation): FiggyAnnotationPreview;
    /**
     * The vertex handle (`"v<i>"`) of polygon annotation `id` under a
     * point, or none: a polygon's handles are its vertices.
     *
     * `x`, `y` are physical canvas pixels. Returns a plain string, not JSON.
     */
    annotationVertex(id: string, x: number, y: number): string | undefined;
    /**
     * Annotations the current raster skipped, as `[{id, index, reason}]`
     * with `reason` one of `NonFinite`, `NoValueAxis`, `OutOfRange`,
     * `EmptyText`.
     */
    annotationWarnings(): FiggyAnnotationWarning[];
    /**
     * The drawn annotations of the current frame as JSON: `index`, `id`,
     * `kind`, the selection box `rect` and its `handles` in physical
     * canvas pixels, and `selected`. Items the raster skipped are
     * absent here and listed by `annotationWarnings`.
     */
    annotations(): FiggyDrawnAnnotation[];
    /**
     * The append call of a monotonic group (#271). `samples` is
     * `{ group, data, stride?, columns? }` (#499): `data` holds only the
     * new samples of every channel, in either layout of `setMonotonic`;
     * the samples continue the grid of the full call, so they carry no
     * `start` or `interval`. `options` is `{ sliding? }`: with `sliding`,
     * the window keeps its length and the chart's x range moves by
     * exactly the new samples' span; the host may drop every sample
     * before the window. Returns the update.
     * JS: `chart.appendMonotonic({ group: "daq", data: [new0, new1] }, { sliding: true })`
     */
    appendMonotonic(samples: FiggyMonotonicSamples, options: FiggyAppendOptions): FiggyMonotonicUpdate;
    /**
     * Apply an axis frame preset to all four axes and every overlay's own
     * axes (decoration-only).
     */
    applyAxisPreset(preset: AxisPreset): void;
    /**
     * Switch the series color rotation: applies the palette to the chart
     * (`Config::apply_palette`, #357), so series `i` takes the cycle's
     * colour `i` in every palette-coloured part (a field, an image, an
     * energy-level or a Feynman diagram keeps its colours), rebuilds the
     * GPU styles, and redraws the legend symbols of the base chart, its
     * overlays and its subplots. Later `add_*_series` calls continue the
     * cycle.
     */
    applyColorCycle(cycle: ColorCycle): void;
    /**
     * [`Self::apply_custom_theme`] to the charts `scope` names (the forms
     * [`Self::apply_theme_to`] takes): `[0]` themes subplot 0 alone,
     * whatever the base chart's kind. A chart in scope of another kind
     * than the theme throws `"theme_wrong_kind"`, an index past the
     * subplots `"subplot_index"`.
     */
    applyCustomThemeTo(theme: FiggyTheme, scope: FiggyThemeScope): void;
    /**
     * Apply `theme`, an object [`Self::theme`] handed out and the host
     * edited, to the charts of its kind (#295): the chart and every
     * subplot of the theme's kind, or that draws no series yet; charts of
     * another kind are left as they are. Then fit the layout as
     * [`Self::apply_theme`] does. An object that is not a theme throws
     * `code` `"theme_invalid"`; no chart of its kind `"theme_wrong_kind"`;
     * a draw style that cannot draw a series it themes
     * `"theme_draw_style"`. A refusal changes nothing.
     */
    applyCustomTheme(theme: FiggyTheme): void;
    /**
     * [`Self::apply_theme`] to the charts `scope` names, as Rust's
     * `Chart::apply_theme_to` takes a `ThemeScope`: `"all"` (the base chart
     * and every subplot, also when `scope` is omitted), `"base"` (the base
     * chart alone), an array of indices (those subplots alone, `[0, 2]`)
     * or an array holding `"base"` (the base chart and those subplots,
     * `["base", 0]`). A
     * scope of another form (`code` `"subplot_scope"`, with the `accepted`
     * forms) or an index past the subplots (`code` `"subplot_index"`)
     * changes nothing and errors.
     */
    applyThemeTo(name: string, scope: FiggyThemeScope): void;
    /**
     * Apply the theme family `name` (#291, #295, #527, #530: `gallery`,
     * `cool-slate`, `midnight`, `warm-paper`, `dashboard` or
     * `dashboard-dark`, as
     * [`Self::theme_names`] lists them) to
     * the whole document: the chart, its overlays, every subplot and the
     * series drawn there, then fit the layout to the theme's text sizes,
     * as Rust's `Chart::apply_theme` does. The chart and every subplot
     * take the family's member for their own kind, so subplots of other
     * kinds take it too (`Theme::apply_named`). Ranges, text, annotations,
     * the layer structure and the selection stay. A name that is not a
     * family (`code` `"theme_unknown_name"`, with the family `names`)
     * changes nothing and errors. A chart with monotonic series keeps its
     * layout (#271): `fitLayout`, which takes the groups' sources, fits
     * it. [`Self::apply_theme_to`] chooses the subplots.
     */
    applyTheme(name: string): void;
    /**
     * Fit the axes of the active layer to the union of that layer's
     * series, leaving a uniform `padding` fraction of the data span as
     * margin on each side (`0.0` = no padding, `0.05` = 5%
     * top/bottom/left/right). This is the whole fit policy — no rounding
     * of the range ends; ticks land on nice values inside the range by
     * themselves. Hosts should call this instead of re-deriving ranges.
     *
     * The active layer (`setActiveLayer`) decides which axes move:
     * `Base` and `Annotations` fit the parent's `bottom_x` and `left_y`,
     * `Subplot(i)` fits subplot `i`'s, and `Overlay(n)` /
     * `SubplotOverlay(i, n)` fit that overlay's own axes: its Y axis, and
     * its X axis while its `link_x` is off. An axis fits every series
     * drawn against it (`Config::layer_of_series`). A linked axis
     * (`link_x`, `link_y` of a subplot or an overlay) is one axis shared
     * by its link group: it fits the series of every chart and overlay in
     * the group and the range moves the whole group, whichever member is
     * active. X and Y links are followed separately. By default an overlay
     * follows its chart's X axis and has its own Y axis, so its series
     * count towards that X axis and not towards `left_y`. An axis that is not linked fits its own chart's
     * series only; to fit every layer, set each layer active in turn and
     * call this again.
     *
     * Each series contributes its exact original GPU primitive domain:
     * valid adjacent segments for line-only mode, paired finite points
     * for point-bearing modes, and enabled error endpoints. The reduction
     * is compiled on first fit (`createComputePipelineAsync` on wasm),
     * and the renderer reuses a series' extent while its columns are
     * unchanged (`begin_auto_fit_all`). Category bars fit their value
     * axis: grouped bars and percent stacks from their columns' statistics
     * (`0..=100` for percent stacks), and a stacked group to its actual
     * per-category stacks (#466), the largest positive and the smallest
     * negative sum, which a GPU reduction over the resident columns
     * measures for every fit and reads back as two values; its pipeline
     * compiles on the first such fit. Matrix-backed series use the same
     * engine to return the
     * exact cell/sample-lattice bounds; only histograms remain a metadata
     * union because their uploaded edge column already is their geometry.
     * Series registration itself does not submit GPU work.
     */
    autoFitAll(padding: number): Promise<void>;
    /**
     * Fit the shared z axis to every column the colourbar maps: matrix
     * value columns, scatter `point_color_map` columns, vector colour
     * maps and streamline colour columns. A chart without a colourbar is left unchanged.
     */
    autoFitColorbar(padding: number): void;
    /**
     * Fit overlay layer `layer`'s own X axis (`OverlayLayer::x_axis`) to a
     * column's cached statistics with proportional padding, the X
     * counterpart of `autoFitOverlayY`. With the overlay's `link_x` on
     * it fits the chart's X axes it follows. A layer index past the
     * overlay list is an error.
     * JS: `chart.autoFitOverlayX(0, "time_b", 0.05)`
     */
    autoFitOverlayX(layer: number, column: string, padding: number): void;
    /**
     * Fit overlay layer `layer`'s Y axis to a column's cached statistics
     * with proportional padding, the overlay counterpart of `autoFitY`.
     * With the overlay's `link_y` on it fits the chart's Y axes it
     * follows. A layer index past the overlay list is an error.
     * JS: `chart.autoFitOverlayY(0, "pressure", 0.05)`
     */
    autoFitOverlayY(layer: number, column: string, padding: number): void;
    /**
     * Fit subplot `index`'s X (`axis = "x"`) or Y (`axis = "y"`) axis to
     * the union of the given columns' cached statistics with
     * proportional padding. A linked axis moves its whole link group.
     * An index past the subplot list or another axis name is an error.
     * JS: `chart.autoFitSubplot(0, "y", ["flow"], 0.05)`
     */
    autoFitSubplot(index: number, axis: string, columns: string[], padding: number): void;
    /**
     * Fit the x axis to a column's range with proportional padding.
     */
    autoFitX(column: string, padding: number): void;
    autoFitY(column: string, padding: number): void;
    /**
     * Begin a chunked upload of a resident column (#499: one object
     * `{ id, length, encoding, sourceRevision?, maxChunkBytes }`): `length`
     * values of column `id`, `encoding` `"f32"` (chunks are
     * `Float32Array`s) or `"f64"` (`Float64Array`s, kept as GPU `(hi, lo)`
     * pairs). The returned handle takes the chunks (`push`) and installs
     * the column (`commit(chart)`).
     *
     * `sourceRevision` is the revision of the column the upload replaces,
     * as `columnRevision(id)` reports it, or `null` / absent for an id
     * that is not registered; anything else throws with `code` `"stale"`,
     * and so does a commit after the column changed. `maxChunkBytes`
     * bounds the bytes of each pushed chunk.
     *
     * One GPU staging buffer of the column's size (8 bytes per value) is
     * created here and held until the commit or the cancel; it counts
     * against the memory budget, and a budget or device that cannot hold
     * it throws with the codes of `registerColumnF32`. A streamed id or a
     * reserved id is refused.
     *
     * JS: `const up = chart.beginColumnUpload({ id: "x", length: n, encoding: "f64", sourceRevision: chart.columnRevision("x"), maxChunkBytes: 1 << 20 });`
     */
    beginColumnUpload(column: FiggyColumnUpload): ColumnUploadHandle;
    /**
     * Begin a column transaction (#334): several columns uploaded in
     * chunks and, optionally, the chart's next Config and Series, installed
     * together by one `commit(chart)` or not at all. `max_chunk_bytes`
     * bounds the bytes of each pushed chunk. Nothing is allocated until a
     * column is staged. See `ColumnTransaction`.
     *
     * JS:
     * ```js
     * const tx = chart.beginColumnsTransaction(1 << 20);
     * tx.stage(chart, { id: "x", length: n, encoding: "f64", sourceRevision: chart.columnRevision("x") });
     * tx.stage(chart, { id: "y", length: n, encoding: "f64", sourceRevision: chart.columnRevision("y") });
     * tx.push("x", 0, xs);
     * tx.push("y", 0, ys);
     * tx.setState(config, series);
     * tx.commit(chart);
     * ```
     */
    beginColumnsTransaction(maxChunkBytes: number): ColumnTransaction;
    /**
     * Removes the monotonic chart and shows the general one again (#271).
     */
    clearMonotonicDocument(): void;
    /**
     * End every element selection and pointer gesture (#311): the
     * decoration selection (`HitId`), the annotation selection, a value
     * label or Feynman part drag, an element drag or handle resize, a
     * pending plot-area resize proposal and a held subplot display
     * placement. The chart redraws. The active layer, the config, the
     * series and the columns stay as they are, and so does the data
     * highlight (`picked_data`, a value label's typed selection included):
     * clear that with `setPickedData("null")`.
     *
     * JS: `chart.clearSelection();`
     */
    clearSelection(): void;
    /**
     * The revision of column `id`: what `beginColumnUpload` takes as
     * `source_revision`. Every upload of a resident column renews it.
     * `undefined` for an id that is not registered.
     */
    columnRevision(id: string): number | undefined;
    /**
     * Configure the total GPU budget and chart-local packed-view limit.
     * Automatic streaming keeps original sources nonresident, then caches
     * only source rows whose geometry reaches the current view when the
     * completed packed view fits both limits.
     */
    configureAutoResidency(memoryBudgetBytes: number, workingSetLimitBytes: number): void;
    /**
     * Install the renderer's bounded streaming resources once. `limits`
     * is `{ maxActiveCharts, maxInFlightChunks, maxColumnsPerChunk,
     * maxChunkInputBytes, maxInFlightGpuBytes }` (#499), every field
     * required. Byte limits are JavaScript safe integers; no source
     * payload is retained. Limits that are not this object throw `code`
     * `"invalid_argument"`.
     */
    configureStreaming(limits: FiggyStreamingLimits): void;
    /**
     * `item`, an `Annotation`, with every anchor converted to
     * `anchor_kind` (`"Data"` or `"Ratio"`) at the position it is drawn
     * at now (#312): a text box's anchor, an arrow's and a box shape's
     * two ends, a polygon's vertices. A reference line or a span has no
     * anchor and comes back unchanged. Nothing is installed; pass the
     * result to `addAnnotation` or `setAnnotation`. An anchor with no
     * position (a data anchor on a chart without value axes, a
     * non-positive value on a logarithmic axis, a non-finite coordinate)
     * is refused with code `anchor_unplaceable`. A ratio anchor is an
     * `f32` fraction of the plot, so a round trip keeps the drawn pixel.
     * JS: `chart.setAnnotation(id, chart.convertAnnotationAnchor(item, "Ratio"));`
     */
    convertAnnotationAnchor(item: FiggyAnnotation, anchorKind: "Data" | "Ratio"): FiggyAnnotation;
    /**
     * [`Self::create`] with options (#299), all optional:
     *
     * - `shaders`: `"basic"` (the default) or `"full"`. A chart starts on
     *   the basic shader set, which draws linear and logarithmic
     *   rectangular charts, and moves to the full set by itself when its
     *   config first has an axis break, a probability axis or polar
     *   coordinates. A host that knows it will show such a chart passes
     *   `"full"`, so the basic set is never compiled and discarded.
     * - `onProgress`: the callback of [`Self::create_with_progress`].
     *
     * An unknown option, or a `shaders` value other than those two,
     * rejects the promise with an `Error` that names it; nothing is
     * created.
     * JS: `const chart = await FiggyChart.createWithOptions(canvas, { shaders: "full" });`
     */
    static createWithOptions(canvas: HTMLCanvasElement, options?: FiggyCreateOptions): Promise<FiggyChart>;
    /**
     * Same as [`Self::create`], reporting each init stage to `on_event`
     * as `{ scope, stage, phase }`. Do not call other kernel methods
     * from the callback. An exception the callback throws rejects the
     * returned promise with it; later stages are not reported.
     */
    static createWithProgress(canvas: HTMLCanvasElement, onEvent: FiggyInitProgressCallback): Promise<FiggyChart>;
    /**
     * Bind the low-level chart kernel to `canvas` (uses the canvas's
     * current pixel size). Ordinary web hosts should prefer
     * `figgy-chart.js` and its `<figgy-chart>` Custom Element.
     * JS: `const chart = await FiggyChart.create(canvas);`
     */
    static create(canvas: HTMLCanvasElement): Promise<FiggyChart>;
    /**
     * The active layer's exact data area (#312), as `{ layer, panel,
     * document, canvas }` with `[x, y, w, h]` rects in document and
     * physical canvas pixels: the rectangle the data is drawn in, not the
     * padded box `decorationBounds("data_area")` selects. The annotation
     * layer reads the parent chart's. Refused with code `data_area` for a
     * chart without one.
     * JS: `const [x, y, w, h] = chart.dataAreaRect().canvas;`
     */
    dataAreaRect(): FiggyDataAreaRect;
    /**
     * Renderer-measured decoration bounds in physical canvas pixels.
     * An `"annotation_<n>"` id that `hitTest` reports resolves to the
     * drawn item's selection box.
     *
     * `{ rect: [x, y, width, height], handles: [[x, y, width, height], …] }`.
     */
    decorationBounds(target: string): FiggyDecorationBounds;
    /**
     * Normalize a complete referenced-column closure from resident or
     * mixed authority to exact streamed metadata. The typed arrays are
     * borrowed only for the atomic transition and are not retained by
     * Rust; the high-level JS executor keeps the replayable references.
     */
    demoteAutoResidentColumns(ids: string[], revisions: Float64Array, sources: Array<any>): void;
    /**
     * Move annotation `id`, or one of its handles, by a pointer delta in
     * physical canvas pixels. The delta is converted back into the
     * item's anchors through the frame's anchor space and written to
     * the config; a move that would leave the plot or panel is rejected
     * and returns `false`. A handle is a compass name (`"W"`, `"NE"`, ...)
     * or a polygon vertex (`"v3"`).
     */
    dragAnnotation(id: string, dx: number, dy: number, handle?: string | null): boolean;
    /**
     * Compile the drawable-series fit-bound engine without drawing, and
     * the stacked category-bar reduction when the chart draws a stacked
     * group (#466). On wasm this uses `createComputePipelineAsync`. Series
     * registration and drawing do not do this; `autoFitAll` does.
     */
    ensureExtentEngine(): Promise<void>;
    /**
     * [`Self::export_pdf`] with the sources of the chart's monotonic
     * groups, as [`Self::export_png_monotonic`] takes them.
     */
    exportPdfMonotonic(scale: number, sources: FiggyMonotonicSource[]): Promise<Uint8Array>;
    /**
     * [`Self::export_svg`] as one-page PDF bytes.
     * JS: `const pdf = await chart.exportPdf(2.0);`
     */
    exportPdf(scale: number): Promise<Uint8Array>;
    /**
     * [`Self::export_png`] with the sources of the chart's monotonic
     * groups (#271), for an export at another scale than the screen's
     * (which maps the plot to other device pixels): `sources` is an array
     * of `{ group, start, interval, data, stride?, columns? }`, `data` as
     * `setMonotonic` takes it. Each group is reduced for the export alone.
     * The same borrow and gate rules as `exportPng`.
     */
    exportPngMonotonic(scale: number, sources: FiggyMonotonicSource[]): Promise<Uint8Array>;
    /**
     * Export the document as PNG bytes at `scale ×` resolution: the base
     * layer and every overlay layer composited into one image, exactly
     * as the canvas shows them. A document without overlays exports the
     * same bytes as the per-panel renderer export.
     * JS: `const png = await chart.exportPng(2.0);`
     * Holds a mutable borrow of this WASM object until the Promise settles.
     * wasm-bindgen checks borrows; it does not queue concurrent calls.
     * While awaiting export, the host must prevent every other call on the
     * same object, including frame(), getters, edits, resize, picking and free().
     * Overlapping access can throw "recursive use of an object". Release the
     * host's per-instance operation gate in finally on success or rejection.
     * The `<figgy-chart>` facade supplies that gate and rejects competing
     * application calls; raw FiggyChart callers must manage it themselves.
     * Automatic contour placement validates `spacing_px * scale` after the
     * export scale is clamped. Explicit placement does not multiply spacing.
     * Scale-product overflow or an atlas beyond the adapter texture limit
     * rejects the export before contour GPU state changes.
     */
    exportPng(scale: number): Promise<Uint8Array>;
    /**
     * [`Self::export_svg`] with the sources of the chart's monotonic
     * groups, as [`Self::export_png_monotonic`] takes them.
     */
    exportSvgMonotonic(scale: number, sources: FiggyMonotonicSource[]): Promise<string>;
    /**
     * Export the document as an SVG document at `scale ×` resolution: the
     * decorations, annotations and text as vector content (glyphs as
     * outlines) over each panel group's data embedded as a PNG image, with
     * the clear colour as its background.
     * JS: `const svg = await chart.exportSvg(2.0);`
     * The same borrow and gate rules as [`Self::export_png`]. A chart with a
     * streamed source is rejected; the `<figgy-chart>` facade rejects it
     * before calling.
     */
    exportSvg(scale: number): Promise<string>;
    /**
     * Submit the current chart if it is dirty, then wait until that GPU
     * work has finished. Hosts should keep a loading overlay up until
     * this resolves. The wait does not remove a main-thread Dawn/driver
     * freeze; it only reports first-submit completion. While a series'
     * pipelines still compile in the background its frame leaves it out
     * (#299); this draws again as they resolve and settles with the frame
     * that holds every series.
     *
     * JS: `await chart.firstFrameReady();`
     */
    firstFrameReady(): Promise<void>;
    /**
     * `fitConfig` for one layer's chosen axes (#334,
     * `Renderer::fit_config_scoped`): the candidate comes back with only
     * the axes `scope` selects fitted, every other axis exactly as
     * given. `scope` is `{ "layer": <layer>, "axes": ["x", "y",
     * "z"], "linked": "group" | "target", "keep": [{ "layer": <layer>,
     * "axis": "x" | "y" | "z" }] }`, a layer written as for
     * `setActiveLayer` (`"Base"`, `{"Overlay":0}`, `{"Subplot":1}`,
     * `{"SubplotOverlay":[1,0]}`). `"z"` is a 3D chart's z axis (its
     * `right_y`); on a parallel chart the parallel axes are `"y"`. A
     * moved axis that is linked moves its link group. `linked` (default
     * `"group"`) reads every series drawn against a linked axis' group,
     * or with `"target"` only those drawn in the target's panel (the
     * parent chart or one subplot, its overlays included; the group still
     * shares the range). `keep` (default none) names axes that hold their
     * range, and every axis linked to one holds too. Statistics only:
     * error bar ends, heatmap cell half-widths and arrow tips are not
     * included (`autoFitAll` measures drawn extents). The installed
     * chart is untouched.
     *
     * Refused (an exception, nothing changes): the refusals of
     * `fitConfig`, a scope that is not this JSON (an unknown field, axis
     * name or `linked` value), and a `layer` or `keep` layer naming an
     * overlay or subplot the candidate does not have (code
     * `FitScopeLayer`).
     * JS: `chart.fitConfigScoped(cfg, { layer: "Base", axes: ["x"], linked: "target" }, 0.05)`
     */
    fitConfigScoped(config: FiggyConfig, scope: FiggyFitScope, padding: number): FiggyConfig;
    /**
     * Fit a candidate config without installing it (#312): `config`
     * is a whole `Config` (what `getConfig` returns, edited); the result
     * is that config object with the ranges of every layer, link and
     * subplot fitted from the resident columns' statistics by the same
     * code as `fitRanges` (`Renderer::fit_config`), with `padding` (the
     * fraction of the data span left on each side, finite and at least 0)
     * instead of the fixed 5%. The fit uses this chart's registered
     * series. The installed chart, its view and its columns are
     * untouched; install the result with `setConfig`.
     *
     * Refused (an exception, nothing changes): a value that is not a
     * `Config`, a negative or non-finite padding, a candidate whose
     * overlays, subplots or line offsets name a series this chart has not
     * registered (`LayerSeriesUnknown`) or break their rules, a series
     * whose column is not registered or is streamed (rule 8), and a
     * monotonic chart. The call is synchronous, so the columns and series
     * it reads cannot change while it runs.
     * JS: `const fitted = chart.fitConfig(cfg, 0.05);`
     */
    fitConfig(config: FiggyConfig, padding: number): FiggyConfig;
    /**
     * Fits the chart's layout to its labels and titles and applies it
     * (`Renderer::fit_layout`, #271). It can move the plot's edges, so it
     * takes the sources of the chart's monotonic groups as
     * `resizeMonotonic` does. A chart without monotonic series takes no
     * argument: `chart.fitLayout()`; its range links without an exit
     * then get the ones the layout chooses (#357), written by the frame
     * that finds their GPU gather complete.
     */
    fitLayout(sources?: FiggyMonotonicSource[]): void;
    /**
     * Fit series `series_id`'s point size map domain to its size column's
     * native extent, from the column's cached statistics
     * (`PointSizeMap::fit_domain`, #312): only that series' `domain_min`
     * and `domain_max` change, and no column is read back. Refused
     * (an exception, the style unchanged): an unknown series, a series
     * without `point_size_map`, a streamed or unregistered size column,
     * and an extent that is empty, non-finite or a single value.
     * JS: `chart.fitPointSizeDomain("bubbles")`
     */
    fitPointSizeDomain(seriesId: string): void;
    /**
     * Fit every axis the chart's series use to their registered columns,
     * in one call (`Renderer::fit_ranges`, #297): the x and y axes of the
     * base chart, of each overlay and of each subplot and its overlays,
     * and the z axis of a 3D chart, from the columns' cached statistics
     * with 5% padding. A chart starts at a `0..1` placeholder range; this
     * is the call for a first plot. Synchronous, and independent of the
     * active layer. A layer without series keeps its ranges. A fitted
     * linear axis keeps an explicit label format such as `Percent` with
     * its digits; `Decimal` and `Power` become `Auto` (#417). Then the
     * scale of every auto-scaled vector series is fitted to the spacing
     * of its arrows and its `auto_scale` flag consumed (#357), so the
     * stored series say how long the arrows draw. Then each range link
     * without an exit gets the one the layout chooses (#357), written by
     * the frame that finds its GPU gather complete. A streamed source and a
     * monotonic chart are refused, and a refusal changes nothing. A
     * browser cannot wait for a readback here, so a stacked category-bar
     * group keeps the bound of its columns' statistics (the sum of each
     * series' extremes); `autoFitAll` fits it to the actual stacks
     * (#466).
     * `autoFitAll(padding)` instead measures the active layer's drawn
     * extents (error bar ends included) on the GPU.
     * JS: `chart.fitRanges()`
     */
    fitRanges(): void;
    /**
     * Fit vector series `series_id`'s scale so the longest vector its U/V
     * columns' extents allow draws `target` long
     * (`VectorStyle::fit_scale`, #312): logical pixels for a `Pixels`
     * scale, data units for a `Data` scale. Point and grid components
     * both fit (a grid from the union of its columns' statistics), and a
     * point field drawn in 3D fits its `w` column too
     * (`fit_scale_3d`). Only that series' scale value changes, and no
     * column is read back. Refused (an exception, the style unchanged):
     * an unknown or non-vector series, a `target` that is not finite and
     * positive, a streamed or unregistered component column, and
     * components whose extent is empty, non-finite or all zero.
     * JS: `chart.fitVectorScale("wind", 24)`
     */
    fitVectorScale(seriesId: string, target: number): void;
    /**
     * `fitConfig` that moves only Y axes (#312): every X axis of the
     * candidate (`bottom_x`, `top_x`, each overlay's `x_axis`, the same in
     * each subplot) comes back exactly as given, ticks and label format
     * included; the Y axes (`left_y`, `right_y` — the z axis of a 3D
     * chart —, overlay `y_axis` and parallel axes) are fitted. An axis no
     * fit moves (categorical, ternary) keeps its range. The config has no
     * "manual range" flag: a host that holds a Y range by hand restores it
     * in the result. Same refusals as `fitConfig`.
     * JS: `chart.fitYAxesConfig(cfg, 0.05)`
     */
    fitYAxesConfig(config: FiggyConfig, padding: number): FiggyConfig;
    /**
     * Complete the diagram label fit against the resident renderer.
     * Keep the document's fitted data range when other geometry already
     * extended it beyond the renderer's cached column statistics.
     */
    fit_host_feynman(layers: string, padding: number): void;
    /**
     * Resolve the renderer's radial-label fit before the host commits the edit.
     */
    fit_host_radial_labels(cells_json?: string | null): Promise<void>;
    /**
     * Format numerical category/box/radar labels from resident GPU values.
     * The host supplies no retained source arrays; the public model owns formatting.
     */
    format_value_labels(): Promise<string>;
    /**
     * Whether the last frame drew every series of the chart (#299): false
     * while a series waits for its pipelines' background compile, which
     * the frames that follow draw as they resolve.
     */
    frameComplete(): boolean;
    /**
     * Process pending pool maintenance and draw only when visual state is
     * dirty. A clean rAF tick returns before touching the pool or surface.
     */
    frame(): void;
    /**
     * [`Self::get_config`] as JSON text: the document's saved form, with
     * its top-level `version` (#499), for a host that writes it to a file
     * or a store. `setConfigJson` reads it back.
     */
    getConfigJson(): string;
    /**
     * The full chart option SSoT as an object (`FiggyConfig`, #499).
     * JS: `const cfg = chart.getConfig();`
     *
     * Positions and sizes in it (`chart_area`, margins, decoration offsets)
     * are document logical pixels, not canvas pixels. `getConfigJson` is
     * the same document as JSON text, for a host that stores it.
     */
    getConfig(): FiggyConfig;
    /**
     * [`Self::get_series`] as JSON text, the saved form `setSeriesJson`
     * reads back.
     */
    getSeriesJson(): string;
    /**
     * The series declarations (columns, render type, styles) as an array
     * of objects (`FiggySeriesConfig[]`).
     */
    getSeries(): FiggySeriesConfig[];
    /**
     * Read-only accounting. These are requested GPU allocations, not a
     * driver VRAM measurement; retired bytes remain charged until the
     * queue completion callback fires.
     *
     * Sizes are in bytes.
     */
    gpuMemoryStatus(): FiggyGpuMemoryStatus;
    /**
     * Host fence: does not borrow the chart while GPU work completes.
     */
    gpu_ready(): Promise<any>;
    /**
     * `true` while a chart element or an annotation is selected.
     */
    hasSelection(): boolean;
    /**
     * The id of the topmost drawn annotation under a point (#499), or
     * `undefined`. An item the document gives no id is reported as `""`,
     * which the id methods refuse: give it an id through `setConfig`.
     *
     * `x`, `y` are physical canvas pixels (the canvas's `width`/`height`
     * space, not CSS pixels).
     */
    hitAnnotation(x: number, y: number): string | undefined;
    /**
     * Hit-test the chart chrome at canvas pixel `(x, y)` — returns the
     * stable id of the element under the point (where padded hit regions
     * overlap, the one the pointer is visually on, #272) (`"data_area"`, `"axis_bottom"`,
     * `"tick_labels_left"`, `"axis_title_left"`, `"colorbar"`,
     * `"colorbar_axis"`, `"colorbar_tick_labels"`,
     * `"colorbar_title"`, …) or `null`. Pure geometry, no selection state
     * change: the renderer's own layout answers, so hosts don't have to
     * re-derive box positions for hover cursors / context UI. The set of
     * registered elements follows the active layer: while an overlay is
     * active its own Y axis answers as `"overlay_<n>:axis_right"`,
     * `"overlay_<n>:tick_labels_right"` and `"overlay_<n>:axis_title_right"`
     * (with `link_y` on, the parent's left axis, labels and title answer
     * instead), its own X axis, while `link_x` is off, as
     * `"overlay_<n>:axis_top"`, `"overlay_<n>:tick_labels_top"` and
     * `"overlay_<n>:axis_title_top"` in place of the parent's top axis, and
     * its legend as `"overlay_<n>:legend"`.
     * While the annotation layer is active (and shown) its drawn items
     * sit on top and answer as `"annotation_<n>"`; on every other layer
     * they are not registered and clicks pass through them.
     *
     * `x`, `y` are physical canvas pixels (the canvas's `width`/`height`
     * space, not CSS pixels). Returns the plain id string, not JSON.
     */
    hitTest(x: number, y: number): string | undefined;
    /**
     * The subplots that are insets now (nested in another panel's plot),
     * bottom to top, as an array of indices.
     */
    insets(): number[];
    /**
     * Metadata-only admission for incoming columns; no payload is read,
     * registered, uploaded, or reserved. Chart-derived buffers are excluded.
     *
     * Sizes are in bytes.
     */
    inspectColumnAdmission(lengths: Float64Array): FiggyJson;
    /**
     * The displayed geometry of a document and its panels, read-only
     * (#312). Without a config it is the installed document as the canvas
     * shows it; with a config object it is that candidate, placed on this
     * canvas the way `setConfig` would place it, and nothing is
     * installed. A candidate whose overlays, subplots or line offsets
     * cannot be laid out is refused with code `layout`.
     *
     * `surface_width` and `surface_height` (#334), physical pixels, lay
     * the document (or the candidate) out as a canvas of that size would
     * show it, the way the chart reports it after `resize(width,
     * height)`; the canvas and its surface are not resized. Give both or
     * neither: one alone, or a dimension that is not a whole number of
     * pixels from 1, is refused with code `invalid_size`. Without them the
     * call reads the canvas as before.
     *
     * Returns `{ scale, surface, document_area, active_layer, panels }`:
     * `scale` is canvas pixels per document pixel, `surface` the canvas
     * size, and every rect a `{ document, canvas }` pair of
     * `[x, y, w, h]`, in document and physical canvas pixels. `panels`
     * lists every panel in the order the renderer draws them (base,
     * overlays, line offset members, then each subplot's panels), each
     * `{ index, layer, subplot, member, frame, data_area }`: `layer` as
     * `setActiveLayer` takes it, `member` the line offset series a
     * member panel draws, `frame` its chart's `chart_area` and
     * `data_area` its exact data area (`null` without one). An overlay
     * and a member share their chart's frame and data area.
     * JS: `const layout = chart.inspectDocumentLayout();`
     */
    inspectDocumentLayout(config?: FiggyConfig, surfaceWidth?: number, surfaceHeight?: number): FiggyDocumentLayout;
    /**
     * Whether a candidate document could stream (#311), checked with the
     * renderer's own streaming rules (`Renderer::inspect_streaming_candidate`,
     * the rules `streamingCapabilities` applies to the current chart)
     * without changing anything: no state is read but the two JSON
     * strings, and the candidate need not be valid for this chart's columns.
     * Returns `{ "supported": true, "reason": null }` or
     * `{ "supported": false, "reason": "<the first rule it breaks>" }`.
     * JSON that does not parse as a `Config` or a series list throws.
     *
     * JS: `const { supported, reason } = JSON.parse(chart.inspectStreamingCapabilities(cfg, series));`
     */
    inspectStreamingCapabilities(configJson: string, seriesJson: string): string;
    /**
     * Queue cancellation only when an automatic stream is active.
     *
     * Returns a plain string, not JSON.
     */
    interruptRender(): "stream_cancel_queued" | "resident";
    /**
     * One legend row for series `series_id` as the auto legend writes it
     * (#312): its symbol, drawn from the series' style and the chart's
     * colourbar map and naming the series, a space, the `"\t"` column
     * separator and the series' label. Returns the row's `RichSegment`s as
     * an array; append them to `legend.content.segments` (after a
     * `"\n"` segment when the legend has rows) with `setConfig`, and the
     * rest of the legend keeps its text. A series without a label gets an
     * empty label. An unknown series is refused with code `series`.
     * JS: `const row = chart.legendEntry("fit");`
     */
    legendEntry(seriesId: string): FiggyRichSegment[];
    /**
     * The chart's monotonic groups, each once, as a JSON array of names
     * (#271): the groups whose sources `resizeMonotonic`, `fitLayout`
     * and the monotonic exports take. Empty for a chart without them.
     */
    monotonicGroups(): string[];
    /**
     * The monotonic series that need their group's source before they
     * can be drawn, as JSON `[{ series_id, group, change }]` (#271):
     * series whose group was never supplied, which draw nothing until
     * `setMonotonic` supplies it. A call that moves the mapping takes the
     * source or is refused, so no other series is listed.
     */
    needsSource(): FiggyMonotonicNeed[];
    /**
     * Move among source rows represented in the completed packed view.
     * Returns only the original source index; no source or GPU readback.
     *
     * Returns a number, or `undefined`.
     */
    nextViewPointIndex(sourceId: string | null | undefined, seriesId: string, current: number, forward: boolean): number | undefined;
    /**
     * Pointer move with frame delta — drags or resizes the selection.
     * After a press on an annotation the delta moves that item (or the
     * pressed handle) through the frame's anchor space.
     */
    onMove(dx: number, dy: number): void;
    /**
     * Pointer press. Returns `true` while something is selected.
     * The host can mirror that state in its own UI.
     *
     * The press follows the active layer's route: while the annotation
     * layer is active (and shown), the selected annotation's handles win
     * first, then a drawn item under the point is selected (clearing
     * the element selection) and dragged by `onMove`; a press that
     * misses every item falls through to the shared elements below and
     * clears the annotation selection. On every other layer the items
     * are not part of the route.
     */
    onPress(x: number, y: number): boolean;
    /**
     * Pointer release: ends the drag or handle drag, and releases a held
     * display placement so a document a subplot drag grew fits the canvas
     * again (#205).
     */
    onRelease(): void;
    /**
     * Apply a canvas drag to the active panel.
     */
    pan_host_view(identity: string, dx: number, dy: number, width: number, height: number): boolean;
    /**
     * The panel on top at physical canvas point `(x, y)` (#312), as
     * `{ layer, panel, subplot, active, in_data_area, document }`, or
     * `null` off every frame. Subplot frames win over the parent chart:
     * the one drawn on top (insets in paint order, then subplots of their
     * own, later over earlier), the same rule a base-layer press uses.
     * Where the active layer is an overlay of the chart found, the
     * overlay is reported, since it is drawn over its chart's frame; the
     * annotation layer, while active and shown, is reported on the parent
     * frame outside every subplot. `panel` indexes
     * `inspectDocumentLayout`'s `panels`, `active` says whether `layer`
     * is the active layer, `in_data_area` whether the point is inside that
     * chart's exact data area, and `document` is the point in document
     * pixels.
     * JS: `const hit = chart.panelAt(x, y);`
     */
    panelAt(x: number, y: number): FiggyPanelHit | null;
    /**
     * Pick at canvas pixel `(x, y)` (#381, #399): the series that owns
     * the drawn ink nearest to the cursor decides. A point-data owner
     * answers its datum nearest to the cursor, a body or fill owner its
     * typed hit; value labels and DataLess series, which draw no ink
     * mask, answer by their typed hit. Unlike `pickPoint`, this includes
     * histogram bins, canonical heatmap cells and contour levels.
     * `distance_px` is the distance to the picked datum and can exceed
     * `max_distance_px`. Before the chart's first drawn frame nothing is
     * picked. The tagged result contains only stable
     * source/series indices plus `distance_px`; values and geometry stay
     * in the renderer's GPU-backed SSoT. Resolves to `undefined` on miss.
     *
     * `x`, `y` and `max_distance_px` are physical canvas pixels.
     */
    pickData(x: number, y: number, maxDistancePx: number): Promise<FiggyDataPick | undefined>;
    /**
     * Pick at canvas pixel `(x, y)` (#381): a hit when the chart's drawn
     * data has ink within `max_distance_px` of it and the topmost series
     * that drew the nearest inked pixel has point data, naming that
     * series' datum nearest to the cursor. Ink of a body series (bars,
     * bins, cells) answers no point hit; `pickData` answers its typed hit.
     * Resolves to an object
     * `{ source_id, series_id, point_index, distance_px, nearest }`:
     * `nearest` lists every pickable series' datum nearest to the cursor
     * (`{ layer, source_id, series_id, point_index, distance_px }`), and
     * when no drawn ink is within `max_distance_px` the point fields are
     * `null` and `nearest` is still filled (#381). A streamed display's
     * pick resolves to `{ source_id, series_id, point_index, distance_px }`
     * or `undefined` on a miss, as before.
     * On a chart that draws value labels a label under the pointer wins
     * (it is drawn over the data): the hit then names the label's series,
     * its category as `point_index`, and its `label_id`
     * (`"series:<series_id>:label:<index>"`), which `pressValueLabel`
     * takes to drag it.
     * The `<figgy-chart>` facade normalizes `undefined` to `null`.
     *
     * `x`, `y` and `max_distance_px` are physical canvas pixels.
     */
    pickPoint(x: number, y: number, maxDistancePx: number): Promise<FiggyPointPick | undefined>;
    /**
     * Every background compile that failed (#299), in order, as
     * `[{ label, kind, message }]`. `kind` is `"validation"` or
     * `"internal"` (the browser's `GPUPipelineError` reason), `"rejected"`
     * (any other rejection), `"device_lost"` or `"cancelled"`.
     *
     * JS: `for (const { label, kind } of chart.pipelineFailures()) …`
     *
     * Returns an array of plain objects, not a JSON string.
     */
    pipelineFailures(): FiggyPipelineFailure[];
    /**
     * The chart's background pipeline compiles (#299) as an object:
     * `{ screen: { total, ready, compiling, failed }, all: { … },
     * frame_complete }`. `screen` counts what the last frame needed, so a
     * progress bar over it never goes back; `all` grows when a chart first
     * needs a module compiled on demand. `compiling` counts the waiting
     * compiles too.
     *
     * JS: `const { screen, all, frame_complete } = chart.pipelineStatus();`
     */
    pipelineStatus(): FiggyPipelineStatus;
    /**
     * Resolves once every background compile scheduled so far has ended
     * (#299). It rejects like [`Self::series_ready`] with the first that
     * failed. It draws nothing.
     *
     * JS: `await chart.pipelinesReady();`
     */
    pipelinesReady(): Promise<void>;
    /**
     * Commit the automatic layout of the Feynman series `series_id`
     * (#234): every unplaced vertex gets the place it is drawn at.
     * Returns whether anything was written. The wrapper commits it on
     * registration already; a host that edits the series in place calls
     * this to fix the new vertices.
     */
    placeFeynmanVertices(seriesId: string): boolean;
    /**
     * The anchor (`Anchor` JSON) at a point in physical canvas pixels,
     * as `"Data"` or `"Ratio"`, for placing a new text box or arrow
     * where the user clicked. `null` when the point has no data
     * position (outside a log axis, or the chart has no value axes).
     */
    pointerToAnchor(x: number, y: number, kind: string): FiggyAnchor | null;
    /**
     * Refresh the registered chart's data and pick masks without presenting it.
     * A host can probe temporary series without replacing the canvas contents.
     */
    prepare_data_pick(): Promise<void>;
    /**
     * Refresh renderer-owned annotation geometry without submitting a frame.
     */
    prepare_interaction(): void;
    /**
     * Press on an energy-level label (#203): row `index` of the list `part`
     * (`"level"`, `"transition"`, `"limit"` or `"band"`) of series `series_id`, as a
     * `pickPoint` hit names it. The label becomes the typed selection and
     * the drag starts, as `pressValueLabel` does; `onMove` writes the
     * row's `label_offset`. Returns `false` and changes nothing for a row
     * without a label.
     * JS: `if (hit?.kind === "value_label" && hit.part) chart.pressEnergyLabel(hit.series_id, hit.part, hit.category_index);`
     */
    pressEnergyLabel(seriesId: string, part: string, index: number): boolean;
    /**
     * Press on a part of a Feynman series (#234), as a `pickPoint` hit
     * names it: `kind` is `"feynman_vertex"`, `"feynman_propagator"` or
     * `"feynman_label"` (with `part` `"vertex"`, `"propagator"` or
     * `"momentum"`), `index` its row. The part becomes the typed selection
     * and the drag starts: `onMove` moves a vertex (the first drag commits
     * the layout) or bends a propagator through `ChartMut::drag_feynman`,
     * and moves a label through the value-label drag, as
     * `pressValueLabel` does. Returns `false` and changes nothing for a
     * row that does not exist.
     * JS: `if (hit?.kind?.startsWith("feynman_")) chart.pressFeynman(hit.series_id, hit.kind, hit.index, hit.part);`
     */
    pressFeynman(seriesId: string, kind: string, index: number, part?: string | null): boolean;
    /**
     * Press on a dependency link (#357): link `index` of the range link
     * series `series_id`, as a `pickData` hit names it (a histogram bin of
     * that series). The link becomes the data selection and the drag
     * starts: `onMove` moves its exit along the predecessor's edge
     * (`drag_link_exit`, moving a shared trunk as one and snapping back to
     * unset within 3 px of `inset`) and `onRelease` ends it. `extent_px`
     * is the hit's `extent_px`, the link's predecessor's drawn length in
     * canvas pixels: the exit is stored as a fraction of it (#357), between
     * the bar's start and end, so the drag needs it; without it the drag
     * moves nothing. Returns `false`
     * and changes nothing for an id or index that names no link.
     * JS: `const hit = await chart.pickData(x, y, 6);`
     * `if (hit?.kind === "histogram_bin") chart.pressRangeLink(hit.series_id, hit.bin_index, hit.extent_px);`
     */
    pressRangeLink(seriesId: string, index: number, extentPx?: number | null): boolean;
    /**
     * Press on a value label: the label a `pickPoint` or `pickData` hit
     * names under the pointer, by its `label_id`
     * (`"series:<series_id>:label:<index>"`). The label becomes the typed
     * data selection (`picked_data`, outlined by its frame), any element
     * or annotation selection is cleared, and the drag starts: `onMove`
     * moves the label (writing the series' `labels.offsets`) and
     * `onRelease` ends it. Returns `false` and changes nothing for an id
     * that names no value label of the chart's series.
     * JS: `const hit = await chart.pickPoint(x, y, 8);`
     * `if (hit?.label_id) chart.pressValueLabel(hit.label_id);`
     */
    pressValueLabel(labelId: string): boolean;
    /**
     * Prepare the resident Cartesian pipeline groups while reporting the
     * current stage as `{ scope, stage, phase }` objects. Separate bounded
     * renderers, nonresident matrix/tile pipelines and future chart-specific
     * allocations are outside this scope. The chart is mutably
     * borrowed until the Promise settles; hosts must keep their normal
     * async busy gate active and queue chart work rather than calling the
     * kernel from the callback. An exception the callback throws rejects
     * the returned promise with it once the prewarm returns; later stages
     * are not reported.
     */
    prewarmAllWithProgress(onEvent: FiggyInitProgressCallback): Promise<void>;
    /**
     * Prepare the same resident Cartesian groups as prewarm_all_with_progress,
     * without a progress callback. The host must prevent other calls on this
     * kernel until the Promise settles; wasm-bindgen does not queue them.
     */
    prewarmAll(): Promise<void>;
    /**
     * Compile the GPU picker and prepare it for the current chart.
     * Repeated calls, including retries, reuse renderer-owned state.
     */
    prewarmGpuPicking(): Promise<void>;
    /**
     * Read registered project sources as packed little-endian values.
     */
    read_project_sources(manifest: string): Promise<Uint8Array>;
    /**
     * A handle on the chart's background pipeline compiles that does not
     * borrow the chart (#315): see [`FiggyReadiness`]. Its waits leave the
     * chart free for `pipelineStatus()`, `frame()`, `resize()` and
     * `free()`; once the chart is freed they reject with a
     * `"chart disposed"` `Error`. `seriesReady()`, `pipelinesReady()` and
     * `firstFrameReady()` on the chart keep working as before.
     *
     * JS: `const readiness = chart.readiness(); await readiness.pipelinesReady();`
     */
    readiness(): FiggyReadiness;
    /**
     * Register a new `Float32Array` column. Existing ids are rejected.
     */
    registerColumnF32(id: string, data: Float32Array): void;
    /**
     * Register a new `Float64Array` column as GPU `(hi, lo)` pairs.
     * Existing ids are rejected.
     */
    registerColumnF64(id: string, data: Float64Array): void;
    /**
     * Register many new columns from **one** flat `Float32Array`.
     *
     * `data` holds `ids.len()` columns of `values_per_column` values each, in
     * id order — the memory layout a matrix already has. This is the wasm
     * counterpart of `Renderer::add_columns`: one staging buffer and one
     * submit for the whole batch, so a 5000-column grid costs one upload
     * rather than 5000 (design B.8).
     *
     * Nothing is copied: each column is a borrowed slice of `data` written
     * straight into the staging buffer.
     *
     * All-or-nothing. A rejected batch registers no ids and uploads nothing.
     * Ragged batches are not supported — a matrix is rectangular by
     * definition, and unequal lengths still work through
     * `registerColumnF32` one at a time.
     */
    registerColumnsF32(ids: string[], data: Float32Array, valuesPerColumn: number): void;
    /**
     * Register many new columns from **one** flat `Float64Array`.
     *
     * The f64 counterpart of [`Self::register_columns_f32`], and it keeps the
     * same precision the single-column `registerColumnF64` does: values are
     * uploaded as the `(hi, lo)` f32 pair, not cast to f32.
     */
    registerColumnsF64(ids: string[], data: Float64Array, valuesPerColumn: number): void;
    /**
     * Register a font (TTF/OTF/TTC bytes) for SSoT `font` family names.
     * Returns the family names the file declares — use them verbatim in
     * `content.font` / label styles. Registered fonts win over native
     * system fonts. A character the chosen face cannot draw falls back
     * per character to registered fonts (in registration order), then
     * the bundled Liberation Sans, then, on desktop only, installed
     * system fonts. Resolution through registered and bundled faces is
     * therefore identical on web and desktop; installed system fonts
     * are a desktop-only fallback. Already-drawn text re-rasterizes on
     * the next `frame()`.
     *
     * JS: `chart.registerFont(new Uint8Array(await (await fetch(url)).arrayBuffer()))`
     */
    registerFont(bytes: Uint8Array): string[];
    /**
     * Register or replace the ragged column `id`: `offsets.len() - 1`
     * groups, group `g` being `values[offsets[g]..offsets[g + 1]]`.
     *
     * `offsets` starts at 0, never decreases, holds integers and ends at
     * `values.len()`; anything else is an error and nothing is registered.
     * Both arrays upload as `(hi, lo)` pairs in one batch, through the same
     * borrowed adapters as `registerColumnsF64`. Resident only, as
     * `registerRecord`.
     */
    registerRagged(id: string, values: Float64Array, offsets: Float64Array): void;
    /**
     * Register or replace the box plot record `id` (the schema
     * `renderer::BOX_PLOT_RECORD`).
     *
     * `fields` is an object whose keys are field names and whose values are
     * `Float32Array`s or `Float64Array`s of one length, one row per box:
     * `median`, `q1`, `q3`, `whisker_low` and `whisker_high` are required;
     * `mean`, `sample_count`, `ci_low` and `ci_high` are optional and read as
     * NaN when absent. A missing box is a row of NaN. The arrays are read in
     * place and written straight into one batch upload; nothing is copied.
     * An unknown field, a missing required field or unequal lengths are
     * errors, and nothing is registered. Records are resident only: a
     * streamed id, or an id that is a column or a ragged column, is
     * rejected.
     */
    registerRecord(id: string, fields: Record<string, ArrayLike<number>>): void;
    /**
     * Register replayable stream metadata without requiring a complete
     * typed array at the wasm boundary. Payload ranges are supplied only
     * after the renderer requests them.
     */
    registerStreamingColumnSources(ids: string[], revisions: Float64Array, lengths: Float64Array, encodings: string[]): void;
    /**
     * Register N replayable typed-array columns without uploading or
     * retaining their contents. Each source must be a `Float32Array` or
     * `Float64Array`; the latter uses the renderer's hi/lo encoding.
     */
    registerStreamingColumns(ids: string[], revisions: Float64Array, sources: Array<any>): void;
    /**
     * Register or replace the triangle index column `id` (#210): three
     * vertex indices per triangle, triangle `t` being the vertices
     * `indices[3t]`, `indices[3t + 1]` and `indices[3t + 2]`.
     *
     * `indices` is a `Uint32Array` whose length is a non-zero multiple of 3;
     * anything else is an error and nothing is registered. wasm-bindgen
     * copies the JS array into wasm memory for the call; that call-scoped
     * copy is uploaded and dropped when the call returns, and every index up
     * to `u32::MAX` reaches the GPU exactly. Resident only, as
     * `registerRecord`.
     */
    registerTriangles(id: string, indices: Uint32Array): void;
    /**
     * Compact live resident columns, drop the unused pool slab, and wait
     * for the device completion fence before reporting reclaimed bytes.
     * The 16 MiB startup slab remains as the minimum reusable pool.
     *
     * Resolves to the object `gpuMemoryStatus` returns.
     */
    releaseUnusedGpuMemory(): Promise<FiggyGpuMemoryStatus>;
    /**
     * Remove annotation `id`; the selection follows or clears. An unknown
     * `id` throws `code` `"not_found"`.
     */
    removeAnnotation(id: string): void;
    /**
     * Unregister a column. Series referencing it are removed too so the
     * chart can never point at freed data. Auto-managed legends remove
     * the corresponding rows; freely edited legends preserve their text
     * and only synchronize recognized series symbols. The shown chart's
     * document is edited, a monotonic chart's through its editor (#468);
     * the hidden general chart's legend follows its own cascade.
     * Returns `true` when the column existed.
     */
    removeColumn(id: string): boolean;
    /**
     * Unregister a series. Columns stay registered. Auto-managed legends
     * remove its row; freely edited legends preserve their text and only
     * synchronize recognized series symbols.
     * Returns `true` when the series existed.
     */
    removeSeries(seriesId: string): boolean;
    /**
     * Unregister the triangle index column `id` and free its GPU memory.
     * Returns `true` when it existed.
     */
    removeTriangles(id: string): boolean;
    /**
     * Every warning of the last drawn frame (#312), as an array: tick
     * settings the axis raster drew differently from how they were
     * written, on any axis of any panel, and annotations the raster
     * skipped. Each is `{ kind, ..., message }`: `MajorSpacingReplaced`
     * and `LogDecadeStepAdjusted` (`axis`, `requested`, `used`; a
     * replaced spacing also has `reason` and, for `TooManyTicks`,
     * `limit`), `MinorCountClamped` (`axis`, `requested`, `used`) and
     * `AnnotationSkipped` (`index`, `reason`) and `LegendSymbolMismatch`
     * (#483: `legend`, the legend's `Config` path such as `"legend"` or
     * `"overlays[0].legend"`; `entry`; `series_id`; `reason`, one of
     * `UnknownSeries`, `ColorDiffers` and `MarkDiffers`), a legend
     * symbol that names a series but does not draw its mark. `axis` is the `Config`
     * field path (`"bottom_x"`, `"overlays[0].y_axis"`,
     * `"subplots[1].config.left_y"`), a non-finite number is `null`, and
     * `message` is one line naming the setting and both values. A later
     * kind has `kind: "Other"`. The list is the one `frame` last
     * rasterized; `annotationWarnings` is its annotation part.
     * JS: `for (const w of chart.renderWarnings()) console.warn(w.message);`
     */
    renderWarnings(): FiggyRenderWarning[];
    /**
     * Replace existing stream metadata. The new revision becomes live
     * only after the renderer accepts the whole batch.
     */
    replaceStreamingColumnSources(ids: string[], revisions: Float64Array, lengths: Float64Array, encodings: string[]): void;
    /**
     * Atomically publish newer revisions for existing streamed columns.
     * The renderer still retains no JavaScript typed-array reference.
     */
    replaceStreamingColumns(ids: string[], revisions: Float64Array, sources: Array<any>): void;
    /**
     * Move this chart to at least the shader set `shaders` (`"basic"` or
     * `"full"`, #299), as its first chart with an axis break, a
     * probability axis or polar coordinates would. A chart never goes
     * back, so `"basic"` and a repeated `"full"` do nothing. Any other
     * value throws an `Error` that names it.
     */
    requireShaderSet(shaders: "basic" | "full"): void;
    /**
     * Explicitly rebuild the auto legend from `SeriesConfig.label`: every
     * auto legend row from the series' label; a series without one gets no
     * row.
     */
    resetLegendFromSeriesLabels(): void;
    /**
     * Resizes the canvas surface to `width` × `height` device pixels on a
     * chart with monotonic series (#271), and the plot to `plot_area`
     * (`{ x, y, width, height }` in document pixels, as
     * `takePlotResizeRequest` proposes it; `undefined` keeps the
     * margins): the resize call that takes the groups' sources,
     * `[{ group, start, interval, data, stride?, columns? }]`, `data` as
     * `setMonotonic` takes it. Each group whose series the resize maps to
     * other device pixels is reduced again in this call. Atomic: without a
     * source a moved group needs, the call is refused with
     * `MonotonicSourceRequired` and changes nothing; `resize` refuses such
     * a chart the same way.
     */
    resizeMonotonic(width: number, height: number, sources: FiggyMonotonicSource[], plotArea: FiggyRect | undefined): void;
    /**
     * Resize the swap chain viewport. The chart Config keeps its
     * document/export `chart_area`; live rendering scales that logical
     * document into this surface.
     */
    resize(width: number, height: number): void;
    /**
     * Select the annotation `id` names (its box and handles are drawn on
     * the overlay), or none with `undefined` / `null`. Selecting an
     * annotation clears the decoration selection; selecting a decoration
     * with `onPress` clears this. An id that names no annotation throws
     * `code` `"not_found"` and changes nothing.
     */
    selectAnnotation(id?: string | null): void;
    /**
     * The id of the selected annotation, or `undefined`.
     */
    selectedAnnotation(): string | undefined;
    /**
     * Inspect the first resident typed selection as an object, or `null`
     * when none is selected. Only selected GPU samples are read back. Histograms
     * expose `bin_start`, `bin_end`, `value`, and `orientation`; the value
     * is the stored height (also valid for weighted/density histograms).
     * Point and matrix selections expose their coordinates and cell value.
     */
    selectionDetails(): Promise<FiggySelectionDetails | null>;
    /**
     * Report the effective primitive/grid extent currently drawn.
     *
     * `{ drawn_count, cols, rows, truncated }`: counts, not pixels.
     */
    seriesDrawInfo(seriesId: string): FiggySeriesDrawInfo;
    /**
     * Resolves once a frame draws every series of the chart (#299),
     * drawing again as the pipelines it waits for compile. It rejects with
     * an `Error` carrying `label`, `kind` and `message` when one of those
     * compiles failed (see [`Self::pipeline_failures`]); the chart still
     * draws that series, and the draw reports the error as usual.
     *
     * JS: `await chart.seriesReady();`
     */
    seriesReady(): Promise<void>;
    /**
     * Set the layer that receives pointer interaction: `"Base"`,
     * `{ "Overlay": index }`, `"Annotations"`, `{ "Subplot": index }` or
     * `{ "SubplotOverlay": [subplot, overlay] }`. The hit map is
     * rebuilt for that layer (`HitMap::for_active_layer`) and the
     * element selection is cleared when the layer changes. An overlay
     * index past the overlay list is stored as `"Base"`; the stored
     * layer is returned. Drawn pixels never depend on it.
     * JS: `chart.setActiveLayer({ Overlay: 0 })`
     */
    setActiveLayer(layer: FiggyLayerRef): FiggyLayerRef;
    /**
     * Replace annotation `id` with an `Annotation` object (#499). The
     * item keeps `id` when it has none; an id another annotation has
     * throws `code` `"duplicate_id"`. An unknown `id` throws
     * `"not_found"`. Nothing changes on a refusal.
     */
    setAnnotation(id: string, item: FiggyAnnotation): void;
    /**
     * Show or hide the whole annotation layer. Hiding skips the two
     * composite draws and re-rasterizes nothing.
     */
    setAnnotationsVisible(visible: boolean): void;
    /**
     * Fill the chart area with a colour under everything the chart draws
     * (`{ r, g, b, a }`, components `0..=1`), or leave it transparent
     * (`null`) so the page or the export's clear colour shows through
     * (#265). `setClearColor` takes the same colour object for the
     * surface behind the document.
     */
    setBackground(color: FiggyColor | null): void;
    /**
     * Open a legacy box plot document (`BoxPlotChart` JSON, what
     * `FiggyBoundedChart` took as the `"boxplot"` family) as this Cartesian
     * chart.
     *
     * `Config::from_boxplot` turns the document into a config with a
     * categorical axis and a grouped `bar_groups`, one `BoxPlot` series per
     * document series and what those read: the category positions
     * (`boxplot.positions`, a registry column), and per series its record
     * of box statistics (`boxplot.record.<series id>`, as `registerRecord`
     * registers one) and, when it has outliers, its ragged outlier column
     * (`boxplot.outliers.<series id>`, as `registerRagged`). The summaries
     * upload through borrowed adapters; nothing is copied. Without a
     * document `value_range` the value axis is fitted to the records' and
     * outliers' statistics with a tenth of the span as padding and rounded
     * to nice ticks. The chart keeps its chart area, and an explicit
     * `decorations.data_area` (logical pixels, edges rounded to whole
     * pixels) is the data area in it (`Config::fit_legacy_data_area`, #334)
     * unless the layout cannot hold it, which keeps the automatic layout; the series, columns,
     * records and config of a box plot document opened before are
     * replaced, every other column stays. From here on the chart is edited
     * through the Cartesian API.
     *
     * The replace is atomic (#311): see "Document replace" on
     * [`Self::set_radar_document`]. The ids are the documented ones for
     * every document opened.
     *
     * Returns the conversion report and takes the loss policy described
     * in "Review and apply" on [`Self::set_radar_document`] (#334).
     *
     * JS: `const report = chart.setBoxplotDocument(doc, { refuse: "any" });`
     */
    setBoxplotDocument(document: object, options?: FiggyDocumentOptions): FiggyConversionReport;
    /**
     * Open a legacy categorical bar chart document (`CategoricalChart` JSON,
     * what `FiggyBoundedChart` took as the `"categorical"` family) as this
     * Cartesian chart.
     *
     * `Config::from_categorical` turns the document into a config with a
     * categorical axis and `bar_groups`, one `CategoryBars` series per
     * document series and the columns those read: the category positions
     * (`categorical.positions`) and one value column per series
     * (`categorical.values.<series id>`), registered as one batch. The
     * value axis is fitted to the bars from the columns' statistics and
     * rounded to nice ticks. The chart keeps its chart area, and an explicit
     * `decorations.data_area` (logical pixels, edges rounded to whole
     * pixels) is the data area in it (`Config::fit_legacy_data_area`, #334)
     * unless the layout cannot hold it, which keeps the automatic layout; the series,
     * columns and config of a categorical document opened before
     * are replaced, every other column stays. From here on the chart is
     * edited through the Cartesian API (`getConfig` / `setConfig`,
     * `getSeries` / `setSeries`, the column registry).
     *
     * The replace is atomic (#311): see "Document replace" on
     * [`Self::set_radar_document`]. The ids are the documented ones for
     * every document opened.
     *
     * Returns the conversion report and takes the loss policy described
     * in "Review and apply" on [`Self::set_radar_document`] (#334).
     *
     * JS: `const report = chart.setCategoricalDocument(doc, { refuse: "any" });`
     */
    setCategoricalDocument(document: object, options?: FiggyDocumentOptions): FiggyConversionReport;
    /**
     * Set the WebGPU surface clear color used behind the chart panel:
     * `{ r, g, b, a }` (#499), the colour object `setBackground` takes.
     * Components are linear 0..1 RGBA floats, each clamped to 0..1; a
     * non-finite component (NaN, ±Infinity) is read as 0. This is
     * host/app state: it does not change the chart config. Anything but
     * a colour object throws `code` `"clear_color"`.
     */
    setClearColor(color: FiggyColor): void;
    /**
     * Replace the colourbar's z-axis options as one SSoT value. This is
     * the focused edit boundary for tick direction/style/length, value
     * direction, tick-label style/offsets, and title options.
     */
    setColorbarAxis(axis: FiggyAxisOptions): void;
    /**
     * Set the colourbar title text, a label with `$…$` spans as TeX, and
     * make it visible. An empty string
     * hides it. The full rich-text/title offsets remain available through
     * `setColorbarAxis` or the chart Config SSoT.
     */
    setColorbarTitle(text: string): void;
    /**
     * [`Self::set_config`] from JSON text, the form `getConfigJson`
     * writes: a document read from a file or a store. A document without
     * `version` reads as the current version (#499).
     */
    setConfigJson(text: string): void;
    /**
     * Replace the whole option SSoT from a config object (`FiggyConfig`).
     * Marks everything dirty — the next `frame()` re-rasters the chrome and
     * refreshes the transform, exactly like any other config edit.
     * Use `getConfig`, edit only the desired fields, then submit the
     * complete config here for selective control. For example, writing
     * only axis `min` / `max` preserves tick and label settings, whereas
     * the auto-fit helpers derive those settings along with the range.
     * This call does not auto-fit ranges or fit the title band.
     * JS: `chart.setConfig(cfg);`
     */
    setConfig(config: FiggyConfig): void;
    /**
     * Replace one contour series' levels with axis-native nice levels.
     * The resulting explicit values remain the series SSoT.
     */
    setContourNiceLevels(seriesId: string, targetCount: number, useColormapColors: boolean): number;
    /**
     * Set the exit of link `index` of the range link series `series_id`
     * (#357), a fraction `0..=1` of its predecessor's drawn length from
     * the start; `undefined` or a non-finite value clears it, so the next
     * layout chooses. Returns `false` and changes nothing for an unknown
     * series, an index past its links or a fraction outside `0..=1`.
     */
    setLinkExitOffset(seriesId: string, index: number, offset?: number | null): boolean;
    /**
     * Shows a monotonic chart (#271): `config` and `series`, a
     * document and series as `setConfig` and `setSeries` take them,
     * registered as a monotonic chart, which alone may hold monotonic line
     * series. Its x range and plot are written only by `setMonotonic`,
     * `appendMonotonic`, `resizeMonotonic` and `fitLayout`; every other
     * setter edits its document as on any chart and refuses a document
     * that would move them. Its monotonic series draw nothing until their
     * group's first `setMonotonic`. A previous monotonic chart is
     * replaced; `clearMonotonicDocument` shows the general chart again.
     * The document keeps the general chart's `chart_area`: the surface owns
     * it, and `resizeMonotonic` alone changes it. A Feynman series is
     * refused (`MonotonicFeynman`), here and by `setSeries` while the
     * chart is shown. Streamed calls and `loadDemo` refuse the chart
     * while it is shown (#468).
     */
    setMonotonicDocument(config: FiggyConfig, series: FiggySeriesConfig[]): void;
    /**
     * The full call of a monotonic group (#271). `source` is one entry of
     * the `sources` `resizeMonotonic` takes (#499):
     * `{ group, start, interval, data, stride?, columns? }`. Every series
     * of the chart that names `group` is reduced in full from `data`, its
     * samples at `x = start + i × interval`. `data` is an `Array` of typed
     * arrays, one per channel (leave `stride` and `columns` undefined), or
     * one interleaved typed array with `stride` values per frame, its
     * channels the frame `columns` (every column by default). Any of
     * `Float64Array`, `Float32Array`, `Int32Array`, `Int16Array`,
     * `Uint16Array` and `Uint8Array`. `range` sets the x range of the
     * group's axes, the only call that does: `[x_min, x_max]`, or
     * `"autoscale"` to fit the x range to the samples' span and each y axis
     * the group draws on to the values every monotonic series on that axis
     * keeps, this group's and any other's (the general auto-fit refuses the
     * chart). Returns `{ len, truncated, dropped, x_range, pixel_offset }`.
     * JS: `chart.setMonotonic({ group: "daq", start: 0, interval: 1e-3, data: [ch0, ch1] }, "autoscale")`
     */
    setMonotonic(source: FiggyMonotonicSource, range: FiggyMonotonicRange): FiggyMonotonicUpdate;
    /**
     * Replace the chart's selection (`picked_data`). Passing `null` clears
     * it.
     */
    setPickedData(picked: FiggyDataSelectionsConfig | null): void;
    /**
     * Pool growth on an otherwise out-of-space upload, on by default.
     * Growth remains bounded by the device storage-binding limit and
     * the configured renderer memory budget; `false` keeps the pool's
     * current capacity.
     */
    setPoolAutoGrowth(enabled: boolean): void;
    /**
     * Open a legacy radar document (`RadarChart` JSON, what
     * `FiggyBoundedChart` took as the `"radar"` family) as this polar chart.
     *
     * `Config::from_radar` turns the document into a polar config whose
     * angle axis holds the document's categories, one `Radar` series per
     * document series and the columns those read: the category indices
     * (`radar.positions`) and one value column per series
     * (`radar.values.<series id>`). The values upload through borrowed
     * adapters; nothing is copied. Without a document `value_range` the
     * radius axis is fitted to the value columns' statistics, from zero
     * when no value is negative (as the former chart fitted it), and
     * rounded to nice ticks; a document `ring_spacing` is the ring spacing
     * either way. The chart keeps its chart area, and an explicit
     * `decorations.data_area` (logical pixels, edges rounded to whole
     * pixels) is the data area in it (`Config::fit_legacy_data_area`, #334)
     * unless the layout cannot hold it, which keeps the automatic layout; the series, columns and
     * config of a radar document opened before are replaced, every other
     * column stays. From here on the chart is edited through the Cartesian
     * API (`getConfig` / `setConfig`, `getSeries` / `setSeries`, the
     * column registry), and its vertices pick, select and step as points.
     *
     * # Review and apply
     *
     * The three document calls convert the document once, on this chart's
     * chart area (`Config::from_*_with_report_in`, #334), and install that
     * conversion. They return its report as JSON, `{config, series,
     * uploads, columns, notes}`, which is what `convert_*_document` returns
     * with `{"chart_area": [x, y, width, height]}` set to this chart's
     * chart area. The report's `config` is the converted one; the
     * installed config also has its value axis fitted (`getConfig`).
     * `options` is an optional JSON object `{"refuse"?: ["path", ...] |
     * "any"}`: when a note's path is a listed path or lies under one
     * (followed by `.` or `[`), or with `"any"` when there is any note,
     * the call rejects at `"validate"` with `code` `"conversion_loss"` and
     * the refused notes as `notes`, before anything is installed. Other
     * option fields, or another `refuse`, reject at `"validate"` with
     * `code` `"invalid_options"`.
     *
     * # Document replace
     *
     * The three document calls replace the chart atomically (#311), in
     * one renderer transaction. They prepare the candidate config, series
     * and uploads, check them (styles; each documented id is free or holds
     * what the document uploads under it: a column, a record or a ragged
     * column, and is not streamed), then upload every column, record and
     * ragged column under its documented id (`radar.positions`,
     * `boxplot.record.<series id>`, ...), fit the axes from the candidate
     * columns, and commit the columns, the removal of the previous
     * document's columns and the chart's config and series in one step.
     * The previous document's columns are each id under `categorical.`,
     * `boxplot.` or `radar.` that the replaced series read, of whichever
     * family, that the new document does not upload again; an id it does
     * upload again is replaced in place. The ids are therefore the
     * documented ones for every document opened.
     * On a chart that shows a monotonic document
     * (`setMonotonicDocument`), the document replaces the general chart
     * behind it and the monotonic chart ends with the commit, as
     * `clearMonotonicDocument` ends it; a failure leaves the monotonic
     * document shown.
     *
     * A failure rejects with an `Error` whose `stage` is `"validate"`
     * (parse, validation, styles, ids), `"upload"` (a column that the GPU or the memory budget cannot hold, with the `code` and byte fields of
     * `registerColumnF32`), `"fit"` or `"commit"` (the series checks
     * against the candidate columns, the chart's revisions, the picker)
     * and whose message names the stage and the cause. The chart's
     * config, series, columns, element and data selections, picks and
     * image are then exactly as they were: nothing reaches the chart
     * before the commit, which cannot fail. Only a broken internal
     * invariant after the commit (the monotonic chart or the chart itself
     * gone) rejects then, with an error that names it as internal and no
     * `stage`; the new document is shown in that case.
     *
     * Memory: the transaction builds a complete candidate column pool, so
     * at the peak the GPU holds the live pool slab, the new document's
     * staging (half of it for single-lane columns, plus their transient
     * expansion buffer) and a candidate slab of the pool's capacity — or a
     * grown one, twice the capacity or what the surviving columns and the
     * new document need, when they do not fit. The previous document's
     * columns take no room in the candidate. After the commit the former
     * slab stays as the pool's backup when the capacity did not change.
     * A memory budget that cannot hold the peak refuses the call at the
     * upload stage with `code` `"budget_exceeded"`.
     *
     * JS: `const report = chart.setRadarDocument(doc, { refuse: "any" });`
     */
    setRadarDocument(document: object, options?: FiggyDocumentOptions): FiggyConversionReport;
    /**
     * [`Self::set_series`] from JSON text, the form `getSeriesJson`
     * writes.
     */
    setSeriesJson(text: string): void;
    /**
     * Set / change / remove a series' legend label. `'\n'` breaks lines;
     * unicode sub/superscripts (`₀`, `⁻`, …) map to styled segments;
     * `$…$` spans are TeX and `\$` is a dollar sign.
     * Empty string removes the legend row. Returns `true` when the
     * series exists.
     */
    setSeriesLabel(seriesId: string, label: string): boolean;
    /**
     * Replace the series declarations from an array of series objects.
     * Column references must already be registered; GPU styles are
     * rebuilt, legend labels are kept for series ids that survive.
     *
     * `Contour` and `HeatmapContour` accept `contour.levels` lists with
     * 0 through 1024 entries. A list with 1025 or more entries rejects the
     * call with a JavaScript exception; the previously committed
     * chart config, series declarations, and GPU styles remain active.
     * The WASM facade neither adds a smaller limit nor truncates levels.
     * Contour labels use the same 1024 capacity for automatic and explicit
     * placement. `spacing_px` must be finite and positive even for hidden
     * labels or explicit anchors; rejection preserves the prior state.
     */
    setSeries(series: FiggySeriesConfig[]): void;
    /**
     * Hold or release the snap modifier (Alt / Option, #440): while it is
     * held, a decoration or annotation drag follows the pointer exactly
     * and shows no guide; released, the drag snaps again. A host calls
     * it from its key or pointer events (`event.altKey`).
     *
     * JS: `chart.setSnapModifier(event.altKey);`
     */
    setSnapModifier(held: boolean): void;
    /**
     * Place subplot `index`'s frame at `(x, y)` with `width` x `height`, in
     * document pixels (the coordinates of `getConfig`'s `chart_area`s):
     * anywhere, inside the parent chart (an inset), over another panel or
     * beside every one. The subplot's plot must fit in the frame; an error
     * leaves the document unchanged. A pointer drag on the frame does the
     * same on the base layer. The insets nested in this subplot's plot
     * move with it, and an inset follows later moves and resizes of the
     * plot it is nested in from where it was put (#392).
     * `area` is `{ x, y, width, height }` (#499), whole document pixels,
     * the shape `subplotArea` returns.
     * JS: `chart.setSubplotArea(0, { x: 120, y: 80, width: 320, height: 240 });`
     */
    setSubplotArea(index: number, area: FiggyRect): void;
    /**
     * Fill subplot `index`'s plot with a colour (`{ r, g, b, a }`) or leave
     * it transparent (`null`): an inset usually covers the parent's data
     * under it.
     */
    setSubplotBackground(index: number, color: FiggyColor | null): void;
    /**
     * How subplot `index`'s text follows its cell (#292): `"Auto"` (the
     * default) draws its titles, tick labels, legend and colourbar text at
     * the stored sizes times `subplotTextFactor(index)`; `"Fixed"` draws
     * the stored sizes. The stored sizes are never changed;
     * [`Self::subplot_text_scale`] reads the mode back.
     * JS: `chart.setSubplotTextScale(0, "Fixed");`
     */
    setSubplotTextScale(index: number, mode: string): void;
    /**
     * Set the title text and grow its band if needed. Like every text
     * setter (`setXTitle`, `setYTitle`, `setColorbarTitle`, and the
     * labels of `add_line_series` and `setSeriesLabel`), it reads the
     * text as matplotlib reads a label: `$…$`, `\(…\)` and `$$…$$` spans
     * are TeX, `\$` is a dollar sign, and text whose TeX does not parse is
     * shown as written. For a text-only edit that keeps the exact margin,
     * use `getConfig` / `setConfig` and change only `chart_title.text`.
     */
    setTitle(text: string): void;
    /**
     * Set the bottom x axis title, a label with `$…$` spans as TeX.
     */
    setXTitle(text: string): void;
    /**
     * Set the left y axis title, a label with `$…$` spans as TeX.
     */
    setYTitle(text: string): void;
    /**
     * Install coupled chart metadata in one renderer transaction.
     */
    set_host_state(config: string, series: string): void;
    /**
     * The shader set this chart compiles (#299): `"basic"` or `"full"`.
     *
     * Returns a plain string, not JSON.
     */
    shaderSet(): "basic" | "full";
    /**
     * Move the resident typed data selection using source indices
     * (`ChartMut::step_selection`): `Config::step_selection` over
     * the chart's series and the registered column lengths, and a
     * monotonic series' point over the points its envelope keeps (#271).
     */
    stepSelection(dx: number, dy: number): boolean;
    /**
     * Pure metadata inspection; does not poll, reserve a range, or draw.
     */
    streamStatus(): FiggyJson;
    streamingCapabilities(): FiggyJson;
    streamingUsage(): StreamingUsageResult;
    /**
     * Subplot `index`'s frame as `{ x, y, width, height }` in document
     * pixels, the shape `setSubplotArea` takes.
     */
    subplotArea(index: number): FiggyRect;
    /**
     * The factor subplot `index` draws its text with now (#292,
     * `Config::subplot_text_factor`): 1 for a `"Fixed"` subplot or a cell
     * as large as the parent chart, down to 0.5 for a small cell. It
     * follows `setSubplotArea`, a frame drag and a resize of the parent
     * chart.
     */
    subplotTextFactor(index: number): number;
    /**
     * Subplot `index`'s text mode (#292, #295), as its setter
     * [`Self::set_subplot_text_scale`] takes it: `"Auto"` or `"Fixed"`.
     *
     * Returns a plain string, not JSON.
     */
    subplotTextScale(index: number): "Auto" | "Fixed";
    /**
     * The member of the family `name` subplot `index` takes (#295), as
     * [`Self::apply_theme`] gives it there, as a plain object to edit and
     * pass to [`Self::apply_custom_theme`]. Refused as [`Self::theme`]
     * refuses the name, and with `code` `"subplot_index"` for an index
     * past the subplots.
     *
     * Returns a plain object, not a JSON string.
     */
    subplotTheme(index: number, name: string): FiggyTheme;
    /**
     * The plot rect the last plot-area resize gesture on a chart with
     * monotonic series proposed, as JSON `{ x, y, width, height }` in
     * document pixels, or `undefined` (#271). Read once: the element emits
     * it as `figgy-plot-resize`, and the host applies it with
     * `resizeMonotonic(width, height, sources, plotArea)`.
     */
    takePlotResizeRequest(): FiggyRect | undefined;
    /**
     * The theme names (#291, #295, #527, #530), as an array of strings:
     * the six families, `gallery`, `cool-slate`, `midnight`, `warm-paper`,
     * `dashboard` and `dashboard-dark`.
     *
     * Returns an array of strings, not a JSON string.
     */
    themeNames(): string[];
    /**
     * [`Self::theme`] with its series palette replaced by the preset
     * `cycle` (#357): the family's chrome and parts with, say, the
     * Okabe–Ito or ColorBrewer Set2 colours. Pass it to
     * [`Self::apply_custom_theme`]. Refused as [`Self::theme`] refuses the
     * name.
     *
     * Returns a plain object, not a JSON string.
     */
    themeWithPalette(name: string, cycle: ColorCycle): FiggyTheme;
    /**
     * The member of the family `name` the chart takes (#295), as a plain
     * object (`Theme`'s fields, colours as `{r, g, b, a}`). Edit it and
     * pass it to [`Self::apply_custom_theme`]. A name that is not a family
     * throws an `Error` with `code` `"theme_unknown_name"` and the family
     * `names`.
     *
     * Returns a plain object, not a JSON string.
     */
    theme(name: string): FiggyTheme;
    /**
     * Atomically replace an existing column from a `Float32Array`.
     * Missing ids are rejected; every accepted call performs an upload.
     */
    updateRegisterColumnF32(id: string, data: Float32Array): void;
    /**
     * Atomically replace an existing column from a `Float64Array` as
     * GPU `(hi, lo)` pairs. Every accepted call performs an upload.
     */
    updateRegisterColumnF64(id: string, data: Float64Array): void;
    /**
     * Zoom a 3D chart's camera (`Config.view_3d`): the eye distance is
     * divided by `factor` and clamped (`Config::zoom_view`). Returns whether
     * the view changed; a flat chart never does.
     */
    zoomView(factor: number): boolean;
    /**
     * Apply a wheel zoom to the active panel.
     */
    zoom_host_view(identity: string, factor: number, x: number, y: number, zoom_x: boolean, zoom_y: boolean): boolean;
}

/**
 * A handle on a chart's background pipeline compiles that does not borrow
 * the chart (#315), from [`FiggyChart::readiness`]. While one of its waits
 * is pending the host keeps full use of the chart: `pipelineStatus()`,
 * `frame()`, `resize()` and `free()` all work. It holds the chart's compile
 * queue weakly and keeps nothing alive. Once the chart is freed a pending
 * or later wait rejects with an `Error` whose message starts with
 * `"chart disposed"`, and `status().disposed` is `true`. The handle draws
 * nothing: after `seriesReady()` resolves, the host's next `frame()`
 * draws the series (or use `chart.seriesReady()`, which draws, but
 * borrows the chart until it settles). Free the handle with `free()` when
 * done; freeing it ends nothing.
 *
 * A chart that compiles no pipeline in the background (one made without
 * the browser's async compile queue) gives a handle with nothing to wait
 * for: its waits resolve at once and `disposed` stays `false`.
 *
 * JS:
 * ```js
 * const readiness = chart.readiness();
 * const ready = readiness.seriesReady(); // the chart stays usable
 * overlay.textContent = `${readiness.status().screen.ready} /
 * ${readiness.status().screen.total}`;
 * chart.resize(w, h);
 * await ready;
 * chart.frame();
 * ```
 */
export class FiggyReadiness {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Resolves once every background compile scheduled so far has ended,
     * like `chart.pipelinesReady()` but without borrowing the chart.
     * Rejects like [`Self::series_ready`].
     */
    pipelinesReady(): Promise<void>;
    /**
     * Resolves once every background compile the chart's last frame
     * needed has ended, like `chart.seriesReady()` but without drawing
     * and without borrowing the chart. Rejects with an `Error` carrying
     * `label`, `kind` and `message` when one of them failed, or with a
     * `"chart disposed"` `Error` once the chart is freed. The promise owns
     * a clone of the handle; it does not borrow this object.
     */
    seriesReady(): Promise<void>;
    /**
     * The chart's background compiles now, as a plain object (not a JSON
     * string): `{ screen: { total, ready, compiling, failed }, all: { … },
     * disposed }`. `screen` and `all` are as in `chart.pipelineStatus()`;
     * there is no `frameComplete` (only a frame decides it, so read it on
     * the chart). `disposed` is `true` once the chart is freed; the counts
     * are zero then. Readable at any time, also while a wait is pending.
     */
    status(): FiggyReadinessStatus;
}

/**
 * Opaque renderer-issued replay operation. Contains no column payload.
 */
export class StreamingOperationHandle {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
}

/**
 * Result of one non-blocking exact streaming step.
 */
export class StreamingStepResult {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly revision: string;
    readonly status: string;
    readonly submittedPrimitives: number;
    readonly totalPrimitives: number;
}

/**
 * Current bounded renderer-owned streaming reservations.
 */
export class StreamingUsageResult {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly activeCharts: number;
    readonly inFlightChunks: number;
    readonly reservedGpuBytes: number;
}

/**
 * `layout::auto_layout` (#44) on a config JSON: the config with axis
 * margins, axis title offsets and tick-label formats chosen so its tick
 * labels, titles, legend and colourbar do not overlap, as the renderer
 * draws them. Pure: it reads only the JSON and the text measure and
 * changes no chart; apply the result with `setConfig`. Call it again after
 * an auto-fit or a zoom, which reset a linear axis to decimal labels.
 * Errors are JSON errors.
 *
 * JS: `chart.setConfig(autoLayout(chart.getConfig()));`
 *
 * Lengths in the config are document logical pixels.
 */
export function autoLayout(config: FiggyConfig): FiggyConfig;

/**
 * CSS color strings (`"rgb(r g b / a)"`) for a cycle — lets the host UI
 * render swatches / legends with exactly the chart's palette.
 *
 * JS: `colorCycleCss("Balanced")`
 */
export function colorCycleCss(cycle: ColorCycle): string[];

/**
 * A legacy box plot document (`BoxPlotChart` JSON) converted without a
 * chart (`Config::from_boxplot_with_report_in`), in the shape and with the
 * `options` `convertCategoricalDocument` takes. A record upload is
 * `{column, role: "box_record", rows, fields}` and an outlier upload
 * `{column, role: "box_outliers", len, groups}`.
 *
 * JS: `const converted = convertBoxplotDocument(doc);`
 */
export function convertBoxplotDocument(document: object, options?: FiggyConvertOptions): FiggyConvertedDocument;

/**
 * A legacy categorical bar document (`CategoricalChart` JSON) converted
 * without a chart (`Config::from_categorical_with_report_in`): `{config,
 * series, uploads, columns, notes}`. `uploads` describes each column to
 * register (`{column, role, len}`, without the values); `columns` names
 * the document series of each (`{series_id, role, column}`); `notes` lists
 * every field the document set that the chart does not carry
 * (`{path, kind: "dropped" | "changed", reason}`).
 *
 * `options` is an optional object `{"chart_area"?: [x, y, width,
 * height]}` (#334): the chart area in whole logical pixels, as the chart's
 * `chart_area` (`getConfig().chart_area`). The conversion places the
 * config on it and fits an explicit `decorations.data_area` to it, so the
 * result is the report `setCategoricalDocument` returns on a chart of
 * that chart area: the same config, series and notes. Without it, the
 * config keeps the placeholder chart area (1000 x 800) and the data area
 * is fitted to that. A data area the layout cannot hold is noted as
 * dropped with the reason. Options that are not such an object, or that
 * name another field, throw an `Error` with `code` `"invalid_options"`.
 * Throws the JSON error, or the document rule (an `Error` with a `code`),
 * as `setCategoricalDocument` does.
 *
 * JS: `const { config, series, notes } = convertCategoricalDocument(doc, { chart_area: chartAreaOfTheChart });`
 */
export function convertCategoricalDocument(document: object, options?: FiggyConvertOptions): FiggyConvertedDocument;

/**
 * A legacy radar document (`RadarChart` JSON) converted without a chart
 * (`Config::from_radar_with_report_in`), in the shape and with the
 * `options` `convertCategoricalDocument` takes.
 *
 * JS: `const converted = convertRadarDocument(doc);`
 */
export function convertRadarDocument(document: object, options?: FiggyConvertOptions): FiggyConvertedDocument;

/**
 * The default config (`default::default_config`) as an object: the
 * document a new chart starts from, for an editor to fill in. Its
 * `chart_area` is a placeholder the host sets.
 *
 * JS: `const config = defaultConfig();`
 */
export function defaultConfig(): FiggyConfig;

/**
 * The default config for a chart of the series list `series`
 * (`default::config_for_series`, #357) as an object: `defaultConfig()` in the
 * frame the series' family draws by default. A chart that draws a Feynman
 * series has no axes, grid or tick labels (`AxisPreset::Hidden`), one that
 * draws an energy-level series takes the Grotrian frame, one that draws a
 * range link series takes the timeline frame (`default_timeline_config`),
 * and every other list gives `defaultConfig()`. The frame is chosen here, once: an
 * `applyAxisPreset` or `setConfig` afterwards keeps the host's choice.
 * Throws for a series list that does not parse.
 *
 * JS: `const config = defaultConfigForSeries(series);`
 */
export function defaultConfigForSeries(series: FiggySeriesConfig[]): FiggyConfig;

/**
 * Every valid `draw_style` mode tag, as an array of strings.
 */
export function drawStyleModes(): string[];

/**
 * Parameter metadata for one `draw_style` mode — an array of
 * `{key, min, max, default, integer}`. Ranges are the RECOMMENDED
 * slider spans (the SSoT accepts values beyond them; the renderer
 * applies only safety guards), and they come from the model crate, so
 * hosts never hardcode them.
 *
 * JS: `const specs = drawStyleParamSpecs("constellation");`
 * Valid modes: `drawStyleModes()`.
 */
export function drawStyleParamSpecs(mode: string): FiggyDrawStyleParamSpec[];

/**
 * The layout `FiggyChart.inspectDocumentLayout(config)` reports for
 * a candidate config on a canvas whose surface is `surface_width` x
 * `surface_height` physical pixels, without a chart (#334): no renderer,
 * GPU device or surface is created, and the result is the JSON a chart
 * of that surface size reports for the same candidate: a canvas places
 * its document by its surface size alone, and the result's `scale` is
 * that fit. Refused with code `config_json` or `layout` as
 * `inspectDocumentLayout` refuses a candidate, and with `invalid_size`
 * for a dimension that is not a whole number of pixels from 1.
 *
 * JS: `const layout = inspectConfigLayout(cfg, canvas.width, canvas.height);`
 */
export function inspectConfigLayout(config: FiggyConfig, surfaceWidth: number, surfaceHeight: number): FiggyDocumentLayout;

/**
 * A config in its normalized form: read and written back, so an
 * omitted optional field takes its documented default, a field at its
 * default is written as the renderer writes it, and the document carries
 * its `version` (#499). Numbers keep every bit. Throws the JSON error
 * (`code` `"json"`) when the value is not a config; a config that reads
 * but breaks a rule is returned as it is (`validateConfig` checks it).
 *
 * JS: `const canonical = normalizeConfig(cfg);`
 */
export function normalizeConfig(config: FiggyConfig): FiggyConfig;

/**
 * A rich text from TeX (`RichText::from_tex`, #45): text with `$…$` or
 * `\(…\)` math spans, as a `RichText` object for any title, axis
 * title, legend, label or annotation text of `setConfig` / `setSeries`.
 * `options` is `{ fontSize, font?, color? }` (#499): the size in logical
 * pixels, the font family (`""`, the default, is the renderer's) and the
 * colour (`{ r, g, b, a }`, default opaque black). Errors name the TeX
 * byte range (`code` `"invalid_tex"`); options that are not this object
 * throw `code` `"invalid_options"`.
 *
 * JS: `cfg.chart_title.text = richTextFromTex("$E = mc^2$", { fontSize: 16 });`
 */
export function richTextFromTex(tex: string, options: FiggyTexOptions): FiggyRichText;

/**
 * Check a config and, when given, a series list against the
 * chart rules (`Config::validate_chart`, then `Config::validate_series`)
 * without a chart. Returns `{"valid": bool, "errors": [..]}`; it does not
 * throw for a refused document. An error is `{stage, path, field,
 * series_id, series_index, code, message}`: `stage` is `"parse"`,
 * `"chart"` or `"series"`; `path` names the field (`"bottom_x"`,
 * `"colorbar.axis"`, `"series[2]"`, or `"config"` / `"series"` for a
 * value that does not read as one, which adds `line` and `column`); `code` is the
 * rule's code, as on the `Error`s `setConfig` throws (`"json"` for a
 * parse error). The rules stop at the first refusal, so `errors` holds at
 * most one. What needs the column pool (registered columns, lengths, GPU
 * limits) is checked by `setConfig` / `setSeries` only.
 *
 * JS: `const { valid, errors } = validateConfig(cfg, series);`
 */
export function validateConfig(config: FiggyConfig, series?: FiggySeriesConfig[]): FiggyValidationReport;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_autostreamingrangerequestresult_free: (a: number, b: number) => void;
    readonly __wbg_autostreamingrequestresult_free: (a: number, b: number) => void;
    readonly __wbg_columntransaction_free: (a: number, b: number) => void;
    readonly __wbg_columnuploadhandle_free: (a: number, b: number) => void;
    readonly __wbg_figgyboundedchart_free: (a: number, b: number) => void;
    readonly __wbg_figgychart_free: (a: number, b: number) => void;
    readonly __wbg_figgyreadiness_free: (a: number, b: number) => void;
    readonly __wbg_streamingoperationhandle_free: (a: number, b: number) => void;
    readonly __wbg_streamingstepresult_free: (a: number, b: number) => void;
    readonly __wbg_streamingusageresult_free: (a: number, b: number) => void;
    readonly autoLayout: (a: any) => [number, number, number];
    readonly autostreamingrangerequestresult_encodings: (a: number) => [number, number];
    readonly autostreamingrangerequestresult_lengths: (a: number) => [number, number];
    readonly autostreamingrangerequestresult_offsets: (a: number) => [number, number];
    readonly autostreamingrangerequestresult_revision: (a: number) => [number, number];
    readonly autostreamingrangerequestresult_sameSelectionRequest: (a: number, b: number) => number;
    readonly autostreamingrangerequestresult_sourceIds: (a: number) => [number, number];
    readonly autostreamingrangerequestresult_sourceLengths: (a: number) => [number, number];
    readonly autostreamingrangerequestresult_sourceRevisions: (a: number) => [number, number];
    readonly autostreamingrangerequestresult_status: (a: number) => [number, number];
    readonly autostreamingrangerequestresult_submittedPrimitives: (a: number) => number;
    readonly autostreamingrangerequestresult_totalPrimitives: (a: number) => number;
    readonly autostreamingrequestresult_jobId: (a: number) => [number, number];
    readonly autostreamingrequestresult_revision: (a: number) => [number, number];
    readonly autostreamingrequestresult_sourceIds: (a: number) => [number, number];
    readonly autostreamingrequestresult_sourceRevisions: (a: number) => [number, number];
    readonly autostreamingrequestresult_status: (a: number) => [number, number];
    readonly autostreamingrequestresult_submittedPrimitives: (a: number) => number;
    readonly autostreamingrequestresult_totalPrimitives: (a: number) => number;
    readonly colorCycleCss: (a: number) => [number, number, number, number];
    readonly columntransaction_cancel: (a: number) => void;
    readonly columntransaction_commit: (a: number, b: number) => [number, number];
    readonly columntransaction_hasState: (a: number) => number;
    readonly columntransaction_isOpen: (a: number) => number;
    readonly columntransaction_length: (a: number, b: number, c: number) => [number, number];
    readonly columntransaction_push: (a: number, b: number, c: number, d: number, e: any) => [number, number];
    readonly columntransaction_setState: (a: number, b: any, c: number) => [number, number];
    readonly columntransaction_stage: (a: number, b: number, c: any) => [number, number];
    readonly columntransaction_stagedCount: (a: number) => number;
    readonly columntransaction_written: (a: number, b: number, c: number) => [number, number];
    readonly columnuploadhandle_cancel: (a: number) => void;
    readonly columnuploadhandle_commit: (a: number, b: number) => [number, number];
    readonly columnuploadhandle_isOpen: (a: number) => number;
    readonly columnuploadhandle_length: (a: number) => number;
    readonly columnuploadhandle_push: (a: number, b: number, c: any) => [number, number];
    readonly columnuploadhandle_written: (a: number) => number;
    readonly convertBoxplotDocument: (a: any, b: number) => [number, number, number];
    readonly convertCategoricalDocument: (a: any, b: number) => [number, number, number];
    readonly convertRadarDocument: (a: any, b: number) => [number, number, number];
    readonly defaultConfig: () => [number, number, number];
    readonly defaultConfigForSeries: (a: any) => [number, number, number];
    readonly drawStyleModes: () => [number, number, number];
    readonly drawStyleParamSpecs: (a: number, b: number) => [number, number, number];
    readonly figgyboundedchart_activeLayer: (a: number) => [number, number, number];
    readonly figgyboundedchart_addAnnotation: (a: number, b: any) => [number, number, number, number];
    readonly figgyboundedchart_addCornerNote: (a: number, b: any, c: number, d: number) => [number, number, number, number];
    readonly figgyboundedchart_annotationHandle: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly figgyboundedchart_annotationIds: (a: number) => any;
    readonly figgyboundedchart_annotationPreview: (a: number, b: any) => [number, number, number];
    readonly figgyboundedchart_annotationVertex: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly figgyboundedchart_annotationWarnings: (a: number) => [number, number, number];
    readonly figgyboundedchart_annotations: (a: number) => [number, number, number];
    readonly figgyboundedchart_applyTheme: (a: number, b: number, c: number) => [number, number];
    readonly figgyboundedchart_applyThemeWithPalette: (a: number, b: number, c: number, d: number) => [number, number];
    readonly figgyboundedchart_clearSelection: (a: number) => [number, number];
    readonly figgyboundedchart_create: (a: any, b: number, c: number, d: any, e: number, f: number) => any;
    readonly figgyboundedchart_createOn: (a: number, b: any, c: number, d: number, e: any, f: number, g: number) => [number, number, number];
    readonly figgyboundedchart_decorations: (a: number) => [number, number, number];
    readonly figgyboundedchart_dragAnnotation: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly figgyboundedchart_dragDecoration: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly figgyboundedchart_exportPdf: (a: number, b: number) => any;
    readonly figgyboundedchart_exportPng: (a: number, b: number) => any;
    readonly figgyboundedchart_exportPngWithBackground: (a: number, b: number, c: any) => any;
    readonly figgyboundedchart_exportSvg: (a: number, b: number) => any;
    readonly figgyboundedchart_firstFrameReady: (a: number) => any;
    readonly figgyboundedchart_frame: (a: number) => [number, number];
    readonly figgyboundedchart_getDocument: (a: number) => [number, number, number];
    readonly figgyboundedchart_getDocumentJson: (a: number) => [number, number, number, number];
    readonly figgyboundedchart_gpu_ready: (a: number) => any;
    readonly figgyboundedchart_hasSelection: (a: number) => number;
    readonly figgyboundedchart_hitAnnotation: (a: number, b: number, c: number) => [number, number];
    readonly figgyboundedchart_hitTest: (a: number, b: number, c: number) => any;
    readonly figgyboundedchart_hit_decoration: (a: number, b: number, c: number, d: number) => any;
    readonly figgyboundedchart_hover: (a: number, b: number, c: number, d: number) => any;
    readonly figgyboundedchart_onMove: (a: number, b: number, c: number) => [number, number];
    readonly figgyboundedchart_onPress: (a: number, b: number, c: number) => any;
    readonly figgyboundedchart_onRelease: (a: number) => [number, number];
    readonly figgyboundedchart_pick: (a: number, b: number, c: number, d: number) => any;
    readonly figgyboundedchart_pointerToAnchor: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly figgyboundedchart_regenerateLabels: (a: number, b: number) => [number, number];
    readonly figgyboundedchart_removeAnnotation: (a: number, b: number, c: number) => [number, number];
    readonly figgyboundedchart_resetDecorationPosition: (a: number, b: number, c: number) => [number, number, number];
    readonly figgyboundedchart_resize: (a: number, b: number, c: number) => void;
    readonly figgyboundedchart_resizeHandle: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly figgyboundedchart_selectAnnotation: (a: number, b: number, c: number) => [number, number];
    readonly figgyboundedchart_selectDecoration: (a: number, b: number, c: number) => [number, number];
    readonly figgyboundedchart_selectedAnnotation: (a: number) => [number, number];
    readonly figgyboundedchart_setActiveLayer: (a: number, b: any) => [number, number, number];
    readonly figgyboundedchart_setAnnotation: (a: number, b: number, c: number, d: any) => [number, number];
    readonly figgyboundedchart_setAnnotationsVisible: (a: number, b: number) => [number, number];
    readonly figgyboundedchart_setDocument: (a: number, b: any, c: number, d: number) => [number, number];
    readonly figgyboundedchart_setDocumentJson: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly figgyboundedchart_setSnapModifier: (a: number, b: number) => [number, number];
    readonly figgyboundedchart_stepSelection: (a: number, b: number, c: number) => [number, number, number];
    readonly figgyboundedchart_supportedFamilies: () => any;
    readonly figgyboundedchart_themeNames: (a: number) => any;
    readonly figgychart__autoStreamChartRequestRanges: (a: number) => [number, number, number];
    readonly figgychart__autoStreamChartStep: (a: number, b: number, c: number, d: number, e: number, f: any) => [number, number, number];
    readonly figgychart__autoStreamChartSubmitRanges: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: any) => [number, number, number];
    readonly figgychart__beginStreamExport: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart__beginStreaming: (a: number, b: number) => [number, number];
    readonly figgychart__cancelStreamOperationAndWait: (a: number, b: number) => any;
    readonly figgychart__cancelStreaming: (a: number) => [number, number];
    readonly figgychart__cancelStreamingAndWait: (a: number) => any;
    readonly figgychart__discardStreamSelectionRequest: (a: number, b: number) => [number, number];
    readonly figgychart__finishStreamExport: (a: number, b: number) => any;
    readonly figgychart__requestAutoStreamingChart: (a: number, b: number) => [number, number, number];
    readonly figgychart__requestResidentStreamHandoff: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly figgychart__requestStreamAutoFit: (a: number, b: number) => [number, number, number];
    readonly figgychart__setStreamChunkBudget: (a: number, b: number) => [number, number];
    readonly figgychart__setStreamOperationChunkBudget: (a: number, b: number, c: number) => [number, number];
    readonly figgychart__streamOperationRequestRanges: (a: number, b: number) => [number, number, number];
    readonly figgychart__streamOperationSubmitRanges: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: any) => [number, number, number];
    readonly figgychart__streamSelectionRequestRanges: (a: number) => [number, number, number];
    readonly figgychart__streamSelectionSubmitRanges: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: any) => [number, number];
    readonly figgychart__streamStep: (a: number, b: number, c: number, d: number, e: number, f: any) => [number, number, number];
    readonly figgychart__streamingGpuReady: (a: number) => any;
    readonly figgychart__suspendStreamSelection: (a: number) => [number, number];
    readonly figgychart_activeLayer: (a: number) => [number, number, number];
    readonly figgychart_addAnnotation: (a: number, b: any) => [number, number, number, number];
    readonly figgychart_addCornerNote: (a: number, b: any, c: number, d: number) => [number, number, number, number];
    readonly figgychart_annotationHandle: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly figgychart_annotationIds: (a: number) => [number, number, number];
    readonly figgychart_annotationPreview: (a: number, b: any) => [number, number, number];
    readonly figgychart_annotationVertex: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly figgychart_annotationWarnings: (a: number) => [number, number, number];
    readonly figgychart_annotations: (a: number) => [number, number, number];
    readonly figgychart_appendMonotonic: (a: number, b: any, c: any) => [number, number, number];
    readonly figgychart_applyAxisPreset: (a: number, b: number) => [number, number];
    readonly figgychart_applyColorCycle: (a: number, b: number) => [number, number];
    readonly figgychart_applyCustomTheme: (a: number, b: any) => [number, number];
    readonly figgychart_applyCustomThemeTo: (a: number, b: any, c: any) => [number, number];
    readonly figgychart_applyTheme: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_applyThemeTo: (a: number, b: number, c: number, d: any) => [number, number];
    readonly figgychart_autoFitAll: (a: number, b: number) => any;
    readonly figgychart_autoFitColorbar: (a: number, b: number) => [number, number];
    readonly figgychart_autoFitOverlayX: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly figgychart_autoFitOverlayY: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly figgychart_autoFitSubplot: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly figgychart_autoFitX: (a: number, b: number, c: number, d: number) => [number, number];
    readonly figgychart_autoFitY: (a: number, b: number, c: number, d: number) => [number, number];
    readonly figgychart_beginColumnUpload: (a: number, b: any) => [number, number, number];
    readonly figgychart_beginColumnsTransaction: (a: number, b: number) => [number, number, number];
    readonly figgychart_clearMonotonicDocument: (a: number) => [number, number];
    readonly figgychart_clearSelection: (a: number) => [number, number];
    readonly figgychart_columnRevision: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_configureAutoResidency: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_configureStreaming: (a: number, b: any) => [number, number];
    readonly figgychart_convertAnnotationAnchor: (a: number, b: any, c: number, d: number) => [number, number, number];
    readonly figgychart_create: (a: any) => any;
    readonly figgychart_createWithOptions: (a: any, b: any) => any;
    readonly figgychart_createWithProgress: (a: any, b: any) => any;
    readonly figgychart_dataAreaRect: (a: number) => [number, number, number];
    readonly figgychart_decorationBounds: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_demoteAutoResidentColumns: (a: number, b: number, c: number, d: number, e: number, f: any) => [number, number];
    readonly figgychart_dragAnnotation: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly figgychart_ensureExtentEngine: (a: number) => any;
    readonly figgychart_exportPdf: (a: number, b: number) => any;
    readonly figgychart_exportPdfMonotonic: (a: number, b: number, c: any) => any;
    readonly figgychart_exportPng: (a: number, b: number) => any;
    readonly figgychart_exportPngMonotonic: (a: number, b: number, c: any) => any;
    readonly figgychart_exportSvg: (a: number, b: number) => any;
    readonly figgychart_exportSvgMonotonic: (a: number, b: number, c: any) => any;
    readonly figgychart_firstFrameReady: (a: number) => any;
    readonly figgychart_fitConfig: (a: number, b: any, c: number) => [number, number, number];
    readonly figgychart_fitConfigScoped: (a: number, b: any, c: any, d: number) => [number, number, number];
    readonly figgychart_fitLayout: (a: number, b: number) => [number, number];
    readonly figgychart_fitPointSizeDomain: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_fitRanges: (a: number) => [number, number];
    readonly figgychart_fitVectorScale: (a: number, b: number, c: number, d: number) => [number, number];
    readonly figgychart_fitYAxesConfig: (a: number, b: any, c: number) => [number, number, number];
    readonly figgychart_fit_host_feynman: (a: number, b: number, c: number, d: number) => [number, number];
    readonly figgychart_fit_host_radial_labels: (a: number, b: number, c: number) => any;
    readonly figgychart_format_value_labels: (a: number) => any;
    readonly figgychart_frame: (a: number) => [number, number];
    readonly figgychart_frameComplete: (a: number) => number;
    readonly figgychart_getConfig: (a: number) => [number, number, number];
    readonly figgychart_getConfigJson: (a: number) => [number, number, number, number];
    readonly figgychart_getSeries: (a: number) => [number, number, number];
    readonly figgychart_getSeriesJson: (a: number) => [number, number, number, number];
    readonly figgychart_gpuMemoryStatus: (a: number) => [number, number, number];
    readonly figgychart_gpu_ready: (a: number) => any;
    readonly figgychart_hasSelection: (a: number) => [number, number, number];
    readonly figgychart_hitAnnotation: (a: number, b: number, c: number) => [number, number, number, number];
    readonly figgychart_hitTest: (a: number, b: number, c: number) => [number, number, number, number];
    readonly figgychart_insets: (a: number) => [number, number, number];
    readonly figgychart_inspectColumnAdmission: (a: number, b: number, c: number) => [number, number, number, number];
    readonly figgychart_inspectDocumentLayout: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly figgychart_inspectStreamingCapabilities: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly figgychart_interruptRender: (a: number) => [number, number, number, number];
    readonly figgychart_legendEntry: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_monotonicGroups: (a: number) => [number, number, number];
    readonly figgychart_needsSource: (a: number) => [number, number, number];
    readonly figgychart_nextViewPointIndex: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly figgychart_onMove: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_onPress: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_onRelease: (a: number) => [number, number];
    readonly figgychart_pan_host_view: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly figgychart_panelAt: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_pickData: (a: number, b: number, c: number, d: number) => any;
    readonly figgychart_pickPoint: (a: number, b: number, c: number, d: number) => any;
    readonly figgychart_pipelineFailures: (a: number) => [number, number, number];
    readonly figgychart_pipelineStatus: (a: number) => [number, number, number];
    readonly figgychart_pipelinesReady: (a: number) => any;
    readonly figgychart_placeFeynmanVertices: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_pointerToAnchor: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly figgychart_prepare_data_pick: (a: number) => any;
    readonly figgychart_prepare_interaction: (a: number) => [number, number];
    readonly figgychart_pressEnergyLabel: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly figgychart_pressFeynman: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly figgychart_pressRangeLink: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly figgychart_pressValueLabel: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_prewarmAll: (a: number) => any;
    readonly figgychart_prewarmAllWithProgress: (a: number, b: any) => any;
    readonly figgychart_prewarmGpuPicking: (a: number) => any;
    readonly figgychart_read_project_sources: (a: number, b: number, c: number) => any;
    readonly figgychart_readiness: (a: number) => number;
    readonly figgychart_registerColumnF32: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly figgychart_registerColumnF64: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly figgychart_registerColumnsF32: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly figgychart_registerColumnsF64: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly figgychart_registerFont: (a: number, b: number, c: number) => [number, number, number, number];
    readonly figgychart_registerRagged: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly figgychart_registerRecord: (a: number, b: number, c: number, d: any) => [number, number];
    readonly figgychart_registerStreamingColumnSources: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number];
    readonly figgychart_registerStreamingColumns: (a: number, b: number, c: number, d: number, e: number, f: any) => [number, number];
    readonly figgychart_registerTriangles: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly figgychart_releaseUnusedGpuMemory: (a: number) => any;
    readonly figgychart_removeAnnotation: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_removeColumn: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_removeSeries: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_removeTriangles: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_renderWarnings: (a: number) => [number, number, number];
    readonly figgychart_replaceStreamingColumnSources: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number];
    readonly figgychart_replaceStreamingColumns: (a: number, b: number, c: number, d: number, e: number, f: any) => [number, number];
    readonly figgychart_requireShaderSet: (a: number, b: any) => [number, number];
    readonly figgychart_resetLegendFromSeriesLabels: (a: number) => [number, number];
    readonly figgychart_resize: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_resizeMonotonic: (a: number, b: number, c: number, d: any, e: any) => [number, number];
    readonly figgychart_selectAnnotation: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_selectedAnnotation: (a: number) => [number, number, number, number];
    readonly figgychart_selectionDetails: (a: number) => any;
    readonly figgychart_seriesDrawInfo: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_seriesReady: (a: number) => any;
    readonly figgychart_setActiveLayer: (a: number, b: any) => [number, number, number];
    readonly figgychart_setAnnotation: (a: number, b: number, c: number, d: any) => [number, number];
    readonly figgychart_setAnnotationsVisible: (a: number, b: number) => [number, number];
    readonly figgychart_setBackground: (a: number, b: any) => [number, number];
    readonly figgychart_setBoxplotDocument: (a: number, b: any, c: number) => [number, number, number];
    readonly figgychart_setCategoricalDocument: (a: number, b: any, c: number) => [number, number, number];
    readonly figgychart_setClearColor: (a: number, b: any) => [number, number];
    readonly figgychart_setColorbarAxis: (a: number, b: any) => [number, number];
    readonly figgychart_setColorbarTitle: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_setConfig: (a: number, b: any) => [number, number];
    readonly figgychart_setConfigJson: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_setContourNiceLevels: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly figgychart_setLinkExitOffset: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly figgychart_setMonotonic: (a: number, b: any, c: any) => [number, number, number];
    readonly figgychart_setMonotonicDocument: (a: number, b: any, c: any) => [number, number];
    readonly figgychart_setPickedData: (a: number, b: any) => [number, number];
    readonly figgychart_setPoolAutoGrowth: (a: number, b: number) => void;
    readonly figgychart_setRadarDocument: (a: number, b: any, c: number) => [number, number, number];
    readonly figgychart_setSeries: (a: number, b: any) => [number, number];
    readonly figgychart_setSeriesJson: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_setSeriesLabel: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly figgychart_setSnapModifier: (a: number, b: number) => [number, number];
    readonly figgychart_setSubplotArea: (a: number, b: number, c: any) => [number, number];
    readonly figgychart_setSubplotBackground: (a: number, b: number, c: any) => [number, number];
    readonly figgychart_setSubplotTextScale: (a: number, b: number, c: number, d: number) => [number, number];
    readonly figgychart_setTitle: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_setXTitle: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_setYTitle: (a: number, b: number, c: number) => [number, number];
    readonly figgychart_set_host_state: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly figgychart_shaderSet: (a: number) => [number, number];
    readonly figgychart_stepSelection: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_streamStatus: (a: number) => [number, number, number, number];
    readonly figgychart_streamingCapabilities: (a: number) => [number, number];
    readonly figgychart_streamingUsage: (a: number) => number;
    readonly figgychart_subplotArea: (a: number, b: number) => [number, number, number];
    readonly figgychart_subplotTextFactor: (a: number, b: number) => [number, number, number];
    readonly figgychart_subplotTextScale: (a: number, b: number) => [number, number, number, number];
    readonly figgychart_subplotTheme: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly figgychart_takePlotResizeRequest: (a: number) => [number, number, number];
    readonly figgychart_theme: (a: number, b: number, c: number) => [number, number, number];
    readonly figgychart_themeNames: (a: number) => any;
    readonly figgychart_themeWithPalette: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly figgychart_updateRegisterColumnF32: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly figgychart_updateRegisterColumnF64: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly figgychart_zoomView: (a: number, b: number) => [number, number, number];
    readonly figgychart_zoom_host_view: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly figgyreadiness_pipelinesReady: (a: number) => any;
    readonly figgyreadiness_seriesReady: (a: number) => any;
    readonly figgyreadiness_status: (a: number) => [number, number, number];
    readonly inspectConfigLayout: (a: any, b: number, c: number) => [number, number, number];
    readonly normalizeConfig: (a: any) => [number, number, number];
    readonly richTextFromTex: (a: number, b: number, c: any) => [number, number, number];
    readonly streamingstepresult_revision: (a: number) => [number, number];
    readonly streamingstepresult_status: (a: number) => [number, number];
    readonly streamingstepresult_submittedPrimitives: (a: number) => number;
    readonly streamingstepresult_totalPrimitives: (a: number) => number;
    readonly streamingusageresult_activeCharts: (a: number) => number;
    readonly streamingusageresult_inFlightChunks: (a: number) => number;
    readonly streamingusageresult_reservedGpuBytes: (a: number) => number;
    readonly validateConfig: (a: any, b: number) => [number, number, number];
    readonly wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___js_sys_6cddfa3b670ef922___Function_fn_wasm_bindgen_54fefb75fc756602___JsValue_____wasm_bindgen_54fefb75fc756602___sys__Undefined___js_sys_6cddfa3b670ef922___Function_fn_wasm_bindgen_54fefb75fc756602___JsValue_____wasm_bindgen_54fefb75fc756602___sys__Undefined_______true_: (a: number, b: number, c: any, d: any) => void;
    readonly wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___JsValue__core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true_: (a: number, b: number, c: any) => [number, number];
    readonly wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_404af5e16e69d899___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true_: (a: number, b: number, c: any) => [number, number];
    readonly wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_404af5e16e69d899___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true__310: (a: number, b: number, c: any) => [number, number];
    readonly wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_404af5e16e69d899___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true__311: (a: number, b: number, c: any) => [number, number];
    readonly wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___JsValue______true_: (a: number, b: number, c: any) => void;
    readonly wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wgpu_404af5e16e69d899___backend__webgpu__webgpu_sys__gen_GpuDeviceLostInfo__GpuDeviceLostInfo______true_: (a: number, b: number, c: any) => void;
    readonly wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wgpu_404af5e16e69d899___backend__webgpu__webgpu_sys__gen_GpuDeviceLostInfo__GpuDeviceLostInfo______true__309: (a: number, b: number, c: any) => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_destroy_closure: (a: number, b: number) => void;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __externref_drop_slice: (a: number, b: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
