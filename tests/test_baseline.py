"""Tests that the baseline forecasts correctly, picks the method that did best on history, and runs for any state.

baseline.py tries two methods (a flat recent average and a capped recent trend), scores each on history
by forecasting five years ahead from past years, and uses the one that missed least (D-116). These tests
check each method on numbers worked out by hand, that the cap stops a trend running away, that the
scoring prefers the trend for a steadily growing county and the flat average for a level one, and that
the same code runs for Arizona and New Mexico from their state packs (skipped without the downloaded data).
"""

import math
import os
import tempfile
import unittest

from housing_model import baseline, settings

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COUNTY_FILES = os.path.join(ROOT, "data", "raw", "census_bps_county")
PARAMETERS = {"horizon_years": {"value": 5}}
SETUP = {"candidates": [{"method": "flat", "years": 3}, {"method": "trend", "years": 3}],
         "trend_cap": 0.5, "first_origin": 2003}


class ForecastTests(unittest.TestCase):
    """Check each method's forecast on a short history."""

    # The flat method holds the average of the last three years: (10 + 20 + 30) / 3 = 20 every year.
    def test_flat(self):
        self.assertEqual(baseline.forecast([5, 10, 20, 30], "flat", 3, 2, 0.15), [20.0, 20.0])

    # Homes growing 10% a year (counting the one added for logging) continue at 10% a year.
    def test_trend_continues_steady_growth(self):
        history = [100 * 1.1 ** t - 1 for t in range(5)]
        path = baseline.forecast(history, "trend", 5, 2, 0.5)
        self.assertAlmostEqual(path[0] + 1, 100 * 1.1 ** 5, places=6)
        self.assertAlmostEqual(path[1] + 1, 100 * 1.1 ** 6, places=6)

    # A county doubling every year is held to the 15% cap, so the trend cannot run away.
    def test_trend_is_capped(self):
        path = baseline.forecast([1, 3, 7, 15, 31], "trend", 5, 1, 0.15)
        fitted_latest = math.exp(sum(math.log(h + 1) for h in [1, 3, 7, 15, 31]) / 5 + math.log(1.15) * 2)
        self.assertAlmostEqual(path[0] + 1, fitted_latest * 1.15, places=6)

    # A shrinking county never forecasts fewer than zero homes, and an unknown method is refused.
    def test_limits(self):
        self.assertTrue(all(h >= 0 for h in baseline.forecast([50, 20, 5, 1, 0], "trend", 5, 5, 0.9)))
        with self.assertRaises(ValueError):
            baseline.forecast([1, 2, 3], "guess", 3, 1, 0.15)


class BacktestTests(unittest.TestCase):
    """Check that scoring on history prefers the method that would have forecast better."""

    # A county growing steadily is forecast better by the trend; a level, wobbling county by the flat average.
    def test_scoring_prefers_the_better_method(self):
        growing = {2000 + t: round(100 * 1.12 ** t) for t in range(15)}
        # Level, but wobbling in a repeating 100, 90, 110 pattern: any three-year trend is just noise.
        level = {2000 + t: (100, 90, 110)[t % 3] for t in range(15)}
        for series, expected in ((growing, "trend"), (level, "flat")):
            scores = baseline.backtest({("001", "1"): series}, SETUP["candidates"], 5, 0.5, 2003)
            self.assertEqual(min(scores, key=lambda r: r["typical_miss"])["method"], expected)

    # A perfect forecast misses by zero; ten percent out either way is about 0.1.
    def test_miss(self):
        self.assertEqual(baseline.miss(99, 99), 0.0)
        self.assertAlmostEqual(baseline.miss(109, 99), math.log(1.1))


class StateTests(unittest.TestCase):
    """Check the baseline for whole states, read through their state packs."""

    # A made-up two-county state, growing steadily: the trend is chosen and every row has low <= central <= high.
    def test_state_from_county_files(self):
        line = "{y},35,00{c},4,8,County {c},{n},{n},100" + ",0" * 9 + ",{n},{n},100" + ",0" * 9
        with tempfile.TemporaryDirectory() as folder:
            for t in range(15):
                with open(os.path.join(folder, f"co{2000 + t}a.txt"), "w", encoding="latin-1") as f:
                    lines = [line.format(y=2000 + t, c=c, n=round(50 * 1.1 ** t)) for c in (1, 3)]
                    f.write("h\nh\n" + "\n".join(lines) + "\n")
            result = baseline.for_state("NM", folder, PARAMETERS, SETUP)
        self.assertEqual(result["choice"]["method"], "trend")
        self.assertEqual(len(result["counties"]), 8)  # two counties x four building types
        for row in result["state"]:
            self.assertLessEqual(row["per_year_low"], row["per_year"])
            self.assertLessEqual(row["per_year"], row["per_year_high"])

    # The same code runs for Arizona and New Mexico on the downloaded Census county files.
    def test_arizona_and_new_mexico(self):
        if not os.path.isdir(COUNTY_FILES):
            self.skipTest("needs data/raw/census_bps_county; run scripts/get_data.sh")
        for abbr in ("AZ", "NM"):
            with self.subTest(state=abbr):
                result = baseline.for_state(abbr, COUNTY_FILES)
                self.assertIn(result["choice"]["method"], ("flat", "trend"))
                self.assertEqual(len(result["backtest"]), len(settings.load_methods()["baseline"]["candidates"]))


if __name__ == "__main__":
    unittest.main()
