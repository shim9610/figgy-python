"""Matplotlib marker symbols and full/none fill mapped to native shapes."""

_MARKERS = {
    "o": "CircleFilled", "s": "SquareFilled", "^": "TriangleFilled",
    "v": "TriangleDownFilled", "D": "DiamondFilled", "+": "Plus",
    "x": "Cross", "*": "StarFilled", "<": "TriangleLeftFilled",
    ">": "TriangleRightFilled", "p": "PentagonFilled", "h": "HexagonFilled",
    "8": "OctagonFilled", "P": "PlusFilled", "X": "CrossFilled",
}
_SYMBOLS = {shape: symbol for symbol, shape in _MARKERS.items()}
_SHAPES = set(_SYMBOLS) | {
    shape[:-len("Filled")] for shape in _SYMBOLS if shape.endswith("Filled")
}


def point_shape(value, method):
    """Allow documented symbols and native presets before uploading columns."""
    if isinstance(value, str):
        if value == ".":
            return "CircleFilled"
        shape = _MARKERS.get(value, value)
        if shape in _SHAPES:
            return shape
    raise ValueError(f"{method}() expects a marker symbol such as 'o', 's', '^' or a renderer point shape")


def decode_marker(shape):
    if shape in _SYMBOLS:
        return _SYMBOLS[shape], None
    if shape + "Filled" in _SYMBOLS:
        return _SYMBOLS[shape + "Filled"], "none"
    raise ValueError("unknown native marker shape")


def encode_marker(marker, fillstyle="full"):
    if fillstyle not in ("full", "none"):
        raise ValueError("fillstyle must be full or none")
    if marker not in _MARKERS:
        raise ValueError("unknown marker symbol")
    shape = _MARKERS[marker]
    if fillstyle == "none":
        return shape[:-len("Filled")] if shape.endswith("Filled") else shape
    return {"Cross": "CrossFilled", "Plus": "PlusFilled"}.get(shape, shape)
