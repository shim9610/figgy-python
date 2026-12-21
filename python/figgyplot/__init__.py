"""NumPy-first plots; Rust owns rendering, picking and accepted settings."""
from .figure import Figure, Axes, Artist, RadialArtist, RenderWarning, figure, subplots, text_segments
from ._native import __version__ as __version__, release_gpu
from ._document import Subplot
from ._project import load_project
from ._features import Annotation
from . import styles
from .styles import StyleToken, StyleReport, StyleWarning
from ._style_runtime import use_style, style_context
from ._artist_appearance import MarkerStyle, ErrorBarStyle, BinStyle, ColumnReference, GridReference
from ._field_api import ContourLabel
from ._richtext import TextRun
from ._nist import NistData, read_nist
from ._diagram_artist import DiagramArtist, DiagramElement

__all__ = [
    "Subplot",
    "Annotation",
    "Figure",
    "Axes",
    "Artist",
    "RadialArtist",
    "RenderWarning",
    "figure",
    "subplots",
    "load_project",
    "text_segments",
    "release_gpu",
    "styles",
    "StyleToken",
    "StyleReport",
    "StyleWarning",
    "use_style",
    "style_context",
    "MarkerStyle",
    "ErrorBarStyle",
    "BinStyle",
    "ColumnReference",
    "GridReference",
    "ContourLabel",
    "TextRun",
    "NistData",
    "read_nist",
    "DiagramArtist",
    "DiagramElement",
]
