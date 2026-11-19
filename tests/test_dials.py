"""Tests that the Policy tab's dials give exactly the model's numbers at the challenge's settings.

The dials (design/mockups/v5/js/dials.js) recompute a reform in the page for a proposed law, using
the county pieces the model writes to design/mockups/v5/data/scenarios.js. These tests run dials.js
with Node at the challenge's settings and compare every county and every total with what the model
wrote. If the page's formulas drift from src/housing_model/scenarios.py, this fails. Skipped when
Node or the scenario data are not present.
"""

import json
import os
import shutil
import subprocess
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V5 = os.path.join(ROOT, "design", "mockups", "v5")
DATA = os.path.join(V5, "data", "scenarios.js")

# Loads scenarios.js and dials.js (with "node -e", the paths are process.argv[1] and [2]), runs every dial at the challenge's settings (and at the low and high
# supply response), and prints the results with the model's own numbers beside them.
SCRIPT = r"""
const fs = require("fs"), vm = require("vm");
const ctx = {window: {}, module: undefined}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[1], "utf8"), ctx);
vm.runInContext(fs.readFileSync(process.argv[2], "utf8") + ";this.DIALS = DIALS;", ctx);
const S = ctx.window.SCENARIOS, D = ctx.DIALS, A = S.assumptions, out = {};
for (const [fips, ST] of Object.entries(S.states)) {
  const s = D.feeDefaults(ST, A), r = D.fee(ST, s), model = ST.scenarios.find(x => x.key === "fee");
  out[fips] = {page: r, model,
    low: D.fee(ST, {...s, response: A.supply_response_to_cost.low}).central,
    high: D.fee(ST, {...s, response: A.supply_response_to_cost.high}).central,
    counties_model: Object.fromEntries(Object.entries(ST.counties).map(([f, c]) => [f, c.fee_homes]))};
}
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node") and os.path.exists(DATA), "Node or the scenario data not present")
class FeeDialTests(unittest.TestCase):
    """Check the fee dials against the model's fee cut, state by state and county by county."""

    @classmethod
    def setUpClass(cls):
        run = subprocess.run(["node", "-e", SCRIPT, DATA, os.path.join(V5, "js", "dials.js")],
                             capture_output=True, text=True, check=True)
        cls.states = json.loads(run.stdout)

    # The state's extra homes and their range match the model's at the challenge's settings.
    def test_totals_match_model(self):
        for fips, r in self.states.items():
            with self.subTest(state=fips):
                self.assertAlmostEqual(r["page"]["central"], r["model"]["central"], delta=0.01)
                self.assertAlmostEqual(r["low"], r["model"]["low"], delta=0.01)
                self.assertAlmostEqual(r["high"], r["model"]["high"], delta=0.01)

    # The public cost, the cost per extra home and the property taxes match the model's.
    def test_money_matches_model(self):
        for fips, r in self.states.items():
            for key in ("public_cost", "cost_per_extra_home", "taxes_a_year"):
                with self.subTest(state=fips, value=key):
                    self.assertAlmostEqual(r["page"][key], r["model"][key], delta=abs(r["model"][key]) * 1e-7 + 0.01)   # the data are rounded to 3 decimals
            self.assertEqual(r["page"]["saving"], r["model"]["developer_per_home"])

    # Every county's extra homes match the model's.
    def test_counties_match_model(self):
        for fips, r in self.states.items():
            for county, homes in r["counties_model"].items():
                with self.subTest(county=county):
                    self.assertAlmostEqual(r["page"]["counties"][county], homes, delta=0.001)


if __name__ == "__main__":
    unittest.main()
