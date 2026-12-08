"""Tests that score the model's predictions against real data, by pass marks written down before the data were seen.

Each test here applies a rule from config/preregistration.yaml, fixed and committed before its result was known:

  LOO-PRECEDENT     leave each reform precedent out and predict it from the others: at least 3 of 4 within a
                    factor of two, and at least 3 of 4 measured rates inside the rebuilt range (notebook 20).
  BLIND-SCOTTSDALE  Scottsdale's 2025 ADU and guest-house permits over its 2022-2024 average, predicted before
                    anyone opened them: pass if inside the 80% range, 20.3 to 50.8 (notebook 25).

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

    # Scottsdale's 2025 ADU and guest-house permits over its 2022-2024 average land inside the 80% range
    # predicted and committed before anyone opened them.
    def test_scottsdale_blind_test(self):
        with open(COUNTS, encoding="utf-8", newline="") as handle:
            rows = {r["year"]: r for r in csv.DictReader(handle) if (r.get("combined") or "").strip()}
        if not all(y in rows for y in ("2022", "2023", "2024", "2025")):
            self.skipTest("waiting on the counts: Jack counts Scottsdale's 2022-2025 permits by the committed rule "
                          "(config/blind/scottsdale_counts.csv)")
        base = sum(float(rows[y]["combined"]) for y in ("2022", "2023", "2024")) / 3
        added = float(rows["2025"]["combined"]) - base
        low, high = 20.3, 50.8   # BLIND-SCOTTSDALE's pass rule, committed in 401d503
        self.assertTrue(low <= added <= high, f"added {added:.1f} permits (2025 against the 2022-2024 average "
                                              f"{base:.1f}); the predicted 80% range was {low} to {high}")

    # The pass range used here is the one written in the committed entry.
    def test_pass_range_matches_the_entry(self):
        self.assertIn("20.3 to 50.8", " ".join(HYPOTHESES["BLIND-SCOTTSDALE"]["pass"].split()))


if __name__ == "__main__":
    unittest.main()
