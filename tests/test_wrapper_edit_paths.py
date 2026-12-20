"""Shared edit contracts and bounded work, independent of wall-clock CI speed."""

import copy

import pytest

import figgyplot as fg
from figgyplot import _document, _matplotlib, _native


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("side", ["left", "right", "top", "bottom"])
def test_colorbar_ticks_edit_only_the_scale_without_a_temporary_figure(
    monkeypatch, backend, side
):
    with fg.Figure(backend=backend) as fig:
        points = fig.axes[0].scatter([0, 1], [2, 3], c=[10, 20])
        bar = fig.colorbar(points)
        bar.set_layout(side=side)
        before = fig.get_settings()

        def forbidden(*args, **kwargs):
            pytest.fail(
                "a normal axis edit must not instantiate a code-generation Figure"
            )

        monkeypatch.setattr(_matplotlib, "_StateFigure", forbidden)
        bar.ax.tick_params(
            which="both", direction="inout", length=6, labelsize=14, labelcolor="red"
        )
        after = fig.get_settings()
        axis = after["config"]["colorbar"]["axis"]
        assert axis["tick"] == "Both"
        assert axis["major_tick_length"] == pytest.approx(6 * fig.dpi / 72)
        assert axis["minor_tick_length"] == pytest.approx(6 * fig.dpi / 72)
        assert axis["label_style"]["font_size"] == pytest.approx(14 * fig.dpi / 72)
        assert axis["label_style"]["color"] == dict(r=1, g=0, b=0, a=1)
        after["config"]["colorbar"] = before["config"]["colorbar"]
        assert after == before
        bar.ax.tick_params(reset=True)
        reset = fig.get_settings()["config"]["colorbar"]["axis"]
        default = fig._default_config[
            "right_y" if side in ("left", "right") else "bottom_x"
        ]
        for key in ("tick", "major_tick_length", "minor_tick_length", "label_style"):
            assert reset[key] == default[key]


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize(
    "options",
    [
        dict(grid_color="red"),
        dict(grid_alpha=0.5),
        dict(grid_linewidth=2),
        dict(grid_linestyle="--"),
    ],
)
def test_colorbar_rejects_grid_edits_instead_of_silently_discarding_them(
    backend, options
):
    with fg.Figure(backend=backend) as fig:
        bar = fig.axes[0].add_colorbar()
        before, revision = fig.get_settings(), fig.revision
        with pytest.raises(NotImplementedError, match="no grid"):
            bar.ax.tick_params(labelsize=22, **options)
        assert fig.get_settings() == before
        assert fig.revision == revision


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_scale_edits_fit_once_for_the_complete_domain_and_skip_palette_only(
    monkeypatch, backend
):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        points = ax.scatter([0, 1], [2, 3], c=[0, 1])
        bar = fig.colorbar(points, label="Concentration")
        measure = _native.fitted_colorbar_title_margin
        calls = []

        def recorded(config):
            import json

            scale = json.loads(config)["colorbar"]
            calls.append(
                (scale["axis"]["min"], scale["axis"]["max"], scale["colormap"])
            )
            return measure(config)

        monkeypatch.setattr(_native, "fitted_colorbar_title_margin", recorded)
        fig.update(points.id, cmap="gray", vmin=10, vmax=20)
        assert len(calls) == 1
        assert calls[0][:2] == (10, 20)
        assert points.get_clim() == (10, 20)
        calls.clear()
        points.set_cmap("viridis")
        bar.set_cmap("gray")
        assert calls == []
        before, revision = fig.get_settings(), fig.revision
        with pytest.raises(ValueError, match="increasing"):
            fig.update(points.id, cmap="viridis", vmin=30, vmax=20)
        assert fig.get_settings() == before and fig.revision == revision
        assert calls == []
        # Initialization of an existing scale must also use its accepted label.
        ax.add_colorbar(cmap="gray", vmin=100, vmax=200)
        assert len(calls) == 1 and calls[0][:2] == (100, 200)
        assert bar.ax.yaxis.label.get_text() == "Concentration"


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("overlay", [False, True])
def test_mappable_paths_resolve_the_same_panel_and_preserve_other_panels(
    backend, overlay
):
    with fg.Figure(backend=backend, grid=[["first", "second"]]) as fig:
        first = fig.subplots["first"].axes
        owner = fig.subplots["second"].axes
        ax = owner.twinx(id="extra") if overlay else owner
        first.scatter([1, 2], [3, 4], c=[50, 100], id="other")
        points = ax.scatter([1, 2], [3, 4], c=[1, 2], id="target")
        original = first._config(fig.get_settings())["colorbar"]
        bar = fig.colorbar(points, ax=owner, label="Target")
        points.set_clim(5, 9)
        bar.set_cmap("gray")
        assert points.get_clim() == (5, 9)
        assert (
            points.get_cmap()
            == owner._config(fig.get_settings())["colorbar"]["colormap"]
        )
        points.markers.map_color(points.data.x, clim=(0, 10), cmap="viridis")
        assert points.get_clim() == (0, 10)
        assert first._config(fig.get_settings())["colorbar"] == original
        before = fig.get_settings()
        with pytest.raises(ValueError, match="mappable panel"):
            fig.colorbar(points, ax=first)
        assert fig.get_settings() == before


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_reduced_copies_preserve_snapshot_isolation_and_nested_rollback(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].plot([1, 2], [3, 4], id="data")
        original = fig.get_settings()
        candidate = copy.deepcopy(original)
        with fig.batch_update():
            candidate["config"]["chart_title"]["visible"] = False
            fig.apply_settings(candidate)
            candidate["config"]["chart_title"]["visible"] = True
            assert not fig.get_settings()["config"]["chart_title"]["visible"]
            accepted = fig.get_settings()
            with pytest.raises(ValueError):
                with fig.batch_update():
                    fig.axes[0].set_title("Rolled back")
                    broken = fig.get_settings()
                    broken["identity"]["panels"].append(dict(id="invalid", overlays=[]))
                    fig.apply_settings(broken)
            assert fig.get_settings() == accepted
            detached = fig.get_settings()
            detached["series"].clear()
            assert fig.get_settings()["series"] == original["series"]
        assert fig.get_settings() == accepted
        revision = fig.revision
        with pytest.raises(RuntimeError):
            with fig.batch_update():
                fig.axes[0].set_title("Also rolled back")
                raise RuntimeError("cancel outer transaction")
        assert fig.get_settings() == accepted and fig.revision == revision
        fig.apply_settings(original, reset=True)
        original["series"].clear()
        assert len(fig.get_settings()["series"]) == 1


