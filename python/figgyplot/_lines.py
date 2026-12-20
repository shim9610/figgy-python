"""Translate public stroke names once for constructors, editors and replay."""
from ._native import _LINE_STYLES

_SYMBOLS = {"Solid": "-", "Dash": "--", "Dot": ":", "DashDot": "-."}
_ALIASES = {
    "solid": "Solid",
    "dashed": "Dash",
    "dotted": "Dot",
    "dashdot": "DashDot",
    **{symbol: name for name, symbol in _SYMBOLS.items()},
}


def stroke_pattern(value, argument="linestyle"):
    if isinstance(value, str):
        name = _ALIASES.get(value, value)
        if name in _LINE_STYLES:
            return name
    raise ValueError(
        f"{argument} must be -, --, :, -., solid, dashed, dotted, dashdot "
        "or a renderer line preset"
    )


def line_symbol(name):
    """Use the familiar short form where one exists. Preserve other presets."""
    return _SYMBOLS.get(name, name)
