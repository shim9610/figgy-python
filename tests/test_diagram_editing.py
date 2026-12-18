"""Stable diagram handles, inspector defaults and scientific-data ownership."""

import copy
import pytest
import figgyplot as fg


def make(ax, kind):
    if kind == "energy":
        return ax.energy_levels(
            [
                dict(id="g", column="S", energy=0, label="ground"),
                dict(id="e", column="P", energy=3, label="excited"),
            ],
            transitions=[dict(id="t", lower="g", upper="e", label="line")],
            id="diagram",
        )
    return ax.feynman(
        [
            dict(id="a", role="incoming", label="electron"),
            dict(id="b", role="outgoing"),
        ],
        [dict(id="p", source="a", target="b", particle="fermion")],
        id="diagram",
    )


def body(fig):
    return next(iter(fig.get_settings()["series"][0]["render_type"].values()))


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_number_transitions_sets_arrow_colors_and_colorbar_in_one_edit(backend):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        diagram = ax.energy_levels(
            [dict(id="g", column="S", energy=0), dict(id="e", column="P", energy=3)],
            transitions=[
                dict(id="first", lower="g", upper="e", wavelength=325),
                dict(id="second", lower="g", upper="e", wavelength=326),
            ],
        )
        diagram.set_wavelength_colors("nm")
        diagram.transition("first").set_color("red")
        before = fig.get_settings()
        with pytest.raises(ValueError, match="2 distinct"):
            diagram.number_transitions(palette=["blue", "blue"])
        assert fig.get_settings() == before

        assert diagram.number_transitions() is diagram
        numbered = fig.get_settings()
        rows = body(fig)["transitions"]
        assert [(row["id"], row["value"], row["wavelength"]) for row in rows] == [
            ("first", 1, 325), ("second", 2, 326)
        ]
        arrow = body(fig)["style"]["transition"]
        assert arrow["color_by_value"] and "color_by_wavelength" not in arrow
        assert all("color" not in row for row in rows)
        bar = numbered["config"]["colorbar"]
        assert bar["visible"] and (bar["axis"]["min"], bar["axis"]["max"]) == (0.5, 2.5)
        assert bar["axis"]["major_spacing"] == 1
        assert diagram.get_clim() == (0.5, 2.5)
        stops = diagram.get_cmap()["Custom"]["stops"]
        assert stops[0] != stops[-1]
        fig.undo()
        assert fig.get_settings() == before
        fig.redo()
        assert fig.get_settings() == numbered

        diagram.number_transitions(palette=["blue", "red"], match_label_colors=True)
        rows = body(fig)["transitions"]
        stops = diagram.get_cmap()["Custom"]["stops"]
        assert all("color" not in row for row in rows)
        assert stops[0] == dict(r=0.0, g=0.0, b=1.0, a=1.0)
        assert stops[-1] == dict(r=1.0, g=0.0, b=0.0, a=1.0)
        fig.undo()
        assert fig.get_settings() == numbered


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_diagram_creation_uses_selected_theme_and_explicit_overrides(backend):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        fig.set_theme("dashboard-dark")
        diagram = ax.energy_levels(
            [dict(id="g", column="S", energy=0), dict(id="e", column="P", energy=3)],
            transitions=[dict(id="line", lower="g", upper="e", wavelength=325)],
            wavelength_labels=dict(decimals=2, fontsize=11),
        )
        style = body(fig)["style"]
        assert diagram.get_style()["color"][:3] == pytest.approx((109 / 255, 173 / 255, 1))
        text = style["wavelength_labels"]["text"]
        assert text["font"].startswith("Figgy Dashboard Sans")
        assert text["font_size"] == pytest.approx(11 * fig.dpi / 72)
        assert style["wavelength_labels"]["format"]["decimals"] == 2
        diagram.number_transitions(match_label_colors=True)
        colorbar_axis = fig.get_settings()["config"]["colorbar"]["axis"]
        assert colorbar_axis["label_style"]["color"]["r"] > 0.5
        assert colorbar_axis["title_option"]["text"]["color"]["r"] > 0.5
        fig.set_theme("midnight", preserve_series=True)
        midnight = fig.get_settings()
        assert midnight["identity"]["theme"] == "midnight"
        fig.undo()
        assert fig.get_settings()["identity"]["theme"] == "dashboard-dark"
        fig.redo()
        assert fig.get_settings() == midnight


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_bulk_transition_labels_keep_unlabelled_arrows_and_wavelengths(backend):
    with fg.Figure(backend=backend) as fig:
        diagram = fig.axes[0].energy_levels(
            [dict(id="g", column="S", energy=0), dict(id="e", column="P", energy=3)],
            transitions=[
                dict(id="one", lower="g", upper="e", wavelength=500),
                dict(id="two", lower="g", upper="e", wavelength=600),
                dict(id="note", lower="g", upper="e", label="Custom"),
            ],
        )
        before = fig.get_settings()
        diagram.set_transition_labels({"one": fg.TextRun("500 nm", color="blue")})
        assert diagram.get_elements()["transitions"] == ("one", "two", "note")
        assert "label" not in diagram.transition("two").get()
        assert diagram.transition("two").get()["wavelength"] == 600
        assert diagram.transition("note").get()["label"]["segments"][0]["text"] == "C"
        assert diagram.transition("one").get()["label"]["segments"][0]["color"]["b"] == 1
        labelled = fig.get_settings()
        exec(fig.to_code(mode="exact"), {"fig": fig})
        assert fig.get_settings() == labelled
        with pytest.raises(ValueError, match="unknown transition IDs"):
            diagram.set_transition_labels({"one": None, "missing": "No such line"})
        assert fig.get_settings() == labelled
        diagram.set_transition_labels({"one": None})
        assert fig.get_settings() == before