@pytest.mark.parametrize("panels", [1, 16])
def test_colorbar_edit_snapshot_work_does_not_grow_with_panel_count(
    monkeypatch, panels
):
    with fg.Figure(
        backend="webgpu",
        figsize=(panels * 3, 4),
        grid=[[str(i) for i in range(panels)]],
    ) as fig:
        ax = fig.subplots[str(panels - 1)].axes
        points = ax.scatter([1, 2], [3, 4], c=[1, 2])
        bar = fig.colorbar(points)
        get = fig.get_settings
        calls = []

        def snapshot():
            calls.append(None)
            return get()

        monkeypatch.setattr(fig, "get_settings", snapshot)
        bar.set_label("Value", fontsize=18)
        assert len(calls) <= 2
        calls.clear()
        revision = fig.revision
        with monkeypatch.context() as context:
            def no_commit(*args, **kwargs):
                pytest.fail("looking up a visible colorbar must not apply settings")

            context.setattr(fig, "apply_settings", no_commit)
            assert fig.colorbar(points).mappable is points
        assert len(calls) == 1 and fig.revision == revision
        calls.clear()
        fig.update(points.id, cmap="gray", vmin=10, vmax=20)
        assert len(calls) <= 2


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("kind", ["scatter", "image", "tricontour", "overlay"])
def test_clear_colorbar_keeps_mapped_domains_and_isolates_panels(backend, kind):
    with fg.Figure(backend=backend, grid=[["left", "right"]]) as fig:
        left, right = fig.axes
        left.add_colorbar(label="Standalone")
        if kind == "image":
            artist = right.imshow([[1., 2.], [3., 4.]])
        elif kind == "tricontour":
            artist = right.tricontour([0, 1, 0], [0, 0, 1], [1, 2, 3], triangles=[[0, 1, 2]])
        else:
            owner = right.twinx() if kind == "overlay" else right
            artist = owner.scatter([0, 1], [2, 3], c=[10, 20])
        bar = fig.colorbar(artist, label="Before")
        domain = artist.get_clim(), artist.get_cmap()
        before = fig.get_settings()
        bad = copy.deepcopy(before)
        bad["config"]["subplots"][0]["config"].pop("colorbar")
        with pytest.raises(ValueError, match="clear_colorbar"):
            fig.apply_settings(bad)
        assert fig.get_settings() == before
        with pytest.raises(ValueError, match="panel"):
            fig.colorbar(artist, ax=left)
        right.clear_colorbar()
        assert not bar.get_visible()
        assert (artist.get_clim(), artist.get_cmap()) == domain
        assert left.get_colorbar().get_visible()
        revision = fig.revision
        right.clear_colorbar()
        assert fig.revision == revision
        assert fig.colorbar(artist, label="After").get_visible()
        assert bar.ax.yaxis.label.get_text() == "After"
        assert fig.revision == revision + 1
        assert (artist.get_clim(), artist.get_cmap()) == domain
        left.clear_colorbar()
        assert left.get_colorbar() is None and bar.get_visible()


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_pyplot_colorbar_uses_one_snapshot_and_rejects_invalid_inputs(backend, monkeypatch):
    import figgyplot.pyplot as plt

    with plt.figure(backend=backend) as fig:
        points = plt.scatter([1, 2], [3, 4], c=[1, 2])
        plt.colorbar(points)
        get = fig.get_settings
        calls = []

        def snapshot():
            calls.append(None)
            return get()

        monkeypatch.setattr(fig, "get_settings", snapshot)
        assert plt.colorbar().mappable is points
        assert len(calls) == 1
        with pytest.raises(TypeError, match="scalar-mapped artist"):
            plt.colorbar(123)
        fig.axes[0].clear_colorbar()
        before = get()
        with pytest.raises(ValueError, match="text segment"):
            plt.colorbar(label=[{"font_size": 12}])
        assert get() == before


