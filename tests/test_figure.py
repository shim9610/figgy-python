import copy
import io
import json

import numpy as np
from PIL import Image
import pytest

import figgyplot as figgy
from figgyplot.editor import EditorSession


@pytest.fixture
def plot():
    fig, ax = figgy.subplots(figsize=(6, 4), dpi=100, pool_bytes=8 * 1024**2)
    yield fig, ax
    fig.close()


def test_numpy_uploads_are_reused_and_source_mutations_do_not_change_chart(plot):
    fig, ax = plot
    x = np.linspace(0, 10, 500, dtype=np.float32)
    y = np.sin(x)
    artist, = ax.plot(x, y)
    before = fig.render_rgba().copy()
    y[:] = 1000
    assert np.array_equal(before, fig.render_rgba())
    artist.set_color("red")
    assert not np.array_equal(before, fig.render_rgba())
    assert fig.info["column_uploads"] == 2


def test_exported_python_replays_layout_and_style(plot):
    fig, ax = plot
    x = np.linspace(0, 10, 300)
    artist, = ax.plot(x, np.sin(x), id="signal", label="Signal")
    ax.set_title("Edited title", color="purple")
    ax.legend()
    assert fig.drag("chart_title", 12.5, -2)
    artist.set_linewidth(3)
    state = fig.get_settings()
    image = fig.render_rgba().copy()
    code = fig.to_code("restored", mode='exact')
    with figgy.Figure(figsize=(6, 4), dpi=100, pool_bytes=8 * 1024**2) as restored:
        restored.axes[0].plot(x, np.sin(x), id="signal", label="Signal")
        exec(code, {"restored": restored})
        assert restored.get_settings() == state
        assert np.array_equal(image, restored.render_rgba())


def test_explicit_prepare_reuses_resident_data_and_preserves_document(plot):
    fig, ax = plot
    ax.plot(np.arange(64, dtype=np.float32), id="signal")
    settings, revision = fig.get_settings(), fig.revision
    before = fig.info
    report = fig.prepare()
    assert report["ready"] and report["backend"] == "native"
    assert report["elapsed_ms"] > 0 and report["stages"]
    assert report["persistent_cache_supported"] is False
    assert fig.info["preparation"] == report
    assert fig.info["column_uploads"] == before["column_uploads"] == 2
    assert fig.info["rgba_readbacks"] == before["rgba_readbacks"] + 1
    assert fig.info["png_encodes"] == before["png_encodes"] == 0
    assert fig.get_settings() == settings and fig.revision == revision
    second = fig.prepare()
    assert second["ready"] and fig.info["column_uploads"] == 2
    assert fig.info["rgba_readbacks"] == before["rgba_readbacks"] + 2
    fig.close()
    with pytest.raises(RuntimeError, match="closed"):
        fig.prepare()


def test_bad_settings_and_stale_editor_commands_are_atomic(plot):
    fig, ax = plot
    ax.plot([0, 1, 2], [0, 1, 0])
    before = fig.get_settings()
    revision = fig.revision
    invalid = copy.deepcopy(before)
    invalid["config"]["bottom_x"]["min"] = invalid["config"]["bottom_x"]["max"]
    with pytest.raises(ValueError): fig.apply_settings(invalid)
    unknown = copy.deepcopy(before)
    unknown["config"]["typo"] = True
    with pytest.raises(ValueError, match="unknown"): fig.apply_settings(unknown)
    assert fig.get_settings() == before and fig.revision == revision
    editor = EditorSession(fig)
    state = editor.dispatch({"action": "update", "target": "chart_title", "properties": {"text": "bad"}, "revision": revision - 1, "request_id": 1})
    assert "stale" in state["error"]
    assert fig.get_settings() == before


def test_noncontiguous_input_and_png_scale(plot):
    fig, ax = plot
    x = np.linspace(0, 10, 1000)[::2]
    ax.plot(x, np.sin(x))
    output = io.BytesIO()
    fig.savefig(output, scale=2)
    image = Image.open(io.BytesIO(output.getvalue()))
    assert image.size == (1200, 800)
    pixels = np.array(image)
    assert np.any(pixels[100:-100, 100:-100, :3] < 100)


