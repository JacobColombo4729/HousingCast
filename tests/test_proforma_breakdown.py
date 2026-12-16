"""The Pro Forma's breakdown: the parts under each line multiply or add back to the line.

The dashboard data (design/mockups/v5/data/scenarios.js) carry, for each Arizona county, the parts behind the Pro
Forma's lines: the lot's size and land value per square foot, a size and a cost per square foot for construction, the
ADU's rent, vacancy, costs and loan, and each city's fees on a new house by category (notebook 19). Each test checks
the parts against the line the model itself exports, so the breakdown cannot drift from the result it explains.
"""
import json
import os
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "design", "mockups", "v5", "data", "scenarios.js")


def arizona():
    """Arizona's record in the dashboard data."""
    with open(DATA, encoding="utf-8") as f:
        text = f.read()
    return json.loads(text[text.index("=", text.index("window")) + 1:].strip().rstrip(";"))["states"]["04"]


class BreakdownTests(unittest.TestCase):
    """Check each county's parts against its lines."""

    @classmethod
    def setUpClass(cls):
        cls.state = arizona()
        cls.counties = {f: c for f, c in cls.state["counties"].items() if c.get("parts")}

    # Every Arizona county with a typical house has its parts.
    def test_every_county_has_parts(self):
        houses = [f for f, c in self.state["counties"].items() if c.get("house", {}).get("value") is not None]
        self.assertEqual(sorted(houses), sorted(self.counties))

    # Lot size x land value per square foot is the land line; house size x cost per square foot the construction line.
    def test_house_land_and_construction(self):
        for fips, c in self.counties.items():
            with self.subTest(county=fips):
                x = c["parts"]
                self.assertAlmostEqual(x["lot_sqft"] * x["land_per_sqft"], c["house"]["land"], delta=1)
                self.assertAlmostEqual(x["house_sqft"] * x["cost_per_sqft"], c["house"]["construction"], delta=1)

    # An ADU's construction is its size x the house's cost per square foot x the small-home factor, and its net
    # rent carries the loan the value line shows: rent less vacancy, operating costs and tax, over 30 years.
    def test_adu_construction_and_loan(self):
        for fips, c in self.counties.items():
            v = c["parts"].get("adu_value")
            if not v:
                continue
            with self.subTest(county=fips):
                x = c["parts"]
                self.assertAlmostEqual(x["adu_sqft"] * x["cost_per_sqft"] * x["adu_ratio"], c["adu"]["construction"], delta=1)
                net = v["rent"] * 12 * (1 - v["vacancy"]) - v["operating"] - v["tax"]
                self.assertAlmostEqual(net, v["net_rent"], delta=1)
                monthly = v["rate"] / 12
                loan = v["net_rent"] / 12 * (1 - (1 + monthly) ** -(v["years"] * 12)) / monthly
                self.assertAlmostEqual(loan, c["adu"]["value"], delta=2)

    # A 2-6 unit building's land per unit is the lot over its units, and its construction the house's times the
    # building's factor (the exported factor is rounded to three decimals).
    def test_small_building_land_and_construction(self):
        ratio = self.state["small_building_ratio"]
        for fips, c in self.counties.items():
            for h, p in c.get("sizes", {}).items():
                with self.subTest(county=fips, units=h):
                    self.assertAlmostEqual(p["land"] * int(h), c["house"]["land"], delta=1)
                    self.assertAlmostEqual(p["construction"], c["house"]["construction"] * ratio[h], delta=0.0005 * c["house"]["construction"])

    # Each city's fee categories add to its total, and the totals are the ones the Fees menu shows.
    def test_fee_parts_add_to_the_city_total(self):
        found = 0
        for fips, c in self.counties.items():
            for (name, parts), (menu_name, menu_total) in zip(c.get("house_fee_parts_by_city") or [], c.get("house_fees_by_city") or []):
                with self.subTest(county=fips, city=name):
                    self.assertEqual(name, menu_name)
                    self.assertAlmostEqual(sum(v for k, v in parts.items() if k != "total"), parts["total"], delta=2)
                    self.assertAlmostEqual(parts["total"], menu_total, delta=1)
                    found += 1
        self.assertEqual(found, 3)


if __name__ == "__main__":
    unittest.main()
