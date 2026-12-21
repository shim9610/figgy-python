"""Default axis bands must leave a visible gap between Y titles and numbers."""
import json
import math

import figgyplot as figgy
import pytest


def test_default_title_tick_separation_and_native_notebook_layout_match():
    with figgy.Figure(backend="native") as native, figgy.Figure(backend="webgpu") as notebook:
        for figure in (native, notebook):
            ax = figure.axes[0]
            ax.plot([0, 1, 2], [0, 1, 2], id="signal")
            ax.set_ylabel("Amplitude", fontsize=11)
            ax.set_xlabel("Time (s)", fontsize=11)
            ax.set_xlim(0, 2)
            ax.set_ylim(-0.15, 2.5)
        assert native.get_settings()["config"] == notebook.get_settings()["config"]
        title = json.loads(native._native.bounds_json("axis_title_left"))["rect"]
        data = json.loads(native._native.bounds_json("data_area"))["rect"]
        image = native.render_rgba()
        band = image[int(data[1])+10:int(data[1]+data[3])-10, :int(data[0]), :3]
        ink_columns = (band.max(axis=2) < 80).any(axis=0)
        separator = math.ceil(title[0] + title[2])
        # A clear vertical separator follows the title; numeric tick glyphs
        # must still exist to its right. The previous compact margins overlap.
        assert not ink_columns[separator:separator+4].any()
        assert ink_columns[separator+4:int(data[0])-8].any()


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_tight_layout_preserves_explicit_padding_on_a_fitted_chart(backend):
    with figgy.Figure(backend=backend, dpi=72) as figure:
        figure.axes[0].boxplot([[1, 2, 3], [2, 4, 5]])
        figure.tight_layout()
        before = figure.get_settings()["config"]
        assert before["layout_state"] == "fitted"
        figure.tight_layout(pad=1)
        after = figure.get_settings()["config"]
        for side in ("bottom_x", "top_x", "left_y", "right_y"):
            assert after[side]["out_margin"] == pytest.approx(before[side]["out_margin"] + 12)


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_fitted_subplot_tracks_long_bar_labels_next_to_fixed_panel(backend):
    with figgy.Figure(backend=backend, grid=[["a", "b"]], figsize=(13, 5), dpi=100) as fig:
        left, right = (fig.subplots[name].axes for name in ("a", "b"))
        left.barh(["A", "B"], [1, 2])
        left.chart.set_plot_bounds((70, 45, 300, 200))
        right.barh(["A", "B"], [2, 3])
        right.chart.set_plot_bounds()

        def panel():
            return fig.get_settings()["config"]["subplots"][0]["config"]

        def margins():
            root = fig.get_settings()["config"]
            return [root[side]["out_margin"] for side in ("bottom_x", "top_x", "left_y", "right_y")]

        fixed = margins()
        short = panel()
        category = next(iter(right.chart.get_categories()))
        right.chart.set_category_label(category, "Yearly production")
        edited = panel()
        assert edited["left_y"]["out_margin"] > short["left_y"]["out_margin"]
        assert margins() == fixed
        fig.undo()
        assert panel() == short
        fig.redo()
        assert panel() == edited

        right.barh(["Yearly production per region"], [4])
        added = panel()
        assert added["left_y"]["out_margin"] > edited["left_y"]["out_margin"]
        assert added["chart_area"] == short["chart_area"]
        assert margins() == fixed
        fig.tight_layout()
        assert panel()["left_y"]["out_margin"] == added["left_y"]["out_margin"]


def test_dragging_a_fitted_subplot_keeps_the_new_position():
    with figgy.Figure(backend="native", grid=[["a", "b"]], figsize=(13, 5), dpi=100) as fig:
        right = fig.subplots["b"].axes
        right.barh(["A", "B"], [1, 2])
        right.chart.set_plot_bounds()

        def panel():
            return fig.get_settings()["config"]["subplots"][0]["config"]

        before = panel()
        assert fig.drag("subplot_0:data_area", 10, 0)
        after = panel()
        assert after.get("layout_state", "fixed") == "fixed"
        assert after["left_y"]["out_margin"] == pytest.approx(before["left_y"]["out_margin"] + 10)
        fig.undo()
        assert panel() == before
        fig.redo()
        assert panel() == after
        right.chart.set_category_label("category_0", "Production per region")
        assert panel()["left_y"]["out_margin"] == after["left_y"]["out_margin"]


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("owner", ["a", "b"])
def test_explicit_axis_and_title_margins_override_fitting(backend, owner):
    with figgy.Figure(backend=backend, grid=[["a", "b"]], dpi=100) as fig:
        ax = fig.subplots[owner].axes
        ax.barh(["A", "B"], [1, 2])
        ax.set_title("Production")
        ax.chart.set_plot_bounds()
        fitted = fig.get_settings()
        revision = fig.revision
        with pytest.raises(ValueError, match="axis margin must be nonnegative"):
            ax.yaxis.set_layout_margin(-1)
        assert fig.revision == revision and fig.get_settings() == fitted
        ax.yaxis.set_layout_margin(72)
        assert ax._config(fig.get_settings())["left_y"]["out_margin"] == pytest.approx(100)
        fig.undo()
        assert fig.get_settings() == fitted
        ax.title.set_layout_height(36)
        ax.chart.set_category_label("category_0", "Updated")
        cfg = ax._config(fig.get_settings())
        assert cfg.get("layout_state", "fixed") == "fixed"
        assert cfg["chart_title"]["top_margin"] == pytest.approx(50)
