"""Tests for reading the Survey of Construction microdata (src/housing_model/ingest/soc.py).

The pro forma is checked against what new homes sell for and what share of the price is the lot. These
tests build a small file shaped like the Census one and check that unsold homes and homes with no
price are left out, and that the division and year filters work. Contractor-built houses are read with
their contract price, keeping each house once (from the year it started) and marking capped values.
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


def contractor_workbook(path):
    """Write a small file of houses in several categories, with contract prices and flags."""
    book = openpyxl.Workbook()
    sheet = book.active
    sheet.append(["CAT", "DIV", "STRT", "WEIGHT", "CONPR", "SQFS", "CONPR_F", "SQFS_F"])
    sheet.append(["2", "8", 202503, 10, 300000, 1500, "0", "0"])   # contractor-built, started 2025
    sheet.append(["2", "8", 202406, 12, 250000, 1000, "0", "1"])   # started 2024; floor area capped
    sheet.append(["2", "5", 202502, 9, 0, 1800, "0", "0"])         # no contract price
    sheet.append(["2", "5", 0, 9, 200000, 1800, "0", "0"])         # never started
    sheet.append(["1", "8", 202501, 50, 0, 2000, "0", "0"])        # built for sale: not contractor-built
    sheet.append(["2", "9", 202507, 8, 400000, 2000, "1", "0"])    # price capped
    book.save(path)


class ContractorBuiltTests(unittest.TestCase):
    """Check which houses are kept, the start-year filter and the capped mark."""

    def test_reads_contractor_built_houses(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "soc.xlsx")
            contractor_workbook(path)
            everything = soc.read_contractor_built(path)
            started_2025 = soc.read_contractor_built(path, start_year=2025)
        self.assertEqual([h["contract_price"] for h in everything], [300000, 250000, 400000])
        self.assertEqual([h["start_year"] for h in started_2025], [2025, 2025])
        self.assertEqual([h["capped"] for h in everything], [False, True, True])
        self.assertEqual(everything[0]["division"], "8")


if __name__ == "__main__":
    unittest.main()
