"""Tests for design/build_dashboard_data.py, which writes the dashboard's data files.

The builder's small helpers decide what the site shows: how a missing ACS value is read, how single-family
homes are counted, and how one state's county outlines are cut from the national map. These tests use tiny
made-up inputs, so they need no downloaded data.
"""
import importlib.util
import os
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("build_dashboard_data", os.path.join(ROOT, "design", "build_dashboard_data.py"))
build_dashboard_data = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(build_dashboard_data)


class NumberTests(unittest.TestCase):
    """The ACS codes missing values as negative numbers; the builder reads them as missing."""

    def test_reads_numbers_and_missing_values(self):
        self.assertEqual(build_dashboard_data.num("12.5"), 12.5)
        self.assertEqual(build_dashboard_data.num(0), 0.0)
        self.assertIsNone(build_dashboard_data.num("-666666666"))
        self.assertIsNone(build_dashboard_data.num(""))
        self.assertIsNone(build_dashboard_data.num(None))

    # Single-family homes are detached plus attached houses (ACS B25024 lines 2 and 3).
    def test_single_family_adds_detached_and_attached(self):
        self.assertEqual(build_dashboard_data.single_family({"B25024_E002": "100", "B25024_E003": "20"}), 120)
        self.assertEqual(build_dashboard_data.single_family({"B25024_E002": "100", "B25024_E003": "-1"}), 100)
        self.assertIsNone(build_dashboard_data.single_family({"B25024_E002": "-1", "B25024_E003": None}))


class TopologyTests(unittest.TestCase):
    """One state's counties are cut from the national map with only the arcs they use, renumbered."""

    def test_keeps_one_states_counties_and_their_arcs(self):
        national = {"type": "Topology", "transform": {"scale": [1, 1], "translate": [0, 0]}, "arcs": [["a0"], ["a1"], ["a2"], ["a3"]],
                    "objects": {"counties": {"type": "GeometryCollection", "geometries": [
                        {"type": "Polygon", "id": "04013", "arcs": [[2, ~3]]},
                        {"type": "MultiPolygon", "id": "04019", "arcs": [[[3]], [[0]]]},
                        {"type": "Polygon", "id": "35001", "arcs": [[1]]}]}}}
        cut = build_dashboard_data.county_topology(national, "04")
        ids = [g["id"] for g in cut["objects"]["counties"]["geometries"]]
        self.assertEqual(ids, ["04013", "04019"])
        self.assertEqual(cut["arcs"], [["a2"], ["a3"], ["a0"]])   # arc 1 belongs only to New Mexico's county
        self.assertEqual(cut["objects"]["counties"]["geometries"][0]["arcs"], [[0, ~1]])   # a reversed arc stays reversed
        self.assertEqual(cut["objects"]["counties"]["geometries"][1]["arcs"], [[[1]], [[2]]])
        self.assertEqual(national["objects"]["counties"]["geometries"][0]["arcs"], [[2, ~3]])   # the input is not changed


if __name__ == "__main__":
    unittest.main()
