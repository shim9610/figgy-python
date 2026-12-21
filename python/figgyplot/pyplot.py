"""A small stateful interface familiar to matplotlib.pyplot users."""
from numbers import Integral as _Integral

from . import _document
from ._matplotlib import canvas_size as _canvas_size
from .figure import Figure, subplots as _subplots
from ._style_runtime import use_style as use_style, style_context as style_context

_figures = {}


def figure(*args, **kwargs):
    fig = Figure(*args, **kwargs)
    _figures[id(fig)] = fig
    return fig


def gcf():
    current = next(reversed(_figures.values()), None)
    return current if current is not None else figure()


def _active_axes(fig, state):
    return fig._axes_for(*_document.active_axes_ids(state))


def gca():
    """Return the current plotting layer, including a selected subplot or twin."""
    fig = gcf()
    return fig.axes[0] if len(fig.axes) == 1 else _active_axes(fig, fig.get_settings())


def subplot(nrows, ncols, index):
    """Select a one-based, row-major cell in a regular grid, creating it once."""
    nrows, ncols = _document.grid_dimensions(nrows, ncols)
    if isinstance(index, bool) or not isinstance(index, _Integral) or not 1 <= index <= nrows * ncols:
        raise ValueError("subplot() needs a one-based integer index within the grid")
    index = int(index)
    fig = gcf()
    with fig._lock:
        state = fig.get_settings()
        layout = state["identity"]["layout"]
        if layout is None and nrows * ncols == 1:
            ax = fig.axes[0]
        else:
            if layout is None:
                grid = _document.regular_grid(
                    nrows, ncols, _canvas_size(state), first=fig.axes[0].subplot_id
                )
                fig.set_layout(grid)
                state = fig.get_settings()
                layout = state["identity"]["layout"]
            grid = layout["grid"]
            if len(grid) != nrows or any(len(row) != ncols for row in grid):
                raise ValueError("subplot() must match the current grid. Use fig.set_layout() to change it.")
            row, col = divmod(index - 1, ncols)
            panel = layout["placement"].get(grid[row][col])
            if panel is None:
                raise ValueError("subplot() selected an unoccupied slot")
            ax = fig._axes_for(panel)
        if ax._activate_in(state):
            fig.apply_settings(state)
        return ax


def subplots(*args, **kwargs):
    fig, ax = _subplots(*args, **kwargs)
    _figures[id(fig)] = fig
    return fig, ax


def plot(*args, **kwargs): return gca().plot(*args, **kwargs)
def semilogx(*args, **kwargs): return gca().semilogx(*args, **kwargs)
def semilogy(*args, **kwargs): return gca().semilogy(*args, **kwargs)
def loglog(*args, **kwargs): return gca().loglog(*args, **kwargs)
def scatter(*args, **kwargs): return gca().scatter(*args, **kwargs)
def imshow(*args, **kwargs): return gca().imshow(*args, **kwargs)
def imshow_rgb(*args, **kwargs): return gca().imshow_rgb(*args, **kwargs)
def pie(*args, **kwargs): return gca().pie(*args, **kwargs)
def donut(*args, **kwargs): return gca().donut(*args, **kwargs)
def draw_style(*args, **kwargs): return gcf().set_draw_style(*args, **kwargs)
def bar(*args, **kwargs): return gca().bar(*args, **kwargs)
def barh(*args, **kwargs): return gca().barh(*args, **kwargs)
def boxplot(*args, **kwargs): return gca().boxplot(*args, **kwargs)
def bxp(*args, **kwargs): return gca().bxp(*args, **kwargs)
def errorbar(*args, **kwargs): return gca().errorbar(*args, **kwargs)
def hist(*args, **kwargs): return gca().hist(*args, **kwargs)
def stairs(*args, **kwargs): return gca().stairs(*args, **kwargs)
def contour(*args, **kwargs): return gca().contour(*args, **kwargs)
def contourf(*args, **kwargs): return gca().contourf(*args, **kwargs)
def title(*args, **kwargs): return gca().set_title(*args, **kwargs)
def xlabel(*args, **kwargs): return gca().set_xlabel(*args, **kwargs)
def ylabel(*args, **kwargs): return gca().set_ylabel(*args, **kwargs)
def xlim(*args, **kwargs):
    ax = gca()
    return ax.set_xlim(*args, **kwargs) if args or kwargs else ax.get_xlim()


def ylim(*args, **kwargs):
    ax = gca()
    return ax.set_ylim(*args, **kwargs) if args or kwargs else ax.get_ylim()


def xticks(ticks, labels=None, **kwargs):
    """Set regular major positions across the current view."""
    return gca().set_xticks(ticks, labels, **kwargs)


def yticks(ticks, labels=None, **kwargs):
    """Set regular major positions across the current view."""
    return gca().set_yticks(ticks, labels, **kwargs)


def xscale(*args, **kwargs): return gca().set_xscale(*args, **kwargs)
def yscale(*args, **kwargs): return gca().set_yscale(*args, **kwargs)
def legend(*args, **kwargs): return gca().legend(*args, **kwargs)
def grid(*args, **kwargs): return gca().grid(*args, **kwargs)
def savefig(*args, **kwargs): return gcf().savefig(*args, **kwargs)
def show(*args, **kwargs): return gcf().show(*args, **kwargs)


