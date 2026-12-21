import asyncio
import json
from pathlib import Path
import uuid

try:
    import anywidget
    import traitlets
except ImportError as exc:
    raise ImportError("Notebook editing requires: pip install 'figgyplot[notebook]'") from exc

from . import _document
from .editor import EditorSession
from .figure import _display_texts


# Ship static texts. Path-backed anywidget assets subscribe each widget to
# class-level file changes, keeping closed widgets and their Figures alive.
_EDITOR_CSS = Path(__file__).with_name("editor.css").read_text(encoding="utf-8")


def _calendar_origins(value, encode):
    """Carry timestamp i64 values across the JavaScript link as decimal text."""
    if isinstance(value, list):
        return [_calendar_origins(item, encode) for item in value]
    if not isinstance(value, dict):
        return value
    result = {key: _calendar_origins(item, encode) for key, item in value.items()}
    timestamp = result.get("Timestamp")
    if isinstance(timestamp, dict) and isinstance(timestamp.get("label"), dict):
        for mode in ("Relative", "Custom"):
            label = timestamp["label"].get(mode)
            if isinstance(label, dict):
                origin = label.get("origin")
                if encode and type(origin) is int:
                    label["origin"] = str(origin)
                elif not encode and isinstance(origin, str):
                    label["origin"] = int(origin, 10)
    return result


def _fit_edited_titles(before, after):
    from ._native import fitted_chart_title_margin

    old = before["chart_title"]
    title = after["chart_title"]
    if (title["top_margin"] == old["top_margin"]
            and (title["visible"] != old["visible"]
                 or any(title["text"].get(key) != old["text"].get(key)
                        for key in ("font", "font_size", "segments")))):
        title["top_margin"] = fitted_chart_title_margin(json.dumps(after, allow_nan=False))
    for prev, current in zip(before.get("subplots", ()), after.get("subplots", ())):
        _fit_edited_titles(prev["config"], current["config"])


class PNGFigureWidget(anywidget.AnyWidget):
    _esm = Path(__file__).with_name("editor.js").read_text(encoding="utf-8")
    _css = _EDITOR_CSS
    state = traitlets.Dict().tag(sync=True)
    image = traitlets.Bytes().tag(sync=True)

    def __init__(self, figure):
        self.figure = figure
        figure._ensure_edit_baseline()
        self._editor = EditorSession(figure)
        self._handling = False
        self._closed = False
        # Widget.__init__ opens the comm. The first view can render immediately.
        state = self._snapshot()
        super().__init__(state=state, image=self._editor.image)
        self.on_msg(self._command)

    def _snapshot(self):
        state = self._editor.snapshot()
        return dict(state, settings_json=json.dumps(state["settings"], indent=2))

    def refresh(self):
        if self._closed or self._handling:
            return
        with self.hold_sync():
            self.state = self._snapshot()
            self.image = self._editor.image

    def _command(self, widget, content, buffers):
        if self._closed:
            return
        self._handling = True
        try:
            state = self._editor.dispatch(content)
            with self.hold_sync():
                self.state = dict(state, settings_json=json.dumps(state["settings"], indent=2))
                self.image = self._editor.image
        finally:
            self._handling = False

    def close(self):
        if getattr(self, "_closed", True):
            return
        self._closed = True
        self._editor._finish_drag()
        self.figure._widgets.discard(self)
        super().close()
        self.image = self._editor.image = b""


class _AsyncSignal:
    """View notification whose waiters belong to their running loops.

    Python 3.8 asyncio.Event binds at construction, before a widget's async
    request loop may exist. Futures are instead created only when awaited.
    """
    def __init__(self):
        self._set = False
        self._waiters = set()

    @staticmethod
    def _resolve(future):
        if not future.done():
            future.set_result(None)

    def set(self):
        self._set = True
        for future in tuple(self._waiters):
            if not future.done():
                future.get_loop().call_soon_threadsafe(self._resolve, future)

    def clear(self):
        self._set = False

    async def wait(self):
        if self._set:
            return
        future = asyncio.get_running_loop().create_future()
        self._waiters.add(future)
        try:
            await future
        finally:
            self._waiters.discard(future)


