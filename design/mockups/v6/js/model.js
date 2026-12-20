"use strict";
/** @file The baseline for the state shown: housing units permitted a year under current law, by county and year.

   The baseline is the tested model's output (src/housing_model/baseline.py, D-116), built into
   data/state_<ab>.js: Census permits since 2010, and five forecast years from the method that
   forecast the state's own history best, with its range (D-120). The Simulator's map, its
   "This year" panel and chart, and the Home tab read it from here. What each reform adds is not
   computed here: the Simulator's dials (dials.js) apply the model's own formulas to data/scenarios.js.
   (The page's earlier reform preview, with its own older formulas, was removed on 2026-11-19; git
   history keeps it.) Why it matters: every current-law number on the dashboard comes from here. */
const MODEL = (function(){
  const SITE = window.SITE, H = 5, ORIGIN = 2026;
  const S = { origin: ORIGIN };
  let st = null, COUNTY_IDS = [], PLACES = [];
  const YEARS = d3.range(2010, 2026);

  // --- Baseline (the model's output) ---
  const yi = y => YEARS.indexOf(y);
  const fut = () => d3.range(ORIGIN, ORIGIN+H);
  const TYPES = ["1","2","3-4","5+"];
  /** County c's baseline housing units in forecast year y. */
  const baselineYear = (c,y) => ((st.counties[c]||{}).baseline||[])[y-ORIGIN] || 0;
  /** County c's average baseline housing units a year over the five years. */
  const baseLevel = c => d3.mean((st.counties[c]||{}).baseline||[0]);
  /** The state's baseline in forecast year y (forecast from its own totals, D-120). */
  const stateBaseline = y => d3.sum(TYPES, t=>st.baseline.types[t].path[y-ORIGIN]);
  /** The state's average baseline a year. */
  const stateBaseLevel = () => d3.mean(fut(), stateBaseline);
  /** The state's range for one forecast year (the cone): from past misses that many years ahead; the typical year's range
   *  where the data predate it. */
  const stateBaseYear = y => { const t=st.baseline.total, i=y-ORIGIN; return t && t.years && t.years[i] ? t.years[i] : stateBaseRange(); };
  /** The state's record year beside its range; the sentence on why the range's top is above it when it is (review M1). */
  const recordNote = () => { const r=st.baseline.record; if(!r) return "";
    return st.baseline.above_record || `${st.name}'s record is ${fmt0(r.homes)} housing units (${r.year}; Census Building Permits Survey, the sum of its county files).`; };
  /** The state's baseline range a year (10th to 90th percentile, D-120), from the statewide total's past misses (review M1);
   *  states built before that fall back to adding the types' ranges. */
  const stateBaseRange = () => st.baseline.total ? [st.baseline.total.low, st.baseline.total.high]
    : [d3.sum(TYPES,t=>st.baseline.types[t].low), d3.sum(TYPES,t=>st.baseline.types[t].high)];
  /** A place's share of its county's permits in 2021-2025, to split county numbers among places. */
  function placeShare(pl){ const c=st.counties[pl.county]; if(!c) return 0; const tot=d3.sum(c.permits.slice(-5)); return tot ? d3.sum(pl.permits.slice(-5))/tot : 0; }
  const placeBaselineYear = (pl,y) => baselineYear(pl.county,y)*placeShare(pl);
  const placeBaseLevel = pl => baseLevel(pl.county)*placeShare(pl);

  /** Show state fips: load its data. */
  function setState(fips){
    st = window.STATE_DATA[fips];
    COUNTY_IDS = Object.keys(st.counties).sort((a,b)=>st.counties[b].sf_homes-st.counties[a].sf_homes);
    PLACES = st.places;
  }
  setState(SITE.states[0]);

  return {S, H, YEARS, setState,
    get st(){ return st; }, get COUNTY_IDS(){ return COUNTY_IDS; }, get PLACES(){ return PLACES; },
    fut, yi, baseLevel, baselineYear, stateBaseline, stateBaseLevel, stateBaseRange, stateBaseYear, recordNote, placeBaselineYear, placeBaseLevel};
})();
