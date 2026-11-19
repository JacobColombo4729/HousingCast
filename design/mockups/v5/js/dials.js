"use strict";
/** @file The Policy tab's dials: the model's own formulas, recomputed in the page for a proposed law.

   The model (src/housing_model/scenarios.py, run by assemble.py) writes each county's pieces to
   data/scenarios.js. These functions apply the same formulas to those pieces with the settings a
   reader chooses, so a proposal that differs from the challenge's scenario can be estimated on the
   spot. At the challenge's settings they give exactly the model's numbers: tests/test_dials.py runs
   this file against scenarios.js and fails if any county or total differs. Why it matters: the dials
   cannot drift from the model, which is what went wrong with the earlier in-page simulator.
   No drawing here; policy.js draws the dials and their results. */
const DIALS = (function(){
  /** The places a state's homes are counted: its counties, plus permits not tied to a county. */
  const places = ST => Object.values(ST.counties).concat(ST.unattributed ? [ST.unattributed] : []);

  /** Extra homes permitted over the horizon when a cost falls: scenarios.cost_cut_homes. */
  const costCutHomes = (baseline, saving, price, response) => price > 0 ? baseline * response * saving / price : 0;

  /** Fees the public forgoes, net: scenarios.net_public_cost_of_fee_cut. */
  const netPublicCost = (baseline, extra, saving, stillPaid) => saving * baseline - stillPaid * extra;

  /**
   * The fee cut for one state at the chosen settings (D-132).
   * @param {object} ST - window.SCENARIOS.states[fips].
   * @param {{fee:number, cut:number, response:number}} s - fee per home today, share cut, supply response.
   * @returns {{saving:number, counties:Object<string,number>, central:number, public_cost:number,
   *   cost_per_extra_home:number, taxes_a_year:number}}
   */
  function fee(ST, s){
    const saving = s.fee * s.cut, still = s.fee - saving, counties = {};
    let central = 0, baseline = 0, taxes = 0;
    for (const [f, c] of Object.entries(ST.counties)) counties[f] = costCutHomes(c.baseline, saving, c.new_home_value, s.response);
    for (const c of places(ST)) {
      const extra = costCutHomes(c.baseline, saving, c.new_home_value, s.response);
      central += extra; baseline += c.baseline; taxes += extra * c.new_home_value * c.tax_rate;
    }
    const cost = netPublicCost(baseline, central, saving, still);
    return {saving, counties, central, public_cost: cost, cost_per_extra_home: central > 0 ? cost / central : null, taxes_a_year: taxes};
  }

  /** The challenge's settings for a state, from its state pack and our central estimate. */
  const feeDefaults = (ST, A) => ({fee: ST.fee.benchmark, cut: ST.fee.cut, response: A.supply_response_to_cost.value});

  return {fee, feeDefaults, places};
})();
if (typeof module !== "undefined") module.exports = DIALS;
