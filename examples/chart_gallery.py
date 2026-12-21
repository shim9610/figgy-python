"""Render the chart guide with figgyplot. Run with a chart name or --all."""

import argparse
from pathlib import Path

import numpy as np
import figgyplot as fg


def plot(ax):
    """Pass two equal-length arrays. Keep the returned line to edit its stroke later."""
    t = np.linspace(0, 8, 480, dtype=np.float32)
    envelope = np.exp(-0.28 * t)
    line, = ax.plot(t, envelope * np.cos(5 * t), id="response", color="#007970")
    line.set_linewidth(2.2)
    ax.plot(t, envelope, "--", color="#cd6041")
    ax.plot(t, -envelope, "--", color="#cd6041")
    ax.set(title="Damped oscillation", xlabel="Time (s)", ylabel="Amplitude")


def semilogx(ax):
    """Use positive frequencies on the log axis. The gain stays on a linear scale."""
    hz = np.geomspace(1, 10000, 300)
    gain = 1 / np.sqrt(1 + (hz / 100) ** 2)
    ax.semilogx(hz, gain, color="#335dab", linewidth=2.5)
    ax.set(title="Low-pass filter", xlabel="Frequency (Hz)", ylabel="Gain")


def semilogy(ax):
    """Pass positive Y values to compare exponential rates as straight lines."""
    hours = np.arange(13)
    for lifetime, color in [(2, "#007970"), (4, "#cd6041")]:
        ax.semilogy(hours, 100 * np.exp(-hours / lifetime), "o-", color=color,
                    label=f"{lifetime} h lifetime")
    ax.set(title="Tracer decay", xlabel="Time (h)", ylabel="Concentration (%)")
    ax.legend(loc="upper right")


def loglog(ax):
    """Use positive X and Y coordinates. Doubling the grid resolution quarters the error here."""
    n = 2.0 ** np.arange(3, 11)
    ax.loglog(n, 1 / n**2, "o-", color="#7049af", linewidth=2)
    ax.set(title="Second-order convergence", xlabel="Cells per side", ylabel="Absolute error")


def scatter(ax):
    """Supply one scalar per point in c to map a measurement to a color scale."""
    rng = np.random.default_rng(63)
    x = rng.uniform(10, 45, 320)
    y = 95 - 1.6 * x + rng.normal(0, 6, len(x))
    points = ax.scatter(x, y, c=x * y / 100, s=32, cmap="viridis")
    ax.figure.colorbar(points, label="Index")
    ax.set(title="Greenhouse observations", xlabel="Temperature (°C)", ylabel="Humidity (%)")


def errorbar(ax):
    """Use a scalar or one uncertainty per measurement. fmt controls markers and lines."""
    dose = np.arange(1, 9)
    response = [12, 29, 46, 52, 64, 72, 73, 76]
    ax.errorbar(dose, response, yerr=[4, 5, 7, 4, 6, 4, 3, 5],
                fmt="o-", color="#235c9c", capsize=5, markersize=6)
    ax.set(title="Dose response", xlabel="Dose (mg)", ylabel="Response (%)")


def step(ax):
    """Use where='post' to hold a reading until the next observation."""
    minutes = [0, 8, 14, 27, 36, 43, 51, 60]
    ax.step(minutes, [2, 5, 7, 4, 8, 5, 2, 2], where="post", color="#007970", linewidth=2.4)
    ax.set(title="Pump schedule", xlabel="Elapsed time (min)", ylabel="Flow (L/min)")


def stem(ax):
    """Pass a position and a height for each discrete observation."""
    k = np.arange(1, 20)
    ax.stem(k, np.abs(np.sin(k * 0.82)) * np.exp(-0.11 * k), color="#694ba4")
    ax.fit(padding=0.10)
    ax.set(title="Harmonic content", xlabel="Harmonic number", ylabel="Amplitude")


def fill_between(ax):
    """Use a common X array and two curves to shade the interval between them."""
    x = np.linspace(0, 24, 241)
    middle = 18 - 5 * np.cos(np.pi * (x - 3) / 12)
    spread = 1.2 + 0.05 * x
    ax.fill_between(x, middle - spread, middle + spread, color="#227898", alpha=0.28)
    ax.plot(x, middle, linewidth=2, color="#195075")
    ax.set(title="Daily temperature range", xlabel="Hour", ylabel="Temperature (°C)")


