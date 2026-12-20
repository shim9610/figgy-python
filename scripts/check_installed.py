"""Installed-wheel smoke check without requiring a kernel GPU or display."""
from concurrent.futures import ThreadPoolExecutor
import importlib.metadata
from io import BytesIO
import json
from pathlib import Path
import sys

import numpy as np
from pypdf import PdfReader, PdfWriter

import figgyplot
from figgyplot._export_size import physical_size
from figgyplot._native import NativeFigure
from check_assets import check_assets


def check_pdf_page_size():
    # Exercise the installed pypdf version without a display or a GPU.
    writer = PdfWriter()
    writer.add_blank_page(375, 225)
    raw = BytesIO()
    writer.write(raw)
    page = PdfReader(BytesIO(physical_size(raw.getvalue(), "pdf", 100))).pages[0]
    for name in ("mediabox", "cropbox", "bleedbox", "trimbox", "artbox"):
        bounds = tuple(map(float, getattr(page, name)))
        assert bounds == (0, 0, 360, 216), (name, bounds)


def check_style_isolation():
    # Free-threaded interpreters can inherit the creating thread's context.
    def has_style():
        with figgyplot.Figure(backend="webgpu") as fig:
            return fig.style_defaults is not None

    with figgyplot.style_context("dashboard.operations"), ThreadPoolExecutor(1) as pool:
        assert has_style()
        assert not pool.submit(has_style).result()


def main():
    root = Path(figgyplot.__file__).resolve().parent
    assert root.name == "figgyplot"
    assert NativeFigure.__module__ == "figgyplot._native"
    assert figgyplot.__version__ == importlib.metadata.version("figgyplot")
    assets = root / "assets"
    assert (assets / "figgy_bg.wasm").read_bytes()[:4] == b"\x00asm"
    assert (root / "webgpu.js").is_file()
    check_assets(assets)
    check_pdf_page_size()
    check_style_isolation()
    with figgyplot.Figure(backend="webgpu") as fig:
        fig.axes[0].plot(np.arange(8, dtype=np.float32), id="signal")
        fig.axes[0].set_title("Installed figgyplot")
        widget = fig.widget(auto_prepare=False)
        assert widget.wasm and widget.wasm_js and widget.columns
    print(json.dumps({"package": str(root), "version": figgyplot.__version__,
                      "python": sys.version.split()[0], "numpy": np.__version__,
                      "gil_enabled": getattr(sys, "_is_gil_enabled", lambda: True)(),
                      "packaged_wasm_bytes": (assets / "figgy_bg.wasm").stat().st_size}))


if __name__ == "__main__":
    main()
