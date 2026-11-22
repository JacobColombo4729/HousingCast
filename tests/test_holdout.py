"""Tests for leaving one precedent out (queue E2 step 0), worked by hand."""

import unittest

from housing_model import holdout


class WindowShareTests(unittest.TestCase):
    """Check the average ramp share over a window."""
    # Year one only: the first-year share.
    def test_first_year(self):
        self.assertAlmostEqual(holdout.window_share(0.25, 12), 0.25)

    # Two years at 0.25 and 0.5: 0.375.
    def test_two_years(self):
        self.assertAlmostEqual(holdout.window_share(0.25, 24), 0.375)

    # Eighteen months: 12 at 0.25 and 6 at 0.5, so 6 / 18 = 1/3.
    def test_part_year(self):
        self.assertAlmostEqual(holdout.window_share(0.25, 18), 1 / 3)

    # Six years: 0.25, 0.5, 0.75, 1, 1, 1 average 0.75.
    def test_past_full(self):
        self.assertAlmostEqual(holdout.window_share(0.25, 72), 0.75)

    def test_refuses_an_empty_window(self):
        with self.assertRaises(ValueError):
            holdout.window_share(0.25, 0)


class BuiltUpTests(unittest.TestCase):
    """Check the rate once uptake has built up."""
    # 0.44 measured in year one at a 0.25 first-year share: 1.76.
    def test_first_year(self):
        self.assertAlmostEqual(holdout.built_up_rate(0.44, 0.25, 12), 1.76)


class FirstYearShareTests(unittest.TestCase):
    """Check the ramp rebuilt without a precedent."""
    def test_mean_of_others(self):
        shares = {"A": 0.15, "B": 0.35}
        self.assertAlmostEqual(holdout.first_year_share_without(shares, "A", 0.25), 0.35)
        self.assertAlmostEqual(holdout.first_year_share_without(shares, "C", 0.25), 0.25)
        self.assertAlmostEqual(holdout.first_year_share_without({"A": 0.15}, "A", 0.25), 0.25)


class LeaveOneOutTests(unittest.TestCase):
    """Check the hold-out on three precedents measured over 48 months (window share 0.625 at 0.25)."""
    PRECEDENTS = [{"name": "A", "rate": 0.625, "months": 48},
                  {"name": "B", "rate": 1.25, "months": 48},
                  {"name": "C", "rate": 2.5, "months": 48}]

    # Holding out A: others built up are 2 and 4; median 3; predicted 3 x 0.625 = 1.875 against 0.625: ratio 3.
    def test_held_out(self):
        r = holdout.leave_one_out(self.PRECEDENTS, {}, ["A"])[0]
        self.assertAlmostEqual(r["central"], 3.0)
        self.assertAlmostEqual(r["predicted"], 1.875)
        self.assertAlmostEqual(r["ratio"], 3.0)
        self.assertFalse(r["within factor"])
        self.assertFalse(r["inside range"])

    # Holding out B: others 1 and 4, median 2.5, predicted 1.5625 against 1.25: within a factor of two, inside.
    def test_middle_passes(self):
        r = holdout.leave_one_out(self.PRECEDENTS, {}, ["B"])[0]
        self.assertAlmostEqual(r["ratio"], 1.25)
        self.assertTrue(r["within factor"])
        self.assertTrue(r["inside range"])

    def test_verdict(self):
        results = holdout.leave_one_out(self.PRECEDENTS, {}, ["A", "B", "C"])
        v = holdout.verdict(results, need_within=2, need_inside=2)
        self.assertEqual((v["within"], v["inside"]), (1, 1))
        self.assertFalse(v["pass"])


if __name__ == "__main__":
    unittest.main()
