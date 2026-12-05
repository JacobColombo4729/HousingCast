"""Tests that typical projects are built from the right data and priced correctly.

projects.py turns county data into the typical new project the cost engine prices. These tests check
the averaging of declared construction values, the new-home premium, a typical house worked out by
hand, that a county missing an input is skipped rather than guessed, and the share of homes in
counties where the typical project pencils.
"""

import unittest

from housing_model import projects

PARAMS = {"soft_cost_share_single_family": {"value": 0.10},
          "required_margin": {"value": 0.15}}

# A county: one-unit homes declared at $300,000 for 2,000 sq ft ($150 a sq ft), a 7,000 sq ft lot at
# $10 a sq ft ($70,000 of land), and a median home worth $400,000.
COUNTY = {"declared_per_home": {"1": 300_000, "2": 150_000}, "home_sqft": 2_000, "lot_sqft": 7_000,
          "land_per_sqft": 10, "median_value": 400_000}


class DeclaredCostTests(unittest.TestCase):
    """Construction value per home, averaged over the chosen years by county and building type."""

    def test_averages_value_over_units_within_the_years(self):
        rows = [
            {"county_fips": "013", "year": 2021, "type": "1", "units": 10, "value": 3_000_000},
            {"county_fips": "013", "year": 2025, "type": "1", "units": 30, "value": 9_600_000},
            {"county_fips": "013", "year": 2020, "type": "1", "units": 99, "value": 1},   # before the window
            {"county_fips": "013", "year": 2026, "type": "1", "units": 99, "value": 1},   # after it
            {"county_fips": "013", "year": 2022, "type": "2", "units": 4, "value": 600_000},
            {"county_fips": "001", "year": 2022, "type": "1", "units": 0, "value": 0},   # nothing permitted
        ]
        result = projects.declared_cost_per_home(rows, 2021, 2026)
        self.assertAlmostEqual(result["013"]["1"], 12_600_000 / 40)
        self.assertAlmostEqual(result["013"]["2"], 150_000)
        self.assertNotIn("001", result)


class PremiumTests(unittest.TestCase):
    """The new-home price over the home-weighted median value."""

    # Weighted median value: (200,000 x 1 + 400,000 x 3) / 4 = 350,000; 525,000 / 350,000 = 1.5.
    def test_weights_by_homes(self):
        self.assertAlmostEqual(projects.new_home_premium(525_000, [(200_000, 1), (400_000, 3)]), 1.5)

    def test_refuses_no_homes(self):
        with self.assertRaises(ValueError):
            projects.new_home_premium(500_000, [(300_000, 0)])


class TypicalProjectTests(unittest.TestCase):
    """A typical house, worked out by hand, and the missing-input cases."""

    # Land 70,000 + construction 300,000 + fees 50,000 = 420,000; soft costs make that 90% of the
    # total, so 466,667. Worth 400,000 x 1.5 = 600,000: a margin of about 28.6%, which pencils at 15%.
    def test_house_worked_by_hand(self):
        result = projects.typical_projects({"013": COUNTY}, PARAMS, 1.5, fee=50_000)["013"]["single_family"]
        self.assertAlmostEqual(result["inputs"]["construction_cost_per_square_foot"], 150)
        self.assertAlmostEqual(result["inputs"]["land_cost"], 70_000)
        self.assertAlmostEqual(result["lines"]["total_cost"], 420_000 / 0.9)
        self.assertAlmostEqual(result["lines"]["margin"], 600_000 / (420_000 / 0.9) - 1)
        self.assertTrue(result["lines"]["pencils"])

    # The same county with a $250,000 median: worth 375,000, below its cost, so it does not pencil.
    def test_cheap_county_does_not_pencil(self):
        result = projects.typical_projects({"013": {**COUNTY, "median_value": 250_000}}, PARAMS, 1.5, fee=50_000)
        self.assertFalse(result["013"]["single_family"]["lines"]["pencils"])

    # A county without land prices or without one-unit permits is left out, not filled in.
    def test_missing_input_skips_the_county(self):
        no_land = {**COUNTY, "land_per_sqft": None}
        no_permits = {**COUNTY, "declared_per_home": {"2": 150_000}}
        self.assertEqual(projects.typical_projects({"a": no_land, "b": no_permits}, PARAMS, 1.5, fee=50_000), {})

    def test_unknown_kind_is_refused(self):
        with self.assertRaises(ValueError):
            projects.typical_project("castle", COUNTY, PARAMS, 1.5, fee=50_000)


