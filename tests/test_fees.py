"""Tests that a city's fees, an ADU's capped fees and a small building's fees are priced as the law and schedules say.

fees.py prices the fees behind the "after fees" line (D-150): a new house's fees by the Handbook's four
categories, an ADU's under Arizona's Laws 2026, ch. 121 cap (water and sewer at incremental demand, other
development fees at the lesser of 25% or a house's share), Mesa's rule that only a new or upsized meter pays
its capacity fee, and the fee that stands for a county. Each case below is worked by hand.
"""

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from housing_model import fees  # noqa: E402

# Two cities shaped like Mesa and Tucson in config/states/AZ.yaml.
MESA = {"water_sewer": [9528, 9528, 9528], "other_development": [311, 311, 311],
        "building_share": [0.0085, 0.0085, 0.0085], "environmental": [0, 0, 710], "planning": [0, 0, 1322],
        "shared_meter_pays_water_sewer": False}
TUCSON = {"water_sewer": [5994, 5994, 5994], "other_development": [2698, 6677, 9203],
          "building_share": [0.0108, 0.0108, 0.0155], "environmental": [0, 0, 600], "planning": [0, 0, 650],
          "shared_meter_pays_water_sewer": None}
LOCAL = {"cities": {"mesa": MESA, "tucson": TUCSON}, "counties": {"013": ["mesa"]}}


class HouseFeeTests(unittest.TestCase):
    """A new house pays every category; building fees follow its valuation."""

    # Mesa, $311,440 house: 9,528 + 311 + 0.0085 x 311,440 (2,647.24) = 12,486.24.
    def test_house_in_mesa(self):
        f = fees.house_fees(MESA, 311_440)
        self.assertAlmostEqual(f["impact"], 9_839)
        self.assertAlmostEqual(f["building"], 2_647.24)
        self.assertAlmostEqual(f["total"], 12_486.24)


class AduFeeTests(unittest.TestCase):
    """An ADU pays at most what Laws 2026, ch. 121 allows."""

    # Mesa: no capacity fee on the house's meter; other fees min(25% x 9,839, 311) = 311; building 850.
    def test_mesa_adu_pays_no_capacity_fee(self):
        f = fees.adu_fees(MESA, 100_000, 0.4)
        self.assertEqual(f["water_sewer"], 0)
        self.assertAlmostEqual(f["other"], 311)
        self.assertAlmostEqual(f["total"], 1_161)

    # Tucson: water and sewer 40% of 5,994 = 2,397.60; other min(25% x 12,671, 6,677) = 3,167.75; building 1,080.
    def test_tucson_adu_is_capped_at_a_quarter(self):
        f = fees.adu_fees(TUCSON, 100_000, 0.4)
        self.assertAlmostEqual(f["water_sewer"], 2_397.6)
        self.assertAlmostEqual(f["other"], 3_167.75)
        self.assertAlmostEqual(f["total"], 6_645.35)

    # Low case: the ADU shares the meter and pays no water or sewer fee; other min(25% x 8,692, 2,698) = 2,173.
    def test_low_case_shares_the_meter(self):
        f = fees.adu_fees(TUCSON, 100_000, 0.4, "low")
        self.assertEqual(f["water_sewer"], 0)
        self.assertAlmostEqual(f["total"], 3_253)

    # Planning and environmental review only in the high case: an ADU sits on an existing lot.
    def test_no_planning_or_review_fee_except_high(self):
        self.assertEqual(fees.adu_fees(MESA, 100_000, 0.4)["planning"], 0)
        self.assertEqual(fees.adu_fees(MESA, 100_000, 0.4, "high")["planning"], 1_322)


class SmallBuildingFeeTests(unittest.TestCase):
    """Each home pays a house's impact fees; a building's site fees are shared."""

    # Mesa, 3 homes at $200,000, high: 9,528 + 311 + 1,700 + 710/3 + 1,322/3 = 12,216.33.
    def test_site_fees_shared_among_homes(self):
        f = fees.small_building_fees(MESA, 200_000, 3, "high")
        self.assertAlmostEqual(f["total"], 12_216.333, places=2)


class CountyFeeTests(unittest.TestCase):
    """A county uses its own cities, or every city when none is listed."""

    def test_listed_county_uses_its_city(self):
        total = fees.county_fee(LOCAL, "013", lambda c: fees.house_fees(c, 0)["total"])
        self.assertAlmostEqual(total, 9_839)

    # Unlisted: the mean of Mesa (9,839) and Tucson (12,671) centrally, the lower one in the low case.
    def test_other_county_uses_every_city(self):
        self.assertAlmostEqual(fees.county_fee(LOCAL, "021", lambda c: fees.house_fees(c, 0)["total"]), 11_255)
        self.assertAlmostEqual(fees.county_fee(LOCAL, "021", lambda c: fees.house_fees(c, 0, "low")["total"], "low"), 8_692)

    def test_no_local_fees_gives_none(self):
        self.assertIsNone(fees.county_fee({}, "013", lambda c: 0))


class LandAndTimeTests(unittest.TestCase):
    """The land-price share by category, and interest on fees deferred or land held."""

    # 9,528 at half and 311 at none: 4,764 / 9,839 = 0.4842.
    def test_absorbed_share_is_weighted_by_dollars(self):
        share = fees.absorbed_share({"water_sewer": 9_528, "other": 311}, {"water_sewer": 0.5, "other": 0.0})
        self.assertAlmostEqual(share, 4_764 / 9_839)
        self.assertEqual(fees.absorbed_share({"water_sewer": 0}, {"water_sewer": 0.5}), 0.0)

    # $10,000 at 6% for 6 months: 300.
    def test_interest_cost(self):
        self.assertAlmostEqual(fees.interest_cost(10_000, 0.06, 6), 300)


if __name__ == "__main__":
    unittest.main()
