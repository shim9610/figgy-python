"""Check the physical page extent independently of the export resolution."""

from io import BytesIO
from xml.etree import ElementTree

import pytest
from pypdf import PdfReader


def assert_page_size(data, format, *, inches):
    if format == "svg":
        root = ElementTree.fromstring(data)
        dimensions = [root.attrib[key] for key in ("width", "height")]
        assert all(value.endswith("pt") for value in dimensions), dimensions
        points = tuple(float(value[:-2]) for value in dimensions)
    elif format == "pdf":
        page = PdfReader(BytesIO(data)).pages[0]
        points = (float(page.mediabox.width), float(page.mediabox.height))
    else:
        raise ValueError(f"Unexpected page format {format!r}")
    expected = tuple(length * 72 for length in inches)
    assert points == pytest.approx(expected), (format, points, expected)