class FigureWidget(anywidget.AnyWidget):
    """Browser WebGPU host. Comm carries assets, binary columns and settings only."""
    _esm = Path(__file__).with_name("webgpu.js").read_text(encoding="utf-8")
    _css = _EDITOR_CSS
    state = traitlets.Dict().tag(sync=True)
    manifest = traitlets.List().tag(sync=True)
    columns = traitlets.List(traitlets.Bytes()).tag(sync=True)
    wasm = traitlets.Bytes().tag(sync=True)
    wasm_js = traitlets.Unicode().tag(sync=True)
    pdf_js = traitlets.Unicode().tag(sync=True)
    status = traitlets.Unicode("initializing").tag(sync=True)
    browser_info = traitlets.Dict().tag(sync=True)
    _render_limits = traitlets.Dict().tag(sync=True)
    line_styles = traitlets.List(trait=traitlets.Unicode()).tag(sync=True)
    draw_styles = traitlets.Dict().tag(sync=True)
    theme_names = traitlets.List(trait=traitlets.Unicode()).tag(sync=True)
    auto_prepare = traitlets.Bool(True).tag(sync=True)
    renderer_fit_request = traitlets.Dict().tag(sync=True)
    review = traitlets.Dict().tag(sync=True)
    review_font_data = traitlets.Bytes().tag(sync=True)

    def __init__(self, figure, *, auto_prepare=True):
        self.figure = figure
        figure._ensure_edit_baseline()
        self._handling = False
        self._pending = {}
        self._clients = {}
        self._ready_event = _AsyncSignal()
        self._mounted_event = _AsyncSignal()
        self._closed = False
        manifest, buffers = figure._native.payload(seal=False)
        assets = Path(__file__).with_name("assets")
        from ._native import _LINE_STYLES, _RENDER_LIMITS_JSON, draw_style_specs_json
        pending_fit = figure._renderer_fit_request
        # Send the document with the binary buffers in comm_open. A later
        # refresh can race anywidget's initial render, leaving no settings.
        super().__init__(state=self._snapshot(), auto_prepare=auto_prepare, manifest=manifest, columns=buffers,
                         renderer_fit_request=pending_fit or {},
                         _render_limits=json.loads(_RENDER_LIMITS_JSON),
                         line_styles=list(_LINE_STYLES),
                         draw_styles=json.loads(draw_style_specs_json()),
                         theme_names=list(figure.theme_names()),
                         wasm=(assets / "figgy_bg.wasm").read_bytes(),
                         wasm_js=(assets / "figgy.js").read_text(encoding="utf-8"),
                         pdf_js=Path(__file__).with_name("pdf-lib.js").read_text(encoding="utf-8"))
        self.on_msg(self._command)

    def _set_renderer_fit_request(self, request):
        self.renderer_fit_request = request or {}

    def _refresh_payload(self, *, seal=False):
        with self.figure._lock:
            if not self.figure._native.sealed:
                with self.hold_sync():
                    self.manifest, self.columns = self.figure._native.payload(seal=seal)

    def _release_payload(self):
        # Widget traits own references independent of the Figure's snapshots.
        # Keep the Figure usable if display was canceled or retention is on.
        self.columns = []
        self.wasm = b""
        self.wasm_js = ""

    def _repr_mimebundle_(self, **kwargs):
        if not self._clients and not self._closed:
            # display(widget) can be followed immediately by await fig.sync()
            # before a replacement view sends its first mounted message.
            self.status = "initializing"
            self._mounted_event.clear()
            self._ready_event.clear()
        self._refresh_payload(seal=True)
        return super()._repr_mimebundle_(**kwargs)

    def _drop_client(self, client, error):
        """Fail requests sent to the departing view without disturbing peers."""
        if client not in self._clients and error is None:
            return
        self._clients.pop(client, None)
        for request_id, (future, _, target) in tuple(self._pending.items()):
            if target == client:
                self._pending.pop(request_id, None)
                if not future.done():
                    future.set_exception(RuntimeError(error or "Browser view disconnected during the request"))
        if not self._clients:
            self.status = error or "disconnected"
            self._mounted_event.set()
            self._ready_event.set()
        elif not any(self._clients.values()):
            self.status = "initializing"
            self._ready_event.clear()

    def _snapshot(self):
        from ._codegen import editor_code_payload
        from ._native import bounded_view_json, editor_catalog_json, object_outline_json

        settings = self.figure.get_settings()
        encoded = json.dumps(settings, allow_nan=False)
        catalog = json.loads(editor_catalog_json(encoded, compact=True))
        panel, _ = _document.active_layer_indices(settings["config"])
        config = _document._panel_at(settings, panel)
        dimensions = ("x", "y", "z", "height") if config.get("view_3d") else ("x", "y", "z")
        return {
            "settings": _calendar_origins(settings, encode=True),
            "revision": self.figure.revision,
            "dpi": self.figure.dpi,
            **editor_code_payload(settings, self.figure._default_config, self.figure.dpi),
            "edit_history": self.figure.edit_history,
            "property_catalog": catalog["objects"],
            "property_columns": catalog["columns"],
            "outline": json.loads(object_outline_json(encoded)),
            "bounded_view": json.loads(bounded_view_json(encoded)),
            "texts": _display_texts(settings),
            "log_bounds": {axis: self.figure._native.log_bounds(axis) for axis in dimensions},
        }

    def refresh(self):
        if not self._closed and not self._handling:
            with self.hold_sync():
                self._refresh_payload()
                self.state = self._snapshot()

    def _command(self, widget, content, buffers):
        if self._closed:
            return
        action = content.get("action")
        if action == 'review_image':
            try:
                session=getattr(self.figure,'_review_session',None)
                if session is None or not self.review.get('enabled') or session._figures.get(self.figure.id) is not self.figure:
                    raise RuntimeError('This Figure is not an active review view')
                if len(buffers) != 1:
                    raise ValueError('Expected one review image buffer')
                attachment=session.attach_image(self.figure.id,bytes(buffers[0]),name=content.get('name','Review image.png'))
                self.send(dict(action='review_image_result',request=content['request'],attachment=attachment))
            except Exception as exc:
                self.send(
                    dict(
                        action='review_image_result', request=content.get('request'), error=str(exc)
                    )
                )
        elif action == "review_comment":
            session = getattr(self.figure, '_review_session', None)
            if session is not None and self.review.get('enabled'):
                try:
                    if session._figures.get(self.figure.id) is not self.figure:
                        raise RuntimeError('Stale review view from a previous round')
                    session._set_comment_text(self.figure.id, content.get('comments', ''))
                    if 'target_comments' in content:
                        session._set_target_comments(self.figure.id, content['target_comments'])
                    if 'attachments' in content:
                        session._set_comment_images(self.figure.id, content['attachments'])
                except Exception as exc:
                    self.send(dict(action='review_result', error=str(exc)))
        elif action == "review_submit":
            try:
                session = getattr(self.figure, '_review_session', None)
                if session is None or not self.review.get('enabled'):
                    raise RuntimeError('This Figure is not in a review session')
                if session._figures.get(self.figure.id) is not self.figure:
                    raise RuntimeError('Stale review view from a previous round')
                # The browser submits only after its input queue and accepted
                # edit acknowledgements are drained. Verify that revision in the
                # common commit path; do not start another barrier inside a comm.
                session._set_target_comments(self.figure.id,content.get('target_comments',[]))
                session._set_comment_images(self.figure.id,content.get('attachments',[]))
                session._submit(self.figure.id, content['disposition'],
                    content.get('comments'), content['revision'], content.get('intent','revise'))
            except Exception as exc:
                self.send(dict(action='review_result',error=str(exc)))
        elif action == "mounted":
            self._refresh_payload(seal=True)
            if not self._clients:
                self.status = "initializing"
                self._ready_event.clear()
            self._clients.setdefault(content["client"], False)
            self._mounted_event.set()
        elif action == "ready":
            with self.figure._lock:
                if self._closed:
                    return
                self.figure._native.acknowledged()
                if not self.figure._native.retain:
                    with self.hold_sync():
                        self._release_payload()
                self.browser_info = content.get("info", {})
                self.status = "ready"
                self._clients[content.get("client")] = True
                self._ready_event.set()
        elif action in ("failed", "unmounted"):
            error = "WebGPU error: " + str(content.get("error")) if action == "failed" else None
            self._drop_client(content.get("client"), error)
        elif action in ('undo', 'redo', 'reset_edits', 'property', 'axis_edit', 'fit', 'layout', 'theme', 'settings'):
            error = ''
            try:
                if action=='property':
                    self.figure.edit_property(content['object_id'],content['property_id'],content['value'],expected_revision=content.get('revision'))
                elif action == 'axis_edit':
                    with self.figure._lock:
                        if content.get('revision') != self.figure.revision:
                            raise ValueError('stale edit: the Figure changed; refresh and retry')
                        state = self.figure._complete_axis_form(
                            self.figure.get_settings(), content['target'], content['layer'],
                            _calendar_origins(content['axis'], encode=False), content.get('automatic'),
                        )
                        self.figure.apply_settings(state, expected_revision=content['revision'])
                elif action == 'settings':
                    self.figure.apply_settings(_calendar_origins(content['settings'], encode=False),
                                               expected_revision=content.get('revision'))
                elif action in ('fit', 'layout', 'theme'):
                    with self.figure._lock:
                        if content.get('revision') != self.figure.revision:
                            raise ValueError('stale edit: the Figure changed; refresh and retry')
                        if action == 'theme':
                            self.figure.set_theme(content['name'])
                        else:
                            (self.figure.fit if action == 'fit' else self.figure.tight_layout)()
                else:
                    getattr(self.figure, action)(expected_revision=content.get('revision'))
            except (ValueError, RuntimeError) as exc:
                error = str(exc)
            self.refresh()
            self.send({'action':'history_result','operation':action,'object_id':content.get('object_id'),'client':content.get('client'),'state':self.state,'error':error})
        elif action == "edit":
            self._handling = True
            error = ""
            try:
                with self.figure._lock:
                    request = content.get("renderer_fit")
                    pending_fit = self.figure._renderer_fit_request
                    if request is not None and (pending_fit is None or request != pending_fit["id"]):
                        raise ValueError("stale edit: the renderer fit was replaced or canceled")
                    if content["revision"] != self.figure.revision:
                        raise ValueError("stale edit: the Figure changed; refresh and retry")
                    state = _calendar_origins(content["settings"], encode=False)
                    previous = self.figure.get_settings()
                    if not any(state.get(key) for key in ("radial", "categorical", "boxplot", "radar")):
                        _fit_edited_titles(previous["config"], state["config"])
                    self.figure.apply_settings(state, expected_revision=content["revision"])
                    if request is not None:
                        self.figure._native.join_renderer_fit_edit(pending_fit["base_revision"], pending_fit["revision"])
                        self.figure._set_renderer_fit_request(None)
            except Exception as exc:
                error = str(exc)
            finally:
                self._handling = False
            self.refresh()
            self.send({"action": "ack", "client": content.get("client"), "sequence": content["sequence"], "state": self.state, "error": error})
        elif action == "rejected":
            if content["revision"] == self.figure.revision:
                self.figure.apply_settings(_calendar_origins(content["settings"], encode=False), expected_revision=content["revision"])
            self.browser_info = dict(self.browser_info, settings_error=content["error"])
        elif action == "result":
            pending = self._pending.pop(content.get("id"), None)
            if pending is None:
                return
            future, expected_action, _ = pending
            if not future.done():
                if content.get("error"):
                    future.set_exception(RuntimeError(content["error"]))
                elif expected_action in ("prepare", "selection_details") and "result" not in content:
                    future.set_exception(RuntimeError(f"Browser {expected_action} returned no result"))
                elif expected_action in ("prepare", "selection_details"):
                    future.set_result(content["result"])
                elif expected_action == "export" and not buffers:
                    future.set_exception(RuntimeError("Browser export returned no binary buffer"))
                elif expected_action == "project_sources" and len(buffers) != 1:
                    future.set_exception(RuntimeError("Browser project readback requires one binary buffer"))
                else:
                    future.set_result(bytes(buffers[0]) if buffers else self.figure.get_settings())
        elif action == "stats":
            self.browser_info = content["info"]

    async def request(self, action, *, timeout, **kwargs):
        from .figure import _timeout
        timeout = _timeout(timeout)
        try:
            if action == "prepare":
                await asyncio.wait_for(self._mounted_event.wait(), timeout)
            elif self.status == "initializing":
                if not self.auto_prepare:
                    raise RuntimeError("Browser GPU is not prepared; await fig.prepare_async() first")
                await asyncio.wait_for(self._ready_event.wait(), timeout)
        except asyncio.TimeoutError:
            raise TimeoutError(f"Browser {action} initialization timed out after {timeout:g} seconds; display the widget in a WebGPU browser") from None
        if self._closed:
            raise RuntimeError("Figure widget closed")
        if self.status.startswith("WebGPU error"):
            raise RuntimeError(self.status)
        if not self._clients:
            raise RuntimeError(
                "No connected browser view. Display the widget again with retained data "
                "or rerun the cell that creates the figure."
            )
        ready = [client for client, initialized in self._clients.items() if initialized]
        client = ready[-1] if ready else next(reversed(self._clients))
        loop = asyncio.get_running_loop()
        id = uuid.uuid4().hex
        future = loop.create_future()
        self._pending[id] = (future, action, client)
        try:
            self.send({"action": action, "id": id, "client": client, **kwargs})
            return await asyncio.wait_for(future, timeout)
        except asyncio.TimeoutError:
            hint = ("Keep the view open and increase timeout= for large or high-resolution exports."
                    if action == "export" else "Check that the viewer is connected and prepared.")
            raise TimeoutError(f"Browser {action} timed out after {timeout:g} seconds. {hint}") from None
        finally:
            self._pending.pop(id, None)
            if not future.done():
                future.cancel()

    def close(self):
        if getattr(self, "_closed", True):
            return
        self._closed = True
        self._ready_event.set()
        self._mounted_event.set()
        for future, _, _ in self._pending.values():
            if not future.done():
                future.set_exception(RuntimeError("Figure widget closed"))
        self._pending.clear()
        self._clients.clear()
        self.figure._widgets.discard(self)
        super().close()
        # Close the comm before clearing traits so no final payload update is sent.
        self._release_payload()
        self.pdf_js = ""
        self.review_font_data = b""
        if "image_previews" in self.review:
            self.review = {key: value for key, value in self.review.items() if key != "image_previews"}