class CountedList(list):
    def __init__(self, values, counter):
        super().__init__(values)
        self.counter = counter

    def __iter__(self):
        for value in super().__iter__():
            self.counter[0] += 1
            yield value


def test_linked_groups_visit_members_linearly_and_keep_dimensions_separate():
    n, work = 500, [0]
    groups = {
        str(i): dict(axis="x", members=CountedList([str(i), str(i + 1)], work))
        for i in reversed(range(n))
    }
    groups["cycle"] = dict(axis="x", members=["20", "21", "22"])
    groups["y"] = dict(axis="y", members=["0", "y-only"])
    meta = dict(groups=groups)
    assert _document.tick_owners(meta, "0", "bottom_x") == {
        str(i) for i in range(n + 1)
    }
    assert work[0] <= 4 * n
    assert _document.tick_owners(meta, "0", "left_y") == {"0", "y-only"}
    assert _document.tick_owners(meta, "0", "top_x") == {"0"}
    assert _document.tick_owners(meta, "isolated", "bottom_x") == {"isolated"}


def test_grid_placement_sums_weights_once_and_resolves_panels_once():
    n, weights_work, panels_work = 300, [0], [0]
    state = dict(
        config=dict(subplots=[dict(config={}) for _ in range(n - 1)]),
        identity=dict(
            panels=CountedList([dict(id=str(i)) for i in range(n)], panels_work),
            layout=dict(
                grid=[[str(i) for i in range(n)]],
                placement={str(i): str(i) for i in range(n)},
                row_weights=[1],
                column_weights=CountedList([1] * n, weights_work),
                gap=0,
                size=[100 * n, 200],
            ),
        ),
    )
    _document.place_grid(state)
    assert weights_work[0] <= 2 * n
    assert panels_work[0] <= n
    assert state["config"]["chart_area"] == dict(x=0, y=0, width=100, height=200)
    for index, panel in enumerate(state["config"]["subplots"], start=1):
        assert panel["config"]["chart_area"] == dict(
            x=100 * index, y=0, width=100, height=200
        )


