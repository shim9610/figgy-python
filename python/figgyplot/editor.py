"""The same command dispatcher serves notebook and desktop transports."""
from __future__ import annotations

import json

from .figure import _display_texts


class EditorSession:
    def __init__(self, figure):
        self.figure = figure
        self.error = ""
        self.last_request = None
        self.handle = None
        self._drag_active = False
        self.image = b""
        self._image_revision = None

    def snapshot(self):
        fig = self.figure
        with fig._lock:
            settings = fig.get_settings()
            from ._codegen import editor_code_payload
            revision = fig.revision
            if revision != self._image_revision:
                try:
                    self.image = fig.to_png()
                    self._image_revision = revision
                except (RuntimeError, MemoryError) as exc:
                    self.error = f"render failed: {exc}"
            rect = settings["config"]["chart_area"]
            bounds = fig._selection_bounds(settings)
            return {"settings": settings, "revision": revision, "image_revision": self._image_revision, "selection": fig._selection,
                    "bounds": bounds, "handle": self.handle,
                    "width": rect["width"], "height": rect["height"],
                    "dpi": fig.dpi,
                    **editor_code_payload(settings,fig._default_config,fig.dpi),
                    "error": self.error, "last_request": self.last_request,
                    "edit_history": fig.edit_history,
                    "texts": _display_texts(settings)}

    def _finish_drag(self):
        fig = self.figure
        with fig._lock:
            if self._drag_active and fig._native is not None:
                fig._native.end_edit()
            self._drag_active = False
            self.handle = None

    def dispatch(self, message):
        fig = self.figure
        self.last_request = message.get("request_id")
        self.error = ""
        action = message.get("action")
        try:
            with fig._lock:
                if message.get("revision") != fig.revision:
                    raise ValueError("stale edit: refreshed the current Figure; retry the action")
                if action == "pick":
                    self._finish_drag()
                    x, y = float(message["x"]), float(message["y"])
                    if fig._selection is not None and fig.selection_bounds() is not None:
                        self.handle = fig._native.resize_handle(fig._selection, x, y)
                    if self.handle is None:
                        fig.select(x, y, edit_area=bool(message.get("edit_area")))
                    fig._native.begin_edit('Drag object')
                    self._drag_active = True
                elif action == "drag":
                    if message.get("target") != fig._selection or fig._selection is None:
                        raise ValueError("selection changed during drag")
                    if fig.selection_bounds() is not None:
                        fig.drag(fig._selection, message["dx"], message["dy"], handle=message.get("handle"))
                elif action == 'release':
                    self._finish_drag()
                elif action == "update":
                    fig.update(message["target"], **message["properties"])
                elif action == "select":
                    fig.select_object(message["target"])
                    self.handle = None
                elif action == "settings":
                    settings = json.loads(message["settings_json"]) if "settings_json" in message else message["settings"]
                    fig.apply_settings(settings, expected_revision=message["revision"])
                elif action == "fit":
                    fig.fit()
                elif action in ('undo', 'redo', 'reset_edits'):
                    getattr(fig, action)(expected_revision=message['revision'])
                else:
                    raise ValueError(f"unknown editor action: {action}")
        except (ValueError, RuntimeError, MemoryError, KeyError, TypeError, OverflowError) as exc:
            if action in ("pick", "drag", "release"):
                self._finish_drag()
            self.error = str(exc)
        return self.snapshot()
