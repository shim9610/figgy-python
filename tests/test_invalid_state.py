"""Minimized regressions discovered by seeded mutation/state fuzzing."""

import copy
import io
import json
from pathlib import Path

import numpy as np
import pytest
import figgyplot as figgy


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_legacy_null_identity_retains_handles_and_schema_two_requires_them(backend):
    with figgy.Figure(backend=backend, grid=[["a", "b"]]) as fig:
        main = fig.axes[1]
        twin = main.twiny(id="extra")
        before = fig.get_settings()
        legacy = dict(before, schema_version=1, identity=None)
        fig.apply_settings(legacy)
        assert fig.get_settings() == before
        assert fig.axes[1] is main and fig.axes[2] is twin
        assert twin.get_ylim() == main.get_ylim()
        with fig.batch_update():
            for metadata in (dict(identity=None), {}):
                invalid = dict(before)
                del invalid["identity"]
                invalid.update(metadata)
                with pytest.raises(ValueError, match="requires identity"):
                    fig.apply_settings(invalid)
                assert fig.get_settings() == before
        assert fig.get_settings() == before


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_malformed_panel_and_series_settings_are_atomic_during_replay(backend):
    with figgy.Figure(backend=backend, grid=[["left", "right"]]) as fig:
        fig.axes[0].plot([0, 1], [1, 2], id="signal")
        before, revision, history = fig.get_settings(), fig.revision, fig.edit_history
        for path in [
            ("identity", "layout", "grid"), ("identity", "panels"),
            ("config", "subplots"), ("series", 0, "render_type"),
        ]:
            broken = copy.deepcopy(before)
            node = broken
            for key in path[:-1]:
                node = node[key]
            node[path[-1]] = 42
            for options in ({}, {"reset": True}, {"preserve_data": True}):
                with pytest.raises(ValueError):
                    fig.apply_settings(broken, **options)
                assert fig.get_settings() == before
                assert fig.revision == revision and fig.edit_history == history
        for ids in ("closed", {"closed": True}, [""], [1]):
            broken = copy.deepcopy(before)
            broken["identity"]["retired"] = ids
            with pytest.raises(ValueError, match="retired object IDs"):
                fig.apply_settings(broken)
            assert fig.get_settings() == before and fig.revision == revision


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_failed_heatmap_registration_preserves_entire_document(backend):
    with figgy.Figure(backend=backend) as figure:
        ax = figure.axes[0]
        ax.imshow(np.ones((2, 2)), id="existing")
        before, revision, columns = (
            figure.get_settings(),
            figure.revision,
            figure.info["columns"],
        )
        next_id = figure._next_series
        for invalid_id in (0, "existing", "chart_title", ""):
            with pytest.raises(ValueError, match="series ID"):
                ax.imshow(np.array([[10.0, 20.0], [30.0, 40.0]]), id=invalid_id)
            assert figure.get_settings() == before and figure.revision == revision
            assert figure.info["columns"] == columns and figure._next_series == next_id
        ax.set_title("Recovered")
        if backend == "native":
            assert figure.render_rgba().size


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_finite_json_cannot_overflow_renderer_float_fields(backend):
    with figgy.Figure(backend=backend) as figure:
        figure.axes[0].plot([0, 1], id="line")
        before, revision = figure.get_settings(), figure.revision
        bad = copy.deepcopy(before)
        bad["config"]["top_x"]["label_style"]["label_offset_y"] = 1e300
        with pytest.raises(ValueError, match="non-finite or out-of-range"):
            figure.apply_settings(bad)
        bad = copy.deepcopy(before)
        bad["series"][0]["render_type"]["Line"]["line"]["line_width"] = 1e300
        with pytest.raises(ValueError, match="non-finite or out-of-range"):
            figure.apply_settings(bad)
        for size in (0, -1):
            bad = copy.deepcopy(before)
            bad["config"]["chart_title"]["text"]["font_size"] = size
            with pytest.raises(ValueError, match="font_size.*greater than 0"):
                figure.apply_settings(bad)
        assert figure.get_settings() == before and figure.revision == revision
        figure.apply_settings(figure.get_settings())


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_invalid_color_edits_leave_document_and_code_replayable(backend):
    with figgy.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        ax.plot([1., 2., 3.], id="line", color="#fd80")
        before, revision, history = fig.get_settings(), fig.revision, fig.edit_history
        code = fig.to_code()
        bad = copy.deepcopy(before)
        bad["config"]["grid"]["major_y_color"]["g"] = -6519
        with pytest.raises(ValueError, match=r"grid\.major_y_color\.g.*\[0, 1\]"):
            fig.apply_settings(bad)
        bad = copy.deepcopy(before)
        bad["series"][0]["render_type"]["Line"]["line"]["line_color"]["a"] = 1.25
        with pytest.raises(ValueError, match=r"line_color\.a.*\[0, 1\]"):
            fig.apply_settings(bad)
        for invalid_color in (1, ["red", "green", "blue"], (1.25, 0, 0), (0, 0, np.nan)):
            with pytest.raises(ValueError, match=r"RGB\(A\)"):
                ax.plot([1., 2., 3.], color=invalid_color)
        assert fig.get_settings() == before and fig.revision == revision
        assert fig.edit_history == history and fig.to_code() == code


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_shared_validation_covers_overlays_and_all_panel_axes(backend):
    with figgy.Figure(backend=backend, grid=[["a", "b"]]) as fig:
        left, right = fig.axes
        left.twinx()
        right.twiny()
        right.add_colorbar()
        before, revision = fig.get_settings(), fig.revision
        for field, value, reason in (
            ("major_spacing", 0, "positive tick spacing"),
            ("max", 1e50, "representation range"),
        ):
            for target in (
                lambda cfg: cfg["overlays"][0]["y_axis"],
                lambda cfg: cfg["subplots"][0]["config"]["bottom_x"],
                lambda cfg: cfg["subplots"][0]["config"]["overlays"][0]["x_axis"],
                lambda cfg: cfg["subplots"][0]["config"]["colorbar"]["axis"],
            ):
                bad = copy.deepcopy(before)
                axis = target(bad["config"])
                axis[field] = value
                with pytest.raises(ValueError, match=reason):
                    fig.apply_settings(bad)
                assert fig.get_settings() == before and fig.revision == revision
        bad = copy.deepcopy(before)
        bad["config"]["subplots"][0]["config"]["chart_title"]["top_margin"] = -1
        with pytest.raises(ValueError, match="top_margin.*nonnegative"):
            fig.apply_settings(bad)
        assert fig.get_settings() == before and fig.revision == revision


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_extreme_strokes_rejected_before_rasterization_or_history(backend):
    # Seed 2300 reached tiny-skia::AlphaRuns::break_run from the grid sink
    # even with a valid, finite f32. The document must remain renderable.
    with figgy.Figure(backend=backend, figsize=(4, 3), dpi=80) as fig:
        ax = fig.axes[0]
        ax.plot([0, 1], [0, 1], id="line")
        before, revision, history = fig.get_settings(), fig.revision, fig.edit_history
        for field in ("major_x_width", "major_y_width", "minor_x_width", "minor_y_width"):
            bad = copy.deepcopy(before)
            bad["config"]["grid"][field] = 1e38
            with pytest.raises(ValueError, match=field + ".*8192"):
                fig.apply_settings(bad)
        with pytest.raises(ValueError, match="major_x_width.*8192"):
            ax.grid(linewidth=1e38, axis="x")
        with pytest.raises(ValueError, match="line_width.*8192"):
            ax.plot([1, 2], [2, 1], linewidth=1e38, id="rejected")
        assert fig.get_settings() == before
        assert fig.revision == revision and fig.edit_history == history
        assert fig.info["columns"] == 2
        ax.grid(linewidth=1.5)
        if backend == "native":
            assert fig.render_rgba().shape == (240, 320, 4)
            for fmt, header in (("png", b"\x89PNG"), ("svg", b"<?xml"), ("pdf", b"%PDF")):
                buffer = io.BytesIO()
                fig.savefig(buffer, format=fmt)
                assert buffer.getvalue().startswith(header)


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_negative_title_margin_cannot_expand_colorbar_raster_outside_canvas(backend):
    with figgy.Figure(backend=backend) as figure:
        figure.axes[0].imshow(np.ones((2, 2), dtype=np.float32))
        before, revision = figure.get_settings(), figure.revision
        for margin in (-1, -1e38):
            bad = copy.deepcopy(before)
            bad["config"]["chart_title"]["top_margin"] = margin
            with pytest.raises(ValueError, match="chart_title.top_margin.*nonnegative"):
                figure.apply_settings(bad)
            assert figure.get_settings() == before and figure.revision == revision
        if backend == "native":
            assert figure.render_rgba().size


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_large_valid_font_is_not_rejected_by_an_arbitrary_size_limit(backend):
    with figgy.Figure(backend=backend) as figure:
        settings = figure.get_settings()
        settings["config"]["chart_title"]["text"]["font_size"] = 8193
        figure.apply_settings(settings)
        assert (
            figure.get_settings()["config"]["chart_title"]["text"]["font_size"] == 8193
        )