def test_tick_options_convert_once_and_do_not_alias_per_axis_colors(monkeypatch):
    import importlib

    module = importlib.import_module("figgyplot.figure")
    with fg.Figure(backend="webgpu") as fig:
        conversions = []
        color = module._color

        def counted(value):
            conversions.append(value)
            return color(value)

        monkeypatch.setattr(module, "_color", counted)
        fig.axes[0].tick_params(
            axis="both", which="both", labelcolor="red", grid_color="blue"
        )
        assert conversions == ["red", "blue"]
        state = fig.get_settings()
        state["config"]["bottom_x"]["label_style"]["color"]["a"] = 0.2
        state["config"]["grid"]["major_x_color"]["a"] = 0.3
        assert state["config"]["top_x"]["label_style"]["color"]["a"] == 1
        assert state["config"]["grid"]["minor_x_color"]["a"] == 1


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_axis_limits_read_and_commit_the_document_once(monkeypatch, backend):
    # A heatmap's settings hold one entry per matrix column, so every extra
    # read, copy or validation of the document made set_xlim slower on
    # larger images. One read, one commit, one history step.
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        ax.imshow([[0.0, 1.0, 2.0], [3.0, 4.0, 5.0]], extent=(0, 3, 0, 2))
        get, apply = fig.get_settings, fig.apply_settings
        reads, commits = [], []

        def counted_get():
            reads.append(None)
            return get()

        def counted_apply(*args, **kwargs):
            commits.append(None)
            return apply(*args, **kwargs)

        monkeypatch.setattr(fig, "get_settings", counted_get)
        monkeypatch.setattr(fig, "apply_settings", counted_apply)
        revision = fig.revision
        assert ax.set_xlim(2.5, 0.5) == (2.5, 0.5)
        assert len(commits) == 1
        assert len(reads) <= 2  # the edit's read and apply_settings' rollback copy
        assert fig.revision == revision + 1
        assert ax.get_xlim() == (2.5, 0.5) and ax.xaxis_inverted()
        for edit in (
            lambda: ax.set_xlim(right=1),
            lambda: ax.set_ylim_without_tick_auto(1, 2),
            ax.invert_yaxis,
        ):
            reads.clear()
            commits.clear()
            edit()
            assert len(commits) == 1
            assert len(reads) <= 2
        monkeypatch.undo()
        assert ax.get_xlim() == (2.5, 1)
        for _ in range(3):
            fig.undo(expected_revision=fig.revision)
        assert ax.get_xlim() == (2.5, 0.5)
        fig.undo(expected_revision=fig.revision)
        assert not ax.xaxis_inverted()


