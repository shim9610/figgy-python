"""Real radial shader output, bounded data validation and style replay."""
import copy
import hashlib
import numpy as np
import pytest
import figgyplot as figgy


def make(values=(40, 25, 20, 15), **kwargs):
    fig = figgy.Figure(backend="native")
    try:
        fig.axes[0].pie(values, labels=["Search", "Direct", "Email", "Other"], **kwargs)
        fig.axes[0].set_title("Traffic share", fontsize=18)
        return fig
    except BaseException:
        fig.close()
        raise


def test_pie_donut_render_and_data_ownership():
    values = np.array([40., 25., 20., 15.])
    with make(values) as pie, make(inner_radius=0.5) as donut:
        values[:] = -100
        assert [s["value"] for s in pie.get_settings()["radial"]["slices"]] == [40, 25, 20, 15]
        a, b = pie.render_rgba(), donut.render_rgba()
        assert a.shape == b.shape == (600, 960, 4)
        assert np.count_nonzero(a != b) > 10_000
        assert pie.info["columns"] == donut.info["columns"] == 0
        assert pie.info["gpu_context_id"] == donut.info["gpu_context_id"]
        assert pie.render_rgba(scale=2).shape == (1200, 1920, 4)


def test_radial_invalid_edits_are_atomic_and_families_cannot_mix():
    with make(inner_radius=0.5) as fig:
        before, revision = fig.get_settings(), fig.revision
        for edit in [lambda: fig.set_radial_style(material="wood", depth=2),
                     lambda: fig.configure_radial(kind={"Donut": {"inner_radius": 0.99}}),
                     lambda: fig.configure_radial(slices={0: {"value": 100}}),
                     lambda: fig.configure_radial(slices={4: {"label": "Invalid"}}),
                     lambda: fig.axes[0].plot([0, 1], [0, 1]),
                     lambda: fig.axes[0].set_xlim(0, 2),
                     lambda: fig.axes[0].set_ylabel("Ignored"),
                     lambda: fig.axes[0].legend(),
                     lambda: fig.update("axis_left", color="red"),
                     lambda: fig.set_draw_style("sketch")]:
            with pytest.raises(ValueError): edit()
            assert fig.get_settings() == before and fig.revision == revision
        bad = copy.deepcopy(before)
        bad["radial"]["slices"][0]["value"] = -1
        with pytest.raises(ValueError): fig.apply_settings(bad)
        assert fig.get_settings() == before
    with figgy.Figure(backend="native") as fig:
        fig.axes[0].plot([0, 1], [0, 1])
        before = fig.get_settings()
        with pytest.raises(ValueError, match="separate Figure"): fig.axes[0].pie([1, 2])
        assert fig.get_settings() == before
    with figgy.Figure(backend="webgpu") as fig:
        fig.axes[0].pie([1, 2])
        fig.axes[0].set_title("Browser radial")
        assert ''.join(s['text'] for s in fig.get_settings()['radial']['chart_title']['text']['segments']) == 'Browser radial'


@pytest.mark.parametrize("values", [[-1, 2], [0, 0], [1, float("nan")], [1]*65])
def test_invalid_radial_values(values):
    with figgy.Figure(backend="native") as fig:
        before = fig.get_settings()
        with pytest.raises(ValueError): fig.axes[0].pie(values)
        assert fig.get_settings() == before


def test_materials_are_actual_different_shader_outputs():
    with make(inner_radius=0.5, tilt=55, depth=0.16, shadow=True,
              inner_corner=0.045, outer_corner=0.045) as fig:
        hashes = set()
        for material in ["flat", "matte", "ceramic", "brushed_metal", "paper", "wood",
                         "satin_metal", "toon", "enamel", "hatch", "pearl"]:
            fig.set_radial_style(material=material, texture_strength=0.8)
            hashes.add(hashlib.sha256(fig.render_rgba().tobytes()).hexdigest())
        assert len(hashes) == 11
        assert fig.info["column_uploads"] == 0


def test_radial_code_replay_preserves_new_values_and_shared_device():
    with make(inner_radius=0.5, material="pearl", tilt=55, depth=0.16) as source, make() as replay:
        source.configure_radial(slices={0: {"explode": 0.08}})
        source.set_radial_style(texture_strength=0.8)
        code = source.to_code(mode='exact')
        assert "configure_radial" in code and "'value':" not in code
        exec(code, {"fig": replay})
        assert source.get_settings()["radial"] == replay.get_settings()["radial"]
        np.testing.assert_array_equal(source.render_rgba(), replay.render_rgba())
    with make(inner_radius=0.5, material="pearl") as source, make((10, 20, 30, 40)) as replay:
        exec(source.to_code(mode='exact'), {"fig": replay})
        assert [s["value"] for s in replay.get_settings()["radial"]["slices"]] == [10, 20, 30, 40]
        assert replay.get_settings()["radial"]["style"]["material"] == "Pearl"
    with figgy.Figure(backend="native") as source, figgy.Figure(backend="native") as replay:
        source.axes[0].pie([1, 1])
        replay.axes[0].pie([0, 2])
        assert source.select(600, 300)["index"] == 0
        exec(source.to_code(mode='exact'), {"fig": replay})
        assert [s["value"] for s in replay.get_settings()["radial"]["slices"]] == [0, 2]
        assert replay.get_settings()["radial"]["interaction"]["selected"] is None


