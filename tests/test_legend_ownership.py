"""Legend entry handles must edit the rich text that the renderer draws."""

import pytest

import figgyplot as fg


@pytest.fixture(params=["native", "webgpu"])
def fig(request):
    with fg.Figure(backend=request.param, grid=[["left", "right"]], figsize=(12, 5)) as figure:
        yield figure


def content(ax):
    state = ax.figure.get_settings()
    owner = ax._overlay(state) if ax.overlay_id else ax._config(state)
    return owner["legend"]["content"]["segments"]


def wording(ax):
    return "".join(s["text"] for s in content(ax))


@pytest.mark.parametrize("panel", ["left", "right"])
def test_artist_lists_belong_to_one_layer_and_legends_keep_panel_scope(fig, panel):
    ax = fig.subplots[panel].axes
    axes = (ax, ax.twinx(id="pressure"), ax.twiny(id="length"))
    handles = []
    for i, owner in enumerate(axes):
        line, = owner.plot([1, 2], [2, 3], label=f"Trace {i}")
        points = owner.scatter([1, 2], [2, 3], label=f"Points {i}")
        handles.append((line, points))
    for owner, (line, points) in zip(axes, handles):
        assert owner.get_lines() == [line]
        assert owner.collections == [points]
        owner.legend()
    assert len(ax.get_legend().get_texts()) == 6
    assert len(axes[1].get_legend().get_texts()) == 2
    before = fig.get_settings()
    entries = axes[2].get_legend().get_texts()
    entries[0].set_text("Wavelength")
    assert "Wavelength" in wording(axes[2]) and "Wavelength" in wording(ax)
    assert "Wavelength" not in wording(axes[1])
    assert "Trace 2" not in wording(ax)
    after = fig.get_settings()
    fig.undo()
    assert fig.get_settings() == before
    fig.redo()
    assert fig.get_settings() == after


def test_label_edits_update_drawn_text_and_preserve_custom_keys(fig):
    ax = fig.subplots["right"].axes
    line, = ax.plot([0, 1], [0, 1], label="Old")
    points = ax.scatter([0, 1], [1, 0], label="Other")
    legend = ax.legend()
    entry = legend.get_texts()[0]
    entry.set(text="New\nname", color="red", fontsize=12, fontweight="bold")
    assert "Old" not in wording(ax) and "New\nname" in wording(ax)
    char = next(s for s in content(ax) if s["text"] == "N")
    assert char["bold"] and char["color"]["r"] == 1
    assert char["font_size"] == pytest.approx(fig.dpi / 6)
    entry.set_text(["Power", fg.TextRun("!", color="blue")])
    word = next(s for s in content(ax) if s["text"] == "P")
    mark = next(s for s in content(ax) if s["text"] == "!")
    assert word["color"]["r"] == mark["color"]["b"] == 1
    assert word["font_size"] == mark["font_size"] == char["font_size"]
    points.set_label(None)
    assert "Other" not in wording(ax)
    assert [e.get_text() for e in legend.get_texts()] == ["Power!"]
    line.set_label(None)
    assert not content(ax)
    line.set_label("Back")
    assert "Back" in wording(ax)
    legend.content.set(text="Handwritten key")
    line.set_label("Different series title")
    ax.scatter([0, 1], [3, 4], label="More points")
    assert wording(ax) == "Handwritten key"


def test_generated_keys_follow_additions_and_do_not_enable_hidden_keys(fig):
    ax = fig.axes[0]
    ax.plot([1, 2], [1, 2], label="Initial")
    assert not content(ax)
    legend = ax.legend()
    ax.scatter([1, 2], [2, 3], label="Added")
    ax.fill_between([1, 2], [1, 3], [3, 4], label="Band")
    assert [entry.get_text() for entry in legend.get_texts()] == ["Initial", "Added", "Band"]
    assert all(wording(ax).count(label) == 1 for label in ("Initial", "Added", "Band"))
    assert not content(fig.axes[1])


def test_listing_legend_handles_reads_the_current_model_once(fig, monkeypatch):
    ax = fig.axes[0]
    lines = [ax.plot([0, 1], [i, i + 1], label=str(i))[0] for i in range(4)]
    legend = ax.legend()
    original = fig.get_settings
    reads = []

    def counted():
        reads.append(1)
        return original()

    monkeypatch.setattr(fig, "get_settings", counted)
    assert [t.artist for t in legend.get_texts()] == lines
    assert len(reads) == 1


def test_replaying_label_appearance_keeps_the_same_drawn_key(fig):
    def scene(f):
        ax = f.subplots["right"].axes
        ax.plot([0, 1], [1, 3], id="price", label="Price")
        ax.plot([0, 1], [2, 4], id="cost", label="Cost")
        return ax.legend()

    key = scene(fig)
    key.get_texts()[0].set(text="Revenue", color="red", fontsize=14)
    fig.artist("cost").set_label(None)
    expected = fig.get_settings()
    with fg.Figure(backend=fig.backend, grid=[["left", "right"]], figsize=(12, 5)) as target:
        scene(target)
        exec(fig.to_code(), {"fig": target})
        actual = target.get_settings()
        assert actual["series"] == expected["series"]
        assert actual["config"] == expected["config"]
        if fig.backend == "native":
            assert (fig.render_rgba() == target.render_rgba()).all()