def bar(ax):
    """Pass category names and one row of heights per series for grouped bars."""
    ax.bar(["North", "South", "East", "West"], [[19, 28, 20, 33], [24, 25, 29, 39]],
           label=["Spring", "Summer"], colors=["#375da8", "#06a28a"])
    ax.chart.set_value_labels(position="none")
    ax.set(title="Regional output", ylabel="Power (MW)")
    ax.legend(loc="upper left")


def barh(ax):
    """Use horizontal bars when long category labels need more room."""
    ax.barh(["Optics", "Electronics", "Fabrication", "Assembly"], [18, 31, 44, 26],
            color="#347a90")
    ax.chart.set_value_labels(position="none")
    ax.set(title="Assembly time by station", xlabel="Time (min)")


def hist(ax):
    """Start with raw samples. bins sets the number of intervals, and alpha sets opacity."""
    rng = np.random.default_rng(7)
    ax.hist(rng.normal(20, 1.8, 2000), bins=28, color="#178c81", edgecolor="#ffffff", alpha=0.9)
    ax.set(title="Part diameters", xlabel="Diameter (mm)", ylabel="Count")


def stairs(ax):
    """For precomputed counts supply one more bin edge than count. gap=0 joins adjacent bins."""
    edges = [0, 5, 10, 15, 20, 25, 30, 35, 40]
    ax.stairs([7, 19, 32, 24, 14, 9, 4, 2], edges, color="#526fbc", edgecolor="#ffffff", gap=0)
    ax.set(title="Recorded waiting times", xlabel="Wait (min)", ylabel="People")


def _samples():
    rng = np.random.default_rng(42)
    return [rng.normal(4, 0.7, 96), rng.normal(6, 1.05, 96),
            np.r_[rng.normal(4, 0.45, 48), rng.normal(7, 0.55, 48)]]


def boxplot(ax):
    """Pass one sample array per category. The whiskers and outliers are computed from the data."""
    ax.boxplot(_samples(), labels=["Line A", "Line B", "Line C"], color="#345f9f")
    ax.set(title="Processing times", ylabel="Duration (min)")


def bxp(ax):
    """Use precomputed quartiles, median and whisker limits when raw samples are unavailable."""
    summaries = [
        dict(whislo=2, q1=3, med=4, q3=5, whishi=7),
        dict(whislo=3, q1=5, med=6, q3=8, whishi=9),
        dict(whislo=2, q1=4, med=5, q3=7, whishi=9),
    ]
    ax.bxp(summaries, labels=["Mon", "Wed", "Fri"], color="#8055a8")
    ax.set(title="Weekly service times", ylabel="Duration (min)")


def violinplot(ax):
    """Pass one array per group. A wider section marks a higher estimated density."""
    ax.violinplot(_samples(), labels=["Line A", "Line B", "Line C"], showmedians=True,
                  widths=0.72, color="#007970")
    ax.set(title="Single and mixed populations", ylabel="Duration (min)")


def raincloud(ax):
    """Plot individual observations beside each group's estimated density."""
    ax.raincloud(_samples(), labels=["Line A", "Line B", "Line C"], color="#6453a3")
    ax.set(title="Processing time by production line", ylabel="Duration (min)")


def range_bars(ax):
    """Pass row indices and matching start and end times. Progress is a fraction from 0 to 1."""
    ax.range_bars([0, 1, 2, 3], [0, 2, 5, 8], [4, 7, 10, 12],
                  labels=["Sample", "Prepare", "Measure", "Review"], timeline=True,
                  progress=[1, 0.8, 0.4, 0], remaining_opacity=0.3, color="#007970")
    ax.set_xlim(-0.4, 12.4)
    ax.set(title="Experiment progress", xlabel="Project day")


def range_links(ax):
    """Keep the bar handle and pass pairs of zero-based row indices for dependencies."""
    tasks = ax.range_bars([0, 1, 2, 3], [0, 3, 3, 9], [2, 7, 8, 12],
                          labels=["Design", "Firmware", "Hardware", "Test"],
                          timeline=True, color="#3969af", id="tasks")
    ax.range_links(tasks, [(0, 1), (0, 2), (1, 3), (2, 3)], color="#243750")
    ax.set_xlim(-0.5, 12.5)
    ax.set(title="Release dependencies", xlabel="Project day")