def test_radial_pick_prepare_and_explicit_value_replacement():
    with figgy.Figure(backend="native") as fig:
        artist = fig.axes[0].pie([1, 1], labels=["First", "Second"])
        picked = fig.select(600, 300)
        assert picked["index"] == 0 and picked["label"] == "First" and picked["value"] == 1
        assert fig.selection_bounds() is None
        assert fig.info["rgba_readbacks"] == 0
        artist.set_slice(0, material="pearl")
        assert fig.get_settings()["radial"]["slices"][0]["style"]["material"] == "Pearl"
        artist.set_values([0, 2])
        assert fig.get_settings()["radial"]["interaction"]["selected"] is None
        assert fig.prepare()["ready"]
        assert fig.info["rgba_readbacks"] == 1
        assert fig.info["allocation_mode"] == "bounded"


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("mode", ["api", "exact"])
@pytest.mark.parametrize("compact", [True, False])
def test_radial_replay_matches_the_whole_tree_before_editing(backend, mode, compact):
    with figgy.Figure(backend=backend) as source, figgy.Figure(
        backend=backend, figsize=(5, 4)
    ) as target:
        source.axes[0].pie([3, 3, 2], labels=list("ABC"), label_format="percent")
        target.axes[0].pie([7, 7, 6])

        def recipe():
            code = source.to_code(mode=mode, compact=compact)
            assert "'value':" not in code
            return code

        def reject(figure, code, reason):
            before, revision = figure.get_settings(), figure.revision
            with pytest.raises(ValueError, match=reason):
                exec(code, {"fig": figure})
            assert figure.get_settings() == before
            assert figure.revision == revision

        flat = recipe()
        source.axes[0].chart.set_split(1, [1, 2], labels=["one", "two"], inner_radius=0.3)
        detail = recipe()
        reject(target, detail, "split")
        target.axes[0].chart.set_split(0, [4, 3])
        reject(target, flat, "split")
        reject(target, detail, "split")
        target.axes[0].chart.set_split(1, [1, 2, 4])
        reject(target, detail, "split")
        target.axes[0].chart.set_split(1, [4, 3])
        revision = target.revision
        exec(detail, {"fig": target})
        assert target.revision == revision + 1
        chart = target.get_settings()["radial"]
        assert [s["value"] for s in chart["slices"]] == [7, 7, 6]
        assert [s["label"] for s in chart["slices"]] == list("ABC")
        assert chart["split"]["kind"] == source.get_settings()["radial"]["split"]["kind"]
        children = chart["split"]["children"]
        assert [s["value"] for s in children] == [4, 3]
        assert [s["label"] for s in children] == ["one", "two"]
        assert [s["text"] for s in children] == ["57.1%", "42.9%"]
        for count in (2, 4):
            with figgy.Figure(backend=backend, figsize=(5, 4)) as other:
                other.axes[0].pie([1] * count)
                reject(other, flat, "same slice count")


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("variable", ["len", "any", "_radial", "ValueError"])
def test_pie_recipe_accepts_valid_names_and_resets_old_label_text(backend, variable):
    with figgy.Figure(backend=backend) as source, figgy.Figure(backend=backend) as target:
        source.axes[0].pie([2, 3], label_format="percent")
        artist = target.axes[0].pie([9, 1])
        artist.set_slice(0, text="Old manual label")
        code = source.to_code(variable)
        exec(code, {variable: target})
        assert target.get_settings()["radial"]["slices"][0]["text"] == "90%"
        with figgy.Figure(backend=backend) as other:
            other.axes[0].pie([1, 1, 1])
            with pytest.raises(ValueError, match="same slice count"):
                exec(code, {variable: other})


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_radial_generated_labels_follow_edits_and_explicit_text_survives(backend):
    with figgy.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        artist = ax.pie([3, 3, 2], labels=list("ABC"))
        artist.set_slice(0, text="A\n37.5%")  # Intentionally identical to the initial label.
        ax.chart.slice(1).set_label("second")
        artist.set_values([3, 2, 5])
        before = fig.get_settings()
        assert [s["text"] for s in before["radial"]["slices"]] == [
            "A\n37.5%", "second\n20%", "C\n50%"
        ]
        fig.edit_property("bounded/series/slice_0_2", "Slice/value", 3, expected_revision=fig.revision)
        assert [s["text"] for s in fig.get_settings()["radial"]["slices"]] == [
            "A\n37.5%", "second\n25%", "C\n37.5%"
        ]
        fig.undo()
        assert fig.get_settings() == before
        fig.configure_radial(label_format="Percent")
        for mode in ("api", "exact"):
            with figgy.Figure(backend=backend) as target:
                target.axes[0].pie([1, 2, 1])
                exec(fig.to_code(mode=mode), {"fig": target})
                slices = target.get_settings()["radial"]["slices"]
                assert [s["text"] for s in slices] == ["A\n37.5%", "50%", "25%"]
                assert not slices[0].get("text_generated")


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_radial_document_replay_preserves_values_and_reset_preserves_split(backend):
    with figgy.Figure(backend=backend) as source, figgy.Figure(backend=backend) as target:
        source.axes[0].pie([3, 3], label_format="percent")
        source.axes[0].chart.set_split(1, [1, 2])
        target.axes[0].pie([1, 4])
        document = source.get_settings()
        before = target.get_settings()
        with pytest.raises(ValueError, match="split"):
            target.apply_settings(document, preserve_data=True)
        assert target.get_settings() == before
        target.axes[0].chart.set_split(1, [3, 1])
        target.configure_radial(reset=True)
        target.apply_settings(document, preserve_data=True)
        assert source.get_settings() == document
        radial = target.get_settings()["radial"]
        assert [(s["value"], s["text"]) for s in radial["slices"]] == [(1, "20%"), (4, "80%")]
        assert [(s["value"], s["text"]) for s in radial["split"]["children"]] == [
            (3, "75%"), (1, "25%")
        ]


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_sunburst_reset_style_restores_nested_automatic_labels(backend):
    with figgy.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        ax.sunburst([{"label": "All", "children": [
            {"label": "A", "value": 2}, {"label": "B", "value": 3},
        ]}])
        state = fig.get_settings()
        first = state["radial"]["slices"][0]["children"][0]
        first.update(text="Manual", text_generated=False)
        fig.apply_settings(state)
        assert fig.get_settings()["radial"]["slices"][0]["children"][0]["text"] == "Manual"
        ax.chart.reset_style()
        children = fig.get_settings()["radial"]["slices"][0]["children"]
        assert [s["value"] for s in children] == [2, 3]
        assert all(s["text_generated"] for s in children)
        assert children[0]["text"] == "A\n40%"


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_radial_replay_detects_added_descendants_and_preserves_nested_values(backend):
    def tree(a, b, deeper):
        leaf = {"label": "A", "value": a}
        if deeper:
            leaf["children"] = [{"label": "child", "value": a}]
        return [{"label": "All", "children": [leaf, {"label": "B", "value": b}]}]

    with figgy.Figure(backend=backend) as source, figgy.Figure(backend=backend) as target:
        source.axes[0].sunburst(tree(2, 3, False))
        target.axes[0].sunburst(tree(4, 6, True))
        for mode in ("api", "exact"):
            for a, b in ((source, target), (target, source)):
                before, revision = b.get_settings(), b.revision
                with pytest.raises(ValueError, match="hierarchy"):
                    exec(a.to_code(mode=mode), {"fig": b})
                assert (b.get_settings(), b.revision) == (before, revision)
        with figgy.Figure(backend=backend) as flat:
            flat.axes[0].pie([1])
            with pytest.raises(ValueError, match="hierarchy"):
                exec(flat.to_code(), {"fig": source})
        with figgy.Figure(backend=backend) as other:
            other.axes[0].sunburst(tree(9, 8, True))
            exec(target.to_code(), {"fig": other})
            root = other.get_settings()["radial"]["slices"][0]
            assert root["value"] == 17
            assert [n["value"] for n in root["children"]] == [9, 8]
            assert root["children"][0]["children"][0]["value"] == 9


@pytest.mark.parametrize('backend', ['native', 'webgpu'])
@pytest.mark.parametrize('compact', [True, False])
def test_exact_sunburst_replay_restores_themed_document(backend, compact):
    with figgy.Figure(backend=backend) as source, figgy.Figure(backend=backend) as target:
        for fig in (source, target):
            fig.axes[0].sunburst([{'label': 'All', 'children': [
                {'label': 'A', 'value': 2}, {'label': 'B', 'value': 3},
            ]}])
        source.set_theme('warm-paper').tight_layout()
        target.set_theme('midnight')
        assert source.get_settings()['background'] != target.get_settings()['background']
        exec(source.to_code(mode='exact', compact=compact), {'fig': target})
        assert target.get_settings() == source.get_settings()