def test_axis_limits_inside_a_batch_commit_with_the_batch():
    with fg.Figure() as fig:
        ax = fig.axes[0]
        ax.plot([0.0, 1.0, 2.0], [1.0, 3.0, 2.0])
        revision = fig.revision
        with fig.batch_update():
            ax.set_xlim(0.25, 1.75)
            ax.set_ylim(4.0, 0.0)
            assert fig.revision == revision
        assert fig.revision == revision + 1
        assert ax.get_xlim() == (0.25, 1.75)
        assert ax.get_ylim() == (4.0, 0.0) and ax.yaxis_inverted()
        before = fig.get_settings()
        with pytest.raises(RuntimeError):
            with fig.batch_update():
                ax.set_xlim(-5.0, 5.0)
                raise RuntimeError("roll back")
        assert fig.get_settings() == before


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("method", ["twinx", "twiny"])
@pytest.mark.parametrize("position", [0, 1])
def test_twin_series_fit_only_its_own_and_shared_axes(backend, method, position):
    with fg.Figure(backend=backend, grid=[["left", "right"]]) as fig:
        other, main = fig.axes[1 - position], fig.axes[position]
        other.plot([10, 12], [14, 16])
        other.set_xlim(8, 20)
        other.set_ylim(22, 4)
        main.plot([0, 1], [2, 3])
        main.set_xlim(-10, 10)
        main.set_ylim(-20, 20)
        twin = getattr(main, method)()
        twin.plot([2, 4], [6, 8])
        assert other.get_xlim() == (8, 20)
        assert other.get_ylim() == (22, 4)
        if method == "twinx":
            assert main.get_ylim() == (-20, 20)
            assert main.get_xlim() == twin.get_xlim() == pytest.approx((-.2, 4.2))
            assert twin.get_ylim() == pytest.approx((5.9, 8.1))
        else:
            assert main.get_xlim() == (-10, 10)
            assert main.get_ylim() == twin.get_ylim() == pytest.approx((1.7, 8.3))
            assert twin.get_xlim() == pytest.approx((1.9, 4.1))
        twin.fit(padding=0)
        assert twin.get_xlim() == ((0, 4) if method == "twinx" else (2, 4))
        assert twin.get_ylim() == ((6, 8) if method == "twinx" else (2, 8))
        assert other.get_xlim() == (8, 20)
        assert other.get_ylim() == (22, 4)
        fig.fit(padding=0)
        assert other.get_xlim() == (10, 12)
        assert other.get_ylim() == (16, 14)


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("method", ["twinx", "twiny"])
def test_twin_limits_and_inversion_edit_only_the_coordinate_owner(backend, method):
    with fg.Figure(backend=backend, grid=[["left", "right"]]) as fig:
        left, main = fig.axes
        twin = getattr(main, method)(id="secondary")
        shared, own = ("x", "y") if method == "twinx" else ("y", "x")
        before = fig.get_settings()
        keys = ("bottom_x", "top_x") if shared == "x" else ("left_y", "right_y")
        expected = {"x": (8, 2), "y": (9, 3)}

        def limits(owner, axis):
            return getattr(owner, "get_" + axis + "lim")()

        twin.invert_xaxis()
        twin.invert_yaxis()
        assert limits(twin, own) == limits(twin, shared) == (1, 0)
        assert limits(main, own) == (0, 1)
        assert limits(main, shared) == (1, 0)
        fig.undo()
        fig.undo()
        assert fig.get_settings() == before
        twin.set_xlim(*expected["x"])
        twin.set_ylim(*expected["y"])
        state = fig.get_settings()
        assert state["identity"]["tick_modes"] == {
            "secondary": {own + "_axis": "Auto"},
            "right": {key: "Auto" for key in keys},
        }
        spacing = [main._config(state)[key]["major_spacing"] for key in keys]
        for key in keys:
            assert main._config(state)[key]["inverted"]
        assert limits(main, shared) == expected[shared]
        assert limits(main, own) == (0, 1)
        assert limits(twin, own) == expected[own]
        twin.set_xlim_without_tick_auto(11, 20)
        twin.set_ylim_without_tick_auto(11, 20)
        state = fig.get_settings()
        assert [main._config(state)[key]["major_spacing"] for key in keys] == spacing
        for key in keys:
            node = main._config(state)[key]
            assert (node["max"], node["min"]) == (20, 11) and node["inverted"]
        assert limits(twin, own) == limits(main, shared) == (20, 11)
        assert limits(main, own) == (0, 1)
        assert left.get_xlim() == left.get_ylim() == (0, 1)


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("projection", ["3d", "ternary"])
def test_y_edits_keep_the_third_axis_and_its_tick_policy(backend, projection):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        plot = ax.plot if projection == "3d" else ax.ternary
        plot([1, 2], [2, 3], [4, 5])
        original = fig.get_settings()["config"]["right_y"]
        ax.invert_yaxis()
        assert ax.yaxis_inverted()
        assert fig.get_settings()["config"]["right_y"] == original
        ax.set_ylim(0.9, 0.1)
        ax.set_ylim_without_tick_auto(0.2, 0.8)
        assert ax.get_ylim() == (0.8, 0.2)
        state = fig.get_settings()
        assert state["config"]["right_y"] == original
        assert state["identity"]["tick_modes"][ax.id] == {"left_y": "Auto"}


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_shared_member_limits_carry_direction_with_the_new_range(backend):
    fig, axes = fg.subplots(2, 2, backend=backend, sharex="col", sharey="row")
    with fig:
        root, above = axes[0]
        left, member = axes[1]
        with fig.batch_update():
            member.set_xlim(8, 2)
            member.set_ylim(9, 3)
            assert above.get_xlim() == member.get_xlim() == (8, 2)
            assert left.get_ylim() == member.get_ylim() == (9, 3)
        assert above.get_xlim() == member.get_xlim() == (8, 2)
        assert left.get_ylim() == member.get_ylim() == (9, 3)
        assert root.get_xlim() == root.get_ylim() == (0, 1)
        assert above.get_ylim() == left.get_xlim() == (0, 1)
        fig.undo()
        assert member.get_xlim() == member.get_ylim() == (0, 1)
        fig.redo()
        assert above.get_xlim() == member.get_xlim() == (8, 2)
        assert left.get_ylim() == member.get_ylim() == (9, 3)
        member.set_xlim(3, 7)
        member.set_ylim(4, 5)
        assert above.get_xlim() == member.get_xlim() == (3, 7)
        assert left.get_ylim() == member.get_ylim() == (4, 5)


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_only_topology_edits_need_an_extra_read_to_refresh_axes(backend, monkeypatch):
    with fg.Figure(backend=backend) as fig:
        main = fig.axes[0]
        main.imshow([[1, 2], [3, 4]])
        engine = fig._native
        reads = []

        class CountSnapshots:
            def __getattr__(self, name):
                return getattr(engine, name)

            def settings_json(self):
                reads.append(None)
                return engine.settings_json()

        change = fig.get_settings()
        change["config"]["bottom_x"]["inverted"] = True
        with monkeypatch.context() as patch:
            patch.setattr(fig, "_native", CountSnapshots())
            fig.apply_settings(change)
            assert len(reads) == 1  # Previous state for validation and rollback.
            assert fig.axes == [main]
            twin = main.twinx(id="second")
            assert fig.axes == [main, twin]
            fig.undo()
            assert fig.axes == [main]
            fig.redo()
            assert fig.axes == [main, twin]


