"""Check the physical page extent independently of the export resolution."""

from io import BytesIO
from xml.etree import ElementTree

import pytest
from pypdf import PdfReader


def assert_page_size(data, format, *, inches):
    expected = tuple(length * 72 for length in inches)
    if format == "svg":
        root = ElementTree.fromstring(data)
        dimensions = [root.attrib[key] for key in ("width", "height")]
        assert all(value.endswith("pt") for value in dimensions), dimensions
        points = tuple(float(value[:-2]) for value in dimensions)
        assert points == pytest.approx(expected), (format, points, expected)
    elif format == "pdf":
        reader = PdfReader(BytesIO(data))
        assert len(reader.pages) == 1
        for name in ("mediabox", "cropbox", "bleedbox", "trimbox", "artbox"):
            bounds = tuple(map(float, getattr(reader.pages[0], name)))
            assert bounds == pytest.approx((0, 0, *expected)), (name, bounds, expected)
    else:
        raise ValueError(f"Unexpected page format {format!r}")
