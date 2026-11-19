"""Tests for the scenario arithmetic (D-132, D-133, D-136), worked by hand."""

import unittest

from housing_model import scenarios

SETTING = {"value": 1.7, "low": 0.44, "high": 2.6}


class RampTests(unittest.TestCase):
    # From the first-year share in equal steps to the full rate in year four, then full.
    def test_shape(self):
        self.assertEqual(scenarios.ramp(0.25, 5), [0.25, 0.5, 0.75, 1.0, 1.0])

    def test_refuses_a_zero_share(self):
        with self.assertRaises(ValueError):
            scenarios.ramp(0, 5)


class NewlyAllowedTests(unittest.TestCase):
    # 10,000 eligible homes at 2 a year per 1,000, ramp summing to 3.5: 70 homes.
    def test_homes(self):
        self.assertAlmostEqual(scenarios.newly_allowed_homes(10_000, 2.0, [0.25, 0.5, 0.75, 1, 1]), 70.0)

    def test_rate_follows_whether_it_pays(self):
        self.assertEqual(scenarios.uptake_rate(True, SETTING), 1.7)
        self.assertEqual(scenarios.uptake_rate(False, SETTING), 0.44)
        self.assertEqual(scenarios.uptake_rate(None, SETTING), 1.7)


class CostCutTests(unittest.TestCase):
    # 10,000 baseline homes, response 1.0, $25,000 off a $500,000 home (5%): 500 more homes.
    def test_fee_cut(self):
        self.assertAlmostEqual(scenarios.cost_cut_homes(10_000, 25_000, 500_000, 1.0), 500.0)

    def test_refuses_a_zero_price(self):
        with self.assertRaises(ValueError):
            scenarios.cost_cut_homes(10, 1, 0, 1.0)


class TotalsTests(unittest.TestCase):
    def test_taxes(self):
        self.assertAlmostEqual(scenarios.property_taxes(100, 200_000, 0.005), 100_000.0)

    def test_state_is_the_sum_of_counties(self):
        rows = [{"homes": 10}, {"homes": 5.5}, {"homes": None}, {}]
        self.assertEqual(scenarios.state_total(rows, "homes"), 15.5)

    def test_weighted_median(self):
        self.assertEqual(scenarios.weighted_median([1, 2, 10], [1, 1, 5]), 10)
        self.assertEqual(scenarios.weighted_median([1, float("nan"), 3], [1, 1, 1]), 1)
        self.assertIsNone(scenarios.weighted_median([], []))

