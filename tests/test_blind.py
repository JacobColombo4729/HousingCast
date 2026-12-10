"""Tests for the blind ADU test's city prediction (src/housing_model/blind.py, review E1a).

Why it matters: the prediction is committed before the city's permits are opened, so the arithmetic must be right
the first time: homes × uptake × the ramp's share, with a range that contains the central value.
"""

import unittest

from housing_model import blind

UPTAKE = {"low": 0.44, "value": 1.7, "high": 2.6}
FIRST = {"low": 0.15, "value": 0.25, "high": 0.35}


class PredictionTests(unittest.TestCase):
    """The first and second years' predictions."""

    # Central: 10,000 homes × 1.7 per 1,000 × 0.25 = 4.25 in year one; year two's share is 0.25 + 0.75 / 3 = 0.5.
    def test_central_values(self):
        one, two = blind.predict_added_adus(10_000, UPTAKE, FIRST, 2000, 1)
        self.assertAlmostEqual(one["central"], 4.25)
        self.assertAlmostEqual(two["central"], 8.5)

    # The range is ordered and contains the middle, and the same seed gives the same numbers.
    def test_range_ordered_and_repeatable(self):
        a = blind.predict_added_adus(10_000, UPTAKE, FIRST, 2000, 1)[0]
        b = blind.predict_added_adus(10_000, UPTAKE, FIRST, 2000, 1)[0]
        self.assertLess(a["p10"], a["p50"])
        self.assertLess(a["p50"], a["p90"])
        self.assertEqual(a, b)


class ScoreTests(unittest.TestCase):
    """Scoring the counted permits by the rule."""

    ROWS = [{"year": "2022", "combined": "10", "note": "REFUND-status permits included: [0]."},
            {"year": "2023", "combined": "13", "note": "REFUND-status permits included: [1]."},
            {"year": "2024", "combined": "16", "note": ""},
            {"year": "2025", "combined": "20", "note": "REFUND-status permits included: [2]."}]

    # Baseline (10 + 13 + 16) / 3 = 13, so 20 adds 7: below a range of 8 to 12, and the spread is -3 to +3.
    def test_added_against_the_range(self):
        r = blind.score(self.ROWS, {"p10": 8, "p50": 10, "p90": 12})
        self.assertAlmostEqual(r["added"], 7)
        self.assertEqual(r["side"], "below")
        self.assertFalse(r["inside"])
        self.assertAlmostEqual(r["share_of_middle"], 0.7)
        self.assertAlmostEqual(r["spread_low"], -3)
        self.assertAlmostEqual(r["spread_high"], 3)

    # Without REFUND permits: 2025 is 18 and the baseline (10 + 12 + 16) / 3 = 12.67, so 5.33 added.
    def test_without_refund(self):
        r = blind.score(self.ROWS, {"p10": 5, "p50": 7, "p90": 9})
        self.assertAlmostEqual(r["added_without_refund"], 18 - 38 / 3)
        self.assertEqual(r["side"], "inside")

    # Inside and above are told apart, and a missing year gives no score.
    def test_sides_and_missing(self):
        self.assertEqual(blind.score(self.ROWS, {"p10": 1, "p50": 2, "p90": 3})["side"], "above")
        self.assertIsNone(blind.score(self.ROWS[:3], {"p10": 1, "p50": 2, "p90": 3}))


if __name__ == "__main__":
    unittest.main()
