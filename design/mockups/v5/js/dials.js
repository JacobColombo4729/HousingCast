"use strict";
/** @file The Simulator tab's dials: the model's own formulas, recomputed in the page for a proposed law.

   The model (src/housing_model/scenarios.py and projects.py, run by assemble.py) writes each
   county's pieces to data/scenarios.js: housing units a year under current law, single-family homes each
   reform newly reaches, and the land, construction, soft costs and value of a typical ADU and of
   2 to 6 unit buildings. These functions apply the model's formulas to those pieces with the
   settings a reader chooses, so a version of a law that differs from the challenge's scenario can be
   estimated on the spot, year by year. At the challenge's settings they give exactly the model's
   numbers: tests/test_dials.py runs this file against scenarios.js and fails if any county or total
   differs. Why it matters: the dials cannot drift from the model, which is what went wrong with the
   earlier in-page simulator. No drawing here; policy.js draws the cards, dials and chart. */
const DIALS = (function(){
  const KEYS = ["fee", "mid", "adu"];   // the order the Simulator shows them: Reform 1, 2, 3 (redesign, Dec 21)
  /** The floor area ratio dial's top setting, which means no cap (the challenge's scenario sets none). */
  const NO_CAP = 2;
  /** The places a state's homes are counted: its counties, plus permits not tied to a county. */
  const places = ST => Object.entries(ST.counties).concat(ST.unattributed ? [["unattributed", ST.unattributed]] : []);

  /** The share of the full yearly uptake reached in each year: scenarios.ramp. */
  function ramp(first, horizon, fullBy = 4){
    const steps = Math.max(fullBy - 1, 1);
    return Array.from({length: horizon}, (_, i) => Math.min(1, first + (1 - first) * i / steps));
  }
  /** Soft costs on land and construction at a share of total cost: projects.soft_costs. */
  const softCosts = (hard, share) => hard * share / (1 - share);
  /** What one unit leaves after land, construction and soft costs, before fees (D-128). */
  const room = (p, share, constructionScale = 1) => {
    if (!p || p.value == null || p.construction == null) return null;
    const construction = p.construction * constructionScale, land = p.land || 0;
    return p.value - land - construction - softCosts(land + construction, share);
  };

  /** The fee cut as a share of all fees: each category's cut weighted by its share (D-151), or the single cut. */
  const feeCut = (ST, s) => ST.fee.shares ? Object.entries(ST.fee.shares).reduce((a, [c, sh]) => a + sh * s["cut_" + c], 0) : s.cut;

  /** The settings each reform starts at: the challenge's scenario and our central estimates. */
  function defaults(ST, A){
    const est = {first: A.uptake_ramp_first_year_share.value, fullby: A.uptake_years_to_full_effect.value, soft: A.soft_cost_share.value};
    return {
      // With the four categories (D-151), one cut dial per category, each starting at the challenge's cut.
      fee: {fee: ST.fee.benchmark, cut: ST.fee.cut, response: A.supply_response_to_cost.value, absorbed: A.fee_cut_land_absorption.value,
            ...Object.fromEntries(Object.keys(ST.fee.shares || {}).map(c => ["cut_" + c, ST.fee.cut]))},
      mid: {reach: 1, perlot: 6, far: NO_CAP, rate: A.middle_housing_uptake.value, low_rate: A.middle_housing_uptake.low, ...est},
      adu: {cities_over: 0, size: A.adu_size_square_feet.value, rate: A.adu_uptake.value, low_rate: A.adu_uptake.low, share_new: A.adu_share_new_homes.value, ...est}};
  }

  /**
   * Single-family homes a proposed ADU law newly reaches in a county. citiesOver 0 is the challenge's
   * scenario, every lot not already allowed (the model's count). Above 0 the law covers only cities over
   * that population, less those state law already covers (ST.adu_law), from the county's cities' homes.
   */
  function aduEligible(ST, c, citiesOver){
    if (!(citiesOver > 0)) return c.eligible_adu;
    const now = ST.adu_law && ST.adu_law.cities_over;
    return (c.places || []).filter(([pop]) => pop > citiesOver && (now == null || pop <= now)).reduce((a, [, homes]) => a + homes, 0);
  }

  /**
   * The most units a 2-6 unit building can have on a county's typical lot: the law's limit, or fewer
   * under a floor area ratio cap (lot area x ratio / floor area per unit): projects.homes_that_fit.
   */
  function homesThatFit(c, s, A){
    if (s.far == null || s.far >= NO_CAP || !c.lot_sqft) return s.perlot;
    return Math.max(0, Math.min(s.perlot, Math.floor(c.lot_sqft * s.far / A.middle_housing_home_square_feet.value)));
  }

  /** Whether a county's typical project pays for itself at these settings (true, false, or null when there is no result: the county lacks the data to test it). */
  function pays(key, c, s, A, valueLift = 1){
    if (key === "adu") { const r = room(c.adu, s.soft, s.size / A.adu_size_square_feet.value); return r == null ? null : r >= 0; }
    const most = homesThatFit(c, s, A);
    const rooms = Object.entries(c.sizes || {}).filter(([h]) => +h <= most).map(([, p]) => room(p && p.value != null ? {...p, value: p.value * valueLift} : p, s.soft)).filter(r => r != null);
    return rooms.length ? Math.max(...rooms) >= 0 : null;
  }

  /**
   * One reform for one state at the chosen settings: added units permitted a year and in total, low,
   * central and high, by county; and for the fee cut, its money.
   * @param {object} ST - window.SCENARIOS.states[fips].
   * @param {string} key - "fee", "mid" or "adu".
   * @param {object} s - the reform's settings (see defaults).
   * @param {object} A - window.SCENARIOS.assumptions.
   * @returns {{years: Array<{p10:number,p50:number,p90:number}>, total: {p10:number,p50:number,p90:number},
   *   counties: Object<string,number>, pays: Object<string,?boolean>, money: ?object}}
   */
  /**
   * What the added units pay back within the horizon (E11): each county's added units in year t pay, per unit,
   * the construction tax and city fees once (rev[key][0]) and property tax a year (rev[key][1]) for the years left.
   */
  function revenue(ST, key, countyYears, H){
    let total = 0;
    for (const [f, ys] of Object.entries(countyYears)) {
      const r = ((ST.counties[f] || {}).rev || {})[key];
      if (r) ys.forEach((u, t) => { total += u * (r[0] + r[1] * (H - 1 - t)); });
    }
    return total;
  }

  function compute(ST, key, s, A){
    const H = A.horizon_years.value, years = Array.from({length: H}, () => ({p10: 0, p50: 0, p90: 0}));
    // The simulation's percentiles as multiples of the result with every input central (G4, D-161): applied to the dials'
    // result, so the middle and the 10th to 90th range follow the dials. Data built before it fall back to the old low and high.
    const r = ((ST.scenarios || []).find(x => x.key === key) || {}).sim || null, k = r ? r.p50 : 1;
    const counties = {}, paysBy = {}, countyYears = {};
    let money = null;
    if (key === "fee") {
      // The public forgoes the whole cut; builders get what land prices do not absorb.
      // The cut, as a share of all fees: each category's cut weighted by its share of the fees (D-151), or the single cut.
      const cut = feeCut(ST, s);
      const saving = s.fee * cut, builder = saving * (1 - s.absorbed), R = A.supply_response_to_cost;
      let baseline = 0, central = 0, taxes = 0, back = 0;
      for (const [f, c] of places(ST)) {
        // The saving is set against a new house's price, never below its cost (D-144).
        const price = c.fee_price != null ? c.fee_price : c.new_home_value;
        const per = (c.path || []).map(b => price > 0 ? b * builder / price : 0);
        if (f !== "unattributed") countyYears[f] = per.map(v => v * s.response * k);
        per.forEach((v, t) => { const m = v * s.response;
          if (r) { years[t].p10 += m * r.p10; years[t].p50 += m * k; years[t].p90 += m * r.p90; }
          else { years[t].p10 += v * R.low; years[t].p50 += m; years[t].p90 += v * R.high; } });
        const extra = per.reduce((a, b) => a + b, 0) * s.response * k;
        if (f !== "unattributed") counties[f] = extra;
        baseline += c.baseline; central += extra; taxes += extra * (c.rev ? c.rev.fee[1] : price * c.tax_rate);
        // What these units pay back within the horizon (E11): construction tax once, property tax for the years left.
        if (c.rev) per.forEach((v, t) => { back += v * s.response * k * (c.rev.fee[0] + c.rev.fee[1] * (H - 1 - t)); });
      }
      const cost = saving * baseline - (s.fee - saving) * central;
      money = {saving, builder_saving: builder, public_cost: cost, cost_per_extra_home: central > 0 ? cost / central : null, taxes_a_year: taxes,
               revenue: back, net_cost: cost - back, net_per_extra_home: central > 0 ? (cost - back) / central : null};
    } else {
      const U = key === "adu" ? A.adu_uptake : A.middle_housing_uptake, R = A.uptake_ramp_first_year_share;
      const central = ramp(s.first, H, s.fullby), high = ramp(R.high, H, s.fullby);
      for (const [f, c] of Object.entries(ST.counties)) {
        // ADUs count only those that add a housing unit (share_new); 2-6 unit buildings all do.
        // 2-6 units: none where not even a duplex fits under the floor area ratio cap.
        const fits = key === "adu" || homesThatFit(c, s, A) >= 2;
        const eligible = fits ? (key === "adu" ? aduEligible(ST, c, s.cities_over) * s.share_new : c.eligible_mid * s.reach) / 1000 : 0, p = fits ? pays(key, c, s, A) : null;
        paysBy[f] = p;
        const pBest = key === "mid" && fits ? pays(key, c, {...s, soft: Math.min(s.soft, A.soft_cost_share.low)}, A, c.value_lift_high || 1) : null;
        let total = 0; countyYears[f] = [];
        for (let t = 0; t < H; t++) {
          const mid = p === true ? eligible * s.rate * central[t] : eligible * s.low_rate;
          // The best case for 2-6 units (D-158): the high rate where the project pays at the favorable value and soft costs.
          const top = key === "adu" || pBest === true ? eligible * U.high * high[t] : eligible * s.low_rate;
          if (r) { years[t].p10 += mid * r.p10; years[t].p50 += mid * k; years[t].p90 += mid * r.p90; }
          else { years[t].p10 += eligible * U.low; years[t].p50 += mid; years[t].p90 += top; }
          total += mid * k; countyYears[f].push(mid * k);
        }
        counties[f] = total;
      }
      const added = Object.values(counties).reduce((x, y) => x + y, 0), back = revenue(ST, key, countyYears, H);
      money = {public_cost: 0, revenue: back, net_cost: -back, net_per_extra_home: added > 0 ? -back / added : null,
               taxes_a_year: Object.entries(counties).reduce((x, [f, v]) => x + v * ((ST.counties[f].rev || {})[key] || [0, 0])[1], 0)};
    }
    const sum = k => years.reduce((a, y) => a + y[k], 0);
    return {years, total: {p10: sum("p10"), p50: sum("p50"), p90: sum("p90")}, counties, countyYears, pays: paysBy, money};
  }

  return {KEYS, NO_CAP, defaults, compute, ramp, room, pays, aduEligible, homesThatFit, feeCut};
})();
if (typeof module !== "undefined") module.exports = DIALS;
