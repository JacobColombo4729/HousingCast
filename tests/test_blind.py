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


if __name__ == "__main__":
    unittest.main()
