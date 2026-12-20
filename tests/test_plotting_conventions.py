"""Matplotlib idioms must survive style defaults, validation and replay."""

import asyncio
import copy
import io

import numpy as np
import pytest
from PIL import Image

import figgyplot as fg
import figgyplot.pyplot as plt


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("chart", ["imshow", "contour", "contourf", "scatter", "standalone"])
def test_configure_reset_retains_only_scales_required_by_the_data(backend, chart):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        if chart == "standalone":
            ax.add_colorbar()
        elif chart == "scatter":
            ax.scatter([0, 1], [1, 0], c=[2, 3])
            ax.clear_colorbar()
        else:
            getattr(ax, chart)(np.array([[1., 2.], [3., 4.]]))
        ax.set_title("Old title")
        before = fig.get_settings()
        assert before["config"].get("colorbar") is not None
        # This is the opening call of 0.3.0 style exports.
        fig.configure(reset=True)
        after = fig.get_settings()
        assert not ax.get_title()
        assert after["series"] == before["series"]
        if chart == "standalone":
            assert after["config"].get("colorbar") is None
        else:
            assert after["config"]["colorbar"] == before["config"]["colorbar"]


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_pyplot_resolves_active_panel_and_colorbar_from_the_document(backend):
    plt.close("all")
    with pytest.raises(ValueError, match="current figure"):
        plt.colorbar()
    assert not plt._figures
    with plt.figure(backend=backend) as fig:
        first = plt.subplot(2, 1, 1)
        image = plt.imshow(np.arange(4).reshape(2, 2))
        second = plt.subplot(2, 1, 2)
        assert plt.gca() is second
        plt.plot([1, 2, 3])
        with pytest.raises(ValueError, match="scalar-mapped"):
            plt.colorbar()
        points = plt.scatter([0, 1], [1, 2], c=[1, 2])
        plt.plot([2, 1])
        assert plt.colorbar(label="Speed").mappable is points
        assert plt.colorbar(ax=first).mappable is image
        first.activate()
        assert plt.gca() is first
        assert plt.colorbar().mappable is image
        assert plt.subplot(2, 1, 2) is second
        assert plt.gca() is second
        with pytest.raises(ValueError, match="current grid"):
            plt.subplot(1, 2, 1)
        with pytest.raises(ValueError, match="one-based"):
            plt.subplot(2, 1, 0)
        assert len(fig.axes) == 2
        with plt.figure(backend=backend):
            with pytest.raises(ValueError, match="current figure"):
                plt.colorbar(ax=second)
        assert plt.gca() is second
        fig.place(second.id, slot="main")
        assert plt.subplot(2, 1, 1) is second


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_subplot_indices_accept_numpy_integers_and_validate_before_allocation(backend):
    plt.close("all")
    for invalid in (True, np.bool_(True), 1.0, 0):
        with pytest.raises(ValueError, match="positive integers"):
            plt.subplots(invalid, 1, backend=backend)
        with pytest.raises(ValueError, match="one-based"):
            plt.subplot(1, 1, invalid)
    assert not plt._figures
    fig, (first, second) = plt.subplots(np.int32(1), np.uint64(2), backend=backend, sharex="none")
    with fig:
        assert plt.subplot(np.int16(1), np.uint8(2), np.int64(2)) is second
        assert plt.subplot(1, 2, np.uint64(1)) is first
        original = second.get_xlim()
        first.set_xlim(10, 20)
        assert second.get_xlim() == original
    with pytest.raises(ValueError, match="grid panels"):
        plt.subplots(np.uint64(2**63), 2, backend=backend)
    assert not plt._figures


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_pyplot_limits_are_read_only_and_check_tick_count_before_allocation(backend):
    with plt.figure(backend=backend) as fig:
        plt.plot([1, 2, 3])
        plt.xlim(0, 1)
        plt.ylim(4, 1)
        plt.xticks([0, 0.5, 1])
        plt.yticks([1, 2, 3, 4])
        before, revision = fig.get_settings(), fig.revision
        assert plt.xlim() == (0, 1)
        assert plt.ylim() == (4, 1)
        with pytest.raises(NotImplementedError, match="cover the view"):
            plt.xticks([0, 1e-15])
        for ticks in (1, [1], [[1], [2]]):
            with pytest.raises(ValueError, match="ticks"):
                plt.yticks(ticks)
        assert (fig.get_settings(), fig.revision) == (before, revision)
    with pytest.raises(AttributeError, match="use_style"):
        _ = plt.style
    with pytest.raises(AttributeError, match="style_context"):
        _ = plt.rcParams


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize(
    "name,scales",
    [
        ("semilogx", ("log", "linear")),
        ("semilogy", ("linear", "log")),
        ("loglog", ("log", "log")),
    ],
)
def test_log_helpers_fit_and_style_in_one_add(backend, name, scales):
    with plt.figure(backend=backend, style="paper", dpi=144) as fig:
        ax = plt.gca()
        revision = fig.revision
        (line,) = getattr(plt, name)(
            [1, 2, 10], [3, 4, 100], "rs--", lw=3, ms=9, alpha=0.25
        )
        assert fig.revision == revision + 1
        assert (ax.get_xscale(), ax.get_yscale()) == scales
        assert line.get_color() == pytest.approx((1, 0, 0, 0.25))
        assert line.get_linewidth() == pytest.approx(3)
        assert line.get_linestyle() == "--"
        assert line.get_marker() == "s"
        assert line.get_markersize() == pytest.approx(9)
        assert ax.get_xlim()[0] <= 1 < 10 <= ax.get_xlim()[1]
        assert ax.get_ylim()[0] <= 3 < 100 <= ax.get_ylim()[1]
        before = fig.get_settings()
        with pytest.raises(ValueError, match="duplicate"):
            plt.loglog([1, 2], [3, 4], id=line.id)
        assert fig.get_settings() == before
        assert fig.info["columns"] == 2


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_log_fit_includes_a_single_distinct_positive_value(backend):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        ax.loglog([-4, 0, 1000], [-1, 0, 0.001], "o-")
        for padding in (0, 0.05):
            fig.fit(padding=padding)
            assert 0 < ax.get_xlim()[0] < 1000 < ax.get_xlim()[1]
            assert 0 < ax.get_ylim()[0] < 0.001 < ax.get_ylim()[1]
        ax.set_xscale("linear")
        fig.fit(padding=0)
        assert ax.get_xlim() == pytest.approx((-4, 1000))


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_explicit_aliases_and_opacity_take_priority_over_style(backend):
    with fg.Figure(backend=backend, style="paper", dpi=144) as fig:
        ax = fig.axes[0]
        for method in (ax.plot, ax.step):
            method([1, 2], [3, 4], c="red", lw=4, ms=9, ls="--", marker="s", alpha=0.25)
            body = fig.get_settings()["series"][-1]["render_type"]["ScatterLine"]
            assert body["line"]["line_color"] == dict(r=1, g=0, b=0, a=0.25)
            assert body["line"]["line_style"] == "Dash"
            assert body["line"]["line_width"] == pytest.approx(8)
            assert body["scatter"]["point_color"] == body["line"]["line_color"]
            assert body["scatter"]["point_size"] == pytest.approx(9)
        ax.scatter([1, 2], [3, 4], c="red", alpha=0.25)
        points = fig.get_settings()["series"][-1]["render_type"]["Scatter"]["scatter"]
        assert points["point_color"] == dict(r=1, g=0, b=0, a=0.25)
        ax.plot([1, 2], "C2o")
        ax.plot([1, 2], marker="o", ls="none", color="C2")
        a, b = fig.get_settings()["series"][-2:]
        assert a["render_type"]["Scatter"] == b["render_type"]["Scatter"]


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_errorbar_formats_and_reference_line_labels_are_editable(backend):
    with fg.Figure(backend=backend, style="paper", dpi=144) as fig:
        ax = fig.axes[0]
        for fmt in ("o", "rs--", "none"):
            ax.errorbar([1, 2], [2, 4], fmt=fmt, yerr=0.2, alpha=0.25)
        dots, connected, errors = [
            next(iter(s["render_type"].values())) for s in fig.get_settings()["series"]
        ]
        assert "line" not in dots and dots["scatter"]["point_size"] > 0
        assert connected["line"]["line_style"] == "Dash"
        assert connected["scatter"]["point_shape"] == "SquareFilled"
        assert connected["err_style"]["error_bar_color"] == dict(r=1, g=0, b=0, a=0.25)
        assert "line" not in errors and errors["scatter"]["point_size"] == 0
        ax.axhline(2, linestyle=":", label="Threshold")
        revision = fig.revision
        mark = ax.axvline(
            1.5,
            color="red",
            ls="--",
            alpha=0.25,
            linewidth=2,
            label="Start",
            id="event",
        )
        assert fig.revision == revision + 1

        def reference():
            return fig.get_settings()["config"]["annotations"]["items"][-1]["kind"][
                "ReferenceLine"
            ]

        assert reference()["style"] == dict(
            color=dict(r=1, g=0, b=0, a=0.25), width=4, style="Dash"
        )
        assert "".join(s["text"] for s in reference()["label"]["segments"]) == "Start"
        mark.set_label(None)
        assert reference()["label"] is None
        fig.undo()
        assert reference()["label"] is not None
        assert "event" in fig.to_code()


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_invalid_formats_fail_before_mutation(backend):
    with fg.Figure(backend=backend, style="paper") as fig:
        ax = fig.axes[0]
        before, revision = fig.get_settings(), fig.revision
        with pytest.raises(ValueError, match="format"):
            ax.errorbar([1], [2], yerr=0.2, fmt="rr--")
        with pytest.raises(ValueError, match="alpha"):
            ax.errorbar([1], [2], yerr=0.2, alpha=np.inf)
        with pytest.raises(ValueError, match="nonnegative"):
            ax.scatter([1], [2], s=-1)
        with pytest.raises(TypeError, match="ls or linestyle"):
            ax.axhline(ls="--", linestyle=":")
        with pytest.raises(ValueError, match="linestyle"):
            ax.axvline(ls="wrong")
        with pytest.raises(ValueError, match="alpha"):
            ax.axvline(alpha=np.nan)
        assert (fig.get_settings(), fig.revision) == (before, revision)
        assert fig.info["columns"] == 0


