"use strict";
/** @file Compute the illustrative Arizona model: the permits each reform adds, by county and year, with a range.

   The dashboard lets a reader try three reforms for Arizona: extending HB 2720 (Arizona's 2024
   law requiring cities over 75,000 people to allow accessory dwelling units, or ADUs: small second
   homes on a lot) to smaller cities, removing minimum parking requirements, and cutting the fees
   charged to build a home. For each, this file estimates how many extra building permits each
   county would see in each of the next five years, compared with a baseline (what current law
   alone would bring). The numbers are illustrative until the real model replaces this file; why
   it matters: every estimate the Explore tab shows comes from here.
   It mirrors the master equation (D-031).
   added[c,t] = exposure[c] x effect per unit[c,t]; Monte Carlo draws give the range.
   v4: the forecast start year (ORIGIN) is a setting, and the baseline is current law projected
   forward: the five-year average plus the remaining ramp-up of laws already in force (D-036). */
const MODEL = (function(){
  // --- Data and settings ---
  // The Arizona data built by design/build_mockup_data.py, and the settings a reader can change.
  // H: forecast horizon in years. LAW: HB 2720 applies to cities above this population.
  const D = window.AZ_DATA, YEARS = D.years, H = 5, LAW = 75000;
  const COUNTY_IDS = Object.keys(D.counties).sort((a,b)=>D.counties[b].sf_homes - D.counties[a].sf_homes);
  const PLACES = D.places;
  const S = { origin:2026, baseMode:"avg" };

  // --- Random draws for the range (fixed seed, so every visit shows the same numbers) ---
  // The range around each estimate comes from re-running the model with many random values of the
  // uncertain inputs (a Monte Carlo simulation); K = 600 sets of values are drawn once, here.

  /**
   * Make a seeded random number generator, so the same seed always gives the same sequence.
   * @param {number} seed - Any whole number.
   * @returns {function(): number} A function returning the next value in [0, 1).
   */
  function rng(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  const rand = rng(20261216), K = 600;
  /** Draw a random number from the bell-shaped standard normal distribution (Box-Muller method). */
  const gauss = () => { let u=0,v=0; while(!u) u=rand(); while(!v) v=rand(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
  // K draws of the uncertain multipliers: statewide, per county, ramp-up speed, elasticity, demand and land-price share.
  const DRAWS = d3.range(K).map(()=>({
    state: Math.exp(0.40*gauss()), county: Object.fromEntries(COUNTY_IDS.map(c=>[c, Math.exp(0.22*gauss())])),
    ramp: Math.exp(0.35*gauss()), eps: Math.exp(0.35*gauss()), eta: 0.5 + rand(), phi: (rand()-0.5)*0.12
  }));
  /**
   * How feasible an ADU is in a county, scaled by its median home value against $350,000 (illustrative).
   * @param {string} c - The county's FIPS code; a county without a value counts as $300,000.
   * @returns {number} The square root of the value ratio.
   */
  const feas = c => Math.sqrt((D.counties[c].median_value||300000)/350000);

  // --- The three reforms and their settings (one slider each) ---
  // Each slider is one assumption a reader can move; its badge says whether it is observed, estimated or assumed.
  const POLICIES = {
    adu:{name:"ADU extension", color:"--c-adu", desc:"Extend HB 2720's ADU rules to cities and towns of 75,000 or fewer.", sliders:[
      {k:"threshold",label:"Rules apply to cities over",min:0,max:75000,step:1,def:0,unit:"pop",badge:"obs",note:["Every city","75,000 (current law)"]},
      {k:"theta",label:"How fully cities and HOAs let it work",min:0.2,max:1,step:0.001,def:1,unit:"pct",badge:"ass",note:["20%","100% (like the evidence places)"]},
      {k:"net",label:"Share of ADUs that are new homes",min:0.5,max:1,step:0.001,def:0.85,unit:"pct",badge:"est",note:["50%","100%"]},
      {k:"years",label:"Years to full effect",min:1,max:5,step:0.01,def:3,unit:"yrs",badge:"est",note:["1 year","5 years"]}]},
    parking:{name:"Parking reduction", color:"--c-parking", desc:"Remove minimum parking requirements for new homes.", sliders:[
      {k:"bind",label:"Projects where the minimum binds",min:0,max:0.6,step:0.001,def:0.3,unit:"pct",badge:"ass",note:["0%","60%"]},
      {k:"cost",label:"Parking cost saved per home",min:5000,max:60000,step:100,def:25000,unit:"usd",badge:"est",note:["$5,000","$60,000"]},
      {k:"eps",label:"Supply elasticity",min:0.5,max:3,step:0.01,def:1.5,unit:"x",badge:"est",note:["0.5","3.0"]},
      {k:"theta",label:"How fully cities implement it",min:0.2,max:1,step:0.001,def:1,unit:"pct",badge:"ass",note:["20%","100%"]}]},
    fees:{name:"Development fee cut", color:"--c-fees", desc:"Cut total development fees, benchmark 50% of $50,000 per home.", sliders:[
      {k:"cut",label:"Fee cut",min:0,max:1,step:0.001,def:0.5,unit:"pct",badge:"obs",note:["0%","100% (benchmark 50%)"]},
      {k:"fee",label:"Fees per home today",min:20000,max:80000,step:100,def:50000,unit:"usd",badge:"obs",note:["$20,000","$80,000 (benchmark $50,000)"]},
      {k:"phi",label:"Share absorbed by higher land prices",min:0,max:0.8,step:0.001,def:0.4,unit:"pct",badge:"ass",note:["0%","80%"]},
      {k:"eps",label:"Supply elasticity",min:0.5,max:3,step:0.01,def:1.5,unit:"x",badge:"est",note:["0.5","3.0"]}]}
  };
  const PKEYS = Object.keys(POLICIES);
  // Current settings per reform, starting at each slider's default.
  const params = {}; PKEYS.forEach(p=>params[p]=Object.fromEntries(POLICIES[p].sliders.map(s=>[s.k,s.def])));

  // --- Baseline: recent permits, plus laws already in force that are still ramping up ---
  // Reforms are measured against what would happen anyway, so the baseline includes HB 2720's
  // effect still to come, not just past permits (D-036).

  /** Index of year y in the data's list of years. */
  const yi = y => YEARS.indexOf(y);
  /** The five baseline years before the forecast start year. */
  const windowYears = () => d3.range(S.origin-5, S.origin);
  /** The forecast years. */
  const fut = () => d3.range(S.origin, S.origin+H);
  /**
   * A county's baseline permits a year: the five-year average before the start year, or the last year before it.
   * @param {string} c - The county's FIPS code.
   * @returns {number} Permits a year.
   */
  function baseLevel(c){ const p=D.counties[c].permits; return S.baseMode==="avg" ? d3.mean(windowYears(), y=>p[yi(y)]) : p[yi(S.origin-1)]; }
  /**
   * The same baseline for one city, town or unincorporated area.
   * @param {Object} pl - A place from AZ_DATA.places, with its permits by year.
   * @returns {number} Permits a year.
   */
  function placeBaseLevel(pl){ return S.baseMode==="avg" ? d3.mean(windowYears(), y=>pl.permits[yi(y)]) : pl.permits[yi(S.origin-1)]; }

  // Laws already in force at the start year, still ramping up (illustrative size).
  /** True if HB 2720 is in force at the forecast start year (2025 on). */
  const hb2720On = () => S.origin >= 2025;
  /**
   * How far HB 2720's effect has built up in a year: 0 before 2025, then rising towards full effect (1).
   * @param {number} y - The year.
   * @returns {number} A share from 0 to 1.
   */
  const rampF = y => y < 2025 ? 0 : 1 - Math.exp(-(y-2024)/1.5);
  /** True for a city above HB 2720's population cutoff, which the law already covers. */
  const bigCity = pl => !pl.uninc && pl.population!=null && pl.population > LAW;
  const ENACTED_RATE = 0.0006;   // added permits per single-family home per year at full effect (illustrative)
  // HB 2720's added permits a year at full effect, per county: big-city single-family homes x ENACTED_RATE.
  const enactedA = Object.fromEntries(COUNTY_IDS.map(c=>[c, PLACES.filter(p=>p.county===c && bigCity(p)).reduce((a,p)=>a+(p.sf_homes||0),0)*ENACTED_RATE]));
  /**
   * The share of HB 2720's effect still to come in a year, beyond what the baseline years already show.
   * @param {number} y - The forecast year.
   * @returns {number} A share from 0 to 1; 0 if the law is not yet in force at the start year.
   */
  function rampRemaining(y){ if(!hb2720On()) return 0; const ref = S.baseMode==="avg" ? d3.mean(windowYears(), rampF) : rampF(S.origin-1); return Math.max(0, rampF(y)-ref); }
  /** HB 2720 permits still to come in county c in year y (c: FIPS code, y: year). */
  const enacted = (c,y) => enactedA[c]*rampRemaining(y);
  /** County c's current-law forecast for year y: baseline plus HB 2720's remaining ramp-up. */
  const baselineYear = (c,y) => baseLevel(c) + enacted(c,y);
  /** The same for one place (only cities HB 2720 covers get the ramp-up). */
  const placeBaselineYear = (pl,y) => placeBaseLevel(pl) + (bigCity(pl) ? (pl.sf_homes||0)*ENACTED_RATE*rampRemaining(y) : 0);
  /** Arizona's current-law forecast for year y. */
  const stateBaseline = y => d3.sum(COUNTY_IDS, c=>baselineYear(c,y));
  /** Arizona's baseline permits a year. */
  const stateBaseLevel = () => d3.sum(COUNTY_IDS, baseLevel);

  // --- Exposure: single-family homes in the cities an ADU extension would cover ---
  // ADUs are built on lots that already have a house, so the number of such homes in newly covered
  // cities sets how large the ADU effect can be.

  /**
   * True if a place is a city an ADU extension would newly cover: above the chosen threshold, at or below HB 2720's cutoff.
   * @param {Object} p - A place from AZ_DATA.places.
   * @param {number} th - The extension's population threshold.
   * @returns {boolean}
   */
  const covered = (p, th) => !p.uninc && p.population!=null && p.population<=LAW && p.population>th;
  /** Single-family homes in county c's newly covered cities, for population threshold th. */
  const exposureADU = (c, th) => PLACES.filter(p=>p.county===c && covered(p,th)).reduce((a,p)=>a+(p.sf_homes||0),0);

  // --- Simulate and summarize ---
  // Run every reform through all K draws, then reduce the draws to a middle estimate and a range.

  /**
   * Compute the permits a reform adds in every draw, county and forecast year, with the current settings.
   * @param {string} p - The reform's key: "adu", "parking" or "fees".
   * @returns {{sims: Object[], expo: ?Object}} sims: per draw, {county: [added permits per year]};
   *   expo: single-family homes newly covered per county (ADU only, otherwise null).
   */
  function simulate(p){
    const P=params[p];
    const expo = p==="adu" ? Object.fromEntries(COUNTY_IDS.map(c=>[c,exposureADU(c,P.threshold)])) : null;
    const sims = DRAWS.map(d=>{
      const out={};
      COUNTY_IDS.forEach(c=>{
        const arr=[];
        for(let t=1;t<=H;t++){
          let v;
          // ADU: exposed homes x take-up x feasibility x ramp-up. Parking and fees: baseline x elasticity x (cost saved / home value) x ramp-up.
          if(p==="adu"){ const tau=P.years/2.3*d.ramp, r=1-Math.exp(-t/tau); v=expo[c]*P.theta*0.0026*feas(c)*d.state*d.county[c]*r*P.net; }
          else { const eps=P.eps*d.eps, fb=d.eta/(eps+d.eta), price=D.counties[c].median_value||300000, r=1-Math.exp(-t/(1.5*d.ramp));
            const saving = p==="parking" ? P.bind*P.cost : P.cut*P.fee*(1-Math.min(.95,Math.max(0,P.phi+d.phi)));
            v = baseLevel(c)*(p==="parking"?P.theta:1)*eps*(saving/price)*fb*r*d.county[c]; }
          arr.push(v);
        }
        out[c]=arr;
      });
      return out;
    });
    return {sims, expo};
  }
  /**
   * Reduce the draws to percentiles: by year, the five-year total, and each county's median and 80% range.
   * @param {{sims: Object[], expo: ?Object}} result - What simulate() returned.
   * @returns {Object} {years: [{p10, p25, p50, p75, p90}], total: {p10, p50, p90}, county: {c: {per, mid, lo, hi}}, expo}.
   */
  function summarize({sims, expo}){
    const q=(a,p)=>d3.quantileSorted(a,p);
    const byYear = d3.range(H).map(t=>sims.map(s=>COUNTY_IDS.reduce((a,c)=>a+s[c][t],0)).sort(d3.ascending));
    const tot = sims.map(s=>COUNTY_IDS.reduce((a,c)=>a+d3.sum(s[c]),0)).sort(d3.ascending);
    const county = Object.fromEntries(COUNTY_IDS.map(c=>{ const per=d3.range(H).map(t=>d3.median(sims,s=>s[c][t])); const five=sims.map(s=>d3.sum(s[c])).sort(d3.ascending); return [c,{per,mid:q(five,.5),lo:q(five,.1),hi:q(five,.9)}]; }));
    return {years:byYear.map(a=>({p10:q(a,.1),p25:q(a,.25),p50:q(a,.5),p75:q(a,.75),p90:q(a,.9)})), total:{p10:q(tot,.1),p50:q(tot,.5),p90:q(tot,.9)}, county, expo};
  }
  // Current results for each reform, recomputed when a setting changes.
  const SUM = {};
  /** Recompute reform p's results; recomputeAll does every reform. */
  const recompute = p => { SUM[p]=summarize(simulate(p)); };
  const recomputeAll = () => PKEYS.forEach(recompute);
  recomputeAll();

  /**
   * Run a reform with some settings changed, without touching what the page shows.
   * @param {string} k - The reform's key.
   * @param {Object} [overrides] - {slider key: value} to use for this run only.
   * @param {?number} [origin] - A different forecast start year for this run only.
   * @returns {Object} The summary, as summarize() returns it.
   */
  function summaryWith(k, overrides={}, origin=null){
    const saved={...params[k]}, so=S.origin;
    Object.assign(params[k], overrides); if(origin) S.origin=origin;
    try { return summarize(simulate(k)); } finally { params[k]=Object.assign(params[k], saved); S.origin=so; }
  }
  /**
   * Show which assumptions matter most: the five-year middle estimate with each slider in turn at its low and high end.
   * @param {string} k - The reform's key.
   * @returns {Array<{label: string, lo: number, hi: number, spread: number}>} One entry per slider, largest spread first.
   */
  function sensitivity(k){
    return POLICIES[k].sliders.map(s=>({label:s.label, lo:summaryWith(k,{[s.k]:s.min}).total.p50, hi:summaryWith(k,{[s.k]:s.max}).total.p50}))
      .map(r=>({...r, spread:Math.abs(r.hi-r.lo)})).sort((a,b)=>b.spread-a.spread);
  }

  // What the other tabs may use.
  return {summaryWith, sensitivity, simulate, summarize, DRAWS,D, YEARS, H, LAW, COUNTY_IDS, PLACES, S, POLICIES, PKEYS, params, SUM, recompute, recomputeAll,
    windowYears, fut, baseLevel, placeBaseLevel, baselineYear, placeBaselineYear, stateBaseline, stateBaseLevel,
    enacted, hb2720On, covered, exposureADU, yi};
})();