def test_invalid_target_types_and_browser_host_methods_have_domain_errors():
    with figgy.Figure(backend="webgpu") as figure:
        for value in (None, 1, [], {}):
            with pytest.raises(ValueError, match="editable target"):
                figure.update(value, text="bad")
            with pytest.raises(ValueError, match="Python identifier"):
                figure.to_code(value)
        for action in (
            lambda: figure.select_object("chart_title"),
            lambda: figure.drag("chart_title", 1, 1),
            lambda: figure.select(1, 1),
        ):
            with pytest.raises(RuntimeError, match="WebGPU widget"):
                action()


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_unrepresentable_source_data_and_all_nonfinite_arrays_are_atomic(backend):
    with figgy.Figure(backend=backend) as figure:
        ax = figure.axes[0]
        before, revision = figure.get_settings(), figure.revision
        for values, message in (
            ([1.0, 1e300], "hi/lo representation"),
            ([np.nan, np.inf], "no finite values"),
        ):
            with pytest.raises(ValueError, match=message):
                ax.plot([0, 1], values)
            assert figure.get_settings() == before and figure.revision == revision
            assert figure.info["columns"] == 0
        ax.plot([0, 1], [0, 1])


def test_native_column_upload_validates_staged_data_before_publishing():
    with figgy.Figure(backend="native") as figure:
        native = figure._native
        before = figure.info
        for values, allow_missing, message in (
            ([1.0, 1e300], False, "index 1 exceeds the f32"),
            ([np.nan, np.inf], True, "no finite values"),
            ([np.nan, np.nan], False, "no finite values"),
        ):
            with pytest.raises(ValueError, match=message):
                native.upload_column("values", np.array(values), allow_missing=allow_missing)
            assert json.loads(native.column_extents_json()) == {}
            for key in ("columns", "column_uploads", "pool_used_bytes"):
                assert figure.info[key] == before[key]

        values = np.array([0.1, np.nan, 0.3], dtype=np.float64)
        native.upload_column("values", values)
        native.upload_column("missing", np.full(2, np.nan, dtype=np.float32), allow_missing=True)
        assert json.loads(native.column_extents_json()) == {
            "values": [0.1, 0.3],
            "missing": [None, None],
        }
        assert figure.info["column_uploads"] == before["column_uploads"] + 2


