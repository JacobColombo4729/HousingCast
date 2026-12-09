"""One look for every notebook figure: colours, type and layout shared with the dashboard.

Notebooks may not define functions (tests/test_notebooks.py), so what every figure shares lives here:
the colours, set once with style(), and the title, subtitle and source line added with finish(). Each
notebook then draws its own chart with matplotlib and calls finish() on it.

The colours follow the dashboard's (design/mockups/v5/app.css). Each reform keeps one colour everywhere:
the fee cut cyan, 2-6 units green and ADUs orange. The categorical order was checked for colour-blind
readers and against the white surface; the orange and green pair is close for deuteranopes, so every
figure that shows both labels its series directly or in a legend, never by colour alone.
"""

import json
from pathlib import Path

import matplotlib as mpl

# Text and lines (the dashboard's ink, second ink, muted text and rule colours).
INK = "#1b1a17"
INK_2 = "#4a4740"
MUTED = "#7a766c"
RULE = "#e2ddd2"
SURFACE = "#ffffff"
# The three reforms, in the order the site shows them.
REFORM = {"fee": "#0891b2", "mid": "#15803d", "adu": "#c2410c"}
REFORM_LABEL = {"fee": "Fee cut by half", "mid": "2 to 6 units per lot", "adu": "ADU on every lot"}
# Series without a reform, in fixed order: never cycled, never generated.
SERIES = ["#0891b2", "#c2410c", "#15803d", "#7c3aed", "#be185d"]
# One hue, light to dark, for magnitude (counties shaded by a value).
SEQUENTIAL = ["#dbeafe", "#93c5fd", "#3b82f6", "#1d4ed8", "#1e3a8a"]
# Where save() writes: the dashboard's figures folder, which the Research 2 tab shows as is.
SITE_FIGURES = Path(__file__).resolve().parents[2] / "design" / "mockups" / "v5" / "figures"


def style():
    """Set matplotlib's defaults to the project's look; call once in a notebook's first cell."""
    mpl.rcParams.update({
        "figure.figsize": (7.5, 4.2),
        "figure.dpi": 144,
        "savefig.dpi": 144,
        "figure.facecolor": SURFACE,
        "axes.facecolor": SURFACE,
        "font.family": "DejaVu Sans",
        "font.size": 10,
        "text.color": INK,
        "axes.labelcolor": INK_2,
        "axes.labelsize": 10,
        "axes.edgecolor": RULE,
        "axes.linewidth": 1,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.grid": True,
        "axes.grid.axis": "y",
        "axes.axisbelow": True,
        "axes.prop_cycle": mpl.cycler(color=SERIES),
        "axes.titlelocation": "left",
        "grid.color": RULE,
        "grid.linewidth": 1,
        "grid.linestyle": "-",
        "xtick.color": MUTED,
        "ytick.color": MUTED,
        "xtick.labelcolor": INK_2,
        "ytick.labelcolor": INK_2,
        "xtick.major.size": 0,
        "ytick.major.size": 0,
        "lines.linewidth": 2,
        "lines.solid_capstyle": "round",
        "lines.markersize": 7,
        "legend.frameon": False,
        "legend.fontsize": 9,
        "patch.linewidth": 0,
        "svg.hashsalt": "housingcast",   # the same figure saves to the same file, so reruns change nothing
        "svg.fonttype": "none",          # text stays text in the SVG, sharp and searchable
    })


def finish(fig, title, subtitle=None, source=None):
    """Give a figure its title, a one-line subtitle and a source line, in the project's layout.

    The title says what the reader should see; the subtitle the units or the measure; the source
    line where the numbers come from, so a reader can trace every figure.

    Args:
        fig: The matplotlib figure.
        title: One sentence, in plain language.
        subtitle: Optional; the units or what is measured.
        source: Optional; where the data come from, e.g. "Census Building Permits Survey, 2000-2025".

    Returns:
        The figure, laid out.
    """
    top = 0.80 if subtitle else 0.86
    fig.text(0.02, 0.97, title, ha="left", va="top", fontsize=13, fontweight="bold", color=INK)
    if subtitle:
        fig.text(0.02, 0.905, subtitle, ha="left", va="top", fontsize=10, color=INK_2)
    bottom = 0.16 if source else 0.10
    if source:
        fig.text(0.02, 0.02, "Source: " + source, ha="left", va="bottom", fontsize=8, color=MUTED)
    fig.subplots_adjust(top=top, bottom=bottom, left=0.10, right=0.97)
    return fig


def save(fig, name, folder=None):
    """Save a figure as an SVG for the site's Research 2 tab, the same bytes every run of the same figure.

    Args:
        fig: The matplotlib figure, after finish().
        name: The file name without extension, e.g. "r2_added_units".
        folder: Where to write (default: SITE_FIGURES).

    Returns:
        The path written.
    """
    out = Path(folder) if folder else SITE_FIGURES
    out.mkdir(parents=True, exist_ok=True)
    path = out / f"{name}.svg"
    fig.savefig(path, format="svg", metadata={"Date": None, "Creator": None})
    return path


def county_shapes(path, state_fips):
    """Read the county outlines of one state from a us-atlas TopoJSON file, as rings of longitude and latitude.

    TopoJSON stores shared borders once, as arcs of whole-number steps; each ring lists its arcs by index
    (a negative index, ~i, means arc i reversed). This decodes them without a mapping library.

    Args:
        path: The counties TopoJSON file (data/raw/us_atlas/counties-10m.json).
        state_fips: The state's two-digit FIPS code, e.g. "04".

    Returns:
        A dict of five-digit county FIPS to a list of rings, each a list of (longitude, latitude) points.
    """
    topo = json.loads(Path(path).read_text())
    (sx, sy), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        x = y = 0
        points = []
        for dx, dy in arc:
            x, y = x + dx, y + dy
            points.append((x * sx + tx, y * sy + ty))
        arcs.append(points)
    shapes = {}
    for geometry in topo["objects"]["counties"]["geometries"]:
        fips = str(geometry.get("id", ""))
        if not fips.startswith(state_fips):
            continue
        polygons = geometry["arcs"] if geometry["type"] == "MultiPolygon" else [geometry["arcs"]]
        rings = []
        for polygon in polygons:
            for ring in polygon:
                points = []
                for index in ring:
                    piece = arcs[index] if index >= 0 else arcs[~index][::-1]
                    points.extend(piece if not points else piece[1:])
                rings.append(points)
        shapes[fips] = rings
    return shapes