def test_heatmap_orientation_and_series_selection(plot):
    fig, ax = plot
    ax.imshow(np.array([[0., 0., 0.], [1., 1., 1.]]), origin="lower", id="image")
    fig.render_rgba()
    cfg = fig.get_settings()["config"]
    assert cfg["colorbar"]["axis"]["min"] == 0
    assert cfg["left_y"]["inverted"] is False
    # Heatmap cells are picked by the renderer, not inferred in Python.
    bounds = json_bounds(fig, "data_area")
    x, y, w, h = bounds["rect"]
    assert fig.select(x + w / 2, y + h / 2) == "image"


def json_bounds(fig, target):
    import json
    return json.loads(fig._native.bounds_json(target))


def test_widget_command_updates_native_state_and_png(plot):
    fig, ax = plot
    ax.scatter([0, 1, 2], [0, 1, 0], id="points")
    widget = fig.widget(backend="png")
    before = widget.image
    widget._command(widget, {"action": "update", "target": "points", "properties": {"color": "red"}, "revision": fig.revision, "request_id": 3}, [])
    assert widget.state["last_request"] == 3
    assert widget.state["error"] == ""
    assert widget.image != before
    assert fig.get_settings()["series"][0]["render_type"]["Scatter"]["scatter"]["point_color"]["r"] == 1
    widget.close()


@pytest.mark.parametrize("backend,view", [("native", "png"), ("webgpu", "webgpu")])
def test_widget_opens_with_the_first_complete_snapshot(monkeypatch, backend, view):
    """The frontend may start before any follow-up trait updates arrive."""
    from figgyplot.widget import FigureWidget, PNGFigureWidget

    cls = PNGFigureWidget if view == "png" else FigureWidget
    original_open = cls.open
    opened = []

    def capture_open(widget):
        opened.append(widget.get_state())
        return original_open(widget)

    monkeypatch.setattr(cls, "open", capture_open)
    with figgy.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        ax.plot([0, 1], [2, 1], id="signal")
        widget = fig.widget(backend=view)
        initial, = opened
        assert initial["state"]["settings"]["series"][0]["series_id"] == "signal"
        assert initial["state"] == widget.state
        if view == "png":
            assert initial["image"].startswith(b"\x89PNG")
        else:
            assert initial["columns"] and initial["manifest"]
        ax.set_title("Updated")
        assert initial["state"]["settings"] != widget.state["settings"]


@pytest.mark.parametrize("backend,view", [("native", "png"), ("webgpu", "webgpu")])
def test_closed_widgets_do_not_keep_figures_alive(backend, view):
    import gc
    import weakref

    def make_and_close():
        fig, ax = figgy.subplots(backend=backend)
        with fig:
            ax.plot([1, 2], [2, 1])
            widget = fig.widget(backend=view)
            return weakref.ref(fig), weakref.ref(widget)

    figure_ref, widget_ref = make_and_close()
    gc.collect()
    assert widget_ref() is None
    assert figure_ref() is None


def test_invalid_arrays_do_not_leak_columns(plot):
    fig, ax = plot
    for y in ([np.nan, np.nan], ["a", "b"]):
        with pytest.raises(ValueError): ax.plot([0, 1], y)
    assert fig.info["columns"] == 0
    with pytest.raises(ValueError): ax.plot([0, 1], [0, 1], linewidth=-1)
    ax.plot([0, 1], [0, 1])
    fig.close()
    with pytest.raises(RuntimeError, match="closed"): fig.render_rgba()


def test_resident_pool_grows_without_changing_modes():
    with figgy.Figure(pool_bytes=4096) as fig:
        fig.axes[0].plot(np.arange(4000, dtype=np.float64))
        assert fig.info["pool_capacity_bytes"] > 4096
        assert fig.info["allocation_mode"] == "resident"
        assert fig.render_rgba().shape == (600, 960, 4)


def test_log_axes_render_and_pick_in_native_coordinates(plot):
    fig, ax = plot
    ax.scatter([1, 10, 100], [1, 10, 100], s=100, id="samples")
    ax.set_xlim(.5, 200)
    ax.set_ylim(.5, 200)
    linear = fig.render_rgba().copy()
    ax.set_xscale("log")
    ax.set_yscale("log")
    assert ax.get_xscale() == ax.get_yscale() == "log"
    assert not np.array_equal(linear, fig.render_rgba())
    x, y, w, h = json_bounds(fig, "data_area")["rect"]
    assert fig.select(x + w / 2, y + h / 2) == "samples"
    assert fig.info["column_uploads"] == 2
    ax.set_xscale("linear")
    ax.set_yscale("linear")
    assert ax.get_xscale() == ax.get_yscale() == "linear"