def test_heatmap_allocation_failure_preserves_existing_chart_and_pool():
    with figgy.Figure(backend="native") as figure:
        figure.axes[0].plot([0, 1], [0, 1])
        limit = figure.info["adapter"]["maximum_column_pool_bytes"]
        if limit > 128 * 1024**2:
            pytest.skip("bound allocation test to software adapter limit")
        before, revision = figure.get_settings(), figure.revision
        used, columns = figure.info["pool_used_bytes"], figure.info["columns"]
        with pytest.raises(MemoryError, match="requested_gpu_bytes"):
            figure.axes[0].imshow(np.zeros((2, limit // 16 + 1), dtype=np.float32))
        assert figure.get_settings() == before and figure.revision == revision
        assert (
            figure.info["pool_used_bytes"] == used and figure.info["columns"] == columns
        )
        assert figure.render_rgba().size


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_unsafe_ranges_and_geometry_sizes_are_rejected_without_poisoning(backend):
    with figgy.Figure(backend=backend) as figure:
        ax = figure.axes[0]
        ax.plot([0, 1], [0, 1])
        before, revision = figure.get_settings(), figure.revision
        for action in (lambda: figure.fit(1e300), lambda: ax.set_xlim(-1e300, 1e300)):
            with pytest.raises(ValueError, match="representation range"):
                action()
            assert figure.get_settings() == before and figure.revision == revision
        bad = copy.deepcopy(before)
        bad["series"][0]["render_type"]["Line"]["line"]["line_width"] = -1
        with pytest.raises(ValueError, match="nonnegative"):
            figure.apply_settings(bad)
        assert figure.get_settings() == before and figure.revision == revision
        if backend == "native":
            assert figure.render_rgba().size


def test_wrong_host_flags_and_async_timeouts_fail_before_transfer():
    import asyncio

    with figgy.Figure(backend="webgpu") as figure:
        for value in (None, [], {}, "typo", float("nan"), float("inf"), 0, -1):
            with pytest.raises(ValueError, match="timeout"):
                asyncio.run(figure.prepare_async(timeout=value))
            assert not figure._native.sealed and not figure._widgets
        with pytest.raises(ValueError, match="auto_prepare"):
            figure.widget(auto_prepare="typo")
        with pytest.raises(ValueError, match="widget backend"):
            figure.widget(backend="typo")
        with pytest.raises(ValueError, match="block"):
            figure.show(block="typo")
        assert not figure._native.sealed and not figure._widgets
        with pytest.raises(TimeoutError, match="display the widget"):
            asyncio.run(figure.prepare_async(timeout=0.01))


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_randomized_recovery_restores_renamed_panel_and_skips_noops(backend, monkeypatch):
    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[1] / "scripts"))
    from check_randomized import fresh, restore_settings

    fig, ax = fresh(backend)
    with fig:
        before = fig.get_settings()
        changed = copy.deepcopy(before)
        changed["identity"]["panels"][0]["id"] = "renamed"
        fig.apply_settings(changed)
        fig.apply_settings(fig.get_settings())
        restore_settings(fig, before)
        assert fig.get_settings() == before and fig.axes[0] is ax
        revision = fig.revision
        restore_settings(fig, before)
        assert fig.revision == revision
        changed = copy.deepcopy(before)
        changed["identity"]["figure"] = "replacement"
        fig.apply_settings(changed)
        assert not fig.edit_history["can_undo"]
        restore_settings(fig, before)
        assert fig.get_settings() == before


def test_randomized_worker_retains_failure_when_cleanup_also_fails(tmp_path, monkeypatch):
    from types import SimpleNamespace

    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[1] / "scripts"))
    import check_randomized as checks

    closed = []

    class Dummy:
        def close(self):
            closed.append(self)
            raise RuntimeError("cleanup failed")

    def reject(*args):
        raise AssertionError("original failure")

    monkeypatch.setattr(checks, "fresh", lambda backend: (Dummy(), None))
    monkeypatch.setattr(checks, "signature", lambda fig: ())
    monkeypatch.setattr(checks, "sequential", reject)
    monkeypatch.setattr(checks, "faulthandler", SimpleNamespace(enable=lambda: None, register=lambda *a, **k: None))
    args = SimpleNamespace(backend="webgpu", seed=1, phase="api", artifacts=tmp_path)
    assert checks.worker(args) == 1
    assert len(set(closed)) == 2
    result = json.loads((tmp_path / "result.json").read_text())
    assert result["failures"][0]["exception"] == "original failure"
    assert [event["target"] for event in result["failures"][1:]] == ["figure", "sentinel"]


