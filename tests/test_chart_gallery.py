"""Keep the executable chart guide in sync with the public plotting methods."""

from io import BytesIO
from pathlib import Path
import re
import runpy

import pytest

import figgyplot as fg
import figgyplot.pyplot as plt
from figgyplot.mcp import CHART_METHODS


ROOT = Path(__file__).resolve().parents[1]
GUIDE = runpy.run_path(str(ROOT / "scripts" / "update_chart_gallery.py"))
EXAMPLE = runpy.run_path(str(GUIDE["RECIPES"]))


def test_gallery_covers_all_plotting_methods_and_links_to_current_source():
    assert set(EXAMPLE["RECIPES"]) == set(CHART_METHODS)
    guide = GUIDE["GUIDE"].read_text(encoding="utf-8")
    _, generated = guide.split(GUIDE["MARKER"] + "\n")
    assert generated == GUIDE["tables"](EXAMPLE["GROUPS"])
    for filename in ("CHART_TYPES.md", "RENDERER_019.md"):
        manual = (ROOT / "docs" / filename).read_text(encoding="utf-8")
        assert set(CHART_METHODS) <= set(re.findall(r"`(\w+)`", manual)), filename
    directory = ROOT / "docs" / "images" / "charts"
    assert {p.stem for p in directory.glob("*.png")} == set(CHART_METHODS)
    for path in directory.glob("*.png"):
        with path.open("rb") as image:
            assert image.read(16) == b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR", path


@pytest.mark.parametrize("name", CHART_METHODS)
def test_gallery_recipe_builds_an_editable_document(name):
    with EXAMPLE["make_figure"](name, backend="webgpu") as fig:
        assert callable(getattr(plt, name))
        assert callable(getattr(fig.axes[0], name))
        state = fig.get_settings()
        assert state["series"] or state.get("radial")
        project = BytesIO()
        fig.save_project(project)
    project.seek(0)
    with fg.load_project(project, backend="webgpu") as restored:
        assert restored.get_settings() == state
        restored.axes[0].set_title("Edited after reopening")
        assert restored.axes[0].get_title() == "Edited after reopening"