@pytest.mark.parametrize("chart", ["line", "pie"])
def test_native_transparent_export_preserves_state_and_subsequent_background(chart):
    from pypdf import PdfReader
    from xml.etree.ElementTree import fromstring

    with fg.Figure(backend="native", figsize=(5, 4), dpi=100) as fig:
        ax = fig.axes[0]
        if chart == "pie":
            ax.pie([1, 2, 3])
        else:
            ax.errorbar([1, 2, 3], [2, 3, 2], yerr=0.1, fmt="o--")
            ax.axhline(2.5, ls="--", alpha=0.5, label="Threshold")
        fig.set_facecolor("red")
        before = (fig.get_settings(), fig.revision, fig.edit_history)
        stream = io.BytesIO()
        with pytest.warns(UserWarning, match="keeps the full page"):
            fig.savefig(stream, dpi=200, transparent=True, bbox_inches="tight")
        png = Image.open(stream).convert("RGBA")
        assert png.size == (1000, 800)
        assert png.getpixel((0, 0))[3] == 0
        assert png.getchannel("A").getbbox() is not None
        svg = io.StringIO()
        asyncio.run(fig.savefig_async(svg, format="svg", transparent=True))
        root = fromstring(svg.getvalue())
        assert (root.get("width"), root.get("height")) == ("360pt", "288pt")
        binary = io.BytesIO()
        fig.savefig(binary, format="svg", transparent=True)
        assert fromstring(binary.getvalue()).tag.endswith("}svg")
        binary = io.BytesIO()
        fig.savefig(binary, format="pdf", transparent=True)
        assert tuple(map(float, PdfReader(binary).pages[0].mediabox)) == pytest.approx(
            [0, 0, 360, 288]
        )
        assert (fig.get_settings(), fig.revision, fig.edit_history) == before
        assert Image.open(io.BytesIO(fig.to_png())).getpixel((0, 0)) == (255, 0, 0, 255)


