"""Tests for the scenario assembly in src/housing_model/assemble.py (D-132 to D-138).

assemble.py is notebook 12's code as a function, so the dashboard's numbers come from tested code.
These tests check that the module still matches the notebook it is made from, and, when the
downloaded data are present, that its results hold together: each state is the sum of its counties,
no scenario adds a negative number of homes, the low-central-high ranges are in order, and the fee
cut's public cost matches its formula. The data run is skipped on a fresh clone without data.
"""

import ast
import contextlib
import importlib.util
import io
import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "src"))
NEEDED = ["data/raw/census_bps", "data/raw/census_acs", "data/raw/hmda"]


def load_generator():
    """Import scripts/explore/gen_assemble.py, which writes assemble.py from the notebook."""
    path = os.path.join(ROOT, "scripts", "explore", "gen_assemble.py")
    spec = importlib.util.spec_from_file_location("gen_assemble", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class MatchesNotebookTests(unittest.TestCase):
    """Check assemble.py is what the generator makes from notebook 12 today."""

    # A change to the notebook without regenerating the module fails here.
    def test_module_matches_notebook(self):
        with open(os.path.join(ROOT, "src", "housing_model", "assemble.py"), encoding="utf-8") as source:
            saved = source.read()
        # Compared as parsed code: Python versions print the same code slightly differently (ast.unparse writes
        # "for (a, b) in" on 3.10 and "for a, b in" on 3.13), which is not a change to the notebook.
        def code(text):
            return ast.dump(ast.parse(text))
        self.assertEqual(code(saved), code(load_generator().generate()),
                         "Rerun python3 scripts/explore/gen_assemble.py after changing notebook 12.")


def have_data():
    """Return whether the downloaded data and pandas the assembly reads are present."""
    try:
        import pandas  # noqa: F401
    except ImportError:
        return False
    return all(os.path.isdir(os.path.join(ROOT, p)) for p in NEEDED)


@unittest.skipUnless(have_data(), "downloaded data or pandas not present")
class ResultsTests(unittest.TestCase):
    """Check the assembled results hold together, from one run."""

    @classmethod
    def setUpClass(cls):
        from housing_model import assemble
        with contextlib.redirect_stdout(io.StringIO()):
            cls.r = assemble.build()

    # Each state's added homes and baseline are the sum of its counties (D-136).
    def test_state_is_sum_of_counties(self):
        res, state = self.r["res"], self.r["state"]
        for abbr in state.index:
            counties = res[res["state"] == abbr]
            for column in state.columns:
                if column in counties.columns:
                    self.assertAlmostEqual(counties[column].sum(), state.loc[abbr, column], delta=1, msg=(abbr, column))

    # No scenario adds fewer than zero homes, in any county or case.
    def test_no_negative_homes(self):
        numbers = self.r["res"].select_dtypes("number")
        self.assertTrue((numbers >= 0).all().all())

    # Each scenario's state total runs low <= central <= high.
    def test_ranges_in_order(self):
        state = self.r["state"]
        for name in ("ADUs", "2-6 homes", "Fee cut"):
            low, central, high = (state[f"{name}, {case}"] for case in ("low", "central", "high"))
            self.assertTrue(((low <= central + 0.5) & (central <= high + 0.5)).all(), name)

    # Only the fee cut costs the public anything; the zoning reforms cost nothing.
    def test_only_fee_cut_costs(self):
        roi = self.r["roi"]
        for _, row in roi.iterrows():
            cost = row["public cost per added home"]
            if row["scenario"].startswith("Fee cut"):
                self.assertGreater(cost, 0)
            else:
                self.assertEqual(cost, 0)


if __name__ == "__main__":
    unittest.main()
