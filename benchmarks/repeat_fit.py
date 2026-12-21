"""Measure first add, refit, unrelated add and log change on a resident series.

Run against an installed wheel. Each sample starts with an empty native Figure
on the shared adapter. Array creation and the first warm-up run are excluded.
The reduction count measures batches that required a GPU wait.
"""
import argparse
import json
import os
import statistics
import time

import numpy as np


def sample(fg, add):
    times = {}

    def measure(key, fn, *args):
        start = time.perf_counter_ns()
        fn(*args)
        times[key] = (time.perf_counter_ns() - start) / 1e6

    with fg.Figure(backend="native") as fig:
        ax = fig.axes[0]
        measure("add", add, ax)
        measure("refit", fig.fit)
        initial = ax.get_xlim()
        measure("add_other", ax.plot, [0, 1], [2, 3])
        assert ax.get_xlim()[0] <= min(0, initial[0])
        measure("log_x", ax.set_xscale, "log")
        assert ax.get_xlim()[0] > 0
        info = fig.info
        reductions = info["host_work"].get("native_fit_reduction", {}).get("count", 0)
        return times, reductions, info["adapter"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--points", type=int, default=500_000)
    parser.add_argument("--runs", type=int, default=4)
    parser.add_argument("--dtype", choices=("float32", "float64"), default="float32")
    args = parser.parse_args()
    if args.points < 4 or args.runs < 1:
        parser.error("use at least four points and one measured run")
    os.environ["FIGGY_PROFILE_HOST"] = "1"
    import figgyplot as fg

    x = np.linspace(0.02, 3, args.points, dtype=args.dtype)
    y = np.sin(x)
    gaps = y.copy()
    gaps[::101] = np.nan
    errors = np.vstack((0.3 * x, 0.1 * y))
    cases = {
        "finite": lambda ax: ax.plot(x, y),
        "gaps": lambda ax: ax.plot(x, gaps),
        "symmetric": lambda ax: ax.errorbar(x, y, yerr=0.5),
        "asymmetric": lambda ax: ax.errorbar(x, y, yerr=errors),
        "arrows": lambda ax: ax.quiver(x, y, y, x, units="data", scale=0.1),
    }
    for name, add in cases.items():
        _, _, adapter = sample(fg, add)
        samples = [sample(fg, add) for _ in range(args.runs)]
        median = {k: statistics.median(row[0][k] for row in samples) for k in samples[0][0]}
        print(json.dumps({
            "case": name, "figgyplot": fg.__version__, "adapter": adapter,
            "points": args.points, "dtype": args.dtype, "median_ms": median,
            "reduction_batches": [row[1] for row in samples],
        }))


if __name__ == "__main__":
    main()