def broken_barh(ax):
    """Each horizontal span is a (start, duration) pair. The vertical pair gives bottom and height."""
    ax.broken_barh([(0, 9), (13, 12), (31, 15), (49, 6)], (1, 0.66), color="#007970")
    ax.broken_barh([(5, 14), (23, 18), (45, 8)], (2, 0.66), color="#c16132")
    ax.set_ylim(0.5, 3.1)
    ax.set(title="Receiver activity", xlabel="Time (s)", ylabel="Channel")


def waterfall(ax):
    """Pass signed changes in order. Each bar begins at the previous running balance."""
    bars = ax.waterfall(["Opening", "Sales", "Parts", "Rent", "Refunds"],
                        [32, 24, -15, -7, 4], color="#327799")
    bars.set_connector(color="#5a6778", linewidth=1.4)
    ax.set(title="Cash movements", ylabel="Balance (thousands)")


def candlestick(ax):
    """Supply open, high, low and close in that order, with one date per candle."""
    days = np.arange("2026-01-01", "2026-01-13", dtype="datetime64[D]")
    opening = np.array([54, 57, 56, 60, 64, 62, 60, 58, 61, 64, 63, 66])
    close = np.array([57, 55, 60, 63, 61, 59, 57, 61, 63, 62, 66, 68])
    ax.candlestick(days, opening, np.maximum(opening, close) + 2,
                   np.minimum(opening, close) - 1, close,
                   up_color="#007970", down_color="#c34a36")
    ax.set(title="Daily trading range", ylabel="Price (USD)")


def imshow(ax):
    """Map a two-dimensional array to colors. Row and column labels align with the cell centers."""
    values = np.array([[3, 9, 12, 8], [8, 16, 21, 14], [10, 20, 27, 22]], dtype=np.float32)
    image = ax.imshow(values, xlabels=["Q1", "Q2", "Q3", "Q4"],
                      ylabels=["2023", "2024", "2025"], cmap="Blues")
    ax.figure.colorbar(image, label="Orders (thousands)")
    ax.set_title("Orders by quarter")


def imshow_rgb(ax):
    """Use rows by columns by three channels. This example uses floating RGB values from 0 to 1."""
    y, x = np.mgrid[0:1:120j, 0:1:200j]
    rgb = np.stack([x, 0.25 + 0.65 * y, 1 - x * y], axis=-1).astype(np.float32)
    ax.imshow_rgb(rgb, origin="lower", extent=(0, 1, 0, 1))
    ax.set(title="RGB calibration field", xlabel="Red fraction", ylabel="Vertical position")


def _field():
    x = np.linspace(-3, 3, 75)
    y = np.linspace(-2, 2, 55)
    X, Y = np.meshgrid(x, y)
    z = np.exp(-((X + 1) ** 2 + Y**2)) - 0.7 * np.exp(-((X - 1)**2 + (Y - 0.5)**2))
    return x, y, z


def contour(ax):
    """Pass X and Y positions and a field with shape (len(y), len(x)). levels sets the line count."""
    x, y, z = _field()
    ax.contour(x, y, z, levels=12, linewidth=1.6, color="#16558a")
    ax.clear_colorbar()
    ax.set(title="Equal-potential lines", xlabel="East (m)", ylabel="North (m)")


def contourf(ax):
    """Use filled intervals for a scalar field. Attach a colorbar to the returned artist."""
    x, y, z = _field()
    artist = ax.contourf(x, y, z, levels=12, cmap="RdBu", vmin=-1, vmax=1)
    ax.figure.colorbar(artist, label="Potential (V)")
    ax.set(title="Potential field", xlabel="East (m)", ylabel="North (m)")


def hexbin(ax):
    """Pass paired samples. Without a third array each hexagon counts the observations it contains."""
    rng = np.random.default_rng(12)
    x = rng.normal(size=14000)
    y = 0.55 * x + rng.normal(0, 0.55, len(x))
    artist = ax.hexbin(x, y, gridsize=30, mincnt=2, cmap="magma")
    ax.figure.colorbar(artist, label="Count")
    ax.set(title="Sensor agreement", xlabel="Sensor A (V)", ylabel="Sensor B (V)")


