"""Tests for the state's own evidence layer (queue E8, D-154), worked by hand."""

import unittest

from housing_model import local_layer


class PricePerSquareFootTests(unittest.TestCase):
    """Check land prices from empty-lot sales."""
    # Lots of 5,000 sq ft at $25,000, $50,000 and $75,000: $5, $10 and $15 a sq ft; median 10, quartiles 7.5 and 12.5.
    def test_median_and_quartiles(self):
        r = local_layer.price_per_square_foot([(25_000, 5000), (50_000, 5000), (75_000, 5000)])
        self.assertEqual(r["sales"], 3)
        self.assertAlmostEqual(r["median"], 10.0)
        self.assertAlmostEqual(r["p25"], 7.5)
        self.assertAlmostEqual(r["p75"], 12.5)

    # A 40,000 sq ft lot, a $500 transfer and a missing size are dropped.
    def test_drops_outside_bounds(self):
        r = local_layer.price_per_square_foot([(50_000, 5000), (90_000, 40_000), (500, 5000), (60_000, None)])
        self.assertEqual(r["sales"], 1)

    def test_none_when_empty(self):
        self.assertIsNone(local_layer.price_per_square_foot([(500, 5000)]))


class OverrideTests(unittest.TestCase):
    """Check the county values read from state packs."""
    def test_reads_packs(self):
        packs = {"AZ": {"cost_layer": {"lot_value_per_square_foot": {"04013": {"value": 9.0}}}}, "NM": {}}
        self.assertEqual(local_layer.lot_overrides(packs), {"04013": {"value": 9.0}})


if __name__ == "__main__":
    unittest.main()