@pytest.mark.parametrize("focused", ["a", "b", "c"])
def test_native_pick_routes_data_and_decorations_across_panels(monkeypatch, focused):
    monkeypatch.setenv("FIGGY_PROFILE_HOST", "1")
    with figgy.Figure(backend="native", grid=[["a", "b", "c"]], figsize=(12, 5)) as fig:
        for name in "abc":
            ax = fig.subplots[name].axes
            ax.scatter([.25, .75], [.5, .5], id="dots_" + name)
            ax.set_xlim(0, 1)
            ax.set_ylim(0, 1)
            ax.set_title("Panel " + name)
        fig.configure(config={"layout_state": "fitted"})
        areas, titles = {}, {}
        for name in "abc":
            fig.subplots[name].axes.activate()
            areas[name] = json_bounds(fig, "data_area")["rect"]
            titles[name] = json_bounds(fig, "chart_title")["rect"]
        fig.subplots[focused].axes.activate()
        fig.render_rgba()
        before = fig.get_settings()
        uploads = fig.info["column_uploads"]
        # A grid export does not prepare a registered view. The first pick
        # can do that once. Changing panels and rows must reuse that work.
        for name in ("b", "a", "c", "c", "b", "a"):
            x, y, w, h = areas[name]
            for index, x_fraction in enumerate((.25, .75)):
                assert fig.select(x + w * x_fraction, y + h / 2) == "dots_" + name
                row = fig.selection_details()
                assert (row["series_id"], row["index"]) == ("dots_" + name, index)
            assert fig.select(x + w / 2, y + h / 3) is None
            assert fig.selection_details() is None
        assert fig.get_settings() == before
        assert fig.info["column_uploads"] == uploads
        assert fig.info["host_work"].get("native_pick_prepare", {}).get("count", 0) <= 1
        x, y, w, h = areas[focused]
        prefixes = {"a": "", "b": "subplot_0:", "c": "subplot_1:"}
        assert fig.select(x + w / 4, y + h / 2, edit_area=True) == prefixes[focused] + "data_area"
        for name in ("c", "a", "b"):
            x, y, w, h = titles[name]
            title = prefixes[name] + "chart_title"
            assert fig.select(x + w / 2, y + h / 2) == title
            assert fig.selection_bounds()["rect"] == pytest.approx(titles[name])
            assert fig.drag(title, 8, 0)
            assert fig.selection_bounds()["rect"][0] == pytest.approx(x + 8)
            fig.undo()
            assert json_bounds(fig, title)["rect"] == pytest.approx(titles[name])


def test_native_pick_preserves_matrix_and_twin_axis_identities():
    with figgy.Figure(backend="native", grid=[["a", "b"]], figsize=(11, 4)) as fig:
        image, points = fig.axes
        image.imshow(np.arange(9).reshape((3, 3)), origin="lower", id="matrix")
        ix, iy, iw, ih = json_bounds(fig, "data_area")["rect"]
        points.scatter([.25, .75], [.5, .5], id="samples")
        twin = points.twinx(id="counts")
        twin.scatter([.5], [4], id="total")
        points.set_xlim(0, 1)
        points.set_ylim(0, 1)
        twin.set_ylim(0, 8)
        x, y, w, h = json_bounds(fig, "data_area")["rect"]
        fig.render_rgba()
        for axes in (image, points, twin):
            axes.activate()
            before = fig.get_settings()["config"].get("active_layer", "Base")
            assert fig.select(ix + iw / 2, iy + ih / 2) == "matrix"
            assert fig.selection_details()["value"] == 4
            assert fig.select(x + w / 2, y + h / 2) == "total"
            assert fig.selection_details()["y"] == 4
            assert fig.select(x + w * .75, y + h / 2) == "samples"
            assert fig.selection_details()["index"] == 1
            assert fig.get_settings()["config"].get("active_layer", "Base") == before