def quiver(ax):
    """Supply vector components on a grid. Pass a scalar field in values to color the arrows."""
    x = np.linspace(-2, 2, 17)
    y = np.linspace(-1, 1, 9)
    X, Y = np.meshgrid(x, y)
    flow = ax.quiver(x, y, -Y, X, values=np.hypot(X, Y), scale=15,
                     pivot="middle", width=1.4, cmap="viridis")
    ax.figure.colorbar(flow, label="Speed (m/s)")
    ax.set_xlim(-2.2, 2.2)
    ax.set_ylim(-1.2, 1.2)
    ax.set(title="Rotating flow", xlabel="East (m)", ylabel="North (m)")


def streamplot(ax):
    """Give the integrator two coordinate vectors and two velocity matrices on the same grid."""
    x = np.linspace(-3, 3, 61)
    y = np.linspace(-2, 2, 41)
    X, Y = np.meshgrid(x, y)
    ax.streamplot(x, y, np.cos(Y), np.sin(X), density=0.65, color="#13756e", linewidth=1.2)
    ax.set(title="Flow through a periodic field", xlabel="X (m)", ylabel="Y (m)")


def streamlines(ax):
    """Supply precomputed paths. A NaN in both coordinates separates neighboring trajectories."""
    t = np.linspace(0, 6, 121)
    offsets = np.linspace(-1.5, 1.5, 9)
    x = np.tile(np.r_[t, np.nan], len(offsets))
    y = np.concatenate([np.r_[k + 0.32 * np.sin(t + k), np.nan] for k in offsets])
    ax.streamlines(x, y, color="#276994", linewidth=1.6)
    ax.set(title="Particle paths", xlabel="Downstream (m)", ylabel="Cross-stream (m)")


def _mesh():
    # Split each rectangular cell along its top-left to bottom-right diagonal.
    x, y, z = _field()
    x, y, z = x[::2], y[::2], z[::2, ::2]
    X, Y = np.meshgrid(x, y)
    i = np.arange(X.size).reshape(X.shape)[:-1, :-1].ravel()
    j = i + len(x)
    triangles = np.vstack([np.c_[i, i + 1, j], np.c_[j, i + 1, j + 1]])
    return X.ravel(), Y.ravel(), z.ravel(), triangles


def tripcolor(ax):
    """Provide integer triangles of shape (N, 3) and one value per vertex for Gouraud shading."""
    x, y, z, triangles = _mesh()
    artist = ax.tripcolor(x, y, z, triangles=triangles, shading="gouraud", cmap="viridis")
    ax.figure.colorbar(artist, label="Potential (V)")
    ax.set(title="Interpolated mesh", xlabel="X (m)", ylabel="Y (m)")


def tricontour(ax):
    """Connect equal values across triangle edges using explicit vertex indices."""
    x, y, z, triangles = _mesh()
    ax.tricontour(x, y, z, levels=14, triangles=triangles, colors="#007970")
    ax.clear_colorbar()
    ax.set(title="Triangulated isolines", xlabel="X (m)", ylabel="Y (m)")


def tricontourf(ax):
    """Fill the regions between contours on a triangle mesh. levels controls the interval count."""
    x, y, z, triangles = _mesh()
    artist = ax.tricontourf(x, y, z, levels=10, triangles=triangles, cmap="magma")
    ax.figure.colorbar(artist, label="Potential (V)")
    ax.set(title="Potential bands", xlabel="X (m)", ylabel="Y (m)")


def plot_surface(ax):
    """Use rectilinear X and Y coordinates and one height per grid node."""
    x, y, z = _field()
    ax.plot_surface(x, y, z, cmap="viridis")
    ax.set_title("Two-source potential surface")


def plot_trisurf(ax):
    """Pass flattened vertex coordinates, heights and integer triples of vertex indices."""
    x, y, z, triangles = _mesh()
    ax.plot_trisurf(x, y, z, triangles=triangles, cmap="magma")
    ax.set_title("Triangulated surface")


def plot3D(ax):
    """Pass X, Y and Z in traversal order to trace a continuous path."""
    t = np.linspace(0, 7 * np.pi, 540)
    ax.plot3D(np.cos(t), np.sin(t), t, color="#266d9d", linewidth=2.5)
    ax.set_title("Helical trajectory")


