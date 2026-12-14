"""Tests for src/housing_model/pooling.py: errors from counts, the random-effects pool and its intervals."""
import math
import unittest

from housing_model import pooling


class ErrorTests(unittest.TestCase):
    """A log rate's error comes from its unit counts."""

    # A gross count of 100 units: the error of its log is 1 over its square root.
    def test_gross_count(self):
        self.assertAlmostEqual(pooling.log_rate_error(100), 0.1)

    # A rise of 60 over 40 scaled to the window: sqrt(100 + 40) / 60.
    def test_rise_counts_both_periods(self):
        self.assertAlmostEqual(pooling.log_rate_error(100, 40, 1.0), math.sqrt(140) / 60)

    # No rise, no log rate.
    def test_no_rise_has_no_error(self):
        self.assertIsNone(pooling.log_rate_error(50, 60, 1.0))


class PoolTests(unittest.TestCase):
    """DerSimonian-Laird on made-up places, worked by hand."""

    # Places that agree exactly: no spread between them, and the pool is their common rate.
    def test_identical_places_have_no_spread(self):
        pool = pooling.dersimonian_laird([math.log(2)] * 3, [0.1, 0.2, 0.3])
        self.assertAlmostEqual(pool["tau2"], 0.0)
        self.assertAlmostEqual(math.exp(pool["pooled"]), 2.0)
        self.assertAlmostEqual(pool["i2"], 0.0)

    # Two places far apart with equal small errors: tau2 by hand, (Q - 1) / (sum w - sum w2 / sum w), with w = 100.
    def test_spread_between_places(self):
        pool = pooling.dersimonian_laird([0.0, 1.0], [0.1, 0.1])
        q = 100 * 0.25 + 100 * 0.25
        self.assertAlmostEqual(pool["tau2"], (q - 1) / (200 - 20000 / 200))
        self.assertAlmostEqual(pool["pooled"], 0.5)

    # The prediction interval is wider than the confidence interval, and both hold the pooled rate.
    def test_prediction_interval_is_wider(self):
        out = pooling.intervals(pooling.dersimonian_laird([0.0, 0.5, 1.0], [0.1, 0.1, 0.1]))
        self.assertLess(out["pi_low"], out["ci_low"])
        self.assertGreater(out["pi_high"], out["ci_high"])
        self.assertTrue(out["ci_low"] < out["rate"] < out["ci_high"])


if __name__ == "__main__":
    unittest.main()
