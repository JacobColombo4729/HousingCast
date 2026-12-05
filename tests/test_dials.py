"""Tests that the Policy tab's dials give exactly the model's numbers at the challenge's settings.

The dials (design/mockups/v5/js/dials.js) recompute each reform in the page for a proposed law, year
by year, from the county pieces the model writes to design/mockups/v5/data/scenarios.js. These tests
run the page's own dials.js at the challenge's settings and compare every county and every total with
what the model wrote: the added homes (low, central and high), whether the typical project pays for
itself, and the fee cut's money. If the page's formulas drift from src/housing_model/, this fails.

The JavaScript runs in V8, the engine inside Chrome and Node, through the mini-racer package that
scripts/setup.sh installs (requirements.txt), so no separate program is needed. Skipped when mini-racer
or the scenario data are not present.
"""

import json
import os
import unittest

from housing_model import projects

try:
    from py_mini_racer import MiniRacer
except ImportError:  # not installed: run scripts/setup.sh
    MiniRacer = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V5 = os.path.join(ROOT, "design", "mockups", "v5")
DATA = os.path.join(V5, "data", "scenarios.js")

# Run after scenarios.js and dials.js are loaded into the same engine: runs every reform at the challenge's
# settings and returns the page's results beside the model's, as JSON.
SCRIPT = r"""
(function () {
const S = window.SCENARIOS, D = DIALS, A = S.assumptions, out = {};
for (const [fips, ST] of Object.entries(S.states)) {
  const d = D.defaults(ST, A);
  out[fips] = {model: ST.scenarios, counties: ST.counties, law: ST.adu_law,
               page: Object.fromEntries(D.KEYS.map(k => [k, D.compute(ST, k, d[k], A)])),
               // ADU homes newly reached when the law covers cities over 1 person (every city), by county.
               adu_any_city: Object.fromEntries(Object.entries(ST.counties).map(([f, c]) => [f, D.aduEligible(ST, c, 1)])),
               // The floor area ratio dial: homes that fit per county at 0.5, and 2-6 homes at caps of 0.5 and 0.2.
               fit_half: Object.fromEntries(Object.entries(ST.counties).map(([f, c]) => [f, D.homesThatFit(c, {...d.mid, far: 0.5}, A)])),
               mid_half: D.compute(ST, "mid", {...d.mid, far: 0.5}, A).counties,
               mid_fifth: D.compute(ST, "mid", {...d.mid, far: 0.2}, A).counties, home: A.middle_housing_home_square_feet.value,
               // The fee card's category dials (D-151): only impact fees cut, fully; the cut equals their share of fees.
               shares: ST.fee.shares || null,
               impact_only: ST.fee.shares ? D.feeCut(ST, {...d.fee, ...Object.fromEntries(Object.keys(ST.fee.shares).map(c => ["cut_" + c, c === "impact" ? 1 : 0]))}) : null,
               default_cut: D.feeCut(ST, d.fee), single_cut: ST.fee.cut};
}
return JSON.stringify(out);
})()
"""
FIELD = {"fee": "fee_homes", "mid": "mid_homes", "adu": "adu_homes"}


def run_dials():
    """Load the page's data and dials into V8, as the browser does, and return the dials' results by state."""
    engine = MiniRacer()
    engine.eval("var window = {};")
    with open(DATA, encoding="utf-8") as handle:
        engine.eval(handle.read())
    with open(os.path.join(V5, "js", "dials.js"), encoding="utf-8") as handle:
        engine.eval(handle.read())
    return json.loads(engine.eval(SCRIPT))


@unittest.skipUnless(MiniRacer and os.path.exists(DATA), "mini-racer (run scripts/setup.sh) or the scenario data not present")
class DialTests(unittest.TestCase):
    """Check each reform's dials against the model, state by state and county by county."""

    @classmethod
    def setUpClass(cls):
        cls.states = run_dials()

    # Each reform's state total and its low-to-high range match the model's.
    def test_totals_match_model(self):
        for fips, r in self.states.items():
            for scenario in r["model"]:
                page = r["page"][scenario["key"]]["total"]
                with self.subTest(state=fips, reform=scenario["key"]):
                    self.assertAlmostEqual(page["p50"], scenario["central"], delta=0.05)
                    self.assertAlmostEqual(page["p10"], scenario["low"], delta=0.05)
                    self.assertAlmostEqual(page["p90"], scenario["high"], delta=0.05)

    # Every county's added homes under each reform match the model's.
    def test_counties_match_model(self):
        for fips, r in self.states.items():
            for key, field in FIELD.items():
                for county, c in r["counties"].items():
                    with self.subTest(reform=key, county=county):
                        self.assertAlmostEqual(r["page"][key]["counties"][county], c[field], delta=0.01)

    # Whether the typical ADU and 2-6 home building pays for itself matches the model's judgement in every county.
    def test_pays_matches_model(self):
        for fips, r in self.states.items():
            for key, field in (("adu", "adu_pays"), ("mid", "mid_pays")):
                for county, c in r["counties"].items():
                    with self.subTest(reform=key, county=county):
                        self.assertEqual(r["page"][key]["pays"][county], c[field])

    # Where state law already covers large cities (Arizona), a law reaching every city newly reaches exactly
    # the homes the model counts: those in cities at or below the current threshold.
    def test_city_size_dial_matches_model(self):
        for fips, r in self.states.items():
            if not r["law"]["cities_over"]:
                continue
            for county, c in r["counties"].items():
                with self.subTest(county=county):
                    self.assertAlmostEqual(r["adu_any_city"][county], c["eligible_adu"], delta=1)

    # The fee cut's public cost, cost per added home, property taxes and saving match the model's.
    def test_fee_money_matches_model(self):
        for fips, r in self.states.items():
            model = next(s for s in r["model"] if s["key"] == "fee")
            money = r["page"]["fee"]["money"]
            for key in ("public_cost", "cost_per_extra_home", "taxes_a_year"):
                with self.subTest(state=fips, value=key):
                    # The data are rounded to 3 decimals, so allow a millionth.
                    self.assertAlmostEqual(money[key], model[key], delta=abs(model[key]) * 1e-6 + 0.01)
            self.assertEqual(money["builder_saving"], model["developer_per_home"])

    # The floor area ratio dial: homes that fit match projects.homes_that_fit, and where not even a
    # duplex fits the county adds no 2-6 homes; a looser cap never adds fewer homes than a tighter one.
    def test_floor_area_ratio_dial(self):
        for fips, r in self.states.items():
            for f, c in r["counties"].items():
                with self.subTest(state=fips, county=f):
                    expected = projects.homes_that_fit(c.get("lot_sqft"), 0.5, r["home"], 6)
                    self.assertEqual(r["fit_half"][f], expected)
                    if r["fit_half"][f] < 2:
                        self.assertEqual(r["mid_half"][f], 0)
                    self.assertGreaterEqual(r["mid_half"][f] + 1e-9, r["mid_fifth"][f])


    # The fee card's category dials: at the challenge's settings they give the single cut; cutting only one
    # category gives that category's share of the fees (D-151).
    def test_fee_category_dials(self):
        for fips, r in self.states.items():
            with self.subTest(state=fips):
                self.assertAlmostEqual(r["default_cut"], r["single_cut"])
                if r["shares"]:
                    self.assertAlmostEqual(sum(r["shares"].values()), 1.0)
                    self.assertAlmostEqual(r["impact_only"], r["shares"]["impact"])


if __name__ == "__main__":
    unittest.main()
