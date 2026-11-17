"""Tests that the baseline projects each county's homes from its own history, with a range from past misses.

The baseline is permits under current law, held at the recent yearly average, with a range from how far
each past year landed from the average of the years before it (baseline.py). These tests check the
percentile arithmetic, a projection worked out by hand, that a county with no homes stays at zero, and
that the same code runs for Arizona and New Mexico from their state packs alone (the two-state test,
skipped when the downloaded county files are not present).
"""

import os
import tempfile
import unittest

from housing_model import baseline, settings

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COUNTY_FILES = os.path.join(ROOT, "data", "raw", "census_bps_county")
PARAMETERS = {"baseline_recent_years": {"value": 2}, "baseline_range_years": {"value": 3}, "horizon_years": {"value": 5}}


class ArithmeticTests(unittest.TestCase):
    """Check the small calculations the baseline is built from."""

    # The 10th percentile of 0..10 is 1, the median of four numbers sits halfway between the middle two.
    def test_percentile(self):
        self.assertAlmostEqual(baseline.percentile(range(11), 0.1), 1.0)
        self.assertAlmostEqual(baseline.percentile([4, 1, 3, 2], 0.5), 2.5)

    # Homes 10, 10, 20, 20, 10 with a 2-year average: the central estimate is (20 + 10) / 2 = 15 a year.
    # Scored years: 20 against (10 + 10) / 2 = 2.0x; 20 against 15 = 1.33x; 10 against 20 = 0.5x.
    # So the range is 15 x the 10th and 90th percentiles of those ratios, and five years is five times that.
    def test_projection_worked_by_hand(self):
        result = baseline.project({2021: 10, 2022: 10, 2023: 20, 2024: 20, 2025: 10}, 2, 3, 5)
        self.assertAlmostEqual(result["per_year"], 15.0)
        self.assertAlmostEqual(result["per_year_low"], 15 * baseline.percentile([2.0, 4 / 3, 0.5], 0.1))
        self.assertAlmostEqual(result["per_year_high"], 15 * baseline.percentile([2.0, 4 / 3, 0.5], 0.9))
        self.assertAlmostEqual(result["horizon"], 75.0)

    # A county that never permits a home of some type projects zero, with no range.
    def test_no_homes_stays_zero(self):
        result = baseline.project({2021: 0, 2022: 0, 2023: 0, 2024: 0}, 2, 3, 5)
        self.assertEqual((result["per_year_low"], result["per_year"], result["per_year_high"]), (0, 0, 0))


class StateTests(unittest.TestCase):
    """Check the baseline for whole states, read through their state packs."""

    # A two-county state made up in a test folder: county rows, plus a state row per building type.
    def test_state_from_county_files(self):
        lines = ["{y},35,00{c},4,8,County {c},{n},{n},100" + ",0" * 9 + ",{n},{n},100" + ",0" * 9]
        with tempfile.TemporaryDirectory() as folder:
            for year, homes in ((2022, 10), (2023, 20), (2024, 30), (2025, 40)):
                with open(os.path.join(folder, f"co{year}a.txt"), "w", encoding="latin-1") as f:
                    f.write("h\nh\n" + "\n".join(lines[0].format(y=year, c=c, n=homes) for c in (1, 3)) + "\n")
            result = baseline.for_state("NM", folder, PARAMETERS)
        one_unit = next(r for r in result["state"] if r["type"] == "1")
        self.assertAlmostEqual(one_unit["per_year"], 70.0)  # (30 + 40) / 2 per county, two counties
        self.assertEqual(len(result["counties"]), 8)  # two counties x four building types

    # The same code runs for Arizona and New Mexico on the downloaded Census county files.
    def test_arizona_and_new_mexico(self):
        if not os.path.isdir(COUNTY_FILES):
            self.skipTest("needs data/raw/census_bps_county; run scripts/get_data.sh")
        parameters = settings.load_parameters()
        for abbr in ("AZ", "NM"):
            with self.subTest(state=abbr):
                result = baseline.for_state(abbr, COUNTY_FILES, parameters)
                for row in result["state"]:
                    self.assertLessEqual(row["per_year_low"], row["per_year"])
                    self.assertLessEqual(row["per_year"], row["per_year_high"])


if __name__ == "__main__":
    unittest.main()
