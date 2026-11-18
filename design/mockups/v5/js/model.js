"use strict";
/** @file Compute what each statewide reform adds over the baseline, by county and year, with a range.

   The Policy tab lets a reader propose a state law (allow ADUs, allow 2 to 6 homes per lot, reduce
   parking minimums, cut development fees) and see the extra homes permitted over five years
   compared with current law. The baseline is the tested model's output (src/housing_model/baseline.py,
   D-116, D-118, D-120), built into data/state_<ab>.js. The scenario arithmetic below previews the
   planned engine (PRIORITY_QUEUE item 4) and is illustrative until the engine writes its results:
     ADUs and middle housing: newly eligible single-family lots x uptake per 1,000 a year x the ramp;
     parking and fees: baseline x supply response x saving per home / a new home's price.
   The assumption sliders keep mockup v4's set (implementation, net new homes, where parking minimums
   bind, cost saved, land-price absorption) alongside D-119's uptake, ramp and supply response.
   Each reform has two kinds of setting (D-121): policy dials (what the law does, defaulting to the
   challenge's scenario) and assumption dials (our estimates, from config/parameters.yaml, D-119).
   The range is the result with every assumption at the end of its range that lowers it, and at the
   end that raises it. Why it matters: every number on the Policy tab comes from here. */