def test_small_randomized_campaign_in_subprocess(tmp_path):
    import subprocess
    import sys

    script = Path(__file__).resolve().parents[1] / "scripts" / "check_randomized.py"
    result = subprocess.run(
        [
            sys.executable,
            str(script),
            "--seeds",
            "2",
            "--steps",
            "40",
            "--timeout",
            "20",
            "--artifacts",
            str(tmp_path),
        ],
        capture_output=True,
        text=True,
        timeout=60,
    )
    report = json.loads((tmp_path / "summary.json").read_text())
    assert result.returncode == 0, (result.stdout, result.stderr, report)
    assert report["passed"] and report["counts"]["threads_joined"] == 16


@pytest.mark.parametrize("name", ["d/record", "d/record::median", "d/curve::values"])
def test_failed_notebook_composite_keeps_exact_original_buffers(name):
    with figgy.Figure(backend="webgpu") as fig:
        fig.data.add(name, np.array([11, 22, 33], dtype=np.float32))
        before, revision = fig.get_settings(), fig.revision
        original = fig._native.payload(seal=False)
        with pytest.raises(ValueError, match="already exists"):
            fig.axes[0].violinplot([1, 2, 3], id="d")
        assert fig.get_settings() == before and fig.revision == revision
        assert fig._native.payload(seal=False) == original
        assert fig.data.keys() == (name,)
        fig.axes[0].violinplot([1, 2, 3], id="retry")
        np.testing.assert_array_equal(fig._native._label_column(name, None), [11, 22, 33])


