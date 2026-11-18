"""Tests for reading the Survey of Construction microdata (src/housing_model/ingest/soc.py).

The pro forma is checked against what new homes sell for and what share of the price is the lot. These
tests build a small file shaped like the Census one and check that unsold homes and homes with no
price are left out, and that the division and year filters work.
"""

import os
import tempfile
import unittest

import openpyxl

from housing_model.ingest import soc


def workbook(path):
    """Write a small file shaped like the Survey of Construction microdata."""
    book = openpyxl.Workbook()
    sheet = book.active
    sheet.append(["DIV", "SALE", "WEIGHT", "SLPR", "LOTV", "SQFS"])
    sheet.append(["8", 202503, 80, 500000, 90000, 2000])   # Mountain, sold 2025
    sheet.append(["8", 202411, 70, 450000, 0, 1800])       # Mountain, sold 2024, no lot value
    sheet.append(["8", 0, 75, 0, 0, 2100])                 # not sold
    sheet.append(["5", 202502, 90, 400000, 60000, 2200])   # South Atlantic
    sheet.append(["8", 202301, 60, 420000, 70000, 1900])   # sold 2023
    book.save(path)


class ReadTests(unittest.TestCase):
    """Check the reader's filters on a made-up file."""

    def test_filters(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "soc.xlsx")
            workbook(path)
            everything = soc.read_sold_homes(path)
            mountain = soc.read_sold_homes(path, division="8", sale_years={2024, 2025})
        self.assertEqual(len(everything), 4)  # the unsold home is left out
        self.assertEqual([h["sale_price"] for h in mountain], [500000, 450000])
        self.assertIsNone(mountain[1]["lot_value"])
        self.assertEqual(soc.DIVISIONS["8"], "Mountain")


if __name__ == "__main__":
    unittest.main()