const MODEL = (function(){
  const SITE = window.SITE, PAR = SITE.params, H = 5, ORIGIN = 2026;
  const S = { origin: ORIGIN };
  let st = null, COUNTY_IDS = [], PLACES = [];
  const YEARS = d3.range(2010, 2026);
  /** A parameter's entry (value, low, high, source) from config/parameters.yaml. */
  const par = k => PAR[k];
  // The supply response is still "To source" (D-119): its decided range is 0.3 to 1.6; 0.95 is the middle, not a chosen value.
  const SUPPLY = {def: 0.95, min: 0.3, max: 1.6};

  // --- The four reforms: policy dials (from the law) and assumption dials (our estimates) ---
  // dir: +1 if a higher value adds homes, -1 if it removes them; used to find each range's ends.
  const U = par("new_type_uptake"), R = par("uptake_ramp_first_year_share"), SP = par("structured_parking_cost_per_space");
  const POLICIES = {
    adu:{name:"ADUs", long:"Accessory dwelling units", color:"--c-adu", scn:"SCN-1",
      desc:"Allow an ADU on every single-family lot, with no added parking.",
      law:[{k:"threshold", label:"Cities and towns covered: population over", min:0, max:75000, step:500, def:0, unit:"pop", note:["0 (every city and town)","75,000"]}],
      est:[{k:"uptake", label:"Uptake, homes per 1,000 single-family homes a year", min:U.low, max:U.high, step:0.1, def:U.value, unit:"x1", badge:"est", dir:1, note:["0.8 Minneapolis","2.7 Portland"]},
           {k:"ramp", label:"Share of the full rate reached in year one", min:R.low, max:R.high, step:0.05, def:R.value, unit:"pct", badge:"est", dir:1, note:["15% California","35% Seattle"]},
           {k:"theta", label:"How fully cities and HOAs let it work", min:0.2, max:1, step:0.01, def:1, unit:"pct", badge:"ass", dir:1, note:["20%","100% (like the evidence places)"]},
           {k:"net", label:"Share of ADUs that are new homes", min:0.5, max:1, step:0.01, def:0.85, unit:"pct", badge:"est", dir:1, note:["50%","100%"]}]},
    mmh:{name:"Middle housing", long:"Middle housing: 2 to 6 homes per lot", color:"--c-mmh", scn:"SCN-2",
      desc:"Allow 2 to 6 homes on single-family lots, up to three stories.",
      law:[{k:"eligible", label:"Single-family lots newly allowed 2 to 6 homes", min:0, max:1, step:0.01, def:1, unit:"pct", note:["0%","100% (the scenario)"]},
           {k:"perlot", label:"Most homes allowed per lot", min:2, max:6, step:1, def:6, unit:"n", note:["2","6"], inert:true},
           {k:"stories", label:"Most stories allowed", min:1, max:3, step:1, def:3, unit:"n", note:["1","3"], inert:true}],
      est:[{k:"uptake", label:"Uptake, homes per 1,000 single-family homes a year", min:U.low, max:U.high, step:0.1, def:0.8, unit:"x1", badge:"est", dir:1, note:["0.8 Minneapolis","2.7 Portland"], warn:"Set to Minneapolis (0.8), the only middle-housing-only precedent; the shared central value (2.6) includes ADUs. A question for the team."},
           {k:"ramp", label:"Share of the full rate reached in year one", min:R.low, max:R.high, step:0.05, def:R.value, unit:"pct", badge:"est", dir:1, note:["15%","35%"]},
           {k:"theta", label:"How fully cities let it work", min:0.2, max:1, step:0.01, def:1, unit:"pct", badge:"ass", dir:1, note:["20%","100% (like the evidence places)"]},
           {k:"net", label:"Share that are new homes (net of houses torn down)", min:0.5, max:1, step:0.01, def:0.85, unit:"pct", badge:"est", dir:1, note:["50%","100%"]}]},
    parking:{name:"Parking", long:"Parking minimums", color:"--c-parking", scn:"SCN-4",
      desc:"Reduce or remove minimum parking requirements for new homes.",
      law:[{k:"removed", label:"Share of required parking removed", min:0, max:1, step:0.05, def:1, unit:"pct", note:["0%","100% (removed)"]}],
      est:[{k:"bind", label:"Projects where the minimum binds", min:0, max:0.6, step:0.01, def:0.3, unit:"pct", badge:"ass", dir:1, note:["0%","60%"], warn:"Projects that would build fewer spaces than required. Not yet sourced; the challenge asks for this assumption to be stated (SCN-4)."},
           {k:"cost", label:"Parking cost saved per home", min:5000, max:60000, step:100, def:25000, unit:"usd", badge:"est", dir:1, note:["$5,000","$60,000"], warn:"About 1.5 spaces a home: a structured space costs $29,000 to $99,000 (R5); the land under a surface space $370 to $2,300 in Arizona (FHFA), plus paving still to source."},
           {k:"e", label:"Supply response", min:SUPPLY.min, max:SUPPLY.max, step:0.05, def:SUPPLY.def, unit:"x2", badge:"est", dir:1, note:["0.3","1.6"], warn:"Range from R31 and R32, pending a person's check; 0.95 is the middle, not a chosen value."},
           {k:"theta", label:"How fully cities implement it", min:0.2, max:1, step:0.01, def:1, unit:"pct", badge:"ass", dir:1, note:["20%","100%"]}]},
    fees:{name:"Fees", long:"Development fees", color:"--c-fees", scn:"SCN-5",
      desc:"Cut development fees by half from $50,000 a home.",
      law:[{k:"fee", label:"Fees per home today", min:5000, max:60000, step:1000, def:par("fee_per_unit").value, unit:"usd", note:["$5,000","$60,000 (benchmark $50,000)"]},
           {k:"cut", label:"Share of fees cut", min:0, max:1, step:0.05, def:par("fee_cut_share").value, unit:"pct", note:["0%","100% (benchmark 50%)"]}],
      est:[{k:"phi", label:"Share absorbed by higher land prices", min:0, max:0.8, step:0.01, def:0.4, unit:"pct", badge:"ass", dir:-1, note:["0%","80%"], warn:"Part of a fee cut ends up in what landowners can charge, not in builders' margins."},
           {k:"e", label:"Supply response", min:SUPPLY.min, max:SUPPLY.max, step:0.05, def:SUPPLY.def, unit:"x2", badge:"est", dir:1, note:["0.3","1.6"], warn:"Range from R31 and R32, pending a person's check; 0.95 is the middle, not a chosen value."}]},
  };
  const PKEYS = Object.keys(POLICIES);
  const params = {};
  /** Put reform k's dials back to their defaults: the challenge scenario for the law, our estimates for assumptions (which: "law", "est" or both). */
  function resetPolicy(k, which){ params[k] = params[k] || {}; ["law","est"].forEach(g=>{ if(!which || which===g) POLICIES[k][g].forEach(s=>params[k][s.k]=s.def); }); }

  // --- Baseline (the model's output) ---
  const yi = y => YEARS.indexOf(y);
  const fut = () => d3.range(ORIGIN, ORIGIN+H);
  const TYPES = ["1","2","3-4","5+"];
  /** County c's baseline homes in forecast year y. */
  const baselineYear = (c,y) => ((st.counties[c]||{}).baseline||[])[y-ORIGIN] || 0;
  /** County c's average baseline homes a year over the five years. */
  const baseLevel = c => d3.mean((st.counties[c]||{}).baseline||[0]);
  /** The state's baseline in forecast year y (forecast from its own totals, D-120). */
  const stateBaseline = y => d3.sum(TYPES, t=>st.baseline.types[t].path[y-ORIGIN]);
  /** The state's average baseline a year. */
  const stateBaseLevel = () => d3.mean(fut(), stateBaseline);
  /** The state's baseline range a year (10th to 90th percentile, D-120). */
  const stateBaseRange = () => [d3.sum(TYPES,t=>st.baseline.types[t].low), d3.sum(TYPES,t=>st.baseline.types[t].high)];
  /** A place's share of its county's permits in 2021-2025, to split county numbers among places. */
  function placeShare(pl){ const c=st.counties[pl.county]; if(!c) return 0; const tot=d3.sum(c.permits.slice(-5)); return tot ? d3.sum(pl.permits.slice(-5))/tot : 0; }
  const placeBaselineYear = (pl,y) => baselineYear(pl.county,y)*placeShare(pl);
  const placeBaseLevel = pl => baseLevel(pl.county)*placeShare(pl);

  // --- Exposure: single-family lots a reform newly opens ---
  /** What current law already allows, from the state pack (D-121). */
  const law = () => st.current_law || {};
  /** True if current law already allows ADUs in place p (a city above the state's cutoff). */
  const alreadyCovered = p => !p.uninc && law().adu_cities_over!=null && (p.population||0) > law().adu_cities_over;
  /** True if the proposed ADU law newly covers place p: a city or town above the dial's threshold that current law leaves out. */
  const covered = (p, th) => !p.uninc && !alreadyCovered(p) && (p.population||0) > th;
  /** Single-family homes in county c that the ADU law newly opens: the county minus lots current law covers, minus towns at or below the threshold. */
  function exposureADU(c, th){
    const C=st.counties[c], inC=PLACES.filter(p=>p.county===c && !p.uninc), sfPlaces=d3.sum(inC,p=>p.sf_homes||0);
    let already = d3.sum(inC.filter(alreadyCovered), p=>p.sf_homes||0);
    if(law().adu_unincorporated) already += Math.max(0, C.sf_homes - sfPlaces);
    const small = th>0 ? d3.sum(inC.filter(p=>!alreadyCovered(p) && (p.population||0)<=th), p=>p.sf_homes||0) : 0;
    return Math.max(0, C.sf_homes - already - small);
  }
  /** The ramp: the share of the full yearly uptake in each of the five years (year one at r, year two halfway, then full). */
  const ramp = r => [r, (1+r)/2, 1, 1, 1];
  /** The share of a new home's price a parking change saves, on average across projects: removed x where it binds x cost saved. */
  const parkingShare = P => P.removed*P.bind*P.cost*P.theta/st.new_home_price;
  /** Homes reform k adds in county c in each forecast year, with settings P. */
  function countyPath(k, c, P){
    if(k==="adu"){ const e=exposureADU(c,P.threshold); return ramp(P.ramp).map(f=>e*P.uptake/1000*P.theta*P.net*f); }
    if(k==="mmh"){ const e=st.counties[c].sf_homes*P.eligible; return ramp(P.ramp).map(f=>e*P.uptake/1000*P.theta*P.net*f); }
    const share = k==="parking" ? parkingShare(P) : P.fee*P.cut*(1-P.phi)/st.new_home_price;
    return fut().map(y=>baselineYear(c,y)*P.e*share);
  }
  /** Reform k's settings with every assumption pushed to the end that lowers (side -1) or raises (side +1) the result. */
  function atEnd(k, side){ const P={...params[k]}; POLICIES[k].est.forEach(s=>P[s.k] = (s.dir*side>0) ? s.max : s.min); return P; }

  // --- Results ---
  // p10/p50/p90 hold the low end, middle and high end (the names are kept from the v4 chart code).
  const SUM = {};
  /** Recompute reform k for every county: the middle path, the low and high ends, and statewide totals by year. */
  function recompute(k){
    const P=params[k], lo=atEnd(k,-1), hi=atEnd(k,+1), county={}, years=d3.range(H).map(()=>({p10:0,p50:0,p90:0}));
    COUNTY_IDS.forEach(c=>{ const m=countyPath(k,c,P), l=countyPath(k,c,lo), h=countyPath(k,c,hi);
      county[c]={per:m, mid:d3.sum(m), lo:d3.sum(l), hi:d3.sum(h)};
      m.forEach((v,t)=>{ years[t].p50+=v; years[t].p10+=l[t]; years[t].p90+=h[t]; }); });
    SUM[k]={years, county, total:{p10:d3.sum(years,d=>d.p10), p50:d3.sum(years,d=>d.p50), p90:d3.sum(years,d=>d.p90)}};
  }
  const recomputeAll = () => PKEYS.forEach(recompute);

  /** Show state fips: load its data, reset every dial to the challenge scenario and our estimates, and recompute. */
  function setState(fips){
    st = window.STATE_DATA[fips];
    COUNTY_IDS = Object.keys(st.counties).sort((a,b)=>st.counties[b].sf_homes-st.counties[a].sf_homes);
    PLACES = st.places;
    PKEYS.forEach(k=>resetPolicy(k));
    recomputeAll();
  }
  setState(SITE.states[0]);

  return {S, H, YEARS, POLICIES, PKEYS, params, SUM, recompute, recomputeAll, resetPolicy, setState, SUPPLY,
    get st(){ return st; }, get COUNTY_IDS(){ return COUNTY_IDS; }, get PLACES(){ return PLACES; },
    fut, yi, baseLevel, baselineYear, stateBaseline, stateBaseLevel, stateBaseRange, placeBaselineYear, placeBaseLevel,
    covered, alreadyCovered, exposureADU, law};
})();
