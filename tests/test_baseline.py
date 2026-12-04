"""Tests that the baseline forecasts correctly, picks the method that did best on history, and runs for any state.

baseline.py tries a flat recent average, a capped recent trend and a fading (damped) trend, scores each on history
by forecasting five years ahead from past years, and uses the one that missed least (D-116). These tests
check each method on numbers worked out by hand, that the cap stops a trend running away, that the
scoring prefers the trend for a steadily growing county and the flat average for a level one, and that
the same code runs for Arizona and a national-data state (Texas) from their packs (skipped without the downloaded data).
"""

import glob
import json
import math
import os
import tempfile
import unittest

from housing_model import baseline, settings

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COUNTY_FILES = os.path.join(ROOT, "data", "raw", "census_bps_county")
PARAMETERS = {"horizon_years": {"value": 5}}
SETUP = {"method": {"method": "flat", "years": 3},
         "candidates": [{"method": "flat", "years": 3}, {"method": "trend", "years": 3}],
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

    # The damped trend moves by the full trend in year one, then 0.8 of it, then 0.64: growth of 10% a year
    # becomes 10%, then about 7.9%, then about 6.3%. The current level is the fitted latest year either way.
    def test_damped_trend_fades(self):
        history = [100 * 1.1 ** t - 1 for t in range(5)]
        path = baseline.forecast(history, "damped", 5, 3, 0.5, damping=0.8)
        step = math.log(1.1)
        for h, expected in enumerate([step, step * 1.8, step * 2.44]):
            self.assertAlmostEqual(path[h] + 1, 100 * 1.1 ** 4 * math.exp(expected), places=6)
        self.assertAlmostEqual(baseline.current_level(history, "damped", 5, 0.5) + 1, 100 * 1.1 ** 4, places=6)
        with self.assertRaises(ValueError):
            baseline.forecast(history, "damped", 5, 3, 0.5)

    # The current level smooths one unusual year: a dip in the latest year leaves the trend's level above it,
    # and the flat methods' level is their average.
    def test_current_level(self):
        history = [100, 110, 121, 133, 90]
        self.assertGreater(baseline.current_level(history, "trend", 5, 0.5), 90)
        self.assertAlmostEqual(baseline.current_level(history, "flat", 3, 0.5), (121 + 133 + 90) / 3)

    # The resistant trend ignores one outlier: steady 10% growth with one spiked year keeps the 10% slope.
    # The from_last version continues the fitted trend from the latest actual year.
    def test_resistant_and_from_last(self):
        history = [100 * 1.1 ** t - 1 for t in range(5)]
        spiked = history[:2] + [history[2] * 3] + history[3:]
        path = baseline.forecast(spiked, "resistant", 5, 1, 0.5)
        self.assertAlmostEqual(path[0] + 1, 100 * 1.1 ** 5, places=6)
        dipped = history[:4] + [50]
        slope = math.log(baseline.forecast(dipped, "trend", 5, 2, 0.5)[1] + 1) - math.log(baseline.forecast(dipped, "trend", 5, 1, 0.5)[0] + 1)
        self.assertAlmostEqual(baseline.forecast(dipped, "from_last", 5, 1, 0.5)[0] + 1, 51 * math.exp(slope), places=6)

    # A shrinking county never forecasts fewer than zero homes, and an unknown method is refused.
    def test_limits(self):
        self.assertTrue(all(h >= 0 for h in baseline.forecast([50, 20, 5, 1, 0], "trend", 5, 5, 0.9)))
        with self.assertRaises(ValueError):
            baseline.forecast([1, 2, 3], "guess", 3, 1, 0.15)


class BacktestTests(unittest.TestCase):
    """Check that scoring on history prefers the method that would have forecast better."""

    # Counties with the same code in two states stay separate in the national series.
    def test_national_series_keeps_states_apart(self):
        rows = [{"state_fips": s, "county_fips": "013", "type": "1", "year": y, "units": u}
                for s, u in (("04", 10), ("35", 3)) for y in (2020, 2021)]
        series = baseline.national_series(rows)
        self.assertEqual(series[("04", "013", "1")], {2020: 10, 2021: 10})
        self.assertEqual(series[("35", "013", "1")], {2020: 3, 2021: 3})

    # typical_miss() gives backtest()'s score on the same starting years, and with shorter horizons allowed it
    # also scores forecasts made too recently to have five later years.
    def test_typical_miss_matches_backtest(self):
        yearly = {2000 + t: 100 + 7 * t + (15 if t % 3 == 0 else 0) for t in range(16)}
        series = {("001", "1"): yearly}
        candidate = {"method": "trend", "years": 3}
        full = baseline.backtest(series, [candidate], 5, 0.5, 2003)[0]["typical_miss"]
        self.assertAlmostEqual(baseline.typical_miss(series, candidate, 5, 0.5, range(2003, 2011), 2015), full, places=12)
        recent = baseline.typical_miss(series, candidate, 5, 0.5, range(2011, 2015), 2015, full_horizon_only=False)
        self.assertGreater(recent, 0)
        self.assertEqual(baseline.typical_miss(series, candidate, 5, 0.5, range(2011, 2015), 2015), 0.0)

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

    # Unweighted scoring counts each forecast once: two series, one forecast each; the second forecasts
    # 50 homes over five years and 100 are built.
    def test_unweighted_score_is_a_plain_average(self):
        exact = {2000 + t: 10 for t in range(7)}            # flat 10s: the flat average is exact
        doubled = {**{2000 + t: 10 for t in range(2)}, **{2002 + t: 20 for t in range(5)}}
        scores = baseline.backtest({"a": exact, "b": doubled}, [{"method": "flat", "years": 2}], 5, 0.5, 2001,
                                   weighted=False)
        self.assertEqual(scores[0]["forecasts_scored"], 2)
        self.assertAlmostEqual(scores[0]["typical_miss"], math.log(101 / 51) / 2)


class StatewideTests(unittest.TestCase):
    """Check that county rows add up to each state's yearly totals by building type."""

    def test_statewide_series(self):
        rows = [{"state_fips": "04", "type": "1", "year": 2020, "units": 5},
                {"state_fips": "04", "type": "1", "year": 2020, "units": 7},
                {"state_fips": "35", "type": "1", "year": 2020, "units": 3}]
        self.assertEqual(baseline.statewide_series(rows), {("04", "1"): {2020: 12}, ("35", "1"): {2020: 3}})

    def test_state_totals_add_every_type(self):
        rows = [{"state_fips": "04", "type": "1", "year": 2020, "units": 5},
                {"state_fips": "04", "type": "5+", "year": 2020, "units": 7},
                {"state_fips": "35", "type": "1", "year": 2021, "units": 3}]
        self.assertEqual(baseline.state_totals(rows), {("04", "all"): {2020: 12}, ("35", "all"): {2021: 3}})

    def test_record_year(self):
        self.assertEqual(baseline.record_year({2004: 80, 2005: 90, 2006: 85}), (2005, 90))
        self.assertEqual(baseline.record_year({2004: 90, 2006: 90}), (2006, 90))
        self.assertIsNone(baseline.record_year({}))


class RecordTests(unittest.TestCase):
    """A yearly range above the state's record year needs a stated reason (review M1)."""

    def test_refuses_a_top_above_the_record_with_no_reason(self):
        with self.assertRaises(ValueError):
            baseline.check_range_against_record(99_000, 90_851, None)
        with self.assertRaises(ValueError):
            baseline.check_range_against_record(99_000, 90_851, "  ")

    def test_accepts_a_reason_or_a_top_below_the_record(self):
        baseline.check_range_against_record(99_000, 90_851, "Past forecasts missed the rebound after 2009.")
        baseline.check_range_against_record(80_000, 90_851, None)


class CoverageTests(unittest.TestCase):
    """Check the out-of-sample test of the range."""

    # Counties' ratios are pooled by building type; a state's own keys are already types.
    def test_pooled_ratios(self):
        ratios = {("001", "1"): [1.0, 2.0], ("003", "1"): [3.0], ("001", "5+"): [0.5], "2": [1.5]}
        self.assertEqual(baseline.pooled_ratios(ratios), {"1": [1.0, 2.0, 3.0], "5+": [0.5], "2": [1.5]})

    # A steady series forecast by the flat average: every ratio is 1, so every actual sits inside its range.
    def test_perfect_forecasts_are_all_inside(self):
        steady = {2000 + t: 100 for t in range(25)}
        result = baseline.coverage({"a": steady}, {"method": "flat", "years": 3}, 5, 0.5, 2003, 2012)
        self.assertGreater(result["checked"], 0)
        self.assertEqual(result["share_inside"], 1.0)

    # A sudden boom after a level history lands above every range built from the quiet years.
    def test_a_boom_lands_above(self):
        boom = {**{2000 + t: 100 for t in range(15)}, **{2015 + t: 400 for t in range(10)}}
        result = baseline.coverage({"a": boom}, {"method": "flat", "years": 3}, 5, 0.5, 2003, 2010)
        self.assertGreater(result["above"], 0)
        self.assertEqual(result["checked"], result["inside"] + result["below"] + result["above"])


class BandTestTests(unittest.TestCase):
    """The band test (BAND-TEST): three bands for one forecast, scored on the same checks."""

    FLAT = {"method": "flat", "years": 3}

    # A recent forecast keeps only the years ahead that have happened: from 2023 with data to 2025, two years.
    def test_partial_forecasts_keep_known_years(self):
        yearly = {y: 100 for y in range(2015, 2026)}
        runs = baseline.partial_yearly_forecasts(yearly, self.FLAT, 5, 0.5, 2017)
        last = {origin: (path, actual) for origin, path, actual in runs}
        self.assertEqual(len(last[2023][1]), 2)
        self.assertEqual(len(last[2019][1]), 5)
        self.assertNotIn(2025, last)

    # On flat histories every forecast is exact, so every band is the forecast itself and holds every check.
    def test_exact_forecasts_hold_everywhere(self):
        totals = {(f"{i:02d}", "all"): {y: 100 + i for y in range(2005, 2026)} for i in range(5)}
        result = baseline.band_test(totals, self.FLAT, 5, 0.5, 2008, 2014, 2024)
        for band in ("today", "centred", "recent"):
            self.assertGreater(result[band]["checked"], 0)
            self.assertEqual(result[band]["held"], result[band]["checked"])
            self.assertEqual(result[band]["interval_score"], 0.0)
        self.assertEqual(result["today"]["checked"], result["recent"]["checked"])

    # Steady growth makes a flat forecast run low, so today's band leans up and centring moves misses above it.
    def test_centring_moves_misses_above(self):
        totals = {(f"{i:02d}", "all"): {y: 100 * (1.05 + 0.01 * i) ** (y - 2005) for y in range(2005, 2026)} for i in range(6)}
        result = baseline.band_test(totals, self.FLAT, 5, 0.5, 2008, 2016, 2024)
        self.assertGreaterEqual(result["centred"]["above"], result["today"]["above"])


class StateTests(unittest.TestCase):
    """Check the baseline for whole states, read through their state packs."""

    # A made-up two-county state, growing steadily: the trend would forecast it better, but the configured
    # method is used anyway (D-143), every version is still scored, and every row has low <= central <= high.
    def test_state_from_county_files(self):
        line = "{y},35,00{c},4,8,County {c},{n},{n},100" + ",0" * 9 + ",{n},{n},100" + ",0" * 9
        with tempfile.TemporaryDirectory() as folder:
            for t in range(15):
                with open(os.path.join(folder, f"co{2000 + t}a.txt"), "w", encoding="latin-1") as f:
                    lines = [line.format(y=2000 + t, c=c, n=round(50 * 1.1 ** t)) for c in (1, 3)]
                    f.write("h\nh\n" + "\n".join(lines) + "\n")
            result = baseline.for_state("NM", folder, PARAMETERS, SETUP)
        self.assertEqual(result["choice"], SETUP["method"])
        scores = {r["method"]: r["typical_miss"] for r in result["backtest"]}
        self.assertLess(scores["trend"], scores["flat"])
        self.assertEqual(len(result["counties"]), 8)  # two counties x four building types
        for row in result["state"]:
            self.assertLessEqual(row["per_year_low"], row["per_year"])
            self.assertLessEqual(row["per_year"], row["per_year_high"])
        total = result["total"]
        self.assertLessEqual(total["per_year_low"], total["per_year"])
        self.assertLessEqual(total["per_year"], total["per_year_high"])
        self.assertAlmostEqual(total["horizon"], sum(c["horizon"] for c in result["counties"]))
        self.assertEqual(result["record"]["year"], 2014)  # the series grows every year
        # The cone: one band per forecast year, each around that year's forecast; and the brief's last five years.
        self.assertEqual(len(total["years"]), len(total["path"]))
        for band, middle in zip(total["years"], total["path"]):
            self.assertLessEqual(band["low"], middle + 1e-9)
            self.assertLessEqual(middle, band["high"] + 1e-9)
        brief = result["brief"]
        self.assertEqual(brief["last5"]["to"], 2014)
        self.assertEqual(brief["last5"]["from"], 2010)
        self.assertTrue(0 <= brief["below"] <= brief["runs"])

    # The same code runs for Arizona and a national-data state (Texas) on the downloaded Census county files.
    def test_arizona_and_a_national_data_state(self):
        if not os.path.isdir(COUNTY_FILES):
            self.skipTest("needs data/raw/census_bps_county; run scripts/get_data.sh")
        for abbr in ("AZ", "TX"):
            with self.subTest(state=abbr):
                result = baseline.for_state(abbr, COUNTY_FILES)
                # D-136: each building type's state central value is the sum of its counties'.
                for row in result["state"]:
                    total = sum(c["horizon"] for c in result["counties"] if c["type"] == row["type"])
                    self.assertAlmostEqual(row["horizon"], total, places=6)
                own = (settings.load_pack(abbr).get("baseline_method") or {}).get("method")
                self.assertEqual(result["choice"], own or settings.load_methods()["baseline"]["method"])   # D-157
                self.assertEqual(len(result["backtest"]), len(settings.load_methods()["baseline"]["candidates"]))


if __name__ == "__main__":
    unittest.main()


class RangeFallbackTests(unittest.TestCase):
    """Check that thin building types borrow pooled ranges."""
    # A building type with fewer than three past forecasts borrows every type's pooled ratios,
    # so no range has zero width.
    def test_thin_type_uses_pooled_ratios(self):
        ratios = {"1": [0.8, 1.0, 1.2], "5+": [0.5]}
        self.assertEqual(sorted(baseline.ratios_or_pooled(ratios, "5+")), [0.5, 0.8, 1.0, 1.2])
        self.assertEqual(baseline.ratios_or_pooled(ratios, "1"), [0.8, 1.0, 1.2])



class StateMethodTests(unittest.TestCase):
    """A state pack's own baseline method replaces the national one, which is kept as a check (D-157)."""

    def test_arizona_uses_its_own_method_and_keeps_the_national_check(self):
        if not os.path.isdir(COUNTY_FILES):
            self.skipTest("needs data/raw/census_bps_county; run scripts/get_data.sh")
        result = baseline.for_state("AZ", COUNTY_FILES)
        self.assertEqual(result["choice"], settings.load_pack("AZ")["baseline_method"]["method"])
        self.assertEqual(result["national_choice"], settings.load_methods()["baseline"]["method"])
        self.assertIsNotNone(result["national_check"])
        other = baseline.for_state("TX", COUNTY_FILES)
        self.assertEqual(other["choice"], other["national_choice"])
        self.assertIsNone(other["national_check"])


class ConeTests(unittest.TestCase):
    """The range year by year comes from past misses that many years ahead (the Simulator's cone)."""

    def test_yearly_ratios_keep_each_year_ahead_apart(self):
        series = {("01", "all"): {2000 + t: 100 for t in range(8)} | {2008: 110, 2009: 120}}
        ratios = baseline.yearly_ratios(series, {"method": "flat", "years": 3}, 2, 0.15, 2003)
        self.assertEqual(len(ratios), 2)
        self.assertTrue(all(r > 0 for year in ratios for r in year))
        self.assertGreaterEqual(max(ratios[1]), max(ratios[0]))   # misses grow further ahead here

    def test_chance_below(self):
        self.assertEqual(baseline.chance_below(100, [0.5, 0.5], 80, 1000, 1), 1000)
        self.assertEqual(baseline.chance_below(100, [2.0], 80, 1000, 1), 0)
        self.assertEqual(baseline.chance_below(100, [], 80, 1000, 1), 0)
        self.assertEqual(baseline.chance_below(100, [0.5, 2.0], 150, 2000, 7), baseline.chance_below(100, [0.5, 2.0], 150, 2000, 7))


class SiteRangeTests(unittest.TestCase):
    """Every state the site shows keeps its yearly range at or below its record, or says why not (review M1)."""

    def test_site_ranges_against_the_record(self):
        data = os.path.join(ROOT, "design", "mockups", "v5", "data")
        files = glob.glob(os.path.join(data, "state_*.js")) + glob.glob(os.path.join(data, "rough", "state_*.js"))
        self.assertTrue(files)
        for path in files:
            with open(path) as f:
                text = f.read()
            state = json.loads(text[text.index("] = ") + 4:].rstrip().rstrip(";"))
            with self.subTest(state=state["abbr"]):
                base = state["baseline"]
                self.assertIn("total", base)
                self.assertLessEqual(base["total"]["low"], base["total"]["central"])
                self.assertLessEqual(base["total"]["central"], base["total"]["high"])
                if base["record"] and base["total"]["high"] > base["record"]["homes"]:
                    self.assertTrue((base.get("above_record") or "").strip())
                # The cone and the brief the Simulator's enlarged chart shows.
                years = base["total"].get("years") or []
                self.assertEqual(len(years), 5)
                self.assertTrue(all(lo <= hi for lo, hi in years))
                brief = base.get("brief") or {}
                self.assertTrue(0 <= brief.get("below", -1) <= brief.get("runs", 0))