def test_savefig_reports_binary_stream_and_option_errors_for_sync_and_async():
    with fg.Figure(backend="native") as fig:
        fig.axes[0].plot([1, 3, 2])
        for fmt in ("png", "pdf"):
            with pytest.raises(TypeError, match="binary stream"):
                fig.savefig(io.StringIO(), format=fmt)
            with pytest.raises(TypeError, match="binary stream"):
                asyncio.run(fig.savefig_async(io.StringIO(), format=fmt))
        with pytest.raises(TypeError, match="boolean"):
            fig.savefig(io.BytesIO(), transparent="yes")
        with pytest.raises(ValueError, match="bbox_inches"):
            asyncio.run(fig.savefig_async(io.BytesIO(), bbox_inches="trim"))
        with pytest.raises(ValueError, match="dpi or scale"):
            fig.savefig(io.BytesIO(), dpi=100, scale=2)
        with pytest.raises(ValueError, match="positive and finite"):
            asyncio.run(fig.savefig_async(io.BytesIO(), scale=np.nan))


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_logarithmic_subplot_propagates_to_shared_owner_only(backend):
    fig, (left, right) = fg.subplots(1, 2, backend=backend, sharex=True)
    with fig:
        left.plot([1, 10], [1, 2])
        right.loglog([100, 1000], [1, 100])
        assert left.get_xscale() == right.get_xscale() == "log"
        assert left.get_yscale() == "linear"
        assert right.get_yscale() == "log"
        assert left.get_xlim() == right.get_xlim()
        assert 0 < left.get_xlim()[0] <= 1 < 1000 <= left.get_xlim()[1]


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_rejected_violin_does_not_change_fit_when_id_is_reused(backend):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        before = fig.get_settings()
        with pytest.raises(ValueError, match="width"):
            ax.violinplot([200, 210, 220], widths=-1, id="retry")
        assert fig.get_settings() == before
        assert fig.info["columns"] == 0
        ax.stairs([1, 2, 3], [10, 11, 12, 13], id="retry")
        fig.fit(padding=0)
        assert ax.get_xlim() == pytest.approx((10, 13))
        assert ax.get_ylim() == pytest.approx((0, 3))