def scatter3D(ax):
    """Use one coordinate triple per point and a scalar per point to map height to color."""
    rng = np.random.default_rng(89)
    x, y = rng.uniform(-2, 2, (2, 600))
    z = x**2 - y**2 + rng.normal(0, 0.15, len(x))
    ax.scatter3D(x, y, z, s=18, c=z, cmap="viridis")
    ax.set_title("Saddle surface samples")


def quiver3D(ax):
    """Supply six aligned vectors, three for origins and three for directions."""
    x, y, z = np.mgrid[-1:1:6j, -1:1:6j, -1:1:3j].reshape(3, -1)
    ax.quiver3D(x, y, z, -y, x, np.full_like(z, 0.5), scale=0.25, color="#156e89")
    ax.set_title("Vortex with vertical drift")


def radar(ax):
    """Provide one score per spoke in each series, with all scores on the same scale."""
    ax.radar(["Range", "Speed", "Payload", "Endurance", "Agility"],
             [[7, 4, 9, 8, 5], [5, 8, 4, 6, 9]], labels=["Cargo", "Scout"],
             colors=["#007970", "#c45331"], value_range=(0, 10))
    ax.legend(loc="upper right")
    ax.set_title("Aircraft profiles")


def rose(ax):
    """Pass one magnitude per direction. Each category occupies an equal angular sector."""
    ax.rose(["N", "NE", "E", "SE", "S", "SW", "W", "NW"],
            [10, 16, 13, 7, 5, 12, 20, 17], color="#347e9a")
    ax.set_polar_options(zero=90, clockwise=True, label_angle=22.5)
    ax.chart.set_value_labels(position="none")
    ax.set_title("Wind observations by direction")


def ternary(ax):
    """Give three aligned components for each mixture. Here every row sums to one."""
    rng = np.random.default_rng(123)
    for weights, color, label in [([8, 2, 3], "#007970", "Batch A"),
                                  ([2, 6, 3], "#c45331", "Batch B")]:
        a, b, c = rng.dirichlet(weights, 95).T
        ax.ternary(a, b, c, color=color, label=label)
    ax.legend(loc="upper right")
    ax.set_title("Two mixture populations")


def parallel_coordinates(ax):
    """Use a rows-by-features matrix. Each column has its own labelled vertical scale."""
    rng = np.random.default_rng(42)
    t = np.linspace(0, 1, 7)
    values = np.c_[4 + t, 16 - t, 12 + t, 3 + t] + rng.normal(0, 0.13, (len(t), 4))
    ax.parallel_coordinates(values, labels=["Width", "Length", "Mass", "Cost"],
                            color=(0.08, 0.42, 0.54, 0.68), linewidth=1.5)
    ax.set_title("Design alternatives")


def pie(ax):
    """Pass a nonnegative value per slice. The renderer computes the percentages."""
    ax.pie([41, 30, 19, 10], labels=["Wind", "Solar", "Hydro", "Other"],
           colors=["#2f6ca7", "#d88422", "#188873", "#8467b0"], label_format="name_percent")
    ax.set_title("Electricity sources")


def donut(ax):
    """Use inner_radius to set the hole size as a fraction of the outside radius."""
    ax.donut([36, 28, 21, 15], labels=["Train", "Bus", "Bicycle", "Walk"],
             colors=["#355faa", "#008775", "#d4773b", "#855a97"], inner_radius=0.63)
    ax.set_title("Daily journeys")


def sunburst(ax):
    """Nest children under each parent. Supply values at the leaves for the branch totals."""
    ax.sunburst([
        dict(label="Lab", children=[dict(label="Tools", value=30), dict(label="Fuel", value=10)]),
        dict(label="Field", children=[dict(label="Travel", value=25), dict(label="Kits", value=20)]),
        dict(label="Office", children=[dict(label="Rent", value=15)]),
    ], inner_radius=0.25)
    ax.set_title("Budget by team and expense")