def test_user_column_cannot_replace_a_notebook_composite_field():
    with figgy.Figure(backend="webgpu") as fig:
        fig.axes[0].violinplot([2, 3, 4], id="d")
        original = fig._native.payload(seal=False)
        with pytest.raises(ValueError, match="already exists"):
            fig.data.add("d/record::median", [90, 100, 110])
        assert fig._native.payload(seal=False) == original
        np.testing.assert_array_equal(fig._native._label_column("d/record", "median"), [3])


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_invalid_distribution_inputs_are_rejected_before_upload(backend):
    with figgy.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        for bw in (0, -1, float("inf"), float("nan"), "unrecognized", True, [0.3]):
            with pytest.raises(ValueError, match="bw_method"):
                ax.violinplot([3, 5, 7], bw_method=bw)
        with pytest.raises(ValueError, match="points"):
            ax.violinplot([1, 2, 3], points=2.5)
        for plot in (ax.violinplot, ax.raincloud, ax.boxplot):
            with pytest.raises(ValueError, match="nonempty"):
                plot(np.ma.masked_all(5))
        assert not fig.data.keys()
        assert not fig.get_settings()["series"]


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_empty_font_lists_fail_without_committing_text_or_style(backend):
    with figgy.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        title = ax.set_title("Keep", fontfamily=["Liberation Sans"])
        assert title.get_fontfamily() == ["Liberation Sans"]
        before = fig.get_settings(), fig.revision
        for call in (
            lambda: ax.set_title("Uncommitted", font=[]),
            lambda: title.set_fontfamily(()),
            lambda: ax.set_ylabel("Uncommitted", fontfamily=["Liberation Sans", 1]),
            lambda: ax.text(0.5, 0.5, "Uncommitted", fontfamily=[]),
        ):
            with pytest.raises(ValueError, match="font family"):
                call()
            assert (fig.get_settings(), fig.revision) == before
        if backend == "native":
            title.set_fontfamily(["Uninstalled figgyplot fixture", "Liberation Sans"])
            assert title.get_fontfamily() == ["Liberation Sans"]


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_oversize_visible_text_fails_before_committing_a_broken_title(backend):
    with figgy.Figure(backend=backend) as figure:
        ax = figure.axes[0]
        title = ax.set_title("Keep this", fontsize=14)
        before = figure.get_settings(), figure.revision
        oversized = copy.deepcopy(before[0])
        oversized["config"]["chart_title"]["text"]["font_size"] = 4097
        for change in (
            lambda: ax.set_title("Too big", fontsize=1e38),
            lambda: title.set_fontsize(5000),
            lambda: figure.apply_settings(oversized),
        ):
            with pytest.raises(ValueError, match="font_size.*4096"):
                change()
            assert (figure.get_settings(), figure.revision) == before
        if backend == "native":
            assert figure.render_rgba().size


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_appearance_edits_cannot_redirect_scientific_inputs(backend):
    with figgy.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        ax.errorbar([1, 2], [3, 4], xerr=[0.1, 0.4], yerr=[[1, 2], [3, 4]], id="errors")
        ax.quiver([0, 1], [0, 1], [1, 1], [2, 2], id="arrows")
        ax.plot([0, 1], [1, 21], id="other")
        original = fig.get_settings()
        if backend == "webgpu":
            fig._native.acknowledged()

        def body(state):
            return next(iter(state["series"][0]["render_type"].values()))

        def reject(candidate):
            before = fig.get_settings(), fig.revision
            with pytest.raises(ValueError, match="source columns"):
                fig.apply_settings(candidate)
            assert (fig.get_settings(), fig.revision) == before

        bad = copy.deepcopy(original)
        bad["series"][1]["render_type"]["Vector"]["components"]["Points"]["u"] = "other/y"
        reject(bad)
        for key, kind, column in (
            ("err_x", "Symmetric", "column"),
            ("err_y", "Asymmetric", "lower"),
            ("err_y", "Asymmetric", "upper"),
        ):
            bad = copy.deepcopy(original)
            body(bad)[key][kind][column] = "other/y"
            reject(bad)
        hidden = copy.deepcopy(original)
        hidden["series"][0]["render_type"] = {"Scatter": {"scatter": body(hidden)["scatter"]}}
        fig.apply_settings(hidden)
        reject(bad)
        fig.apply_settings(original)
        fig.fit(padding=0)
        assert ax.get_xlim() == pytest.approx((0, 2.4))
        assert ax.get_ylim() == pytest.approx((0, 21))
        assert fig.get_settings()["series"] == original["series"]
