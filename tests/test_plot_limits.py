"""Regression tests for plot construction and host-side allocation limits."""
import numpy as np
import pytest

import figgyplot as fg
from figgyplot import _advanced


@pytest.mark.parametrize("axis", ["x", "y"])
@pytest.mark.parametrize("method", ["plot", "scatter"])
def test_log_switch_preserves_visible_markers(axis, method):
    def render(log_first):
        with fg.Figure(figsize=(6, 4), dpi=72, backend="native") as fig:
            ax = fig.axes[0]
            scale = getattr(ax, f"set_{axis}scale")
            if log_first:
                scale("log")
            points = ([1, 2, 3, 4], [1, 0, -1, 10])
            options = dict(marker="o") if method == "plot" else {}
            getattr(ax, method)(*(points if axis == "y" else points[::-1]), color="red", **options)
            if not log_first:
                scale("log")
            return fig.render_rgba()

    # Editing an existing axis preserves its tick formatting. Compare the
    # marker pixels independently of those labels and minor ticks.
    def red(rgba):
        return (rgba[:, :, 0] > 170) & (rgba[:, :, 1] < 90) & (rgba[:, :, 2] < 90)

    markers = red(render(False))
    top, bottom = np.vsplit(markers, 2)
    assert top.any() and bottom.any()
    np.testing.assert_array_equal(markers, red(render(True)))


@pytest.fixture(params=["native", "webgpu"])
def ax(request):
    with fg.Figure(backend=request.param) as fig:
        yield fig.axes[0]


def test_canvas_limits(ax):
    for kwargs in (dict(dpi=1e9), dict(figsize=(1e12, 1)), dict(figsize=(1e308, 1))):
        with pytest.raises(ValueError, match="8192"):
            fg.Figure(**kwargs)
    before = ax.figure.get_settings()
    with pytest.raises(ValueError, match="8192"):
        ax.figure.set_size_inches(1e12, 1)
    assert ax.figure.get_settings() == before


def test_zero_area_rejected_before_colorbar(ax):
    before = ax.figure.get_settings()
    for method in (ax.tricontour, ax.tricontourf, ax.tripcolor):
        with pytest.raises(ValueError, match="nonzero area"):
            method([0, 1, 2, 1], [0, 1, 2, 0], [0, 1, 2, 3], triangles=[[0, 1, 3], [0, 1, 2]])
    assert ax.figure.get_settings() == before
    ax.tricontour([0, 1, 2], [0, 1, 0], [0, 1, 2], triangles=[[0, 1, 2]])


def test_large_bin_requests_fail_before_allocation(ax, monkeypatch):
    x = [0, 1, 2, 3, 1e12]
    before = ax.figure.get_settings()
    with monkeypatch.context() as patch:
        def unexpected(*args, **kwargs):
            pytest.fail("oversized allocation attempted")

        for name in ("linspace", "histogram", "bincount", "full"):
            patch.setattr(np, name, unexpected)
        for bins in (10_000_000, np.int64(1_000_001), range(1_000_002), "fd"):
            with pytest.raises(ValueError, match="hist bins"):
                ax.hist(x, bins=bins)
        for grid in (12000, 10**6, (8192, 513), (2, 10**9), 2.5):
            with pytest.raises(ValueError, match="gridsize"):
                ax.hexbin(x, x, gridsize=grid)
        for minimum in (-1, 0.5, True):
            with pytest.raises(ValueError, match="mincnt"):
                ax.hexbin(x, x, mincnt=minimum)
    assert ax.figure.get_settings() == before
    ax.hexbin(x, x, gridsize=(4, 3), mincnt=np.int64(0))


def test_streamplot_budget(ax, monkeypatch):
    x = np.arange(10)
    u = np.ones((10, 10))
    args = (x, x, u, u)
    before = ax.figure.get_settings()
    with monkeypatch.context() as patch:
        patch.setattr(np, "meshgrid", lambda *a, **k: pytest.fail("unexpected seed grid"))
        for opts in (dict(density=8), dict(density=1e308), dict(maxlength=1e6),
                     dict(start_points=np.zeros((4097, 2)))):
            with pytest.raises(ValueError, match="streamplot"):
                ax.streamplot(*args, **opts)
        patch.setattr(_advanced, "_MAX_TOTAL_STEPS", 3)
        with pytest.raises(ValueError, match="total steps"):
            ax.streamplot(*args, start_points=[[5, 5]])
    assert ax.figure.get_settings() == before
    ax.streamplot(*args, start_points=[[5, 5]], density=8)


@pytest.mark.parametrize("bins", ["fd", "auto", "sturges", "sqrt"])
def test_automatic_histogram_matches_numpy(ax, bins):
    samples = np.linspace(-2.0, 4.0, 53)
    counts, edges, _ = ax.hist(samples, bins=bins, range=(-1, 3))
    expected = np.histogram(samples, bins=bins, range=(-1, 3))
    np.testing.assert_array_equal(counts, expected[0])
    np.testing.assert_array_equal(edges, expected[1])


def test_histogram_estimator_preserves_float32_rounding(ax):
    samples = np.linspace(-0.1, 2.0, 4, dtype=np.float32)
    counts, edges, _ = ax.hist(samples, bins="sqrt")
    expected = np.histogram(samples, bins="sqrt")
    np.testing.assert_array_equal(counts, expected[0])
    np.testing.assert_array_equal(edges, expected[1])