def test_failed_notebook_formatting_discards_only_uncommitted_bounds(monkeypatch):
    def reject(*args):
        raise ValueError("rejected label format")

    with fg.Figure(backend="webgpu") as fig:
        ax = fig.axes[0]
        ax.errorbar([11, 12], [1, 2], yerr=5, id="keep")
        before = fig.get_settings(), fig._native.payload(seal=False)
        with monkeypatch.context() as patch:
            patch.setattr(fig._native, "_label_column", reject)
            with pytest.raises(ValueError, match="rejected label format"):
                ax.violinplot([200, 210, 220], id="retry")
        assert (fig.get_settings(), fig._native.payload(seal=False)) == before
        ax.stairs([1, 2, 3], [10, 11, 12, 13], id="retry")
        fig.fit(padding=0)
        assert ax.get_xlim() == pytest.approx((10, 13))
        assert ax.get_ylim() == pytest.approx((-4, 7))


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_ordinary_labeled_series_addition_reads_one_document(backend, monkeypatch):
    with fg.Figure(backend=backend) as fig:
        get = fig.get_settings
        reads = []

        def count():
            reads.append(True)
            return get()

        monkeypatch.setattr(fig, "get_settings", count)
        for i in range(5):
            fig.axes[0].plot([1, 2], [3, 4], label=f"Channel {i}")
        assert len(reads) == 5
        assert len(get()["series"]) == 5


