"""Tests for src/housing_model/simulation.py: the draws, the runs and the percentiles (G4, D-161)."""
import unittest

import numpy as np

from housing_model import scenarios, simulation


class DrawTests(unittest.TestCase):
    """Each input is drawn from the curve its kind of evidence calls for."""

    def test_normal_matches_the_interval(self):
        rng = np.random.default_rng(1)
        draws = simulation.normal(rng, {"value": 0.43, "low": 0.32, "high": 0.54}, 0.90, 200000)
        self.assertAlmostEqual(np.mean(draws), 0.43, places=2)
        lo, hi = np.percentile(draws, [5, 95])
        self.assertAlmostEqual(lo, 0.32, places=2)
        self.assertAlmostEqual(hi, 0.54, places=2)

    def test_triangle_stays_in_range_and_peaks_at_the_central_value(self):
        rng = np.random.default_rng(2)
        draws = simulation.triangle(rng, {"value": 0.2, "low": 0.0, "high": 0.8}, 200000)
        self.assertGreaterEqual(draws.min(), 0.0)
        self.assertLessEqual(draws.max(), 0.8)
        self.assertAlmostEqual(np.mean(draws), (0.0 + 0.2 + 0.8) / 3, places=2)

    def test_triangle_with_no_range_is_the_central_value(self):
        draws = simulation.triangle(np.random.default_rng(3), {"value": 5, "low": 5, "high": 5}, 10)
        self.assertTrue((draws == 5).all())

    def test_triangle_refuses_a_central_value_outside_its_range(self):
        with self.assertRaises(ValueError):
            simulation.triangle(np.random.default_rng(4), {"value": 2, "low": 0, "high": 1}, 10)

    def test_same_seed_same_draws(self):
        setting = {"value": 1.7, "low": 0.44, "high": 2.6}
        a = simulation.triangle(np.random.default_rng(20261216), setting, 50)
        b = simulation.triangle(np.random.default_rng(20261216), setting, 50)
        self.assertTrue((a == b).all())


class RunTests(unittest.TestCase):
    """Each run follows the model's own rules, and the percentiles summarise the runs."""

    def test_nearest_case(self):
        labels = simulation.nearest([0.1, 0.4, 0.9], {"today": 0.0, "midpoint": 0.5, "premium": 1.0})
        self.assertEqual(list(labels), ["today", "midpoint", "premium"])

    def test_ramp_sums_match_the_ramp(self):
        self.assertAlmostEqual(simulation.ramp_sums([0.25], [4], 5)[0], sum(scenarios.ramp(0.25, 5, 4)))

    def test_uptake_runs_follow_whether_projects_pay(self):
        eligible = [1000, 3000]
        room = {"a": [10.0, -5.0], "b": [10.0, 10.0]}
        runs = simulation.uptake_runs(eligible, room, np.array(["a", "b"]), np.array([2.0, 2.0]), 0.5, np.array([4.0, 4.0]), 5)
        self.assertAlmostEqual(runs[0], (1000 * 2.0 * 4.0 + 3000 * 0.5 * 5) / 1000)
        self.assertAlmostEqual(runs[1], 4000 * 2.0 * 4.0 / 1000)

    def test_uptake_runs_treat_a_county_that_cannot_be_judged_as_not_paying(self):
        runs = simulation.uptake_runs([1000], {"a": [float("nan")]}, np.array(["a"]), np.array([2.0]), 0.5, np.array([4.0]), 5)
        self.assertAlmostEqual(runs[0], 1000 * 0.5 * 5 / 1000)

    def test_fee_cut_runs_give_the_central_result_at_central_inputs(self):
        runs = simulation.fee_cut_runs(5680, np.array([0.43]), 0.43, np.array([0.2]), 0.2, np.array([1.0]))
        self.assertAlmostEqual(runs[0], 5680)

    def test_fee_cut_runs_scale_with_what_reaches_builders(self):
        runs = simulation.fee_cut_runs(1000, np.array([0.86]), 0.43, np.array([0.6]), 0.2, np.array([1.0]))
        self.assertAlmostEqual(runs[0], 1000 * 2 * 0.5)

    def test_percentiles_and_ratios(self):
        summary = simulation.percentiles(np.arange(1, 1002))
        self.assertAlmostEqual(summary["p50"], 501)
        self.assertEqual(simulation.ratios(summary, 0), {"p10": 1.0, "p50": 1.0, "p90": 1.0})
        self.assertAlmostEqual(simulation.ratios(summary, 501)["p50"], 1.0)

    def test_share_largest(self):
        shares = simulation.share_largest({"a": np.array([3, 1, 1, 0]), "b": np.array([1, 2, 2, 1])})
        self.assertEqual(shares, {"a": 0.25, "b": 0.75})



class InsightTests(unittest.TestCase):
    """What the runs say: which input moves a result most, and the fee cut's cost per added unit."""

    def test_rank_correlation(self):
        self.assertAlmostEqual(simulation.rank_correlation([1, 2, 3, 4], [10, 20, 30, 45]), 1.0)
        self.assertAlmostEqual(simulation.rank_correlation([1, 2, 3, 4], [4, 3, 2, 1]), -1.0)
        self.assertEqual(simulation.rank_correlation([1, 1, 1], [1, 2, 3]), 0.0)

    def test_drivers_finds_the_input_that_moves_the_result(self):
        rng = np.random.default_rng(5)
        a, b = rng.random(5000), rng.random(5000)
        top = simulation.drivers({"a": a, "b": b}, 10 * a + b, top=2)
        self.assertEqual(top[0][0], "a")
        self.assertGreater(abs(top[0][1]), abs(top[1][1]))

    def test_fee_cut_cost_runs_match_the_model(self):
        per = simulation.fee_cut_cost_runs(np.array([1000.0]), np.array([10.0]), 25000, 25000, paid_back_per_unit=500)
        expected = (scenarios.net_public_cost_of_fee_cut(1000, 10, 25000, 25000)) / 10 - 500
        self.assertAlmostEqual(per[0], expected)
        self.assertTrue(np.isnan(simulation.fee_cut_cost_runs(np.array([1.0]), np.array([0.0]), 1, 1)[0]))

    def test_variance_shares_split_the_spread(self):
        rng = np.random.default_rng(6)
        a, b = rng.random(20000), rng.random(20000)
        shares = dict(simulation.variance_shares({"a": a, "b": b}, 3 * a + b))
        self.assertAlmostEqual(shares["a"], 0.9, delta=0.02)
        self.assertAlmostEqual(shares["b"], 0.1, delta=0.02)
        self.assertEqual(simulation.variance_shares({"a": a, "b": b}, 3 * a + b)[0][0], "a")

    def test_variance_share_of_an_ignored_input_is_near_zero(self):
        rng = np.random.default_rng(7)
        a, c = rng.random(20000), rng.random(20000)
        shares = dict(simulation.variance_shares({"a": a, "c": c, "fixed": np.full(20000, 0.5)}, a))
        self.assertLess(shares["c"], 0.01)
        self.assertEqual(shares["fixed"], 0.0)

if __name__ == "__main__":
    unittest.main()
