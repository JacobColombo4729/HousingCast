"use strict";
/** @file Compute what each statewide reform adds over the baseline, by county and year, with a range.

   The Policy tab lets a reader propose a state law (allow ADUs, allow 2 to 6 homes per lot, reduce
   parking minimums, cut development fees) and see the extra homes permitted over five years
   compared with current law. The baseline is the tested model's output (src/housing_model/baseline.py,
   D-116, D-118, D-120), built into data/state_<ab>.js. The scenario arithmetic below previews the
   planned engine (PRIORITY_QUEUE item 4) and is illustrative until the engine writes its results:
     ADUs and middle housing: newly eligible single-family lots x uptake per 1,000 a year x the ramp;
     parking and fees: baseline x supply response x saving per home / a new home's price.
   The right-hand assumption sliders are mockup v4's, exactly; D-119's uptake and first-year share sit
   in a drop-down under the policy dials.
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

  // --- The four reforms ---
  // Three groups of sliders (D-121, D-123): law (the policy dials, under the reform cards, starting at
  // the challenge's scenario); est (our D-119 estimates, in a drop-down under the policy dials); adj
  // (mockup v4's "Adjust the assumptions" sliders, exactly, in the right-hand column; middle housing,
  // which v4 did not have, gets the same kind). A key in two groups is one setting shown twice.
  // badge "obs" marks a setting fixed by the law or the benchmark, left out of the range's ends.
  // dir: +1 if a higher value adds homes, -1 if it removes them; used to find each range's ends.
  const U = par("new_type_uptake"), R = par("uptake_ramp_first_year_share");
  const V4 = {
    threshold:{k:"threshold",label:"Rules apply to cities over",min:0,max:75000,step:1,def:0,unit:"pop",badge:"obs",note:["Every city","75,000 (current law)"]},
    theta:{k:"theta",label:"How fully cities and HOAs let it work",min:0.2,max:1,step:0.001,def:1,unit:"pct",badge:"ass",dir:1,note:["20%","100% (like the evidence places)"]},
    net:{k:"net",label:"Share of ADUs that are new homes",min:0.5,max:1,step:0.001,def:0.85,unit:"pct",badge:"est",dir:1,note:["50%","100%"]},
    years:{k:"years",label:"Years to full effect",min:1,max:5,step:0.01,def:3,unit:"yrs",badge:"est",dir:-1,note:["1 year","5 years"]},
    bind:{k:"bind",label:"Projects where the minimum binds",min:0,max:0.6,step:0.001,def:0.3,unit:"pct",badge:"ass",dir:1,note:["0%","60%"]},
    cost:{k:"cost",label:"Parking cost saved per home",min:5000,max:60000,step:100,def:25000,unit:"usd",badge:"est",dir:1,note:["$5,000","$60,000"]},
    eps:{k:"eps",label:"Supply elasticity",min:0.5,max:3,step:0.01,def:1.5,unit:"x",badge:"est",dir:1,note:["0.5","3.0"]},
    ptheta:{k:"theta",label:"How fully cities implement it",min:0.2,max:1,step:0.001,def:1,unit:"pct",badge:"ass",dir:1,note:["20%","100%"]},
    cut:{k:"cut",label:"Fee cut",min:0,max:1,step:0.001,def:0.5,unit:"pct",badge:"obs",note:["0%","100% (benchmark 50%)"]},
    fee:{k:"fee",label:"Fees per home today",min:20000,max:80000,step:100,def:50000,unit:"usd",badge:"obs",note:["$20,000","$80,000 (benchmark $50,000)"]},
    phi:{k:"phi",label:"Share absorbed by higher land prices",min:0,max:0.8,step:0.001,def:0.4,unit:"pct",badge:"ass",dir:-1,note:["0%","80%"]},
  };
  const uptake = def => ({k:"uptake", label:"Uptake, homes per 1,000 single-family homes a year", min:U.low, max:U.high, step:0.1, def, unit:"x1", badge:"est", dir:1, note:["0.8 Minneapolis","2.7 Portland"]});
  const firstYear = {k:"ramp", label:"Share of the full rate reached in year one", min:R.low, max:R.high, step:0.05, def:R.value, unit:"pct", badge:"est", dir:1, note:["15% California","35% Seattle"]};
  const POLICIES = {
    adu:{name:"ADUs", long:"Accessory dwelling units", color:"--c-adu", scn:"SCN-1",
      desc:"Allow an ADU on every single-family lot, with no added parking.",
      law:[{...V4.threshold, label:"Cities and towns covered: population over", step:500, note:["0 (every city and town)","75,000"]}],
      est:[uptake(U.value), firstYear],
      adj:[V4.threshold, V4.theta, V4.net, V4.years]},
    mmh:{name:"Middle housing", long:"Middle housing: 2 to 6 homes per lot", color:"--c-mmh", scn:"SCN-2",
      desc:"Allow 2 to 6 homes on single-family lots, up to three stories.",
      law:[{k:"eligible", label:"Single-family lots newly allowed 2 to 6 homes", min:0, max:1, step:0.01, def:1, unit:"pct", badge:"obs", note:["0%","100% (the scenario)"]},
           {k:"perlot", label:"Most homes allowed per lot", min:2, max:6, step:1, def:6, unit:"n", badge:"obs", note:["2","6"], inert:true},
           {k:"stories", label:"Most stories allowed", min:1, max:3, step:1, def:3, unit:"n", badge:"obs", note:["1","3"], inert:true}],
      est:[{...uptake(0.8), warn:"Set to Minneapolis (0.8), the only middle-housing-only precedent; the shared central value (2.6) includes ADUs. A question for the team."}, firstYear],
      adj:[{...V4.theta, label:"How fully cities let it work"}, {...V4.net, label:"Share that are new homes (net of houses torn down)"}, V4.years]},
    parking:{name:"Parking", long:"Parking minimums", color:"--c-parking", scn:"SCN-4",
      desc:"Reduce or remove minimum parking requirements for new homes.",
      law:[{k:"removed", label:"Share of required parking removed", min:0, max:1, step:0.05, def:1, unit:"pct", badge:"obs", note:["0%","100% (removed)"]}],
      est:[],
      adj:[V4.bind, V4.cost, V4.eps, V4.ptheta]},
    fees:{name:"Fees", long:"Development fees", color:"--c-fees", scn:"SCN-5",
      desc:"Cut development fees by half from $50,000 a home.",
      law:[{...V4.fee, min:5000, step:1000, note:["$5,000","$80,000 (benchmark $50,000)"]}, {...V4.cut, label:"Share of fees cut", step:0.05}],
      est:[],
      adj:[V4.cut, V4.fee, V4.phi, V4.eps]},
  };
  const GROUPS = ["law","est","adj"];
  const PKEYS = Object.keys(POLICIES);
  const params = {};
  /** Put reform k's dials back to their defaults: the challenge scenario for the law, our estimates for assumptions (which: "law", "est" or both). */
  function resetPolicy(k, which){ params[k] = params[k] || {}; GROUPS.forEach(g=>{ if(!which || which===g) POLICIES[k][g].forEach(s=>params[k][s.k]=s.def); }); }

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
  /** The build-up: the share of the full yearly uptake in each of the five years: r in year one (D-119), rising in a straight line to full in year `years` (v4's "years to full effect"). */
  const ramp = (r, years) => d3.range(1,6).map(t => years<=1 ? 1 : t===1 ? r : Math.min(1, r + (1-r)*(t-1)/(years-1)));
  /** The share of a new home's price a parking change saves, on average across projects: removed x where it binds x cost saved. */
  const parkingShare = P => P.removed*P.bind*P.cost*P.theta/st.new_home_price;   // v4's settings
  /** Homes reform k adds in county c in each forecast year, with settings P. */
  function countyPath(k, c, P){
    if(k==="adu"){ const e=exposureADU(c,P.threshold); return ramp(P.ramp,P.years).map(f=>e*P.uptake/1000*P.theta*P.net*f); }
    if(k==="mmh"){ const e=st.counties[c].sf_homes*P.eligible; return ramp(P.ramp,P.years).map(f=>e*P.uptake/1000*P.theta*P.net*f); }
    const share = k==="parking" ? parkingShare(P) : P.fee*P.cut*(1-P.phi)/st.new_home_price;
    return fut().map(y=>baselineYear(c,y)*P.eps*share);
  }
  /** Reform k's settings with every assumption pushed to the end that lowers (side -1) or raises (side +1) the result. */
  function atEnd(k, side){ const P={...params[k]}; [...POLICIES[k].est, ...POLICIES[k].adj].filter(s=>s.badge!=="obs").forEach(s=>P[s.k] = (s.dir*side>0) ? s.max : s.min); return P; }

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

  return {S, H, YEARS, POLICIES, PKEYS, GROUPS, params, SUM, recompute, recomputeAll, resetPolicy, setState,
    get st(){ return st; }, get COUNTY_IDS(){ return COUNTY_IDS; }, get PLACES(){ return PLACES; },
    fut, yi, baseLevel, baselineYear, stateBaseline, stateBaseLevel, stateBaseRange, placeBaselineYear, placeBaseLevel,
    covered, alreadyCovered, exposureADU, law};
})();