def test_number_transitions_keeps_existing_numeric_data():
    with fg.Figure(backend="webgpu") as fig:
        diagram = fig.axes[0].energy_levels(
            [dict(id="g", column="S", energy=0), dict(id="e", column="P", energy=3)],
            transitions=[dict(id="line", lower="g", upper="e", value=24.5)],
        )
        before = fig.get_settings()
        with pytest.raises(ValueError, match="existing transition values"):
            diagram.number_transitions()
        assert fig.get_settings() == before


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_adding_energy_series_preserves_previous_levels_and_category_labels(backend):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        red = {"r": 1.0, "g": 0.0, "b": 0.0, "a": 1.0}
        first = ax.energy_levels(
            [{"id": "ground", "column": "S", "energy": 0}],
            limits=[{"id": "ion", "energy": -10}],
            id="first",
            level={"color": red},
        )
        first_spec = fig.get_settings()["series"][0]
        categories = [{"id": "S", "label": "Singlet"}]
        fig.configure(config={"bottom_x": {"categories": categories}})
        ax.energy_levels([{"id": "excited", "column": "P", "energy": 100}], id="second")
        state = fig.get_settings()
        assert state["series"][0] == first_spec
        assert state["config"]["bottom_x"]["categories"] == [
            *categories,
            {"id": "P", "label": "P"},
        ]
        assert state["config"]["left_y"]["min"] < -10
        assert state["config"]["left_y"]["max"] > 100
        assert first.get_color() == (1.0, 0.0, 0.0, 1.0)
        assert first.get_linewidth() > 0
        if backend == "native":
            pixels = fig.render_rgba()
            assert (
                (pixels[..., 0] > 200) & (pixels[..., 1] < 70) & (pixels[..., 2] < 70)
            ).any()


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("kind", ["energy", "feynman"])
def test_default_diagram_inspector_can_edit_style_and_label_without_changing_data(
    backend, kind
):
    with fg.Figure(backend=backend) as f:
        d = make(f.axes[0], kind)
        before = f.get_settings()
        uploads = f.info.get("column_uploads")
        owner = next(o for o in f.editor_properties() if o["target"] == d.id)
        field = (
            "Appearance/style/level/width"
            if kind == "energy"
            else "Appearance/style/width"
        )
        assert any(v["id"] == field for v in owner["fields"])
        f.edit_property(owner["id"], field, 4)
        assert d.get_linewidth() == pytest.approx(4 * 72 / f.dpi)
        after = f.get_settings()
        assert f.info.get("column_uploads") == uploads
        key = "levels" if kind == "energy" else "vertices"
        assert (
            body(f)[key] == next(iter(before["series"][0]["render_type"].values()))[key]
        )
        f.undo()
        assert f.get_settings() == before
        f.redo()
        assert f.get_settings() == after
        label = f"Appearance/{key}/0/label/plain_text"
        owner = next(o for o in f.editor_properties() if o["target"] == d.id)
        assert any(v["id"] == label for v in owner["fields"])
        f.edit_property(owner["id"], label, "Edited")
        assert (
            "".join(s["text"] for s in body(f)[key][0]["label"]["segments"]) == "Edited"
        )
        if backend == "native":
            assert f.export("svg").startswith("<?xml") or "<svg" in f.export("svg")


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_energy_handles_keep_ids_and_nist_records_and_replay(backend):
    with fg.Figure(backend=backend) as f:
        d = make(f.axes[0], "energy")
        assert f.artist("diagram") is d
        before = copy.deepcopy(body(f))
        d.set_color("red").set_linewidth(2)
        level = d.level("g")
        assert level.set_label(fg.TextRun("Ground", bold=True), fontsize=12) is level
        level.set_label_offset((2, 3))
        assert level.get_label_offset() == pytest.approx((2, 3))
        d.transition("t").set_label("Photon").set_endpoints("g", "e")
        assert [x["energy"] for x in body(f)["levels"]] == [
            x["energy"] for x in before["levels"]
        ]
        state = f.get_settings()
        state["series"][0]["render_type"]["EnergyLevels"]["levels"].reverse()
        f.apply_settings(state)
        level.set_energy(0.25)
        assert next(r for r in body(f)["levels"] if r["id"] == "g")["energy"] == 0.25
        level.select(label=True)
        assert (
            f.get_settings()["config"]["picked_data"]["refs"][0]["category_index"] == 1
        )
        checkpoint = f.get_settings()
        with pytest.raises(ValueError):
            d.transition("t").set_endpoints("missing", "e")
        with pytest.raises(ValueError):
            d.level("missing")
        with pytest.raises(AttributeError):
            level.set_style(color="blue")
        assert f.get_settings() == checkpoint
        exec(f.to_code(mode="exact"), {"fig": f})
        assert f.get_settings() == checkpoint


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_feynman_handles_support_geometry_inheritance_and_atomic_undo(backend):
    with fg.Figure(backend=backend, dpi=144) as f:
        d = make(f.axes[0], "feynman")
        d.set_layout(direction="bottom-to-top")
        v = d.vertex("a")
        v.set_position((0, 0)).set_label("Incoming").set_label_offset((2, 3))
        assert v.get_position() == [0, 0]
        p = d.propagator("p")
        assert (
            p.set_bend(20).set_particle("photon").set_color("red").set_linewidth(2) is p
        )
        assert p.get()["particle"] == "Photon" and p.get()["width_px"] == 4
        p.reset_style()
        assert p.get().get("color") is None and p.get().get("width_px") is None
        old = f.get_settings()
        v.set_position((0.1, 0.2))
        f.undo()
        assert f.get_settings() == old
        v.set_position(None)
        assert v.get_position() is None
        before = f.get_settings()
        with pytest.raises(ValueError):
            p.set_endpoints("a", "missing")
        with pytest.raises(ValueError):
            p.set_particle("typo")
        with pytest.raises(ValueError):
            v.set_position((float("nan"), 0))
        assert f.get_settings() == before
        p.select()
        assert (
            f.get_settings()["config"]["picked_data"]["refs"][0]["kind"]
            == "feynman_propagator"
        )
        if backend == "native":
            assert f.export("pdf").startswith(b"%PDF")


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_feynman_first_position_edit_retains_renderer_layout(backend):
    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        diagram = make(ax, "feynman")
        before = fig.get_settings()
        diagram.vertex("b").set_position((1.15, 1.5))
        assert diagram.vertex("a").get_position() == [0, 0.5]
        assert diagram.vertex("b").get_position() == [1.15, 1.5]
        assert ax.get_xlim()[1] > 1.15
        assert ax.get_ylim()[1] > 1.5
        fig.undo()
        assert fig.get_settings() == before


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_artist_setters_return_the_selected_handle(backend):
    with fg.Figure(backend=backend) as f:
        (line,) = f.axes[0].plot([0, 1], [1, 2])
        assert (
            line.set_color("red").set_linewidth(2).set_label("Signal").set(alpha=0.5)
            is line
        )


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_diagram_input_aliases_and_styled_labels_are_not_mutated(backend):
    vertices = [
        dict(
            id="a", role="incoming", label=fg.TextRun("e", fontsize=9, script="super")
        ),
        dict(id="b", role="outgoing"),
    ]
    edges = [
        dict(
            id="p",
            from_="a",
            target="b",
            particle="anti_fermion",
            momentum=dict(label=fg.TextRun("q", fontsize=8), side="right"),
        )
    ]
    before = copy.deepcopy((vertices, edges))
    with fg.Figure(backend=backend, dpi=144) as f:
        d = f.axes[0].feynman(vertices, edges)
        assert body(f)["vertices"][0]["label"]["segments"][0]["font_size"] == 18
        assert body(f)["propagators"][0]["particle"] == "AntiFermion"
        assert (
            body(f)["propagators"][0]["momentum"]["label"]["segments"][0]["font_size"]
            == 16
        )
        assert (vertices, edges) == before


