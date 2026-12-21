"""The public boundary, tick and replay paths must use the same twin axis."""

import numpy as np
import pytest

import figgyplot as fg
from figgyplot.ticker import AutoMinorLocator, MultipleLocator


@pytest.fixture(params=["native", "webgpu"])
def fig(request):
    with fg.Figure(backend=request.param, grid=[["main", "other"]], figsize=(12, 5)) as chart:
        yield chart


def scene(fig, panel):
    ax = fig.subplots[panel].axes
    ax.plot([1, 2], [2, 3], id="signal")
    twin = ax.twiny(id="frequency")
    twin.plot([600, 850], [10, 40], id="response")
    twin.set_xlim(600, 850)
    ax.set_xlim(1, 2)
    ax.set_ylim(10, 40)
    return ax, twin


@pytest.mark.parametrize("panel", ["main", "other"])
def test_twiny_axis_handles_edit_the_independent_x_and_linked_y(fig, panel):
    ax, twin = scene(fig, panel)
    np.testing.assert_equal(twin.xaxis.get_view_interval(), twin.get_xlim())
    np.testing.assert_equal(twin.yaxis.get_view_interval(), twin.get_ylim())
    before = ax._config(fig.get_settings())
    twin.xaxis.set_view_interval(700, 800)
    twin.xaxis.set_scale("log")
    twin.xaxis.set_inverted(True)
    twin.xaxis.set_layout_margin(45)
    assert ax.get_xlim() == (1, 2)
    assert twin.get_xlim() == (800, 700)
    assert twin.get_xscale() == "log" and ax.get_xscale() == "linear"
    after = ax._config(fig.get_settings())
    for key in ("bottom_x", "top_x", "left_y", "right_y"):
        assert before[key] == after[key]
    twin.yaxis.set_view_interval(12, 35)
    assert ax.get_ylim() == twin.get_ylim() == (12, 35)


def test_twiny_spines_tick_parameters_and_secondary_handles_use_the_top(fig):
    ax, twin = scene(fig, "other")
    old = ax._config(fig.get_settings())
    twin.spines["top"].set_color("red")
    twin.xaxis.set_tick_params(labelsize=11, length=7, labeltop=True)
    twin.xaxis.set_major_locator(MultipleLocator(50))
    twin.xaxis.set_minor_locator(AutoMinorLocator(5))
    twin.secondary_xaxis("top").set_xlabel("Frequency")
    state = fig.get_settings()
    new = ax._config(state)
    for key in ("bottom_x", "top_x", "left_y", "right_y"):
        assert old[key] == new[key]
    axis = twin._overlay(state)["x_axis"]
    assert axis["line_color"]["r"] == 1
    assert axis["label_style"]["font_size"] == pytest.approx(11 * fig.dpi / 72)
    assert axis["major_spacing"] == 50 and axis["minor_count"] == 4
    assert twin.get_xlabel() == "Frequency"
    assert state["identity"]["tick_modes"]["frequency"]["x_axis"] == "Fixed"
    twin.xaxis.set_tick_auto(None)
    assert "x_axis" not in fig.get_settings()["identity"]["tick_modes"].get("frequency", {})


def test_twiny_replay_preserves_both_tick_policies_and_the_parent_title(fig):
    ax, twin = scene(fig, "other")
    ax.set_xlabel("Time")
    ax.set_ylabel("Level")
    twin.xaxis.set_major_locator(MultipleLocator(50))
    twin.set_xlabel("Frequency", color="red")
    twin.yaxis.set_major_locator(MultipleLocator(5))
    twin.yaxis.set_tick_params(labelsize=10)
    expected = fig.get_settings()
    assert expected["identity"]["tick_modes"]["frequency"] == {"x_axis": "Fixed"}
    with fg.Figure(backend=fig.backend, grid=[["main", "other"]], figsize=(12, 5)) as target:
        scene(target, "other")
        code = fig.to_code()
        assert ".configure(" not in code
        exec(code, {"fig": target})
        after = target.get_settings()
        assert after["identity"]["tick_modes"] == expected["identity"]["tick_modes"]
        assert after["config"] == expected["config"]
        assert expected["series"] == after["series"]
        if fig.backend == "native":
            np.testing.assert_array_equal(fig.render_rgba(), target.render_rgba())


def test_twiny_style_token_round_trip_keeps_appearance_separate_from_limits(fig):
    _, twin = scene(fig, "other")
    twin.set_xlabel("Frequency")
    twin.set_xlim(900, 650)
    twin.xaxis.set_major_locator(MultipleLocator(25))
    twin.xaxis.set_tick_params(labelsize=17)
    twin.spines["top"].set_color("red")
    token = fg.StyleToken.from_json(fig.extract_style(scales=True, text=True).to_json())
    with fg.Figure(backend=fig.backend, grid=[["main", "other"]], figsize=(12, 5)) as target:
        _, other = scene(target, "other")
        other.set_xlabel("Local label")
        hidden = other._overlay(target.get_settings())["y_axis"]
        target.apply_style(token)
        assert other.get_xlim() == (600, 850)
        assert other.get_xlabel() == "Local label"
        layer = other._overlay(target.get_settings())
        assert layer["x_axis"]["label_style"]["font_size"] == pytest.approx(17 * target.dpi / 72)
        assert other.spines["top"].get_edgecolor()[0] == 1.0
        assert layer["y_axis"] == hidden
        target.apply_style(token, scales=True, text={"axis_titles"})
        assert other.get_xlim() == twin.get_xlim()
        assert other.get_xlabel() == "Frequency"
        state = target.get_settings()
        assert state["identity"]["tick_modes"]["frequency"] == {"x_axis": "Fixed"}
        assert other._overlay(state)["x_axis"]["major_spacing"] == 25
        assert other._overlay(state)["y_axis"] == hidden
        other.set_xlim(400, 500)
        target.apply_scales(token.scales)
        assert other.get_xlim() == twin.get_xlim()
        target.reset_style()
        assert other.get_xlim() == twin.get_xlim()
        assert other.spines["top"].get_edgecolor() != twin.spines["top"].get_edgecolor()
        assert other._overlay(target.get_settings())["y_axis"] == hidden


def test_typography_reaches_visible_twin_and_colorbar_once_without_touching_unused_axis(fig):
    ax, twin = scene(fig, "other")
    points = ax.scatter([1, 2], [2, 3], c=[0.2, 0.6])
    fig.colorbar(points, ax=ax)
    fig.artist("response").set_label("Response")
    twin.legend()
    hidden = twin._overlay(fig.get_settings())["y_axis"]
    fig.apply_style(fg.StyleToken(dict(typography=dict(font_size=13, legend_size=17))))
    state = fig.get_settings()
    overlay = twin._overlay(state)
    assert overlay["y_axis"] == hidden
    panel = ax._config(state)
    for axis in (panel["bottom_x"], panel["colorbar"]["axis"], overlay["x_axis"]):
        assert axis["label_style"]["font_size"] == pytest.approx(13 * fig.dpi / 72)
    assert overlay["legend"]["content"]["font_size"] == pytest.approx(17 * fig.dpi / 72)