def test_native_pick_keeps_redo_and_skips_document_edits(monkeypatch):
    monkeypatch.setenv("FIGGY_PROFILE_HOST", "1")
    with figgy.Figure(backend="native") as fig:
        ax = fig.axes[0]
        ax.scatter([.25, .75], [.5, .5], id="dots")
        ax.set_xlim(0, 1)
        ax.set_ylim(0, 1)
        ax.set_title("Pending edit")
        fig.undo()
        before = fig.get_settings()
        history = fig.edit_history
        revision = fig.revision
        assert history["can_redo"]
        fig.render_rgba()
        x, y, w, h = json_bounds(fig, "data_area")["rect"]
        work = fig.info["host_work"]
        for index in (0, 1, 0, 1):
            assert fig.select(x + w * (.25 + index / 2), y + h / 2) == "dots"
            assert fig.selection_details()["index"] == index
        assert fig.select(x + .75 * w, y + h / 2) == "dots"
        assert fig.revision == revision + 4
        assert fig.select(-100, -100) is None
        assert fig.revision == revision + 5
        assert fig.get_settings() == before
        assert fig.edit_history == history
        after = fig.info["host_work"]
        assert after.get("commit_config") == work.get("commit_config")
        assert after.get("native_pick_prepare") == work.get("native_pick_prepare")
        fig.redo()
        assert ax.get_title() == "Pending edit"


def test_native_pick_reuses_preparation_until_document_changes(monkeypatch):
    monkeypatch.setenv("FIGGY_PROFILE_HOST", "1")
    with figgy.Figure(backend="native") as fig:
        ax = fig.axes[0]
        ax.plot([0, .25, .5, .75, 1], [0] * 5, id="signal")
        ax.set_xlim(0, 1)
        ax.set_ylim(-2, 2)

        def pick(x=.5, y=0):
            left, top, width, height = json_bounds(fig, "data_area")["rect"]
            low, high = ax.get_ylim()
            return fig.select(left + x * width, top + (high - y) / (high - low) * height)

        def preparations():
            return fig.info["host_work"].get("native_pick_prepare", {}).get("count", 0)

        fig.render_rgba()
        assert pick() == "signal"
        assert pick(x=.75) == "signal"  # Commit a different selected row.
        assert pick(y=1) is None
        assert pick() == "signal"
        assert preparations() == 0

        ax.set_ylim(-1, 3)
        assert pick(y=1) is None  # The previous mask was at this pixel.
        assert pick() == "signal"
        assert preparations() == 1

        ax.plot([0, .5, 1], [1, 1, 1], id="added")
        ax.set_xlim(0, 1)
        ax.set_ylim(-1, 3)
        assert pick(y=1) == "added"
        assert preparations() == 2

        # An invalid fit rolls back a series after the renderer added it.
        temporary = dict(fig.get_settings()["series"][1], series_id="temporary")
        with pytest.raises(ValueError, match="range must be finite and increasing"):
            fig._native.add_series_fitted(json.dumps(temporary), None, [0, 1, 3, -1])
        assert [s["series_id"] for s in fig.get_settings()["series"]] == ["signal", "added"]
        assert pick(y=1) == "added"
        assert preparations() == 3

        fig.set_size_inches(6, 3)
        assert pick() == "signal"
        assert preparations() == 4
        fig.render_rgba(scale=2)
        assert pick(y=1) == "added"
        assert preparations() == 4