@pytest.mark.parametrize("horizontal", [False, True])
@pytest.mark.parametrize("mode", ["grouped", "stacked", "percent_stacked"])
def test_category_fit_matches_native_after_mode_and_orientation_changes(
    horizontal, mode
):
    states = []
    for backend in ("native", "webgpu"):
        with fg.Figure(backend=backend) as f:
            ax = f.axes[0]
            ax.bar(["A", "B"], [[1, 9], [9, 1]])
            if backend == "webgpu":
                f._native.acknowledged()
            if horizontal:
                ax.chart.set_orientation("horizontal")
            ax.chart.set_mode(mode)
            (ax.set_xlim if horizontal else ax.set_ylim)(-100, 200)
            ax.fit()
            states.append((ax.get_xlim if horizontal else ax.get_ylim)())
    assert states[1] == pytest.approx(states[0])


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_box_fit_follows_current_orientation_after_transfer_release(backend):
    with fg.Figure(backend=backend) as f:
        ax = f.axes[0]
        ax.boxplot([[1, 2, 4], [2, 5, 9]])
        if backend == "webgpu":
            f._native.acknowledged()
        ax.chart.set_orientation("horizontal")
        ax.set_xlim(-10, 10)
        ax.fit()
        assert ax.get_xlim() == pytest.approx((0.6, 9.4))
        ax.chart.set_orientation("vertical")
        ax.set_ylim(-10, 10)
        ax.fit()
        assert ax.get_ylim() == pytest.approx((0.6, 9.4))


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_raincloud_orientation_changes_in_place(backend):
    from figgyplot.ticker import MultipleLocator

    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        cloud = ax.raincloud([[1, 2, 4], [3, 8, 9, 10]], labels=["A", "B"])
        ax.set(xlabel="Group", ylabel="Value")
        ax.yaxis.set_major_locator(MultipleLocator(2))
        ax.xaxis.set_category_window(-0.5, 0.5)
        if backend == "webgpu":
            fig._native.acknowledged()
        before = fig.get_settings()
        assert cloud.set_orientation("horizontal") is cloud
        after = fig.get_settings()
        assert after["series"] == before["series"]
        assert after["config"]["left_y"]["category_window"] == [-0.5, 0.5]
        assert [row["label"] for row in after["config"]["left_y"]["categories"]] == ["A", "B"]
        assert ax.get_xlabel() == "Value" and ax.get_ylabel() == "Group"
        assert after["config"]["bottom_x"]["major_spacing"] == 2
        assert after["identity"]["tick_modes"]["main"]["bottom_x"] == "Fixed"
        fig.undo()
        assert fig.get_settings() == before


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_marker_and_label_style_chains_preserve_row_identity(backend):
    with fg.Figure(backend=backend) as f:
        d = make(f.axes[0], "feynman")
        v = d.vertex("a")
        assert (
            v.set_role("internal")
            .set_marker("blob", radius=5, facecolor="red")
            .set_label("q")
            .set_label_style(fontsize=12)
            is v
        )
        assert v.get()["id"] == "a" and v.get_label() == "q"
        checkpoint = f.get_settings()
        with pytest.raises(ValueError):
            v.set_marker("blob")
        with pytest.raises(ValueError):
            v.set_marker("dot", radius=5)
        assert f.get_settings() == checkpoint


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_diagram_opacity_and_momentum_are_editable_without_raw_settings(backend):
    with fg.Figure(backend=backend, dpi=144) as f:
        d = make(f.axes[0], "feynman")
        assert d.set(alpha=0.4).set_linewidth(2) is d
        assert body(f)["style"]["color"]["a"] == pytest.approx(0.4)
        p = d.propagator("p")
        assert (
            p.set_momentum(
                fg.TextRun("q", fontsize=9),
                side="right",
                reversed=True,
                label_offset=(3, -2),
            )
            is p
        )
        momentum = p.get()["momentum"]
        assert momentum["side"] == "Right" and momentum["reversed"]
        assert momentum["label_offset"] == [6, -4]
        assert momentum["label"]["segments"][0]["font_size"] == 18
        assert p.set_momentum().get().get("momentum") is None
        checkpoint = f.get_settings()
        with pytest.raises(TypeError):
            p.set_momentum("q", reversed="yes")
        assert f.get_settings() == checkpoint


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("kind", ["categorical", "boxplot", "radar"])
def test_series_name_editor_materializes_optional_rich_label_atomically(backend, kind):
    with fg.Figure(backend=backend) as f:
        ax = f.axes[0]
        if kind == "categorical":
            ax.bar(["A", "B"], [2, 4])
        elif kind == "boxplot":
            ax.boxplot([[1, 2, 3], [2, 4, 6]])
        else:
            ax.radar(["A", "B", "C"], [2, 4, 3])
        initial = f.get_settings()
        initial["series"][0]["label"] = None
        f.apply_settings(initial)
        before = f.get_settings()
        id = before["series"][0]["series_id"]
        owner = next(o for o in f.editor_properties() if o["id"] == "series/" + id)
        field = "Series/label/plain_text"
        assert next(v for v in owner["fields"] if v["id"] == field)["value"] == ""
        f.edit_property(owner["id"], field, "Measurements")
        assert f.artist(id).get_label() == "Measurements"
        assert (
            f.get_settings()["series"][0]["render_type"]
            == before["series"][0]["render_type"]
        )
        f.undo()
        assert f.get_settings() == before


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_feynman_editor_optional_overrides_and_momentum_use_valid_model_choices(
    backend,
):
    with fg.Figure(backend=backend) as f:
        d = f.axes[0].feynman(
            [dict(id="a"), dict(id="b")],
            [dict(id="p", source="a", target="b", particle="fermion")],
            id="diagram",
        )
        before = f.get_settings()
        owner = "series/diagram"

        def field(name):
            return next(
                v
                for o in f.editor_properties()
                if o["id"] == owner
                for v in o["fields"]
                if v["id"] == name
            )

        def edit(name, value):
            f.edit_property(owner, name, value)

        marker = "Appearance/vertices/0/marker"
        assert field(marker)["value"] == "Inherit"
        assert field(marker)["choices"] == [
            "Inherit",
            "Hidden",
            "Dot",
            "Cross",
            "CircledCross",
            "Blob",
        ]
        assert field("Appearance/vertices/0/role")["value"] == "Internal"
        with pytest.raises(ValueError):
            edit(marker, "Circle")
        assert f.get_settings() == before
        edit(marker, "Blob")
        edit(marker + "/Blob/radius_px", 6)
        edit(marker + "/Blob/fill/enabled", True)
        assert d.vertex("a").get()["marker"]["Blob"]["radius_px"] == 6
        edit(marker, "Inherit")
        assert d.vertex("a").get().get("marker") is None
        base = "Appearance/propagators/0/"
        edit(base + "momentum/enabled", True)
        assert field(base + "momentum/side")["choices"] == ["Left", "Right"]
        assert field(base + "momentum/side")["value"] == "Left"
        edit(base + "momentum/side", "Right")
        edit(base + "momentum/reversed", True)
        edit(base + "momentum/label/plain_text", "q")
        assert d.propagator("p").get()["momentum"]["reversed"]
        edit(base + "width_px/enabled", True)
        edit(base + "width_px/value", 4)
        edit(base + "color/enabled", True)
        edit(base + "color/value", dict(r=0.2, g=0.4, b=0.8, a=1))
        assert d.propagator("p").get()["width_px"] == 4
        edit(base + "width_px/enabled", False)
        edit(base + "color/enabled", False)
        assert d.propagator("p").get().get("width_px") is None
        edit(base + "bend/enabled", True)
        edit(base + "bend/value", 20)
        assert d.propagator("p").get()["bend"] == 20
        edit(base + "bend/enabled", False)
        edit(base + "momentum/enabled", False)
        assert d.propagator("p").get().get("momentum") is None
        while f.edit_history["can_undo"]:
            f.undo()
        assert f.get_settings() == before


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_new_diagram_labels_inherit_their_own_panel_typography(backend):
    with fg.Figure(backend=backend, grid=[["main", "right"]]) as f:
        state = f.get_settings()
        state["config"]["subplots"][0]["config"]["legend"]["content"]["font_size"] = 31
        f.apply_settings(state)
        d = f.subplots["right"].axes.feynman([dict(id="a")], [], id="diagram")
        owner = next(o for o in f.editor_properties() if o["id"] == "series/diagram")
        assert (
            next(
                v["value"]
                for v in owner["fields"]
                if v["id"] == "Appearance/vertices/0/label/font_size"
            )
            == 31
        )
        f.edit_property(owner["id"], "Appearance/vertices/0/label/plain_text", "E")
        assert d.vertex("a").get()["label"]["font_size"] == 31
        assert f.get_settings()["config"]["legend"]["content"]["font_size"] != 31


