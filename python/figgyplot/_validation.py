"""Numeric public-argument validation, independent of plotting objects."""
import json
import math

import numpy as np


from ._native import _RENDER_LIMITS_JSON

_CANVAS_LIMIT = json.loads(_RENDER_LIMITS_JSON)["canvas_px"]


def canvas_pixels(figsize, dpi):
    pixels = tuple(float(v) * float(dpi) for v in figsize)
    if any(not math.isfinite(v) or not 1 <= round(v) <= _CANVAS_LIMIT for v in pixels):
        raise ValueError(f"canvas dimensions must be 1..{_CANVAS_LIMIT} logical pixels")
    return tuple(map(round, pixels))


def number(value, name, *, positive=False):
    value = float(value)
    if not math.isfinite(value) or (positive and value <= 0):
        raise ValueError(
            f"{name} must be finite" + (" and positive" if positive else "")
        )
    return value


def group_width(value, name="group width"):
    width = number(value, name)
    if not 0.1 <= width <= 0.95:
        raise ValueError(f"{name} must be between 0.1 and 0.95")
    return width


def group_gap(value, *, units_to_pixels=1.0):
    gap = number(value, "gap") * units_to_pixels
    if not 0 <= gap <= 24:
        raise ValueError("gap must be in [0, 24] logical pixels")
    return gap


def finite_range(values, valid=None):
    """Reduce finite entries without copying all matching data into a new array."""
    values = np.asarray(values)
    if not values.size:
        return None
    if values.dtype.kind in "biu" and valid is None:
        return float(values.min()), float(values.max())
    mask = np.isfinite(values)
    if valid is not None:
        mask &= valid
    if mask.all():
        return float(values.min()), float(values.max())
    if not mask.any():
        return None
    return (
        float(np.minimum.reduce(values, axis=None, where=mask, initial=np.inf, dtype=np.float64)),
        float(np.maximum.reduce(values, axis=None, where=mask, initial=-np.inf, dtype=np.float64)),
    )


def composite_tokens(name, fields, columns):
    """Keep user columns and flattened composite fields distinct in snapshots."""
    tokens = {key: name + "::" + key for key in fields}
    for token in (name, *tokens.values()):
        if token in columns:
            raise ValueError(f"resource ID already exists: {token!r}")
    return tokens


def alpha_value(value, method):
    if value is None:
        return None
    try:
        alpha = float(value)
    except (TypeError, ValueError, OverflowError) as error:
        raise ValueError(f'{method}() alpha must be between 0 and 1') from error
    if not 0 <= alpha <= 1:
        raise ValueError(f'{method}() alpha must be between 0 and 1')
    return alpha