def _padded_log_limits(low, high):
    factor = (high / low) ** .05
    return low / factor, high * factor


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("values,limits", [
    ([-10, 0, 2, 20], _padded_log_limits(2, 20)),
    ([-10, 0, 2, 2], (.2, 20)),
    ([-10, -2, 0, 0], (1, 10)),
])
def test_log_axes_accept_nonpositive_samples_without_changing_data(backend, values, limits):
    source = np.asarray(values, dtype=np.float32)
    original = source.copy()
    with figgy.figure(backend=backend) as fig:
        ax = fig.axes[0]
        ax.scatter(source, source, id="noisy")
        series, info = fig.get_settings()["series"], fig.info
        # Both dimensions cross zero before the user chooses logarithmic display.
        ax.set_xlim(-10, 30)
        ax.set_ylim(-10, 30)
        ax.set_xscale("log")
        ax.set_yscale("log")
        for key in ("bottom_x", "top_x", "left_y", "right_y"):
            axis = fig.get_settings()["config"][key]
            assert axis["scale"] == "Logarithmic"
            assert (axis["min"], axis["max"]) == pytest.approx(limits)
        assert fig.get_settings()["series"] == series
        assert fig.info["columns"] == info["columns"] == 2
        np.testing.assert_array_equal(source, original)
        if backend == "native":
            assert fig.info["column_uploads"] == info["column_uploads"] == 2
            assert fig.render_rgba().shape == (600, 960, 4)


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("dimension", ["x", "y"])
def test_log_axes_fit_positive_errorbar_endpoints_with_nonpositive_centers(backend, dimension):
    centers = np.array([-1., -2.])
    errors = np.array([101., 202.])
    other = np.array([1., 2.])
    x, y = (centers, other) if dimension == "x" else (other, centers)
    with figgy.figure(backend=backend) as fig:
        ax = fig.axes[0]
        ax.errorbar(x, y, **{dimension + "err": errors}, id="uncertain")
        getattr(ax, "set_" + dimension + "lim")(-250, 250)
        before, info = fig.get_settings(), fig.info
        if backend == "webgpu":
            widget = fig.widget()
            assert widget.state["log_bounds"][dimension] == pytest.approx(_padded_log_limits(100, 200))
            widget._command(widget, {"action": "ready", "info": {"column_uploads": info["columns"]}}, [])
            assert widget.columns == [] and fig._native.columns == {}
        getattr(ax, "set_" + dimension + "scale")("log")
        keys = ("bottom_x", "top_x") if dimension == "x" else ("left_y", "right_y")
        for key in keys:
            axis = fig.get_settings()["config"][key]
            assert axis["scale"] == "Logarithmic"
            # The positive endpoints are center + error, not the error magnitudes.
            assert (axis["min"], axis["max"]) == pytest.approx(_padded_log_limits(100, 200))
        assert fig.get_settings()["series"] == before["series"]
        assert fig.info["columns"] == info["columns"]
        if backend == "native":
            assert fig.info["column_uploads"] == info["column_uploads"]
        else:
            assert widget.state["log_bounds"][dimension] == pytest.approx(_padded_log_limits(100, 200))
        np.testing.assert_array_equal(centers, [-1., -2.])
        np.testing.assert_array_equal(errors, [101., 202.])
        # Removing whiskers through SSOT must also remove their cached extent.
        state = copy.deepcopy(before)
        style = next(iter(state["series"][0]["render_type"].values()))
        state["series"][0]["render_type"] = {"Scatter": {"scatter": style["scatter"]}}
        fig.apply_settings(state)
        getattr(ax, "set_" + dimension + "scale")("log")
        for key in keys:
            axis = fig.get_settings()["config"][key]
            assert (axis["min"], axis["max"]) == pytest.approx((1, 10))
        # Replaying the original settings must recover the matching endpoints
        # even when the kernel has already released all source snapshots.
        fig.apply_settings(before)
        getattr(ax, "set_" + dimension + "scale")("log")
        for key in keys:
            axis = fig.get_settings()["config"][key]
            assert (axis["min"], axis["max"]) == pytest.approx(_padded_log_limits(100, 200))
        np.testing.assert_array_equal(other, [1., 2.])


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_log_axes_preserve_explicit_positive_limits_and_reject_unknown_scale(backend):
    with figgy.figure(backend=backend) as fig:
        ax = fig.axes[0]
        ax.plot([-1, 0, 1, 100], [-1, 0, 1, 100])
        ax.set_xlim(.5, 500)
        ax.set_ylim(.25, 250)
        ax.set_xscale("log")
        ax.set_yscale("log")
        config = fig.get_settings()["config"]
        assert (config["bottom_x"]["min"], config["bottom_x"]["max"]) == (.5, 500)
        assert (config["left_y"]["min"], config["left_y"]["max"]) == (.25, 250)
        before, revision = fig.get_settings(), fig.revision
        with pytest.raises(ValueError, match="scale must"):
            ax.set_xscale("symlog")
        assert fig.get_settings() == before and fig.revision == revision


