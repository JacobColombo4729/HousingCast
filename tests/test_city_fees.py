"""The Pro Forma's Fees menu: each county's own cities' fees on a new house match notebook 19.

The dashboard data (design/mockups/v5/data/scenarios.js) give Maricopa (Phoenix, Mesa) and Pima (Tucson) the central
fees each city charges a new house, read from the table notebook 19 prints; every other county has none, because no
other city's fee schedule is in the model.
"""
import glob
import json
import os
import re
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "design", "mockups", "v5", "data", "scenarios.js")
NOTEBOOK = glob.glob(os.path.join(ROOT, "notebooks", "19_*.ipynb"))[0]
OWN = {"04013": ["Phoenix", "Mesa"], "04019": ["Tucson (with Pima County sewer)"]}


def arizona():
    """Arizona's record in the dashboard data."""
    with open(DATA, encoding="utf-8") as f:
        text = f.read()
    return json.loads(text[text.index("=", text.index("window")) + 1:].strip().rstrip(";"))["states"]["04"]


def notebook_central():
    """{city: central total} from notebook 19's table of fees by city and case."""
    with open(NOTEBOOK, encoding="utf-8") as f:
        cells = json.load(f)["cells"]
    for cell in cells:
        for out in cell.get("outputs", []):
            lines = out.get("data", {}).get("text/plain", [])
            if not any("water_sewer" in line for line in lines):
                continue
            found, city = {}, None
            for line in lines:
                m = re.match(r"^(\S.*?)?\s+(low|central|high)\s+.*?([\d.]+)\s*$", line.rstrip("\n"))
                if not m:
                    continue
                city = m.group(1).strip() if m.group(1) else city
                if m.group(2) == "central":
                    found[city] = float(m.group(3))
            if found:
                return found
    raise AssertionError("notebook 19's table of fees by city was not found")


class CityFeeTests(unittest.TestCase):
    """Check the county figures against notebook 19."""

    def test_counties_with_a_city_match_the_notebook(self):
        counties, central = arizona()["counties"], notebook_central()
        for fips, names in OWN.items():
            with self.subTest(county=fips):
                got = counties[fips]["house_fees_by_city"]
                self.assertEqual([n for n, _ in got], names)
                for name, value in got:
                    self.assertAlmostEqual(value, central[name], delta=1)

    def test_no_other_county_has_city_fees(self):
        for fips, county in arizona()["counties"].items():
            if fips not in OWN:
                with self.subTest(county=fips):
                    self.assertIsNone(county.get("house_fees_by_city"))


if __name__ == "__main__":
    unittest.main()