def energy_levels(ax):
    """Link level IDs with upper and lower fields. Automatic wavelength text follows the arrows."""
    levels = [
        dict(id="g", column="S", energy=0),
        dict(id="p", column="P", energy=1.9),
        dict(id="s", column="S", energy=4.1),
        dict(id="d", column="D", energy=4.5),
    ]
    transitions = [
        dict(id="p_g", upper="p", lower="g", wavelength=652.5),
        dict(id="s_p", upper="s", lower="p", wavelength=563.6),
        dict(id="d_p", upper="d", lower="p", wavelength=476.9),
    ]
    diagram = ax.energy_levels(levels, transitions=transitions,
                               wavelength_labels=dict(unit="nm", decimals=1, fontsize=12))
    diagram.number_transitions(palette="dark2")
    for transition in transitions:
        diagram.transition(transition["id"]).set_label_offset((24, 0))
    ax.set(title="Emission transitions", ylabel="Energy (eV)")


def feynman(ax):
    """Give each vertex an ID. Propagators connect source and target IDs with a particle type."""
    vertices = [
        dict(id="a", role="incoming", label="e⁻"), dict(id="b", role="incoming", label="e⁺"),
        dict(id="c", role="internal"), dict(id="d", role="internal"),
        dict(id="e", role="outgoing", label="μ⁻"), dict(id="f", role="outgoing", label="μ⁺"),
    ]
    edges = [
        dict(id="in1", source="a", target="c", particle="fermion"),
        dict(id="in2", source="b", target="c", particle="antifermion"),
        dict(id="photon", source="c", target="d", particle="photon"),
        dict(id="out1", source="d", target="e", particle="fermion"),
        dict(id="out2", source="d", target="f", particle="antifermion"),
    ]
    reaction = ax.feynman(vertices, edges, direction="left-to-right")
    reaction.propagator("photon").set_label("γ")
    ax.set_xlim(-0.1, 1.1)
    ax.set_ylim(0.25, 0.75)
    ax.grid(False)
    ax.tick_params(labelbottom=False, labelleft=False)
    ax.set_title("Electron–positron annihilation")


GROUPS = {
    "Lines and measurements": (plot, semilogx, semilogy, loglog, scatter, errorbar,
                               step, stem, fill_between),
    "Categories and distributions": (bar, barh, hist, stairs, boxplot, bxp, violinplot, raincloud),
    "Intervals and finance": (range_bars, range_links, broken_barh, waterfall, candlestick),
    "Fields and flow": (imshow, imshow_rgb, contour, contourf, hexbin, quiver, streamplot, streamlines),
    "Meshes and 3D": (tripcolor, tricontour, tricontourf, plot_surface, plot_trisurf,
                      plot3D, scatter3D, quiver3D),
    "Coordinate systems": (radar, rose, ternary, parallel_coordinates),
    "Hierarchies and diagrams": (pie, donut, sunburst, energy_levels, feynman),
}
RECIPES = {fn.__name__: fn for group in GROUPS.values() for fn in group}


def make_figure(name, *, backend="native"):
    """Build one editable example, keeping the figure open for the caller."""
    draw = RECIPES[name]
    fig = fg.Figure(backend=backend, figsize=(7.5, 4.8), dpi=112)
    try:
        fig.set_theme("warm-paper")
        draw(fig.axes[0])
        return fig.tight_layout()
    except Exception:
        fig.close()
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("chart", choices=sorted(RECIPES), nargs="?")
    parser.add_argument("--all", action="store_true", help="Export every example")
    parser.add_argument("--output", type=Path, default=Path("output/charts"))
    parser.add_argument("--show", action="store_true", help="Edit a chart before saving")
    parser.add_argument(
        "--formats", nargs="+", choices=["png", "svg", "pdf", "figgy"], default=["png"],
        help="Save images, a PDF, or an editable figgy project with the data",
    )
    args = parser.parse_args()
    if args.all == bool(args.chart) or (args.all and args.show):
        parser.error("Choose one chart with optional --show, or use --all for batch export.")
    args.output.mkdir(parents=True, exist_ok=True)
    for name in RECIPES if args.all else [args.chart]:
        with make_figure(name) as fig:
            if args.show:
                fig.show()
            for extension in args.formats:
                path = args.output / f"{name}.{extension}"
                if extension == "figgy":
                    fig.save_project(path)
                else:
                    fig.savefig(path)
                print(path)


if __name__ == "__main__":
    main()
