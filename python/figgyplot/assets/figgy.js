/* @ts-self-types="./figgy.d.ts" */

/**
 * Exact range selected by the renderer-owned automatic cursor.
 */
export class AutoStreamingRangeRequestResult {
    static __wrap(ptr) {
        const obj = Object.create(AutoStreamingRangeRequestResult.prototype);
        obj.__wbg_ptr = ptr;
        AutoStreamingRangeRequestResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        AutoStreamingRangeRequestResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_autostreamingrangerequestresult_free(ptr, 0);
    }
    /**
     * @returns {string[]}
     */
    get encodings() {
        const ret = wasm.autostreamingrangerequestresult_encodings(this.__wbg_ptr);
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {Float64Array}
     */
    get lengths() {
        const ret = wasm.autostreamingrangerequestresult_lengths(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {Float64Array}
     */
    get offsets() {
        const ret = wasm.autostreamingrangerequestresult_offsets(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {string}
     */
    get revision() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.autostreamingrangerequestresult_revision(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @param {AutoStreamingRangeRequestResult} other
     * @returns {boolean}
     */
    sameSelectionRequest(other) {
        _assertClass(other, AutoStreamingRangeRequestResult);
        const ret = wasm.autostreamingrangerequestresult_sameSelectionRequest(this.__wbg_ptr, other.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {string[]}
     */
    get sourceIds() {
        const ret = wasm.autostreamingrangerequestresult_sourceIds(this.__wbg_ptr);
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {Float64Array}
     */
    get sourceLengths() {
        const ret = wasm.autostreamingrangerequestresult_sourceLengths(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {Float64Array}
     */
    get sourceRevisions() {
        const ret = wasm.autostreamingrangerequestresult_sourceRevisions(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {string}
     */
    get status() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.autostreamingrangerequestresult_status(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    get submittedPrimitives() {
        const ret = wasm.autostreamingrangerequestresult_submittedPrimitives(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get totalPrimitives() {
        const ret = wasm.autostreamingrangerequestresult_totalPrimitives(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) AutoStreamingRangeRequestResult.prototype[Symbol.dispose] = AutoStreamingRangeRequestResult.prototype.free;

/**
 * Result of asking the renderer to start or coalesce one automatic draw.
 */
export class AutoStreamingRequestResult {
    static __wrap(ptr) {
        const obj = Object.create(AutoStreamingRequestResult.prototype);
        obj.__wbg_ptr = ptr;
        AutoStreamingRequestResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        AutoStreamingRequestResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_autostreamingrequestresult_free(ptr, 0);
    }
    /**
     * @returns {string | undefined}
     */
    get jobId() {
        const ret = wasm.autostreamingrequestresult_jobId(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * @returns {string}
     */
    get revision() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.autostreamingrequestresult_revision(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string[]}
     */
    get sourceIds() {
        const ret = wasm.autostreamingrequestresult_sourceIds(this.__wbg_ptr);
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {Float64Array}
     */
    get sourceRevisions() {
        const ret = wasm.autostreamingrequestresult_sourceRevisions(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * @returns {string}
     */
    get status() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.autostreamingrequestresult_status(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    get submittedPrimitives() {
        const ret = wasm.autostreamingrequestresult_submittedPrimitives(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get totalPrimitives() {
        const ret = wasm.autostreamingrequestresult_totalPrimitives(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) AutoStreamingRequestResult.prototype[Symbol.dispose] = AutoStreamingRequestResult.prototype.free;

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
 * - `setState(config_json, series_json?)` stages the next Config and,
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
    static __wrap(ptr) {
        const obj = Object.create(ColumnTransaction.prototype);
        obj.__wbg_ptr = ptr;
        ColumnTransactionFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ColumnTransactionFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_columntransaction_free(ptr, 0);
    }
    /**
     * Abandon the transaction and release every staging buffer. Nothing
     * was registered. Calling it on a closed transaction does nothing.
     */
    cancel() {
        wasm.columntransaction_cancel(this.__wbg_ptr);
    }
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
     * @param {FiggyChart} chart
     */
    commit(chart) {
        _assertClass(chart, FiggyChart);
        const ret = wasm.columntransaction_commit(this.__wbg_ptr, chart.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Whether a state was staged with `setState`.
     * @returns {boolean}
     */
    hasState() {
        const ret = wasm.columntransaction_hasState(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * Whether the transaction is still open.
     * @returns {boolean}
     */
    isOpen() {
        const ret = wasm.columntransaction_isOpen(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * The length in values of staged column `id`; `undefined` for an id
     * that is not staged.
     * @param {string} id
     * @returns {number | undefined}
     */
    length(id) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.columntransaction_length(this.__wbg_ptr, ptr0, len0);
        return ret[0] === 0 ? undefined : ret[1];
    }
    /**
     * Write one chunk of staged column `id` at value `offset`: a
     * `Float32Array` for an `"f32"` column, a `Float64Array` for an `"f64"`
     * one, at most `max_chunk_bytes` bytes, starting at `written(id)`.
     * Refused with `code` `"invalid_chunk"` as `ColumnUploadHandle.push`
     * refuses a chunk, and for an id that is not staged; a refused chunk
     * changes nothing and the transaction stays open. The array is read in
     * place into the mapped staging buffer; nothing is copied on the way.
     * @param {string} id
     * @param {number} offset
     * @param {Float32Array | Float64Array} values
     */
    push(id, offset, values) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.columntransaction_push(this.__wbg_ptr, ptr0, len0, offset, values);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Stage the chart's next config (a `getConfig` object) and, when
     * `series` is given, its next series (a `getSeries` array); without
     * it the chart keeps its series. The commit installs them as
     * `setConfig` followed by `setSeries` would, legend included, after
     * checking them against the staged columns. A second call replaces
     * the first. A value that does not read is refused here and the
     * staged state stays as it was.
     * @param {FiggyConfig} config
     * @param {FiggySeriesConfig[]} series
     */
    setState(config, series) {
        const ret = wasm.columntransaction_setState(this.__wbg_ptr, config, isLikeNone(series) ? 0 : addToExternrefTable0(series));
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {FiggyChart} chart
     * @param {FiggyColumnStage} column
     */
    stage(chart, column) {
        _assertClass(chart, FiggyChart);
        const ret = wasm.columntransaction_stage(this.__wbg_ptr, chart.__wbg_ptr, column);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * How many columns are staged.
     * @returns {number}
     */
    stagedCount() {
        const ret = wasm.columntransaction_stagedCount(this.__wbg_ptr);
        return ret;
    }
    /**
     * How many values of staged column `id` were written: the offset of
     * its next chunk. `undefined` for an id that is not staged.
     * @param {string} id
     * @returns {number | undefined}
     */
    written(id) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.columntransaction_written(this.__wbg_ptr, ptr0, len0);
        return ret[0] === 0 ? undefined : ret[1];
    }
}
if (Symbol.dispose) ColumnTransaction.prototype[Symbol.dispose] = ColumnTransaction.prototype.free;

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
    static __wrap(ptr) {
        const obj = Object.create(ColumnUploadHandle.prototype);
        obj.__wbg_ptr = ptr;
        ColumnUploadHandleFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ColumnUploadHandleFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_columnuploadhandle_free(ptr, 0);
    }
    /**
     * Abandon the upload and release its staging buffer. Nothing was
     * registered. Calling it on a closed handle does nothing.
     */
    cancel() {
        wasm.columnuploadhandle_cancel(this.__wbg_ptr);
    }
    /**
     * Install the column on `chart`, the chart that began the upload, as
     * one atomic insert or replacement: the series that read it redraw with
     * the new values. Refused, changing nothing, when a value was not
     * written (`"invalid_chunk"`), when `chart` is not the chart that began
     * the upload or the column changed since (`"stale"`), or when the GPU
     * cannot hold the column (the codes of `registerColumnF32`:
     * `"budget_exceeded"`, `"pool_space"`, `"device_limit"`,
     * `"allocation_failed"`). The handle is closed either way.
     * @param {FiggyChart} chart
     */
    commit(chart) {
        _assertClass(chart, FiggyChart);
        const ret = wasm.columnuploadhandle_commit(this.__wbg_ptr, chart.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Whether the upload is still open.
     * @returns {boolean}
     */
    isOpen() {
        const ret = wasm.columnuploadhandle_isOpen(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * The column's length in values.
     * @returns {number}
     */
    length() {
        const ret = wasm.columnuploadhandle_length(this.__wbg_ptr);
        return ret;
    }
    /**
     * Write one chunk at value `offset`: a `Float32Array` for an `"f32"`
     * upload, a `Float64Array` for an `"f64"` one, at most
     * `max_chunk_bytes` bytes. Chunks arrive in order: `offset` must be
     * `written()`, so a chunk that overlaps written values, leaves a gap
     * or runs past the length is refused (`code` `"invalid_chunk"`), as is
     * one of the other array type. A refused chunk changes nothing; the
     * upload stays open. The array's values are read in place and written
     * into the mapped staging buffer; nothing is copied on the way.
     * @param {number} offset
     * @param {Float32Array | Float64Array} values
     */
    push(offset, values) {
        const ret = wasm.columnuploadhandle_push(this.__wbg_ptr, offset, values);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * How many values were written: the offset of the next chunk.
     * @returns {number}
     */
    written() {
        const ret = wasm.columnuploadhandle_written(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) ColumnUploadHandle.prototype[Symbol.dispose] = ColumnUploadHandle.prototype.free;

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
    static __wrap(ptr) {
        const obj = Object.create(FiggyBoundedChart.prototype);
        obj.__wbg_ptr = ptr;
        FiggyBoundedChartFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        FiggyBoundedChartFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_figgyboundedchart_free(ptr, 0);
    }
    /**
     * The layer that receives pointer interaction.
     * @returns {FiggyLayerRef}
     */
    activeLayer() {
        const ret = wasm.figgyboundedchart_activeLayer(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Append an `Annotation` object and return its id (#499): an item
     * without one takes the first free `"annotation-<n>"`; an id another
     * annotation has throws `code` `"duplicate_id"`.
     * @param {FiggyAnnotation} item
     * @returns {string}
     */
    addAnnotation(item) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.figgyboundedchart_addAnnotation(this.__wbg_ptr, item);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Append a text note at the plot's `corner` (a `NoteAlign` name:
     * `"TopLeft"`, `"Top"`, ..., `"BottomRight"`), its block inside the
     * plot, and return its id (#258, #499). `text` is a `RichText`
     * object; the note owns it. It is an ordinary text annotation.
     * @param {FiggyRichText} text
     * @param {string} corner
     * @returns {string}
     */
    addCornerNote(text, corner) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(corner, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.figgyboundedchart_addCornerNote(this.__wbg_ptr, text, ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * The compass name of annotation `id`'s live handle under a point.
     * @param {string} id
     * @param {number} x
     * @param {number} y
     * @returns {string | undefined}
     */
    annotationHandle(id, x, y) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_annotationHandle(this.__wbg_ptr, ptr0, len0, x, y);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        let v2;
        if (ret[0] !== 0) {
            v2 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v2;
    }
    /**
     * The `id` of every annotation, in drawing order, as an array of
     * strings: `""` for an item without one (#315). Like
     * `FiggyChart.annotationIds`.
     * @returns {string[]}
     */
    annotationIds() {
        const ret = wasm.figgyboundedchart_annotationIds(this.__wbg_ptr);
        return ret;
    }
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
     * @param {FiggyAnnotation} item
     * @returns {FiggyAnnotationPreview}
     */
    annotationPreview(item) {
        const ret = wasm.figgyboundedchart_annotationPreview(this.__wbg_ptr, item);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * The vertex handle (`"v<i>"`) of polygon annotation `id` under a
     * point.
     * @param {string} id
     * @param {number} x
     * @param {number} y
     * @returns {string | undefined}
     */
    annotationVertex(id, x, y) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_annotationVertex(this.__wbg_ptr, ptr0, len0, x, y);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        let v2;
        if (ret[0] !== 0) {
            v2 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v2;
    }
    /**
     * Annotations the current frame skipped, as `[{ index, reason }]`.
     * @returns {FiggyAnnotationWarning[]}
     */
    annotationWarnings() {
        const ret = wasm.figgyboundedchart_annotationWarnings(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * The drawn annotations: `index`, `id`, `element`, `kind`, the
     * selection box `rect` and `handles` in physical canvas pixels, and
     * `selected`. Skipped items are listed by `annotationWarnings` instead.
     * @returns {FiggyDrawnAnnotation[]}
     */
    annotations() {
        const ret = wasm.figgyboundedchart_annotations(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * [`Self::apply_theme`] with the palette preset `cycle` on the
     * top-level slices instead of the family's colours (#357). Refused,
     * changing nothing, as [`Self::apply_theme`] refuses the name.
     * @param {string} name
     * @param {ColorCycle} cycle
     */
    applyThemeWithPalette(name, cycle) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_applyThemeWithPalette(this.__wbg_ptr, ptr0, len0, (__wbindgen_enum_ColorCycle.indexOf(cycle) + 1 || 11) - 1);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {string} name
     */
    applyTheme(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_applyTheme(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Clear the decoration and data selections. The guides of a drag in
     * progress go with them (#440): they belong to the element they were
     * shown for.
     */
    clearSelection() {
        const ret = wasm.figgyboundedchart_clearSelection(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {FiggyChart} parent
     * @param {HTMLCanvasElement} canvas
     * @param {string} family
     * @param {FiggyRadialDocument} document
     * @param {number} width
     * @param {number} height
     * @returns {Promise<FiggyBoundedChart>}
     */
    static createOn(parent, canvas, family, document, width, height) {
        _assertClass(parent, FiggyChart);
        const ptr0 = passStringToWasm0(family, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_createOn(parent.__wbg_ptr, canvas, ptr0, len0, document, width, height);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * A radial chart on its own device, drawn to `canvas`: `document` is
     * the radial document object (`getDocument`'s shape) and `width` x
     * `height` its logical size. One GPU surface; no kernel PNG transport
     * is used for interactive frames.
     * @param {HTMLCanvasElement} canvas
     * @param {string} family
     * @param {FiggyRadialDocument} document
     * @param {number} width
     * @param {number} height
     * @returns {Promise<FiggyBoundedChart>}
     */
    static create(canvas, family, document, width, height) {
        const ptr0 = passStringToWasm0(family, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_create(canvas, ptr0, len0, document, width, height);
        return ret;
    }
    /**
     * Renderer-measured bounds and resize handles of every decoration:
     * `[{ id, rect, handles }]`, rects `[x, y, width, height]` in physical
     * canvas pixels, as `FiggyChart.decorationBounds` reports them (#499).
     * @returns {FiggyDecorationBox[]}
     */
    decorations() {
        const ret = wasm.figgyboundedchart_decorations(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Move annotation `id`, or one of its handles (a compass name or a
     * polygon vertex `"v<i>"`), by a pointer delta in physical canvas
     * pixels. Returns `false` for a rejected move; the document is
     * unchanged then.
     * @param {string} id
     * @param {number} dx
     * @param {number} dy
     * @param {string | null} [handle]
     * @returns {boolean}
     */
    dragAnnotation(id, dx, dy, handle) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        var ptr1 = isLikeNone(handle) ? 0 : passStringToWasm0(handle, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_dragAnnotation(this.__wbg_ptr, ptr0, len0, dx, dy, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * Move decoration (or annotation) `target`, or its resize `handle`, by
     * a pointer delta in physical canvas pixels; returns whether the
     * document changed. Inside a pointer gesture (`onPress` ..
     * `onRelease`) a move snaps to guides; outside one it is the delta.
     * @param {string} target
     * @param {number} dx
     * @param {number} dy
     * @param {string | null} [handle]
     * @returns {boolean}
     */
    dragDecoration(target, dx, dy, handle) {
        const ptr0 = passStringToWasm0(target, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        var ptr1 = isLikeNone(handle) ? 0 : passStringToWasm0(handle, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_dragDecoration(this.__wbg_ptr, ptr0, len0, dx, dy, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * [`Self::export_svg`] as one-page PDF bytes.
     * @param {number} scale
     * @returns {Promise<Uint8Array>}
     */
    exportPdf(scale) {
        const ret = wasm.figgyboundedchart_exportPdf(this.__wbg_ptr, scale);
        return ret;
    }
    /**
     * [`Self::export_png`] over another background (#313): `"document"`
     * (the chart's own, as `exportPng` draws it), `"transparent"` (no
     * background: only the slices, labels and annotations) or a colour
     * object `{ r, g, b, a }` (components `0..=1`). The override is the
     * export's alone: the document, its selection and the image on screen
     * are unchanged. Any other value throws `code` `"export_background"`
     * before anything is drawn.
     * @param {number} scale
     * @param {"document" | "transparent" | FiggyColor} background
     * @returns {Promise<Uint8Array>}
     */
    exportPngWithBackground(scale, background) {
        const ret = wasm.figgyboundedchart_exportPngWithBackground(this.__wbg_ptr, scale, background);
        return ret;
    }
    /**
     * The chart as PNG bytes at `scale ×` its logical size, over the
     * document's own background.
     * @param {number} scale
     * @returns {Promise<Uint8Array>}
     */
    exportPng(scale) {
        const ret = wasm.figgyboundedchart_exportPng(this.__wbg_ptr, scale);
        return ret;
    }
    /**
     * The chart as an SVG document at `scale ×` resolution: the slices and
     * background as one image, the title, labels, leader lines and
     * annotations as vector content.
     * @param {number} scale
     * @returns {Promise<string>}
     */
    exportSvg(scale) {
        const ret = wasm.figgyboundedchart_exportSvg(this.__wbg_ptr, scale);
        return ret;
    }
    /**
     * Submit one frame and wait for actual GPU completion. Hosts must await
     * this before publishing Ready; rejected completion (including device
     * loss) is returned to the caller instead of reporting an unusable chart.
     * @returns {Promise<void>}
     */
    firstFrameReady() {
        const ret = wasm.figgyboundedchart_firstFrameReady(this.__wbg_ptr);
        return ret;
    }
    frame() {
        const ret = wasm.figgyboundedchart_frame(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * [`Self::get_document`] as JSON text, the saved form
     * `setDocumentJson` and `create` (after `JSON.parse`) read back.
     * @returns {string}
     */
    getDocumentJson() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.figgyboundedchart_getDocumentJson(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * The radial document as an object (`FiggyRadialDocument`, #499).
     * @returns {FiggyRadialDocument}
     */
    getDocument() {
        const ret = wasm.figgyboundedchart_getDocument(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Fence display work independently of the host's serialized edits.
     * @returns {Promise<any>}
     */
    gpu_ready() {
        const ret = wasm.figgyboundedchart_gpu_ready(this.__wbg_ptr);
        return ret;
    }
    /**
     * `true` while a decoration, an annotation or a slice is selected.
     * @returns {boolean}
     */
    hasSelection() {
        const ret = wasm.figgyboundedchart_hasSelection(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * The id of the topmost drawn annotation under a point, or
     * `undefined`; `""` for an item without an id, as
     * `FiggyChart.hitAnnotation` reports it.
     * @param {number} x
     * @param {number} y
     * @returns {string | undefined}
     */
    hitAnnotation(x, y) {
        const ret = wasm.figgyboundedchart_hitAnnotation(this.__wbg_ptr, x, y);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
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
     * @param {number} x
     * @param {number} y
     * @returns {Promise<string | undefined>}
     */
    hitTest(x, y) {
        const ret = wasm.figgyboundedchart_hitTest(this.__wbg_ptr, x, y);
        return ret;
    }
    /**
     * Let the host's layout mode target the plot area over plotted data.
     * @param {number} x
     * @param {number} y
     * @param {boolean} edit_area
     * @returns {Promise<string | undefined>}
     */
    hit_decoration(x, y, edit_area) {
        const ret = wasm.figgyboundedchart_hit_decoration(this.__wbg_ptr, x, y, edit_area);
        return ret;
    }
    /**
     * Hover the data under a physical canvas point (`undefined` leaves the
     * chart) and advance the hover animation by `dt` seconds; resolves to
     * whether the chart changed. Asynchronous: the radial chart picks on
     * the GPU.
     * @param {number | null | undefined} x
     * @param {number | null | undefined} y
     * @param {number} dt
     * @returns {Promise<boolean>}
     */
    hover(x, y, dt) {
        const ret = wasm.figgyboundedchart_hover(this.__wbg_ptr, isLikeNone(x) ? Number.MAX_SAFE_INTEGER : Math.fround(x), isLikeNone(y) ? Number.MAX_SAFE_INTEGER : Math.fround(y), dt);
        return ret;
    }
    /**
     * Pointer move by a physical canvas delta (#499, as `FiggyChart.onMove`):
     * drags or resizes what `onPress` pressed. A move without a press, or
     * one the element refuses, changes nothing.
     * @param {number} dx
     * @param {number} dy
     */
    onMove(dx, dy) {
        const ret = wasm.figgyboundedchart_onMove(this.__wbg_ptr, dx, dy);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {number} x
     * @param {number} y
     * @returns {Promise<boolean>}
     */
    onPress(x, y) {
        const ret = wasm.figgyboundedchart_onPress(this.__wbg_ptr, x, y);
        return ret;
    }
    /**
     * Pointer release (#499, as `FiggyChart.onRelease`): ends the gesture;
     * the guides go and the next `frame` draws without them.
     */
    onRelease() {
        const ret = wasm.figgyboundedchart_onRelease(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Select the data under a physical canvas point (or, with `toggle`,
     * toggle it off) and resolve to the selection: the slice, or `null`.
     * Asynchronous: the radial chart picks on the GPU, like
     * `FiggyChart.pickData`.
     * @param {number} x
     * @param {number} y
     * @param {boolean} toggle
     * @returns {FiggyRadialTarget | null}
     */
    pick(x, y, toggle) {
        const ret = wasm.figgyboundedchart_pick(this.__wbg_ptr, x, y, toggle);
        return ret;
    }
    /**
     * The `Anchor` at a physical canvas point for `"Data"` or `"Ratio"`;
     * `null` when the point has no such position (a radial chart has no
     * data anchors).
     * @param {number} x
     * @param {number} y
     * @param {string} kind
     * @returns {FiggyAnchor | null}
     */
    pointerToAnchor(x, y, kind) {
        const ptr0 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_pointerToAnchor(this.__wbg_ptr, x, y, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Rewrite the automatic slice labels from the document's values and
     * label format (#313): each generated text (`text_generated`) and each
     * missing one, as `RadialChart::regenerate_labels` writes them; a text
     * the host wrote stays. With `rewrite_user_text`, every text is
     * rewritten, the host's included (`RadialChart::format_labels`).
     * `setDocument` already regenerates the generated texts of the
     * document it is given; this is the call for an explicit rewrite.
     * @param {boolean} rewriteUserText
     */
    regenerateLabels(rewriteUserText) {
        const ret = wasm.figgyboundedchart_regenerateLabels(this.__wbg_ptr, rewriteUserText);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Remove annotation `id`; the selection follows or clears.
     * @param {string} id
     */
    removeAnnotation(id) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_removeAnnotation(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Put the decoration `id` (an id [`Self::decorations`] lists, such as
     * `"chart_title"` or `"radial_label_0_1"`) back where the layout places
     * it (#313): its stored offset is removed, and for `"data_area"` the
     * explicit plot region too (`DecorationLayout::reset`). Not a drag by
     * the negative offset: nothing is left stored. Returns whether the
     * document changed. An unknown id, and an annotation (which has a
     * position of its own, not an offset), throw.
     * @param {string} id
     * @returns {boolean}
     */
    resetDecorationPosition(id) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_resetDecorationPosition(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * The compass name of decoration (or annotation) `target`'s resize
     * handle under a point, or `undefined`. `x`, `y` are physical canvas
     * pixels.
     * @param {string} target
     * @param {number} x
     * @param {number} y
     * @returns {string | undefined}
     */
    resizeHandle(target, x, y) {
        const ptr0 = passStringToWasm0(target, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_resizeHandle(this.__wbg_ptr, ptr0, len0, x, y);
        let v2;
        if (ret[0] !== 0) {
            v2 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v2;
    }
    /**
     * @param {number} width
     * @param {number} height
     */
    resize(width, height) {
        wasm.figgyboundedchart_resize(this.__wbg_ptr, width, height);
    }
    /**
     * Select annotation `id` (`decorations.selected = Annotation(index)`)
     * or none. Clears the data and decoration selections like
     * `selectDecoration`. An unknown id throws `code` `"not_found"`.
     * @param {string | null} [id]
     */
    selectAnnotation(id) {
        var ptr0 = isLikeNone(id) ? 0 : passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_selectAnnotation(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Select a decoration by the id `hitTest` reported, or none.
     * An `"annotation_<n>"` id selects that drawn annotation
     * (`decorations.selected = Annotation(n)`).
     * @param {string | null} [target]
     */
    selectDecoration(target) {
        var ptr0 = isLikeNone(target) ? 0 : passStringToWasm0(target, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_selectDecoration(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * The id of the selected annotation, or `undefined`.
     * @returns {string | undefined}
     */
    selectedAnnotation() {
        const ret = wasm.figgyboundedchart_selectedAnnotation(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Set the layer that receives pointer interaction: `"Base"` or
     * `"Annotations"` (the radial chart has no overlays, so an
     * `{ "Overlay": n }` is stored as `"Base"`). A change clears the
     * decoration selection (`decorations.selected`, an annotation
     * included); the data selection is kept. Returns the stored layer.
     * Drawn pixels never depend on it.
     * @param {FiggyLayerRef} layer
     * @returns {FiggyLayerRef}
     */
    setActiveLayer(layer) {
        const ret = wasm.figgyboundedchart_setActiveLayer(this.__wbg_ptr, layer);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Replace annotation `id` with an `Annotation` object; the item keeps
     * `id` when it has none. Refused, changing nothing, as
     * `FiggyChart.setAnnotation` refuses.
     * @param {string} id
     * @param {FiggyAnnotation} item
     */
    setAnnotation(id, item) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_setAnnotation(this.__wbg_ptr, ptr0, len0, item);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Show or hide the whole annotation layer without re-rasterizing it.
     * @param {boolean} visible
     */
    setAnnotationsVisible(visible) {
        const ret = wasm.figgyboundedchart_setAnnotationsVisible(this.__wbg_ptr, visible);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * [`Self::set_document`] from JSON text, the form `getDocumentJson`
     * writes.
     * @param {string} text
     * @param {number} width
     * @param {number} height
     */
    setDocumentJson(text, width, height) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgyboundedchart_setDocumentJson(this.__wbg_ptr, ptr0, len0, width, height);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Replace the document with `document` (an object) at logical size
     * `width` x `height`: validated and prepared before the SSOT changes,
     * so the old chart stays on failure.
     * @param {FiggyRadialDocument} document
     * @param {number} width
     * @param {number} height
     */
    setDocument(document, width, height) {
        const ret = wasm.figgyboundedchart_setDocument(this.__wbg_ptr, document, width, height);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Hold or release the snap modifier (Alt / Option, #440): while it is
     * held, a drag follows the pointer exactly and shows no guide;
     * released, the gesture in progress snaps again. A host calls it from
     * its key or pointer events (`event.altKey`).
     *
     * JS: `chart.setSnapModifier(event.altKey);`
     * @param {boolean} held
     */
    setSnapModifier(held) {
        const ret = wasm.figgyboundedchart_setSnapModifier(this.__wbg_ptr, held);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Move the data selection to the next slice with a value (#499, the
     * signature of `FiggyChart.stepSelection`): `dx` or, when `dx` is 0,
     * `dy` gives the direction (positive steps forward, negative back),
     * wrapping at either end. Returns whether the selection moved;
     * `(0, 0)` moves nothing.
     * @param {number} dx
     * @param {number} dy
     * @returns {boolean}
     */
    stepSelection(dx, dy) {
        const ret = wasm.figgyboundedchart_stepSelection(this.__wbg_ptr, dx, dy);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * The chart families `create` opens, as an array of strings (#315):
     * `["radial"]`. The categorical, box plot and radar families moved to
     * `FiggyChart` (`setCategoricalDocument`, `setBoxplotDocument`,
     * `setRadarDocument`); passing one of them to `create` is an error
     * naming that method.
     *
     * JS: `FiggyBoundedChart.supportedFamilies() // ["radial"]`
     * @returns {string[]}
     */
    static supportedFamilies() {
        const ret = wasm.figgyboundedchart_supportedFamilies();
        return ret;
    }
    /**
     * The theme names (#291, #295), as an array of strings: the four
     * families.
     * @returns {string[]}
     */
    themeNames() {
        const ret = wasm.figgyboundedchart_themeNames(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) FiggyBoundedChart.prototype[Symbol.dispose] = FiggyBoundedChart.prototype.free;

export class FiggyChart {
    static __wrap(ptr) {
        const obj = Object.create(FiggyChart.prototype);
        obj.__wbg_ptr = ptr;
        FiggyChartFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        FiggyChartFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_figgychart_free(ptr, 0);
    }
    /**
     * Reserve or inspect the next exact range request. Repeated calls
     * return the same ranges until `_autoStreamChartSubmitRanges`.
     * @returns {AutoStreamingRangeRequestResult}
     */
    _autoStreamChartRequestRanges() {
        const ret = wasm.figgychart__autoStreamChartRequestRanges(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return AutoStreamingRangeRequestResult.__wrap(ret[0]);
    }
    /**
     * Advance at most one renderer-selected automatic chunk. The typed
     * arrays are borrowed only for this call.
     * @param {string[]} ids
     * @param {Float64Array} revisions
     * @param {Array<any>} sources
     * @returns {StreamingStepResult}
     */
    _autoStreamChartStep(ids, revisions, sources) {
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(revisions, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart__autoStreamChartStep(this.__wbg_ptr, ptr0, len0, ptr1, len1, sources);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return StreamingStepResult.__wrap(ret[0]);
    }
    /**
     * Submit exactly the typed-array chunks named by the pending range
     * request. The arrays are borrowed for this call only.
     * @param {string[]} ids
     * @param {Float64Array} revisions
     * @param {Float64Array} sourceLengths
     * @param {Float64Array} offsets
     * @param {Array<any>} sources
     * @returns {StreamingStepResult}
     */
    _autoStreamChartSubmitRanges(ids, revisions, sourceLengths, offsets, sources) {
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(revisions, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passArrayF64ToWasm0(sourceLengths, wasm.__wbindgen_malloc);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passArrayF64ToWasm0(offsets, wasm.__wbindgen_malloc);
        const len3 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart__autoStreamChartSubmitRanges(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, sources);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return StreamingStepResult.__wrap(ret[0]);
    }
    /**
     * Begin an independent replay of the completed stream. The facade
     * supplies only renderer-requested ranges between these calls.
     * @param {number} scale
     * @param {number} maxPrimitivesPerChunk
     * @returns {StreamingOperationHandle}
     */
    _beginStreamExport(scale, maxPrimitivesPerChunk) {
        const ret = wasm.figgychart__beginStreamExport(this.__wbg_ptr, scale, maxPrimitivesPerChunk);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return StreamingOperationHandle.__wrap(ret[0]);
    }
    /**
     * Start or restart this chart's exact streaming surface and renderer-
     * owned CPU cursor. No LOD or downsampling is performed.
     * @param {number} maxPrimitivesPerChunk
     */
    _beginStreaming(maxPrimitivesPerChunk) {
        const ret = wasm.figgychart__beginStreaming(this.__wbg_ptr, maxPrimitivesPerChunk);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * @param {StreamingOperationHandle} handle
     * @returns {Promise<void>}
     */
    _cancelStreamOperationAndWait(handle) {
        _assertClass(handle, StreamingOperationHandle);
        const ret = wasm.figgychart__cancelStreamOperationAndWait(this.__wbg_ptr, handle.__wbg_ptr);
        return ret;
    }
    /**
     * Cancel this chart and resolve only after its submitted work and
     * retired renderer-owned surfaces have crossed the completion fence.
     * @returns {Promise<void>}
     */
    _cancelStreamingAndWait() {
        const ret = wasm.figgychart__cancelStreamingAndWait(this.__wbg_ptr);
        return ret;
    }
    _cancelStreaming() {
        const ret = wasm.figgychart__cancelStreaming(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * @param {AutoStreamingRangeRequestResult} request
     */
    _discardStreamSelectionRequest(request) {
        _assertClass(request, AutoStreamingRangeRequestResult);
        const ret = wasm.figgychart__discardStreamSelectionRequest(this.__wbg_ptr, request.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * @param {StreamingOperationHandle} handle
     * @returns {Promise<Uint8Array>}
     */
    _finishStreamExport(handle) {
        _assertClass(handle, StreamingOperationHandle);
        const ret = wasm.figgychart__finishStreamExport(this.__wbg_ptr, handle.__wbg_ptr);
        return ret;
    }
    /**
     * Ask the renderer to draw the latest chart state. Decoration-only
     * changes reuse the active accumulation; data, series, view, target,
     * and chunk-budget changes replace it after successful preflight.
     * @param {number} maxPrimitivesPerChunk
     * @returns {AutoStreamingRequestResult}
     */
    _requestAutoStreamingChart(maxPrimitivesPerChunk) {
        const ret = wasm.figgychart__requestAutoStreamingChart(this.__wbg_ptr, maxPrimitivesPerChunk);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return AutoStreamingRequestResult.__wrap(ret[0]);
    }
    /**
     * Start a two-phase resident or mixed closure replacement. Existing
     * authority remains live until the range cursor completes.
     * @param {string[]} ids
     * @param {Float64Array} revisions
     * @param {Float64Array} lengths
     * @param {string[]} encodings
     * @param {number} maxPrimitivesPerChunk
     * @returns {AutoStreamingRequestResult}
     */
    _requestResidentStreamHandoff(ids, revisions, lengths, encodings, maxPrimitivesPerChunk) {
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(revisions, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passArrayF64ToWasm0(lengths, wasm.__wbindgen_malloc);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passArrayJsValueToWasm0(encodings, wasm.__wbindgen_malloc);
        const len3 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart__requestResidentStreamHandoff(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, maxPrimitivesPerChunk);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return AutoStreamingRequestResult.__wrap(ret[0]);
    }
    /**
     * Synchronous fit request routing, allowing the facade to wait for
     * renderer progress without holding a wasm mutable borrow.
     * @param {number} padding
     * @returns {boolean}
     */
    _requestStreamAutoFit(padding) {
        const ret = wasm.figgychart__requestStreamAutoFit(this.__wbg_ptr, padding);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * @param {number} primitives
     */
    _setStreamChunkBudget(primitives) {
        const ret = wasm.figgychart__setStreamChunkBudget(this.__wbg_ptr, primitives);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * @param {StreamingOperationHandle} handle
     * @param {number} maxPrimitives
     */
    _setStreamOperationChunkBudget(handle, maxPrimitives) {
        _assertClass(handle, StreamingOperationHandle);
        const ret = wasm.figgychart__setStreamOperationChunkBudget(this.__wbg_ptr, handle.__wbg_ptr, maxPrimitives);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * @param {StreamingOperationHandle} handle
     * @returns {AutoStreamingRangeRequestResult}
     */
    _streamOperationRequestRanges(handle) {
        _assertClass(handle, StreamingOperationHandle);
        const ret = wasm.figgychart__streamOperationRequestRanges(this.__wbg_ptr, handle.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return AutoStreamingRangeRequestResult.__wrap(ret[0]);
    }
    /**
     * @param {StreamingOperationHandle} handle
     * @param {string[]} ids
     * @param {Float64Array} revisions
     * @param {Float64Array} sourceLengths
     * @param {Float64Array} offsets
     * @param {Array<any>} sources
     * @returns {StreamingStepResult}
     */
    _streamOperationSubmitRanges(handle, ids, revisions, sourceLengths, offsets, sources) {
        _assertClass(handle, StreamingOperationHandle);
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(revisions, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passArrayF64ToWasm0(sourceLengths, wasm.__wbindgen_malloc);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passArrayF64ToWasm0(offsets, wasm.__wbindgen_malloc);
        const len3 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart__streamOperationSubmitRanges(this.__wbg_ptr, handle.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, sources);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return StreamingStepResult.__wrap(ret[0]);
    }
    /**
     * Independent selected-row request; it never advances the data cursor.
     * @returns {AutoStreamingRangeRequestResult}
     */
    _streamSelectionRequestRanges() {
        const ret = wasm.figgychart__streamSelectionRequestRanges(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return AutoStreamingRangeRequestResult.__wrap(ret[0]);
    }
    /**
     * @param {AutoStreamingRangeRequestResult} request
     * @param {string[]} ids
     * @param {Float64Array} revisions
     * @param {Float64Array} sourceLengths
     * @param {Float64Array} offsets
     * @param {Array<any>} sources
     */
    _streamSelectionSubmitRanges(request, ids, revisions, sourceLengths, offsets, sources) {
        _assertClass(request, AutoStreamingRangeRequestResult);
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(revisions, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passArrayF64ToWasm0(sourceLengths, wasm.__wbindgen_malloc);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passArrayF64ToWasm0(offsets, wasm.__wbindgen_malloc);
        const len3 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart__streamSelectionSubmitRanges(this.__wbg_ptr, request.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, sources);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Advance at most one renderer-selected chunk. `sources` contains the
     * original replayable typed arrays; only the requested range is read
     * directly into mapped staging, and no owned CPU data mirror is made.
     * @param {string[]} ids
     * @param {Float64Array} revisions
     * @param {Array<any>} sources
     * @returns {StreamingStepResult}
     */
    _streamStep(ids, revisions, sources) {
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(revisions, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart__streamStep(this.__wbg_ptr, ptr0, len0, ptr1, len1, sources);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return StreamingStepResult.__wrap(ret[0]);
    }
    /**
     * Wake after work already submitted to this queue completes. The
     * returned promise owns only its completion receiver, not a chart or
     * renderer borrow. Resolving does not service receipts or draw a frame.
     * @returns {Promise<void>}
     */
    _streamingGpuReady() {
        const ret = wasm.figgychart__streamingGpuReady(this.__wbg_ptr);
        return ret;
    }
    _suspendStreamSelection() {
        const ret = wasm.figgychart__suspendStreamSelection(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * The layer that receives pointer interaction, with the out-of-range
     * fallback applied.
     * JS: `chart.activeLayer()`
     * @returns {FiggyLayerRef}
     */
    activeLayer() {
        const ret = wasm.figgychart_activeLayer(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Append an `Annotation` (an object, the shape `getConfig` holds) and
     * return its id (#499). An item without an `id` takes the first free
     * `"annotation-<n>"`; an id another annotation has throws `code`
     * `"duplicate_id"` and changes nothing.
     * @param {FiggyAnnotation} item
     * @returns {string}
     */
    addAnnotation(item) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.figgychart_addAnnotation(this.__wbg_ptr, item);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Append a text note at the plot's `corner` (a `NoteAlign` name:
     * `"TopLeft"`, `"Top"`, ..., `"BottomRight"`), its block inside the
     * plot, and return its id (#258, #499: the first free
     * `"annotation-<n>"`). `text` is a `RichText` object, the shape
     * `getConfig` holds; the note owns it, such as the unit of the
     * chart's values. It is an ordinary text annotation: move, hide or
     * edit it as one.
     * JS: `const id = chart.addCornerNote(text, "BottomRight");`
     * @param {FiggyRichText} text
     * @param {string} corner
     * @returns {string}
     */
    addCornerNote(text, corner) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(corner, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.figgychart_addCornerNote(this.__wbg_ptr, text, ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * The compass name (`"W"`, `"E"`, ...) of annotation `id`'s handle
     * under a point, or none. Only the handles `annotations` lists are
     * live: a span's two edges, a line's two value handles, an arrow's
     * two endpoints.
     *
     * `x`, `y` are physical canvas pixels. Returns a plain string, not JSON.
     * @param {string} id
     * @param {number} x
     * @param {number} y
     * @returns {string | undefined}
     */
    annotationHandle(id, x, y) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_annotationHandle(this.__wbg_ptr, ptr0, len0, x, y);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        let v2;
        if (ret[0] !== 0) {
            v2 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v2;
    }
    /**
     * The `id` of every annotation, in drawing order, as an array of
     * strings: `""` for an item without one (#315). An id is the host's
     * label (`Annotation.id`), kept by every edit and by serialization,
     * so it survives reordering and removal of other items. Every
     * annotation method takes it (#499).
     *
     * JS: `const ids = chart.annotationIds(); // ["peak", "", "note-1"]`
     * @returns {string[]}
     */
    annotationIds() {
        const ret = wasm.figgychart_annotationIds(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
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
     * @param {FiggyAnnotation} item
     * @returns {FiggyAnnotationPreview}
     */
    annotationPreview(item) {
        const ret = wasm.figgychart_annotationPreview(this.__wbg_ptr, item);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * The vertex handle (`"v<i>"`) of polygon annotation `id` under a
     * point, or none: a polygon's handles are its vertices.
     *
     * `x`, `y` are physical canvas pixels. Returns a plain string, not JSON.
     * @param {string} id
     * @param {number} x
     * @param {number} y
     * @returns {string | undefined}
     */
    annotationVertex(id, x, y) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_annotationVertex(this.__wbg_ptr, ptr0, len0, x, y);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        let v2;
        if (ret[0] !== 0) {
            v2 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v2;
    }
    /**
     * Annotations the current raster skipped, as `[{id, index, reason}]`
     * with `reason` one of `NonFinite`, `NoValueAxis`, `OutOfRange`,
     * `EmptyText`.
     * @returns {FiggyAnnotationWarning[]}
     */
    annotationWarnings() {
        const ret = wasm.figgychart_annotationWarnings(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * The drawn annotations of the current frame as JSON: `index`, `id`,
     * `kind`, the selection box `rect` and its `handles` in physical
     * canvas pixels, and `selected`. Items the raster skipped are
     * absent here and listed by `annotationWarnings`.
     * @returns {FiggyDrawnAnnotation[]}
     */
    annotations() {
        const ret = wasm.figgychart_annotations(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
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
     * @param {FiggyMonotonicSamples} samples
     * @param {FiggyAppendOptions} options
     * @returns {FiggyMonotonicUpdate}
     */
    appendMonotonic(samples, options) {
        const ret = wasm.figgychart_appendMonotonic(this.__wbg_ptr, samples, options);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Apply an axis frame preset to all four axes and every overlay's own
     * axes (decoration-only).
     * @param {AxisPreset} preset
     */
    applyAxisPreset(preset) {
        const ret = wasm.figgychart_applyAxisPreset(this.__wbg_ptr, (__wbindgen_enum_AxisPreset.indexOf(preset) + 1 || 8) - 1);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Switch the series color rotation: applies the palette to the chart
     * (`Config::apply_palette`, #357), so series `i` takes the cycle's
     * colour `i` in every palette-coloured part (a field, an image, an
     * energy-level or a Feynman diagram keeps its colours), rebuilds the
     * GPU styles, and redraws the legend symbols of the base chart, its
     * overlays and its subplots. Later `add_*_series` calls continue the
     * cycle.
     * @param {ColorCycle} cycle
     */
    applyColorCycle(cycle) {
        const ret = wasm.figgychart_applyColorCycle(this.__wbg_ptr, (__wbindgen_enum_ColorCycle.indexOf(cycle) + 1 || 11) - 1);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * [`Self::apply_custom_theme`] to the charts `scope` names (the forms
     * [`Self::apply_theme_to`] takes): `[0]` themes subplot 0 alone,
     * whatever the base chart's kind. A chart in scope of another kind
     * than the theme throws `"theme_wrong_kind"`, an index past the
     * subplots `"subplot_index"`.
     * @param {FiggyTheme} theme
     * @param {FiggyThemeScope} scope
     */
    applyCustomThemeTo(theme, scope) {
        const ret = wasm.figgychart_applyCustomThemeTo(this.__wbg_ptr, theme, scope);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Apply `theme`, an object [`Self::theme`] handed out and the host
     * edited, to the charts of its kind (#295): the chart and every
     * subplot of the theme's kind, or that draws no series yet; charts of
     * another kind are left as they are. Then fit the layout as
     * [`Self::apply_theme`] does. An object that is not a theme throws
     * `code` `"theme_invalid"`; no chart of its kind `"theme_wrong_kind"`;
     * a draw style that cannot draw a series it themes
     * `"theme_draw_style"`. A refusal changes nothing.
     * @param {FiggyTheme} theme
     */
    applyCustomTheme(theme) {
        const ret = wasm.figgychart_applyCustomTheme(this.__wbg_ptr, theme);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {string} name
     * @param {FiggyThemeScope} scope
     */
    applyThemeTo(name, scope) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_applyThemeTo(this.__wbg_ptr, ptr0, len0, scope);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {string} name
     */
    applyTheme(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_applyTheme(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {number} padding
     * @returns {Promise<void>}
     */
    autoFitAll(padding) {
        const ret = wasm.figgychart_autoFitAll(this.__wbg_ptr, padding);
        return ret;
    }
    /**
     * Fit the shared z axis to every column the colourbar maps: matrix
     * value columns, scatter `point_color_map` columns, vector colour
     * maps and streamline colour columns. A chart without a colourbar is left unchanged.
     * @param {number} padding
     */
    autoFitColorbar(padding) {
        const ret = wasm.figgychart_autoFitColorbar(this.__wbg_ptr, padding);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Fit overlay layer `layer`'s own X axis (`OverlayLayer::x_axis`) to a
     * column's cached statistics with proportional padding, the X
     * counterpart of `autoFitOverlayY`. With the overlay's `link_x` on
     * it fits the chart's X axes it follows. A layer index past the
     * overlay list is an error.
     * JS: `chart.autoFitOverlayX(0, "time_b", 0.05)`
     * @param {number} layer
     * @param {string} column
     * @param {number} padding
     */
    autoFitOverlayX(layer, column, padding) {
        const ptr0 = passStringToWasm0(column, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_autoFitOverlayX(this.__wbg_ptr, layer, ptr0, len0, padding);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Fit overlay layer `layer`'s Y axis to a column's cached statistics
     * with proportional padding, the overlay counterpart of `autoFitY`.
     * With the overlay's `link_y` on it fits the chart's Y axes it
     * follows. A layer index past the overlay list is an error.
     * JS: `chart.autoFitOverlayY(0, "pressure", 0.05)`
     * @param {number} layer
     * @param {string} column
     * @param {number} padding
     */
    autoFitOverlayY(layer, column, padding) {
        const ptr0 = passStringToWasm0(column, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_autoFitOverlayY(this.__wbg_ptr, layer, ptr0, len0, padding);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Fit subplot `index`'s X (`axis = "x"`) or Y (`axis = "y"`) axis to
     * the union of the given columns' cached statistics with
     * proportional padding. A linked axis moves its whole link group.
     * An index past the subplot list or another axis name is an error.
     * JS: `chart.autoFitSubplot(0, "y", ["flow"], 0.05)`
     * @param {number} index
     * @param {string} axis
     * @param {string[]} columns
     * @param {number} padding
     */
    autoFitSubplot(index, axis, columns, padding) {
        const ptr0 = passStringToWasm0(axis, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayJsValueToWasm0(columns, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_autoFitSubplot(this.__wbg_ptr, index, ptr0, len0, ptr1, len1, padding);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Fit the x axis to a column's range with proportional padding.
     * @param {string} column
     * @param {number} padding
     */
    autoFitX(column, padding) {
        const ptr0 = passStringToWasm0(column, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_autoFitX(this.__wbg_ptr, ptr0, len0, padding);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * @param {string} column
     * @param {number} padding
     */
    autoFitY(column, padding) {
        const ptr0 = passStringToWasm0(column, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_autoFitY(this.__wbg_ptr, ptr0, len0, padding);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {FiggyColumnUpload} column
     * @returns {ColumnUploadHandle}
     */
    beginColumnUpload(column) {
        const ret = wasm.figgychart_beginColumnUpload(this.__wbg_ptr, column);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ColumnUploadHandle.__wrap(ret[0]);
    }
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
     * @param {number} maxChunkBytes
     * @returns {ColumnTransaction}
     */
    beginColumnsTransaction(maxChunkBytes) {
        const ret = wasm.figgychart_beginColumnsTransaction(this.__wbg_ptr, maxChunkBytes);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ColumnTransaction.__wrap(ret[0]);
    }
    /**
     * Removes the monotonic chart and shows the general one again (#271).
     */
    clearMonotonicDocument() {
        const ret = wasm.figgychart_clearMonotonicDocument(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
    clearSelection() {
        const ret = wasm.figgychart_clearSelection(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * The revision of column `id`: what `beginColumnUpload` takes as
     * `source_revision`. Every upload of a resident column renews it.
     * `undefined` for an id that is not registered.
     * @param {string} id
     * @returns {number | undefined}
     */
    columnRevision(id) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_columnRevision(this.__wbg_ptr, ptr0, len0);
        return ret[0] === 0 ? undefined : ret[1];
    }
    /**
     * Configure the total GPU budget and chart-local packed-view limit.
     * Automatic streaming keeps original sources nonresident, then caches
     * only source rows whose geometry reaches the current view when the
     * completed packed view fits both limits.
     * @param {number} memoryBudgetBytes
     * @param {number} workingSetLimitBytes
     */
    configureAutoResidency(memoryBudgetBytes, workingSetLimitBytes) {
        const ret = wasm.figgychart_configureAutoResidency(this.__wbg_ptr, memoryBudgetBytes, workingSetLimitBytes);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Install the renderer's bounded streaming resources once. `limits`
     * is `{ maxActiveCharts, maxInFlightChunks, maxColumnsPerChunk,
     * maxChunkInputBytes, maxInFlightGpuBytes }` (#499), every field
     * required. Byte limits are JavaScript safe integers; no source
     * payload is retained. Limits that are not this object throw `code`
     * `"invalid_argument"`.
     * @param {FiggyStreamingLimits} limits
     */
    configureStreaming(limits) {
        const ret = wasm.figgychart_configureStreaming(this.__wbg_ptr, limits);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {FiggyAnnotation} item
     * @param {string} anchorKind
     * @returns {FiggyAnnotation}
     */
    convertAnnotationAnchor(item, anchorKind) {
        const ptr0 = passStringToWasm0(anchorKind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_convertAnnotationAnchor(this.__wbg_ptr, item, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * [`Self::create`] with options (#299), all optional:
     *
     * - `shaders`: `"basic"` (the default) or `"full"`. A chart starts on
     *   the basic shader set, which draws linear and logarithmic
     *   rectangular charts, and moves to the full set by itself when its
     *   config first has an axis break, a probability axis or polar
     *   coordinates. A host that knows it will show such a chart passes
     *   `"full"`, so the basic set is never compiled and discarded.
     * - `on_progress`: the callback of [`Self::create_with_progress`].
     *
     * An unknown option, or a `shaders` value other than those two,
     * rejects the promise with an `Error` that names it; nothing is
     * created.
     * JS: `const chart = await FiggyChart.createWithOptions(canvas, { shaders: "full" });`
     * @param {HTMLCanvasElement} canvas
     * @param {FiggyCreateOptions} options
     * @returns {Promise<FiggyChart>}
     */
    static createWithOptions(canvas, options) {
        const ret = wasm.figgychart_createWithOptions(canvas, options);
        return ret;
    }
    /**
     * Same as [`Self::create`], reporting each init stage to `on_event`
     * as `{ scope, stage, phase }`. Do not call other kernel methods
     * from the callback. An exception the callback throws rejects the
     * returned promise with it; later stages are not reported.
     * @param {HTMLCanvasElement} canvas
     * @param {Function} onEvent
     * @returns {Promise<FiggyChart>}
     */
    static createWithProgress(canvas, onEvent) {
        const ret = wasm.figgychart_createWithProgress(canvas, onEvent);
        return ret;
    }
    /**
     * Bind the low-level chart kernel to `canvas` (uses the canvas's
     * current pixel size). Ordinary web hosts should prefer
     * `figgy-chart.js` and its `<figgy-chart>` Custom Element.
     * JS: `const chart = await FiggyChart.create(canvas);`
     * @param {HTMLCanvasElement} canvas
     * @returns {Promise<FiggyChart>}
     */
    static create(canvas) {
        const ret = wasm.figgychart_create(canvas);
        return ret;
    }
    /**
     * The active layer's exact data area (#312), as `{ layer, panel,
     * document, canvas }` with `[x, y, w, h]` rects in document and
     * physical canvas pixels: the rectangle the data is drawn in, not the
     * padded box `decorationBounds("data_area")` selects. The annotation
     * layer reads the parent chart's. Refused with code `data_area` for a
     * chart without one.
     * JS: `const [x, y, w, h] = chart.dataAreaRect().canvas;`
     * @returns {FiggyDataAreaRect}
     */
    dataAreaRect() {
        const ret = wasm.figgychart_dataAreaRect(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Renderer-measured decoration bounds in physical canvas pixels.
     * An `"annotation_<n>"` id that `hitTest` reports resolves to the
     * drawn item's selection box.
     *
     * `{ rect: [x, y, width, height], handles: [[x, y, width, height], …] }`.
     * @param {string} target
     * @returns {FiggyDecorationBounds}
     */
    decorationBounds(target) {
        const ptr0 = passStringToWasm0(target, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_decorationBounds(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Normalize a complete referenced-column closure from resident or
     * mixed authority to exact streamed metadata. The typed arrays are
     * borrowed only for the atomic transition and are not retained by
     * Rust; the high-level JS executor keeps the replayable references.
     * @param {string[]} ids
     * @param {Float64Array} revisions
     * @param {Array<any>} sources
     */
    demoteAutoResidentColumns(ids, revisions, sources) {
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(revisions, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_demoteAutoResidentColumns(this.__wbg_ptr, ptr0, len0, ptr1, len1, sources);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Move annotation `id`, or one of its handles, by a pointer delta in
     * physical canvas pixels. The delta is converted back into the
     * item's anchors through the frame's anchor space and written to
     * the config; a move that would leave the plot or panel is rejected
     * and returns `false`. A handle is a compass name (`"W"`, `"NE"`, ...)
     * or a polygon vertex (`"v3"`).
     * @param {string} id
     * @param {number} dx
     * @param {number} dy
     * @param {string | null} [handle]
     * @returns {boolean}
     */
    dragAnnotation(id, dx, dy, handle) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        var ptr1 = isLikeNone(handle) ? 0 : passStringToWasm0(handle, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_dragAnnotation(this.__wbg_ptr, ptr0, len0, dx, dy, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * Compile the drawable-series fit-bound engine without drawing, and
     * the stacked category-bar reduction when the chart draws a stacked
     * group (#466). On wasm this uses `createComputePipelineAsync`. Series
     * registration and drawing do not do this; `autoFitAll` does.
     * @returns {Promise<void>}
     */
    ensureExtentEngine() {
        const ret = wasm.figgychart_ensureExtentEngine(this.__wbg_ptr);
        return ret;
    }
    /**
     * [`Self::export_pdf`] with the sources of the chart's monotonic
     * groups, as [`Self::export_png_monotonic`] takes them.
     * @param {number} scale
     * @param {FiggyMonotonicSource[]} sources
     * @returns {Promise<Uint8Array>}
     */
    exportPdfMonotonic(scale, sources) {
        const ret = wasm.figgychart_exportPdfMonotonic(this.__wbg_ptr, scale, sources);
        return ret;
    }
    /**
     * [`Self::export_svg`] as one-page PDF bytes.
     * JS: `const pdf = await chart.exportPdf(2.0);`
     * @param {number} scale
     * @returns {Promise<Uint8Array>}
     */
    exportPdf(scale) {
        const ret = wasm.figgychart_exportPdf(this.__wbg_ptr, scale);
        return ret;
    }
    /**
     * [`Self::export_png`] with the sources of the chart's monotonic
     * groups (#271), for an export at another scale than the screen's
     * (which maps the plot to other device pixels): `sources` is an array
     * of `{ group, start, interval, data, stride?, columns? }`, `data` as
     * `setMonotonic` takes it. Each group is reduced for the export alone.
     * The same borrow and gate rules as `exportPng`.
     * @param {number} scale
     * @param {FiggyMonotonicSource[]} sources
     * @returns {Promise<Uint8Array>}
     */
    exportPngMonotonic(scale, sources) {
        const ret = wasm.figgychart_exportPngMonotonic(this.__wbg_ptr, scale, sources);
        return ret;
    }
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
     * @param {number} scale
     * @returns {Promise<Uint8Array>}
     */
    exportPng(scale) {
        const ret = wasm.figgychart_exportPng(this.__wbg_ptr, scale);
        return ret;
    }
    /**
     * [`Self::export_svg`] with the sources of the chart's monotonic
     * groups, as [`Self::export_png_monotonic`] takes them.
     * @param {number} scale
     * @param {FiggyMonotonicSource[]} sources
     * @returns {Promise<string>}
     */
    exportSvgMonotonic(scale, sources) {
        const ret = wasm.figgychart_exportSvgMonotonic(this.__wbg_ptr, scale, sources);
        return ret;
    }
    /**
     * Export the document as an SVG document at `scale ×` resolution: the
     * decorations, annotations and text as vector content (glyphs as
     * outlines) over each panel group's data embedded as a PNG image, with
     * the clear colour as its background.
     * JS: `const svg = await chart.exportSvg(2.0);`
     * The same borrow and gate rules as [`Self::export_png`]. A chart with a
     * streamed source is rejected; the `<figgy-chart>` facade rejects it
     * before calling.
     * @param {number} scale
     * @returns {Promise<string>}
     */
    exportSvg(scale) {
        const ret = wasm.figgychart_exportSvg(this.__wbg_ptr, scale);
        return ret;
    }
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
     * @returns {Promise<void>}
     */
    firstFrameReady() {
        const ret = wasm.figgychart_firstFrameReady(this.__wbg_ptr);
        return ret;
    }
    /**
     * `fitConfig` for one layer's chosen axes (#334,
     * `Renderer::fit_config_scoped`): the candidate comes back with only
     * the axes `scope_json` selects fitted, every other axis exactly as
     * given. `scope_json` is `{ "layer": <layer>, "axes": ["x", "y",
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
     * JS: `chart.fitConfigScoped(JSON.stringify(cfg), JSON.stringify({ layer: "Base", axes: ["x"], linked: "target" }), 0.05)`
     * @param {FiggyConfig} config
     * @param {FiggyFitScope} scope
     * @param {number} padding
     * @returns {FiggyConfig}
     */
    fitConfigScoped(config, scope, padding) {
        const ret = wasm.figgychart_fitConfigScoped(this.__wbg_ptr, config, scope, padding);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Fit a candidate config without installing it (#312): `config_json`
     * is a whole `Config` (what `getConfig` returns, edited); the result
     * is that config as JSON with the ranges of every layer, link and
     * subplot fitted from the resident columns' statistics by the same
     * code as `fitRanges` (`Renderer::fit_config`), with `padding` (the
     * fraction of the data span left on each side, finite and at least 0)
     * instead of the fixed 5%. The fit uses this chart's registered
     * series. The installed chart, its view and its columns are
     * untouched; install the result with `setConfig`.
     *
     * Refused (an exception, nothing changes): JSON that is not a
     * `Config`, a negative or non-finite padding, a candidate whose
     * overlays, subplots or line offsets name a series this chart has not
     * registered (`LayerSeriesUnknown`) or break their rules, a series
     * whose column is not registered or is streamed (rule 8), and a
     * monotonic chart. The call is synchronous, so the columns and series
     * it reads cannot change while it runs.
     * JS: `const fitted = JSON.parse(chart.fitConfig(JSON.stringify(cfg), 0.05));`
     * @param {FiggyConfig} config
     * @param {number} padding
     * @returns {FiggyConfig}
     */
    fitConfig(config, padding) {
        const ret = wasm.figgychart_fitConfig(this.__wbg_ptr, config, padding);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Fits the chart's layout to its labels and titles and applies it
     * (`Renderer::fit_layout`, #271). It can move the plot's edges, so it
     * takes the sources of the chart's monotonic groups as
     * `resizeMonotonic` does. A chart without monotonic series takes no
     * argument: `chart.fitLayout()`; its range links without an exit
     * then get the ones the layout chooses (#357), written by the frame
     * that finds their GPU gather complete.
     * @param {FiggyMonotonicSource[]} sources
     */
    fitLayout(sources) {
        const ret = wasm.figgychart_fitLayout(this.__wbg_ptr, isLikeNone(sources) ? 0 : addToExternrefTable0(sources));
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Fit series `series_id`'s point size map domain to its size column's
     * native extent, from the column's cached statistics
     * (`PointSizeMap::fit_domain`, #312): only that series' `domain_min`
     * and `domain_max` change, and no column is read back. Refused
     * (an exception, the style unchanged): an unknown series, a series
     * without `point_size_map`, a streamed or unregistered size column,
     * and an extent that is empty, non-finite or a single value.
     * JS: `chart.fitPointSizeDomain("bubbles")`
     * @param {string} seriesId
     */
    fitPointSizeDomain(seriesId) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_fitPointSizeDomain(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
    fitRanges() {
        const ret = wasm.figgychart_fitRanges(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {string} seriesId
     * @param {number} target
     */
    fitVectorScale(seriesId, target) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_fitVectorScale(this.__wbg_ptr, ptr0, len0, target);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * `fitConfig` that moves only Y axes (#312): every X axis of the
     * candidate (`bottom_x`, `top_x`, each overlay's `x_axis`, the same in
     * each subplot) comes back exactly as given, ticks and label format
     * included; the Y axes (`left_y`, `right_y` — the z axis of a 3D
     * chart —, overlay `y_axis` and parallel axes) are fitted. An axis no
     * fit moves (categorical, ternary) keeps its range. The config has no
     * "manual range" flag: a host that holds a Y range by hand restores it
     * in the result. Same refusals as `fitConfig`.
     * JS: `chart.fitYAxesConfig(JSON.stringify(cfg), 0.05)`
     * @param {FiggyConfig} config
     * @param {number} padding
     * @returns {FiggyConfig}
     */
    fitYAxesConfig(config, padding) {
        const ret = wasm.figgychart_fitYAxesConfig(this.__wbg_ptr, config, padding);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Complete the diagram label fit against the resident renderer.
     * Keep the document's fitted data range when other geometry already
     * extended it beyond the renderer's cached column statistics.
     * @param {string} layers
     * @param {number} padding
     */
    fit_host_feynman(layers, padding) {
        const ptr0 = passStringToWasm0(layers, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_fit_host_feynman(this.__wbg_ptr, ptr0, len0, padding);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Resolve the renderer's radial-label fit before the host commits the edit.
     * @param {string | null} [cells_json]
     * @returns {Promise<void>}
     */
    fit_host_radial_labels(cells_json) {
        var ptr0 = isLikeNone(cells_json) ? 0 : passStringToWasm0(cells_json, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_fit_host_radial_labels(this.__wbg_ptr, ptr0, len0);
        return ret;
    }
    /**
     * Format numerical category/box/radar labels from resident GPU values.
     * The host supplies no retained source arrays; the public model owns formatting.
     * @returns {Promise<string>}
     */
    format_value_labels() {
        const ret = wasm.figgychart_format_value_labels(this.__wbg_ptr);
        return ret;
    }
    /**
     * Whether the last frame drew every series of the chart (#299): false
     * while a series waits for its pipelines' background compile, which
     * the frames that follow draw as they resolve.
     * @returns {boolean}
     */
    frameComplete() {
        const ret = wasm.figgychart_frameComplete(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * Process pending pool maintenance and draw only when visual state is
     * dirty. A clean rAF tick returns before touching the pool or surface.
     */
    frame() {
        const ret = wasm.figgychart_frame(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * [`Self::get_config`] as JSON text: the document's saved form, with
     * its top-level `version` (#499), for a host that writes it to a file
     * or a store. `setConfigJson` reads it back.
     * @returns {string}
     */
    getConfigJson() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.figgychart_getConfigJson(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * The full chart option SSoT as an object (`FiggyConfig`, #499).
     * JS: `const cfg = chart.getConfig();`
     *
     * Positions and sizes in it (`chart_area`, margins, decoration offsets)
     * are document logical pixels, not canvas pixels. `getConfigJson` is
     * the same document as JSON text, for a host that stores it.
     * @returns {FiggyConfig}
     */
    getConfig() {
        const ret = wasm.figgychart_getConfig(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * [`Self::get_series`] as JSON text, the saved form `setSeriesJson`
     * reads back.
     * @returns {string}
     */
    getSeriesJson() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.figgychart_getSeriesJson(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * The series declarations (columns, render type, styles) as an array
     * of objects (`FiggySeriesConfig[]`).
     * @returns {FiggySeriesConfig[]}
     */
    getSeries() {
        const ret = wasm.figgychart_getSeries(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Read-only accounting. These are requested GPU allocations, not a
     * driver VRAM measurement; retired bytes remain charged until the
     * queue completion callback fires.
     *
     * Sizes are in bytes.
     * @returns {FiggyGpuMemoryStatus}
     */
    gpuMemoryStatus() {
        const ret = wasm.figgychart_gpuMemoryStatus(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Host fence: does not borrow the chart while GPU work completes.
     * @returns {Promise<any>}
     */
    gpu_ready() {
        const ret = wasm.figgychart_gpu_ready(this.__wbg_ptr);
        return ret;
    }
    /**
     * `true` while a chart element or an annotation is selected.
     * @returns {boolean}
     */
    hasSelection() {
        const ret = wasm.figgychart_hasSelection(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * The id of the topmost drawn annotation under a point (#499), or
     * `undefined`. An item the document gives no id is reported as `""`,
     * which the id methods refuse: give it an id through `setConfig`.
     *
     * `x`, `y` are physical canvas pixels (the canvas's `width`/`height`
     * space, not CSS pixels).
     * @param {number} x
     * @param {number} y
     * @returns {string | undefined}
     */
    hitAnnotation(x, y) {
        const ret = wasm.figgychart_hitAnnotation(this.__wbg_ptr, x, y);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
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
     * @param {number} x
     * @param {number} y
     * @returns {string | undefined}
     */
    hitTest(x, y) {
        const ret = wasm.figgychart_hitTest(this.__wbg_ptr, x, y);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * The subplots that are insets now (nested in another panel's plot),
     * bottom to top, as an array of indices.
     * @returns {number[]}
     */
    insets() {
        const ret = wasm.figgychart_insets(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Metadata-only admission for incoming columns; no payload is read,
     * registered, uploaded, or reserved. Chart-derived buffers are excluded.
     *
     * Sizes are in bytes.
     * @param {Float64Array} lengths
     * @returns {FiggyJson}
     */
    inspectColumnAdmission(lengths) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passArrayF64ToWasm0(lengths, wasm.__wbindgen_malloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.figgychart_inspectColumnAdmission(this.__wbg_ptr, ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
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
     * @param {FiggyConfig} config
     * @param {number | null} [surfaceWidth]
     * @param {number | null} [surfaceHeight]
     * @returns {FiggyDocumentLayout}
     */
    inspectDocumentLayout(config, surfaceWidth, surfaceHeight) {
        const ret = wasm.figgychart_inspectDocumentLayout(this.__wbg_ptr, isLikeNone(config) ? 0 : addToExternrefTable0(config), !isLikeNone(surfaceWidth), isLikeNone(surfaceWidth) ? 0 : surfaceWidth, !isLikeNone(surfaceHeight), isLikeNone(surfaceHeight) ? 0 : surfaceHeight);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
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
     * @param {string} configJson
     * @param {string} seriesJson
     * @returns {string}
     */
    inspectStreamingCapabilities(configJson, seriesJson) {
        let deferred4_0;
        let deferred4_1;
        try {
            const ptr0 = passStringToWasm0(configJson, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ptr1 = passStringToWasm0(seriesJson, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            const ret = wasm.figgychart_inspectStreamingCapabilities(this.__wbg_ptr, ptr0, len0, ptr1, len1);
            var ptr3 = ret[0];
            var len3 = ret[1];
            if (ret[3]) {
                ptr3 = 0; len3 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred4_0 = ptr3;
            deferred4_1 = len3;
            return getStringFromWasm0(ptr3, len3);
        } finally {
            wasm.__wbindgen_free(deferred4_0, deferred4_1, 1);
        }
    }
    /**
     * Queue cancellation only when an automatic stream is active.
     *
     * Returns a plain string, not JSON.
     * @returns {"stream_cancel_queued" | "resident"}
     */
    interruptRender() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.figgychart_interruptRender(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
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
     * @param {string} seriesId
     * @returns {FiggyRichSegment[]}
     */
    legendEntry(seriesId) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_legendEntry(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * The chart's monotonic groups, each once, as a JSON array of names
     * (#271): the groups whose sources `resizeMonotonic`, `fitLayout`
     * and the monotonic exports take. Empty for a chart without them.
     * @returns {string[]}
     */
    monotonicGroups() {
        const ret = wasm.figgychart_monotonicGroups(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * The monotonic series that need their group's source before they
     * can be drawn, as JSON `[{ series_id, group, change }]` (#271):
     * series whose group was never supplied, which draw nothing until
     * `setMonotonic` supplies it. A call that moves the mapping takes the
     * source or is refused, so no other series is listed.
     * @returns {FiggyMonotonicNeed[]}
     */
    needsSource() {
        const ret = wasm.figgychart_needsSource(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Move among source rows represented in the completed packed view.
     * Returns only the original source index; no source or GPU readback.
     *
     * Returns a number, or `undefined`.
     * @param {string | null | undefined} sourceId
     * @param {string} seriesId
     * @param {number} current
     * @param {boolean} forward
     * @returns {number | undefined}
     */
    nextViewPointIndex(sourceId, seriesId, current, forward) {
        var ptr0 = isLikeNone(sourceId) ? 0 : passStringToWasm0(sourceId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_nextViewPointIndex(this.__wbg_ptr, ptr0, len0, ptr1, len1, current, forward);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Pointer move with frame delta — drags or resizes the selection.
     * After a press on an annotation the delta moves that item (or the
     * pressed handle) through the frame's anchor space.
     * @param {number} dx
     * @param {number} dy
     */
    onMove(dx, dy) {
        const ret = wasm.figgychart_onMove(this.__wbg_ptr, dx, dy);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {number} x
     * @param {number} y
     * @returns {boolean}
     */
    onPress(x, y) {
        const ret = wasm.figgychart_onPress(this.__wbg_ptr, x, y);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * Pointer release: ends the drag or handle drag, and releases a held
     * display placement so a document a subplot drag grew fits the canvas
     * again (#205).
     */
    onRelease() {
        const ret = wasm.figgychart_onRelease(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Apply a canvas drag to the active panel.
     * @param {string} identity
     * @param {number} dx
     * @param {number} dy
     * @param {number} width
     * @param {number} height
     * @returns {boolean}
     */
    pan_host_view(identity, dx, dy, width, height) {
        const ptr0 = passStringToWasm0(identity, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_pan_host_view(this.__wbg_ptr, ptr0, len0, dx, dy, width, height);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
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
     * @param {number} x
     * @param {number} y
     * @returns {FiggyPanelHit | null}
     */
    panelAt(x, y) {
        const ret = wasm.figgychart_panelAt(this.__wbg_ptr, x, y);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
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
     * @param {number} x
     * @param {number} y
     * @param {number} maxDistancePx
     * @returns {FiggyDataPick | undefined}
     */
    pickData(x, y, maxDistancePx) {
        const ret = wasm.figgychart_pickData(this.__wbg_ptr, x, y, maxDistancePx);
        return ret;
    }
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
     * @param {number} x
     * @param {number} y
     * @param {number} maxDistancePx
     * @returns {FiggyPointPick | undefined}
     */
    pickPoint(x, y, maxDistancePx) {
        const ret = wasm.figgychart_pickPoint(this.__wbg_ptr, x, y, maxDistancePx);
        return ret;
    }
    /**
     * Every background compile that failed (#299), in order, as
     * `[{ label, kind, message }]`. `kind` is `"validation"` or
     * `"internal"` (the browser's `GPUPipelineError` reason), `"rejected"`
     * (any other rejection), `"device_lost"` or `"cancelled"`.
     *
     * JS: `for (const { label, kind } of chart.pipelineFailures()) …`
     *
     * Returns an array of plain objects, not a JSON string.
     * @returns {FiggyPipelineFailure[]}
     */
    pipelineFailures() {
        const ret = wasm.figgychart_pipelineFailures(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * The chart's background pipeline compiles (#299) as an object:
     * `{ screen: { total, ready, compiling, failed }, all: { … },
     * frame_complete }`. `screen` counts what the last frame needed, so a
     * progress bar over it never goes back; `all` grows when a chart first
     * needs a module compiled on demand. `compiling` counts the waiting
     * compiles too.
     *
     * JS: `const { screen, all, frame_complete } = chart.pipelineStatus();`
     * @returns {FiggyPipelineStatus}
     */
    pipelineStatus() {
        const ret = wasm.figgychart_pipelineStatus(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Resolves once every background compile scheduled so far has ended
     * (#299). It rejects like [`Self::series_ready`] with the first that
     * failed. It draws nothing.
     *
     * JS: `await chart.pipelinesReady();`
     * @returns {Promise<void>}
     */
    pipelinesReady() {
        const ret = wasm.figgychart_pipelinesReady(this.__wbg_ptr);
        return ret;
    }
    /**
     * Commit the automatic layout of the Feynman series `series_id`
     * (#234): every unplaced vertex gets the place it is drawn at.
     * Returns whether anything was written. The wrapper commits it on
     * registration already; a host that edits the series in place calls
     * this to fix the new vertices.
     * @param {string} seriesId
     * @returns {boolean}
     */
    placeFeynmanVertices(seriesId) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_placeFeynmanVertices(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * The anchor (`Anchor` JSON) at a point in physical canvas pixels,
     * as `"Data"` or `"Ratio"`, for placing a new text box or arrow
     * where the user clicked. `null` when the point has no data
     * position (outside a log axis, or the chart has no value axes).
     * @param {number} x
     * @param {number} y
     * @param {string} kind
     * @returns {FiggyAnchor | null}
     */
    pointerToAnchor(x, y, kind) {
        const ptr0 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_pointerToAnchor(this.__wbg_ptr, x, y, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Refresh the registered chart's data and pick masks without presenting it.
     * A host can probe temporary series without replacing the canvas contents.
     * @returns {Promise<void>}
     */
    prepare_data_pick() {
        const ret = wasm.figgychart_prepare_data_pick(this.__wbg_ptr);
        return ret;
    }
    /**
     * Refresh renderer-owned annotation geometry without submitting a frame.
     */
    prepare_interaction() {
        const ret = wasm.figgychart_prepare_interaction(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Press on an energy-level label (#203): row `index` of the list `part`
     * (`"level"`, `"transition"`, `"limit"` or `"band"`) of series `series_id`, as a
     * `pickPoint` hit names it. The label becomes the typed selection and
     * the drag starts, as `pressValueLabel` does; `onMove` writes the
     * row's `label_offset`. Returns `false` and changes nothing for a row
     * without a label.
     * JS: `if (hit?.kind === "value_label" && hit.part) chart.pressEnergyLabel(hit.series_id, hit.part, hit.category_index);`
     * @param {string} seriesId
     * @param {string} part
     * @param {number} index
     * @returns {boolean}
     */
    pressEnergyLabel(seriesId, part, index) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(part, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_pressEnergyLabel(this.__wbg_ptr, ptr0, len0, ptr1, len1, index);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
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
     * @param {string} seriesId
     * @param {string} kind
     * @param {number} index
     * @param {string | null} [part]
     * @returns {boolean}
     */
    pressFeynman(seriesId, kind, index, part) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        var ptr2 = isLikeNone(part) ? 0 : passStringToWasm0(part, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len2 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_pressFeynman(this.__wbg_ptr, ptr0, len0, ptr1, len1, index, ptr2, len2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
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
     * @param {string} seriesId
     * @param {number} index
     * @param {number | null} [extentPx]
     * @returns {boolean}
     */
    pressRangeLink(seriesId, index, extentPx) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_pressRangeLink(this.__wbg_ptr, ptr0, len0, index, isLikeNone(extentPx) ? Number.MAX_SAFE_INTEGER : Math.fround(extentPx));
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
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
     * @param {string} labelId
     * @returns {boolean}
     */
    pressValueLabel(labelId) {
        const ptr0 = passStringToWasm0(labelId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_pressValueLabel(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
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
     * @param {Function} onEvent
     * @returns {Promise<void>}
     */
    prewarmAllWithProgress(onEvent) {
        const ret = wasm.figgychart_prewarmAllWithProgress(this.__wbg_ptr, onEvent);
        return ret;
    }
    /**
     * Prepare the same resident Cartesian groups as prewarm_all_with_progress,
     * without a progress callback. The host must prevent other calls on this
     * kernel until the Promise settles; wasm-bindgen does not queue them.
     * @returns {Promise<void>}
     */
    prewarmAll() {
        const ret = wasm.figgychart_prewarmAll(this.__wbg_ptr);
        return ret;
    }
    /**
     * Compile the GPU picker and prepare it for the current chart.
     * Repeated calls, including retries, reuse renderer-owned state.
     * @returns {Promise<void>}
     */
    prewarmGpuPicking() {
        const ret = wasm.figgychart_prewarmGpuPicking(this.__wbg_ptr);
        return ret;
    }
    /**
     * Read registered project sources as packed little-endian values.
     * @param {string} manifest
     * @returns {Promise<Uint8Array>}
     */
    read_project_sources(manifest) {
        const ptr0 = passStringToWasm0(manifest, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_read_project_sources(this.__wbg_ptr, ptr0, len0);
        return ret;
    }
    /**
     * A handle on the chart's background pipeline compiles that does not
     * borrow the chart (#315): see [`FiggyReadiness`]. Its waits leave the
     * chart free for `pipelineStatus()`, `frame()`, `resize()` and
     * `free()`; once the chart is freed they reject with a
     * `"chart disposed"` `Error`. `seriesReady()`, `pipelinesReady()` and
     * `firstFrameReady()` on the chart keep working as before.
     *
     * JS: `const readiness = chart.readiness(); await readiness.pipelinesReady();`
     * @returns {FiggyReadiness}
     */
    readiness() {
        const ret = wasm.figgychart_readiness(this.__wbg_ptr);
        return FiggyReadiness.__wrap(ret);
    }
    /**
     * Register a new `Float32Array` column. Existing ids are rejected.
     * @param {string} id
     * @param {Float32Array} data
     */
    registerColumnF32(id, data) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF32ToWasm0(data, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_registerColumnF32(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Register a new `Float64Array` column as GPU `(hi, lo)` pairs.
     * Existing ids are rejected.
     * @param {string} id
     * @param {Float64Array} data
     */
    registerColumnF64(id, data) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(data, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_registerColumnF64(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {string[]} ids
     * @param {Float32Array} data
     * @param {number} valuesPerColumn
     */
    registerColumnsF32(ids, data, valuesPerColumn) {
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF32ToWasm0(data, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_registerColumnsF32(this.__wbg_ptr, ptr0, len0, ptr1, len1, valuesPerColumn);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Register many new columns from **one** flat `Float64Array`.
     *
     * The f64 counterpart of [`Self::register_columns_f32`], and it keeps the
     * same precision the single-column `registerColumnF64` does: values are
     * uploaded as the `(hi, lo)` f32 pair, not cast to f32.
     * @param {string[]} ids
     * @param {Float64Array} data
     * @param {number} valuesPerColumn
     */
    registerColumnsF64(ids, data, valuesPerColumn) {
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(data, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_registerColumnsF64(this.__wbg_ptr, ptr0, len0, ptr1, len1, valuesPerColumn);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {Uint8Array} bytes
     * @returns {string[]}
     */
    registerFont(bytes) {
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_registerFont(this.__wbg_ptr, ptr0, len0);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v2 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * Register or replace the ragged column `id`: `offsets.len() - 1`
     * groups, group `g` being `values[offsets[g]..offsets[g + 1]]`.
     *
     * `offsets` starts at 0, never decreases, holds integers and ends at
     * `values.len()`; anything else is an error and nothing is registered.
     * Both arrays upload as `(hi, lo)` pairs in one batch, through the same
     * borrowed adapters as `registerColumnsF64`. Resident only, as
     * `registerRecord`.
     * @param {string} id
     * @param {Float64Array} values
     * @param {Float64Array} offsets
     */
    registerRagged(id, values, offsets) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(values, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passArrayF64ToWasm0(offsets, wasm.__wbindgen_malloc);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_registerRagged(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {string} id
     * @param {Record<string, ArrayLike<number>>} fields
     */
    registerRecord(id, fields) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_registerRecord(this.__wbg_ptr, ptr0, len0, fields);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Register replayable stream metadata without requiring a complete
     * typed array at the wasm boundary. Payload ranges are supplied only
     * after the renderer requests them.
     * @param {string[]} ids
     * @param {Float64Array} revisions
     * @param {Float64Array} lengths
     * @param {string[]} encodings
     */
    registerStreamingColumnSources(ids, revisions, lengths, encodings) {
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(revisions, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passArrayF64ToWasm0(lengths, wasm.__wbindgen_malloc);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passArrayJsValueToWasm0(encodings, wasm.__wbindgen_malloc);
        const len3 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_registerStreamingColumnSources(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Register N replayable typed-array columns without uploading or
     * retaining their contents. Each source must be a `Float32Array` or
     * `Float64Array`; the latter uses the renderer's hi/lo encoding.
     * @param {string[]} ids
     * @param {Float64Array} revisions
     * @param {Array<any>} sources
     */
    registerStreamingColumns(ids, revisions, sources) {
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(revisions, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_registerStreamingColumns(this.__wbg_ptr, ptr0, len0, ptr1, len1, sources);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {string} id
     * @param {Uint32Array} indices
     */
    registerTriangles(id, indices) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArray32ToWasm0(indices, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_registerTriangles(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Compact live resident columns, drop the unused pool slab, and wait
     * for the device completion fence before reporting reclaimed bytes.
     * The 16 MiB startup slab remains as the minimum reusable pool.
     *
     * Resolves to the object `gpuMemoryStatus` returns.
     * @returns {FiggyGpuMemoryStatus}
     */
    releaseUnusedGpuMemory() {
        const ret = wasm.figgychart_releaseUnusedGpuMemory(this.__wbg_ptr);
        return ret;
    }
    /**
     * Remove annotation `id`; the selection follows or clears. An unknown
     * `id` throws `code` `"not_found"`.
     * @param {string} id
     */
    removeAnnotation(id) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_removeAnnotation(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Unregister a column. Series referencing it are removed too so the
     * chart can never point at freed data. Auto-managed legends remove
     * the corresponding rows; freely edited legends preserve their text
     * and only synchronize recognized series symbols. The shown chart's
     * document is edited, a monotonic chart's through its editor (#468);
     * the hidden general chart's legend follows its own cascade.
     * Returns `true` when the column existed.
     * @param {string} id
     * @returns {boolean}
     */
    removeColumn(id) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_removeColumn(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * Unregister a series. Columns stay registered. Auto-managed legends
     * remove its row; freely edited legends preserve their text and only
     * synchronize recognized series symbols.
     * Returns `true` when the series existed.
     * @param {string} seriesId
     * @returns {boolean}
     */
    removeSeries(seriesId) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_removeSeries(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * Unregister the triangle index column `id` and free its GPU memory.
     * Returns `true` when it existed.
     * @param {string} id
     * @returns {boolean}
     */
    removeTriangles(id) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_removeTriangles(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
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
     * @returns {FiggyRenderWarning[]}
     */
    renderWarnings() {
        const ret = wasm.figgychart_renderWarnings(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Replace existing stream metadata. The new revision becomes live
     * only after the renderer accepts the whole batch.
     * @param {string[]} ids
     * @param {Float64Array} revisions
     * @param {Float64Array} lengths
     * @param {string[]} encodings
     */
    replaceStreamingColumnSources(ids, revisions, lengths, encodings) {
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(revisions, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passArrayF64ToWasm0(lengths, wasm.__wbindgen_malloc);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passArrayJsValueToWasm0(encodings, wasm.__wbindgen_malloc);
        const len3 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_replaceStreamingColumnSources(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Atomically publish newer revisions for existing streamed columns.
     * The renderer still retains no JavaScript typed-array reference.
     * @param {string[]} ids
     * @param {Float64Array} revisions
     * @param {Array<any>} sources
     */
    replaceStreamingColumns(ids, revisions, sources) {
        const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(revisions, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_replaceStreamingColumns(this.__wbg_ptr, ptr0, len0, ptr1, len1, sources);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Move this chart to at least the shader set `shaders` (`"basic"` or
     * `"full"`, #299), as its first chart with an axis break, a
     * probability axis or polar coordinates would. A chart never goes
     * back, so `"basic"` and a repeated `"full"` do nothing. Any other
     * value throws an `Error` that names it.
     * @param {"basic" | "full"} shaders
     */
    requireShaderSet(shaders) {
        const ret = wasm.figgychart_requireShaderSet(this.__wbg_ptr, shaders);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Explicitly rebuild the auto legend from `SeriesConfig.label`: every
     * auto legend row from the series' label; a series without one gets no
     * row.
     */
    resetLegendFromSeriesLabels() {
        const ret = wasm.figgychart_resetLegendFromSeriesLabels(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {number} width
     * @param {number} height
     * @param {FiggyMonotonicSource[]} sources
     * @param {FiggyRect | undefined} plotArea
     */
    resizeMonotonic(width, height, sources, plotArea) {
        const ret = wasm.figgychart_resizeMonotonic(this.__wbg_ptr, width, height, sources, plotArea);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Resize the swap chain viewport. The chart Config keeps its
     * document/export `chart_area`; live rendering scales that logical
     * document into this surface.
     * @param {number} width
     * @param {number} height
     */
    resize(width, height) {
        const ret = wasm.figgychart_resize(this.__wbg_ptr, width, height);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Select the annotation `id` names (its box and handles are drawn on
     * the overlay), or none with `undefined` / `null`. Selecting an
     * annotation clears the decoration selection; selecting a decoration
     * with `onPress` clears this. An id that names no annotation throws
     * `code` `"not_found"` and changes nothing.
     * @param {string | null} [id]
     */
    selectAnnotation(id) {
        var ptr0 = isLikeNone(id) ? 0 : passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_selectAnnotation(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * The id of the selected annotation, or `undefined`.
     * @returns {string | undefined}
     */
    selectedAnnotation() {
        const ret = wasm.figgychart_selectedAnnotation(this.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Inspect the first resident typed selection as an object, or `null`
     * when none is selected. Only selected GPU samples are read back. Histograms
     * expose `bin_start`, `bin_end`, `value`, and `orientation`; the value
     * is the stored height (also valid for weighted/density histograms).
     * Point and matrix selections expose their coordinates and cell value.
     * @returns {FiggySelectionDetails | null}
     */
    selectionDetails() {
        const ret = wasm.figgychart_selectionDetails(this.__wbg_ptr);
        return ret;
    }
    /**
     * Report the effective primitive/grid extent currently drawn.
     *
     * `{ drawn_count, cols, rows, truncated }`: counts, not pixels.
     * @param {string} seriesId
     * @returns {FiggySeriesDrawInfo}
     */
    seriesDrawInfo(seriesId) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_seriesDrawInfo(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Resolves once a frame draws every series of the chart (#299),
     * drawing again as the pipelines it waits for compile. It rejects with
     * an `Error` carrying `label`, `kind` and `message` when one of those
     * compiles failed (see [`Self::pipeline_failures`]); the chart still
     * draws that series, and the draw reports the error as usual.
     *
     * JS: `await chart.seriesReady();`
     * @returns {Promise<void>}
     */
    seriesReady() {
        const ret = wasm.figgychart_seriesReady(this.__wbg_ptr);
        return ret;
    }
    /**
     * Set the layer that receives pointer interaction: `"Base"`,
     * `{ "Overlay": index }`, `"Annotations"`, `{ "Subplot": index }` or
     * `{ "SubplotOverlay": [subplot, overlay] }`. The hit map is
     * rebuilt for that layer (`HitMap::for_active_layer`) and the
     * element selection is cleared when the layer changes. An overlay
     * index past the overlay list is stored as `"Base"`; the stored
     * layer is returned. Drawn pixels never depend on it.
     * JS: `chart.setActiveLayer({ Overlay: 0 })`
     * @param {FiggyLayerRef} layer
     * @returns {FiggyLayerRef}
     */
    setActiveLayer(layer) {
        const ret = wasm.figgychart_setActiveLayer(this.__wbg_ptr, layer);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Replace annotation `id` with an `Annotation` object (#499). The
     * item keeps `id` when it has none; an id another annotation has
     * throws `code` `"duplicate_id"`. An unknown `id` throws
     * `"not_found"`. Nothing changes on a refusal.
     * @param {string} id
     * @param {FiggyAnnotation} item
     */
    setAnnotation(id, item) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_setAnnotation(this.__wbg_ptr, ptr0, len0, item);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Show or hide the whole annotation layer. Hiding skips the two
     * composite draws and re-rasterizes nothing.
     * @param {boolean} visible
     */
    setAnnotationsVisible(visible) {
        const ret = wasm.figgychart_setAnnotationsVisible(this.__wbg_ptr, visible);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Fill the chart area with a colour under everything the chart draws
     * (`{ r, g, b, a }`, components `0..=1`), or leave it transparent
     * (`null`) so the page or the export's clear colour shows through
     * (#265). `setClearColor` takes the same colour object for the
     * surface behind the document.
     * @param {FiggyColor | null} color
     */
    setBackground(color) {
        const ret = wasm.figgychart_setBackground(this.__wbg_ptr, color);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {object} document
     * @param {FiggyDocumentOptions} options
     * @returns {FiggyConversionReport}
     */
    setBoxplotDocument(document, options) {
        const ret = wasm.figgychart_setBoxplotDocument(this.__wbg_ptr, document, isLikeNone(options) ? 0 : addToExternrefTable0(options));
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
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
     * @param {object} document
     * @param {FiggyDocumentOptions} options
     * @returns {FiggyConversionReport}
     */
    setCategoricalDocument(document, options) {
        const ret = wasm.figgychart_setCategoricalDocument(this.__wbg_ptr, document, isLikeNone(options) ? 0 : addToExternrefTable0(options));
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Set the WebGPU surface clear color used behind the chart panel:
     * `{ r, g, b, a }` (#499), the colour object `setBackground` takes.
     * Components are linear 0..1 RGBA floats, each clamped to 0..1; a
     * non-finite component (NaN, ±Infinity) is read as 0. This is
     * host/app state: it does not change the chart config. Anything but
     * a colour object throws `code` `"clear_color"`.
     * @param {FiggyColor} color
     */
    setClearColor(color) {
        const ret = wasm.figgychart_setClearColor(this.__wbg_ptr, color);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Replace the colourbar's z-axis options as one SSoT value. This is
     * the focused edit boundary for tick direction/style/length, value
     * direction, tick-label style/offsets, and title options.
     * @param {FiggyAxisOptions} axis
     */
    setColorbarAxis(axis) {
        const ret = wasm.figgychart_setColorbarAxis(this.__wbg_ptr, axis);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Set the colourbar title text, a label with `$…$` spans as TeX, and
     * make it visible. An empty string
     * hides it. The full rich-text/title offsets remain available through
     * `setColorbarAxis` or the chart Config SSoT.
     * @param {string} text
     */
    setColorbarTitle(text) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_setColorbarTitle(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * [`Self::set_config`] from JSON text, the form `getConfigJson`
     * writes: a document read from a file or a store. A document without
     * `version` reads as the current version (#499).
     * @param {string} text
     */
    setConfigJson(text) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_setConfigJson(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {FiggyConfig} config
     */
    setConfig(config) {
        const ret = wasm.figgychart_setConfig(this.__wbg_ptr, config);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Replace one contour series' levels with axis-native nice levels.
     * The resulting explicit values remain the series SSoT.
     * @param {string} seriesId
     * @param {number} targetCount
     * @param {boolean} useColormapColors
     * @returns {number}
     */
    setContourNiceLevels(seriesId, targetCount, useColormapColors) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_setContourNiceLevels(this.__wbg_ptr, ptr0, len0, targetCount, useColormapColors);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * Set the exit of link `index` of the range link series `series_id`
     * (#357), a fraction `0..=1` of its predecessor's drawn length from
     * the start; `undefined` or a non-finite value clears it, so the next
     * layout chooses. Returns `false` and changes nothing for an unknown
     * series, an index past its links or a fraction outside `0..=1`.
     * @param {string} seriesId
     * @param {number} index
     * @param {number | null} [offset]
     * @returns {boolean}
     */
    setLinkExitOffset(seriesId, index, offset) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_setLinkExitOffset(this.__wbg_ptr, ptr0, len0, index, isLikeNone(offset) ? Number.MAX_SAFE_INTEGER : Math.fround(offset));
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * Shows a monotonic chart (#271): `config_json` and `series_json`, a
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
     * @param {FiggyConfig} config
     * @param {FiggySeriesConfig[]} series
     */
    setMonotonicDocument(config, series) {
        const ret = wasm.figgychart_setMonotonicDocument(this.__wbg_ptr, config, series);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {FiggyMonotonicSource} source
     * @param {FiggyMonotonicRange} range
     * @returns {FiggyMonotonicUpdate}
     */
    setMonotonic(source, range) {
        const ret = wasm.figgychart_setMonotonic(this.__wbg_ptr, source, range);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Replace the chart's selection (`picked_data`). Passing `null` clears
     * it.
     * @param {FiggyDataSelectionsConfig | null} picked
     */
    setPickedData(picked) {
        const ret = wasm.figgychart_setPickedData(this.__wbg_ptr, picked);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Pool growth on an otherwise out-of-space upload, on by default.
     * Growth remains bounded by the device storage-binding limit and
     * the configured renderer memory budget; `false` keeps the pool's
     * current capacity.
     * @param {boolean} enabled
     */
    setPoolAutoGrowth(enabled) {
        wasm.figgychart_setPoolAutoGrowth(this.__wbg_ptr, enabled);
    }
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
     * @param {object} document
     * @param {FiggyDocumentOptions} options
     * @returns {FiggyConversionReport}
     */
    setRadarDocument(document, options) {
        const ret = wasm.figgychart_setRadarDocument(this.__wbg_ptr, document, isLikeNone(options) ? 0 : addToExternrefTable0(options));
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * [`Self::set_series`] from JSON text, the form `getSeriesJson`
     * writes.
     * @param {string} text
     */
    setSeriesJson(text) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_setSeriesJson(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Set / change / remove a series' legend label. `'\n'` breaks lines;
     * unicode sub/superscripts (`₀`, `⁻`, …) map to styled segments;
     * `$…$` spans are TeX and `\$` is a dollar sign.
     * Empty string removes the legend row. Returns `true` when the
     * series exists.
     * @param {string} seriesId
     * @param {string} label
     * @returns {boolean}
     */
    setSeriesLabel(seriesId, label) {
        const ptr0 = passStringToWasm0(seriesId, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(label, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_setSeriesLabel(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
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
     * @param {FiggySeriesConfig[]} series
     */
    setSeries(series) {
        const ret = wasm.figgychart_setSeries(this.__wbg_ptr, series);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Hold or release the snap modifier (Alt / Option, #440): while it is
     * held, a decoration or annotation drag follows the pointer exactly
     * and shows no guide; released, the drag snaps again. A host calls
     * it from its key or pointer events (`event.altKey`).
     *
     * JS: `chart.setSnapModifier(event.altKey);`
     * @param {boolean} held
     */
    setSnapModifier(held) {
        const ret = wasm.figgychart_setSnapModifier(this.__wbg_ptr, held);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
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
     * @param {number} index
     * @param {FiggyRect} area
     */
    setSubplotArea(index, area) {
        const ret = wasm.figgychart_setSubplotArea(this.__wbg_ptr, index, area);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Fill subplot `index`'s plot with a colour (`{ r, g, b, a }`) or leave
     * it transparent (`null`): an inset usually covers the parent's data
     * under it.
     * @param {number} index
     * @param {FiggyColor | null} color
     */
    setSubplotBackground(index, color) {
        const ret = wasm.figgychart_setSubplotBackground(this.__wbg_ptr, index, color);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * How subplot `index`'s text follows its cell (#292): `"Auto"` (the
     * default) draws its titles, tick labels, legend and colourbar text at
     * the stored sizes times `subplotTextFactor(index)`; `"Fixed"` draws
     * the stored sizes. The stored sizes are never changed;
     * [`Self::subplot_text_scale`] reads the mode back.
     * JS: `chart.setSubplotTextScale(0, "Fixed");`
     * @param {number} index
     * @param {string} mode
     */
    setSubplotTextScale(index, mode) {
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_setSubplotTextScale(this.__wbg_ptr, index, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Set the title text and grow its band if needed. Like every text
     * setter (`setXTitle`, `setYTitle`, `setColorbarTitle`, and the
     * labels of `add_line_series` and `setSeriesLabel`), it reads the
     * text as matplotlib reads a label: `$…$`, `\(…\)` and `$$…$$` spans
     * are TeX, `\$` is a dollar sign, and text whose TeX does not parse is
     * shown as written. For a text-only edit that keeps the exact margin,
     * use `getConfig` / `setConfig` and change only `chart_title.text`.
     * @param {string} text
     */
    setTitle(text) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_setTitle(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Set the bottom x axis title, a label with `$…$` spans as TeX.
     * @param {string} text
     */
    setXTitle(text) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_setXTitle(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Set the left y axis title, a label with `$…$` spans as TeX.
     * @param {string} text
     */
    setYTitle(text) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_setYTitle(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Install coupled chart metadata in one renderer transaction.
     * @param {string} config
     * @param {string} series
     */
    set_host_state(config, series) {
        const ptr0 = passStringToWasm0(config, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(series, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_set_host_state(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * The shader set this chart compiles (#299): `"basic"` or `"full"`.
     *
     * Returns a plain string, not JSON.
     * @returns {"basic" | "full"}
     */
    shaderSet() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.figgychart_shaderSet(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Move the resident typed data selection using source indices
     * (`ChartMut::step_selection`): `Config::step_selection` over
     * the chart's series and the registered column lengths, and a
     * monotonic series' point over the points its envelope keeps (#271).
     * @param {number} dx
     * @param {number} dy
     * @returns {boolean}
     */
    stepSelection(dx, dy) {
        const ret = wasm.figgychart_stepSelection(this.__wbg_ptr, dx, dy);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * Pure metadata inspection; does not poll, reserve a range, or draw.
     * @returns {FiggyJson}
     */
    streamStatus() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.figgychart_streamStatus(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * @returns {FiggyJson}
     */
    streamingCapabilities() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.figgychart_streamingCapabilities(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {StreamingUsageResult}
     */
    streamingUsage() {
        const ret = wasm.figgychart_streamingUsage(this.__wbg_ptr);
        return StreamingUsageResult.__wrap(ret);
    }
    /**
     * Subplot `index`'s frame as `{ x, y, width, height }` in document
     * pixels, the shape `setSubplotArea` takes.
     * @param {number} index
     * @returns {FiggyRect}
     */
    subplotArea(index) {
        const ret = wasm.figgychart_subplotArea(this.__wbg_ptr, index);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * The factor subplot `index` draws its text with now (#292,
     * `Config::subplot_text_factor`): 1 for a `"Fixed"` subplot or a cell
     * as large as the parent chart, down to 0.5 for a small cell. It
     * follows `setSubplotArea`, a frame drag and a resize of the parent
     * chart.
     * @param {number} index
     * @returns {number}
     */
    subplotTextFactor(index) {
        const ret = wasm.figgychart_subplotTextFactor(this.__wbg_ptr, index);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0];
    }
    /**
     * Subplot `index`'s text mode (#292, #295), as its setter
     * [`Self::set_subplot_text_scale`] takes it: `"Auto"` or `"Fixed"`.
     *
     * Returns a plain string, not JSON.
     * @param {number} index
     * @returns {"Auto" | "Fixed"}
     */
    subplotTextScale(index) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.figgychart_subplotTextScale(this.__wbg_ptr, index);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * The member of the family `name` subplot `index` takes (#295), as
     * [`Self::apply_theme`] gives it there, as a plain object to edit and
     * pass to [`Self::apply_custom_theme`]. Refused as [`Self::theme`]
     * refuses the name, and with `code` `"subplot_index"` for an index
     * past the subplots.
     *
     * Returns a plain object, not a JSON string.
     * @param {number} index
     * @param {string} name
     * @returns {FiggyTheme}
     */
    subplotTheme(index, name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_subplotTheme(this.__wbg_ptr, index, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * The plot rect the last plot-area resize gesture on a chart with
     * monotonic series proposed, as JSON `{ x, y, width, height }` in
     * document pixels, or `undefined` (#271). Read once: the element emits
     * it as `figgy-plot-resize`, and the host applies it with
     * `resizeMonotonic(width, height, sources, plotArea)`.
     * @returns {FiggyRect | undefined}
     */
    takePlotResizeRequest() {
        const ret = wasm.figgychart_takePlotResizeRequest(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * The theme names (#291, #295, #527, #530), as an array of strings:
     * the six families, `gallery`, `cool-slate`, `midnight`, `warm-paper`,
     * `dashboard` and `dashboard-dark`.
     *
     * Returns an array of strings, not a JSON string.
     * @returns {string[]}
     */
    themeNames() {
        const ret = wasm.figgychart_themeNames(this.__wbg_ptr);
        return ret;
    }
    /**
     * [`Self::theme`] with its series palette replaced by the preset
     * `cycle` (#357): the family's chrome and parts with, say, the
     * Okabe–Ito or ColorBrewer Set2 colours. Pass it to
     * [`Self::apply_custom_theme`]. Refused as [`Self::theme`] refuses the
     * name.
     *
     * Returns a plain object, not a JSON string.
     * @param {string} name
     * @param {ColorCycle} cycle
     * @returns {FiggyTheme}
     */
    themeWithPalette(name, cycle) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_themeWithPalette(this.__wbg_ptr, ptr0, len0, (__wbindgen_enum_ColorCycle.indexOf(cycle) + 1 || 11) - 1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * The member of the family `name` the chart takes (#295), as a plain
     * object (`Theme`'s fields, colours as `{r, g, b, a}`). Edit it and
     * pass it to [`Self::apply_custom_theme`]. A name that is not a family
     * throws an `Error` with `code` `"theme_unknown_name"` and the family
     * `names`.
     *
     * Returns a plain object, not a JSON string.
     * @param {string} name
     * @returns {FiggyTheme}
     */
    theme(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_theme(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Atomically replace an existing column from a `Float32Array`.
     * Missing ids are rejected; every accepted call performs an upload.
     * @param {string} id
     * @param {Float32Array} data
     */
    updateRegisterColumnF32(id, data) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF32ToWasm0(data, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_updateRegisterColumnF32(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Atomically replace an existing column from a `Float64Array` as
     * GPU `(hi, lo)` pairs. Every accepted call performs an upload.
     * @param {string} id
     * @param {Float64Array} data
     */
    updateRegisterColumnF64(id, data) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayF64ToWasm0(data, wasm.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_updateRegisterColumnF64(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Zoom a 3D chart's camera (`Config.view_3d`): the eye distance is
     * divided by `factor` and clamped (`Config::zoom_view`). Returns whether
     * the view changed; a flat chart never does.
     * @param {number} factor
     * @returns {boolean}
     */
    zoomView(factor) {
        const ret = wasm.figgychart_zoomView(this.__wbg_ptr, factor);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * Apply a wheel zoom to the active panel.
     * @param {string} identity
     * @param {number} factor
     * @param {number} x
     * @param {number} y
     * @param {boolean} zoom_x
     * @param {boolean} zoom_y
     * @returns {boolean}
     */
    zoom_host_view(identity, factor, x, y, zoom_x, zoom_y) {
        const ptr0 = passStringToWasm0(identity, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.figgychart_zoom_host_view(this.__wbg_ptr, ptr0, len0, factor, x, y, zoom_x, zoom_y);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
}
if (Symbol.dispose) FiggyChart.prototype[Symbol.dispose] = FiggyChart.prototype.free;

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
    static __wrap(ptr) {
        const obj = Object.create(FiggyReadiness.prototype);
        obj.__wbg_ptr = ptr;
        FiggyReadinessFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        FiggyReadinessFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_figgyreadiness_free(ptr, 0);
    }
    /**
     * Resolves once every background compile scheduled so far has ended,
     * like `chart.pipelinesReady()` but without borrowing the chart.
     * Rejects like [`Self::series_ready`].
     * @returns {Promise<void>}
     */
    pipelinesReady() {
        const ret = wasm.figgyreadiness_pipelinesReady(this.__wbg_ptr);
        return ret;
    }
    /**
     * Resolves once every background compile the chart's last frame
     * needed has ended, like `chart.seriesReady()` but without drawing
     * and without borrowing the chart. Rejects with an `Error` carrying
     * `label`, `kind` and `message` when one of them failed, or with a
     * `"chart disposed"` `Error` once the chart is freed. The promise owns
     * a clone of the handle; it does not borrow this object.
     * @returns {Promise<void>}
     */
    seriesReady() {
        const ret = wasm.figgyreadiness_seriesReady(this.__wbg_ptr);
        return ret;
    }
    /**
     * The chart's background compiles now, as a plain object (not a JSON
     * string): `{ screen: { total, ready, compiling, failed }, all: { … },
     * disposed }`. `screen` and `all` are as in `chart.pipelineStatus()`;
     * there is no `frameComplete` (only a frame decides it, so read it on
     * the chart). `disposed` is `true` once the chart is freed; the counts
     * are zero then. Readable at any time, also while a wait is pending.
     * @returns {FiggyReadinessStatus}
     */
    status() {
        const ret = wasm.figgyreadiness_status(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
}
if (Symbol.dispose) FiggyReadiness.prototype[Symbol.dispose] = FiggyReadiness.prototype.free;

/**
 * Opaque renderer-issued replay operation. Contains no column payload.
 */
export class StreamingOperationHandle {
    static __wrap(ptr) {
        const obj = Object.create(StreamingOperationHandle.prototype);
        obj.__wbg_ptr = ptr;
        StreamingOperationHandleFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        StreamingOperationHandleFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_streamingoperationhandle_free(ptr, 0);
    }
}
if (Symbol.dispose) StreamingOperationHandle.prototype[Symbol.dispose] = StreamingOperationHandle.prototype.free;

/**
 * Result of one non-blocking exact streaming step.
 */
export class StreamingStepResult {
    static __wrap(ptr) {
        const obj = Object.create(StreamingStepResult.prototype);
        obj.__wbg_ptr = ptr;
        StreamingStepResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        StreamingStepResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_streamingstepresult_free(ptr, 0);
    }
    /**
     * @returns {string}
     */
    get revision() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.streamingstepresult_revision(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    get status() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.streamingstepresult_status(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    get submittedPrimitives() {
        const ret = wasm.streamingstepresult_submittedPrimitives(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get totalPrimitives() {
        const ret = wasm.streamingstepresult_totalPrimitives(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) StreamingStepResult.prototype[Symbol.dispose] = StreamingStepResult.prototype.free;

/**
 * Current bounded renderer-owned streaming reservations.
 */
export class StreamingUsageResult {
    static __wrap(ptr) {
        const obj = Object.create(StreamingUsageResult.prototype);
        obj.__wbg_ptr = ptr;
        StreamingUsageResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        StreamingUsageResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_streamingusageresult_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get activeCharts() {
        const ret = wasm.streamingusageresult_activeCharts(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get inFlightChunks() {
        const ret = wasm.streamingusageresult_inFlightChunks(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get reservedGpuBytes() {
        const ret = wasm.streamingusageresult_reservedGpuBytes(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) StreamingUsageResult.prototype[Symbol.dispose] = StreamingUsageResult.prototype.free;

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
 * @param {FiggyConfig} config
 * @returns {FiggyConfig}
 */
export function autoLayout(config) {
    const ret = wasm.autoLayout(config);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * CSS color strings (`"rgb(r g b / a)"`) for a cycle — lets the host UI
 * render swatches / legends with exactly the chart's palette.
 *
 * JS: `colorCycleCss("Balanced")`
 * @param {ColorCycle} cycle
 * @returns {string[]}
 */
export function colorCycleCss(cycle) {
    const ret = wasm.colorCycleCss((__wbindgen_enum_ColorCycle.indexOf(cycle) + 1 || 11) - 1);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v1;
}

/**
 * A legacy box plot document (`BoxPlotChart` JSON) converted without a
 * chart (`Config::from_boxplot_with_report_in`), in the shape and with the
 * `options` `convertCategoricalDocument` takes. A record upload is
 * `{column, role: "box_record", rows, fields}` and an outlier upload
 * `{column, role: "box_outliers", len, groups}`.
 *
 * JS: `const converted = convertBoxplotDocument(doc);`
 * @param {object} document
 * @param {FiggyConvertOptions} options
 * @returns {FiggyConvertedDocument}
 */
export function convertBoxplotDocument(document, options) {
    const ret = wasm.convertBoxplotDocument(document, isLikeNone(options) ? 0 : addToExternrefTable0(options));
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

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
 * @param {object} document
 * @param {FiggyConvertOptions} options
 * @returns {FiggyConvertedDocument}
 */
export function convertCategoricalDocument(document, options) {
    const ret = wasm.convertCategoricalDocument(document, isLikeNone(options) ? 0 : addToExternrefTable0(options));
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * A legacy radar document (`RadarChart` JSON) converted without a chart
 * (`Config::from_radar_with_report_in`), in the shape and with the
 * `options` `convertCategoricalDocument` takes.
 *
 * JS: `const converted = convertRadarDocument(doc);`
 * @param {object} document
 * @param {FiggyConvertOptions} options
 * @returns {FiggyConvertedDocument}
 */
export function convertRadarDocument(document, options) {
    const ret = wasm.convertRadarDocument(document, isLikeNone(options) ? 0 : addToExternrefTable0(options));
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * The default config (`default::default_config`) as an object: the
 * document a new chart starts from, for an editor to fill in. Its
 * `chart_area` is a placeholder the host sets.
 *
 * JS: `const config = defaultConfig();`
 * @returns {FiggyConfig}
 */
export function defaultConfig() {
    const ret = wasm.defaultConfig();
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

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
 * @param {FiggySeriesConfig[]} series
 * @returns {FiggyConfig}
 */
export function defaultConfigForSeries(series) {
    const ret = wasm.defaultConfigForSeries(series);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Every valid `draw_style` mode tag, as an array of strings.
 * @returns {string[]}
 */
export function drawStyleModes() {
    const ret = wasm.drawStyleModes();
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Parameter metadata for one `draw_style` mode — an array of
 * `{key, min, max, default, integer}`. Ranges are the RECOMMENDED
 * slider spans (the SSoT accepts values beyond them; the renderer
 * applies only safety guards), and they come from the model crate, so
 * hosts never hardcode them.
 *
 * JS: `const specs = drawStyleParamSpecs("constellation");`
 * Valid modes: `drawStyleModes()`.
 * @param {string} mode
 * @returns {FiggyDrawStyleParamSpec[]}
 */
export function drawStyleParamSpecs(mode) {
    const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.drawStyleParamSpecs(ptr0, len0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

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
 * @param {FiggyConfig} config
 * @param {number} surfaceWidth
 * @param {number} surfaceHeight
 * @returns {FiggyDocumentLayout}
 */
export function inspectConfigLayout(config, surfaceWidth, surfaceHeight) {
    const ret = wasm.inspectConfigLayout(config, surfaceWidth, surfaceHeight);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * A config in its normalized form: read and written back, so an
 * omitted optional field takes its documented default, a field at its
 * default is written as the renderer writes it, and the document carries
 * its `version` (#499). Numbers keep every bit. Throws the JSON error
 * (`code` `"json"`) when the value is not a config; a config that reads
 * but breaks a rule is returned as it is (`validateConfig` checks it).
 *
 * JS: `const canonical = normalizeConfig(cfg);`
 * @param {FiggyConfig} config
 * @returns {FiggyConfig}
 */
export function normalizeConfig(config) {
    const ret = wasm.normalizeConfig(config);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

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
 * @param {string} tex
 * @param {FiggyTexOptions} options
 * @returns {FiggyRichText}
 */
export function richTextFromTex(tex, options) {
    const ptr0 = passStringToWasm0(tex, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.richTextFromTex(ptr0, len0, options);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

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
 * @param {FiggyConfig} config
 * @param {FiggySeriesConfig[]} series
 * @returns {FiggyValidationReport}
 */
export function validateConfig(config, series) {
    const ret = wasm.validateConfig(config, isLikeNone(series) ? 0 : addToExternrefTable0(series));
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_Window_a2a6c4d665047b14: function(arg0) {
            const ret = arg0.Window;
            return ret;
        },
        __wbg_WorkerGlobalScope_2664448a7c667d67: function(arg0) {
            const ret = arg0.WorkerGlobalScope;
            return ret;
        },
        __wbg___wbindgen_boolean_get_5b446f51afd21013: function(arg0) {
            const v = arg0;
            const ret = typeof(v) === 'boolean' ? v : undefined;
            return isLikeNone(ret) ? 0xFFFFFF : ret ? 1 : 0;
        },
        __wbg___wbindgen_debug_string_4687d8d8c2017d52: function(arg0, arg1) {
            const ret = debugString(arg1);
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_is_function_1f9d30630b8b1d3d: function(arg0) {
            const ret = typeof(arg0) === 'function';
            return ret;
        },
        __wbg___wbindgen_is_null_e343b7d08827ba72: function(arg0) {
            const ret = arg0 === null;
            return ret;
        },
        __wbg___wbindgen_is_object_3c45d4f2dde4e749: function(arg0) {
            const val = arg0;
            const ret = typeof(val) === 'object' && val !== null;
            return ret;
        },
        __wbg___wbindgen_is_string_90b56bc79aad6f6c: function(arg0) {
            const ret = typeof(arg0) === 'string';
            return ret;
        },
        __wbg___wbindgen_is_undefined_8865fb403f8fe9d8: function(arg0) {
            const ret = arg0 === undefined;
            return ret;
        },
        __wbg___wbindgen_number_get_2e0e7dee9f701a71: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'number' ? obj : undefined;
            getDataViewMemory0().setFloat64(arg0 + 8 * 1, isLikeNone(ret) ? 0 : ret, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, !isLikeNone(ret), true);
        },
        __wbg___wbindgen_string_get_0380ccaa2f57f0d9: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'string' ? obj : undefined;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_throw_41e9ee4f547fc59a: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg__wbg_cb_unref_dcc1a90847f04c41: function(arg0) {
            arg0._wbg_cb_unref();
        },
        __wbg_allSettled_f26c6af8232ba69f: function(arg0) {
            const ret = Promise.allSettled(arg0);
            return ret;
        },
        __wbg_all_196ab373185536a2: function(arg0) {
            const ret = Promise.all(arg0);
            return ret;
        },
        __wbg_beginComputePass_b9a325184985e6ff: function(arg0, arg1) {
            const ret = arg0.beginComputePass(arg1);
            return ret;
        },
        __wbg_beginRenderPass_3c53642423af50dc: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.beginRenderPass(arg1);
            return ret;
        }, arguments); },
        __wbg_call_187d372bd5fdd4aa: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.call(arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_call_6137034ef55c9d0f: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.call(arg1);
            return ret;
        }, arguments); },
        __wbg_clearBuffer_3d5a3057c3c8a9bf: function(arg0, arg1, arg2, arg3) {
            arg0.clearBuffer(arg1, arg2, arg3);
        },
        __wbg_clearBuffer_82ba999c294f42fb: function(arg0, arg1, arg2) {
            arg0.clearBuffer(arg1, arg2);
        },
        __wbg_configure_1e2c1c9edad07d26: function() { return handleError(function (arg0, arg1) {
            arg0.configure(arg1);
        }, arguments); },
        __wbg_copyBufferToBuffer_01766818654a9868: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4) {
            arg0.copyBufferToBuffer(arg1, arg2, arg3, arg4);
        }, arguments); },
        __wbg_copyBufferToBuffer_9c174b96fb08d551: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4, arg5) {
            arg0.copyBufferToBuffer(arg1, arg2, arg3, arg4, arg5);
        }, arguments); },
        __wbg_copyTextureToBuffer_1234b3210431ad05: function() { return handleError(function (arg0, arg1, arg2, arg3) {
            arg0.copyTextureToBuffer(arg1, arg2, arg3);
        }, arguments); },
        __wbg_createBindGroupLayout_b1bd63b4e88459d8: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.createBindGroupLayout(arg1);
            return ret;
        }, arguments); },
        __wbg_createBindGroup_f539b26ca341308f: function(arg0, arg1) {
            const ret = arg0.createBindGroup(arg1);
            return ret;
        },
        __wbg_createBuffer_d800e9b1d41b2ee5: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.createBuffer(arg1);
            return ret;
        }, arguments); },
        __wbg_createCommandEncoder_3352d1ffc36c6fc0: function(arg0, arg1) {
            const ret = arg0.createCommandEncoder(arg1);
            return ret;
        },
        __wbg_createComputePipeline_224fa2618d9948a0: function(arg0, arg1) {
            const ret = arg0.createComputePipeline(arg1);
            return ret;
        },
        __wbg_createPipelineLayout_6eab52c327118937: function(arg0, arg1) {
            const ret = arg0.createPipelineLayout(arg1);
            return ret;
        },
        __wbg_createRenderPipeline_0ebb7ebc653e9207: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.createRenderPipeline(arg1);
            return ret;
        }, arguments); },
        __wbg_createSampler_9bd91d7e928c0060: function(arg0, arg1) {
            const ret = arg0.createSampler(arg1);
            return ret;
        },
        __wbg_createShaderModule_cefa51336cb288ae: function(arg0, arg1) {
            const ret = arg0.createShaderModule(arg1);
            return ret;
        },
        __wbg_createTexture_ed7e9fc04dd54d84: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.createTexture(arg1);
            return ret;
        }, arguments); },
        __wbg_createView_da41c2d2cb212715: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.createView(arg1);
            return ret;
        }, arguments); },
        __wbg_destroy_249478e98a7943d5: function(arg0) {
            arg0.destroy();
        },
        __wbg_destroy_275564a0a8b8d071: function(arg0) {
            arg0.destroy();
        },
        __wbg_destroy_637537007d9eaa44: function(arg0) {
            arg0.destroy();
        },
        __wbg_dispatchWorkgroups_56b943172790add0: function(arg0, arg1, arg2, arg3) {
            arg0.dispatchWorkgroups(arg1 >>> 0, arg2 >>> 0, arg3 >>> 0);
        },
        __wbg_document_9854e03c05fc8834: function(arg0) {
            const ret = arg0.document;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_drawIndirect_269c8a4880a070c8: function(arg0, arg1, arg2) {
            arg0.drawIndirect(arg1, arg2);
        },
        __wbg_draw_086a9578fc9898c2: function(arg0, arg1, arg2, arg3, arg4) {
            arg0.draw(arg1 >>> 0, arg2 >>> 0, arg3 >>> 0, arg4 >>> 0);
        },
        __wbg_end_82fd0c12ba185009: function(arg0) {
            arg0.end();
        },
        __wbg_end_b57473834b877409: function(arg0) {
            arg0.end();
        },
        __wbg_error_757e9472f8410341: function(arg0, arg1) {
            let deferred0_0;
            let deferred0_1;
            try {
                deferred0_0 = arg0;
                deferred0_1 = arg1;
                console.error(getStringFromWasm0(arg0, arg1));
            } finally {
                wasm.__wbindgen_free(deferred0_0, deferred0_1, 1);
            }
        },
        __wbg_error_8c8dff942c7c4f11: function(arg0) {
            const ret = arg0.error;
            return ret;
        },
        __wbg_features_5cac120c28ba0475: function(arg0) {
            const ret = arg0.features;
            return ret;
        },
        __wbg_features_dec7bd2fd3d91bd6: function(arg0) {
            const ret = arg0.features;
            return ret;
        },
        __wbg_figgyboundedchart_new: function(arg0) {
            const ret = FiggyBoundedChart.__wrap(arg0);
            return ret;
        },
        __wbg_figgychart_new: function(arg0) {
            const ret = FiggyChart.__wrap(arg0);
            return ret;
        },
        __wbg_finish_09ec094c10f41e7b: function(arg0) {
            const ret = arg0.finish();
            return ret;
        },
        __wbg_finish_ec1c191f66a895b1: function(arg0, arg1) {
            const ret = arg0.finish(arg1);
            return ret;
        },
        __wbg_from_296ca31f8d0f1c52: function(arg0) {
            const ret = Array.from(arg0);
            return ret;
        },
        __wbg_getBindGroupLayout_349f9101ad6d4d76: function(arg0, arg1) {
            const ret = arg0.getBindGroupLayout(arg1 >>> 0);
            return ret;
        },
        __wbg_getBindGroupLayout_fb40c3b93d37f466: function(arg0, arg1) {
            const ret = arg0.getBindGroupLayout(arg1 >>> 0);
            return ret;
        },
        __wbg_getContext_635e36719cad2623: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.getContext(getStringFromWasm0(arg1, arg2));
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        }, arguments); },
        __wbg_getContext_e567868594d2e0c6: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.getContext(getStringFromWasm0(arg1, arg2));
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        }, arguments); },
        __wbg_getCurrentTexture_9f3b84d0eaa6cd95: function() { return handleError(function (arg0) {
            const ret = arg0.getCurrentTexture();
            return ret;
        }, arguments); },
        __wbg_getMappedRange_fb54c6327b2d8d20: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.getMappedRange(arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_getPreferredCanvasFormat_0ef5034c8902201b: function(arg0) {
            const ret = arg0.getPreferredCanvasFormat();
            return (__wbindgen_enum_GpuTextureFormat.indexOf(ret) + 1 || 102) - 1;
        },
        __wbg_get_31af05bd4842a84f: function() { return handleError(function (arg0, arg1) {
            const ret = Reflect.get(arg0, arg1);
            return ret;
        }, arguments); },
        __wbg_get_6c896e0571ddae51: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_fd12a9100976c296: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_get_index_161596655339f7e1: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_index_f4750150bb3083b3: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_unchecked_288889d017702237: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_gpu_afdd4387c7afe5f9: function(arg0) {
            const ret = arg0.gpu;
            return ret;
        },
        __wbg_has_eafa12e457ea88fb: function(arg0, arg1, arg2) {
            const ret = arg0.has(getStringFromWasm0(arg1, arg2));
            return ret;
        },
        __wbg_height_fc97e1a0c2e7331f: function(arg0) {
            const ret = arg0.height;
            return ret;
        },
        __wbg_instanceof_Error_80a725f81f2e102d: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Error;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Float32Array_595afb0f28b828c9: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Float32Array;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Float64Array_8a59377f9eec1b8b: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Float64Array;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_GpuOutOfMemoryError_5c3b8a2499f59adb: function(arg0) {
            let result;
            try {
                result = arg0 instanceof GPUOutOfMemoryError;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_GpuValidationError_7659e07b12d4e184: function(arg0) {
            let result;
            try {
                result = arg0 instanceof GPUValidationError;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Int16Array_dc79388a406d1748: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Int16Array;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Int32Array_4b9a86620726269b: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Int32Array;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Object_67a83cdc00c5d141: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Object;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Promise_e1dc6893aa1ece28: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Promise;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Uint16Array_eff85aa31096af44: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Uint16Array;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Uint8Array_828cef2aaacafc31: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Uint8Array;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Window_82d71df4eddf88bc: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Window;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_isArray_e15a2ff68ffdbef2: function(arg0) {
            const ret = Array.isArray(arg0);
            return ret;
        },
        __wbg_isView_87b70d94ddaa60d3: function(arg0) {
            const ret = ArrayBuffer.isView(arg0);
            return ret;
        },
        __wbg_keys_440be172f17c0265: function(arg0) {
            const ret = Object.keys(arg0);
            return ret;
        },
        __wbg_label_7add8cb37a6ef98f: function(arg0, arg1) {
            const ret = arg1.label;
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg_length_0acba72356589f9c: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_3035e53132b7a991: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_511b1f84719d3462: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_58572db4c38f3c3e: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_7f3c00c40364105e: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_b5f0008bbf60cf59: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_d4bdea10311bd9cf: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_e5fdd54468b9e6ed: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_limits_06bcb36c8409843b: function(arg0) {
            const ret = arg0.limits;
            return ret;
        },
        __wbg_limits_601ad2e086ef8141: function(arg0) {
            const ret = arg0.limits;
            return ret;
        },
        __wbg_lost_bb454eb62101af1a: function(arg0) {
            const ret = arg0.lost;
            return ret;
        },
        __wbg_mapAsync_b0597127f5037286: function(arg0, arg1, arg2, arg3) {
            const ret = arg0.mapAsync(arg1 >>> 0, arg2, arg3);
            return ret;
        },
        __wbg_maxBindGroupsPlusVertexBuffers_52369f089736ef9d: function(arg0) {
            const ret = arg0.maxBindGroupsPlusVertexBuffers;
            return ret;
        },
        __wbg_maxBindGroups_4e424afe6ce86ca2: function(arg0) {
            const ret = arg0.maxBindGroups;
            return ret;
        },
        __wbg_maxBindingsPerBindGroup_7d035da36821c44f: function(arg0) {
            const ret = arg0.maxBindingsPerBindGroup;
            return ret;
        },
        __wbg_maxBufferSize_423f4a084e32a195: function(arg0) {
            const ret = arg0.maxBufferSize;
            return ret;
        },
        __wbg_maxColorAttachmentBytesPerSample_c4cd9126f6d287c6: function(arg0) {
            const ret = arg0.maxColorAttachmentBytesPerSample;
            return ret;
        },
        __wbg_maxColorAttachments_d924670762b9e250: function(arg0) {
            const ret = arg0.maxColorAttachments;
            return ret;
        },
        __wbg_maxComputeInvocationsPerWorkgroup_707a3868f7cebb59: function(arg0) {
            const ret = arg0.maxComputeInvocationsPerWorkgroup;
            return ret;
        },
        __wbg_maxComputeWorkgroupSizeX_0a4d99463cbd6e5e: function(arg0) {
            const ret = arg0.maxComputeWorkgroupSizeX;
            return ret;
        },
        __wbg_maxComputeWorkgroupSizeY_85123ea0587f7558: function(arg0) {
            const ret = arg0.maxComputeWorkgroupSizeY;
            return ret;
        },
        __wbg_maxComputeWorkgroupSizeZ_a3186b4c5267d44f: function(arg0) {
            const ret = arg0.maxComputeWorkgroupSizeZ;
            return ret;
        },
        __wbg_maxComputeWorkgroupStorageSize_57b297355cfb6204: function(arg0) {
            const ret = arg0.maxComputeWorkgroupStorageSize;
            return ret;
        },
        __wbg_maxComputeWorkgroupsPerDimension_4158f95e673d54c4: function(arg0) {
            const ret = arg0.maxComputeWorkgroupsPerDimension;
            return ret;
        },
        __wbg_maxDynamicStorageBuffersPerPipelineLayout_226b0b70910aa16c: function(arg0) {
            const ret = arg0.maxDynamicStorageBuffersPerPipelineLayout;
            return ret;
        },
        __wbg_maxDynamicUniformBuffersPerPipelineLayout_0e835fda711fc7e6: function(arg0) {
            const ret = arg0.maxDynamicUniformBuffersPerPipelineLayout;
            return ret;
        },
        __wbg_maxInterStageShaderVariables_8c4a1d727e2aa35a: function(arg0) {
            const ret = arg0.maxInterStageShaderVariables;
            return ret;
        },
        __wbg_maxSampledTexturesPerShaderStage_6675f5e91d9a728a: function(arg0) {
            const ret = arg0.maxSampledTexturesPerShaderStage;
            return ret;
        },
        __wbg_maxSamplersPerShaderStage_1910fa38a6ed1e1f: function(arg0) {
            const ret = arg0.maxSamplersPerShaderStage;
            return ret;
        },
        __wbg_maxStorageBufferBindingSize_2e244bded070b18d: function(arg0) {
            const ret = arg0.maxStorageBufferBindingSize;
            return ret;
        },
        __wbg_maxStorageBuffersPerShaderStage_a285f3ebca51ca0d: function(arg0) {
            const ret = arg0.maxStorageBuffersPerShaderStage;
            return ret;
        },
        __wbg_maxStorageTexturesPerShaderStage_7aa946f0fc322a2b: function(arg0) {
            const ret = arg0.maxStorageTexturesPerShaderStage;
            return ret;
        },
        __wbg_maxTextureArrayLayers_0e699147ad00502d: function(arg0) {
            const ret = arg0.maxTextureArrayLayers;
            return ret;
        },
        __wbg_maxTextureDimension1D_aabf6add54decfe2: function(arg0) {
            const ret = arg0.maxTextureDimension1D;
            return ret;
        },
        __wbg_maxTextureDimension2D_dd598b27e9c0c1c4: function(arg0) {
            const ret = arg0.maxTextureDimension2D;
            return ret;
        },
        __wbg_maxTextureDimension3D_f944266c65dfd1a9: function(arg0) {
            const ret = arg0.maxTextureDimension3D;
            return ret;
        },
        __wbg_maxUniformBufferBindingSize_59fa6be7cfbeeb53: function(arg0) {
            const ret = arg0.maxUniformBufferBindingSize;
            return ret;
        },
        __wbg_maxUniformBuffersPerShaderStage_bee5f00a4d706c7f: function(arg0) {
            const ret = arg0.maxUniformBuffersPerShaderStage;
            return ret;
        },
        __wbg_maxVertexAttributes_5cf6392c4e9033fe: function(arg0) {
            const ret = arg0.maxVertexAttributes;
            return ret;
        },
        __wbg_maxVertexBufferArrayStride_548baa887375d865: function(arg0) {
            const ret = arg0.maxVertexBufferArrayStride;
            return ret;
        },
        __wbg_maxVertexBuffers_75d881156591f5da: function(arg0) {
            const ret = arg0.maxVertexBuffers;
            return ret;
        },
        __wbg_message_2aad50368e15e8f1: function(arg0, arg1) {
            const ret = arg1.message;
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg_message_5f8387f0c32b90a7: function(arg0) {
            const ret = arg0.message;
            return ret;
        },
        __wbg_message_ab4cad9eeb386607: function(arg0, arg1) {
            const ret = arg1.message;
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg_minStorageBufferOffsetAlignment_5ba9b77792bdadb3: function(arg0) {
            const ret = arg0.minStorageBufferOffsetAlignment;
            return ret;
        },
        __wbg_minUniformBufferOffsetAlignment_ab7d52a5293b22bd: function(arg0) {
            const ret = arg0.minUniformBufferOffsetAlignment;
            return ret;
        },
        __wbg_navigator_2156486643462a87: function(arg0) {
            const ret = arg0.navigator;
            return ret;
        },
        __wbg_navigator_c9bce48d4b578c9c: function(arg0) {
            const ret = arg0.navigator;
            return ret;
        },
        __wbg_new_227d7c05414eb861: function() {
            const ret = new Error();
            return ret;
        },
        __wbg_new_343a093a3c2ffb4e: function(arg0, arg1) {
            const ret = new Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_5502aad30c185fc8: function(arg0, arg1) {
            try {
                var state0 = {a: arg0, b: arg1};
                var cb0 = (arg0, arg1) => {
                    const a = state0.a;
                    state0.a = 0;
                    try {
                        return wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___js_sys_bd561c7fc2e002d3___Function_fn_wasm_bindgen_54fefb75fc756602___JsValue_____wasm_bindgen_54fefb75fc756602___sys__Undefined___js_sys_bd561c7fc2e002d3___Function_fn_wasm_bindgen_54fefb75fc756602___JsValue_____wasm_bindgen_54fefb75fc756602___sys__Undefined_______true_(a, state0.b, arg0, arg1);
                    } finally {
                        state0.a = a;
                    }
                };
                const ret = new Promise(cb0);
                return ret;
            } finally {
                state0.a = 0;
            }
        },
        __wbg_new_617a8cdb8bb1130e: function() {
            const ret = new Object();
            return ret;
        },
        __wbg_new_74cd12440f4b8e4e: function(arg0) {
            const ret = new Uint32Array(arg0);
            return ret;
        },
        __wbg_new_a217df4351db4b9b: function() { return handleError(function (arg0, arg1) {
            const ret = new OffscreenCanvas(arg0 >>> 0, arg1 >>> 0);
            return ret;
        }, arguments); },
        __wbg_new_ee2291f50781bf1d: function() {
            const ret = new Array();
            return ret;
        },
        __wbg_new_from_slice_9a868026ffa4208a: function(arg0, arg1) {
            const ret = new Uint8Array(getArrayU8FromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_no_args_549db978c37d28cc: function(arg0, arg1) {
            const ret = new Function(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_typed_689a3a281a8d4da6: function() {
            const ret = new Object();
            return ret;
        },
        __wbg_new_typed_b01cb72a8af741a3: function(arg0, arg1) {
            try {
                var state0 = {a: arg0, b: arg1};
                var cb0 = (arg0, arg1) => {
                    const a = state0.a;
                    state0.a = 0;
                    try {
                        return wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___js_sys_bd561c7fc2e002d3___Function_fn_wasm_bindgen_54fefb75fc756602___JsValue_____wasm_bindgen_54fefb75fc756602___sys__Undefined___js_sys_bd561c7fc2e002d3___Function_fn_wasm_bindgen_54fefb75fc756602___JsValue_____wasm_bindgen_54fefb75fc756602___sys__Undefined_______true_(a, state0.b, arg0, arg1);
                    } finally {
                        state0.a = a;
                    }
                };
                const ret = new Promise(cb0);
                return ret;
            } finally {
                state0.a = 0;
            }
        },
        __wbg_new_with_byte_offset_and_length_2f5d7fc2a828b74d: function(arg0, arg1, arg2) {
            const ret = new Uint8Array(arg0, arg1 >>> 0, arg2 >>> 0);
            return ret;
        },
        __wbg_onSubmittedWorkDone_1190213cee1ecf7e: function(arg0) {
            const ret = arg0.onSubmittedWorkDone();
            return ret;
        },
        __wbg_parse_0fc53dead14b3b42: function() { return handleError(function (arg0, arg1) {
            const ret = JSON.parse(getStringFromWasm0(arg0, arg1));
            return ret;
        }, arguments); },
        __wbg_prototypesetcall_06eb15da165dee8f: function(arg0, arg1, arg2) {
            Uint32Array.prototype.set.call(getArrayU32FromWasm0(arg0, arg1), arg2);
        },
        __wbg_prototypesetcall_13adbfb002dee200: function(arg0, arg1, arg2) {
            Int32Array.prototype.set.call(getArrayI32FromWasm0(arg0, arg1), arg2);
        },
        __wbg_prototypesetcall_2ee09b855e324444: function(arg0, arg1, arg2) {
            Uint16Array.prototype.set.call(getArrayU16FromWasm0(arg0, arg1), arg2);
        },
        __wbg_prototypesetcall_8b03c01e2c0f8066: function(arg0, arg1, arg2) {
            Float32Array.prototype.set.call(getArrayF32FromWasm0(arg0, arg1), arg2);
        },
        __wbg_prototypesetcall_bc27214492979395: function(arg0, arg1, arg2) {
            Uint8Array.prototype.set.call(getArrayU8FromWasm0(arg0, arg1), arg2);
        },
        __wbg_prototypesetcall_d49a4fab5ca427bc: function(arg0, arg1, arg2) {
            Float64Array.prototype.set.call(getArrayF64FromWasm0(arg0, arg1), arg2);
        },
        __wbg_prototypesetcall_f8d32a400a944612: function(arg0, arg1, arg2) {
            Int16Array.prototype.set.call(getArrayI16FromWasm0(arg0, arg1), arg2);
        },
        __wbg_push_2baf45db356cf468: function(arg0, arg1) {
            const ret = arg0.push(arg1);
            return ret;
        },
        __wbg_querySelectorAll_6aebfe3df1fb2014: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.querySelectorAll(getStringFromWasm0(arg1, arg2));
            return ret;
        }, arguments); },
        __wbg_queueMicrotask_9833f9a49df95a49: function(arg0) {
            const ret = arg0.queueMicrotask;
            return ret;
        },
        __wbg_queueMicrotask_a72f977e97f23c5f: function(arg0) {
            queueMicrotask(arg0);
        },
        __wbg_queue_7b62c28143d44293: function(arg0) {
            const ret = arg0.queue;
            return ret;
        },
        __wbg_reason_b4fa3af867fc4430: function(arg0) {
            const ret = arg0.reason;
            return (__wbindgen_enum_GpuDeviceLostReason.indexOf(ret) + 1 || 3) - 1;
        },
        __wbg_requestAdapter_a539af006419f2e9: function(arg0, arg1) {
            const ret = arg0.requestAdapter(arg1);
            return ret;
        },
        __wbg_requestAnimationFrame_7b526ab7aa550c74: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.requestAnimationFrame(arg1);
            return ret;
        }, arguments); },
        __wbg_requestDevice_5cb8a582e55d08cb: function(arg0, arg1) {
            const ret = arg0.requestDevice(arg1);
            return ret;
        },
        __wbg_resolve_0076e10020304ede: function(arg0) {
            const ret = Promise.resolve(arg0);
            return ret;
        },
        __wbg_setBindGroup_0b7c2a055ef1f314: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4, arg5, arg6) {
            arg0.setBindGroup(arg1 >>> 0, arg2, getArrayU32FromWasm0(arg3, arg4), arg5, arg6 >>> 0);
        }, arguments); },
        __wbg_setBindGroup_11bdbb60cc8b54b9: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4, arg5, arg6) {
            arg0.setBindGroup(arg1 >>> 0, arg2, getArrayU32FromWasm0(arg3, arg4), arg5, arg6 >>> 0);
        }, arguments); },
        __wbg_setBindGroup_418c3e0eb6943ce0: function(arg0, arg1, arg2) {
            arg0.setBindGroup(arg1 >>> 0, arg2);
        },
        __wbg_setBindGroup_c83391351ce68826: function(arg0, arg1, arg2) {
            arg0.setBindGroup(arg1 >>> 0, arg2);
        },
        __wbg_setPipeline_5146f7b8d2b4af5c: function(arg0, arg1) {
            arg0.setPipeline(arg1);
        },
        __wbg_setPipeline_b6f981027e02cd16: function(arg0, arg1) {
            arg0.setPipeline(arg1);
        },
        __wbg_setScissorRect_889235eeb784732b: function(arg0, arg1, arg2, arg3, arg4) {
            arg0.setScissorRect(arg1 >>> 0, arg2 >>> 0, arg3 >>> 0, arg4 >>> 0);
        },
        __wbg_setStencilReference_48705a9a2cceae02: function(arg0, arg1) {
            arg0.setStencilReference(arg1 >>> 0);
        },
        __wbg_setVertexBuffer_6db3b60e99280744: function(arg0, arg1, arg2, arg3) {
            arg0.setVertexBuffer(arg1 >>> 0, arg2, arg3);
        },
        __wbg_setVertexBuffer_cbf4ca1627c02f4c: function(arg0, arg1, arg2, arg3, arg4) {
            arg0.setVertexBuffer(arg1 >>> 0, arg2, arg3, arg4);
        },
        __wbg_setViewport_c0be08dcc8965ccf: function(arg0, arg1, arg2, arg3, arg4, arg5, arg6) {
            arg0.setViewport(arg1, arg2, arg3, arg4, arg5, arg6);
        },
        __wbg_set_145a351398b48c65: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = Reflect.set(arg0, arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_set_34d08fd992d43d61: function(arg0, arg1, arg2) {
            arg0.set(arg1, arg2 >>> 0);
        },
        __wbg_set_a_82818effc94f6256: function(arg0, arg1) {
            arg0.a = arg1;
        },
        __wbg_set_access_a099cfbbeec9b96f: function(arg0, arg1) {
            arg0.access = __wbindgen_enum_GpuStorageTextureAccess[arg1];
        },
        __wbg_set_address_mode_u_a68737cf5d288f95: function(arg0, arg1) {
            arg0.addressModeU = __wbindgen_enum_GpuAddressMode[arg1];
        },
        __wbg_set_address_mode_v_b1c3c45933f540d1: function(arg0, arg1) {
            arg0.addressModeV = __wbindgen_enum_GpuAddressMode[arg1];
        },
        __wbg_set_address_mode_w_889c31cf7022c764: function(arg0, arg1) {
            arg0.addressModeW = __wbindgen_enum_GpuAddressMode[arg1];
        },
        __wbg_set_alpha_106f21a936a85eba: function(arg0, arg1) {
            arg0.alpha = arg1;
        },
        __wbg_set_alpha_mode_5544568dbac50280: function(arg0, arg1) {
            arg0.alphaMode = __wbindgen_enum_GpuCanvasAlphaMode[arg1];
        },
        __wbg_set_alpha_to_coverage_enabled_3372ce329447b8f1: function(arg0, arg1) {
            arg0.alphaToCoverageEnabled = arg1 !== 0;
        },
        __wbg_set_array_layer_count_22afa0a979e4ad55: function(arg0, arg1) {
            arg0.arrayLayerCount = arg1 >>> 0;
        },
        __wbg_set_array_stride_f64_6816040e5e7598c3: function(arg0, arg1) {
            arg0.arrayStride = arg1;
        },
        __wbg_set_aspect_a48d046965270281: function(arg0, arg1) {
            arg0.aspect = __wbindgen_enum_GpuTextureAspect[arg1];
        },
        __wbg_set_aspect_b1a9909bf315433f: function(arg0, arg1) {
            arg0.aspect = __wbindgen_enum_GpuTextureAspect[arg1];
        },
        __wbg_set_attributes_9e38cb1dde387a5b: function(arg0, arg1, arg2) {
            arg0.attributes = getArrayJsValueViewFromWasm0(arg1, arg2);
        },
        __wbg_set_b_a3297ee7e7cac3a8: function(arg0, arg1) {
            arg0.b = arg1;
        },
        __wbg_set_base_array_layer_2435ba92c80346ae: function(arg0, arg1) {
            arg0.baseArrayLayer = arg1 >>> 0;
        },
        __wbg_set_base_mip_level_8b6093e875e7c65d: function(arg0, arg1) {
            arg0.baseMipLevel = arg1 >>> 0;
        },
        __wbg_set_beginning_of_pass_write_index_e552c5e8b8bbf52f: function(arg0, arg1) {
            arg0.beginningOfPassWriteIndex = arg1 >>> 0;
        },
        __wbg_set_beginning_of_pass_write_index_fa9ae10d5d2804ce: function(arg0, arg1) {
            arg0.beginningOfPassWriteIndex = arg1 >>> 0;
        },
        __wbg_set_bind_group_layouts_458c44ba55100b82: function(arg0, arg1, arg2) {
            arg0.bindGroupLayouts = getArrayJsValueViewFromWasm0(arg1, arg2);
        },
        __wbg_set_binding_81b3fac7f7acaf8d: function(arg0, arg1) {
            arg0.binding = arg1 >>> 0;
        },
        __wbg_set_binding_b6cee57f35ac5190: function(arg0, arg1) {
            arg0.binding = arg1 >>> 0;
        },
        __wbg_set_blend_1a801617945f7945: function(arg0, arg1) {
            arg0.blend = arg1;
        },
        __wbg_set_buffer_1548ae88a9188037: function(arg0, arg1) {
            arg0.buffer = arg1;
        },
        __wbg_set_buffer_8d0ac64ad20dfc84: function(arg0, arg1) {
            arg0.buffer = arg1;
        },
        __wbg_set_buffer_910a40a90f97cfca: function(arg0, arg1) {
            arg0.buffer = arg1;
        },
        __wbg_set_buffers_5d0e0c50791f710e: function(arg0, arg1, arg2) {
            arg0.buffers = getArrayJsValueViewFromWasm0(arg1, arg2);
        },
        __wbg_set_bytes_per_row_1e824a5502b54b3d: function(arg0, arg1) {
            arg0.bytesPerRow = arg1 >>> 0;
        },
        __wbg_set_bytes_per_row_c28583f0063160f1: function(arg0, arg1) {
            arg0.bytesPerRow = arg1 >>> 0;
        },
        __wbg_set_clear_value_gpu_color_dict_a9f763e8372ac1de: function(arg0, arg1) {
            arg0.clearValue = arg1;
        },
        __wbg_set_code_5d5b0b9e2fd0dca7: function(arg0, arg1, arg2) {
            arg0.code = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_color_8ecace4011f47d2e: function(arg0, arg1) {
            arg0.color = arg1;
        },
        __wbg_set_color_attachments_622fe2d5997fda7a: function(arg0, arg1, arg2) {
            arg0.colorAttachments = getArrayJsValueViewFromWasm0(arg1, arg2);
        },
        __wbg_set_compare_080c9e492ff36990: function(arg0, arg1) {
            arg0.compare = __wbindgen_enum_GpuCompareFunction[arg1];
        },
        __wbg_set_compare_817cf3695599eaa6: function(arg0, arg1) {
            arg0.compare = __wbindgen_enum_GpuCompareFunction[arg1];
        },
        __wbg_set_compute_bc754d9e37f6e4c9: function(arg0, arg1) {
            arg0.compute = arg1;
        },
        __wbg_set_count_8ff0c9474e39a849: function(arg0, arg1) {
            arg0.count = arg1 >>> 0;
        },
        __wbg_set_cull_mode_85d2b4ab0ce3a564: function(arg0, arg1) {
            arg0.cullMode = __wbindgen_enum_GpuCullMode[arg1];
        },
        __wbg_set_depth_bias_95abf479cae3f3cd: function(arg0, arg1) {
            arg0.depthBias = arg1;
        },
        __wbg_set_depth_bias_clamp_ba3d0b8348151350: function(arg0, arg1) {
            arg0.depthBiasClamp = arg1;
        },
        __wbg_set_depth_bias_slope_scale_6b2584d93f5b9cd2: function(arg0, arg1) {
            arg0.depthBiasSlopeScale = arg1;
        },
        __wbg_set_depth_clear_value_e30a4c754c6b3b26: function(arg0, arg1) {
            arg0.depthClearValue = arg1;
        },
        __wbg_set_depth_compare_a90de4e3714397ab: function(arg0, arg1) {
            arg0.depthCompare = __wbindgen_enum_GpuCompareFunction[arg1];
        },
        __wbg_set_depth_fail_op_b5c64541d1b6b482: function(arg0, arg1) {
            arg0.depthFailOp = __wbindgen_enum_GpuStencilOperation[arg1];
        },
        __wbg_set_depth_load_op_932888016d762d3e: function(arg0, arg1) {
            arg0.depthLoadOp = __wbindgen_enum_GpuLoadOp[arg1];
        },
        __wbg_set_depth_or_array_layers_e2f074a0284e4806: function(arg0, arg1) {
            arg0.depthOrArrayLayers = arg1 >>> 0;
        },
        __wbg_set_depth_read_only_be790175a1c2db9a: function(arg0, arg1) {
            arg0.depthReadOnly = arg1 !== 0;
        },
        __wbg_set_depth_stencil_attachment_54a8922f5fbe08bf: function(arg0, arg1) {
            arg0.depthStencilAttachment = arg1;
        },
        __wbg_set_depth_stencil_b7cffc59ad4da529: function(arg0, arg1) {
            arg0.depthStencil = arg1;
        },
        __wbg_set_depth_store_op_9054814f164ab55d: function(arg0, arg1) {
            arg0.depthStoreOp = __wbindgen_enum_GpuStoreOp[arg1];
        },
        __wbg_set_depth_write_enabled_31a821ee1fb3b0b3: function(arg0, arg1) {
            arg0.depthWriteEnabled = arg1 !== 0;
        },
        __wbg_set_device_210484a77b675c9c: function(arg0, arg1) {
            arg0.device = arg1;
        },
        __wbg_set_dimension_3da9d03131a9f446: function(arg0, arg1) {
            arg0.dimension = __wbindgen_enum_GpuTextureDimension[arg1];
        },
        __wbg_set_dimension_56332450afa3e0c0: function(arg0, arg1) {
            arg0.dimension = __wbindgen_enum_GpuTextureViewDimension[arg1];
        },
        __wbg_set_dst_factor_865ba9aaf187890c: function(arg0, arg1) {
            arg0.dstFactor = __wbindgen_enum_GpuBlendFactor[arg1];
        },
        __wbg_set_end_of_pass_write_index_8f164f9e60d4ad16: function(arg0, arg1) {
            arg0.endOfPassWriteIndex = arg1 >>> 0;
        },
        __wbg_set_end_of_pass_write_index_b54a8e3802b9ae0d: function(arg0, arg1) {
            arg0.endOfPassWriteIndex = arg1 >>> 0;
        },
        __wbg_set_entries_6f866302103b81e9: function(arg0, arg1, arg2) {
            arg0.entries = getArrayJsValueViewFromWasm0(arg1, arg2);
        },
        __wbg_set_entries_f26b77ab9548e906: function(arg0, arg1, arg2) {
            arg0.entries = getArrayJsValueViewFromWasm0(arg1, arg2);
        },
        __wbg_set_entry_point_71cef95c137b5774: function(arg0, arg1, arg2) {
            arg0.entryPoint = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_entry_point_ac8db535971761fe: function(arg0, arg1, arg2) {
            arg0.entryPoint = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_entry_point_b70f98f5025a114d: function(arg0, arg1, arg2) {
            arg0.entryPoint = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_external_texture_7f966c604c4f8098: function(arg0, arg1) {
            arg0.externalTexture = arg1;
        },
        __wbg_set_fail_op_d59d0187e4111dfe: function(arg0, arg1) {
            arg0.failOp = __wbindgen_enum_GpuStencilOperation[arg1];
        },
        __wbg_set_format_23f7f32549751d43: function(arg0, arg1) {
            arg0.format = __wbindgen_enum_GpuTextureFormat[arg1];
        },
        __wbg_set_format_283dca56552f07a3: function(arg0, arg1) {
            arg0.format = __wbindgen_enum_GpuTextureFormat[arg1];
        },
        __wbg_set_format_5080a858117ad2c1: function(arg0, arg1) {
            arg0.format = __wbindgen_enum_GpuVertexFormat[arg1];
        },
        __wbg_set_format_66735b94bd868ba2: function(arg0, arg1) {
            arg0.format = __wbindgen_enum_GpuTextureFormat[arg1];
        },
        __wbg_set_format_7f2bdbfb101b1ae1: function(arg0, arg1) {
            arg0.format = __wbindgen_enum_GpuTextureFormat[arg1];
        },
        __wbg_set_format_92732ea75d3b79f5: function(arg0, arg1) {
            arg0.format = __wbindgen_enum_GpuTextureFormat[arg1];
        },
        __wbg_set_format_f009e603f7d4c28e: function(arg0, arg1) {
            arg0.format = __wbindgen_enum_GpuTextureFormat[arg1];
        },
        __wbg_set_fragment_d2b0ec97d7cf8d47: function(arg0, arg1) {
            arg0.fragment = arg1;
        },
        __wbg_set_front_face_d3f8a2e07e7b25dd: function(arg0, arg1) {
            arg0.frontFace = __wbindgen_enum_GpuFrontFace[arg1];
        },
        __wbg_set_g_b527ee8a9bed553d: function(arg0, arg1) {
            arg0.g = arg1;
        },
        __wbg_set_has_dynamic_offset_0c72ffa900c5a269: function(arg0, arg1) {
            arg0.hasDynamicOffset = arg1 !== 0;
        },
        __wbg_set_height_c9789c1c77eaedff: function(arg0, arg1) {
            arg0.height = arg1 >>> 0;
        },
        __wbg_set_height_f6619158e5735877: function(arg0, arg1) {
            arg0.height = arg1 >>> 0;
        },
        __wbg_set_height_fde391767df1ce27: function(arg0, arg1) {
            arg0.height = arg1 >>> 0;
        },
        __wbg_set_label_09e2da5f8522dbe8: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_17202740051e9722: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_17b4858e1eef23dd: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_2fefb39c0e0dbbe8: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_3cb2322e6f6db14c: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_3f2ccaafef5ff7c9: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_612add98a4398f92: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_70a09ee68d6b1b26: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_92cd3811e96b487c: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_9c2a186152427ee0: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_c3eaf136aa464cba: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_c7987704d29f284b: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_cfe64bca8945ee30: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_e02179cf97e95763: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_label_ee172cd5f6a96961: function(arg0, arg1, arg2) {
            arg0.label = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_layout_454e3a091b390cd4: function(arg0, arg1) {
            arg0.layout = arg1;
        },
        __wbg_set_layout_4b5d5b12fbb72a76: function(arg0, arg1) {
            arg0.layout = arg1;
        },
        __wbg_set_layout_75dc1ca3f2421cff: function(arg0, arg1) {
            arg0.layout = arg1;
        },
        __wbg_set_layout_gpu_auto_layout_mode_06a2b95af1043098: function(arg0, arg1) {
            arg0.layout = __wbindgen_enum_GpuAutoLayoutMode[arg1];
        },
        __wbg_set_layout_gpu_auto_layout_mode_ee432e515c357fa8: function(arg0, arg1) {
            arg0.layout = __wbindgen_enum_GpuAutoLayoutMode[arg1];
        },
        __wbg_set_load_op_c56b1269acc2d51f: function(arg0, arg1) {
            arg0.loadOp = __wbindgen_enum_GpuLoadOp[arg1];
        },
        __wbg_set_lod_max_clamp_db24179f67f3aa31: function(arg0, arg1) {
            arg0.lodMaxClamp = arg1;
        },
        __wbg_set_lod_min_clamp_2bbce566e9fefa04: function(arg0, arg1) {
            arg0.lodMinClamp = arg1;
        },
        __wbg_set_mag_filter_db8e6b42d4f8846d: function(arg0, arg1) {
            arg0.magFilter = __wbindgen_enum_GpuFilterMode[arg1];
        },
        __wbg_set_mapped_at_creation_3f320fef6761b02c: function(arg0, arg1) {
            arg0.mappedAtCreation = arg1 !== 0;
        },
        __wbg_set_mask_c1079e551ec360dc: function(arg0, arg1) {
            arg0.mask = arg1 >>> 0;
        },
        __wbg_set_max_anisotropy_84749fdcec362dc4: function(arg0, arg1) {
            arg0.maxAnisotropy = arg1;
        },
        __wbg_set_message_db0b496321654368: function(arg0, arg1, arg2) {
            arg0.message = getStringFromWasm0(arg1, arg2);
        },
        __wbg_set_min_binding_size_f64_897e3cd4496ddec9: function(arg0, arg1) {
            arg0.minBindingSize = arg1;
        },
        __wbg_set_min_filter_d435bbfc5a637757: function(arg0, arg1) {
            arg0.minFilter = __wbindgen_enum_GpuFilterMode[arg1];
        },
        __wbg_set_mip_level_count_047936c630acee7b: function(arg0, arg1) {
            arg0.mipLevelCount = arg1 >>> 0;
        },
        __wbg_set_mip_level_count_44bc46a1ae6f6daa: function(arg0, arg1) {
            arg0.mipLevelCount = arg1 >>> 0;
        },
        __wbg_set_mip_level_f3745730372683d5: function(arg0, arg1) {
            arg0.mipLevel = arg1 >>> 0;
        },
        __wbg_set_mipmap_filter_62fb49a84b0747ff: function(arg0, arg1) {
            arg0.mipmapFilter = __wbindgen_enum_GpuMipmapFilterMode[arg1];
        },
        __wbg_set_mode_7edfbc344ef9c650: function(arg0, arg1) {
            arg0.mode = __wbindgen_enum_GpuCanvasToneMappingMode[arg1];
        },
        __wbg_set_module_392eeaa269f203b0: function(arg0, arg1) {
            arg0.module = arg1;
        },
        __wbg_set_module_715d37652c4998ec: function(arg0, arg1) {
            arg0.module = arg1;
        },
        __wbg_set_module_c9946af218d23b53: function(arg0, arg1) {
            arg0.module = arg1;
        },
        __wbg_set_multisample_ff72a7a5456cbeb7: function(arg0, arg1) {
            arg0.multisample = arg1;
        },
        __wbg_set_multisampled_039f032dc4b67367: function(arg0, arg1) {
            arg0.multisampled = arg1 !== 0;
        },
        __wbg_set_offset_f64_127e8a0aa5c5485a: function(arg0, arg1) {
            arg0.offset = arg1;
        },
        __wbg_set_offset_f64_457756429ede426d: function(arg0, arg1) {
            arg0.offset = arg1;
        },
        __wbg_set_offset_f64_a903425d5a8e5815: function(arg0, arg1) {
            arg0.offset = arg1;
        },
        __wbg_set_offset_f64_d1d115dd438165b5: function(arg0, arg1) {
            arg0.offset = arg1;
        },
        __wbg_set_onuncapturederror_bb813f1102da2296: function(arg0, arg1) {
            arg0.onuncapturederror = arg1;
        },
        __wbg_set_operation_00a77386523b88f9: function(arg0, arg1) {
            arg0.operation = __wbindgen_enum_GpuBlendOperation[arg1];
        },
        __wbg_set_origin_gpu_origin_3d_dict_0619d4860adb4eb6: function(arg0, arg1) {
            arg0.origin = arg1;
        },
        __wbg_set_pass_op_3cf10feb3d76ab97: function(arg0, arg1) {
            arg0.passOp = __wbindgen_enum_GpuStencilOperation[arg1];
        },
        __wbg_set_power_preference_b42d00a8facfbade: function(arg0, arg1) {
            arg0.powerPreference = __wbindgen_enum_GpuPowerPreference[arg1];
        },
        __wbg_set_primitive_e796cf76f0ff89f3: function(arg0, arg1) {
            arg0.primitive = arg1;
        },
        __wbg_set_query_set_f030702f1b69199f: function(arg0, arg1) {
            arg0.querySet = arg1;
        },
        __wbg_set_query_set_f9a94586851fdba2: function(arg0, arg1) {
            arg0.querySet = arg1;
        },
        __wbg_set_r_6ece4d74af63364f: function(arg0, arg1) {
            arg0.r = arg1;
        },
        __wbg_set_required_features_bbab71414c45e621: function(arg0, arg1, arg2) {
            arg0.requiredFeatures = getArrayJsValueViewFromWasm0(arg1, arg2);
        },
        __wbg_set_required_limits_837f62d865e7cfac: function(arg0, arg1) {
            arg0.requiredLimits = arg1;
        },
        __wbg_set_resolve_target_gpu_texture_view_e4c1e3bbb8c27d87: function(arg0, arg1) {
            arg0.resolveTarget = arg1;
        },
        __wbg_set_resource_8fd8658b30d86ecf: function(arg0, arg1) {
            arg0.resource = arg1;
        },
        __wbg_set_resource_gpu_buffer_binding_33099b25da65b610: function(arg0, arg1) {
            arg0.resource = arg1;
        },
        __wbg_set_resource_gpu_texture_view_4cffe7bc7c8e5cbe: function(arg0, arg1) {
            arg0.resource = arg1;
        },
        __wbg_set_rows_per_image_c6d50d227e634379: function(arg0, arg1) {
            arg0.rowsPerImage = arg1 >>> 0;
        },
        __wbg_set_rows_per_image_deb456502f23c260: function(arg0, arg1) {
            arg0.rowsPerImage = arg1 >>> 0;
        },
        __wbg_set_sample_count_481c255a12054e1d: function(arg0, arg1) {
            arg0.sampleCount = arg1 >>> 0;
        },
        __wbg_set_sample_type_ebc5fcd029513bda: function(arg0, arg1) {
            arg0.sampleType = __wbindgen_enum_GpuTextureSampleType[arg1];
        },
        __wbg_set_sampler_89cb4a7efcfc6005: function(arg0, arg1) {
            arg0.sampler = arg1;
        },
        __wbg_set_shader_location_3fb9f6a012eba494: function(arg0, arg1) {
            arg0.shaderLocation = arg1 >>> 0;
        },
        __wbg_set_size_f64_2f591b0654540477: function(arg0, arg1) {
            arg0.size = arg1;
        },
        __wbg_set_size_f64_e844c985b8f95261: function(arg0, arg1) {
            arg0.size = arg1;
        },
        __wbg_set_size_gpu_extent_3d_dict_adf57388ab1d4f18: function(arg0, arg1) {
            arg0.size = arg1;
        },
        __wbg_set_src_factor_6f2c9ec8e4d3d979: function(arg0, arg1) {
            arg0.srcFactor = __wbindgen_enum_GpuBlendFactor[arg1];
        },
        __wbg_set_stencil_back_c54d0443b8b6a957: function(arg0, arg1) {
            arg0.stencilBack = arg1;
        },
        __wbg_set_stencil_clear_value_a321b0e045bfd8c2: function(arg0, arg1) {
            arg0.stencilClearValue = arg1 >>> 0;
        },
        __wbg_set_stencil_front_3ff3f8385852efff: function(arg0, arg1) {
            arg0.stencilFront = arg1;
        },
        __wbg_set_stencil_load_op_37d20deccb26a0f1: function(arg0, arg1) {
            arg0.stencilLoadOp = __wbindgen_enum_GpuLoadOp[arg1];
        },
        __wbg_set_stencil_read_mask_021ef4271b24352c: function(arg0, arg1) {
            arg0.stencilReadMask = arg1 >>> 0;
        },
        __wbg_set_stencil_read_only_75fe66a2356d6e92: function(arg0, arg1) {
            arg0.stencilReadOnly = arg1 !== 0;
        },
        __wbg_set_stencil_store_op_501f91638dd386e6: function(arg0, arg1) {
            arg0.stencilStoreOp = __wbindgen_enum_GpuStoreOp[arg1];
        },
        __wbg_set_stencil_write_mask_ec1c12237e094bdd: function(arg0, arg1) {
            arg0.stencilWriteMask = arg1 >>> 0;
        },
        __wbg_set_step_mode_3cbbdeba1e5dfd62: function(arg0, arg1) {
            arg0.stepMode = __wbindgen_enum_GpuVertexStepMode[arg1];
        },
        __wbg_set_storage_texture_786aea7c5773b6c1: function(arg0, arg1) {
            arg0.storageTexture = arg1;
        },
        __wbg_set_store_op_678f33376d741711: function(arg0, arg1) {
            arg0.storeOp = __wbindgen_enum_GpuStoreOp[arg1];
        },
        __wbg_set_strip_index_format_70313df755145d5e: function(arg0, arg1) {
            arg0.stripIndexFormat = __wbindgen_enum_GpuIndexFormat[arg1];
        },
        __wbg_set_targets_674b33931e512fb1: function(arg0, arg1, arg2) {
            arg0.targets = getArrayJsValueViewFromWasm0(arg1, arg2);
        },
        __wbg_set_texture_95f2bfdf7767e76f: function(arg0, arg1) {
            arg0.texture = arg1;
        },
        __wbg_set_texture_a33be3fe02ac6264: function(arg0, arg1) {
            arg0.texture = arg1;
        },
        __wbg_set_timestamp_writes_5f240bbaad97fcaf: function(arg0, arg1) {
            arg0.timestampWrites = arg1;
        },
        __wbg_set_timestamp_writes_de6a09f299b71b76: function(arg0, arg1) {
            arg0.timestampWrites = arg1;
        },
        __wbg_set_tone_mapping_320c1aad31db2e7f: function(arg0, arg1) {
            arg0.toneMapping = arg1;
        },
        __wbg_set_topology_b92cfe523bd9653b: function(arg0, arg1) {
            arg0.topology = __wbindgen_enum_GpuPrimitiveTopology[arg1];
        },
        __wbg_set_type_43e0092f16775979: function(arg0, arg1) {
            arg0.type = __wbindgen_enum_GpuSamplerBindingType[arg1];
        },
        __wbg_set_type_79cec55caf4cdb6d: function(arg0, arg1) {
            arg0.type = __wbindgen_enum_GpuBufferBindingType[arg1];
        },
        __wbg_set_unclipped_depth_32b7caf29fa5633d: function(arg0, arg1) {
            arg0.unclippedDepth = arg1 !== 0;
        },
        __wbg_set_usage_1ee33d98267e787d: function(arg0, arg1) {
            arg0.usage = arg1 >>> 0;
        },
        __wbg_set_usage_2365e2704b1fdb10: function(arg0, arg1) {
            arg0.usage = arg1 >>> 0;
        },
        __wbg_set_usage_d53ee6f0c7aedbfa: function(arg0, arg1) {
            arg0.usage = arg1 >>> 0;
        },
        __wbg_set_usage_f3e34822998d2147: function(arg0, arg1) {
            arg0.usage = arg1 >>> 0;
        },
        __wbg_set_vertex_77ed7a1229239b5a: function(arg0, arg1) {
            arg0.vertex = arg1;
        },
        __wbg_set_view_dimension_893e2d16561e56e8: function(arg0, arg1) {
            arg0.viewDimension = __wbindgen_enum_GpuTextureViewDimension[arg1];
        },
        __wbg_set_view_dimension_f2c5fe4bf927c3fe: function(arg0, arg1) {
            arg0.viewDimension = __wbindgen_enum_GpuTextureViewDimension[arg1];
        },
        __wbg_set_view_formats_427069064d8b7139: function(arg0, arg1, arg2) {
            arg0.viewFormats = getArrayJsValueViewFromWasm0(arg1, arg2);
        },
        __wbg_set_view_formats_9c2f01a6f3b365c7: function(arg0, arg1, arg2) {
            arg0.viewFormats = getArrayJsValueViewFromWasm0(arg1, arg2);
        },
        __wbg_set_view_gpu_texture_view_35f4655788535c4d: function(arg0, arg1) {
            arg0.view = arg1;
        },
        __wbg_set_view_gpu_texture_view_a532c825c52042c0: function(arg0, arg1) {
            arg0.view = arg1;
        },
        __wbg_set_visibility_d8a6821789538c25: function(arg0, arg1) {
            arg0.visibility = arg1 >>> 0;
        },
        __wbg_set_width_0ca908d167690992: function(arg0, arg1) {
            arg0.width = arg1 >>> 0;
        },
        __wbg_set_width_b0e1267db4b196b5: function(arg0, arg1) {
            arg0.width = arg1 >>> 0;
        },
        __wbg_set_width_b20525f5f4df4eb8: function(arg0, arg1) {
            arg0.width = arg1 >>> 0;
        },
        __wbg_set_write_mask_42d89f182ade6b2d: function(arg0, arg1) {
            arg0.writeMask = arg1 >>> 0;
        },
        __wbg_set_x_f470b03dd54724cd: function(arg0, arg1) {
            arg0.x = arg1 >>> 0;
        },
        __wbg_set_y_4c44eb40ebca5bfc: function(arg0, arg1) {
            arg0.y = arg1 >>> 0;
        },
        __wbg_set_z_2e6820ef0f5821ed: function(arg0, arg1) {
            arg0.z = arg1 >>> 0;
        },
        __wbg_stack_3b0d974bbf31e44f: function(arg0, arg1) {
            const ret = arg1.stack;
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg_static_accessor_GLOBAL_266715b9d96ba635: function() {
            const ret = typeof global === 'undefined' ? null : global;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_GLOBAL_THIS_10fb7dc1ae063179: function() {
            const ret = typeof globalThis === 'undefined' ? null : globalThis;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_SELF_0b583911f537483a: function() {
            const ret = typeof self === 'undefined' ? null : self;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_WINDOW_d7f903d1508cbdc4: function() {
            const ret = typeof window === 'undefined' ? null : window;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_stringify_52ff602c1cc4fbb6: function() { return handleError(function (arg0) {
            const ret = JSON.stringify(arg0);
            return ret;
        }, arguments); },
        __wbg_subarray_002b94d5e13d1411: function(arg0, arg1, arg2) {
            const ret = arg0.subarray(arg1 >>> 0, arg2 >>> 0);
            return ret;
        },
        __wbg_subarray_054dd444c5222d66: function(arg0, arg1, arg2) {
            const ret = arg0.subarray(arg1 >>> 0, arg2 >>> 0);
            return ret;
        },
        __wbg_subarray_7c5c40a247c2bfd6: function(arg0, arg1, arg2) {
            const ret = arg0.subarray(arg1 >>> 0, arg2 >>> 0);
            return ret;
        },
        __wbg_subarray_8a56c92643c071e0: function(arg0, arg1, arg2) {
            const ret = arg0.subarray(arg1 >>> 0, arg2 >>> 0);
            return ret;
        },
        __wbg_subarray_945e4188b94230e0: function(arg0, arg1, arg2) {
            const ret = arg0.subarray(arg1 >>> 0, arg2 >>> 0);
            return ret;
        },
        __wbg_subarray_bc806d0bca615ffa: function(arg0, arg1, arg2) {
            const ret = arg0.subarray(arg1 >>> 0, arg2 >>> 0);
            return ret;
        },
        __wbg_submit_077c85cc28e36892: function(arg0, arg1, arg2) {
            arg0.submit(getArrayJsValueViewFromWasm0(arg1, arg2));
        },
        __wbg_then_c8a35d4ad59c6b8e: function(arg0, arg1) {
            const ret = arg0.then(arg1);
            return ret;
        },
        __wbg_then_c949d5a25a4e78f8: function(arg0, arg1, arg2) {
            const ret = arg0.then(arg1, arg2);
            return ret;
        },
        __wbg_then_e71170d78fcf8954: function(arg0, arg1) {
            const ret = arg0.then(arg1);
            return ret;
        },
        __wbg_unconfigure_835307f58dc68d80: function(arg0) {
            arg0.unconfigure();
        },
        __wbg_unmap_6a96b14c9ef5f7f5: function(arg0) {
            arg0.unmap();
        },
        __wbg_valueOf_02fd4d101b7553c7: function(arg0) {
            const ret = arg0.valueOf();
            return ret;
        },
        __wbg_width_3d0dce3d9892e35e: function(arg0) {
            const ret = arg0.width;
            return ret;
        },
        __wbg_writeBuffer_f4bb3f54adfe1330: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4, arg5, arg6) {
            arg0.writeBuffer(arg1, arg2, getArrayU8FromWasm0(arg3, arg4), arg5, arg6);
        }, arguments); },
        __wbg_writeTexture_30e592e8c061c3d9: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4, arg5) {
            arg0.writeTexture(arg1, getArrayU8FromWasm0(arg2, arg3), arg4, arg5);
        }, arguments); },
        __wbindgen_generic_0000000000000001: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [Externref], shim_idx: 1081, ret: Unit, inner_ret: Some(Unit) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___JsValue______true_);
            return ret;
        },
        __wbindgen_generic_0000000000000002: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [Externref], shim_idx: 1807, ret: Result(Unit), inner_ret: Some(Result(Unit)) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___JsValue__core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true_);
            return ret;
        },
        __wbindgen_generic_0000000000000003: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [NamedExternref("GPUDevice")], shim_idx: 1755, ret: Result(Unit), inner_ret: Some(Result(Unit)) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true_);
            return ret;
        },
        __wbindgen_generic_0000000000000004: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [NamedExternref("GPUDeviceLostInfo")], shim_idx: 1760, ret: Unit, inner_ret: Some(Unit) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuDeviceLostInfo__GpuDeviceLostInfo______true_);
            return ret;
        },
        __wbindgen_generic_0000000000000005: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [NamedExternref("GPUUncapturedErrorEvent")], shim_idx: 1760, ret: Unit, inner_ret: Some(Unit) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuDeviceLostInfo__GpuDeviceLostInfo______true__309);
            return ret;
        },
        __wbindgen_generic_0000000000000006: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [NamedExternref("any")], shim_idx: 1755, ret: Result(Unit), inner_ret: Some(Result(Unit)) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true__310);
            return ret;
        },
        __wbindgen_generic_0000000000000007: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [NamedExternref("undefined")], shim_idx: 1755, ret: Result(Unit), inner_ret: Some(Result(Unit)) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true__311);
            return ret;
        },
        __wbindgen_generic_0000000000000008: function(arg0) {
            // Cast intrinsic for `F64 -> Externref`.
            const ret = arg0;
            return ret;
        },
        __wbindgen_generic_0000000000000009: function(arg0, arg1) {
            // Cast intrinsic for `Ref(Slice(U8)) -> NamedExternref("Uint8Array")`.
            const ret = getArrayU8FromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_generic_000000000000000a: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_generic_000000000000000b: function(arg0, arg1) {
            var v0 = getArrayU8FromWasm0(arg0, arg1).slice();
            wasm.__wbindgen_free(arg0, arg1 * 1, 1);
            // Cast intrinsic for `Vector(U8) -> Externref`.
            const ret = v0;
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            const offset = table.grow(4);
            table.set(0, undefined);
            table.set(offset + 0, undefined);
            table.set(offset + 1, null);
            table.set(offset + 2, true);
            table.set(offset + 3, false);
        },
    };
    return {
        __proto__: null,
        "./figgy_bg.js": import0,
    };
}

function wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___JsValue______true_(arg0, arg1, arg2) {
    wasm.wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___JsValue______true_(arg0, arg1, arg2);
}

function wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuDeviceLostInfo__GpuDeviceLostInfo______true_(arg0, arg1, arg2) {
    wasm.wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuDeviceLostInfo__GpuDeviceLostInfo______true_(arg0, arg1, arg2);
}

function wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuDeviceLostInfo__GpuDeviceLostInfo______true__309(arg0, arg1, arg2) {
    wasm.wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuDeviceLostInfo__GpuDeviceLostInfo______true__309(arg0, arg1, arg2);
}

function wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___JsValue__core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true_(arg0, arg1, arg2) {
    const ret = wasm.wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___JsValue__core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true_(arg0, arg1, arg2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

function wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true_(arg0, arg1, arg2) {
    const ret = wasm.wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true_(arg0, arg1, arg2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

function wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true__310(arg0, arg1, arg2) {
    const ret = wasm.wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true__310(arg0, arg1, arg2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

function wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true__311(arg0, arg1, arg2) {
    const ret = wasm.wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___wasm_bindgen_54fefb75fc756602___sys__JsNullable_wgpu_385621373fd3597f___backend__webgpu__webgpu_sys__gen_GpuError__GpuError___core_608f92abc48d28da___result__Result_____wasm_bindgen_54fefb75fc756602___JsError___true__311(arg0, arg1, arg2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

function wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___js_sys_bd561c7fc2e002d3___Function_fn_wasm_bindgen_54fefb75fc756602___JsValue_____wasm_bindgen_54fefb75fc756602___sys__Undefined___js_sys_bd561c7fc2e002d3___Function_fn_wasm_bindgen_54fefb75fc756602___JsValue_____wasm_bindgen_54fefb75fc756602___sys__Undefined_______true_(arg0, arg1, arg2, arg3) {
    wasm.wasm_bindgen_54fefb75fc756602___convert__closures_____invoke___js_sys_bd561c7fc2e002d3___Function_fn_wasm_bindgen_54fefb75fc756602___JsValue_____wasm_bindgen_54fefb75fc756602___sys__Undefined___js_sys_bd561c7fc2e002d3___Function_fn_wasm_bindgen_54fefb75fc756602___JsValue_____wasm_bindgen_54fefb75fc756602___sys__Undefined_______true_(arg0, arg1, arg2, arg3);
}


const __wbindgen_enum_AxisPreset = ["BoxedInward", "BoxedOutward", "OpenOutward", "OpenInward", "Minimal", "Hidden", "Grotrian"];


const __wbindgen_enum_ColorCycle = ["Classic", "Vivid", "Balanced", "ColorblindSafe", "Monochrome", "Tableau10", "Set2", "Dark2", "Plotly", "HighContrast"];


const __wbindgen_enum_GpuAddressMode = ["clamp-to-edge", "repeat", "mirror-repeat"];


const __wbindgen_enum_GpuAutoLayoutMode = ["auto"];


const __wbindgen_enum_GpuBlendFactor = ["zero", "one", "src", "one-minus-src", "src-alpha", "one-minus-src-alpha", "dst", "one-minus-dst", "dst-alpha", "one-minus-dst-alpha", "src-alpha-saturated", "constant", "one-minus-constant", "src1", "one-minus-src1", "src1-alpha", "one-minus-src1-alpha"];


const __wbindgen_enum_GpuBlendOperation = ["add", "subtract", "reverse-subtract", "min", "max"];


const __wbindgen_enum_GpuBufferBindingType = ["uniform", "storage", "read-only-storage"];


const __wbindgen_enum_GpuCanvasAlphaMode = ["opaque", "premultiplied"];


const __wbindgen_enum_GpuCanvasToneMappingMode = ["standard", "extended"];


const __wbindgen_enum_GpuCompareFunction = ["never", "less", "equal", "less-equal", "greater", "not-equal", "greater-equal", "always"];


const __wbindgen_enum_GpuCullMode = ["none", "front", "back"];


const __wbindgen_enum_GpuDeviceLostReason = ["unknown", "destroyed"];


const __wbindgen_enum_GpuFilterMode = ["nearest", "linear"];


const __wbindgen_enum_GpuFrontFace = ["ccw", "cw"];


const __wbindgen_enum_GpuIndexFormat = ["uint16", "uint32"];


const __wbindgen_enum_GpuLoadOp = ["load", "clear"];


const __wbindgen_enum_GpuMipmapFilterMode = ["nearest", "linear"];


const __wbindgen_enum_GpuPowerPreference = ["low-power", "high-performance"];


const __wbindgen_enum_GpuPrimitiveTopology = ["point-list", "line-list", "line-strip", "triangle-list", "triangle-strip"];


const __wbindgen_enum_GpuSamplerBindingType = ["filtering", "non-filtering", "comparison"];


const __wbindgen_enum_GpuStencilOperation = ["keep", "zero", "replace", "invert", "increment-clamp", "decrement-clamp", "increment-wrap", "decrement-wrap"];


const __wbindgen_enum_GpuStorageTextureAccess = ["write-only", "read-only", "read-write"];


const __wbindgen_enum_GpuStoreOp = ["store", "discard"];


const __wbindgen_enum_GpuTextureAspect = ["all", "stencil-only", "depth-only"];


const __wbindgen_enum_GpuTextureDimension = ["1d", "2d", "3d"];


const __wbindgen_enum_GpuTextureFormat = ["r8unorm", "r8snorm", "r8uint", "r8sint", "r16unorm", "r16snorm", "r16uint", "r16sint", "r16float", "rg8unorm", "rg8snorm", "rg8uint", "rg8sint", "r32uint", "r32sint", "r32float", "rg16unorm", "rg16snorm", "rg16uint", "rg16sint", "rg16float", "rgba8unorm", "rgba8unorm-srgb", "rgba8snorm", "rgba8uint", "rgba8sint", "bgra8unorm", "bgra8unorm-srgb", "rgb9e5ufloat", "rgb10a2uint", "rgb10a2unorm", "rg11b10ufloat", "rg32uint", "rg32sint", "rg32float", "rgba16unorm", "rgba16snorm", "rgba16uint", "rgba16sint", "rgba16float", "rgba32uint", "rgba32sint", "rgba32float", "stencil8", "depth16unorm", "depth24plus", "depth24plus-stencil8", "depth32float", "depth32float-stencil8", "bc1-rgba-unorm", "bc1-rgba-unorm-srgb", "bc2-rgba-unorm", "bc2-rgba-unorm-srgb", "bc3-rgba-unorm", "bc3-rgba-unorm-srgb", "bc4-r-unorm", "bc4-r-snorm", "bc5-rg-unorm", "bc5-rg-snorm", "bc6h-rgb-ufloat", "bc6h-rgb-float", "bc7-rgba-unorm", "bc7-rgba-unorm-srgb", "etc2-rgb8unorm", "etc2-rgb8unorm-srgb", "etc2-rgb8a1unorm", "etc2-rgb8a1unorm-srgb", "etc2-rgba8unorm", "etc2-rgba8unorm-srgb", "eac-r11unorm", "eac-r11snorm", "eac-rg11unorm", "eac-rg11snorm", "astc-4x4-unorm", "astc-4x4-unorm-srgb", "astc-5x4-unorm", "astc-5x4-unorm-srgb", "astc-5x5-unorm", "astc-5x5-unorm-srgb", "astc-6x5-unorm", "astc-6x5-unorm-srgb", "astc-6x6-unorm", "astc-6x6-unorm-srgb", "astc-8x5-unorm", "astc-8x5-unorm-srgb", "astc-8x6-unorm", "astc-8x6-unorm-srgb", "astc-8x8-unorm", "astc-8x8-unorm-srgb", "astc-10x5-unorm", "astc-10x5-unorm-srgb", "astc-10x6-unorm", "astc-10x6-unorm-srgb", "astc-10x8-unorm", "astc-10x8-unorm-srgb", "astc-10x10-unorm", "astc-10x10-unorm-srgb", "astc-12x10-unorm", "astc-12x10-unorm-srgb", "astc-12x12-unorm", "astc-12x12-unorm-srgb"];


const __wbindgen_enum_GpuTextureSampleType = ["float", "unfilterable-float", "depth", "sint", "uint"];


const __wbindgen_enum_GpuTextureViewDimension = ["1d", "2d", "2d-array", "cube", "cube-array", "3d"];


const __wbindgen_enum_GpuVertexFormat = ["uint8", "uint8x2", "uint8x4", "sint8", "sint8x2", "sint8x4", "unorm8", "unorm8x2", "unorm8x4", "snorm8", "snorm8x2", "snorm8x4", "uint16", "uint16x2", "uint16x4", "sint16", "sint16x2", "sint16x4", "unorm16", "unorm16x2", "unorm16x4", "snorm16", "snorm16x2", "snorm16x4", "float16", "float16x2", "float16x4", "float32", "float32x2", "float32x3", "float32x4", "uint32", "uint32x2", "uint32x3", "uint32x4", "sint32", "sint32x2", "sint32x3", "sint32x4", "unorm10-10-10-2", "unorm8x4-bgra"];


const __wbindgen_enum_GpuVertexStepMode = ["vertex", "instance"];
const AutoStreamingRangeRequestResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_autostreamingrangerequestresult_free(ptr, 1));
const AutoStreamingRequestResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_autostreamingrequestresult_free(ptr, 1));
const ColumnTransactionFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_columntransaction_free(ptr, 1));
const ColumnUploadHandleFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_columnuploadhandle_free(ptr, 1));
const FiggyBoundedChartFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_figgyboundedchart_free(ptr, 1));
const FiggyChartFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_figgychart_free(ptr, 1));
const FiggyReadinessFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_figgyreadiness_free(ptr, 1));
const StreamingOperationHandleFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_streamingoperationhandle_free(ptr, 1));
const StreamingStepResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_streamingstepresult_free(ptr, 1));
const StreamingUsageResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_streamingusageresult_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function _assertClass(instance, klass) {
    if (!(instance instanceof klass)) {
        throw new Error(`expected instance of ${klass.name}`);
    }
}

const CLOSURE_DTORS = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(state => wasm.__wbindgen_destroy_closure(state.a, state.b));

function debugString(val) {
    // primitive types
    const type = typeof val;
    if (type == 'number' || type == 'boolean' || val == null) {
        return  `${val}`;
    }
    if (type == 'string') {
        return `"${val}"`;
    }
    if (type == 'symbol') {
        const description = val.description;
        if (description == null) {
            return 'Symbol';
        } else {
            return `Symbol(${description})`;
        }
    }
    if (type == 'function') {
        const name = val.name;
        if (typeof name == 'string' && name.length > 0) {
            return `Function(${name})`;
        } else {
            return 'Function';
        }
    }
    // objects
    if (Array.isArray(val)) {
        const length = val.length;
        let debug = '[';
        if (length > 0) {
            debug += debugString(val[0]);
        }
        for(let i = 1; i < length; i++) {
            debug += ', ' + debugString(val[i]);
        }
        debug += ']';
        return debug;
    }
    // Test for built-in
    const builtInMatches = /\[object ([^\]]+)\]/.exec(toString.call(val));
    let className;
    if (builtInMatches && builtInMatches.length > 1) {
        className = builtInMatches[1];
    } else {
        // Failed to match the standard '[object ClassName]'
        return toString.call(val);
    }
    if (className == 'Object') {
        // we're a user defined class or Object
        // JSON.stringify avoids problems with cycles, and is generally much
        // easier than looping through ownProperties of `val`.
        try {
            return 'Object(' + JSON.stringify(val) + ')';
        } catch (_) {
            return 'Object';
        }
    }
    // errors
    if (val instanceof Error) {
        return `${val.name}: ${val.message}\n${val.stack}`;
    }
    // TODO we could test for more things here, like `Set`s and `Map`s.
    return className;
}

function getArrayF32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayI16FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getInt16ArrayMemory0().subarray(ptr / 2, ptr / 2 + len);
}

function getArrayI32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getInt32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayJsValueFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getDataViewMemory0();
    const result = [];
    for (let i = ptr; i < ptr + 4 * len; i += 4) {
        result.push(wasm.__wbindgen_externrefs.get(mem.getUint32(i, true)));
    }
    wasm.__externref_drop_slice(ptr, len);
    return result;
}

function getArrayJsValueViewFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getDataViewMemory0();
    const result = [];
    for (let i = ptr; i < ptr + 4 * len; i += 4) {
        result.push(wasm.__wbindgen_externrefs.get(mem.getUint32(i, true)));
    }
    return result;
}

function getArrayU16FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint16ArrayMemory0().subarray(ptr / 2, ptr / 2 + len);
}

function getArrayU32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

let cachedFloat32ArrayMemory0 = null;
function getFloat32ArrayMemory0() {
    if (cachedFloat32ArrayMemory0 === null || cachedFloat32ArrayMemory0.byteLength === 0) {
        cachedFloat32ArrayMemory0 = new Float32Array(wasm.memory.buffer);
    }
    return cachedFloat32ArrayMemory0;
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

let cachedInt16ArrayMemory0 = null;
function getInt16ArrayMemory0() {
    if (cachedInt16ArrayMemory0 === null || cachedInt16ArrayMemory0.byteLength === 0) {
        cachedInt16ArrayMemory0 = new Int16Array(wasm.memory.buffer);
    }
    return cachedInt16ArrayMemory0;
}

let cachedInt32ArrayMemory0 = null;
function getInt32ArrayMemory0() {
    if (cachedInt32ArrayMemory0 === null || cachedInt32ArrayMemory0.byteLength === 0) {
        cachedInt32ArrayMemory0 = new Int32Array(wasm.memory.buffer);
    }
    return cachedInt32ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    return decodeText(ptr >>> 0, len);
}

let cachedUint16ArrayMemory0 = null;
function getUint16ArrayMemory0() {
    if (cachedUint16ArrayMemory0 === null || cachedUint16ArrayMemory0.byteLength === 0) {
        cachedUint16ArrayMemory0 = new Uint16Array(wasm.memory.buffer);
    }
    return cachedUint16ArrayMemory0;
}

let cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
    if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
        cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32ArrayMemory0;
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm.__wbindgen_exn_store(idx);
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function makeMutClosure(arg0, arg1, f) {
    const state = { a: arg0, b: arg1, cnt: 1 };
    const real = (...args) => {

        // First up with a closure we increment the internal reference
        // count. This ensures that the Rust closure environment won't
        // be deallocated while we're invoking it.
        state.cnt++;
        const a = state.a;
        state.a = 0;
        try {
            return f(a, state.b, ...args);
        } finally {
            state.a = a;
            real._wbg_cb_unref();
        }
    };
    real._wbg_cb_unref = () => {
        if (--state.cnt === 0) {
            wasm.__wbindgen_destroy_closure(state.a, state.b);
            state.a = 0;
            CLOSURE_DTORS.unregister(state);
        }
    };
    CLOSURE_DTORS.register(real, state, state);
    return real;
}

function passArray32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getUint32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayF32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getFloat32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayF64ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 8, 8) >>> 0;
    getFloat64ArrayMemory0().set(arg, ptr / 8);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayJsValueToWasm0(array, malloc) {
    const ptr = malloc(array.length * 4, 4) >>> 0;
    for (let i = 0; i < array.length; i++) {
        const add = addToExternrefTable0(array[i]);
        getDataViewMemory0().setUint32(ptr + 4 * i, add, true);
    }
    WASM_VECTOR_LEN = array.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(ptr, len) {
    numBytesDecoded += len;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
        cachedTextDecoder.decode();
        numBytesDecoded = len;
    }
    return cachedTextDecoder.decode(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedDataViewMemory0 = null;
    cachedFloat32ArrayMemory0 = null;
    cachedFloat64ArrayMemory0 = null;
    cachedInt16ArrayMemory0 = null;
    cachedInt32ArrayMemory0 = null;
    cachedUint16ArrayMemory0 = null;
    cachedUint32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;


    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('figgy_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