def close(fig=None):
    """Close the current figure, a given Figure, or all figures created by pyplot."""
    if fig is None:
        current = next(reversed(_figures.values()), None)
        if current is not None:
            current.close()
    elif isinstance(fig, Figure):
        fig.close()
    elif isinstance(fig, str) and fig == 'all':
        for opened in reversed(tuple(_figures.values())):
            opened.close()
    else:
        raise TypeError("close() accepts a Figure, None or 'all'")


def quiver(*args, **kwargs): return gca().quiver(*args, **kwargs)
def radar(*args, **kwargs): return gca().radar(*args, **kwargs)
def step(*args, **kwargs): return gca().step(*args, **kwargs)
def fill_between(*args, **kwargs): return gca().fill_between(*args, **kwargs)
def text(*args, **kwargs): return gca().text(*args, **kwargs)
def axhline(*args, **kwargs): return gca().axhline(*args, **kwargs)
def axvline(*args, **kwargs): return gca().axvline(*args, **kwargs)
def axhspan(*args, **kwargs): return gca().axhspan(*args, **kwargs)
def axvspan(*args, **kwargs): return gca().axvspan(*args, **kwargs)
def arrow(*args, **kwargs): return gca().arrow(*args, **kwargs)
def twinx(*, id=None): return gca()._twin("y", id, activate=True)

def stem(*args, **kwargs): return gca().stem(*args, **kwargs)

def streamlines(*args, **kwargs): return gca().streamlines(*args, **kwargs)

def streamplot(*args, **kwargs): return gca().streamplot(*args, **kwargs)

def range_bars(*args, **kwargs): return gca().range_bars(*args, **kwargs)
def range_links(*args, **kwargs): return gca().range_links(*args, **kwargs)
def set_line_offsets(*args, **kwargs): return gca().set_line_offsets(*args, **kwargs)

def broken_barh(*args, **kwargs): return gca().broken_barh(*args, **kwargs)

def waterfall(*args, **kwargs): return gca().waterfall(*args, **kwargs)

def candlestick(*args, **kwargs): return gca().candlestick(*args, **kwargs)

def violinplot(*args, **kwargs): return gca().violinplot(*args, **kwargs)

def raincloud(*args, **kwargs): return gca().raincloud(*args, **kwargs)

def rose(*args, **kwargs): return gca().rose(*args, **kwargs)

def hexbin(*args, **kwargs): return gca().hexbin(*args, **kwargs)

def ternary(*args, **kwargs): return gca().ternary(*args, **kwargs)

def parallel_coordinates(*args, **kwargs): return gca().parallel_coordinates(*args, **kwargs)

def tripcolor(*args, **kwargs): return gca().tripcolor(*args, **kwargs)

def plot_surface(*args, **kwargs): return gca().plot_surface(*args, **kwargs)

def plot_trisurf(*args, **kwargs): return gca().plot_trisurf(*args, **kwargs)

def plot3D(*args, **kwargs): return gca().plot3D(*args, **kwargs)

def scatter3D(*args, **kwargs): return gca().scatter3D(*args, **kwargs)

def quiver3D(*args, **kwargs): return gca().quiver3D(*args, **kwargs)

def energy_levels(*args, **kwargs): return gca().energy_levels(*args, **kwargs)

def feynman(*args, **kwargs): return gca().feynman(*args, **kwargs)

def sunburst(*args, **kwargs): return gca().sunburst(*args, **kwargs)

def tight_layout(**kwargs): return gcf().tight_layout(**kwargs)
def theme(name="gallery"): return gcf().set_theme(name)

def twiny(*, id=None): return gca()._twin("x", id, activate=True)

def tricontour(*args, **kwargs): return gca().tricontour(*args, **kwargs)
def tricontourf(*args, **kwargs): return gca().tricontourf(*args, **kwargs)
def tick_params(*args, **kwargs): return gca().tick_params(*args, **kwargs)
def annotate(*args, **kwargs): return gca().annotate(*args, **kwargs)


def colorbar(mappable=None, **kwargs):
    """Show the colorbar for an artist or the last mapped series on this panel."""
    from ._color_scale import has_scalar_mapping

    fig = next(reversed(_figures.values()), None)
    if fig is None:
        raise ValueError("colorbar() needs a current figure with a scalar-mapped artist")
    with fig._lock:
        if mappable is None:
            state = fig.get_settings()
            ax = kwargs.get("ax") or _active_axes(fig, state)
            if getattr(ax, "figure", None) is not fig:
                raise ValueError("colorbar() axes must belong to the current figure")
            for spec in reversed(fig._axes_for(ax.subplot_id)._owned_series(state)):
                if has_scalar_mapping(spec["render_type"]):
                    mappable = fig._artist_for(spec)
                    break
            if mappable is None:
                raise ValueError("colorbar() needs a scalar-mapped artist on this panel. Use imshow() or scatter(c=values).")
            return fig._colorbar_in_state(state, mappable, **kwargs)
        return fig.colorbar(mappable, **kwargs)


def __getattr__(name):
    alternatives = {
        "style": "use plt.use_style(...) or plt.style_context(...)",
        "rcParams": "use plt.style_context(...) for plotting defaults",
        "cla": "use plt.subplots() to start fresh axes",
        "clf": "use plt.close() and plt.figure() to start a fresh figure",
        "suptitle": "use ax.set_title(...) to title an individual panel",
    }
    if name in alternatives:
        raise AttributeError(f"figgyplot.pyplot has no {name!r}. {alternatives[name]}")
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
