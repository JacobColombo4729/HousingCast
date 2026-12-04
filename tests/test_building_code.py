"""Tests for the building-code test's arithmetic (src/housing_model/building_code.py, review E2).

Why it matters: the site shows these numbers beside the duplex-to-triplex breakdown, so they must match notebook 24.
"""

import unittest

from housing_model import building_code, projects

SIZES = {2: {"value": 280_000, "land": 37_000, "construction": 138_000},
         3: {"value": 232_000, "land": 25_000, "construction": 198_000},
         4: {"value": 210_000, "land": 18_000, "construction": 198_000}}


class MarginsTests(unittest.TestCase):
    """Each size is priced at the duplex's construction cost per unit; nothing else changes."""

    def test_every_size_is_priced_at_the_duplex_construction(self):
        m = building_code.margins_at_duplex_cost(SIZES, 0.3)
        for units, s in SIZES.items():
            hard = s["land"] + 138_000
            self.assertAlmostEqual(m[units], s["value"] - hard - projects.soft_costs(hard, 0.3))

    def test_the_duplex_is_unchanged(self):
        hard = 37_000 + 138_000
        self.assertAlmostEqual(building_code.margins_at_duplex_cost(SIZES, 0.3)[2], 280_000 - hard / 0.7)

    def test_a_size_without_a_value_is_skipped(self):
        sizes = {**SIZES, 5: {"value": None, "land": 15_000, "construction": 198_000}}
        self.assertNotIn(5, building_code.margins_at_duplex_cost(sizes, 0.3))


class DropPartsTests(unittest.TestCase):
    """The three parts of the duplex-to-triplex drop add up to it, with the expected signs."""

    def test_the_parts_add_up_to_the_change_in_margin(self):
        p = building_code.drop_parts(SIZES[2], SIZES[3], 0.3)
        margin = {h: s["value"] - (s["land"] + s["construction"]) / 0.7 for h, s in SIZES.items()}
        self.assertAlmostEqual(p["drop"], margin[3] - margin[2])
        self.assertAlmostEqual(p["value"] + p["construction"] + p["land"], p["drop"])

    def test_signs(self):
        p = building_code.drop_parts(SIZES[2], SIZES[3], 0.3)
        self.assertLess(p["construction"], 0)   # costlier construction lowers the margin
        self.assertLess(p["value"], 0)          # lower value per unit lowers it
        self.assertGreater(p["land"], 0)        # cheaper land per unit raises it


if __name__ == "__main__":
    unittest.main()
