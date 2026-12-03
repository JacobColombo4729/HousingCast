"""Tests that the analysis notebooks stay clean: no model logic, no saved outputs, and they run top to bottom.

The notebooks in notebooks/ hold the analysis behind the model's numbers, such as the baseline's range
and the uptake rates from past reforms (D-113). The model itself lives in src/, with tests, so a notebook
only calls it. These tests check every notebook defines no functions or classes of its own, is saved
without outputs (so no data is copied into the repository), and runs every code cell in order from a
fresh start. The run is skipped when the downloaded data or pandas are not present, as on a fresh clone.
"""

import contextlib
import io
import json
import os
import re
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLDER = os.path.join(ROOT, "notebooks")
NEEDED = ["data/raw/census_bps", "data/raw/census_acs", "data/raw/az_city_permits"]
NOTEBOOK_NEEDS = {"13_profit_and_permits.ipynb": ["design/mockups/v5/data/rough"],
                  "15_outliers.ipynb": ["design/mockups/v5/data/rough"]}


def notebooks():
    """Return (name, parsed notebook) for every notebook in notebooks/."""
    found = []
    for name in sorted(n for n in os.listdir(FOLDER) if n.endswith(".ipynb")):
        with open(os.path.join(FOLDER, name), encoding="utf-8") as source:
            found.append((name, json.load(source)))
    return found


def code_cells(notebook):
    """Return the source text of each code cell, in order."""
    return ["".join(c["source"]) for c in notebook["cells"] if c["cell_type"] == "code"]


class CleanNotebookTests(unittest.TestCase):
    """Check what is saved in each notebook."""

    # There is at least one notebook, and each opens with a title saying what it answers.
    def test_each_notebook_has_a_title(self):
        found = notebooks()
        self.assertTrue(found)
        for name, nb in found:
            with self.subTest(notebook=name):
                self.assertTrue("".join(nb["cells"][0]["source"]).startswith("# "))

    # Model logic belongs in src/ with tests, so a notebook defines no functions or classes.
    def test_no_model_logic_in_notebooks(self):
        for name, nb in notebooks():
            for source in code_cells(nb):
                with self.subTest(notebook=name):
                    self.assertIsNone(re.search(r"^\s*(def|class)\s", source, re.M))

    # Notebooks read as plain text: no decision-log numbers (D-123), which a reader would have to look up; the
    # decision is said in words instead. The notebooks' README is held to the same rule.
    def test_no_decision_numbers(self):
        pattern = re.compile(r"\bD-\d+")
        for name, nb in notebooks():
            with self.subTest(notebook=name):
                self.assertEqual(pattern.findall("".join("".join(c["source"]) for c in nb["cells"])), [])
        with open(os.path.join(FOLDER, "README.md"), encoding="utf-8") as readme:
            self.assertEqual(pattern.findall(readme.read()), [])

    # Each notebook opens with one question in one sentence, the line Research's Appendix C shows.
    def test_each_notebook_states_one_question(self):
        for name, nb in notebooks():
            with self.subTest(notebook=name):
                found = re.findall(r"^\*\*Question\.\*\* (.+)$", "".join(nb["cells"][0]["source"]), re.M)
                self.assertEqual(len(found), 1)
                self.assertTrue(found[0].endswith("?"))
                self.assertEqual(found[0].count("?"), 1)

    # Notebooks are saved with outputs cleared, so no data or results are copied into the repository.
    def test_saved_without_outputs(self):
        for name, nb in notebooks():
            for cell in nb["cells"]:
                if cell["cell_type"] == "code":
                    with self.subTest(notebook=name):
                        self.assertEqual(cell.get("outputs"), [])
                        self.assertIsNone(cell.get("execution_count"))


class RunTests(unittest.TestCase):
    """Run every notebook's code cells in order, as "Restart and run all" would."""

    # Each notebook runs from a fresh start without an error, from the notebooks folder as Jupyter does.
    def test_every_notebook_runs_top_to_bottom(self):
        missing = [p for p in NEEDED if not os.path.isdir(os.path.join(ROOT, p))]
        try:
            import pandas  # noqa: F401
        except ImportError:
            missing.append("pandas")
        if missing:
            self.skipTest("needs downloaded data and pandas: " + ", ".join(missing))
        here = os.getcwd()
        try:
            os.chdir(FOLDER)
            for name, nb in notebooks():
                # Notebook 13 also reads every state's results, built by scripts/build_rough_states.sh (git-ignored).
                extra = [p for p in NOTEBOOK_NEEDS.get(name, []) if not os.path.isdir(os.path.join(ROOT, p))]
                if extra:
                    continue
                with self.subTest(notebook=name), contextlib.redirect_stdout(io.StringIO()):
                    namespace = {"__name__": "__main__"}
                    for source in code_cells(nb):
                        exec(compile(source, name, "exec"), namespace)
        finally:
            os.chdir(here)


if __name__ == "__main__":
    unittest.main()