@pytest.mark.parametrize("backend", ["native", "webgpu"])
@pytest.mark.parametrize("kind", ["categorical", "boxplot"])
def test_cell_label_handles_edit_one_category_and_preserve_other_values(backend, kind):
    with fg.Figure(backend=backend) as f:
        ax = f.axes[0]
        if kind == "categorical":
            ax.bar(["A", "B"], [2, 4])
        else:
            ax.boxplot([[1, 2, 3], [2, 4, 6]])
        state = f.get_settings()
        sid = state["series"][0]["series_id"]
        before = next(iter(state["series"][0]["render_type"].values()))["labels"].get(
            "text", []
        )
        handle = ax.chart.cell("category_0", sid)
        assert handle.set_label("Measured").set_color("red") is handle
        assert handle.get_label() == "Measured"
        after = next(iter(f.get_settings()["series"][0]["render_type"].values()))[
            "labels"
        ]["text"]
        assert after[1:] == before[1:]
        assert handle.set_label(None).get_label() == ""
        assert ax.chart.series(sid).get_label() == f.artist(sid).get_label()


@pytest.mark.parametrize(
    "reference, record_id",
    [
        ({"kind": "histogram_bin", "bin_index": 0}, "g"),
        ({"kind": "point", "point_index": 0}, "t"),
        ({"kind": "value_label", "category_index": 0, "part": "level"}, "g"),
    ],
)
def test_native_energy_selection_resolves_public_source_records(reference, record_id):
    with fg.Figure(backend="native") as f:
        make(f.axes[0], "energy")
        source = body(f)
        f.axes[0].energy_levels(
            source["levels"], transitions=source["transitions"], id="alias"
        )
        state = f.get_settings()
        alias = state["series"][1]["render_type"]["EnergyLevels"]
        alias.update(source="diagram", levels=[], transitions=[], limits=[], bands=[])
        state["config"]["picked_data"] = {"refs": [dict(reference, series_id="alias")]}
        f.apply_settings(state)
        import json

        details = json.loads(f._native.selection_details_json())
        assert details["record"]["id"] == record_id
        assert details["series_id"] == "alias"
        assert f.info["column_uploads"] == 0
