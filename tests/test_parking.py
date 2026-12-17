"""Tests for the parking reform (src/housing_model/parking.py), rules from config/preregistration.yaml PARKING-REDUCTION."""

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src"))

from housing_model import parking, scenarios, settings  # noqa: E402


class ShareDroppedTests(unittest.TestCase):
    """The share of required spaces dropped, from the ten places' reductions."""

    # The committed low, central and high are what the pre-registered rule gives from the places listed beside them.
    def test_parameters_match_the_rule(self):
        p = settings.load_parameters()["parking_share_dropped"]
        got = parking.share_dropped(p["places"], p["core_ratio"])
        for case, key in (("low", "low"), ("central", "value"), ("high", "high")):
            self.assertAlmostEqual(got[case], p[key], delta=0.001)

    # The pre-registration's expected values: 0%, 25%, 41%; without Cincinnati 0%, 24%, 40%.
    def test_expected_values_with_and_without_cincinnati(self):
        p = settings.load_parameters()["parking_share_dropped"]
        full = parking.share_dropped(p["places"], p["core_ratio"])
        less = parking.share_dropped(p["places"], p["core_ratio"], leave_out=["Cincinnati"])
        self.assertEqual([round(full[c], 2) for c in parking.CASES], [0.0, 0.25, 0.41])
        self.assertEqual([round(less[c], 2) for c in parking.CASES], [0.0, 0.24, 0.40])

    # An increase in spaces counts as no reduction, never a negative one.
    def test_increase_counts_as_zero(self):
        got = parking.share_dropped({"a": 50, "b": 50}, 1.0)
        self.assertEqual(got["high"], 0.0)


class SpacesTests(unittest.TestCase):
    """Spaces required per unit, by city and county."""

    PACK = {"state_cap": {"spaces": 1},
            "cities": {"a": {"2": 1.5, "5+": 1.5, "capped": ["2"]}, "b": {"2": 2.1, "5+": [1.25, 1.625, 2.0]}},
            "counties": {"001": ["a", "b"], "002": ["b"]}}

    # A capped type: the cap in the low case, the city's figure in the high, and the figure weighted by coverage between.
    def test_capped_type(self):
        city = self.PACK["cities"]["a"]
        self.assertEqual(parking.city_spaces(city, "2", "low", 0.1, 1), 1)
        self.assertEqual(parking.city_spaces(city, "2", "high", 0.1, 1), 1.5)
        self.assertAlmostEqual(parking.city_spaces(city, "2", "central", 0.1, 1), 0.1 * 1 + 0.9 * 1.5)

    # An uncapped type keeps its own low, central and high.
    def test_range_from_the_code(self):
        city = self.PACK["cities"]["b"]
        self.assertEqual([parking.city_spaces(city, "5+", c) for c in parking.CASES], [1.25, 1.625, 2.0])

    # A county combines its cities as county_fee does: lowest, mean, highest; an unlisted county has no result.
    def test_county_combines_cities(self):
        cov = {"a": 0.0}
        self.assertEqual(parking.county_spaces(self.PACK, "001", "2", "low", cov), 1)
        self.assertAlmostEqual(parking.county_spaces(self.PACK, "001", "2", "central", cov), (1.5 + 2.1) / 2)
        self.assertEqual(parking.county_spaces(self.PACK, "001", "2", "high", cov), 2.1)
        self.assertIsNone(parking.county_spaces(self.PACK, "009", "2", "central", cov))

    # Arizona's pack has each city's code figures as read (R109-R111, R113) and the counties they stand for.
    def test_arizona_pack(self):
        local = settings.load_pack("AZ")["local_parking"]
        self.assertEqual(local["cities"]["phoenix"]["5+"], 1.5)
        self.assertEqual(local["cities"]["mesa"]["5+"], 2.1)
        self.assertEqual(local["cities"]["tucson"]["5+"], [1.25, 1.625, 2.0])
        self.assertEqual(local["cities"]["maricopa_city"]["2"], 2.1)
        self.assertEqual(local["cities"]["maricopa_city"]["5+"], [1.7, 1.95, 2.2])
        self.assertEqual(local["counties"], {"013": ["phoenix", "mesa"], "019": ["tucson"], "021": ["maricopa_city"]})


class ResultTests(unittest.TestCase):
    """Cost per space, saving and added units."""

    # Surface land in the low and central cases, a structured space in the high.
    def test_cost_per_space(self):
        self.assertEqual(parking.cost_per_space("central", 7.0, 330, 29000), 2310.0)
        self.assertEqual(parking.cost_per_space("high", 7.0, 330, 29000), 29000)

    # Saving = spaces x share x cost; added units follow the fee cut's arithmetic; types without a requirement are left out.
    def test_county_result(self):
        out = parking.county_result({"1": 100, "2": 50, "5+": 200}, {"2": 250000, "5+": 300000}, {"2": 1.5, "5+": 2.0},
                                    0.25, 2000, 0.43)
        self.assertNotIn("1", out)
        self.assertAlmostEqual(out["5+"]["saving"], 2.0 * 0.25 * 2000)
        self.assertAlmostEqual(out["2"]["added"], scenarios.cost_cut_homes(50, 750, 250000, 0.43))


if __name__ == "__main__":
    unittest.main()
