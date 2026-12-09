"""Tests for the shared figure look (src/housing_model/figures.py) and the model version stamp.

Why it matters: every notebook figure draws its colours and layout from one place, so a reform keeps one
colour across the notebooks, and the version printed at the top of each notebook tells a reader which
model produced its saved outputs.
"""

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src"))

try:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from housing_model import figures
except ImportError:   # matplotlib not installed: the notebooks cannot draw, and these tests are skipped
    figures = None

from housing_model import settings


@unittest.skipIf(figures is None, "needs matplotlib (requirements.txt)")
class FigureTests(unittest.TestCase):
    """The shared look."""

    # Each reform has one colour, and the fixed series order starts with the reforms' colours.
    def test_each_reform_has_one_colour(self):
        self.assertEqual(set(figures.REFORM), {"fee", "mid", "adu"})
        self.assertEqual(len(set(figures.REFORM.values())), 3)
        self.assertTrue(set(figures.REFORM.values()) <= set(figures.SERIES))

    # save() writes an SVG, and the same figure saved twice gives the same bytes, so a rerun changes no file.
    def test_save_is_repeatable(self):
        import tempfile
        figures.style()
        with tempfile.TemporaryDirectory() as folder:
            sizes = []
            for _ in range(2):
                fig, ax = plt.subplots()
                ax.plot([0, 1], [0, 1])
                figures.finish(fig, "A title", "a subtitle", "a source")
                path = figures.save(fig, "test", folder)
                plt.close(fig)
                with open(path, "rb") as f:
                    sizes.append(f.read())
            self.assertTrue(str(path).endswith("test.svg"))
            self.assertEqual(sizes[0], sizes[1])

    # county_shapes() decodes TopoJSON arcs: a reversed arc (~i) runs backwards and shared points are not repeated.
    def test_county_shapes_decodes_arcs(self):
        import json
        import tempfile
        topo = {"transform": {"scale": [1, 1], "translate": [0, 0]},
                "arcs": [[[0, 0], [1, 0], [0, 1]], [[1, 1], [-1, 0], [0, -1]]],
                "objects": {"counties": {"geometries": [
                    {"type": "Polygon", "id": "04001", "arcs": [[0, 1]]},
                    {"type": "Polygon", "id": "35001", "arcs": [[~1, ~0]]}]}}}
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump(topo, f)
        try:
            shapes = figures.county_shapes(f.name, "04")
        finally:
            os.remove(f.name)
        self.assertEqual(list(shapes), ["04001"])
        self.assertEqual(shapes["04001"], [[(0, 0), (1, 0), (1, 1), (0, 1), (0, 0)]])

    # style() sets the project's defaults: no top or right frame, a light horizontal grid.
    def test_style_sets_defaults(self):
        figures.style()
        self.assertFalse(matplotlib.rcParams["axes.spines.top"])
        self.assertEqual(matplotlib.rcParams["grid.color"], figures.RULE)

    # finish() adds the title, subtitle and source as text on the figure.
    def test_finish_adds_title_and_source(self):
        figures.style()
        fig, ax = plt.subplots()
        ax.plot([1, 2], [3, 4])
        figures.finish(fig, "A title", "Units", "A source")
        texts = [t.get_text() for t in fig.texts]
        plt.close(fig)
        self.assertEqual(texts, ["A title", "Units", "Source: A source"])


class ModelVersionTests(unittest.TestCase):
    """The model version stamp."""

    # The same code gives the same version, twelve hexadecimal characters.
    def test_version_is_stable(self):
        first = settings.model_version()
        self.assertEqual(first, settings.model_version())
        self.assertRegex(first, r"^[0-9a-f]{12}$")


if __name__ == "__main__":
    unittest.main()
