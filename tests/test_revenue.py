"""Tests for revenue to the state and local governments (housing_model.revenue)."""
import unittest

from housing_model import revenue


class RevenueTests(unittest.TestCase):
    """Each formula on hand-worked numbers."""

    def test_city_rate_is_weighted_and_unincorporated_pays_none(self):
        rows = [{"place": "Alpha city", "county_fips": "001", "units": 300},
                {"place": "Beta town", "county_fips": "001", "units": 100},
                {"place": "County 1 Unincorporated Area", "county_fips": "001", "units": 600}]
        rates = revenue.city_rate_by_county(rows, {"ALPHA": 2.0, "BETA": 4.0})
        self.assertAlmostEqual(rates["001"], (300 * 2.0 + 100 * 4.0) / 1000)

    def test_construction_tax(self):
        self.assertAlmostEqual(revenue.construction_tax(200_000, 6.3, 2.3, 0.65), 200_000 * 0.65 * 0.086)

    def test_property_tax(self):
        self.assertAlmostEqual(revenue.property_tax_a_year(400_000, 0.55, 0.10, 10.0), 2_200.0)

    def test_tax_years(self):
        self.assertEqual(revenue.tax_years([10, 10, 10, 10, 10]), 10 * (4 + 3 + 2 + 1 + 0))


if __name__ == "__main__":
    unittest.main()
