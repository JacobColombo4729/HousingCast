"""Tests for the scenario arithmetic (D-132, D-133, D-136), worked by hand."""

import unittest

from housing_model import scenarios

SETTING = {"value": 1.7, "low": 0.44, "high": 2.6}


class RampTests(unittest.TestCase):
    """Check the uptake ramp."""
    # From the first-year share in equal steps to the full rate in year four, then full.
    def test_shape(self):
        self.assertEqual(scenarios.ramp(0.25, 5), [0.25, 0.5, 0.75, 1.0, 1.0])

    def test_refuses_a_zero_share(self):
        with self.assertRaises(ValueError):
            scenarios.ramp(0, 5)


class NewlyAllowedTests(unittest.TestCase):
    """Check homes from newly allowed lots."""
    # 10,000 eligible homes at 2 a year per 1,000, ramp summing to 3.5: 70 homes.
    def test_homes(self):
        self.assertAlmostEqual(scenarios.newly_allowed_homes(10_000, 2.0, [0.25, 0.5, 0.75, 1, 1]), 70.0)

    def test_rate_follows_whether_it_pays(self):
        self.assertEqual(scenarios.uptake_rate(True, SETTING), 1.7)
        self.assertEqual(scenarios.uptake_rate(False, SETTING), 0.44)
        self.assertEqual(scenarios.uptake_rate(None, SETTING), 0.44)


class CostCutTests(unittest.TestCase):
    """Check the fee cut's added homes and public cost."""
    # 10,000 baseline homes, response 1.0, $25,000 off a $500,000 home (5%): 500 more homes.
    def test_fee_cut(self):
        self.assertAlmostEqual(scenarios.cost_cut_homes(10_000, 25_000, 500_000, 1.0), 500.0)

    def test_refuses_a_zero_price(self):
        with self.assertRaises(ValueError):
            scenarios.cost_cut_homes(10, 1, 0, 1.0)


class TotalsTests(unittest.TestCase):
    """Check property taxes and totals."""
    def test_taxes(self):
        self.assertAlmostEqual(scenarios.property_taxes(100, 200_000, 0.005), 100_000.0)

    def test_state_is_the_sum_of_counties(self):
        rows = [{"homes": 10}, {"homes": 5.5}, {"homes": None}, {}]
        self.assertEqual(scenarios.state_total(rows, "homes"), 15.5)

    def test_weighted_median(self):
        self.assertEqual(scenarios.weighted_median([1, 2, 10], [1, 1, 5]), 10)
        self.assertEqual(scenarios.weighted_median([1, float("nan"), 3], [1, 1, 1]), 1)
        self.assertIsNone(scenarios.weighted_median([], []))


class ScenarioHomesTests(unittest.TestCase):
    """Check homes when a project pays and when it does not."""
    # Pays: central along the ramp. Does not pay: the low (early) rate held flat, not ramped again.
    def test_pays_and_not(self):
        shares = [0.25, 0.5, 0.75, 1, 1]
        self.assertAlmostEqual(scenarios.scenario_homes(10_000, True, SETTING, shares), 10 * 1.7 * 3.5)
        self.assertAlmostEqual(scenarios.scenario_homes(10_000, False, SETTING, shares), 10 * 0.44 * 5)
        self.assertAlmostEqual(scenarios.scenario_homes(10_000, None, SETTING, shares), 10 * 0.44 * 5)

    def test_high_case_keeps_the_pays_rule(self):
        shares = [0.25, 0.5, 0.75, 1.0, 1.0]
        setting = {"value": 0.8, "low": 0.2, "high": 1.6}
        self.assertAlmostEqual(scenarios.scenario_homes_high(10_000, True, setting, shares), 10 * 1.6 * 3.5)
        self.assertAlmostEqual(scenarios.scenario_homes_high(10_000, False, setting, shares), 10 * 0.2 * 5)
        self.assertAlmostEqual(scenarios.scenario_homes_high(10_000, None, setting, shares), 10 * 0.2 * 5)

    def test_net_public_cost(self):
        # $25,000 off 1,000 baseline homes, 50 added homes that pay the other $25,000.
        self.assertEqual(scenarios.net_public_cost_of_fee_cut(1_000, 50, 25_000), 23_750_000)

    # A 25% cut of a $50,000 fee: $12,500 forgone on each of 1,000 baseline homes; the 50 added homes still pay $37,500 each.
    def test_net_public_cost_other_cut(self):
        self.assertEqual(scenarios.net_public_cost_of_fee_cut(1_000, 50, 12_500, fee_still_paid=37_500), 10_625_000)

