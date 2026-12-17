#!/usr/bin/env python3
"""Write src/housing_model/assemble.py from the code cells of notebooks/12_scenarios.ipynb.

Background: notebook 12 explores and explains the scenario assembly (D-124); the dashboard and tests
need the same code as an importable function. This script copies the notebook's code cells into
assemble.build(), dropping only the setup cell's imports and paths, the displayed expressions, the
model-version cell and figure cells (each opens with a "# Figure" comment), so
the two cannot drift apart. tests/test_assemble.py checks the module matches what this script writes.

Usage:
    python3 scripts/explore/gen_assemble.py
"""

import ast
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NOTEBOOK = os.path.join(ROOT, "notebooks", "12_scenarios.ipynb")
MODULE = os.path.join(ROOT, "src", "housing_model", "assemble.py")

HEADER = '''"""Assemble the three benchmark scenarios for each state, from the downloaded data (D-132 to D-138).

Background: notebooks/12_scenarios.ipynb explores and explains each step with its tables and findings
(D-124: numbers are explored in a notebook first). This module is the same computation, without the
displays, so the dashboard (design/export_scenarios.py) and tests can run it: the baseline by county,
the single-family homes each reform newly reaches, a new home's value, whether the typical ADU and 2-6
home building pays for itself, the added homes over five years, the cash value for the legislator and
the developer, and which inputs move the results. The arithmetic itself lives in scenarios.py and
projects.py, which are tested by hand-worked cases; this module reads data and applies them.

Generated from the notebook's code cells by scripts/explore/gen_assemble.py; regenerate it, do not edit
it by hand, so the notebook and the module cannot drift apart. tests/test_assemble.py checks they agree.
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd

from housing_model import baseline, fees, local_layer, parking, projects, revenue, scenarios, settings, simulation
from housing_model.ingest import ador_rates, fhfa_land, soc
from housing_model.ingest.census_permits import read_county_files, read_place_files

ROOT = Path(__file__).resolve().parents[2]

# The results build() returns, by the notebook's names for them.
RESULTS = ("res", "state", "roi", "exposure", "sensitivity", "STATES", "params", "MORTGAGE", "division_sale",
           "division_acs", "by_type", "SMALL_BUILDING_RATIO", "base", "fee_setting", "BASE_PATH", "BASE_LEVEL", "places", "packs", "DIVISION", "rev",
           "sim", "LARGEST", "INSIGHTS", "OTHER_BASE", "parking_table", "PARKING_SHARE")


def build(raw=None):
    """Run the scenarios for Arizona and New Mexico and return the tables the notebook shows.

    Args:
        raw: The folder of downloaded data; data/raw/ under the repository when None.

    Returns:
        A dict of the notebook's results, by the names in RESULTS: "res" (added homes by county and
        scenario), "state" (state totals), "roi" (the cash value by state and scenario), "exposure"
        (each county's inputs and whether projects pay), "sensitivity" (one input at a time), "sim"
        (each reform's simulation percentiles, D-161), "LARGEST" (how often each reform adds the most), "INSIGHTS" (the fee cut's cost per
        added unit across the runs and what moves each result, section 6a), and the
        inputs the dashboard shows.
    """
    RAW = Path(raw) if raw else ROOT / "data" / "raw"
'''

FOOTER = '''    found = locals()
    return {name: found[name] for name in RESULTS}
'''


def is_setup(node):
    """Return whether a statement in the notebook's first cell is setup the module does itself."""
    if isinstance(node, (ast.Import, ast.ImportFrom, ast.Expr)):
        return True
    return isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id in ("ROOT", "RAW") for t in node.targets)


def generate():
    """Return the text of assemble.py made from the notebook's code cells."""
    with open(NOTEBOOK, encoding="utf-8") as source:
        cells = json.load(source)["cells"]
    body, heading, first = [], None, True
    for cell in cells:
        text = "".join(cell["source"])
        if cell["cell_type"] == "markdown":
            match = re.match(r"#+\s*(.+)", text.strip())
            if match:
                heading = match.group(1).strip()
            continue
        if "settings.model_version()" in text or text.lstrip().startswith("# Figure"):
            continue   # notebook-only cells: the model version stamp, and figures (each opens "# Figure")
        tree = ast.parse(text)
        if first:
            tree.body = [n for n in tree.body if not is_setup(n)]
            first = False
        else:
            tree.body = [n for n in tree.body if not isinstance(n, ast.Expr)]   # displays and prints
        if heading:
            body.append(f"    # --- {heading} ---")
            heading = None
        body += ["    " + line if line else "" for line in ast.unparse(tree).splitlines()]
    return HEADER + "\n".join(body) + "\n" + FOOTER


if __name__ == "__main__":
    text = generate()
    with open(MODULE, "w", encoding="utf-8") as target:
        target.write(text)
    print(f"wrote {MODULE} ({len(text.splitlines())} lines)")
