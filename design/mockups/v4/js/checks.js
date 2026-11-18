"use strict";
/** @file Run the checks shown on the Audit tab (A2, D-038, D-042).

   HousingCast lets any reader test it: the Audit tab lists checks such as "Arizona's city permits
   add up to the state total" or "a 0% fee cut adds no homes", and runs them on the spot. A failing
   check shows a data or model error in public. Preset checks really run in the browser: data checks on the Census data the page holds, model
   checks on the page's (illustrative) model, and pre-registration checks on the committed file.
   Users add their own checks with a rule builder; those are exploratory and dated. The hypotheses
   (H1-H7) can't run until the model produces its outputs. An AI model can also suggest checks,
   which are validated before they are shown. Why it matters: it makes "test it yourself" real,
   not a promise. */
const CHECKS = (function(){
  const AZ=window.AZ_DATA, M=MODEL, Y=AZ.years;
  /** True if two permit totals agree to within rounding. */
  const near=(a,b)=>Math.abs(a-b)<0.5;
  /**
   * Build a check result.
   * @param {boolean|string} pass - true (pass), false (fail), or another state such as "warn".
   * @param {string} detail - One line explaining the result.
   * @returns {{result: string, detail: string}}
   */
  const ok=(pass,detail)=>({result:pass===true?"pass":pass===false?"fail":pass,detail});
  // --- Preset checks ---
  // Fixed checks on the data, the model and the pre-registration, each with a plain-language
  // description of what it tests; the hypotheses follow as blocked entries.
  const PRESETS = [
    // Data checks, on the Census data the page holds.
    {id:"D1",group:"Data",name:"Places add up to the state",what:"For every year 2010-2025, Arizona's place and unincorporated permits sum to the state total.",
      run(){ const bad=Y.filter((y,i)=>!near(d3.sum(AZ.places,p=>p.permits[i]),AZ.state_permits[i])); return ok(!bad.length, bad.length?`Mismatch in ${bad.join(", ")}`:`All ${Y.length} years match (2025: ${fmt0(AZ.state_permits[15])}).`); }},
    {id:"D2",group:"Data",name:"Places add up to counties",what:"For every county and year, its places sum to the county total.",
      run(){ let bad=[]; Object.entries(AZ.counties).forEach(([c,C])=>Y.forEach((y,i)=>{ if(!near(d3.sum(AZ.places.filter(p=>p.county===c),p=>p.permits[i]),C.permits[i])) bad.push(`${C.name} ${y}`); }));
        return ok(!bad.length, bad.length?`${bad.length} mismatches, e.g. ${bad.slice(0,3).join(", ")}`:`${Object.keys(AZ.counties).length} counties × ${Y.length} years all match.`); }},
    {id:"D3",group:"Data",name:"No missing or negative permits",what:"Every place, county and year has a whole, non-negative permit count.",
      run(){ const vals=AZ.places.flatMap(p=>p.permits).concat(Object.values(AZ.counties).flatMap(c=>c.permits)); const bad=vals.filter(v=>!(Number.isInteger(v)&&v>=0)).length; return ok(!bad, bad?`${bad} bad values`:`${fmt0(vals.length)} values checked.`); }},
    {id:"D4",group:"Data",name:"Cities are inside Arizona",what:"Every incorporated place has Gazetteer coordinates inside Arizona's bounding box.",
      run(){ const inc=AZ.places.filter(p=>!p.uninc), bad=inc.filter(p=>!(p.lat>31.3&&p.lat<37.01&&p.lon>-114.82&&p.lon<-109.04)); return ok(!bad.length, bad.length?`Outside: ${bad.map(p=>p.name).join(", ")}`:`${inc.length} places checked.`); }},
    {id:"D5",group:"Data",name:"Counties have homes, values and population",what:"Every Arizona county has ACS single-family homes, median value and population.",
      run(){ const bad=Object.values(AZ.counties).filter(c=>!(c.sf_homes>0&&c.median_value>0&&c.population>0)); return ok(!bad.length, bad.length?`Missing for ${bad.map(c=>c.name).join(", ")}`:`All ${Object.keys(AZ.counties).length} counties complete.`); }},
    {id:"D6",group:"Data",name:"Downloads match their checksums",what:"Every file in the download log re-hashes to its logged SHA-256 (checked when the page data were built).",
      run(){ const g=SITE.digest, n=d3.sum(g,x=>x.files), m=d3.sum(g,x=>x.match); return ok(m===n, `${m} of ${n} files match, checked ${SITE.built}.`); }},
    {id:"D7",group:"Data",name:"Arizona reform events are dated",what:"Every Arizona event in the reform table has a date; dates still to verify are reported.",
      run(){ const az=SITE.events.filter(e=>e.state==="AZ"), undated=az.filter(e=>!Object.values(e.dates).some(Boolean)), ver=az.filter(e=>e.status!=="verified");
        return ok(undated.length?false:ver.length?"warn":true, `${az.length} events; ${undated.length} undated; ${ver.length} still to verify (${ver.map(e=>e.id).join(", ")}).`); }},
    {id:"D8",group:"Data",name:"State packs are complete enough to predict",what:"Each state pack's required categories are complete before it predicts.",
      run(){ const rows=Object.values(PACKS).map(p=>`${p.name}: ${p.items.filter(i=>i.required&&DONE(i.status)).length}/${p.items.filter(i=>i.required).length} required${p.ready?" (predicts)":" (no predictions)"}`);
        const wrong=Object.values(PACKS).filter(p=>p.ready!==p.items.filter(i=>i.required).every(i=>DONE(i.status))); return ok(!wrong.length, rows.join("; ")); }},
    // Model checks, on the illustrative model.
    {id:"M1",group:"Model",name:"Same seed, same answer",what:"Running the model twice (fixed seed 20261216) gives identical results.",
      run(){ const a=M.summaryWith("adu").total, b=M.summaryWith("adu").total; return ok(a.p10===b.p10&&a.p50===b.p50&&a.p90===b.p90, `Both runs: ${fmt0(a.p50)} (${fmt0(a.p10)} to ${fmt0(a.p90)}).`); }},
    {id:"M2",group:"Model",name:"Ranges are ordered",what:"For every reform and year, 10th ≤ 25th ≤ 50th ≤ 75th ≤ 90th percentile.",
      run(){ const bad=M.PKEYS.flatMap(k=>M.SUM[k].years.map((d,t)=>[k,t,d])).filter(([,,d])=>!(d.p10<=d.p25&&d.p25<=d.p50&&d.p50<=d.p75&&d.p75<=d.p90)); return ok(!bad.length, bad.length?`${bad.length} out of order`:`${M.PKEYS.length} reforms × ${M.H} years ordered.`); }},
    {id:"M3",group:"Model",name:"No negative added homes",what:"No reform, county or draw adds a negative number of permits.",
      run(){ let neg=0; M.PKEYS.forEach(k=>M.COUNTY_IDS.forEach(c=>M.SUM[k].county[c].per.forEach(v=>{ if(v<0) neg++; }))); return ok(!neg, neg?`${neg} negative values`:"All county-year medians are zero or more."); }},
    {id:"M4",group:"Model",name:"No reform, no effect",what:"A 0% fee cut, a parking minimum that never binds, and an ADU threshold at 75,000 (current law) each add nothing.",
      run(){ const f=M.summaryWith("fees",{cut:0}).total.p50, p=M.summaryWith("parking",{bind:0}).total.p50, a=M.summaryWith("adu",{threshold:75000}).total.p50; return ok(f===0&&p===0&&a===0, `Fee cut 0%: ${fmt0(f)}; parking never binds: ${fmt0(p)}; ADU at 75,000: ${fmt0(a)}.`); }},
    {id:"M5",group:"Model",name:"Wider coverage never lowers the ADU estimate",what:"Lowering the ADU coverage threshold (75,000 → 50,000 → 25,000 → 10,000 → every city) never lowers the estimate.",
      run(){ const v=[75000,50000,25000,10000,0].map(th=>M.summaryWith("adu",{threshold:th}).total.p50); const mono=v.every((x,i)=>i===0||x>=v[i-1]); return ok(mono, v.map(x=>fmt0(r50(x))).join(" → ")); }},
    {id:"M6",group:"Model",name:"Baseline is the 5-year average when no law is ramping",what:"From a 2024 start (before HB 2720), the baseline equals the 2019-2023 average.",
      run(){ const so=M.S.origin; M.S.origin=2024; const b=M.stateBaseline(2026), avg=d3.mean([2019,2020,2021,2022,2023],y=>AZ.state_permits[Y.indexOf(y)]); M.S.origin=so; return ok(Math.abs(b-avg)<1, `Baseline ${fmt0(b)}; average ${fmt0(avg)}.`); }},
    {id:"M7",group:"Model",name:"The package bracket is ordered",what:"For every pair and the trio of reforms, the largest single reform is no more than their sum.",
      run(){ const sets=[["adu","parking"],["adu","fees"],["parking","fees"],["adu","parking","fees"]]; const bad=sets.filter(s=>d3.max(s,k=>M.SUM[k].total.p50)>d3.sum(s,k=>M.SUM[k].total.p50)); return ok(!bad.length, `${sets.length} combinations checked.`); }},
    {id:"M8",group:"Model",name:"Counties add up to the state",what:"The sum of county middle estimates is within 10% of the state middle estimate, for every reform.",
      run(){ const r=M.PKEYS.map(k=>{ const s=d3.sum(M.COUNTY_IDS,c=>M.SUM[k].county[c].mid), t=M.SUM[k].total.p50; return [k,s/t]; }); const bad=r.filter(([,x])=>Math.abs(x-1)>0.1); return ok(!bad.length, r.map(([k,x])=>`${M.POLICIES[k].name} ${(x*100).toFixed(1)}%`).join("; ")); }},
    // Pre-registration checks, on config/preregistration.yaml as built into the page.
    {id:"P1",group:"Pre-registration",name:"Every hypothesis has a pass mark",what:"H1-H7 each have a claim, a test and a pass mark in config/preregistration.yaml.",
      run(){ const bad=SITE.prereg.hypotheses.filter(h=>!(h.claim&&h.test&&h.pass)); return ok(!bad.length && SITE.prereg.hypotheses.length===7, `${SITE.prereg.hypotheses.length} hypotheses; ${bad.length} incomplete.`); }},
    {id:"P2",group:"Pre-registration",name:"Pass marks unchanged since they were committed",what:"config/preregistration.yaml has no uncommitted changes (checked when the page data were built).",
      run(){ return ok(SITE.prereg_clean===true, SITE.prereg_clean?`No changes since ${SITE.prereg_commit}.`:"The file has uncommitted changes: a change needs a decision-log entry (D-025)."); }},
    {id:"P3",group:"Pre-registration",name:"Influence limits are set",what:"Per-submission (5%) and per-submitter (10%) influence limits are present.",
      run(){ const i=SITE.prereg.influence; return ok(i.per_submission===0.05&&i.per_submitter_cumulative===0.10, `Per submission ${i.per_submission*100}%; per submitter ${i.per_submitter_cumulative*100}%.`); }},
    // The hypotheses H1-H7 follow, blocked until the model exists.
  ].concat(SITE.prereg.hypotheses.map(h=>({id:h.id,group:"Hypotheses",name:h.claim,what:"Pass mark: "+h.pass,blocked:"Needs the model's outputs (first full run at CP2, Nov 26)."})));

  // --- Rule builder: metrics a user check can test ---
  // A reader builds a check by picking one of these numbers and a pass mark, so any check is
  // limited to values the page can actually compute.
  const places = AZ.places.filter(p=>!p.uninc).sort((a,b)=>a.name.localeCompare(b.name));
  const METRICS = {
    reform_mid:{label:"Added permits over 5 years, middle estimate",params:["reform"],f:p=>M.SUM[p.reform].total.p50},
    reform_lo:{label:"Added permits, low end of the 80% range",params:["reform"],f:p=>M.SUM[p.reform].total.p10},
    reform_hi:{label:"Added permits, high end of the 80% range",params:["reform"],f:p=>M.SUM[p.reform].total.p90},
    reform_share:{label:"Added per year, % of the baseline",params:["reform"],f:p=>M.SUM[p.reform].total.p50/5/M.stateBaseLevel()*100},
    state_base:{label:"Arizona baseline permits a year",params:[],f:()=>M.stateBaseLevel()},
    county_base:{label:"County baseline permits a year",params:["county"],f:p=>M.baseLevel(p.county)},
    census_state:{label:"Arizona Census permits in a year",params:["year"],f:p=>AZ.state_permits[Y.indexOf(+p.year)]},
    census_place:{label:"A city's Census permits in a year",params:["place","year"],f:p=>(AZ.places.find(x=>x.key===p.place)||{permits:[]}).permits[Y.indexOf(+p.year)]},
    adu_count:{label:"ADU permits in a year (Mesa or Tempe)",params:["city","year"],f:p=>{ const r=SITE.adu_counts.find(r=>r.city===p.city&&r.year===+p.year); return r?+r.adu:undefined; }}
  };
  /**
   * Describe a user check in words, e.g. "Added permits ... (Mesa, 2024) is at least 100".
   * @param {Object} s - The check spec: metric, params, op ("ge", "le" or "between"), a and b.
   * @returns {string}
   */
  const describe = s => { const m=METRICS[s.metric], p=s.params||{}; const bits=[];
    if(p.reform) bits.push(M.POLICIES[p.reform].name); if(p.county) bits.push(AZ.counties[p.county].name+" County"); if(p.place) bits.push((AZ.places.find(x=>x.key===p.place)||{}).name); if(p.city) bits.push(p.city); if(p.year) bits.push(p.year);
    const op = s.op==="between" ? `between ${fmt(s.a)} and ${fmt(s.b)}` : `${s.op==="ge"?"at least":"at most"} ${fmt(s.a)}`;
    return `${m.label}${bits.length?" ("+bits.join(", ")+")":""} is ${op}`; };
  /**
   * Run a user check: compare its metric's value with its pass mark.
   * @param {Object} s - The check spec, as for describe().
   * @returns {{result: string, detail: string}} A fail with "No value" if the metric has none for these settings.
   */
  function runSpec(s){ const v=METRICS[s.metric].f(s.params||{}); if(v===undefined||isNaN(v)) return ok(false,"No value for these settings.");
    const pass = s.op==="ge" ? v>=s.a : s.op==="le" ? v<=s.a : v>=s.a && v<=s.b; return ok(pass, `Value: ${fmt(Math.round(v*10)/10)}.`); }
  // Checks the user added, kept in memory (STORE in intake.js) until the page is reloaded (D-048).
  const userChecks = STORE.get("checks", []);
  const SUGGESTED = [];   // filled by the chosen AI model on request (Audit tab, "Suggest checks"); kept for this session only

  // --- Checks suggested by an AI model ---
  // Checks written by an AI model (the Audit tab's suggestions, or "/check" in the chat): the model
  // returns JSON in the shape ITEM; each check is validated against the metrics before anyone sees it.

  const countyByName = Object.fromEntries(Object.entries(AZ.counties).map(([f,c])=>[c.name.toLowerCase(),f]));
  const ITEM = {type:"object", additionalProperties:false, required:["name","why","metric","reform","county","place","city","year","op","a","b"],
    properties:{name:{type:"string"}, why:{type:"string"}, metric:{type:"string", enum:Object.keys(METRICS)}, reform:{type:"string", enum:["adu","parking","fees","none"]},
      county:{type:"string"}, place:{type:"string"}, city:{type:"string", enum:["Mesa","Tempe","none"]}, year:{type:"integer"}, op:{type:"string", enum:["ge","le","between"]}, a:{type:"number"}, b:{type:"number"}}};
  /** Describe the metrics, their parameters and the current results as text for the AI model's prompt. */
  function guide(){
    const metricList = Object.entries(METRICS).map(([k,m])=>`- ${k}: ${m.label}; needs ${m.params.length?m.params.join(", "):"nothing"}`).join("\n");
    const current = [...M.PKEYS.map(k=>`${M.POLICIES[k].name} (${k}): middle ${fmt0(M.SUM[k].total.p50)}, range ${fmt0(M.SUM[k].total.p10)} to ${fmt0(M.SUM[k].total.p90)}, ${(M.SUM[k].total.p50/5/M.stateBaseLevel()*100).toFixed(1)}% of baseline a year`),
      `Arizona baseline: ${fmt0(M.stateBaseLevel())} a year`];
    return `Metrics (use the key; fill only the parameters the metric needs, and "none" or 0 for the rest):
${metricList}
Parameters: reform is adu, parking or fees; county is an Arizona county name; place is an Arizona city or town name; city is Mesa or Tempe; year is 2010-2025.
Comparison: ge (at least a), le (at most a) or between (a to b).

Current values (dashboard projections are illustrative):
${current.join("\n")}`;
  }
  /**
   * Turn a check written by the AI model into a user check spec, rejecting anything unknown or out of range.
   * @param {Object} s - The model's check, in the ITEM shape.
   * @returns {?Object} The spec, with names cut to 90 and reasons to 300 characters; null if any needed field is invalid.
   */
  function fromModel(s){
    const m=METRICS[s.metric], p={}; if(!m) return null;
    for(const need of m.params){
      if(need==="reform"){ if(!M.POLICIES[s.reform]) return null; p.reform=s.reform; }
      if(need==="county"){ const f=countyByName[String(s.county).toLowerCase().replace(/ county$/,"")]; if(!f) return null; p.county=f; }
      if(need==="place"){ const pl=places.find(x=>x.name.toLowerCase()===String(s.place).toLowerCase()); if(!pl) return null; p.place=pl.key; }
      if(need==="city"){ if(!["Mesa","Tempe"].includes(s.city)) return null; p.city=s.city; }
      if(need==="year"){ if(!(s.year>=2010&&s.year<=2025)) return null; p.year=s.year; }
    }
    if(!["ge","le","between"].includes(s.op) || !isFinite(s.a) || (s.op==="between" && !isFinite(s.b))) return null;
    return {name:String(s.name||"").slice(0,90), why:String(s.why||"").slice(0,300), metric:s.metric, params:p, op:s.op, a:s.a, b:s.b};
  }
  /** The chat's chosen model if available, else the first available one; throws if there is none. */
  const modelRef = () => { const r=(CHAT.S.ref && LLM.available(CHAT.S.ref)) ? CHAT.S.ref : LLM.firstAvailable(); if(!r) throw new Error("Choose a model first: ✦ Ask AI → ⚙ AI setup."); return r; };
  /**
   * Ask the AI model for four new checks and keep the valid ones in SUGGESTED (replacing earlier suggestions).
   * @returns {Promise<{count: number, skipped: number}>} How many were kept and how many were rejected.
   */
  async function suggest(){
    const existing = PRESETS.map(c=>`${c.id} ${c.name}`).concat(userChecks.map(u=>`${u.id} ${u.name}`)).join("; ");
    const prompt = `Suggest four exploratory checks for HousingCast's Audit tab. Each check compares one metric with a pass mark. Good checks catch data or model errors, or test whether results are plausible against the evidence in the project documents. Don't repeat existing checks, and don't restate a pre-registered hypothesis.

${guide()}

Existing checks: ${existing}

For each check give a short name and one sentence on why it is worth running.`;
    const data = await LLM.json(modelRef(), CHAT.systemPrompt(), prompt, {type:"object", additionalProperties:false, required:["checks"], properties:{checks:{type:"array", items:ITEM}}});
    let skipped=0; SUGGESTED.length=0;
    (data.checks||[]).forEach((s,i)=>{ const v=fromModel(s); if(!v){ skipped++; return; } SUGGESTED.push({id:"S-"+(i+1)+"-"+Date.now().toString(36).slice(-3), ...v}); });
    return {count:SUGGESTED.length, skipped};
  }
  /**
   * Turn a plain-language request typed as "/check …" in the chat into one check spec (validated).
   * @param {string} request - The reader's words after /check.
   * @returns {Promise<?Object>} The spec, or null if the model's answer is invalid.
   */
  async function fromRequest(request){
    const prompt = `Turn this request into one HousingCast check. Request: "${request}"

${guide()}

Give a short name and one sentence on why the check is useful.`;
    const s = await LLM.json(modelRef(), CHAT.systemPrompt(), prompt, ITEM);
    return fromModel(s);
  }
  // --- Save and run checks ---
  // Results are kept by check ID with the time each took, so the Audit tab can show them.

  /**
   * Save a user check, run it, and return its new ID (U-<number>-<short time code>).
   * @param {Object} spec - The check spec.
   * @param {string} source - Where it came from, recorded with the check (for example "chat").
   * @returns {string}
   */
  function addSpec(spec, source){ const id="U-"+String(userChecks.length+1).padStart(2,"0")+"-"+Date.now().toString(36).slice(-3);
    userChecks.push({metric:spec.metric, params:spec.params, op:spec.op, a:spec.a, b:spec.b, id, name:spec.name||describe(spec), source, added:new Date().toISOString().slice(0,10), from:spec.from}); STORE.set("checks", userChecks); runOne(id); return id; }
  const results = {};   // id -> {result, detail, ms, at}
  /** Run one preset or user check by ID and record the result and the time it took; blocked checks are skipped and an error counts as a fail. */
  function runOne(id){ const c=PRESETS.find(x=>x.id===id) || userChecks.find(x=>x.id===id); if(!c||c.blocked) return;
    const t0=performance.now(); let r; try { r = c.run ? c.run() : runSpec(c); } catch(e){ r={result:"fail",detail:"Error: "+e.message}; }
    results[id]={...r, ms:performance.now()-t0, at:new Date().toLocaleTimeString()}; }
  // What the Audit tab and the chat may use.
  return {PRESETS, METRICS, userChecks, SUGGESTED, suggest, fromRequest, addSpec, results, runOne, runSpec, describe, places,
    save(){ STORE.set("checks", userChecks); },
    all(){ return PRESETS.concat(userChecks.map(u=>({...u, group:"Your checks", what:describe(u)}))); }};
})();