class PencilShareTests(unittest.TestCase):
    """The share of homes in counties where the typical project pencils."""

    def test_weighted_share(self):
        priced = projects.typical_projects({"a": COUNTY, "b": {**COUNTY, "median_value": 250_000}}, PARAMS, 1.5, fee=50_000)
        self.assertAlmostEqual(projects.pencil_share(priced, "single_family", {"a": 300, "b": 100}), 0.75)

    def test_no_weight_gives_none(self):
        priced = projects.typical_projects({"a": COUNTY}, PARAMS, 1.5, fee=50_000)
        self.assertIsNone(projects.pencil_share(priced, "single_family", {"z": 5}))


if __name__ == "__main__":
    unittest.main()


class AdoptedMethodTests(unittest.TestCase):
    """Check the adopted way of pricing typical projects (D-127, D-128, D-130), worked by hand."""

    def test_anchored_value(self):
        # A division selling at $500,000, a county whose new homes are 10% above the division's.
        self.assertAlmostEqual(projects.anchored_value(500_000, 440_000, 400_000), 550_000)

    def test_soft_costs_are_a_share_of_the_total(self):
        # 30% of the total on $70 of hard costs is $30.
        self.assertAlmostEqual(projects.soft_costs(70, 0.30), 30)

    def test_prices_by_type(self):
        # Lot $40,000, house construction $200,000, duplex ratio 0.5, 3-4 ratio 0.6, 30% soft costs.
        # Duplex cost per home: (20,000 + 100,000) / 0.7 = 171,429; a lenders' value of 150,000 is raised to it.
        prices = projects.prices_by_type(400_000, {2: 150_000}, 40_000, 200_000, {2: 0.5, 3: 0.6, 4: 0.6}, 140_000, 0.30)
        self.assertAlmostEqual(prices["2"], 120_000 / 0.7)
        self.assertAlmostEqual(prices["3-4"], ((40_000 / 3 + 120_000) / 0.7 + (10_000 + 120_000) / 0.7) / 2)
        self.assertAlmostEqual(prices["5+"], 200_000)                      # 140,000 / 0.7
        with_margin = projects.prices_by_type(400_000, {}, 40_000, 200_000, {2: 0.5, 3: 0.6, 4: 0.6}, 140_000, 0.30, apartment_margin=0.15)
        self.assertAlmostEqual(with_margin["5+"], 230_000)                 # 200,000 x 1.15
        self.assertEqual(prices["1"], 400_000)
        # A lenders' value above the cost is kept, raised by the value factor.
        self.assertAlmostEqual(projects.prices_by_type(400_000, {2: 300_000}, 40_000, 200_000, {2: 0.5, 3: 0.6, 4: 0.6},
                                                       140_000, 0.30, value_factor=1.1)["2"], 330_000)

    def test_income_value(self):
        # $2,000 a month, 5% vacant, $4,800 of costs: $18,000 net; at a 5% cap rate and 1% tax rate, $300,000.
        self.assertAlmostEqual(projects.income_value(2_000, 0.05, 4_800, 0.01, 0.05), 300_000)
        self.assertEqual(projects.income_value(300, 0.05, 4_800, 0.01, 0.05), 0.0)

    def test_blended_price_adds_up(self):
        # 60 houses at $400,000 and 40 apartments at $200,000: the added homes from a $20,000 saving at
        # response 1 are 60 x 0.05 + 40 x 0.10 = 7; the blended price gives 100 x 20,000 / price = 7.
        price = projects.blended_price({"1": 60, "5+": 40}, {"1": 400_000, "5+": 200_000})
        self.assertAlmostEqual(100 * 20_000 / price, 7)
        self.assertEqual(projects.blended_price({}, {"1": 400_000}), 400_000)

    def test_price_at_least_cost(self):
        # Land $40,000 + construction $50,000 at a 10% soft-cost share cost $100,000: a $76,800 value is
        # raised to the cost; a $300,000 value is kept.
        self.assertAlmostEqual(projects.price_at_least_cost(76_800, 40_000, 50_000, 0.10), 100_000)
        self.assertEqual(projects.price_at_least_cost(300_000, 40_000, 50_000, 0.10), 300_000)

    def test_new_home_value_replaces_the_premium(self):
        county = {**COUNTY, "new_home_value": 600_000}
        project = projects.typical_project("single_family", county, PARAMS, fee=50_000)
        self.assertEqual(project["value_per_home"], 600_000)

    def test_fee_is_required(self):
        with self.assertRaises(ValueError):
            projects.typical_project("single_family", COUNTY, PARAMS, 1.5)

    def test_lender_values_fall_back_to_the_state(self):
        loans = ([{"county_code": "04013", "state_code": "AZ", "homes": 2, "occupancy_type": "3", "property_value": 500_000}] * 100
                 + [{"county_code": "04015", "state_code": "AZ", "homes": 2, "occupancy_type": "3", "property_value": 300_000}] * 5
                 + [{"county_code": "04013", "state_code": "AZ", "homes": 2, "occupancy_type": "1", "property_value": 9}])
        self.assertEqual(projects.lender_values_by_size(loans, "04013", "AZ", sizes=(2,))[2],
                         {"value": 250_000, "loans": 100, "from": "county"})
        self.assertEqual(projects.lender_values_by_size(loans, "04015", "AZ", sizes=(2,))[2]["from"], "state")
        # D-137: a county on the state's figure is scaled by its home values against the state's.
        self.assertAlmostEqual(projects.lender_values_by_size(loans, "04015", "AZ", sizes=(2,), state_scale=0.5)[2]["value"],
                               projects.lender_values_by_size(loans, "04015", "AZ", sizes=(2,))[2]["value"] * 0.5)

    def test_trend_brackets_five_and_six(self):
        # value = 120,000 + 240,000 / homes exactly: 2 -> 240,000, 3 -> 200,000, 4 -> 180,000.
        bracket = projects.extend_by_trend({2: 240_000, 3: 200_000, 4: 180_000})
        self.assertAlmostEqual(bracket[5][0], 168_000)
        self.assertAlmostEqual(bracket[6][0], 160_000)
        self.assertEqual(bracket[6][1], 180_000)

    def test_adu_loan_room(self):
        # $1,000 a month, no vacancy, $2,000 costs, no tax: $10,000 a year; at 6% for 30 years a loan
        # of about $139,000; less $100,000 to build.
        result = projects.adu_loan_room(1_000, 0, 2_000, 0, 100_000, 0.06)
        self.assertAlmostEqual(result["net_rent"], 10_000)
        self.assertAlmostEqual(result["room"], result["loan_carried"] - 100_000)
        self.assertTrue(138_000 < result["loan_carried"] < 140_000)

    def test_small_building_rooms(self):
        # A duplex home: $50,000 of a $100,000 lot, $300,000 x 0.5 to build = $200,000 hard; 30% soft
        # costs add $85,714; valued at $300,000: room $14,286.
        rooms = projects.small_building_rooms({2: 300_000}, 100_000, 300_000, {2: 0.5}, 0.30)
        self.assertAlmostEqual(rooms[2], 300_000 - 200_000 - 200_000 * 0.3 / 0.7)

    def test_homes_that_fit(self):
        # A 7,000 sq ft lot at FAR 0.5 allows 3,500 sq ft: three 1,000 sq ft homes; at 1.0, seven, capped at 6.
        self.assertEqual(projects.homes_that_fit(7_000, 0.5, 1_000), 3)
        self.assertEqual(projects.homes_that_fit(7_000, 1.0, 1_000), 6)
        self.assertEqual(projects.homes_that_fit(7_000, 0.2, 1_000), 1)   # not even a duplex
        self.assertEqual(projects.homes_that_fit(7_000, None, 1_000, most=4), 4)   # no cap
        self.assertEqual(projects.homes_that_fit(None, 0.5, 1_000), 6)   # no lot size: no cap applied

    def test_small_building_ratios_median_year_and_fallback(self):
        rows = []
        for year, (one, two) in {2021: (300, 120), 2022: (300, 150), 2023: (300, 600)}.items():
            rows += [{"state_fips": "04", "year": year, "type": "1", "units": 1, "value": one},
                     {"state_fips": "04", "year": year, "type": "2", "units": 200, "value": two * 200},
                     {"state_fips": "04", "year": year, "type": "3-4", "units": 1, "value": 150},
                     {"state_fips": "35", "year": year, "type": "1", "units": 1, "value": 100},
                     {"state_fips": "35", "year": year, "type": "3-4", "units": 1, "value": 50}]
        ratios = projects.small_building_ratios(rows, "04")
        self.assertAlmostEqual(ratios["2"], 0.5)          # median of 0.4, 0.5 and 2.0
        self.assertEqual(ratios["from"]["2"], "state")    # 600 duplex homes
        self.assertEqual(ratios["from"]["3-4"], "national")
        self.assertEqual(set(projects.small_building_ratios(rows, "04", kinds=("2",))), {"2", "from"})

