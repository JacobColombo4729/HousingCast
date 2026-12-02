"""Tests for grouping counties by metro size (review M4, D-166), worked by hand."""
import os
import tempfile
import unittest

from housing_model import metro

SETTINGS = {"large": [1], "smaller": [2, 3], "rural": [4, 5, 6, 7, 8, 9]}


class ReadCodesTests(unittest.TestCase):
    """Check reading the ERS file."""

    def test_reads_only_the_code_rows(self):
        """Population and description rows are skipped; FIPS keeps its leading zero."""
        text = ("FIPS,State,County_Name,Attribute,Value\n4013,AZ,Maricopa County,Population_2020,4420568\n"
                "4013,AZ,Maricopa County,RUCC_2023,1\n04011,AZ,Greenlee County,RUCC_2023,9\n"
                "04011,AZ,Greenlee County,Description,Nonmetro\n")
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as f:
            f.write(text)
        try:
            self.assertEqual(metro.read_codes(f.name), {"04013": 1, "04011": 9})
        finally:
            os.unlink(f.name)


    def test_reads_windows_encoding(self):
        """A county name in Windows encoding ("Doña Ana", as ERS writes it) does not stop the read."""
        text = "FIPS,State,County_Name,Attribute,Value\n35013,NM,Do\u00f1a Ana County,RUCC_2023,2\n"
        with tempfile.NamedTemporaryFile("wb", suffix=".csv", delete=False) as f:
            f.write(text.encode("cp1252"))
        try:
            self.assertEqual(metro.read_codes(f.name), {"35013": 2})
        finally:
            os.unlink(f.name)


class GroupTests(unittest.TestCase):
    """Check the groups."""

    def test_groups(self):
        """1 is a large metro, 2 and 3 smaller metros, 4 to 9 rural; a missing code has no group."""
        self.assertEqual([metro.group_of(c, SETTINGS) for c in (1, 2, 3, 4, 9, None)],
                         ["large", "smaller", "smaller", "rural", "rural", None])


class SummarizeTests(unittest.TestCase):
    """Check the sums by group."""

    def test_by_hand(self):
        """Two large counties and one rural: units share, sums, the lot-weighted typical and counts that pay."""
        counties = {
            "a": {"metro": "large", "baseline": 60, "adu_homes": 5, "mid_homes": 10, "fee_homes": 3,
                  "adu_room": 100, "mid_room": -10, "eligible_adu": 1, "eligible_mid": 30},
            "b": {"metro": "large", "baseline": 30, "adu_homes": 1, "mid_homes": 2, "fee_homes": 1,
                  "adu_room": -50, "mid_room": 20, "eligible_adu": 3, "eligible_mid": 10},
            "c": {"metro": "rural", "baseline": 10, "adu_homes": 1, "mid_homes": 1, "fee_homes": 0,
                  "adu_room": None, "mid_room": -5, "eligible_adu": 2, "eligible_mid": 5}}
        large, rural = metro.summarize(counties)
        self.assertEqual((large["group"], large["counties"], large["units_share"]), ("large", 2, 0.9))
        self.assertEqual((large["adu_homes"], large["mid_homes"], large["fee_homes"]), (6, 12, 4))
        self.assertAlmostEqual(large["adu_share"], 6 / 7)
        self.assertEqual(large["fee_share"], 1.0)
        self.assertEqual(large["adu_typical"], -50)        # 3 of the 4 lots are in county b
        self.assertEqual(large["mid_typical"], -10)        # 30 of the 40 lots are in county a
        self.assertEqual((large["adu_pays"], large["adu_lots_paying"]), (1, 0.25))
        self.assertEqual((large["mid_pays"], large["mid_lots_paying"]), (1, 0.25))
        self.assertIsNone(rural["adu_typical"])
        self.assertEqual(rural["units_share"], 0.1)

    def test_skips_empty_groups(self):
        """A state with no smaller metros has no row for them."""
        rows = metro.summarize({"a": {"metro": "rural", "baseline": 1}})
        self.assertEqual([r["group"] for r in rows], ["rural"])


class ExportedTests(unittest.TestCase):
    """Check what the dashboard's data carry (after scripts/rebuild.sh)."""

    def test_arizona_groups(self):
        """Every Arizona county has a metro size, and the groups' shares of units permitted add to one."""
        import json
        path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                            "design", "mockups", "v5", "data", "scenarios.js")
        with open(path, encoding="utf-8") as f:
            text = f.read()
        az = json.loads(text[text.index("=", text.index("window")) + 1:].strip().rstrip(";"))["states"]["04"]
        self.assertTrue(all(c["metro"] in metro.GROUPS for c in az["counties"].values()))
        rows = az["metro_size"]
        self.assertEqual([r["group"] for r in rows], list(metro.GROUPS))
        self.assertAlmostEqual(sum(r["units_share"] for r in rows), 1, places=3)
        self.assertEqual(sum(r["counties"] for r in rows), len(az["counties"]))


if __name__ == "__main__":
    unittest.main()
