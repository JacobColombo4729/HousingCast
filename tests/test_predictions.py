"""Tests that score the model's predictions against real data, by pass marks written down before the data were seen.

Each test here applies a rule from config/preregistration.yaml, fixed and committed before its result was known:

  LOO-PRECEDENT     leave each reform precedent out and predict it from the others: at least 3 of 4 within a
                    factor of two, and at least 3 of 4 measured rates inside the rebuilt range (notebook 20).
  BLIND-SCOTTSDALE  Scottsdale's 2025 ADU and guest-house permits over its 2022-2024 average, predicted before
                    anyone opened them, against the 80% range, 20.3 to 50.8 (notebook 25). The test checks that
                    the result is scored by that rule and shown as scored, whichever way it came out; the site
                    shows the verdict (Home, the Audit tab and Research, Section 7.6).

A result not in yet is open work: skipped in scripts/test.sh, failed on the Audit tab. ZIP-TEST (where ADUs are built
within Phoenix and Tucson) has its rules written but is not run, so it is listed under Next steps, not here. Other
pre-registered entries
(the supply curve, the forecast band test, the Terner comparison) choose a method or give a benchmark rather than
pass or fail the model; their results are reported in notebooks 21, 14 and 23.
"""

import contextlib
import csv
import io
import json
import os
import unittest

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NOTEBOOKS = os.path.join(ROOT, "notebooks")
RAW = os.path.join(ROOT, "data", "raw")
COUNTS = os.path.join(ROOT, "config", "blind", "scottsdale_counts.csv")
with open(os.path.join(ROOT, "config", "preregistration.yaml"), encoding="utf-8") as _f:
    HYPOTHESES = yaml.safe_load(_f)["hypotheses"]


def run_notebook(name):
    """Run a notebook's code cells in order, from the notebooks folder as Jupyter does, and return its variables."""
    with open(os.path.join(NOTEBOOKS, name), encoding="utf-8") as handle:
        cells = [c for c in json.load(handle)["cells"] if c["cell_type"] == "code"]
    import matplotlib
    matplotlib.use("Agg")
    here, namespace = os.getcwd(), {"__name__": "__main__"}
    try:
        os.chdir(NOTEBOOKS)
        with contextlib.redirect_stdout(io.StringIO()):
            for cell in cells:
                exec(compile("".join(cell["source"]), name, "exec"), namespace)
    finally:
        os.chdir(here)
    return namespace


class PrecedentTests(unittest.TestCase):
    """Leave one precedent out (LOO-PRECEDENT), on the downloaded data."""

    # The uptake rates, rebuilt without each reform in turn, predict it: at least 3 of the 4 held-out reforms
    # within a factor of two, and at least 3 of 4 measured rates inside the rebuilt range (rule fixed in advance).
    def test_leave_one_precedent_out(self):
        needed = ["ca_hcd_apr", "seattle_permits", "az_city_permits", "census_acs"]
        missing = [n for n in needed if not os.path.isdir(os.path.join(RAW, n))]
        if missing:
            self.skipTest("needs downloaded data: " + ", ".join(missing))
        ns = run_notebook("20_leave_one_precedent_out.ipynb")
        verdict = ns["holdout"].verdict(ns["results"])
        detail = "; ".join(f"{r['held out']}: predicted {r['predicted']:.2f} against {r['actual']:.2f} (ratio {r['ratio']:.2f})"
                           for r in ns["results"])
        self.assertTrue(verdict["pass"], f"{verdict['within']} of 4 within a factor of two and {verdict['inside']} of 4 "
                                         f"inside the range, against 3 and 3 needed: {detail}")


class BlindTests(unittest.TestCase):
    """The Scottsdale blind test (BLIND-SCOTTSDALE)."""

    # Scottsdale's 2025 ADU and guest-house permits over its 2022-2024 average, scored against the 80% range
    # predicted and committed before anyone opened them. This checks the prediction is the one committed, the
    # result is scored by the committed rule from the counted permits, and the site shows that score, whichever
    # way it came out. The verdict itself is shown on the site, not as this test's pass or fail.
    def test_scottsdale_blind_test_is_scored_by_its_rule(self):
        import sys
        sys.path.insert(0, os.path.join(ROOT, "src"))
        from housing_model import blind, settings
        with open(COUNTS, encoding="utf-8", newline="") as handle:
            counts = list(csv.DictReader(handle))
        acs = os.path.join(RAW, "census_acs", "acs5_2024_selected.csv")
        if not os.path.exists(acs):
            self.skipTest("needs downloaded data: census_acs")
        with open(acs, encoding="utf-8", newline="") as handle:
            row = next(r for r in csv.DictReader(handle) if r["SUMLEVEL"] == "160" and r["NAME"] == "Scottsdale city, Arizona")
        params = settings.load_parameters()
        pick = lambda k: {c: params[k][c] for c in ("low", "value", "high")}
        homes = int(row["B25024_E002"]) + int(row["B25024_E003"])
        pred = blind.predict_added_adus(homes, pick("adu_uptake"), pick("uptake_ramp_first_year_share"), 10_000, 20261216)[0]
        self.assertEqual((round(pred["p10"], 1), round(pred["p50"], 1), round(pred["p90"], 1)), (20.3, 34.9, 50.8),
                         "the prediction no longer matches the one committed in 347cc28")
        result = blind.score(counts, pred)
        self.assertIsNotNone(result, "waiting on the counts: Jack counts Scottsdale's 2022-2025 permits by the "
                                     "committed rule (config/blind/scottsdale_counts.csv)")
        with open(os.path.join(ROOT, "design", "mockups", "v5", "data", "site.js"), encoding="utf-8") as handle:
            text = handle.read()
        shown = json.loads(text[text.index("{"):text.rstrip().rstrip(";").rindex("}") + 1]).get("blind")
        self.assertIsNotNone(shown, "the site does not show the blind test's result yet: rebuild the site's data "
                                    "(scripts/rebuild.sh)")
        for key in ("baseline", "actual", "added", "low", "middle", "high", "side", "spread_low", "spread_high",
                    "added_without_refund"):
            a, b = shown[key], result[key]
            self.assertTrue(a == b if isinstance(b, str) else abs(a - b) < 1e-9,
                            f"the site shows {key} = {a}; the rule gives {b}")

    # The pass range used here is the one written in the committed entry.
    def test_pass_range_matches_the_entry(self):
        self.assertIn("20.3 to 50.8", " ".join(HYPOTHESES["BLIND-SCOTTSDALE"]["pass"].split()))


if __name__ == "__main__":
    unittest.main()