def test_raincloud_density_matches_gaussian_and_raw_samples_keep_their_groups():
    # The larger group crosses a density block boundary and ends in a short block.
    a = np.linspace(-1, 3, 4099, dtype=np.float32)
    b = np.ma.array([3, 400, 4, 5], mask=[False, True, False, False], dtype=np.float32)
    with fg.Figure(backend="webgpu") as fig:
        fig.axes[0].raincloud([a, b], points=21, bw_method=0.3, id="cloud")
        values = fig._native._label_column
        np.testing.assert_array_equal(
            values("cloud/raw_values", None), np.r_[a, b.compressed()]
        )
        np.testing.assert_array_equal(
            values("cloud/raw_positions", None), np.repeat([0, 1], [len(a), 3])
        )
        grid = values("cloud/curve", "values").reshape(2, -1)
        density = values("cloud/density", None).reshape(2, -1)
        for i, sample in enumerate((a, b.compressed())):
            sample = sample.astype(float)
            bw = np.std(sample, ddof=1) * 0.3
            pdf = np.exp(-0.5 * ((grid[i, :, None] - sample) / bw) ** 2).mean(axis=1)
            np.testing.assert_allclose(density[i], pdf / pdf.max(), rtol=1e-12)


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_first_grid_uses_resized_canvas_and_rejects_impossible_dimensions(backend):
    with plt.figure(backend=backend, figsize=(5, 4), dpi=100) as fig:
        plt.plot([1, 2], [2, 1], id="original")
        fig.set_size_inches(9, 7)
        before = fig.get_settings()
        with pytest.raises(ValueError, match="100 logical pixels"):
            plt.subplot(1, 100_000_000, 1)
        assert fig.get_settings() == before
        plt.subplot(2, 2, 4)
        np.testing.assert_equal(fig.get_size_inches(), [9, 7])
        assert plt.subplot(2, 2, 1).lines[0].id == "original"


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("name", ["twinx", "twiny"])
def test_pyplot_twin_becomes_current_and_empty_artist_lists_are_safe(backend, name):
    with plt.figure(backend=backend) as fig:
        parent = plt.subplot(2, 1, 2)
        twin = getattr(plt, name)()
        assert plt.gca() is twin
        assert not twin.lines and not twin.collections
        (line,) = plt.plot([1, 2], [4, 5], id="on_twin")
        assert twin.lines == [line]
        state = fig.get_settings()
        assert state["config"]["subplots"][0]["config"]["overlays"][0]["series"] == [
            line.id
        ]
        code = fig.to_code()
        parent.activate()
        assert plt.gca() is parent
        exec(code, {"fig": fig})
        assert plt.gca() is twin


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_public_stroke_names_and_editors_roundtrip_all_line_presets(backend):
    def draw(fig):
        ax = fig.axes[0]
        line, = ax.plot([0, 1, 2], [0, 1, 0], ls="dashed", id="line")
        ax.errorbar([0, 1], [0, 1], yerr=0.25, linestyle="dotted", id="errors")
        field = ax.contour(
            np.arange(3.), np.arange(3.), np.arange(9.).reshape(3, 3), levels=[1, 3], id="field"
        )
        return ax, line, field

    with fg.Figure(backend=backend) as fig:
        ax, line, field = draw(fig)
        assert line.get_linestyle() == "--"
        line.set_linestyle("dashdot")
        assert line.get_linestyle() == "-."
        ax.grid(ls="dotted")
        ax.spines["bottom"].set_linestyle("solid")
        field.contours.set_style(linestyle="ShortDashDot")
        ax.annotate("here", (.3, .5), xytext=(.1, .2), arrowprops={"ls": "LongDash"}, id="note")
        presets = (
            "Solid", "Dash", "Dot", "DashDot", "DashDotDot", "ShortDash", "ShortDot",
            "ShortDashDot", "LongDash", "LongDashDot", "LongDashDotDot",
        )
        for index, name in enumerate(presets):
            ax.axvline(index / 10, ls=name, id=f"rule{index}")
        state = fig.get_settings()
        assert state["config"]["grid"]["major_x_style"] == "Dot"
        assert next(iter(state["series"][1]["render_type"].values()))["line"]["line_style"] == "Dot"
        items = state["config"]["annotations"]["items"]
        assert items[1]["kind"]["Arrow"]["style"]["line"]["style"] == "LongDash"
        assert tuple(i["kind"]["ReferenceLine"]["style"]["style"] for i in items[2:]) == presets
        if backend == "webgpu":
            assert tuple(fig.widget(auto_prepare=False).line_styles) == presets
        code = fig.to_code()
        with fg.Figure(backend=backend) as replay:
            draw(replay)
            exec(code, {"fig": replay})
            restored = replay.get_settings()
            assert restored["series"] == state["series"]
            assert restored["config"]["annotations"] == state["config"]["annotations"]
            assert restored["config"]["grid"] == state["config"]["grid"]


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_3d_line_arguments_use_the_same_strokes_and_markers_as_2d(backend):
    xyz = ([0, 1, 2, 3], [4, 3, 5, 2], [1, 5, 0, 4])
    with fg.Figure(backend=backend, dpi=144, style="paper") as fig:
        ax = fig.axes[0]
        line, = ax.plot(*xyz, c="red", lw=3, ls="--", marker="D", ms=7,
                        alpha=0.25, id="path", label="Profile")
        spec, = fig.get_settings()["series"]
        assert spec["z_column"] == "path/z"
        body = spec["render_type"]["ScatterLine"]
        assert body["line"]["line_style"] == "Dash"
        assert body["line"]["line_width"] == pytest.approx(6)
        assert body["line"]["line_color"] == dict(r=1, g=0, b=0, a=0.25)
        assert body["scatter"]["point_shape"] == "DiamondFilled"
        assert body["scatter"]["point_color"] == body["line"]["line_color"]
        assert body["scatter"]["point_size"] == pytest.approx(7)
        assert line.get_label() == "Profile"
        assert fig.info["columns"] == 3
        if backend == "native":
            before = fig.render_rgba()
        line.set_linestyle(":")
        line.set_marker("s")
        if backend == "native":
            assert not np.array_equal(before, fig.render_rgba())
        with fg.Figure(backend=backend, dpi=144, style="paper") as replay:
            replay.axes[0].plot3D(*xyz, id="path")
            exec(fig.to_code(), {"fig": replay})
            assert replay.get_settings()["series"] == fig.get_settings()["series"]
        ax.plot(*xyz, marker="o", ls="none")
        assert "Scatter" in fig.get_settings()["series"][-1]["render_type"]


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_rejected_line_arguments_do_not_upload_or_switch_projection(backend):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        xyz = ([0, 1], [1, 2], [2, 3])
        before = fig.get_settings(), fig.revision
        for kw in (dict(fill=1), dict(drawstyle="steps-pre")):
            with pytest.raises(ValueError, match="3D"):
                ax.plot(*xyz, **kw)
        for fn in (ax.plot, ax.scatter, ax.semilogx):
            with pytest.raises(ValueError, match="marker"):
                fn(*xyz[:2], marker="not-a-symbol")
            with pytest.raises(ValueError, match="alpha"):
                fn(*xyz[:2], alpha=[1, 2])
        with pytest.raises(ValueError, match="marker"):
            ax.errorbar(*xyz[:2], yerr=0.1, marker="not-a-symbol")
        with pytest.raises(TypeError, match="semilogy"):
            ax.semilogy(*xyz[:2], unknown=True)
        with pytest.raises(ValueError, match="loglog"):
            ax.loglog(*xyz[:2], "D~")
        assert fig.info["columns"] == 0
        assert (fig.get_settings(), fig.revision) == before


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_line_marker_replay_cannot_rebind_coordinates_or_add_color_data(backend):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        path, = ax.plot([3, 2], id="p")
        ax.plot([5, 6], id="other")
        path.set_marker("s")
        appearance = fig.get_settings()
        fig.undo()
        original, revision = fig.get_settings(), fig.revision
        assert "Line" in original["series"][0]["render_type"]
        for change in ("coordinate", "map"):
            bad = copy.deepcopy(appearance)
            spec = bad["series"][0]
            if change == "coordinate":
                spec["y_column"] = "other/y"
            else:
                scatter = spec["render_type"]["ScatterLine"]["scatter"]
                scatter["point_color_map"] = {"column": "other/y"}
            with pytest.raises(ValueError, match="source column bindings"):
                fig.apply_settings(bad, preserve_data=True)
            assert (fig.get_settings(), fig.revision) == (original, revision)
        fig.apply_settings(appearance, preserve_data=True)
        assert path.get_marker() == "s"
        assert fig.info["columns"] == 4


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("decorated", [False, True])
def test_bars_keep_explicit_spacing_and_missing_values(backend, decorated):
    token = fg.StyleToken(dict(bounded=dict(categorical=dict(group_width=0.45, bar_gap=4))))
    options = {"title": "Totals", "label_decimals": 1} if decorated else {}
    with fg.Figure(backend=backend, style=token, dpi=72) as fig:
        ax = fig.axes[0]
        values = np.ma.array([7, 3, 2], mask=[0, 1, 0])
        ax.bar(list("abc"), values, 0.26, alpha=1, color="red", **options)
        first = fig.get_settings()
        assert first["config"]["bar_groups"]["group_width"] == pytest.approx(0.26)
        assert first["config"]["bar_groups"]["bar_gap"] == pytest.approx(4)
        spec, = first["series"]
        assert spec["render_type"]["CategoryBars"]["color"] == dict(r=1, g=0, b=0, a=1)
        np.testing.assert_allclose(fig._native.category_column_values(spec["y_column"]), [7, np.nan, 2])
        ax.chart.set_group_width(0.39)
        ax.chart.set_gap(6)
        groups = fig.get_settings()["config"]["bar_groups"]
        for opts in ({}, {"title": "Comparison"}):
            ax.bar(list("abc"), [4, 1, 2], color="blue", **opts)
            after = fig.get_settings()
            assert after["config"]["bar_groups"] == groups
            assert after["series"][-1]["render_type"]["CategoryBars"]["color"] == dict(r=0, g=0, b=1, a=1)
        assert after["series"][0]["render_type"] == first["series"][0]["render_type"]
        assert after["config"]["bar_groups"]["group_width"] == pytest.approx(0.39)
        assert after["config"]["bar_groups"]["bar_gap"] == pytest.approx(6)
    with fg.Figure(backend=backend, style=token, dpi=72) as fig:
        fig.axes[0].barh(["A", "B"], [2, 4], **options)
        assert fig.get_settings()["config"]["bar_groups"]["group_width"] == pytest.approx(0.45)


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_bar_validates_options_before_selecting_decoration_path(backend):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        before = fig.get_settings(), fig.revision
        for options in ({}, {"title": "Example"}):
            for invalid, error in [
                ({"width": -1}, "width"), ({"bottom": 4}, "range_bars"),
                ({"bar_gap": 25}, "gap"), ({"bar_gap": np.nan}, "gap"),
                ({"align": "edge"}, "align"), ({"alpha": np.inf}, "alpha"),
                ({"color": "#3568"}, "opaque"), ({"alpha": 0.2}, "opaque"),
            ]:
                with pytest.raises(ValueError, match=error):
                    ax.bar(["A"], [1], **invalid, **options)
            for invalid in (dict(width=0.2, group_width=0.4), dict(color="red", colors=["blue"]), dict(typo=1)):
                with pytest.raises(TypeError, match="bar"):
                    ax.bar(["A"], [1], **invalid, **options)
        assert (fig.get_settings(), fig.revision) == before
        assert fig.info["columns"] == 0


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_bar_gap_constructor_uses_pixels_and_handle_uses_points(backend):
    with fg.Figure(backend=backend, dpi=144) as fig:
        ax = fig.axes[0]
        ax.bar(["A", "B"], [1, 3], bar_gap=12)
        assert fig.get_settings()["config"]["bar_groups"]["bar_gap"] == 12
        ax.chart.set_gap(12)
        before = fig.get_settings()
        assert before["config"]["bar_groups"]["bar_gap"] == 24
        with pytest.raises(ValueError, match="gap"):
            ax.chart.set_gap(12.1)
        with pytest.raises(ValueError, match="width"):
            ax.chart.set_group_width(0.96)
        assert fig.get_settings() == before


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_annotation_tracks_a_deleted_or_restored_arrow(backend):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        note = ax.annotate("A", (.3, .2), xytext=(.4, .8), textcoords="axes fraction",
                           arrowprops={}, id="peak")
        note.arrow_patch.remove()
        note.set_position((.6, .7))
        assert note.get_position() == pytest.approx((.6, .7))
        note.set_visible(False)
        assert not note.get_visible()
        note.remove()
        assert not fig.get_settings()["config"].get("annotations", {}).get("items")
        for _ in range(4):
            fig.undo()
        assert note.get_visible() and note.arrow_patch.get_visible()
        note.set_position((.5, .8))
        items = fig.get_settings()["config"]["annotations"]["items"]
        assert items[1]["kind"]["Arrow"]["from"] == items[0]["kind"]["Text"]["anchor"]
        note.set_visible(False)
        assert not note.arrow_patch.get_visible()
        note.remove()
        assert not fig.get_settings()["config"].get("annotations", {}).get("items")


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_annotation_rejects_invalid_edits_before_commit(backend):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        note = ax.annotate("A", (1, 2), xytext=(2, 3), arrowprops={}, id="note")
        before = fig.get_settings()
        revision = fig.revision
        edited = copy.deepcopy(before)
        edited["config"]["annotations"]["items"][1]["kind"]["Arrow"]["style"]["head_length"] = 257
        for edit in (
            lambda: ax.annotate("bad", (1, 2), arrowprops={"head_width": -1}),
            lambda: note.arrow_patch.set_style(head_width=300),
            lambda: note.set_bbox(pad=-1),
            lambda: fig.apply_settings(edited),
        ):
            with pytest.raises(ValueError, match="annotation"):
                edit()
            assert fig.get_settings() == before
            assert fig.revision == revision
        for short, long, value in (("lw", "linewidth", 1), ("ls", "linestyle", "-")):
            with pytest.raises(TypeError, match=long):
                ax.annotate("bad", (1, 2), arrowprops={short: value, long: value})
            assert fig.get_settings() == before
            assert fig.revision == revision
        fig.undo()
        assert not fig.get_settings()["config"].get("annotations", {}).get("items")


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("radial", [False, True])
def test_hidden_empty_annotation_layer_accepts_text_and_roundtrips(backend, radial):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        if radial:
            ax.donut([2, 3, 4])
        owner = "radial" if radial else "config"
        fig.set_annotations_visible(False)
        with pytest.raises(ValueError, match="no longer exists"):
            fig.annotation("missing")
        note = ax.text(.2, .3, "A", coords="ratio", id="a")
        assert note.get_visible()
        assert not fig.get_settings()[owner]["annotations"]["visible"]
        fig.set_annotations_visible(True)
        assert fig.annotation("a").get_visible()
        fig.set_annotations_visible(False)
        note.remove()
        with pytest.raises(ValueError, match="no longer exists"):
            note.get_position()
        fig.undo()
        assert note.get_visible() and note.get_position() == pytest.approx((.2, .3))
        assert not fig.get_settings()[owner]["annotations"]["visible"]
