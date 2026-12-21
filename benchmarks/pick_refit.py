"""Time a finite float64 line and three distinct pick states in fresh processes.

Run `python benchmarks/pick_refit.py` after installing the wheel to measure.
Use the same point count and adapter when comparing results. This uses a
horizontal line for deterministic hits, not the noisy trace in renderer_692_check.
"""
import argparse
import json
import os
import statistics
import subprocess
import sys
import time


def timed(operation, *args, **kwargs):
    start = time.perf_counter_ns()
    result = operation(*args, **kwargs)
    return (time.perf_counter_ns() - start) / 1e6, result


def measure(points):
    import numpy as np
    import figgyplot as fg

    x = np.linspace(0, 1, points, dtype=np.float64)
    y = np.zeros_like(x)
    timings = {}
    preparations = {}
    with fg.Figure(backend="native", figsize=(8, 5), dpi=120) as fig:
        ax = fig.axes[0]
        timings["plot"], _ = timed(ax.plot, x, y, id="signal")
        timings["fit"], _ = timed(fig.fit)
        ax.set_xlim(0, 1)
        ax.set_ylim(-1, 1)
        assert fig.render_rgba().shape == (600, 960, 4)

        def pick(name, offset=0):
            rect = json.loads(fig._native.bounds_json("data_area"))["rect"]
            left, top, width, height = rect
            timings[name], hit = timed(
                fig.select, left + width / 2 + offset, top + height / 2
            )
            assert hit == "signal", (name, hit)
            profile = fig.info["host_work"].get("native_pick_prepare", {})
            preparations[name] = profile.get("count", 0)

        pick("first_pick")
        ax.set_xlim(0.1, 0.9)
        pick("after_edit")
        pick("repeat_pick", offset=24)
        return {
            "figgyplot": fg.__version__,
            "adapter": fig.info["adapter"],
            "points": points,
            "ms": timings,
            "cumulative_pick_preparations": preparations,
        }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--points", type=int, default=5_000_000)
    parser.add_argument("--runs", type=int, default=3)
    parser.add_argument("--worker", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()
    if args.points < 2 or args.runs < 1:
        parser.error("use at least two points and one run")
    if args.worker:
        os.environ["FIGGY_PROFILE_HOST"] = "1"
        print(json.dumps(measure(args.points)))
        return
    cmd = [sys.executable, __file__, "--worker", "--points", str(args.points)]
    samples = [
        json.loads(subprocess.check_output(cmd, text=True)) for _ in range(args.runs)
    ]
    medians = {
        key: statistics.median(row["ms"][key] for row in samples)
        for key in samples[0]["ms"]
    }
    print(json.dumps({"median_ms": medians, "runs": samples}, indent=2))


if __name__ == "__main__":
    main()