def test_notebook_skips_unrelated_label_work_but_formats_mixed_panels(monkeypatch):
    with fg.Figure(backend="webgpu", grid=[["field", "categories"]]) as fig:
        field, categories = fig.axes
        original = _native.format_value_labels_json
        calls = []

        def counted(*args):
            calls.append(None)
            return original(*args)

        monkeypatch.setattr(_native, "format_value_labels_json", counted)
        column = fig._native._label_column

        def read_values(*args):
            calls.append(args)
            return column(*args)

        monkeypatch.setattr(fig._native, "_label_column", read_values)
        field.imshow([[1, 2], [3, 4]])
        field.set_title("Signal")
        field.set_xlim(0.1, 0.9)
        assert not calls
        artist = categories.bar(["A", "B"], [8, 9])
        assert calls == [(artist.id + "/y", None)]
        cell = categories.chart.cell("category_0", artist.id)
        cell.set_label("Measured")
        field.set_title("Edited")
        assert cell.get_label() == "Measured"


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_batch_resolves_each_shared_axis_edit_before_the_next(backend):
    fig, (root, member) = fg.subplots(1, 2, backend=backend, sharex=True)
    with fig:
        before, revision = fig.get_settings(), fig.revision
        with fig.batch_update():
            root.set_xlim(1, 8)
            member.invert_xaxis()
            assert root.get_xlim() == member.get_xlim() == (8, 1)
            root.set_xlim(right=2)
            assert root.get_xlim() == member.get_xlim() == (8, 2)
            with pytest.raises(RuntimeError, match="rollback"):
                with fig.batch_update():
                    member.invert_xaxis()
                    assert root.get_xlim() == member.get_xlim() == (2, 8)
                    raise RuntimeError("rollback")
            assert root.get_xlim() == member.get_xlim() == (8, 2)
            member.set_xlim_without_tick_auto(3, 7)
            assert root.get_xlim() == member.get_xlim() == (7, 3)
            member.set_xscale("log")
            assert root.get_xscale() == member.get_xscale() == "log"
            assert fig.revision == revision
        assert fig.revision == revision + 1
        assert root.get_xlim() == member.get_xlim() == (7, 3)
        assert root.get_xscale() == member.get_xscale() == "log"
        fig.undo()
        assert fig.get_settings() == before


def test_unrelated_batched_styles_do_not_serialize_shared_axes(monkeypatch):
    fig, (left, right) = fg.subplots(1, 2, backend="webgpu", sharex=True)
    with fig:
        def unexpected(*args):
            pytest.fail("unrelated edits do not need a subplot link pass")

        monkeypatch.setattr(_native, "_sync_subplot_links_json", unexpected)
        with fig.batch_update():
            left.set_title("Left")
            right.set_title("Right")