def test_device_limit_error_preserves_existing_plot(plot):
    fig, ax = plot
    ax.plot([0, 1, 2], [0, 1, 0])
    before = fig.render_rgba().copy()
    limit = fig.info["adapter"]["maximum_column_pool_bytes"]
    # Avoid a hardware-specific multi-GB test; software Vulkan's 128 MiB
    # binding ceiling gives a bounded, real allocation failure here.
    if limit > 128 * 1024**2:
        pytest.skip("device binding limit too large for bounded CI failure test")
    oversized = np.zeros(limit // 8 + 1, dtype=np.float32)
    with pytest.raises(MemoryError, match="requested_gpu_bytes=.*adapter_column_pool_limit_bytes="):
        ax.plot(oversized)
    assert fig.info["columns"] == 2
    assert np.array_equal(before, fig.render_rgba())


def test_complete_xy_fits_reuse_column_statistics_but_errors_and_gaps_reduce(monkeypatch):
    monkeypatch.setenv("FIGGY_PROFILE_HOST", "1")
    with figgy.Figure(backend="native") as fig:
        ax = fig.axes[0]
        x = np.array([-10, 0, 0.125, 10], dtype=np.float64)
        line, = ax.plot(x, x, label="Signal")
        ax.scatter(x.astype(np.float32), x)
        ax.set_xscale("log")
        assert ax.get_xlim() == pytest.approx(_padded_log_limits(0.125, 10))
        assert fig.artist(line.id) is line
        assert "native_fit_reduction" not in fig.info["host_work"]
        ax.set_xscale("linear")
        ax.errorbar([1, 2], [0, 5], yerr=[3, 20])
        assert fig.info["host_work"]["native_fit_reduction"]["count"] == 1
        assert ax.get_ylim()[1] >= 25
        assert ax.get_ylim()[0] <= -15
    with figgy.Figure(backend="native") as fig:
        fig.axes[0].plot([0, 1, 2, 3], [1, 2, np.nan, 500])
        assert fig.info["host_work"]["native_fit_reduction"]["count"] == 1
        assert fig.axes[0].get_ylim()[1] < 3


def test_native_error_bounds_survive_style_range_and_unrelated_series_edits(monkeypatch):
    monkeypatch.setenv("FIGGY_PROFILE_HOST", "1")
    with figgy.Figure(backend="native") as fig:
        ax = fig.axes[0]
        error = ax.errorbar([1, 2, 3], [2, 5, 10], yerr=[[1, 7, 1], [0, 2, 10]])
        error.set_errorbar_style(color="C2", width=2, capsize=1, capthick=1)
        ax.set_ylim(-100, 100)
        fig.fit(padding=0)
        assert ax.get_ylim() == pytest.approx([-2, 20])
        ax.plot([2., 4.], [1., 4.])
        fig.fit(padding=0.1)
        assert ax.get_xlim() == pytest.approx([0.7, 4.3])
        assert ax.get_ylim() == pytest.approx([-4.2, 22.2])
        ax.set_yscale("log")
        assert ax.get_ylim() == pytest.approx(_padded_log_limits(1, 20))
        assert fig.info["host_work"]["native_fit_reduction"]["count"] == 1


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_adding_markers_invalidates_segment_bounds_for_isolated_points(backend, monkeypatch):
    monkeypatch.setenv("FIGGY_PROFILE_HOST", "1")
    with figgy.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        line, = ax.plot([0, 1, 2, 3], [1, 2, np.nan, 500])
        if backend == "webgpu":
            fig._native.acknowledged()
        fig.fit(padding=0)
        assert ax.get_ylim() == pytest.approx([1, 2])
        original = fig.get_settings()
        line.set_marker("o")
        fig.fit(padding=0)
        assert ax.get_ylim() == pytest.approx([1, 500])
        fig.apply_settings(original)
        fig.fit(padding=0)
        assert ax.get_ylim() == pytest.approx([1, 2])
        if backend == "native":
            assert fig.info["host_work"]["native_fit_reduction"]["count"] == 3


def test_off_canvas_pick_clears_selection_without_preparing_an_edited_chart(monkeypatch):
    monkeypatch.setenv("FIGGY_PROFILE_HOST", "1")
    with figgy.Figure(backend="native") as fig:
        ax = fig.axes[0]
        ax.plot([0, .5, 1], [0, 0, 0], id="signal")
        ax.set_xlim(0, 1)
        ax.set_ylim(-1, 1)
        assert fig.select(-100, -100) is None
        assert "native_pick_prepare" not in fig.info["host_work"]
        fig.render_rgba()
        x, y, w, h = json_bounds(fig, "data_area")["rect"]
        assert fig.select(x + w / 2, y + h / 2) == "signal"
        assert fig.get_settings()["config"]["picked_data"]
        assert fig.select(10000, 10000) is None
        assert not fig.get_settings()["config"].get("picked_data")
        assert "native_pick_prepare" not in fig.info["host_work"]
        assert fig.select(x + w / 2, y + h / 2) == "signal"
        assert "native_pick_prepare" not in fig.info["host_work"]


@pytest.mark.parametrize("dtype", [np.float32, np.float64])
def test_notebook_complete_pairs_can_fit_without_reading_the_transfer_copy(monkeypatch, dtype):
    def unexpected_read(*args):
        pytest.fail("Complete XY bounds should come from column registration")

    with figgy.Figure(backend="webgpu") as fig:
        ax = fig.axes[0]
        x = np.asarray([-2, 0, 0.125, 8], dtype=dtype)
        with monkeypatch.context() as patch:
            patch.setattr(fig._native, "_label_column", unexpected_read)
            ax.plot(x, x, id="complete")
        fig._native.acknowledged()
        fig.fit(padding=0)
        assert ax.get_xlim() == pytest.approx([-2, 8])
        ax.set_yscale("log")
        assert ax.get_ylim() == pytest.approx(_padded_log_limits(0.125, 8))


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("gap", [False, True])
def test_errorbar_fit_keeps_only_drawable_centers_and_finite_endpoints(backend, gap):
    with figgy.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        x = np.array([1, 2, np.nan if gap else 3, 4], dtype=np.float32)
        y = np.array([2, 4, 100, 6], dtype=np.float64)
        # A missing Y endpoint suppresses that whole Y bar, not its X bar
        # or its center. Neither invisible 99 may change the fitted range.
        ax.errorbar(
            x, y, xerr=[0, 7, 0, 0],
            yerr=[[1, np.nan, 1, 99], [0.5, 99, 2, np.nan]], fmt="o",
        )
        if backend == "webgpu":
            fig._native.acknowledged()
        fig.fit(padding=0)
        assert ax.get_xlim() == pytest.approx([-5, 9])
        assert ax.get_ylim() == pytest.approx([1, 6 if gap else 102])


@pytest.mark.parametrize("bounded", [False, True])
def test_invalid_pointer_cannot_clear_the_previous_selection(bounded):
    with figgy.Figure(backend="native") as fig:
        ax = fig.axes[0]
        if bounded:
            ax.pie([1, 2, 3])
            ax.set_title("Selected")
            fig.select_object("chart_title")
            selection = fig.selection_bounds()
        else:
            ax.plot([0, 1], [0, 0], id="signal")
            ax.set_xlim(0, 1)
            ax.set_ylim(-1, 1)
            fig.render_rgba()
            x, y, w, h = json_bounds(fig, "data_area")["rect"]
            assert fig.select(x + w / 2, y + h / 2) == "signal"
            selection = fig.selection_details()
        assert selection
        before = fig.get_settings(), fig.revision
        for x, y in ((np.nan, 0), (0, np.inf), (-np.inf, 0), (0, 1e100)):
            for edit_area in (True, False):
                with pytest.raises(ValueError, match="coordinates must be finite"):
                    fig.select(x, y, edit_area=edit_area)
        assert (fig.get_settings(), fig.revision) == before
        assert (fig.selection_bounds() if bounded else fig.selection_details()) == selection


@pytest.mark.parametrize("radial", [False, True])
def test_editor_tracks_annotation_identity_through_deletion(radial):
    with figgy.Figure(backend="native") as fig:
        ax = fig.axes[0]
        if radial:
            ax.pie([1, 2, 3])
        else:
            ax.plot([1, 2], [1, 2], id="signal")
        ax.set_title("Title")
        a, b, _ = [
            ax.text(x, 0.4, name, id=name, coords="ratio")
            for x, name in zip([0.25, 0.5, 0.75], "ABC")
        ]
        b.select()
        fig.select_object("annotation_1" if radial else "annotation:B")
        editor = EditorSession(fig)
        before = editor.snapshot()
        assert before["bounds"]
        with pytest.raises(ValueError, match="unknown|no longer exists"):
            fig.select_object("annotation_999" if radial else "annotation:missing")
        assert fig.selection_bounds() == before["bounds"]
        assert fig.revision == before["revision"]

        with pytest.raises(RuntimeError, match="rollback"):
            with fig.batch_update():
                a.remove()
                raise RuntimeError("rollback")
        assert editor.snapshot()["selection"] == before["selection"]
        a.remove()
        after = editor.snapshot()
        assert after["selection"] == ("annotation_0" if radial else "annotation:B")
        assert after["bounds"] == before["bounds"]
        # A delayed drag must never move C, which has inherited B's index.
        stale = editor.dispatch(dict(action="drag", revision=before["revision"],
                                     target=before["selection"], dx=10, dy=0))
        assert "stale edit" in stale["error"]
        assert stale["settings"] == after["settings"]
        b.remove()
        cleared = editor.snapshot()
        assert cleared["selection"] is None and cleared["bounds"] is None
        fig.select_object("chart_title")
        ax.set_title("")
        cleared = editor.snapshot()
        assert cleared["selection"] is None and cleared["bounds"] is None


def test_editor_resizes_radial_data_area_using_its_own_handles():
    with figgy.Figure(backend="native") as fig:
        ax = fig.axes[0]
        ax.pie([1, 2, 3])
        ax.text(0.5, 0.5, "Note", coords="ratio", id="note")
        fig.select_object("annotation_0")
        editor = EditorSession(fig)

        def send(action, **values):
            state = editor.dispatch(dict(action=action, revision=fig.revision, **values))
            assert not state["error"]
            return state

        # Pressing outside a non-resizable annotation should pick the new target.
        assert send("pick", x=2, y=2, edit_area=True)["handle"] is None
        send("release")
        start = send("select", target="data_area")
        box = start["bounds"]
        x, y, w, h = box["handles"][0]
        picked = send("pick", x=x + w/2, y=y + h/2, edit_area=True)
        assert picked["handle"] == "NW"
        send("drag", target="data_area", handle=picked["handle"], dx=10, dy=12)
        final = send("release")["bounds"]["rect"]
        x, y, w, h = box["rect"]
        assert final == pytest.approx([x+10, y+12, w-10, h-12], abs=1)
        fig.undo()
        assert json_bounds(fig, "data_area")["rect"] == pytest.approx(box["rect"])


def test_png_editor_does_not_leave_gestures_open_on_error_or_close(plot):
    fig, ax = plot
    ax.set_title("Initial")
    widget = fig.widget(backend="png")

    def send(action, **values):
        widget._command(widget, {"action": action, "revision": fig.revision, **values}, [])
        return widget.state

    invalid = send("pick", x=float("nan"), y=2)
    assert "finite" in invalid["error"]
    assert not fig.edit_history["gesture_active"]
    send("pick", x=2, y=2)
    assert fig.edit_history["gesture_active"]
    stale = send("release", revision=fig.revision - 1)
    assert "stale" in stale["error"]
    assert not fig.edit_history["gesture_active"]
    send("pick", x=2, y=2)
    assert fig.edit_history["gesture_active"]
    widget.close()
    assert not widget.image and not widget._editor.image
    send("pick", x=2, y=2)
    widget.refresh()
    assert not fig.edit_history["gesture_active"]
    assert not widget.image
    ax.set_title("After close")
    fig.undo()
    assert ax.get_title() == "Initial"


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_fit_validates_before_activation_and_does_not_resubmit_active_panel(backend, monkeypatch):
    with figgy.Figure(backend=backend, grid=[["a", "b"]]) as fig:
        left, right = fig.axes
        left.plot([1, 2], [1, 2])
        right.plot([3, 4], [5, 7])
        left.activate()
        before = fig.get_settings(), fig.revision, fig.edit_history
        for padding in (-1, np.nan, np.inf):
            with pytest.raises(ValueError, match="padding"):
                right.fit(padding)
            assert (fig.get_settings(), fig.revision, fig.edit_history) == before

        left_range = left.get_xlim()
        assert right.fit(0) is right
        assert left.get_xlim() == left_range
        assert right.get_ylim() == pytest.approx((5, 7))
        assert fig.get_settings()["config"]["active_layer"] == {"Subplot": 0}
        fig.fit(0)
        widget = fig.widget(backend="png") if backend == "native" else fig.widget()
        base = fig.revision
        reads = []
        read = fig.get_settings

        def snapshot():
            reads.append(True)
            return read()

        def unexpected(*args, **kwargs):
            pytest.fail("unchanged fit must not resubmit settings or refresh an editor")

        monkeypatch.setattr(fig, "get_settings", snapshot)
        monkeypatch.setattr(fig, "apply_settings", unexpected)
        monkeypatch.setattr(widget, "refresh", unexpected)
        for op in (right.activate, lambda: right.fit(0), lambda: fig.fit(0)):
            reads.clear()
            op()
            assert len(reads) == 1
            assert fig.revision == base
