"""Tests that the Census building permit files are read into the right place, year, building type and count.

The Census Bureau's place files list, for each city and year, the buildings, homes and construction
value permitted in one-unit, two-unit, three-to-four-unit and five-plus-unit buildings, after two
heading lines. census_permits.py turns each line into one row per building type. These tests feed it
a small file shaped like the real ones and check the counts land in the right building type, that
other states are left out, and that a year can be skipped.
"""

import os
import tempfile
import unittest

from housing_model.ingest import census_permits

# One real-shaped line: Portland, Oregon, 2025 (state 41, county 051), copied from the Census file.
LINE = ("2025,41,411000,051,0905,59000 ,00000 ,654033 ,440,38900,2,1,972041900  ,4,9,12,Portland,"
        "703,703,228296989,11,22,4717628,3,12,3493101,13,486,82794245,"
        "703,703,228296989,11,22,4717628,3,12,3493101,13,486,82794245")


def write_files(folder, lines_by_name):
    """Write test files with two heading lines each."""
    for name, lines in lines_by_name.items():
        with open(os.path.join(folder, name), "w", encoding="latin-1") as f:
            f.write("Survey,State\nDate,Code\n" + "\n".join(lines) + "\n")


class ReadTests(unittest.TestCase):
    """Check one place line becomes four building-type rows with the right numbers."""

    # Portland's 2025 line: 703 one-unit homes, 22 in two-unit buildings, 12 in 3-4 unit, 486 in 5+.
    def test_units_by_building_type(self):
        with tempfile.TemporaryDirectory() as folder:
            write_files(folder, {"we2025a.txt": [LINE]})
            rows = census_permits.read_place_files(folder, {"41"})
        units = {r["type"]: r["units"] for r in rows}
        self.assertEqual(units, {"1": 703, "2": 22, "3-4": 12, "5+": 486})
        self.assertEqual({r["county_fips"] for r in rows}, {"051"})
        self.assertEqual(rows[0]["place"], "Portland")

    # A state not asked for, and a year not asked for, are left out.
    def test_other_states_and_years_are_skipped(self):
        with tempfile.TemporaryDirectory() as folder:
            write_files(folder, {"we2025a.txt": [LINE], "we2024a.txt": [LINE.replace("2025,", "2024,", 1)]})
            self.assertEqual(census_permits.read_place_files(folder, {"04"}), [])
            rows = census_permits.read_place_files(folder, {"41"}, years={2024})
        self.assertEqual({r["year"] for r in rows}, {2024})


class CountyFileTests(unittest.TestCase):
    """Check the county files, which describe each county in fewer columns than the place files."""

    # Bernalillo County, New Mexico, 2025 (copied from the Census file): 668 one-unit homes, 4 in a
    # 3-4 unit building, 888 in 5+ unit buildings; the Balance of State line is kept as county 000.
    def test_county_line(self):
        line = ("2025,35,001,4,8,Bernalillo County             ,668,668,210099498,0,0,0,1,4,250000,27,888,"
                "103572946,668,668,210099498,0,0,0,1,4,250000,27,888,103572946")
        rest = "2025,35,000,4,8,New Mexico Balance of State   ,2752,2752,428238901" + ",0" * 9 + ",2752,2752,428238901" + ",0" * 9
        with tempfile.TemporaryDirectory() as folder:
            write_files(folder, {"co2025a.txt": [line, rest]})
            rows = census_permits.read_county_files(folder, {"35"})
        bernalillo = {r["type"]: r["units"] for r in rows if r["county_fips"] == "001"}
        self.assertEqual(bernalillo, {"1": 668, "2": 0, "3-4": 4, "5+": 888})
        self.assertEqual({r["county_fips"] for r in rows}, {"001", "000"})
        self.assertEqual(rows[0]["place"], "Bernalillo County")


if __name__ == "__main__":
    unittest.main()
