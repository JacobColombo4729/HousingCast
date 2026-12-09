"""Tests that the analysis notebooks stay clean: no model logic, safe outputs, and they run top to bottom.

The notebooks in notebooks/ hold the analysis behind the model's numbers, such as the baseline's range
and the uptake rates from past reforms (D-113). The model itself lives in src/, with tests, so a notebook
only calls it. These tests check every notebook defines no functions or classes of its own, runs every
code cell in order from a fresh start, and that its saved outputs (kept so readers see the tables and
figures on GitHub) hold no personal data and nothing from the blind test's closed records. Outputs from an
older model fail. The run is skipped when the downloaded data or pandas are not present, as on a fresh clone.
"""

import contextlib
import io
import json
import os
import re
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLDER = os.path.join(ROOT, "notebooks")
sys.path.insert(0, os.path.join(ROOT, "src"))
from housing_model import settings  # noqa: E402

# Personal data in an output: owner or applicant columns, street addresses, e-mail addresses, phone numbers.
PERSONAL = re.compile(
    r"\b(owner|applicant|contractor)[ _]?(name|address)\b"
    r"|\b\d{2,6} [NSEW]\.? [A-Z][a-z]+ (St|Ave|Rd|Dr|Ln|Blvd|Way|Ct|Pl|Pkwy|Cir|Trl)\b"
    r"|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"
    r"|\(?\b\d{3}\)?[-. ]\d{3}-\d{4}\b", re.I)
# The blind test's closed records: any file or folder named for a test city's ADU, casita or guest-house permits.
BLIND = re.compile(r"(scottsdale|phoenix|tucson|glendale|avondale|goodyear|chandler|gilbert|peoria|surprise)[\w/ -]*(adu|casita|guest)", re.I)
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


def output_text(notebook):
    """Return every saved output's text (printed lines, tables, errors) in a notebook, joined."""
    parts = []
    for cell in notebook["cells"]:
        for out in cell.get("outputs", []):
            parts.append("".join(out.get("text", [])))
            for kind in ("text/plain", "text/html"):
                parts.append("".join(out.get("data", {}).get(kind, [])))
            parts.append("\n".join(out.get("traceback", [])))
    return "\n".join(p for p in parts if p)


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

    # Research's Appendix C shows each notebook's question as it is written in the notebook, and lists every notebook.
    def test_appendix_c_matches_notebooks(self):
        with open(os.path.join(ROOT, "design", "mockups", "v5", "js", "research.js"), encoding="utf-8") as f:
            page = f.read()
        block = page[page.index("const FINDINGS = ["):]
        block = block[:block.index("]];") + 3]
        rows = json.loads(block[block.index("["):].rstrip(";"))
        listed = {row[1]: row[3] for row in rows}
        for name, nb in notebooks():
            with self.subTest(notebook=name):
                question = re.search(r"^\*\*Question\.\*\* (.+)$", "".join(nb["cells"][0]["source"]), re.M).group(1).strip()
                self.assertEqual(listed.get(name), question, "rerun the Appendix C update: the question differs from the notebook's")
        self.assertEqual(len(rows), len(notebooks()))

    # The notebooks' README lists every notebook once, with its question as the notebook states it.
    def test_readme_lists_every_notebook_and_its_question(self):
        with open(os.path.join(FOLDER, "README.md"), encoding="utf-8") as f:
            rows = dict(re.findall(r"^\| \[`([^`]+\.ipynb)`\]\([^)]+\) \| (.+?) \|", f.read(), re.M))
        for name, nb in notebooks():
            with self.subTest(notebook=name):
                question = re.search(r"^\*\*Question\.\*\* (.+)$", "".join(nb["cells"][0]["source"]), re.M).group(1).strip()
                self.assertEqual(rows.get(name), question, "the notebooks' README is missing this notebook or words its question differently")
        self.assertEqual(len(rows), len(notebooks()))

    # Saved outputs hold no personal data. Some public permit records name owners and addresses; a table
    # printed from one would copy them into the repository for good.
    def test_outputs_hold_no_personal_data(self):
        for name, nb in notebooks():
            with self.subTest(notebook=name):
                text = output_text(nb)
                self.assertIsNone(PERSONAL.search(text), f"{name}: an output looks like personal data")

    # No notebook reads the blind test's closed records (ADU and guest-house permits in the test cities)
    # before the predictions are committed and confirmed (config/preregistration.yaml).
    def test_no_blind_test_records_read(self):
        for name, nb in notebooks():
            with self.subTest(notebook=name):
                self.assertIsNone(BLIND.search("\n".join(code_cells(nb))), f"{name}: reads a blind-test record")

    # Saved outputs come from the current model: each notebook prints the model version in its first code
    # cell, and an older version fails (rerun with scripts/run_notebooks.sh), so the notebooks always match
    # the model.
    def test_outputs_from_current_model(self):
        current = settings.model_version()
        stale = []
        for name, nb in notebooks():
            text = output_text(nb)
            if not text:
                continue
            found = re.search(r"Model version: ([0-9a-f]{12})", text)
            if not found or found.group(1) != current:
                stale.append(name[:2])
        if stale:
            self.fail("notebook outputs from an older model: " + ", ".join(stale) + "; run scripts/run_notebooks.sh")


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
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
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
                    plt.close("all")
        finally:
            os.chdir(here)


if __name__ == "__main__":
    unittest.main()
