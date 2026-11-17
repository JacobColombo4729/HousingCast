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


if __name__ == "__main__":
    unittest.main()
