"""Tests for reading FHFA's county land prices (src/housing_model/ingest/fhfa_land.py).

The cost engine takes land costs, lot sizes and home values from this sheet, and the cost of a surface
parking space from land value per square foot. These tests build a small spreadsheet shaped like
FHFA's and check that only the asked-for states are kept, codes are padded and land per square foot
is land per acre divided by 43,560.
"""

import os
import tempfile
import unittest

import openpyxl

from housing_model.ingest import fhfa_land


def workbook(path, sheet_name="Cross-Section Counties "):
    """Write a small spreadsheet shaped like FHFA's county cross-section (title row, header, data)."""
    book = openpyxl.Workbook()
    sheet = book.active
    sheet.title = sheet_name
    sheet.append([None, None, None, "All Single-Family Parcels"])
    sheet.append(["State", "County", "FIPS", "Land Value (1/4 Acre)", "Land Value (Per Acre)", "Land Share",
                  "Lot Size", "Interior Square Feet", "Property Value (Standardized)", "Property Value (As-is)"])
    sheet.append(["Arizona", "Maricopa County", 4013, 90000, 435600, 0.3, 7000, 1900, 450000, 460000])
    sheet.append(["New Mexico", "Bernalillo County", 35001, 50000, 174240, 0.2, 8000, 1800, 300000, 310000])
    sheet.append(["Utah", "Salt Lake County", 49035, 120000, 500000, 0.35, 8000, 2000, 550000, 560000])
    sheet.append(["Arizona", "Empty County", 4099, None, None, None, None, None, None, None])
    book.save(path)


class ReadTests(unittest.TestCase):
    """Check the county reader on a made-up spreadsheet."""

    def test_states_kept_and_land_per_square_foot(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "land.xlsx")
            workbook(path)
            rows = fhfa_land.read_counties(path, {"04", "35"})
        self.assertEqual([r["fips"] for r in rows], ["04013", "35001"])
        self.assertEqual(rows[0]["county_fips"], "013")
        self.assertAlmostEqual(rows[0]["land_value_per_square_foot"], 10.0)  # 435,600 / 43,560
        self.assertEqual(rows[1]["lot_square_feet"], 8000)

    def test_missing_sheet_is_refused(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "land.xlsx")
            workbook(path, sheet_name="Something else")
            with self.assertRaises(ValueError):
                fhfa_land.read_counties(path, {"04"})


if __name__ == "__main__":
    unittest.main()
