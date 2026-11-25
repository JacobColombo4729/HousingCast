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

    def test_per_unit_spreads_property_tax_over_when_units_are_permitted(self):
        # Half the units in year one (4 years of tax left), half in year five (none): 2 years on average.
        r = revenue.per_unit(3_000, 1_000, 500, [1, 0, 0, 0, 1])
        self.assertAlmostEqual(r["property tax"], 2_000)
        self.assertAlmostEqual(r["total"], 3_000 + 2_000 + 500)
        self.assertEqual(revenue.per_unit(0, 1_000, 0, [0, 0])["property tax"], 0.0)


class CityRateTableTests(unittest.TestCase):
    """ADOR's rate table: city rows for one business code."""

    def test_keeps_city_rows_for_the_business_code(self):
        import os
        import tempfile

        from housing_model.ingest import ador_rates
        text = ("\ufeffRegionCode,RegionName,BusinessCode,BusinessCodesName,TaxRate\n"
                "PX,Phoenix,015,PRIME CONTRACTING,2.8\nPX,Phoenix,017,RETAIL,2.3\nMAR,MARICOPA COUNTY,015,PRIME CONTRACTING,0.7\n")
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, encoding="utf-8") as f:
            f.write(text)
        try:
            self.assertEqual(ador_rates.read_city_rates(f.name, "015"), {"PHOENIX": 2.8})
        finally:
            os.remove(f.name)


if __name__ == "__main__":
    unittest.main()
