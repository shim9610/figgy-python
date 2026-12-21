"""One process, one 5M-point f64 line at 960x600. Prints one JSON row (ms).

usage: python renderer_692_check.py LABEL

Used for the figgy master ef1487aa (#692) check in MACOS_GPU_RESULTS.md.
"""
import json, statistics as st, sys, time
import numpy as np

T = time.perf_counter
N = 5_000_000
x = np.linspace(0.0, 100.0, N)
y = np.sin(x) + 0.2 * np.cos(4 * x) + np.random.default_rng(1).normal(0, 0.1, N)


def ms(f):
    a = T(); r = f(); return (T() - a) * 1e3, r


import figgyplot as fg
row = {"label": sys.argv[1], "figgyplot": fg.__version__}
row["first_figure"], (fig, ax) = ms(fg.subplots)
row["adapter"] = fig.info.get("adapter")
native = fig._native
# Column uploads on their own: the same arrays plot() uploads below.
row["y_upload"], _ = ms(lambda: native.upload_column("bench/y", y))
row["x_upload_linspace"], _ = ms(lambda: native.upload_column("bench/x", x))
row["plot_total"], line = ms(lambda: ax.plot(x, y, linewidth=1.5, color="#1f77b4")[0])
ax.set_ylim(-1.6, 1.6)  # fixed, so the pick point is known; same for every version
row["first_draw"], px = ms(fig.render_rgba)
assert px.shape == (600, 960, 4), px.shape
edits = []
for i in range(1, 6):
    edits.append(ms(lambda offset=i * 0.2: (ax.set_xlim(offset, 100 + offset), fig.render_rgba()))[0])
row["xlim_edit_redraw"] = st.median(edits)
# Pick on the line near the plot centre, right after the last render.
cx = 115 + 815 / 2
sx = (cx - 115) / 815 * 100 + 5 * 0.2
cy_val = np.sin(sx) + 0.2 * np.cos(4 * sx)
lo, hi = -1.6, 1.6
cy = 62 + (hi - cy_val) / (hi - lo) * 453
row["first_pick"], picked = ms(lambda: fig.select(cx, cy))
row["picked"] = bool(picked)
reps = [ms(lambda: fig.select(cx, cy))[0] for _ in range(5)]
row["repeat_pick"] = st.median(reps)
row["info"] = {k: fig.info.get(k) for k in ("column_uploads", "rgba_readbacks")}
print(json.dumps(row))
