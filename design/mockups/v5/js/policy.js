"use strict";
/** @file Draw the Simulator tab: choose any state, see its permits and the tested baseline by county and city.

   A reader picks a state on the national map, then sees the housing units permitted in its last Census year
   and the five forecast years under current law, by county and city, how well the baseline method
   forecast the state's own history, and, for states with a state pack, what each of the challenge's
   reforms adds in each county (the model's results, from window.SCENARIOS). Why it matters: it shows
   that the baseline runs for any state and where in a state the reforms' added units would be permitted.
   The reform sliders this tab used to have computed results in the page with older assumptions;
   they were removed so every reform number on the dashboard is the model's own (Research tab).
   Numbers come from MODEL (model.js, the baseline) and window.SCENARIOS (export_scenarios.py). */
const POLICY = (function(){
  const M = MODEL, H = M.H, LAST_HIST = 2025, O = M.S.origin, END = O+H-1;
  let built = false, fips = SITE.states[0];
  const READY = new Set(SITE.states);
  // Past reforms the model's uptake rates and ramp come from (Research, "How we calculated these numbers"; notebooks 3, 4 and 6).
  const PRECEDENTS = {"06": "California's ADUs after its 2020 law (the high ADU uptake rate; the first-year ramp)",
    "27": "Minneapolis after its 2020 reform (the central 2-6 unit uptake rate)",
    "41": "Portland after its 2021 reform (its middle housing alone sets the high 2-6 unit uptake rate)",
    "53": "Seattle's ADUs after its 2019 reform (the first-year ramp)"};
  // Every other state runs rough from national data (data/rough/, built by scripts/build_rough_states.sh):
  // its files load only when it is picked.
  const ROUGH = SITE.rough_states || {};
  const loaded = f => !!(window.STATE_DATA && window.STATE_DATA[f] && window.SCENARIOS && window.SCENARIOS.states[f]);
  const kind = f => READY.has(f) ? "ready" : ROUGH[f] ? "rough" : "none";
  const usable = f => READY.has(f) || (!!ROUGH[f] && loaded(f));
  // S1 (Jack, 2026-12-03): reform verdicts (units added, which reform leads) show only where the state's own housing laws
  // are in the model, today Arizona. Every other state keeps its forecast and whether a typical project pays for itself,
  // labelled national data only. This is the one switch: change it here to show them again.
  const VERDICTS = f => READY.has(f);
  const verdicts = () => !!st() && VERDICTS(st().fips);
  const STATUS = {ready: ["State and local data", "var(--accent)", ""],
                  rough: ["National data",  "color-mix(in srgb, var(--accent) 22%, var(--surface))", "color:var(--ink)"],
                  none: ["Forecast only", "var(--role-none)", "color:var(--ink-2)"]};
  // Arizona has state and local data; every other state runs on national data (New Mexico's files ship with the repository, D-169).
  const shade = f => kind(f);
  const pill = (f, short) => { const [t, bg, extra] = STATUS[shade(f)]; return `<span class="pill" style="background:${bg};${extra}">${short ? t.split(":")[0] : t}</span>`; };
  /** Load a rough state's two files (its map and baseline, its scenario results), then call done(ok). */
  function loadRough(f, done){
    if(loaded(f)) return done(true);
    const ab = ROUGH[f], v = Date.now(), files = [`data/rough/state_${ab.toLowerCase()}.js?v=${v}`, `data/rough/${ab}.js?v=${v}`];
    let left = files.length, failed = false;
    const finish = ok => { failed = failed || !ok; if(--left) return;
      const x = window.SCENARIOS_EXTRA && window.SCENARIOS_EXTRA[f];
      if(x && window.SCENARIOS) window.SCENARIOS.states[f] = x;
      done(!failed && loaded(f)); };
    files.forEach(src => { const el = document.createElement("script"); el.src = src; el.onload = () => finish(true); el.onerror = () => finish(false); document.head.appendChild(el); });
  }
  const US_LIST = topojson.feature(window.US_STATES, window.US_STATES.objects.states).features.filter(f=>+f.id<60)
    .map(f=>({fips:f.id, name:f.properties.name})).sort((a,b)=>a.name.localeCompare(b.name));
  const nameOf = f => (US_LIST.find(s=>s.fips===f)||{name:f}).name;
  // year FIVE (0) shows the five forecast years together; the default, since one year differs little from the next.
  const FIVE = 0;
  let year=FIVE, selCounty=null, mapScn="mid", mapUnit="percent";
  let metroSel="all";   // the metro-size filter (D-166): "all", "large", "smaller" or "rural"   // opens on ADUs, "Change vs. baseline" (Jacob, 2026-11-22); later picks persist
  const yLab = y => y===FIVE ? `${O}-${END}` : String(y);
  const isF = y => y===FIVE || y>=O;
  const st = () => M.st;
  /** The model's results for county c of the state shown (added units by reform), or null. */
  const modelCounty = c => { const S = window.SCENARIOS && window.SCENARIOS.states[st().fips]; return S ? S.counties[st().fips+c] || null : null; };
  const REFORMS = [["fee_homes","Reform 1 · Development fee reduction","--c-fees"],["mid_homes","Reform 2 · 2 to 6 units per lot","--c-mmh"],["adu_homes","Reform 3 · Accessory dwelling units (ADUs)","--c-adu"]];

  // --- Reforms: cards, chart and dials (DIALS, dials.js), starting at the challenge's scenario ---
  const S_ = () => window.SCENARIOS, stateResults = () => S_() && S_().states[st().fips], A_ = () => S_().assumptions;
  // The agreed names and order (redesign, Dec 21): headings, legends, chips and cards use label(k); sentences use inline(k).
  const INFO = {
    fee: {n:1, name:"Reform 1", title:"Development fee reduction", inline:"development fee reduction", tok:"r1", color:"--c-fees", desc:"Cuts development fees on every new housing unit."},
    mid: {n:2, name:"Reform 2", title:"2 to 6 units per lot", inline:"2 to 6 units per lot", tok:"r2", color:"--c-mmh", desc:"Missing middle: allows 2 to 6 units on lots now limited to one house, up to three stories."},
    adu: {n:3, name:"Reform 3", title:"Accessory dwelling units (ADUs)", inline:"ADUs", tok:"r3", color:"--c-adu", desc:"Allows a second, smaller home (an ADU) on every lot with a house; no extra parking required."}};
  const label = k => `Reform ${INFO[k].n} · ${INFO[k].title}`;
  const inline = k => `Reform ${INFO[k].n} (${INFO[k].inline})`;
  const longName = k => label(k);
  let settings = {}, defaultsNow = {}, RES = {}, selected = ["mid"], active = "mid", chartMode = "added", showBracket = true;
  const pct = v => Math.round(v*100)+"%";
  /** What the law does: the dials inside each reform card ("Adjust the reform"). */
  const REFORM_DIALS = {
    fee: [{k:"fee", label:"Fees per unit today", min:10000, max:100000, step:1000, show:v=>"$"+fmt0(v), note:["$10,000","$100,000"]},
          {k:"cut", label:"Share of fees cut", min:0, max:1, step:0.05, show:pct, note:["0%","100%"]}],
    mid: [{k:"perlot", label:"Most units allowed per lot", min:2, max:6, step:1, show:v=>"up to "+v, note:["2","6"]},
          {k:"reach", label:"Share of single-family lots the law reaches", min:0, max:1, step:0.05, show:pct, note:["0%","100% of those not already allowed"]},
          {k:"far", label:"Floor area ratio cap", min:0.1, max:DIALS.NO_CAP, step:0.05, show:v=>v>=DIALS.NO_CAP?"no cap":v.toFixed(2), note:["0.10",DIALS.NO_CAP.toFixed(2)+": no cap (the challenge)"], extra:v=>v>=DIALS.NO_CAP?"Floor area over lot area. The challenge sets no cap.":`Up to ${v.toFixed(2)} sq ft of housing per sq ft of the county's typical lot, at ${fmt0(A_().middle_housing_home_square_feet.value)} sq ft a unit. Where not even a duplex fits, no 2-6 units. Notebook 17.`}],
    adu: [{k:"cities_over", label:"Rules apply to cities over", min:0, max:75000, step:2500, show:v=>v>0?fmt0(v)+" people":"every lot", note:["0: every lot (the challenge)","75,000 (Arizona's current law)"]},
          {k:"size", label:"ADU size", min:400, max:1200, step:25, show:v=>fmt0(v)+" sq ft", note:["400","1,200"]}]};
  /** Our estimates: the dials in "Adjust the assumptions", each within its tested range. */
  const EST_DIALS = k => { const A=A_(), R=A.uptake_ramp_first_year_share, SC=A.soft_cost_share, Y=A.uptake_years_to_full_effect;
    if(k==="fee"){ const r=A.supply_response_to_cost, L=A.fee_cut_land_absorption;
      return [{k:"response", label:"Supply elasticity", badge:"est", min:r.low, max:r.high, step:0.05, show:v=>v.toFixed(2), note:[`${r.low}, low`,`${r.high}, high`]},
              {k:"absorbed", label:"Share absorbed by higher land prices", badge:"ass", min:L.low, max:L.high, step:0.05, show:pct, note:[pct(L.low),pct(L.high)]}]; }
    const U = k==="adu" ? A.adu_uptake : A.middle_housing_uptake, N=A.adu_share_new_homes;
    // The model's rate is per 1,000 eligible lots a year; shown as a percent of lots (1.7 per 1,000 = 0.17%).
    const lotPct = v => (v/10).toFixed(2)+"%";
    const uptakeLine = v => `About 1 ${k==="adu"?"ADU":"new unit"} a year for every ${fmt0(Math.round(1000/v/10)*10)} eligible lots · ${(v/10*H).toFixed(1)}% over five years at the full rate. Where the typical project pays; elsewhere the low rate, ${lotPct(U.low)}.`;
    return [{k:"rate", label: k==="adu" ? "Uptake: share of eligible lots that add an ADU each year" : "Uptake: new units each year, as a share of eligible lots", badge:"est",
             min:U.low, max:U.high, step:0.01, show:lotPct, note:[`${lotPct(U.low)}, low`,`${lotPct(U.high)}, high`], extra:uptakeLine}]
      .concat(k==="adu" ? [{k:"share_new", label:"Share of ADUs that are new housing units", badge:"ass", min:N.low, max:N.high, step:0.05, show:pct, note:[pct(N.low),pct(N.high)]}] : [])
      .concat([{k:"fullby", label:"Years to full effect", badge:"est", min:Y.low, max:Y.high, step:1, show:v=>v+" years", note:[`${Y.low} years`,`${Y.high} years`]},
               {k:"first", label:"First year's share of the full uptake", badge:"est", min:R.low, max:R.high, step:0.01, show:pct, note:[pct(R.low),pct(R.high)]},
               {k:"soft", label:"Soft costs, share of total cost", badge:"est", min:SC.low, max:SC.high, step:0.01, show:pct, note:[pct(SC.low),pct(SC.high)]}]); };
  /** The fee card's dials: one cut per fee category where the state has them (D-151), else one cut. */
  const FEE_NAMES = {impact:"impact fees", building:"building permit fees", environmental:"environmental review fees", planning:"planning fees"};
  const reformDials = k => { const SH = k==="fee" && stateResults().fee.shares; if(!SH) return REFORM_DIALS[k];
    return [REFORM_DIALS.fee[0]].concat(Object.entries(SH).map(([c,sh])=>({k:"cut_"+c, label:`Cut to ${FEE_NAMES[c]||c}`, min:0, max:1, step:0.05, show:pct, note:["0%","100%"],
      extra:()=>sh>0 ? `${pct(sh)} of what Arizona cities charge today: ${"$"+fmt0(Math.round(stateResults().fee.benchmark*sh/100)*100)} of the challenge's ${"$"+fmt0(stateResults().fee.benchmark)}.` : `Nothing on an existing lot in Arizona today; up to about ${c==="environmental"?"$1,700 where grading, drainage or sensitive-land review applies":"$1,000 for a plat or lot split"} (notebook 19). Review time costs more than the fee.`}))); };
  const allDials = k => reformDials(k).concat(EST_DIALS(k));
  /** Recompute reform k for the state shown. */
  const compute = k => { RES[k] = DIALS.compute(stateResults(), k, settings[k], A_()); };
  /** Reform k's results for the counties shown: the state's as the dials set them, or, with a metro size selected, the
      sum of the group's counties, year by year. A group has no range of its own (D-166), so its low and high equal its
      middle and the chart draws no band for it; "money" (the public's net cost) stays the state's. */
  const RV = k => { const R0=RES[k]; if(!R0 || metroSel==="all") return R0;
    const fs=M.COUNTY_IDS.filter(c=>st().counties[c] && inMetro(c)).map(c=>st().fips+c);
    const years=d3.range(H).map(t=>{ const v=d3.sum(fs,f=>(R0.countyYears[f]||[])[t]||0); return {p10:v,p50:v,p90:v}; });
    const tot=d3.sum(years,y=>y.p50); return {years, total:{p10:tot,p50:tot,p90:tot}, group:true, state:R0}; };
  /** Current law for the counties shown in year yy: the state's forecast, or the sum of the group's counties. */
  const baseFor = yy => metroSel==="all" ? M.stateBaseline(yy) : d3.sum(M.COUNTY_IDS.filter(c=>st().counties[c] && inMetro(c)), c=>countyVals(c,yy).base);
  /** Where the numbers are for, in words: the state, or "the large metros of Arizona". */
  const shownName = () => metroSel==="all" ? st().name : `the ${METRO[metroSel].toLowerCase()} of ${st().name}`;
  /** Whether reform k is at the challenge's scenario and our estimates. */
  const atDefaults = k => !settings[k] || allDials(k).every(d=>Math.abs(settings[k][d.k]-defaultsNow[k][d.k])<1e-9);
  /** Added units for county c under reform k as the dials set it. */
  const countyValue = (c,k) => { const key={fee_homes:"fee",mid_homes:"mid",adu_homes:"adu"}[k]; return RES[key] ? RES[key].counties[st().fips+c] : null; };
  /** One dial's HTML: label, badge, value, slider and its ends. */
  const dial = (k, d, est) => `<div class="sl"><label for="dl-${k}-${d.k}"><span>${d.label}${est?({obs:'<span class="badge b-obs">Observed</span>',est:'<span class="badge b-est">Estimated</span>',ass:'<span class="badge b-ass">Assumed</span>'})[d.badge||"est"]:""}</span><span class="val" data-v="${k}-${d.k}">${d.show(settings[k][d.k])}</span></label>
    <input type="range" id="dl-${k}-${d.k}" data-r="${k}" data-k="${d.k}" min="${d.min}" max="${d.max}" step="${d.step}" value="${settings[k][d.k]}" style="--p:${fillP(settings[k][d.k],d)}"><div class="note"><span>${d.note[0]}</span><span>${d.note[1]}</span></div>${d.extra?`<div class="note" style="display:block;margin-top:2px" data-x="${k}-${d.k}">${d.extra(settings[k][d.k])}</div>`:""}</div>`;
  /** Where a slider's value sits along its track, for the filled part (base.css). */
  const fillP = (v,d) => (Math.max(0,Math.min(1,(v-d.min)/(d.max-d.min)))*100).toFixed(1)+"%";
  /** Wire every slider inside el to its reform's settings. */
  function wireDials(el){
    el.querySelectorAll("input[type=range][data-r]").forEach(inp=>inp.addEventListener("input",()=>{
      const k=inp.dataset.r, d=allDials(k).find(x=>x.k===inp.dataset.k), v=+inp.value;
      settings[k][d.k]=v; document.querySelectorAll(`#tab-policy [data-v="${k}-${d.k}"]`).forEach(e=>e.textContent=d.show(v));
      if(d.extra) document.querySelectorAll(`#tab-policy [data-x="${k}-${d.k}"]`).forEach(e=>e.textContent=d.extra(v));
      document.querySelectorAll(`#tab-policy input[data-r="${k}"][data-k="${d.k}"]`).forEach(o=>{ if(o!==inp) o.value=v; o.style.setProperty("--p", fillP(v,d)); });
      compute(k); schedule(); }));
  }
  let pending=false;
  function schedule(){ if(pending) return; pending=true; requestAnimationFrame(()=>{ pending=false; updateNumbers(false); }); }

  /** Draw the three reform cards (a radio group) and the "Adjust" drawer with the chosen reform's law sliders. */
  function drawCards(){
    const el=document.getElementById("policies"), nb=t=>t.replace("Development fee","Development&nbsp;fee").replace("units (ADUs)","units&nbsp;(ADUs)");
    el.innerHTML = DIALS.KEYS.map(k=>`<button type="button" class="rcard" role="radio" aria-checked="false" data-k="${k}" data-p="${k}">
      <span class="radio" aria-hidden="true"></span>
      <span class="rtext"><span class="rlab">Reform ${INFO[k].n}<span class="rstate"> · Showing below ↓</span></span><span class="rname">${nb(INFO[k].title)}</span><span class="rdesc">${INFO[k].desc}</span></span>
      <span class="rnum"><b id="pv-${k}"></b><small id="prr-${k}"></small><small class="rg" id="prg-${k}"></small><small id="pdef-${k}"></small><small id="pm-${k}"></small></span></button>`).join("");
    el.querySelectorAll(".rcard").forEach(card=>card.addEventListener("click",()=>{
      const k=card.dataset.k;
      // One reform at a time; with "Compare all three" ticked, all stay on the chart and the card picks the one followed.
      if(!document.getElementById("compareall").checked) selected=[k];
      setActive(k);
      syncCards(); drawLaw(); setMapScn(active); drawAdjust(); updateNumbers(true); }));
    syncCards(); drawLaw();
  }
  /** The chosen reform: its color on the page (--rc*), the showing bar and the panels' tags. */
  function setActive(k){ active=k; const tp=document.getElementById("tab-policy"), t=INFO[k].tok;
    ["","-solid","-ink","-tint","-line"].forEach(x=>tp.style.setProperty("--rc"+x, `var(--${t}${x})`));
    const rn=document.getElementById("show-rn"); if(rn) rn.textContent = selected.length>1 ? "All 3 reforms" : label(k);
    document.querySelectorAll("#tab-policy .tag[data-showing]").forEach(e=>{ e.classList.remove("neutral"); e.textContent = selected.length>1 ? "All 3 reforms" : label(k); }); }
  /** "Adjust": the chosen reform's law sliders, in one drawer under the cards. */
  function drawLaw(){ const box=document.getElementById("lawsliders"); if(!box) return;
    document.getElementById("adjustlaw-sum").textContent = `Adjust ${inline(active)}: what the law does`;
    box.innerHTML = reformDials(active).map(d=>dial(active,d,false)).join("");
    wireDials(box);
    document.getElementById("resetlaw").onclick=()=>{ reformDials(active).forEach(d=>settings[active][d.k]=defaultsNow[active][d.k]); compute(active); syncDials(active); updateNumbers(true); }; }
  /** Check the chosen card, and the "Compare all three" box when all are shown. */
  function syncCards(){
    document.querySelectorAll("#policies .rcard").forEach(c=>c.setAttribute("aria-checked", c.dataset.k===active));
    const cb=document.getElementById("compareall"); if(cb) cb.checked = selected.length===DIALS.KEYS.length;
    setActive(active);
  }
  /** The map follows the reform card last picked (the cards are the page's one reform picker). */
  let syncUnits = ()=>{};
  function setMapScn(k){ if(!cpaths || mapScn===k) return; const was=mapScn; mapScn=k; document.getElementById("map-scn").value=k;
    if(was==="status" && mapUnit==="total") mapUnit="percent"; syncUnits(); scales(); drawMap(); }
  /** Show one of the two tables below the chart. */
  function simTab(id){ document.querySelectorAll("#simtabs [data-tab]").forEach(b=>{ const on=b.dataset.tab===id; b.setAttribute("aria-selected",on); document.getElementById(b.dataset.tab).hidden=!on; }); }
  /** Set every slider and value label of reform k to its settings (after a reset). */
  function syncDials(k){ allDials(k).forEach(d=>{ document.querySelectorAll(`#tab-policy input[data-r="${k}"][data-k="${d.k}"]`).forEach(i=>{ i.value=settings[k][d.k]; i.style.setProperty("--p", fillP(settings[k][d.k],d)); });
    document.querySelectorAll(`#tab-policy [data-v="${k}-${d.k}"]`).forEach(e=>e.textContent=d.show(settings[k][d.k]));
    if(d.extra) document.querySelectorAll(`#tab-policy [data-x="${k}-${d.k}"]`).forEach(e=>e.textContent=d.extra(settings[k][d.k])); }); }
  // Which dial each of the simulation's input names belongs to (design/export_scenarios.py, INPUT_WORDS).
  const DRIVER_DIAL = {"how much building responds to a lower cost":"response", "how much of the cut land prices absorb":"absorbed",
    "how fast homeowners build ADUs":"rate", "how fast builders use 2-6 unit lots":"rate", "how much uptake reaches in its first year":"first",
    "how many years uptake takes to build up":"fullby", "how many ADU permits are new housing units":"share_new", "soft costs":"soft"};
  const RESULT_NAME = {adu:"Reform 3's result", mid:"Reform 2's result", fee:"the fee reduction's result"};
  /** Draw "Adjust the assumptions": a tab per reform shown, our estimates for the one followed. */
  function drawAdjust(){
    document.getElementById("tabs").hidden = selected.length<2;
    document.getElementById("tabs").innerHTML = selected.map(k=>`<button style="--pc:var(${INFO[k].color})" aria-pressed="${k===active}" data-t="${k}">${INFO[k].name}</button>`).join("");
    document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>{ active=b.dataset.t; drawAdjust(); updateNumbers(false); });
    const box=document.getElementById("adjsliders"); box.style.setProperty("--pc",`var(${INFO[active].color})`);
    box.innerHTML = EST_DIALS(active).map(d=>dial(active,d,true)).join("");
    wireDials(box);
    // The input that moves the followed reform's result most across the model's runs (simulation.drivers): named under the
    // subtitle, in the simulation's words, and marked on its dial. Fixed by the model, so the dials leave it alone; inputs without a dial are named only.
    const sim=stateResults().simulation, top=sim && sim.drivers && sim.drivers[active] && sim.drivers[active][0], line=document.getElementById("adjdriver");
    const k = top && DRIVER_DIAL[top[0]], d = k && EST_DIALS(active).find(x=>x.k===k);
    line.innerHTML = top ? `<b>Moves ${RESULT_NAME[active]} most:</b> ${esc(top[0])}.` : "";
    line.hidden = !top;
    const sl = d && box.querySelector(`input[data-r="${active}"][data-k="${k}"]`);
    if(sl) sl.closest(".sl").querySelector("label > span").insertAdjacentHTML("beforeend", `<span class="badge"><b>Moves this result most</b></span>`);
  }
  /** Update every number the dials move: cards, headline, chart and the county table. */
  function updateNumbers(animate){
    for(const k of DIALS.KEYS){ const v=RV(k), t=v.total, model=stateResults().scenarios.find(x=>x.key===k);
      document.getElementById("pv-"+k).textContent = "+"+fmt0(r50(t.p50));
      document.getElementById("prr-"+k).innerHTML = `added units permitted,<br>${O}-${END}${v.group ? ` in ${METRO[metroSel].toLowerCase()}` : ""}`;
      document.getElementById("prg-"+k).textContent = v.group ? "no range for a group" : `range ${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))}`;
      // Only once the law sliders move: the challenge's own figure, for comparison.
      document.getElementById("pdef-"+k).textContent = atDefaults(k) ? "" : `The challenge's scenario: +${fmt0(r50(model.central))}`; }
    setActive(active);
    drawHeadline(); updateChart(animate); drawCountyInfo(); if(cpaths && mapScn!=="status"){ scales(); drawMap(); }
    updateMetroCards(); drawMetroTable();
  }

  // --- Chart and headline (from mockup v4's Explore) ---
  let W=720, Hh=420; const Mg={t:18,r:20,b:30,l:52}; let CH, xs;
  /** The chart is drawn at its box's own width (redesign): its text stays 13-14px on any screen. */
  function sizeChart(){ const box=document.getElementById("chartbox"), w=box && box.clientWidth;
    if(w){ W=Math.max(280,w); Hh=Math.round(Math.min(440,Math.max(280,W*0.56)));
      // Narrower than 280px the chart scales down, so its text grows to stay 13px on screen.
      box.style.setProperty("--chart-fs", (13*W/w).toFixed(1)+"px"); }
    d3.select("#chart").attr("viewBox",`0 0 ${W} ${Hh}`).attr("width",W).attr("height",Hh); }
  function buildChart(){
    sizeChart();
    const chart=d3.select("#chart"); chart.selectAll("*").remove();
    CH={chart, grid:chart.append("g"), xAxis:chart.append("g").attr("class","axis").attr("transform",`translate(0,${Hh-Mg.b})`), yAxis:chart.append("g").attr("class","axis").attr("transform",`translate(${Mg.l},0)`),
      base:chart.append("g"), bracket:chart.append("path"), bands:chart.append("g"), meds:chart.append("g"), zero:chart.append("line").attr("class","base"), anno:chart.append("g"), overlay:chart.append("g"), hover:chart.append("g").attr("pointer-events","none"), ytitle:chart.append("text").attr("transform",`translate(14,${(Hh-Mg.b+Mg.t)/2}) rotate(-90)`).attr("text-anchor","middle").attr("font-size",12).style("fill","var(--ink-2)"), top:null, key:null};
    const defs=chart.append("defs");
    defs.append("clipPath").attr("id","plotclip").append("rect").attr("x",Mg.l).attr("y",Mg.t).attr("width",W-Mg.l-Mg.r).attr("height",Hh-Mg.t-Mg.b);
    [CH.base, CH.bracket, CH.bands, CH.meds].forEach(g=>g.attr("clip-path","url(#plotclip)"));
    defs.append("pattern").attr("id","hatch").attr("patternUnits","userSpaceOnUse").attr("width",7).attr("height",7).attr("patternTransform","rotate(45)")
      .append("line").attr("x1",0).attr("y1",0).attr("x2",0).attr("y2",7).attr("stroke","var(--ink-2)").attr("stroke-width",1.4).attr("opacity",.45);
  }
  const bracketYears = () => d3.range(H).map(t=>({lo:d3.max(selected,k=>RV(k).years[t].p50), hi:d3.sum(selected,k=>RV(k).years[t].p50)}));
  /** Redraw the chart: added units a year for each reform shown (middle line and range), or total housing units with current law. */
  function updateChart(animate){
    const total = chartMode==="total", add = t => total ? baseFor(O+t) : 0, grp = metroSel!=="all";
    const key=selected.join(",")+"|"+showBracket+"|"+chartMode+"|"+fips+"|"+metroSel, keyChanged=key!==CH.key; CH.key=key;
    xs=d3.scaleLinear([O-1.4,END+0.3],[Mg.l,W-Mg.r]);
    CH.xAxis.call(d3.axisBottom(xs).tickValues(d3.range(O-1,END+1)).tickFormat(d3.format("d")));
    const brk = !total && selected.length>1 && showBracket, [blo,bhi]=M.stateBaseRange();
    const need = chartMode==="cum" ? Math.max(d3.max(selected,k=>RV(k).total.p90), brk ? d3.sum(bracketYears(),d=>d.hi) : 0) : total ? Math.max(grp ? 0 : bhi, d3.max(selected,k=>d3.max(RV(k).years,(d,t)=>d.p90+add(t)))) : d3.max([d3.max(selected,k=>d3.max(RV(k).years,d=>d.p90)), brk?d3.max(bracketYears(),d=>d.hi):0]);
    let rescale=false, bottom=0;
    // Total housing units: the reforms add a few percent to current law, so the axis spans only the lines' own range
    // (current law and each reform's low to high), not from zero; current law's wider range is clipped.
    const lastFor = () => grp ? d3.sum(M.COUNTY_IDS.filter(c=>st().counties[c] && inMetro(c)), c=>st().counties[c].permits[M.yi(O-1)]||0) : st().state_permits[M.yi(O-1)];
    if(total){ const vals=[lastFor(), ...M.fut().map(yy=>baseFor(yy)), ...(grp ? [] : ((st().baseline.national||{}).path||[]))];
      selected.forEach(k=>RV(k).years.forEach((d,t)=>vals.push(d.p10+add(t), d.p90+add(t))));
      const lo=d3.min(vals), hi=d3.max(vals), pad=(hi-lo)*0.15||hi*0.05; bottom=Math.max(0,lo-pad); CH.top=hi+pad; rescale=true; }
    else if(keyChanged||CH.top===null){ CH.top=Math.max(total?1000:300,need*1.2); rescale=true; }
    else if(need>CH.top*0.97){ CH.top=need*1.4; rescale=true; }
    else if(need<CH.top*0.3 && CH.top>300){ CH.top=Math.max(300,need*1.3); rescale=true; }
    const y=d3.scaleLinear([bottom,CH.top],[Hh-Mg.b,Mg.t]).nice();
    const T=s=>(animate||rescale)?s.transition().duration(animate?420:250).ease(d3.easeCubicOut):s.interrupt();
    T(CH.yAxis).call(d3.axisLeft(y).ticks(5).tickFormat(d3.format(",")));
    CH.grid.selectAll("line").data(y.ticks(5)).join("line").attr("class","gridline").attr("x1",Mg.l).attr("x2",W-Mg.r); T(CH.grid.selectAll("line")).attr("y1",y).attr("y2",y);
    CH.zero.attr("display", y.domain()[0]>0 ? "none" : null).attr("x1",xs(O-1)).attr("x2",xs(END+0.3)).attr("y1",y(0)).attr("y2",y(0));
    const last = lastFor();
    const cum = chartMode==="cum";
    const pts = k => { const v=RV(k), run={p10:0,p50:0,p90:0}; return [[O-1,{p10:total?last:0,p50:total?last:0,p90:total?last:0}],...M.fut().map((yy,i)=>{ if(cum){ ["p10","p50","p90"].forEach(q=>run[q]+=v.years[i][q]); return [yy,{...run}]; } return [yy,{p10:v.years[i].p10+add(i),p50:v.years[i].p50+add(i),p90:v.years[i].p90+add(i)}]; })]; };
    CH.y=y; CH.pts=pts;
    const area=(lo,hi)=>d3.area().curve(d3.curveMonotoneX).x(d=>xs(d[0])).y0(d=>y(d[1][lo])).y1(d=>y(d[1][hi]));
    CH.base.selectAll("*").remove();
    if(total){ if(!grp) CH.base.append("path").attr("fill","var(--data)").attr("opacity",.10).attr("d",d3.area().x(d=>xs(d)).y0(d=>y(M.stateBaseYear(d)[0])).y1(d=>y(Math.min(M.stateBaseYear(d)[1], CH.top)))(M.fut()));
      CH.base.append("path").attr("class","base").attr("d",d3.line()([[xs(O-1),y(last)],...M.fut().map(yy=>[xs(yy),y(baseFor(yy))])]));
      // Arizona uses its own baseline method (D-157); the national method's path is drawn dotted, as a check.
      const nat = grp ? null : st().baseline.national;
      if(nat) CH.base.append("path").attr("fill","none").attr("stroke","var(--data)").attr("stroke-width",1.6).attr("stroke-dasharray","2 4")
        .attr("d",d3.line()([[xs(O-1),y(last)],...M.fut().map((yy,i)=>[xs(yy),y(nat.path[i])])])); }
    T(CH.bands.selectAll("path").data(selected,k=>k).join("path").attr("fill",k=>`var(${INFO[k].color})`).attr("opacity",k=>k===active?0.22:0.13)).attr("d",k=>area("p10","p90")(pts(k)));
    T(CH.meds.selectAll("path").data(selected,k=>k).join("path").attr("fill","none").attr("stroke",k=>`var(${INFO[k].color})`).attr("stroke-width",k=>k===active?2.8:2)).attr("d",k=>d3.line().curve(d3.curveMonotoneX).x(d=>xs(d[0])).y(d=>y(d[1].p50))(pts(k)));
    CH.ytitle.text(cum ? "Added housing units, total since "+(O-1) : "Added housing units a year");
    CH.anno.selectAll("*").remove();
    CH.ghost = null;
    if(selected.length===1 && !total){ const k=selected[0], P=pts(k), L=P[P.length-1][1], col=`var(${INFO[k].color})`, dk=k+"|"+chartMode+"|"+metroSel;
      if(atDefaults(k)) DEFPTS[dk]=P;
      else if(DEFPTS[dk]){ const D=DEFPTS[dk], dl=D[D.length-1][1].p50;
        CH.anno.append("path").attr("fill","none").attr("stroke","var(--ink-2)").attr("stroke-width",1.5).attr("stroke-dasharray","4 4").attr("opacity",.8).attr("d",d3.line().curve(d3.curveMonotoneX).x(d=>xs(d[0])).y(d=>y(d[1].p50))(D));
        CH.ghost = `The challenge's scenario: +${fmt0(r50(dl))} (your settings ${L.p50>=dl?"+":"−"}${fmt0(r50(Math.abs(L.p50-dl)))})`; }
      CH.anno.append("circle").attr("cx",xs(END)).attr("cy",y(L.p50)).attr("r",4.5).attr("fill",col);
      const lab=CH.anno.append("text").attr("class","endlab").attr("x",xs(END)-8).attr("y",y(L.p90)-24).attr("text-anchor","end").attr("font-size",13).style("fill","var(--ink)");
      lab.append("tspan").attr("font-weight",700).text(`+${fmt0(r50(L.p50))}${cum?" in 5 years":" in "+END}`);
      lab.append("tspan").attr("x",xs(END)-8).attr("dy",15).style("fill","var(--ink-2)").attr("font-size",12).text(`80% range ${fmt0(r50(L.p10))} to ${fmt0(r50(L.p90))}`);
      if(CH.ghost){ lab.attr("y",y(L.p90)-39); lab.append("tspan").attr("x",xs(END)-8).attr("dy",15).style("fill","var(--ink-2)").attr("font-size",12).text(CH.ghost); }
      if(!cum){ const ys=RV(k).years.map(d=>d.p50), mx=d3.max(ys), t=ys.findIndex(v=>v>=mx*0.99);
        if(t>0 && t<ys.length-1){ const xx=xs(O+t);
          CH.anno.append("line").attr("x1",xx).attr("x2",xx).attr("y1",y(ys[t])+8).attr("y2",Hh-Mg.b).attr("stroke","var(--ink-2)").attr("stroke-dasharray","2 3").attr("opacity",.7);
          CH.anno.append("text").attr("x",xx+6).attr("y",Hh-Mg.b-10).attr("font-size",12).style("fill","var(--ink-2)").text(`Full uptake from ${O+t}`); } } }
    drawChartTable(pts);
    const run={lo:0,hi:0}, b=[[O-1,{lo:0,hi:0}],...M.fut().map((yy,i)=>{ const v=bracketYears()[i]; if(!cum) return [yy,v]; run.lo+=v.lo; run.hi+=v.hi; return [yy,{...run}]; })];
    CH.bracket.attr("fill","url(#hatch)").attr("stroke","var(--ink-2)").attr("stroke-dasharray","3 3").attr("stroke-width",1).attr("display",brk?null:"none");
    if(brk) T(CH.bracket).attr("d",d3.area().curve(d3.curveMonotoneX).x(d=>xs(d[0])).y0(d=>y(d[1].lo)).y1(d=>y(d[1].hi))(b));
    if(keyChanged) buildOverlay();
    CH.chart.attr("aria-label", `${cum?"Added housing units, running total since "+(O-1):"Added housing units a year"}, for each reform shown, with 80% ranges`);
    CH.ytitle.text(""); document.getElementById("chartylab").textContent = cum ? "Added housing units, total since "+(O-1) : total ? "Total housing units permitted a year" : "Added housing units a year";
    document.getElementById("chartlegend").innerHTML = (total?`<span><i style="border-top:2px dashed var(--ink-2);height:0;border-radius:0"></i>${grp ? `Current law, the ${METRO[metroSel].toLowerCase()}' counties` : `Current law${st().baseline.national?", Arizona's own forecast":""}, with its range`}</span>`+(!grp && st().baseline.national?`<span><i style="border-top:2px dotted var(--data);height:0;border-radius:0"></i>National method (check)</span>`:""):"")+(y.domain()[0]>0?`<span>Axis starts at ${fmt0(y.domain()[0])}, not zero</span>`:"")+selected.map(k=>`<span><i class="line" style="background:var(${INFO[k].color})"></i>${esc(label(k))}${total?" added":""}</span>`).join("")+
      (grp ? `<span>No range for a metro size: ranges are the state's</span>` : `<span><i style="background:var(--rule)"></i>Shaded: 80% range</span>`)+(CH.ghost?`<span><i style="border-top:2px dashed var(--ink-2);height:0;border-radius:0"></i>The challenge's scenario</span>`:"")+(brk?`<span><i style="border:1px dashed var(--ink-2)"></i>Package bracket</span>`:"");
  }
  const DEFPTS = {};
  function drawChartTable(pts){
    const el=document.getElementById("charttable"); if(!el) return; const cum=chartMode==="cum";
    el.innerHTML = `<div class="tablewrap"><table class="data"><thead><tr><th>Year</th>${selected.map(k=>`<th class="n">${esc(INFO[k].name)}${cum?", total":", a year"}</th><th class="n">80% range</th>`).join("")}</tr></thead><tbody>${M.fut().map((yy,i)=>`<tr><td>${yy}</td>${selected.map(k=>{ const d=pts(k)[i+1][1]; return `<td class="n">+${fmt0(r50(d.p50))}</td><td class="n">${fmt0(r50(d.p10))} to ${fmt0(r50(d.p90))}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  /** Hovering a year marks it with a thin line and a dot on each reform's line, and shows its numbers in a box beside
   *  that year (on whichever side has room), styled like the enlarged forecast chart's. */
  function buildOverlay(){
    const tip=document.getElementById("charttip"); tip.hidden=true; CH.hover.selectAll("*").remove();
    const show=d=>{ const t=d-O, cum=chartMode==="cum", tot=chartMode==="total"; CH.hover.selectAll("*").remove();
      let html;
      if(t<0) html=`<b>${d}</b><br>Before the reforms`;
      else {
        CH.hover.append("line").attr("x1",xs(d)).attr("x2",xs(d)).attr("y1",Mg.t).attr("y2",Hh-Mg.b).attr("stroke","var(--ink-2)").attr("stroke-width",1).attr("opacity",.5);
        selected.forEach(k=>{ const pt=CH.pts(k)[t+1][1]; CH.hover.append("circle").attr("cx",xs(d)).attr("cy",CH.y(pt.p50)).attr("r",4.5).attr("fill",`var(${INFO[k].color})`).attr("stroke","var(--surface)").attr("stroke-width",1.5); });
        const name=k=>`<span style="color:var(${INFO[k].color});font-weight:700">${esc(INFO[k].name)}</span>`;
        const val=k=>{ const pt=CH.pts(k)[t+1][1]; return {mid:fmt0(r50(pt.p50)), lo:fmt0(r50(pt.p10)), hi:fmt0(r50(pt.p90))}; };
        if(selected.length===1 && !tot){ const k=selected[0], v=RV(k), y1=v.years[t], c=v.years.slice(0,t+1).reduce((a,b)=>a+b.p50,0), m=val(k);
          html=`<b>${d}</b><br>${name(k)}: +${m.mid} ${cum?"since "+(O-1):"that year"}<br>80% range ${m.lo} to ${m.hi}<br>`+
            (cum ? `+${fmt0(r50(y1.p50))} that year` : `+${fmt0(r50(c))} since ${O-1}`)+`<br>${(y1.p50/baseFor(d)*100).toFixed(1)}% of what current law builds that year`; }
        else { const bb = !tot && selected.length>1 && showBracket ? (cum ? bracketYears().slice(0,t+1).reduce((a,b)=>({lo:a.lo+b.lo,hi:a.hi+b.hi}),{lo:0,hi:0}) : bracketYears()[t]) : null;
          html=`<b>${d}</b>${cum?" · total since "+(O-1):" · that year"}`+(tot?`<br>Current law ${fmt0(r50(baseFor(d)))}`:"")+
            selected.map(k=>{ const m=val(k); return `<br>${name(k)}: +${m.mid} (${m.lo} to ${m.hi})`; }).join("")+
            (bb?`<br>Package bracket: ${fmt0(r50(bb.lo))} to ${fmt0(r50(bb.hi))}`:""); } }
      tip.innerHTML=html; tip.hidden=false; CH.anno.selectAll(".endlab").attr("opacity",0);   // the box carries the same numbers
      // Beside the hovered year, on whichever side has room.
      const sb=CH.chart.node().getBoundingClientRect(), wrap=CH.chart.node().parentNode.getBoundingClientRect(), px=sb.left-wrap.left+xs(d)/W*sb.width;
      const right = px < sb.width*0.55; tip.style.left = right ? (px+14)+"px" : ""; tip.style.right = right ? "" : (wrap.width-px+14)+"px";
      tip.style.top = (sb.top-wrap.top+sb.height*0.08)+"px"; };
    CH.overlay.selectAll("rect").data(d3.range(O-1,END+1)).join("rect").attr("x",d=>xs(d-0.5)).attr("width",d=>xs(d+0.5)-xs(d-0.5)).attr("y",Mg.t).attr("height",Hh-Mg.t-Mg.b).attr("fill","transparent")
      .on("mousemove",(e,d)=>show(d)).on("mouseleave",()=>{ CH.hover.selectAll("*").remove(); tip.hidden=true; CH.anno.selectAll(".endlab").attr("opacity",1); });
  }
  /** The net public cost per added unit at these settings, after what the added units pay back in five years (E11). */
  /** The fee cut's cost per added unit as an 80% range (review M2): the simulation's 10th and 90th percentiles as multiples
   *  of the model's figure, applied to whatever the dials give. */
  const feeScale = () => { const ST = stateResults(), r = ST && ST.simulation && ST.simulation.fee_net_per_unit, f = ST && (ST.scenarios||[]).find(x=>x.key==="fee");
    return r && f && f.net_per_extra_home > 0 ? {r, base: f.net_per_extra_home} : null; };
  /** The fee cut's middle at these settings: the simulation's middle as a multiple of the model's figure, as the range is. */
  const feeMid = net => { const sc = feeScale(); return sc && net > 0 && sc.r.p50 != null ? net * sc.r.p50 / sc.base : net; };
  const feeRange = net => { const ST = stateResults(), r = ST && ST.simulation && ST.simulation.fee_net_per_unit, f = ST && (ST.scenarios||[]).find(x=>x.key==="fee");
    if(!r || !f || !(f.net_per_extra_home > 0) || !(net > 0)) return "";
    return ` (80% range ${mil(net * r.p10 / f.net_per_extra_home)} to ${mil(net * r.p90 / f.net_per_extra_home)})`; };
  /** Money as Home shows it (pages.js mil): millions with two decimals from a million up, else to the thousand. */
  const mil = v => v>=1e6 ? "$"+(v/1e6).toFixed(2)+" million" : "$"+fmt0(Math.round(v/1000)*1000);
  const netLine = m => !m || m.net_per_extra_home==null ? "" : m.net_per_extra_home>0
    ? ` · gives $${fmt0(Math.round(m.saving/100)*100)} to every new unit, most of which would be built anyway; about ${mil(feeMid(m.net_per_extra_home))} of city fees forgone per added unit${feeRange(m.net_per_extra_home)}`
    : ` · pays the public back about $${fmt0(Math.round(-m.net_per_extra_home/100)*100)} per added unit`;
  function drawHeadline(){
    const base=M.stateBaseLevel(), [lo,hi]=M.stateBaseRange(), money=v=>(v<0?"−$":"$")+fmt0(Math.abs(v));
    const grp = metroSel!=="all";
    const a=RV(active).total.p50/H;
    const context = grp ? (()=>{ const gb=d3.mean(M.fut(), yy=>baseFor(yy));
        return `Under current law the ${METRO[metroSel].toLowerCase()} of ${esc(st().name)} (${esc(M.COUNTY_IDS.filter(c=>st().counties[c] && inMetro(c)).map(c=>st().counties[c].name).join(", "))}) permit about <b>${fmt0(r50(gb))}</b> housing units a year in ${O}-${END}, of the state's ${fmt0(r50(base))}. ${esc(inline(active))} adds about <b>${fmt0(r50(a))}</b> a year there (<b>+${gb>0?(a/gb*100).toFixed(1):"–"}%</b>). Ranges and the public's cost are the state's.`; })()
      : `Under current law ${esc(st().name)} permits about <b>${fmt0(r50(base))}</b> housing units a year in ${O}-${END} (range ${fmt0(r50(lo))} to ${fmt0(r50(hi))}). ${esc(M.recordNote())} ${esc(inline(active))} adds about <b>${fmt0(r50(a))}</b> a year (<b>+${(a/base*100).toFixed(1)}%</b>).`;
    const facts = k => { const v=RV(k), t=v.total, S0=RES[k].total;
      return grp ? `in ${METRO[metroSel].toLowerCase()}, ${Math.round(S0.p50>0?t.p50/S0.p50*100:0)}% of ${esc(st().name)}'s +${fmt0(r50(S0.p50))} (range ${fmt0(r50(S0.p10))} to ${fmt0(r50(S0.p90))})` : `range ${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))}${netLine(RES[k].money)}`; };
    const others = selected.filter(k=>k!==active);
    document.getElementById("headline").innerHTML = `<div class="fig"><div class="t-display num">+${fmt0(r50(RV(active).total.p50))}</div><p class="label">Added units permitted, ${grp ? METRO[metroSel]+" of "+esc(st().name) : esc(st().name)}, ${O}-${END}</p></div>
      <div><h3 class="t-title name">${esc(label(active))}</h3><p class="facts">${facts(active).replace(/^ · /,"")}</p>
      ${others.map(k=>`<p class="facts"><b style="color:var(--${INFO[k].tok}-ink)">${esc(label(k))}: +${fmt0(r50(RV(k).total.p50))}</b> · ${facts(k).replace(/^ · /,"")}</p>`).join("")}
      <p class="context">${context}</p></div>`;
    const brk=selected.length>1 && showBracket && chartMode!=="total", bb=document.getElementById("bracketbox");
    document.getElementById("bracketctl").classList.toggle("hidden", selected.length<2 || chartMode==="total");
    if(brk){ const l=d3.max(selected,k=>RV(k).total.p50), h=d3.sum(selected,k=>RV(k).total.p50);
      bb.innerHTML = `<div class="bracket-box"><b>Package bracket (rough, not an estimate):</b> a package of these ${selected.length} reforms would likely add somewhere between <b>${fmt0(r50(l))}</b> (the largest single reform) and <b>${fmt0(r50(h))}</b> (their sum, which ignores competition between them) over ${O}-${END}.</div>`; }
    else bb.innerHTML="";
  }
  /** Load the reforms for the state shown: settings at the challenge's scenario, cards, dials and chart. */
  function loadReforms(){
    // S1: the map shows each reform county by county for every state; the reform cards and chart, which compare the
    // reforms and rank them, show only where the state's own housing laws are in the model.
    const ST=stateResults(), show = !!ST && verdicts(); ["reforms-chart","reforms-head"].forEach(id=>document.getElementById(id).classList.toggle("hidden", !show)); RES={};
    // A national-data state keeps the reform column, so the state step looks the same as Arizona's, with the cards greyed: not analysed.
    const na = !!ST && !show;
    document.getElementById("reforms").classList.toggle("hidden", !show && !na);
    document.getElementById("reforms").classList.toggle("na", na); document.getElementById("setup").classList.toggle("na", na);
    // Without the reform cards the steps are two: the state, then its map. The tabs offer metro sizes only with reforms.
    document.getElementById("step3n").textContent = show || na ? "3" : "2";
    document.getElementById("step3h").textContent = show ? "See where it adds units, and change our assumptions" : "See the forecast, county by county";
    document.getElementById("simtabs").classList.toggle("hidden", !show); if(!show) simTab("countyinfo");
    const nat = document.getElementById("reforms-national");
    nat.classList.toggle("hidden", show || !ST);
    if(ST && !show) nat.innerHTML = `<div class="card"><div class="kicker">Reform results</div><p style="margin:6px 0 0">The reform cards and which reform leads are shown only where the state's own housing laws are in the model: today, Arizona. For ${esc(st().name)}, the map above shows each reform county by county from <b>national data only</b>, without the state's housing laws.</p></div>`;
    if(!ST) return;
    defaultsNow = DIALS.defaults(ST, A_()); settings = JSON.parse(JSON.stringify(defaultsNow));
    DIALS.KEYS.forEach(compute); if(!selected.includes(active)) active=selected[0];
    // National-data states carry the same tag as the five-year card, beside this section's heading.
    document.getElementById("reforms-tag").innerHTML = kind(st().fips)==="rough" ? `<span style="display:inline-block;vertical-align:middle;margin-left:8px;font-family:var(--sans);font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;padding:3px 8px;border-radius:4px;background:rgba(44,123,182,.12);color:#2c6fa3">Forecast, national data</span>` : "";
    drawCards(); drawAdjust(); buildChart(); CH.key=null; updateNumbers(false);   // the chart's box is visible now: draw it at its width
    if(na){ document.querySelectorAll("#policies .rcard").forEach(c=>{ c.setAttribute("aria-checked","false"); c.disabled=true; }); }
  }

  // --- Layout ---
  /** Write the tab's page structure (state picker, state bar, year buttons, map, this-year panel, county table). */
  function shell(){
    // Arizona first, highlighted; every other state runs from national data only.
    const opt = s => `<option value="${s.fips}"${READY.has(s.fips)?' style="background:color-mix(in srgb, var(--accent) 14%, var(--surface));font-weight:600"':""}>${s.name}${READY.has(s.fips)?" · state and local data":ROUGH[s.fips]?" · national data":""}</option>`;
    const stateOpts = `<optgroup label="State and local data">${US_LIST.filter(s=>shade(s.fips)==="ready").map(opt).join("")}</optgroup>`+
      `<optgroup label="National data">${US_LIST.filter(s=>!READY.has(s.fips)).map(opt).join("")}</optgroup>`;
    document.getElementById("tab-policy").innerHTML = `
<section class="intro wrap" id="ex-national">
  <p class="kick">Simulator</p>
  <h1 class="t-display">Price a reform for any state, down to the county</h1>
  <div class="intro-side"><p class="lead">Three steps: choose a state, choose a reform, then see where it adds housing units and change our assumptions.</p>
    <p class="meta"><span class="credit">Inspired by Terner Labs' <a href="https://housing-policy-simulator-viz.ternerlabs.org/sandiego/baseline/status_quo/total_count/" target="_blank" rel="noopener">Housing Policy Simulator</a></span><a class="ghostlink" href="#audit/terner">How HousingCast differs</a></p></div>
</section>
<section class="setup" id="setup" aria-labelledby="setup-h">
  <div class="wrap">
    <div class="setup-head"><h2 class="t-title" id="setup-h">Your analysis</h2><p>These two choices decide what every map, chart and table below shows.</p></div>
    <div class="setup-grid">
      <div>
        <div class="step"><span class="n">1</span><h3>Choose a state</h3></div>
        <label class="select-big"><span class="sr">State</span><select id="ex-state">${stateOpts}</select></label>
        <p class="statebrief" id="ex-statebrief"></p>
        <details class="usmap-d" id="ex-usdetails" open><summary>All states on a map</summary>
          <div id="ex-natstrip" class="hidden"></div>
          <div id="ex-natfull"><figure class="usmap" style="margin-inline:0"><svg id="ex-usmap" viewBox="0 0 975 610" role="group" aria-label="United States map; states with their housing laws in the model are highlighted; click one to explore it"></svg><figcaption class="keys" id="ex-uslegend"></figcaption></figure></div></details>
        <div class="state-actions"><button class="btn seestate" type="button" data-scroll-xbar id="seestate">See Arizona ↓</button>
          <button type="button" class="linkbtn" id="aboutstate" aria-expanded="false" aria-controls="stateinfo-box">About Arizona's model</button></div>
        <div class="stateinfo" id="stateinfo-box" hidden><div id="ex-stateinfo" aria-live="polite"></div></div>
      </div>
      <div id="reforms" class="hidden">
        <div class="step" id="xbar"><span class="n">2</span><h3>Choose a reform <span id="reforms-tag"></span></h3></div>
        <p class="picker-hint">Each starts at the challenge's scenario. Pick one to show it in every map, chart and table below; open "Adjust" below to change what the law does.</p>
        <p class="picker-hint na-hint">Challenge reforms not analyzed for this state: they need its own housing laws, which the model has today only for Arizona.</p>
        <div class="picker" id="policies" role="radiogroup" aria-label="Reform"></div>
        <label class="compare"><input type="checkbox" id="compareall"><span><b>Compare all three on the chart.</b> They are never added together: the reforms compete for the same lots, builders and lenders, so adding them would count some units twice. With two or more shown, the chart shows a rough <b>package bracket</b> instead.</span></label>
      </div>
    </div>
    <details class="adjust-law" id="adjustlaw"><summary><span class="dot"></span><span id="adjustlaw-sum"></span></summary>
      <div class="inner"><p class="caption" style="margin:0 0 var(--s4)">The numbers use the model's own formulas: at the challenge's settings they match the Research tab exactly.</p><div class="sliders" id="lawsliders"></div>
      <div style="margin-top:var(--s2)"><button type="button" class="btn ghost-light" id="resetlaw">Reset to the challenge's scenario</button></div></div></details>
  </div>
</section>
<div class="showing" role="status" aria-live="polite">
  <div class="wrap">
    <span class="label">Showing</span>
    <span class="val"><span class="state" id="show-state"></span><span class="sep s1">·</span><span class="dot"></span><span class="rn" id="show-rn"></span></span>
    <a class="change" href="#setup" data-to-setup>Change<span class="long"> the state or reform</span> ↑</a>
  </div>
</div>
<div id="ex-other" class="hidden wrap"></div>
<div id="ex-state-page">
  <section id="reforms-national" class="hidden wrap"></section>
  <section class="results wrap" id="results" aria-labelledby="step3h">
    <div class="step"><span class="n" id="step3n">3</span><h2 id="step3h">See where it adds units, and change our assumptions</h2></div>
    <div class="headline hidden" id="reforms-head"><div id="headline"></div></div>
    <article class="panel" aria-labelledby="map-h">
      <div class="panel-head"><h3 class="t-title-lg" id="map-h">Where it adds housing units</h3><span class="tag" data-showing></span></div>
      <div class="toolbar">
        <div class="ctl wide"><span class="label">Map view</span><span class="seg reform" role="group" aria-label="Map view" id="map-unit"><button data-u="total" aria-pressed="false">Total</button><button data-u="net" aria-pressed="false">Net</button><button data-u="percent" aria-pressed="true" title="Housing units permitted under the reform against the baseline (each county's average of its last three Census years, held steady), as a percent">Change vs. baseline</button><button data-u="pencil" aria-pressed="false" title="What the typical project leaves (or falls short) per unit, for the chosen reform">Does it pencil?</button><button data-u="gap" aria-pressed="false" title="How much per unit the typical project is short of paying for itself">Gap to break-even</button><button data-u="why" aria-pressed="false" title="What holds new housing back in each county: the law, the fees or the economics">Drivers</button><button data-u="status" aria-pressed="false" title="The map under current law, with no reform">Status quo</button></span>
          <button type="button" class="methodbtn" id="methodbtn" aria-expanded="false" aria-controls="method"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.88 4.70 L10.45 2.12 L13.55 2.12 L14.12 4.70 L15.66 5.34 L17.89 3.92 L20.08 6.11 L18.66 8.34 L19.30 9.88 L21.88 10.45 L21.88 13.55 L19.30 14.12 L18.66 15.66 L20.08 17.89 L17.89 20.08 L15.66 18.66 L14.12 19.30 L13.55 21.88 L10.45 21.88 L9.88 19.30 L8.34 18.66 L6.11 20.08 L3.92 17.89 L5.34 15.66 L4.70 14.12 L2.12 13.55 L2.12 10.45 L4.70 9.88 L5.34 8.34 L3.92 6.11 L6.11 3.92 L8.34 5.34Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>How this forecast is made</button></div>
        <div class="ctl">${metroSeg("metro-seg")}</div>
        <div class="ctl"><span class="label">Years</span><span class="seg" role="group" aria-label="Year shown" id="yearbtns"></span></div>
        <select id="map-scn" hidden aria-hidden="true"><option value="status">Status quo</option><option value="adu">ADUs</option><option value="mid">2 to 6 units per lot</option><option value="fee">Development fee reduction</option></select>
      </div>
      <div class="method" id="method" hidden><p id="ex-originnote"></p><p id="mapsource">Sources: Census Building Permits Survey; American Community Survey; Survey of Construction; FHFA land prices; Home Mortgage Disclosure Act records. <a href="#research/how">How we calculated these numbers</a> · <a href="#research/outliers">How we handled outliers</a> · <a href="#research/app-notebooks">Where each assumption comes from</a> · <a href="#" class="histlink" aria-controls="history">How well does this baseline forecast?</a></p></div>
      <div class="map-grid">
        <div class="map-main">
          <div class="maptitle-row"><h4 class="t-title" id="maptitle"></h4></div>
          <div class="legend" id="maplegend"></div>
          <figure class="azmap"><svg id="azmap" viewBox="0 0 520 560" role="group" aria-label="State map: counties shaded by the view chosen above"></svg><div class="maptip" id="maptip"></div></figure>
          <p class="typical" id="maptypical"></p>
        </div>
        <aside class="side ty" id="thisyear" aria-live="polite"></aside>
      </div>
    </article>
    <div class="card hidden" id="history" style="margin-bottom:var(--s6);scroll-margin-top:150px"></div>
    <div class="card hidden" id="allsources" style="margin-bottom:var(--s6);scroll-margin-top:150px"></div>
    <div id="reforms-chart" class="hidden">
      <article class="panel" aria-labelledby="chart-h">
        <div class="panel-head"><h3 class="t-title-lg" id="chart-h">How it builds up, year by year</h3><span class="tag" data-showing></span></div>
        <div class="chart-grid">
          <div><p class="caption chart-ylab" id="chartylab"></p><div class="chartbox chartwrap" id="chartbox"><svg id="chart" role="img" aria-label="Added units permitted per year for each reform shown, with ranges"></svg><div class="zoomtip" id="charttip" aria-live="polite" hidden></div></div>
            <div class="bracket" id="bracketbox"></div><label class="check" id="bracketctl"><input type="checkbox" id="bracket" checked> Show package bracket</label></div>
          <div class="chart-side">
            <div class="ctl stack"><span class="label">Chart shows</span><span class="seg" role="group" aria-label="Chart shows" id="chartmode"><button data-cm="added" aria-pressed="true">1 year</button><button data-cm="cum" aria-pressed="false">5-year total</button></span></div>
            <div class="keys" id="chartlegend"></div>
            <div class="limits"><b>What this can't tell you:</b> which lots get built on; effects beyond five years; the effect of a package of reforms (the bracket is rough, not an estimate); how many permitted units are finished.</div>
            <details class="more"><summary>Show as table</summary><div class="body" id="charttable"></div></details>
          </div>
        </div>
      </article>
      <article class="panel" aria-labelledby="adj-h">
        <div class="panel-head"><div><h3 class="t-title-lg" id="adj-h">Adjust the assumptions</h3><p>Our estimates, each within the range the evidence supports</p></div><span class="tag" data-showing></span></div>
        <p class="driver" id="adjdriver" title="Across the model's 10,000 runs, the input whose value moves this result most."></p>
        <div class="seg reform" role="group" aria-label="Reform followed" id="tabs" style="margin-bottom:var(--s4)"></div>
        <div class="sliders" id="adjsliders"></div>
        <div style="margin-top:var(--s5)"><button type="button" class="btn" id="resetadj">Reset to our estimate</button></div>
      </article>
    </div>
    <article class="panel" aria-labelledby="tbl-h">
      <div class="panel-head"><h3 class="t-title-lg" id="tbl-h">County by county</h3><span class="tag neutral">All 3 reforms, side by side</span></div>
      <div class="tabs" role="tablist" id="simtabs"><button role="tab" aria-selected="true" data-tab="countyinfo">By county</button><button role="tab" aria-selected="false" data-tab="metrotable">By metro size</button></div>
      <div id="countyinfo"></div>
      <div id="metrotable" hidden></div>
    </article>
  </section>
</div>`;
  }

  // --- Values for counties, by policy scenario and unit (cities are used in the ADU dial, not drawn) ---
  const SCN_NAME = {status:"Status quo", adu:"Reform 3 (ADUs)", mid:"Reform 2 (2 to 6 units per lot)", fee:"Reform 1 (development fee reduction)"};
  /** County c in year y: housing units permitted under current law, added units permitted by the map's reform, and single-family homes. */
  function countyVals(c,y){
    if(y===FIVE){ const v=M.fut().map(yy=>countyVals(c,yy)); const sum=k=>d3.sum(v,x=>x[k]); return {base:sum("base"), added:sum("added"), total:sum("total"), sf:st().counties[c].sf_homes}; }
    const C=st().counties[c], f=st().fips+c, S=stateResults(), mc=S&&S.counties[f], t=y-O, inF=t>=0;
    const base = !inF ? C.permits[M.yi(y)] : (mc && mc.path && mc.path[t]!=null ? mc.path[t] : M.baselineYear(c,y));
    const r = mapScn!=="status" && RES[mapScn] ? RES[mapScn].countyYears[f] : null;
    const added = inF && r ? r[t] : 0;
    return {base, added, total: base+added, sf: C.sf_homes};
  }
  /** The value shaded for county c in year y: per 1,000 single-family homes (Total, Net) or percent of current law (Percent). */
  // Small counties are evaluated by their Census permits in 2025, the last Census year.
  const RECENT = [LAST_HIST];
  /** County c's Census permits in 2025. */
  const recentAvg = c => d3.mean(RECENT, y=>st().counties[c].permits[M.yi(y)]);
  // Below this many housing units permitted in 2025, a county's percentages swing too much to mean much (La Paz: 62,
  // so +50 units reads as +80%); in Percent and Change they are hatched, kept out of the colour scale,
  // and shown by their counts in the hover box.
  const SMALL = 100;
  const isSmall = c => mapUnit==="percent" && recentAvg(c) < SMALL;

  // --- Where the reform works, and why not elsewhere: the model's typical projects, by county ---
  // These views are today's costs and values (not a forecast year), at the reform's dials as set below.
  const ECON = new Set(["pencil","why","gap"]);
  const money = v => (v<0?"−$":"$")+fmt0(Math.abs(Math.round(v/100)*100));
  /** County c's typical project under the map's reform: margin per unit, its value and pieces, and the share of single-family lots the reform newly reaches. */
  function econ(c){
    const k=mapScn, S=stateResults(), mc=S && S.counties[st().fips+c];
    if(!mc || k==="status" || !settings[k]) return null;
    const s=settings[k], A=A_();
    if(k==="adu"){ const r=DIALS.room(mc.adu, s.soft, s.size/A.adu_size_square_feet.value);
      return {room:r, p:mc.adu, what:"ADU", share: mc.single_family ? DIALS.aduEligible(S, mc, s.cities_over)/mc.single_family : 0}; }
    if(k==="mid"){ let best=null, bh=null;
      for(const [h,p] of Object.entries(mc.sizes||{})){ if(+h>s.perlot) continue; const r=DIALS.room(p, s.soft); if(r!=null && (best==null || r>best)){ best=r; bh=h; } }
      return {room:best, p: bh ? mc.sizes[bh] : null, what: bh ? `${bh}-unit building (per unit)` : "2-6 unit building", share: mc.single_family ? mc.eligible_mid*s.reach/mc.single_family : 0}; }
    const H=mc.house; if(!H || H.value==null) return {room:null};
    const before = H.value-H.land-H.construction-H["soft costs"];
    return {room: before - s.fee*(1-DIALS.feeCut(stateResults(), s)), without: before - s.fee, p:H, what:"new house", share:1};
  }
  /** What stands in the way in county c, the law or the economics, from two tests:
      the law: does current state law block it on most single-family lots (the reform newly reaches half or more)?
      the economics: does the typical project pay for itself (room >= 0)?
      For the fee reduction, the law in question is the fee itself: does the project pay with today's fees, only with the cut, or not even then? */
  function whyCat(c){
    const e=econ(c); if(!e || e.room==null) return "na";
    if(mapScn==="fee") return e.without>=0 ? "neither" : e.room>=0 ? "fees" : "econ";
    const blocked = e.share >= 0.5, pays = e.room >= 0;
    return blocked ? (pays ? "law" : "both") : (pays ? "neither" : "econ");
  }
  const WHY = {law:["The law: state law does not yet require cities to allow it on most lots, and the typical project would pay","#2c7bb6"],
    fees:["The fees: the typical house pays only with the fee reduction","#3a9e8f"],
    both:["Both: not yet required on most lots, and the typical project would not pay","#a58cc4"],
    econ:["The economics: state law already requires it on most lots, but the typical project does not pay","#e0937a"],
    neither:["Neither: required on most lots and pays; the limit is elsewhere (owners' interest, financing, or the rules below)","#c9c4b8"],
    na:["Not enough data","url(#na-hatch)"]};
  // Other rules that can stand between a reform and new housing, which the model does not test.
  const OTHER_RULES = {
    adu: ["parking minimums for the ADU", "city fees on ADUs (not in the ADU's margin, which is before fees)", "owner-occupancy and size or setback rules beyond state law", "HOA covenants", "permitting time"],
    mid: ["parking minimums", "city fees (not in the building's margin, which is before fees)", "height, lot coverage and setback limits", "transit-oriented density limits", "design review and permitting time"],
    fee: ["parking minimums", "zoning that limits what can be built", "design review and permitting time"]};
  // The full key, the same in every view; categories a reform cannot have are shown faded.
  const WHY_ALL = ["econ","fees","law","both","neither","na"];
  const WHY_FOR = () => mapScn==="fee" ? ["fees","econ","neither","na"] : ["law","both","econ","neither","na"];
  /** The legend's words for category k: the fee cut's are about the cut itself. */
  const whyLabel = k => mapScn!=="fee" ? WHY[k][0] : ({econ:"The economics: short even with the fee reduction", neither:"Neither: pays with today's fees"})[k] || WHY[k][0];
  // --- Metro size (D-166): a filter over counties, from the USDA's 2023 Rural-Urban Continuum Codes. ---
  // The state's numbers, ranges and brief stay statewide; the selected group's part of them is shown beside
  // them, and the map greys out the other counties.
  const METRO_TIP = {large:"Counties in metro areas of 1 million people or more (USDA's 2023 Rural-Urban Continuum Codes)",
    smaller:"Counties in metro areas under 1 million people", rural:"Counties outside any metro area"};
  /** County c's metro-size group, from the model's results ("large", "smaller", "rural"), or null. */
  const metroOf = c => { const S=stateResults(), mc=S && S.counties[st().fips+c]; return mc ? mc.metro : null; };
  /** Whether county c is in the selected group (every county when the filter is off). */
  const inMetro = c => metroSel==="all" || metroOf(c)===metroSel;
  /** Whether any county of the state shown is in group g. */
  const metroHas = g => M.COUNTY_IDS.some(c=>metroOf(c)===g);
  /** The selected group's share of reform k's added units over five years, as the dials set them (of every county's). */
  function metroShare(k){ if(!RES[k]) return null; const ids=M.COUNTY_IDS.filter(c=>st().counties[c]), v=c=>RES[k].counties[st().fips+c]||0, tot=d3.sum(ids,v);
    return tot>0 ? d3.sum(ids.filter(inMetro),v)/tot : null; }
  /** The county among ids whose typical project is their typical one under the map's reform: the middle county
      weighted by the lots the reform newly allows (by current-law units for the fee reduction), as on the Home cards. */
  function typicalCounty(ids){
    const S=stateResults(); if(!S || mapScn==="status") return null;
    const rows = ids.map(c=>{ const e=econ(c), mc=S.counties[st().fips+c]; if(!e || e.room==null || !mc) return null;
      return {c, room:e.room, w: mapScn==="fee" ? countyVals(c,FIVE).base : e.share*(mc.single_family||0)}; }).filter(r=>r && r.w>0).sort((a,b)=>a.room-b.room);
    const tot=d3.sum(rows,r=>r.w); let run=0;
    for(const r of rows){ run+=r.w; if(run>=tot/2) return {...r, weight:r.w/tot}; }
    return null; }
  /** The metro-size buttons; two sets (the bar and above the reform cards) share one state. */
  const metroSeg = id => `<span class="label">Metro size</span><span class="seg" role="group" aria-label="Metro size" id="${id}">${[["all","All counties"],["large","Large metros"],["smaller","Smaller metros"],["rural","Rural"]].map(([g,n])=>`<button data-m="${g}" aria-pressed="${g===metroSel}">${n}</button>`).join("")}</span>`;
  /** Press the selected group's buttons; grey out a group the state has no county in. */
  function syncMetro(){ document.querySelectorAll("#tab-policy [data-m]").forEach(b=>{ const g=b.dataset.m, off = g!=="all" && !metroHas(g);
    b.disabled=off; b.title = off ? "No county in this state is in this group" : (METRO_TIP[g]||""); if(b.tagName==="BUTTON") b.setAttribute("aria-pressed", g===metroSel); });
    document.querySelectorAll("#metrotable tr[data-m]").forEach(r=>r.classList.toggle("on", r.dataset.m===metroSel)); }
  /** Select group g (or "all") everywhere it shows. */
  function setMetro(g){ if(g!=="all" && !metroHas(g)) return; metroSel=g; if(selCounty && !inMetro(selCounty)) selCounty=null;
    syncMetro(); drawMap(); drawCountyInfo(); if(stateResults() && DIALS.KEYS.every(k=>RES[k])) updateNumbers(true); }
  /** Each reform card's line for the selected group: its part of the card's middle. */
  function updateMetroCards(){ for(const k of DIALS.KEYS){ const el=document.getElementById("pm-"+k); if(!el) continue;
    const sh = metroSel==="all" ? null : metroShare(k);
    const T0=RES[k] && RES[k].total;
    el.textContent = sh==null || !T0 ? "" : `${Math.round(sh*100)}% of ${st().name}'s +${fmt0(r50(T0.p50))} (range ${fmt0(r50(T0.p10))} to ${fmt0(r50(T0.p90))})`; } }
  /** The Simulator's Table 11: each group's share of current-law units and of each reform's added units as the
      dials set them, and the typical projects at our estimates (the model's metro_size rows). A row selects its group. */
  function drawMetroTable(){
    const el=document.getElementById("metrotable"), S=stateResults(); if(!el) return;
    const rows=(S && S.metro_size)||[]; if(!rows.length || !DIALS.KEYS.every(k=>RES[k])){ el.innerHTML=""; return; }
    const ids=M.COUNTY_IDS.filter(c=>st().counties[c]);
    const share=(k,g)=>{ const v=c=>RES[k].counties[st().fips+c]||0, tot=d3.sum(ids,v); return tot>0 ? Math.round(100*d3.sum(ids.filter(c=>metroOf(c)===g),v)/tot)+"%" : "–"; };
    const names=g=>{ const n=ids.filter(c=>metroOf(c)===g).sort((a,b)=>M.baseLevel(b)-M.baseLevel(a)).map(c=>st().counties[c].name); return n.length>5 ? `${n.length} counties` : n.join(", "); };
    el.innerHTML = `<p class="sub">Where each reform adds units, as set above, and whether the typical project pays. Click a row to show that group on the map.</p>
      <p class="scrollhint">Scroll sideways for every column →</p><div class="tablewrap flush"><table class="data metrotab"><thead><tr><th>Metro size</th><th>Counties</th><th class="n">Units permitted today</th>${DIALS.KEYS.map(k=>`<th class="n" style="--c:var(--${INFO[k].tok});--c-ink:var(--${INFO[k].tok}-ink)"><span class="rk">Reform ${INFO[k].n}</span><span class="ru">added units</span></th>`).join("")}<th class="n">Typical 2-6 unit building</th><th class="n">Typical ADU</th></tr></thead><tbody>
      ${rows.map(r=>`<tr data-m="${r.group}" tabindex="0" style="cursor:pointer"><td><b>${METRO[r.group]}</b></td><td>${esc(names(r.group))}</td><td class="n">${Math.round(r.units_share*100)}%</td>${DIALS.KEYS.map(k=>`<td class="n">${share(k,r.group)}</td>`).join("")}<td class="n">${r.mid_typical==null?"–":roomWords(r.mid_typical)}</td><td class="n">${r.adu_typical==null?"–":roomWords(r.adu_typical)}</td></tr>`).join("")}</tbody></table></div>
      <p class="foot">Shares of every county's total. Typical: the middle county of the group, weighted by the lots the reform newly allows, at our estimates (the sliders do not move these two columns). Metro size: USDA's 2023 Rural-Urban Continuum Codes.</p>`;
    syncMetro(); }

  function countyYear(c,y){
    if(mapUnit==="pencil"){ const e=econ(c); return e && e.room!=null ? e.room : NaN; }
    if(mapUnit==="gap"){ const e=econ(c); return e && e.room!=null ? Math.max(0, -e.room) : NaN; }
    const v=countyVals(c,y);
    if(mapUnit==="percent") return v.base>0 ? v.added/v.base*100 : 0;
    return v.sf ? (mapUnit==="net" ? v.added : v.total)/v.sf*1000 : 0; }

  // --- State map ---
  let azmap, cpaths, CSCALE, EVENTS, centroid;
  const cid = f => String(f.id).slice(2);
  /** Draw the state's map: counties shaded by the chosen measure, with their names. */
  function buildMap(){
    const D=st(), geo = topojson.feature(D.topology, D.topology.objects.counties);
    const proj = d3.geoMercator().fitSize([520,560], geo), path = d3.geoPath(proj);
    azmap = d3.select("#azmap"); azmap.selectAll("*").remove();
    const pat = azmap.append("defs").append("pattern").attr("id","small-hatch").attr("patternUnits","userSpaceOnUse").attr("width",6).attr("height",6).attr("patternTransform","rotate(45)");
    pat.append("rect").attr("width",6).attr("height",6).attr("fill","var(--surface)");
    pat.append("line").attr("x1",0).attr("y1",0).attr("x2",0).attr("y2",6).attr("stroke","var(--ink-2)").attr("stroke-width",1.5).attr("opacity",.45);
    // Drivers: "not enough data" is cross-hatched, so it is not mistaken for the small counties' single hatch.
    const na = azmap.select("defs").append("pattern").attr("id","na-hatch").attr("patternUnits","userSpaceOnUse").attr("width",6).attr("height",6);
    na.append("rect").attr("width",6).attr("height",6).attr("fill","var(--surface)");
    na.append("path").attr("d","M0,0L6,6M6,0L0,6").attr("stroke","var(--ink-2)").attr("stroke-width",1).attr("opacity",.5);
    // A fine edge around the state: a copy of the counties under the fills, stroked (only its outer half shows).
    azmap.append("g").attr("class","outline").selectAll("path").data(geo.features).join("path").attr("d",path);
    cpaths = azmap.append("g").selectAll("path").data(geo.features).join("path")
      .attr("class","county").attr("d",path).attr("tabindex",0).attr("role","button").attr("aria-label",d=>`${(D.counties[cid(d)]||{name:"?"}).name} County`)
      .on("click",(e,d)=>toggleCounty(cid(d))).on("keydown",(e,d)=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); toggleCounty(cid(d)); } })
      .on("mousemove",(e,d)=>tip(e, countyTip(cid(d)))).on("mouseleave",hideTip);
    centroid = Object.fromEntries(geo.features.map(f=>[cid(f), path.centroid(f)]));
    const big = new Set(M.COUNTY_IDS.slice(0, D.abbr==="AZ"?15:12));
    azmap.append("g").selectAll("text").data(geo.features.filter(f=>big.has(cid(f)))).join("text").attr("class","clabel")
      .attr("transform",d=>`translate(${centroid[cid(d)][0]},${centroid[cid(d)][1]})`).attr("text-anchor","middle").attr("pointer-events","none").text(d=>(D.counties[cid(d)]||{}).name);
    const eventYear = e => { const d=new Date(e.date+"T00:00:00"); return d.getFullYear()+(d.getMonth()+d.getDate()/31)/12; };
    EVENTS = D.events.filter(e=>e.date).map(e=>({...e, yf:eventYear(e)}));
  }
  /** Show the map tooltip with html next to the pointer. */
  function tip(e, html){ const el=document.getElementById("maptip"), box=el.parentNode.getBoundingClientRect();
    el.innerHTML=html; el.style.opacity=1; el.style.whiteSpace="normal"; el.style.maxWidth="260px";
    const x=e.clientX-box.left+14, y=e.clientY-box.top+14; el.style.left=Math.min(x, box.width-270)+"px"; el.style.top=y+"px"; }
  function hideTip(){ const el=document.getElementById("maptip"); if(el) el.style.opacity=0; }
  /** Tooltip text for a county in the year shown. */
  function countyTip(c){ const C=st().counties[c]; if(!C) return ""; const y=year, inF=isF(y), v=countyVals(c,y);
    let html = `<b>${C.name} County</b>, ${yLab(y)}${metroOf(c) ? ` · ${METRO[metroOf(c)].replace(/s$/,"").toLowerCase().replace("rural","rural county")}` : ""}<br>${fmt0(r50(v.base))} housing units permitted under current law${inF?" (forecast)":" (Census)"}`;
    if(mapScn!=="status") html += inF ? `<br>+${fmt0(r50(v.added))} added units permitted by ${esc(SCN_NAME[mapScn])} (${v.base>0?(v.added/v.base*100).toFixed(1):"–"}%)` : `<br>${esc(SCN_NAME[mapScn])} starts in ${O}`;
    if(mapUnit==="percent" && inF && mapScn!=="status") html += `<br><b>Change vs. baseline:</b> ${fmt0(r50(v.base))} → ${fmt0(r50(v.total))} housing units permitted (${v.base>0?"+"+(v.added/v.base*100).toFixed(1)+"%":"–"})`;
    { const notes=countyNotes(c);
      if(notes.length) html += `<div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,.2)"><b>Note${notes.length>1?"s":""}:</b> ${notes.join(" ")}</div>`; }
    if(isSmall(c)) html += `<br><i>${fmt0(Math.round(recentAvg(c)))} housing units permitted in ${LAST_HIST}: too few for a percentage to mean much.</i>`;
    html += econLines(c);
    if(mapUnit==="why" && econ(c) && econ(c).room!=null) html = html.replace(`<b>${C.name} County</b>, ${yLab(y)}`, `<b>${C.name} County</b><br><b>Obstacle: ${esc(whyLabel(whyCat(c)).split(":")[0])}</b>`);
    return html+`<br>${C.sf_homes?fmt0(C.sf_homes):"–"} single-family homes${spark(c)}<span style="opacity:.75">Click for county detail</span>`; }
  /** Outliers and confounders that apply to county c (Research: "How we handled outliers"). */
  function countyNotes(c){
    const mc=(stateResults()||{counties:{}}).counties[st().fips+c], notes=[];
      if(mc && mapScn!=="status"){
        if(mc.value_below_cost && (mapScn==="fee" || ECON.has(mapUnit))) notes.push(mapScn==="fee"
          ? `The estimated new-house value (${money(mc.new_home_value)}) is below its cost to build (${money(mc.house_price)}); the fee reduction uses the cost.`
          : `The estimated new-house value is below its cost to build, as in many rural counties: this view may look too pessimistic here.`);
        if(mapScn==="fee" && mc.apartment_share>=0.1) notes.push(`${Math.round(mc.apartment_share*100)}% of this county's baseline is in buildings of 5 or more, priced at their cost to build plus a builder's margin.`);
        if(mc.lot_from_state && (mapScn==="fee" || ECON.has(mapUnit))) notes.push("No FHFA land estimate for this county: the state's median lot is used.");
        if(mc.lot_source==="assessor sales" && (mapScn==="fee" || ECON.has(mapUnit))) notes.push("Land from Arizona's own evidence: what empty residential lots sold for in this county (the Assessor's sales, 2023-2025), about twice FHFA's estimate.");
        if(mc.cost_from_state && (mapScn==="fee" || ECON.has(mapUnit))) notes.push("This county's declared construction cost is missing or under half the state's: the state's is used.");
        if(mapScn==="mid" && mc.values_from && mc.values_from!=="county" && ECON.has(mapUnit)) notes.push("Lenders' values: the state's, scaled to this county (fewer than 100 loans).");
        if(!READY.has(st().fips) && mapScn!=="fee") notes.push("National data only: this state's housing laws are not included, so where they already allow this reform the result is likely too high.");
      }
    return notes;
  }
  /** The typical project's lines for county c in the money views (each starts with <br>). */
  function econLines(c){ let html="";
    if(ECON.has(mapUnit)){ const e=econ(c);
      if(!e || e.room==null) html += `<br><i>Not enough data to price the typical project.</i>`;
      else { const p=e.p, s=settings[mapScn];
        html += `<br><b>Typical ${e.what}</b>: worth ${money(p.value)}; land ${money(p.land||0)}, construction ${money(p.construction)}, soft costs ${money(p["soft costs"])}`+
          (mapScn==="fee" ? `, fees ${money(s.fee*(1-DIALS.feeCut(stateResults(), s)))} after the cut` : "")+
          `<br>${e.room>=0 ? `Leaves ${money(e.room)} a unit` : `Short ${money(-e.room)} a unit (${p.value>0?Math.round(-e.room/p.value*100)+"% of its value":""}); a fee waiver of ${money(-e.room)} would close it`}`+
          (mapScn!=="fee" ? `<br>${Math.round(e.share*100)}% of single-family lots newly reached${e.share<0.5?" (state law already requires cities to allow it on the rest)":" (state law does not yet require it there; a city may still allow it)"}` : "");
        if(mapUnit==="why") html += `<br><span style="opacity:.8">Not yet tested here: ${OTHER_RULES[mapScn].slice(0,3).join("; ")}</span>`;
      } }
    return html;
  }
  /** A small line chart of county c: Census permits 2010-2025 (solid), then current law (dashed) and, with a reform, current law plus it. */
  function spark(c){
    const C=st().counties[c], W=230, Hs=58, years=M.YEARS.concat(M.fut());
    const hist = M.YEARS.map(y=>[y, C.permits[M.yi(y)]]), fut = M.fut().map(y=>[y, countyVals(c,y).base]);
    const withR = mapScn!=="status" ? M.fut().map(y=>[y, countyVals(c,y).total]) : null;
    const ymax = d3.max(hist.concat(fut, withR||[]), d=>d[1]) || 1;
    const x = d3.scaleLinear([years[0], years[years.length-1]], [2, W-2]), y = d3.scaleLinear([0, ymax], [Hs-12, 4]);
    const line = pts => d3.line().x(d=>x(d[0])).y(d=>y(d[1]))(pts);
    const join = [[LAST_HIST, C.permits[M.yi(LAST_HIST)]]];
    return `<svg width="${W}" height="${Hs}" style="display:block;margin:6px 0 2px" aria-hidden="true">
      <line x1="${x(LAST_HIST+0.5)}" x2="${x(LAST_HIST+0.5)}" y1="2" y2="${Hs-12}" stroke="currentColor" opacity=".25"/>
      <path d="${line(hist)}" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="${line(join.concat(fut))}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 2" opacity=".8"/>
      ${withR?`<path d="${line(join.concat(withR))}" fill="none" stroke="var(${INFO[mapScn].color})" stroke-width="2"/>`:""}
      <text x="2" y="${Hs-1}" font-size="9" fill="currentColor" opacity=".7">${M.YEARS[0]}</text><text x="${x(LAST_HIST+0.5)}" y="${Hs-1}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".7">${LAST_HIST}</text><text x="${W-2}" y="${Hs-1}" font-size="9" text-anchor="end" fill="currentColor" opacity=".7">${END}</text>
      <text x="${W-2}" y="10" font-size="9" text-anchor="end" fill="currentColor" opacity=".7">${fmt0(Math.round(ymax))} a year</text></svg>`;
  }

  const YEAR_CHOICES = d3.range(LAST_HIST, END+1);
  /** Set the county colour scale from the largest value in the years shown. */
  function scales(){
    if(mapUnit==="pencil" || mapUnit==="gap"){ const vals = M.COUNTY_IDS.map(c=>countyYear(c,year)).filter(v=>!isNaN(v));
      const q = (a,p) => d3.quantile(a.slice().sort(d3.ascending), p) || 1;
      CSCALE = mapUnit==="pencil" ? d3.scaleDiverging([-q(vals.map(Math.abs),0.95),0,q(vals.map(Math.abs),0.95)], t=>d3.interpolateRdBu(0.1+0.8*t)).clamp(true)
        : d3.scaleSequential([0, q(vals.filter(v=>v>0),0.95)], t=>d3.interpolateOranges(0.15+0.75*t)).clamp(true);
      return; }
    if(mapUnit==="why"){ CSCALE = null; return; }
    // A reform's change uses fixed steps, the same for every reform, state and year, so a small change looks
    // small: shading relative to each map made ADUs' +2.9% as dark as the fee cut's +9.5%.
    STEP_COLOURS = STEP_COLOURS_FOR();
    if(mapUnit==="percent" || mapUnit==="net"){ CSCALE = d3.scaleThreshold(STEPS(), STEP_COLOURS); return; }
    const shown = M.COUNTY_IDS.filter(c=>!isSmall(c));   // small counties stay out of the colour scale
    const cmax = (year===FIVE ? d3.max(shown, c=>countyYear(c,FIVE)) : d3.max(shown, c=>d3.max(YEAR_CHOICES, y=>countyYear(c,y)))) || 1;
    CSCALE = d3.scaleSequentialSqrt([0,cmax], d3.piecewise(d3.interpolateRgb, [cssv("--bg-2"), ...STEP_COLOURS]));
  }
  /** Step edges: percent above the baseline, or added units per 1,000 single-family homes (over five years, or a year). */
  const STEPS = () => mapUnit==="percent" ? [1, 2.5, 5, 10] : year===FIVE ? [1, 2.5, 5, 10] : [0.2, 0.5, 1, 2];
  // Shading follows the reform shown (redesign): its five steps from the tokens; current law in ink. Thresholds unchanged.
  const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const STEP_COLOURS_FOR = () => { const t = mapScn==="status" ? "ink" : INFO[mapScn].tok; return [1,2,3,4,5].map(i=>cssv(`--${t}-m${i}`)); };
  let STEP_COLOURS = [];
  /** Redraw the map for the year shown. */
  function drawMap(){
    const fill = c => { if(mapUnit==="why") return WHY[whyCat(c)][1];
      if(mapUnit==="gap" && countyYear(c,year)===0) return "#2c7bb6";
      const v=countyYear(c,year); return isNaN(v) ? "var(--rule)" : CSCALE(v); };
    // Counties outside the selected metro size are plain grey, not a faded colour, so they cannot be read as part of
    // the group with a smaller effect (Jacob, 2026-12-02).
    cpaths.attr("fill",d=>!st().counties[cid(d)] ? "var(--rule)" : !inMetro(cid(d)) ? "var(--metro-out)" : isSmall(cid(d)) ? "url(#small-hatch)" : fill(cid(d))).classed("sel",d=>cid(d)===selCounty);
    azmap.selectAll("text.clabel").attr("opacity", d=>inMetro(cid(d)) ? 1 : 0.45);
    // In "Does it pencil?" and the gap view, outline the county whose typical project is the typical one for the
    // counties shown (the state, or the metro-size group), so a reader sees which county sets that figure (D-166).
    const T = (mapUnit==="pencil" || mapUnit==="gap") ? typicalCounty(M.COUNTY_IDS.filter(c=>st().counties[c] && inMetro(c))) : null;
    cpaths.classed("typ", d=>!!T && cid(d)===T.c); if(T) cpaths.filter(d=>cid(d)===T.c).raise();
    document.getElementById("maptitle").textContent = (kind(st().fips)==="rough"?"National data · ":"") + (ECON.has(mapUnit) ? `${st().name}: ${SCN_NAME[mapScn]}, today's costs and values`
      : `${st().name}, ${yLab(year)}: ${isF(year) ? (year===FIVE ? "5-year forecast" : "forecast") : "Census"}`);
    drawMapLegend(); drawStateSummary();
    if(metroSel!=="all") document.getElementById("maplegend").insertAdjacentHTML("beforeend", `<div style="flex-basis:100%;display:flex;gap:6px;align-items:center;color:var(--ink-2)"><i style="width:12px;height:12px;border-radius:3px;background:var(--metro-out)"></i><span>Grey: not in ${METRO[metroSel].toLowerCase()} (not shaded)</span></div>`);
    { const where = metroSel==="all" ? st().name : METRO[metroSel].toLowerCase();
      document.getElementById("maptypical").innerHTML = T ? `<b>Typical for ${esc(where)}:</b> ${esc(st().counties[T.c].name)}, outlined (${Math.round(T.weight*100)}% of the ${mapScn==="fee" ? "units permitted under current law" : "lots the reform newly allows"}${metroSel==="all"?"":" in the group"}). Its typical project ${roomWords(T.room)}.` : ""; }
  }
  /** The legend card on the map: exactly what is shaded, and the colour scale. */
  /** Lay the key out in a row: what is shaded, then its colour scale, then any note, left to right. */
  function drawMapLegend(){ drawMapKey(); }
  /** The key's content: exactly what is shaded, and the colour scale. */
  function drawMapKey(){
    if(ECON.has(mapUnit)){ const el=document.getElementById("maplegend"), scn=esc(SCN_NAME[mapScn]), set = !atDefaults(mapScn) ? " as set below" : "";
      const what = mapScn==="fee" ? "a typical new house, after the fees left" : mapScn==="adu" ? "a typical ADU (the homeowner's loan test)" : "the best 2-6 unit building size, per unit";
      if(mapUnit==="why"){ el.innerHTML = `<div style="flex-basis:100%"><b>Drivers: the law, the fees or the economics</b>, for ${scn}${set}. ${mapScn==="fee" ? "The fees: do today's fees stop the typical new house from paying for itself? The economics: is it short even with the cut?" : "The law: does current state law already require cities to allow it on at least half the county's single-family lots (state laws in the side panel)? The economics: does the typical project pay for itself at today's costs and values? "}${READY.has(st().fips)?"":" <i>This state's law is not yet researched, so no lot counts as covered.</i>"}</div>`+
        WHY_ALL.map(k=>{ const can=WHY_FOR().includes(k), here=can && M.COUNTY_IDS.some(c=>whyCat(c)===k);
          const note = !can ? (k==="fees" ? " (fee reduction only)" : " (ADUs and 2-6 units only)") : here ? "" : " (no county here)";
          return `<div style="flex-basis:100%;display:flex;gap:6px;align-items:center;margin-top:5px;${can?"":"opacity:.45"}"><i style="width:12px;height:12px;border-radius:3px;background:${k==="na"?"repeating-linear-gradient(45deg,var(--ink-2) 0 1px,transparent 1px 4px),repeating-linear-gradient(-45deg,var(--ink-2) 0 1px,transparent 1px 4px)":WHY[k][1]};${k==="na"?"opacity:.6;border:1px solid var(--rule);":""}flex:none"></i><span>${whyLabel(k)}${note}</span></div>`; }).join("")+
        `<div style="flex-basis:100%;margin-top:8px;color:var(--ink-2)"><b>Also in the way, not yet tested:</b> ${OTHER_RULES[mapScn].join("; ")}. Where they bind, a county shown as "the economics" or "neither" may be held back by these rules instead.</div>`; return; }
      if(mapUnit==="pencil"){ const m=CSCALE.domain()[2];
        el.innerHTML = `<div><b>What ${what} leaves per unit</b> after land, construction and soft costs, under <b>${scn}</b>${set}${mapScn==="fee"?"":", before fees"}</div>
          <div style="height:10px;border-radius:5px;margin:8px 0 3px;background:linear-gradient(90deg,${CSCALE(-m)},${CSCALE(0)},${CSCALE(m)})"></div>
          <div style="display:flex;justify-content:space-between;color:var(--ink-2)"><span>short ${money(m)}+</span><span>break-even</span><span>${money(m)}+ left</span></div>`; return; }
      const m=CSCALE.domain()[1];
      el.innerHTML = `<div><b>How much per unit ${what} is short</b> of paying for itself, under <b>${scn}</b>${set}. A fee waiver of that size would close the gap.</div>
        <div style="height:10px;border-radius:5px;margin:8px 0 3px;background:linear-gradient(90deg,${CSCALE(0)},${CSCALE(m/2)},${CSCALE(m)})"></div>
        <div style="display:flex;justify-content:space-between;color:var(--ink-2)"><span>$0</span><span>${money(m/2)}</span><span>${money(m)}+</span></div>
        <div style="display:flex;gap:6px;align-items:center;margin-top:6px;color:var(--ink-2)"><i style="width:12px;height:12px;border-radius:3px;background:${"#2c7bb6"}"></i><span>Already pays for itself</span></div>`; return; }
    const el=document.getElementById("maplegend"), scn=mapScn==="status"?"":esc(SCN_NAME[mapScn]);
    const set = mapScn!=="status" && !atDefaults(mapScn) ? " as set below" : "";
    const per = year===FIVE ? `over ${O}-${END}` : "per year";
    const what = mapUnit==="total" ? `<b>Housing units permitted ${per}</b>, per 1,000 single-family homes, under <b>${mapScn==="status"?"Status quo":scn}</b>${set}`
      : mapUnit==="net" ? `<b>Added units permitted ${per}</b> by <b>${scn}</b>${set}, per 1,000 single-family homes`
      : `<b>Change vs. baseline</b>: housing units permitted under <b>${scn}</b>${set}, as a percent above the baseline (each county's ${LAST_HIST-2}-${LAST_HIST} average, held steady)`;
    const head = `<div>${what}${year===FIVE?"":", "+year}${mapUnit!=="total"&&!isF(year)?` <i>(starts in ${O})</i>`:""}</div>`;
    if(mapUnit==="percent" || mapUnit==="net"){
      const e=STEPS(), u = mapUnit==="percent" ? "%" : "", labels=[`under ${e[0]}${u}`, ...e.slice(0,-1).map((v,i)=>`${v}-${e[i+1]}${u}`), `${e[e.length-1]}${u} or more`];
      // One block of fixed width, so the key's row layout (drawMapLegend) keeps the steps visible.
      el.innerHTML = head.replace("<div>",'<div class="desc">') + `<div class="steps5">${STEP_COLOURS.map(c=>`<i style="background:${c}"></i>`).join("")}${labels.map(l=>`<span>${l}</span>`).join("")}</div>
        <p class="caption stepsnote">The same steps for every reform and state, so a small change looks small.</p>${mapUnit==="percent"?smallNote():""}`;
      return; }
    const cm=CSCALE.domain()[1], lab = v => v.toFixed(1);
    el.innerHTML = head + `
      <div style="height:10px;border-radius:5px;margin:8px 0 3px;background:linear-gradient(90deg,${CSCALE(0)},${CSCALE(cm/4)},${CSCALE(cm)})"></div>
      <div style="display:flex;justify-content:space-between;color:var(--ink-2)"><span>0</span><span>${lab(cm/4)}</span><span>${lab(cm)}</span></div>`;
  }
  /** The legend's line on hatched counties, when any are. */
  const smallNote = () => M.COUNTY_IDS.some(isSmall) ? `<div style="display:flex;gap:6px;align-items:center;margin-top:6px;color:var(--ink-2)"><svg width="14" height="14" aria-hidden="true"><rect width="14" height="14" fill="url(#small-hatch)" stroke="var(--rule)"/></svg><span>Fewer than ${SMALL} housing units permitted in ${LAST_HIST}: too few for a percentage to mean much. Hover for the counts.</span></div>` : "";
  /** Wire the map's policy scenario and unit controls (Net and Percent need a reform). */
  function wireMapControls(){
    const sel=document.getElementById("map-scn"), units=[...document.querySelectorAll("#map-unit button[data-u]")];
    sel.value = mapScn;
    // The views that describe a reform pick up the reform card last chosen; "Status quo" shows the map with none.
    syncUnits = () => { const cur = mapScn==="status" ? "status" : mapUnit; units.forEach(b=>b.setAttribute("aria-pressed", b.dataset.u===cur)); };
    units.forEach(b=>b.onclick=()=>{ const u=b.dataset.u;
      if(u==="status"){ mapScn="status"; mapUnit="total"; sel.value="status"; }
      else { mapUnit=u; if(mapScn==="status" && u!=="total"){ mapScn=active; sel.value=active; } }
      if((mapUnit==="net" || mapUnit==="percent") && !isF(year)) setYear(FIVE); syncUnits(); scales(); drawMap(); });
    syncUnits();
  }



  // --- This-year panel and year buttons ---
  // --- Sources: grouped by the shared helpers in core.js (also used by the Research tab's Appendix F) ---
  /** This state's sources, grouped: Arizona's own documents only on Arizona; national ones on every state. */
  const stateSources = () => groupSources(st().abbr==="AZ", st().events);
  /** The side panel's foot: one line counting the sources behind the numbers (the state's laws among them),
   *  with a link that opens them all, grouped, below the map. */
  function lawAndHow(){
    const D=st(), secs=stateSources(), nat=D.abbr!=="AZ";
    const n = srcCounts(secs), total = d3.sum(Object.values(n));
    // The state's full five-year forecast, just above the sources (D-163).
    return (D.baseline && D.baseline.brief ? `<div style="margin:var(--s3) 0 var(--s2)"><button class="btn" data-brief>See the full 5-year forecast →</button></div>` : "") +
      `<div class="srcfoot"><div class="kicker" style="margin-top:14px">Sources${nat?` <span class="srcflag">national</span>`:""}</div>
      <p class="foot" style="margin-top:4px">${nat?`Every source listed for ${esc(D.name)} is national: no ${esc(D.name)}-specific laws, fee documents or data have been added yet. `:""}${fmt0(total)} sources behind these numbers: ${n["State law"]} state law, ${n["Economics"]} economics, ${n["References"]} references, ${n["Data"]} datasets.</p>
      <p class="foot" style="margin-top:6px"><a href="#" class="srclink" aria-controls="allsources">Show all ${fmt0(total)} sources</a> · <a href="#" class="srclink" data-only="Data" aria-controls="allsources">Show all ${fmt0(n["Data"])} data sources</a></p></div>`;
  }

  // --- The state as a whole, or the selected county: the county hover's analysis and chart, enlarged ---
  /** The side card's summary, for every state: the selected county's hover, enlarged, or else the state as a whole. */
  function stateSummary(){
    const D=st(); if(!D || !D.counties) return "";
    return selCounty && D.counties[selCounty] ? countySummary(selCounty) : wholeSummary();
  }
  /** The reform's added units as a big number, with its share of current law. */
  function addedLines(base, added){
    const y=year, pct = base>0 ? added/base*100 : null;
    if(mapScn==="status") return "";
    if(!isF(y)) return `<p class="foot">${esc(SCN_NAME[mapScn])} starts in ${O}: pick a forecast year to see what it adds.</p>`;
    return `<div class="big sumbig">+${fmt0(r50(added))}</div><p class="cap sumlead">added units permitted by ${esc(SCN_NAME[mapScn])}, ${yLab(y)} (${pct==null?"–":"+"+pct.toFixed(1)+"%"})</p>
      <div class="chg"><p class="label">Change vs. baseline</p><p class="val">${fmt0(r50(base))} → ${fmt0(r50(base+added))}</p><p class="cap">housing units permitted</p></div>`;
  }
  /** The state as a whole. Current law's total is already in the card's numbers above, so it starts with what the reform adds. */
  function wholeSummary(){
    const D=st(), y=year, inF=isF(y), ids=M.COUNTY_IDS.filter(c=>D.counties[c]);
    const base = y===FIVE ? d3.sum(M.fut(), M.stateBaseline) : inF ? M.stateBaseline(y) : D.state_permits[M.yi(y)];
    const added = mapScn!=="status" && inF ? d3.sum(ids, c=>countyVals(c,y).added) : 0;
    let html = `<div class="whole"><p class="label">${esc(D.name)} as a whole</p>` + addedLines(base, added) + `</div>`;
    const pool = ids.filter(inMetro);
    if(metroSel!=="all" && pool.length){
      const bG=d3.sum(pool,c=>countyVals(c,FIVE).base), bA=d3.sum(ids,c=>countyVals(c,FIVE).base), sh=mapScn!=="status" ? metroShare(mapScn) : null;
      html += `<p class="foot" style="margin-top:6px"><b>${METRO[metroSel]}</b> (${esc(pool.map(c=>D.counties[c].name).join(", "))}): ${bA>0?Math.round(bG/bA*100):0}% of the housing units permitted under current law${sh!=null && inF ? `; about +${fmt0(r50(sh*added))} of the added units above (${Math.round(sh*100)}%)` : ""}. The state's numbers and range stay statewide.</p>`; }
    if(ECON.has(mapUnit) && mapScn!=="status"){
      const rows = pool.map(c=>({c, e:econ(c), w:countyVals(c,FIVE).base})).filter(r=>r.e && r.e.room!=null);
      if(rows.length){ const pays=rows.filter(r=>r.e.room>=0), wAll=d3.sum(rows,r=>r.w), wPay=d3.sum(pays,r=>r.w);
        const short=rows.filter(r=>r.e.room<0).map(r=>-r.e.room), what=rows[0].e.what.replace(/ \(per unit\)/,"");
        html += `<p class="foot" style="margin-top:6px">${metroSel==="all"?"":`In ${METRO[metroSel].toLowerCase()}, the `}<b>${metroSel==="all"?"T":"t"}ypical ${esc(what)}</b> pays${mapScn==="fee"?" after the cut":""} in ${pays.length} of ${rows.length} counties, which hold ${wAll>0?Math.round(wPay/wAll*100):0}% of ${metroSel==="all"?"":"the group's "}current-law units.`+
          (short.length ? ` Where it falls short, the median gap is ${money(d3.median(short))} a unit.` : "")+`</p>`; }
      else html += `<p class="foot"><i>Not enough data to price the typical project.</i></p>`;
    }
    const notes=[], small=ids.filter(isSmall).length;
    if(small) notes.push(`${small} of ${ids.length} counties permitted fewer than ${SMALL} housing units in ${LAST_HIST}: too few for a percentage to mean much.`);
    if(!READY.has(D.fips) && mapScn!=="fee") notes.push("National data only: this state's housing laws are not included, so where they already allow this reform the result is likely too high.");
    if(notes.length) html += `<p class="foot" style="margin-top:6px"><b>Note${notes.length>1?"s":""}:</b> ${notes.join(" ")}</p>`;
    const [lo,hi]=M.stateBaseRange(), withR = mapScn!=="status" && RES[mapScn];
    const sf=d3.sum(ids, c=>D.counties[c].sf_homes||0);
    return html + bigChart(stateChartArgs()) +
      `<p class="foot" style="margin-top:2px">${fmt0(sf)} single-family homes across ${ids.length} counties. Hover or click a county for its own numbers.</p>`;
  }
  /** The state's chart: Census permits, current law with its band year by year, and the reform shown, if any. */
  function stateChartArgs(){
    const D=st(), ids=M.COUNTY_IDS.filter(c=>D.counties[c]), withR = mapScn!=="status" && RES[mapScn];
    return {name:D.name, hist: M.YEARS.map(yy=>[yy, D.state_permits[M.yi(yy)]]),
      fut: M.fut().map(yy=>[yy, M.stateBaseline(yy), ...M.stateBaseYear(yy)]),
      withR: withR ? M.fut().map((yy,t)=>{ const b=M.stateBaseline(yy), r=RES[mapScn].years[t]; return [yy, b+d3.sum(ids, c=>countyVals(c,yy).added), b+r.p10, b+r.p90]; }) : null,
      scaled:false};
  }
  /** Open the state's full five-year forecast (the brief), from the button, whatever the sidebar shows. */
  function openStateBrief(){ const m = /data-zoom="([^"]+)"/.exec(bigChart(stateChartArgs())); if(m) openZoom(m[1]); }
  document.addEventListener("click", e => { if(e.target.closest("[data-brief]")) openStateBrief(); });
  /** The selected county: its hover, enlarged. The card's numbers above stay the state's. */
  function countySummary(c){
    const D=st(), C=D.counties[c], y=year, inF=isF(y), v=countyVals(c,y);
    let html = `<div class="whole"><p class="label">${esc(C.name)} County</p>
      <p class="cap">${fmt0(r50(v.base))} housing units permitted under current law, ${yLab(y)}${inF?" (forecast)":" (Census)"}</p>` + addedLines(v.base, v.added) + `</div>`;
    const econ1 = econLines(c).replace(/^<br>/,"").split("<br>").filter(Boolean);
    if(econ1.length) html += `<p class="foot" style="margin-top:6px">${econ1.join("<br>")}</p>`;
    const notes=countyNotes(c);
    if(isSmall(c)) notes.push(`${fmt0(Math.round(recentAvg(c)))} housing units permitted in ${LAST_HIST}: too few for a percentage to mean much.`);
    if(notes.length) html += `<p class="foot" style="margin-top:6px"><b>Note${notes.length>1?"s":""}:</b> ${notes.join(" ")}</p>`;
    // A county has no range of its own: the state's 80% ranges, scaled to the county, are shaded instead.
    const sb=M.stateBaseLevel(), [lo,hi]=M.stateBaseRange(), withR = mapScn!=="status" && RES[mapScn];
    const fut = M.fut().map(yy=>{ const b=countyVals(c,yy).base, s0=M.stateBaseline(yy), [ylo,yhi]=M.stateBaseYear(yy); return [yy, b, s0>0?b*ylo/s0:b, s0>0?b*yhi/s0:b]; });
    return html + bigChart({name:C.name+" County", hist: M.YEARS.map(yy=>[yy, C.permits[M.yi(yy)]]), fut,
      withR: withR ? M.fut().map((yy,t)=>{ const v1=countyVals(c,yy), r=RES[mapScn].years[t], k=r.p50>0?v1.added/r.p50:0; return [yy, v1.total, v1.base+r.p10*k, v1.base+r.p90*k]; }) : null,
      scaled:true}) +
      `<div style="text-align:center;margin:8px 0 6px"><button class="btn ghost small sumback">← ${esc(D.name)} as a whole</button>${READY.has(D.fips) && mapScn!=="status" ? ` <a class="btn" href="#project/${D.fips}/${c}/${mapScn}">See this county's Pro Forma →</a>` : ""}</div>
      <p class="foot" style="margin-top:2px">${C.sf_homes?fmt0(C.sf_homes):"–"} single-family homes. More below in county detail.</p>`;
  }
  /** The enlarged chart: Census permits (solid), current law (dashed) with its 80% range shaded, and the
   *  reform's line with its own 80% range, as in "Three reforms, each compared with current law".
   *  Points are [year, central, low, high]. Current law's range is wide, so the axis follows the lines and
   *  the reform's range, and current law's band is cut off at the top where it runs higher. */
  const ZOOM = {};   // what each small chart drew, by its id, for the enlarged view
  /** The state's baseline, as the brief needs it: the five-year forecast and range, the last five years, the chance of a
   *  lower five years (Monte Carlo, from past misses), the national method's total where the state uses its own method. */
  function briefData(){
    const D = st(), b = D.baseline || {}, t = b.total, B = b.brief; if(!t || !B) return null;
    return {name: D.name, abbr: D.abbr, method: b.method, five: d3.sum(M.fut(), M.stateBaseline), low5: t.low * H, high5: t.high * H,
            brief: B, national: b.national ? d3.sum(b.national.path) : null, record: b.record, recordNote: M.recordNote()};
  }
  /** The brief's text around the enlarged chart: a headline, the findings, and after the chart a table and how we got there. */
  function briefParts(z){
    const b = z.brief, B = b.brief, k = v => fmt0(Math.round(v/100)*100), pct = v => Math.round(v*100)+"%";
    const P = `${B.last5.from}-${B.last5.to}`, diff = b.five / B.last5.homes - 1, near = Math.abs(diff) < 0.02;
    const ly = B.last_year, ch = ly.previous ? ly.homes / ly.previous - 1 : null, m = b.method || {};
    const why = m.method === "flat" ? `because it holds the ${ly.year - m.years + 1}-${ly.year} average steady`
      : `because it starts from ${ly.year}${ch!=null ? `, when permits ${ch<0?"fell":"rose"} ${pct(Math.abs(ch))} to ${fmt0(ly.homes)},` : ""} and continues the last ${m.years} years' trend, fading each year`;
    const items = [
      `<li><b>${near ? "About the same as" : diff<0 ? "Lower than" : "Higher than"} recent years.</b> The projection is ${near ? "within 2% of" : pct(Math.abs(diff))+" "+(diff<0?"below":"above")} the ${fmt0(B.last5.homes)} housing units permitted in ${P}, ${why}.</li>`,
      `<li><b>${pct(B.below / B.runs)} chance of a lower five years.</b> In ${fmt0(B.below)} of ${fmt0(B.runs)} Monte Carlo simulations, ${O}-${END} permits fall below ${P}.${(diff < 0) === (B.below / B.runs < 0.5) && !near ? (diff < 0
        ? " Past forecasts fell short of what was built more often than they overshot, so the simulations lean higher than the forecast itself."
        : " Past forecasts overshot more often than they fell short, so the simulations lean lower than the forecast itself.") : ""}</li>`,
      b.national ? `<li><b>Sensitive to the method.</b> With the national method (each county's last three years held steady) the middle is about ${k(b.national)}; ${esc(b.name)}'s own method forecast its counties best of the five tested.</li>` : "",
      b.recordNote ? `<li><b>Against the record.</b> ${esc(b.recordNote)}</li>` : "",
      `<li><b>A yardstick for policy.</b> Every reform is compared with this baseline: what it adds on top.</li>`];
    const top = `<h3 class="brief-title">${esc(b.name)} housing permits: five-year baseline, ${O}-${END}</h3>
      <div class="brief-lead">If ${esc(b.name)}'s housing rules stay as they are, we project about <b>${k(b.five)}</b> housing units permitted in ${O}-${END}, with a likely range of <b>${k(b.low5)} to ${k(b.high5)}</b>.</div>
      <ul class="brief-list">${items.join("")}</ul>`;
    const rows = z.fut.map(d=>`<tr><td>${d[0]}</td><td class="n">${k(d[2])}</td><td class="n">${k(d[1])}</td><td class="n">${k(d[3])}</td></tr>`).join("");
    const rule = m.method === "flat" ? `each county's average over its last ${m.years} years, held steady` : `each county's growth over its last ${m.years} years, continued but fading by a fifth each year`;
    const bottom = `<table class="brief-table"><thead><tr><th>Projected permits</th><th class="n">Low (10th pct)</th><th class="n">Middle (forecast)</th><th class="n">High (90th pct)</th></tr></thead>
        <tbody>${rows}<tr class="tot"><td>Five-year total</td><td class="n">${k(b.low5)}</td><td class="n">${k(b.five)}</td><td class="n">${k(b.high5)}</td></tr></tbody></table>
      <p class="foot">Each year's range comes from how far past forecasts missed that many years ahead; the five-year total's from how far past five-year totals missed, so it is not the sum of the rows.</p>
      <details class="brief-how"><summary>How we got there</summary><ul>
        <li><b>Data:</b> Census building permits by county, 2000-${LAST_HIST}.</li>
        <li><b>Rule:</b> ${rule}. Of five methods tested on every five-year forecast from 2009 to 2020, it missed least${b.abbr==="AZ" ? " on Arizona's own counties" : " across every county in the country"}.</li>
        <li><b>Range:</b> from every state's past forecasts of its total made with this method from 2013 to 2020 (forecasts made at the bottom of the 2008 crash, 2009-2012, are left out: the recovery beat them two to three times over): the 10th and 90th percentiles of how far they missed, that many years ahead for each year and over five years for the total${b.abbr==="AZ" ? "" : "; for this method the misses are first divided by their median, so the range sits around the forecast (a test written down before it was run chose this; Research 7.1)"}. The chance of a lower five years: ${fmt0(B.runs)} Monte Carlo simulations, each multiplying the five-year forecast by one of those past misses drawn at random.</li>
        <li><b>Limits:</b> the forecast follows past permits only; it does not model interest rates, prices, jobs or migration.</li></ul></details>`;
    return {top, bottom};
  }
  /** The enlarged chart: the small chart's data with axes, points, the 80% band, the last five years' average,
   *  the state's record year, and the 2030 low, middle and high labelled; hover for each year's numbers. */
  function zoomChart(z){
    const W=900, H=470, L=70, R=175, T=34, B=46, years=M.YEARS.concat(M.fut());
    const avgYears = d3.range(LAST_HIST-4, LAST_HIST+1), avg = d3.mean(z.hist.filter(d=>avgYears.includes(d[0])), d=>d[1]);
    const top = d3.max([...z.hist.map(d=>d[1]), ...z.fut.map(d=>d[3]), ...(z.withR?z.withR.map(d=>d[3]):[]), z.record?z.record.homes:0]) * 1.06 || 1;
    const x = d3.scaleLinear([years[0], END], [L, W-R]), y = d3.scaleLinear([0, top], [H-B, T]).nice();
    const join = z.hist[z.hist.length-1], start = [[join[0], join[1], join[1], join[1]]];
    const line = pts => d3.line().x(d=>x(d[0])).y(d=>y(d[1]))(pts);
    const band = pts => d3.area().x(d=>x(d[0])).y0(d=>y(d[2])).y1(d=>y(d[3]))(pts);
    const last = z.fut[z.fut.length-1], lastR = z.withR ? z.withR[z.withR.length-1] : null;
    const xt = years.filter(v=>v%2===0), yt = y.ticks(6);
    // End labels, nudged apart so they do not overlap.
    let labels = [[last[3], `High (90th pct): ${fmt0(r50(last[3]))}`, "var(--ink-2)"], [last[1], `Middle: ${fmt0(r50(last[1]))}`, "var(--ink)"],
                  [last[2], `Low (10th pct): ${fmt0(r50(last[2]))}`, "var(--ink-2)"]];
    if(lastR) labels.push([lastR[1], `With ${z.short}: ${fmt0(r50(lastR[1]))}`, z.col]);
    if(avg) labels.push([avg, `${avgYears[0]}-${LAST_HIST} avg: ${fmt0(r50(avg))}`, "var(--ink-2)", 400]);
    labels = labels.map(([v,t,c,w])=>({py:y(v), t, c, w: w || 600})).sort((a,b)=>a.py-b.py);
    labels.forEach((l,i)=>{ if(i && l.py-labels[i-1].py<15) l.py = labels[i-1].py+15; });
    const dot = (pts, c, hollow) => pts.map(d=>`<circle cx="${x(d[0])}" cy="${y(d[1])}" r="3" fill="${hollow?"var(--surface)":c}" stroke="${c}" stroke-width="1.5"/>`).join("");
    return `<svg viewBox="0 0 ${W} ${H}" class="zoomsvg" role="img" aria-label="${esc(z.name)}: housing units permitted a year, ${years[0]} to ${END}, enlarged">
      <text x="${L}" y="18" font-size="14" font-weight="600" fill="var(--ink)">${esc(z.name)}: housing units permitted a year, ${years[0]}-${LAST_HIST}, and current law to ${END}</text>
      ${yt.map(t=>`<line x1="${L}" x2="${W-R}" y1="${y(t)}" y2="${y(t)}" stroke="var(--rule)"/><text x="${L-8}" y="${y(t)+4}" font-size="11" text-anchor="end" fill="var(--ink-2)">${fmt0(t)}</text>`).join("")}
      ${xt.map(t=>`<line x1="${x(t)}" x2="${x(t)}" y1="${H-B}" y2="${H-B+5}" stroke="var(--ink-2)"/><text x="${x(t)}" y="${H-B+19}" font-size="11" text-anchor="middle" fill="var(--ink-2)">${t}</text>`).join("")}
      <line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" stroke="var(--ink-2)"/>
      <text transform="translate(16,${(T+H-B)/2}) rotate(-90)" font-size="11" text-anchor="middle" fill="var(--ink-2)">Housing units permitted a year</text>
      <rect x="${x(LAST_HIST+0.5)}" y="${T}" width="${W-R-x(LAST_HIST+0.5)}" height="${H-B-T}" fill="var(--ink)" opacity=".03"/>
      <line x1="${x(LAST_HIST+0.5)}" x2="${x(LAST_HIST+0.5)}" y1="${T}" y2="${H-B}" stroke="var(--ink)" opacity=".3"/>
      <text x="${x(LAST_HIST+0.5)+6}" y="${T+12}" font-size="11" fill="var(--ink-2)">Forecast</text>
      <path d="${band(start.concat(z.fut))}" fill="var(--data)" opacity=".16"/>
      ${z.withR?`<path d="${band(start.concat(z.withR))}" fill="${z.col}" opacity=".18"/>`:""}
      ${avg?`<line x1="${x(avgYears[0])}" x2="${x(END)}" y1="${y(avg)}" y2="${y(avg)}" stroke="var(--ink-2)" stroke-dasharray="1.5 3" stroke-width="1.5"/>
`:""}
      ${z.record?`<line x1="${L}" x2="${x(END)}" y1="${y(z.record.homes)}" y2="${y(z.record.homes)}" stroke="var(--warn)" stroke-dasharray="6 4" opacity=".7"/>
        <text x="${L+6}" y="${y(z.record.homes)-5}" font-size="11" fill="var(--warn)">Record: ${fmt0(z.record.homes)} (${z.record.year}, Census county permits)</text>`:""}
      <path d="${line(z.hist)}" fill="none" stroke="var(--ink)" stroke-width="2.2"/>${dot(z.hist, "var(--ink)")}
      <path d="${line([join].concat(z.fut))}" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-dasharray="6 4"/>${dot(z.fut, "var(--ink)", true)}
      ${z.withR?`<path d="${line([join].concat(z.withR))}" fill="none" stroke="${z.col}" stroke-width="2.5"/>${dot(z.withR, z.col)}`:""}
      ${labels.map(l=>`<text x="${x(END)+8}" y="${l.py+4}" font-size="11.5" font-weight="${l.w}" fill="${l.c}">${l.t}</text>`).join("")}
      <g class="zhover"><line class="zx" y1="${T}" y2="${H-B}" stroke="var(--ink)" opacity="0"/></g>
      ${years.map(v=>`<rect class="zcol" data-y="${v}" x="${x(v-0.5)}" y="${T}" width="${x(v+0.5)-x(v-0.5)}" height="${H-B-T}" fill="transparent"/>`).join("")}
    </svg>`;
  }
  /** Open the enlarged chart in a pop-up; Escape, the close button or a click outside closes it. */
  function openZoom(id){
    const z = ZOOM[id]; if(!z) return;
    const box = document.createElement("div"); box.className = "zoomback";
    const rows = {}; z.hist.forEach(d=>rows[d[0]] = `Census permits: <b>${fmt0(d[1])}</b>`);
    z.fut.forEach((d,i)=>rows[d[0]] = `Current law: <b>${fmt0(r50(d[1]))}</b> (80% range ${fmt0(r50(d[2]))} to ${fmt0(r50(d[3]))})` +
      (z.withR ? `<br>With ${esc(z.reform)}: <b>${fmt0(r50(z.withR[i][1]))}</b>` : ""));
    box.innerHTML = `<div class="zoombox" role="dialog" aria-modal="true" aria-label="${esc(z.name)}, ${z.brief ? "five-year baseline" : "enlarged chart"}">
      <button class="btn ghost small zoomclose" aria-label="Close">Close ✕</button>${z.brief ? briefParts(z).top : ""}${zoomChart(z)}
      <div class="zoomtip" hidden></div>
      <p class="foot">Solid: Census building permits. Dashed: current law, the middle of the forecast. Shaded: 80% range (8 in 10), widening with each year ahead${z.withR?`; colored: with ${esc(z.reform)}`:""}. Dotted: the ${LAST_HIST-4}-${LAST_HIST} average.${z.record?" Long dashes: the state's record year.":""}${z.scaled?" The range is the state's, scaled to this county.":""} Hover a year for its numbers.</p>
      ${z.brief ? briefParts(z).bottom : ""}
      <p class="foot">Source: U.S. Census Bureau, Building Permits Survey, county files; forecast and range: HousingCast (notebooks 1 and 12).</p></div>`;
    document.body.appendChild(box);
    const close = () => { box.remove(); document.removeEventListener("keydown", esc_); };
    const esc_ = e => { if(e.key==="Escape") close(); };
    document.addEventListener("keydown", esc_);
    box.addEventListener("click", e => { if(e.target===box || e.target.closest(".zoomclose")) close(); });
    const svg = box.querySelector(".zoomsvg"), tip = box.querySelector(".zoomtip"), xl = box.querySelector(".zx");
    svg.querySelectorAll(".zcol").forEach(r => {
      r.addEventListener("mouseenter", () => { const v=+r.dataset.y, cx=+r.getAttribute("x")+ +r.getAttribute("width")/2;
        xl.setAttribute("x1", cx); xl.setAttribute("x2", cx); xl.setAttribute("opacity", ".35");
        tip.innerHTML = `<b>${v}</b><br>${rows[v] || ""}`; tip.hidden = false;
        // Beside the hovered year, on whichever side has room.
        const sb = svg.getBoundingClientRect(), bb = box.querySelector(".zoombox").getBoundingClientRect(), px = sb.left - bb.left + cx / 900 * sb.width;
        const right = px < sb.width * 0.55; tip.style.left = right ? (px + 14) + "px" : ""; tip.style.right = right ? "" : (bb.width - px + 14) + "px";
        tip.style.top = (sb.top - bb.top + sb.height * 0.62) + "px"; });
      r.addEventListener("mouseleave", () => { tip.hidden = true; xl.setAttribute("opacity", "0"); }); });
    box.querySelector(".zoomclose").focus();
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-zoom]"); if(b) openZoom(b.dataset.zoom); });
  function bigChart({name, hist, fut, withR, scaled}){
    const W=360, H=160, L=8, R=8, T=18, B=20, years=M.YEARS.concat(M.fut()), col = withR ? `var(${INFO[mapScn].color})` : null;
    const join=[LAST_HIST, hist[hist.length-1][1]];
    const top = d3.max(hist.map(d=>d[1]).concat(fut.map(d=>d[1]), withR?withR.flatMap(d=>[d[1],d[3]]):[])) * 1.15 || 1;
    const clipped = d3.max(fut, d=>d[3]) > top;
    const x = d3.scaleLinear([years[0], years[years.length-1]], [L, W-R]), yS = d3.scaleLinear([0, top], [H-B, T]);
    const line = pts => d3.line().x(d=>x(d[0])).y(d=>yS(d[1]))(pts);
    const band = pts => d3.area().x(d=>x(d[0])).y0(d=>yS(Math.min(d[2],top))).y1(d=>yS(Math.min(d[3],top)))(pts);
    const start = [[join[0], join[1], join[1], join[1]]], id = "bc"+Math.random().toString(36).slice(2,7);
    const ticks = yS.ticks(3).filter(t=>t>0);
    ZOOM[id] = {name, hist, fut, withR, scaled, brief: scaled ? null : briefData(), record: scaled ? null : (st().baseline || {}).record || null, reform: withR ? SCN_NAME[mapScn] : null, short: withR ? ({adu:"ADUs", mid:"2-6 units", fee:"fee reduction"}[mapScn] || SCN_NAME[mapScn]) : null, col};
    return `<button class="zoomable" data-zoom="${id}" title="Click to see this chart larger" aria-label="Enlarge the chart"><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;margin:10px 0 4px" role="img" aria-label="${esc(name)}: housing units permitted a year, ${M.YEARS[0]} to ${END}">
      <defs><clipPath id="${id}"><rect x="${L}" y="${T}" width="${W-L-R}" height="${H-B-T}"/></clipPath></defs>
      ${ticks.map(t=>`<line x1="${L}" x2="${W-R}" y1="${yS(t)}" y2="${yS(t)}" stroke="var(--rule)"/><text x="${L}" y="${yS(t)-3}" font-size="10" fill="var(--ink-2)">${fmt0(t)}</text>`).join("")}
      <g clip-path="url(#${id})">
        <path d="${band(start.concat(fut))}" fill="var(--data)" opacity=".10"/>
        ${withR?`<path d="${band(start.concat(withR))}" fill="${col}" opacity=".22"/>`:""}
      </g>
      <line x1="${x(LAST_HIST+0.5)}" x2="${x(LAST_HIST+0.5)}" y1="${T-6}" y2="${H-B}" stroke="var(--ink)" opacity=".25"/>
      <text x="${x(LAST_HIST+0.5)+4}" y="${T-6}" font-size="10" fill="var(--ink-2)">Forecast</text>
      <path d="${line(hist)}" fill="none" stroke="var(--ink)" stroke-width="2"/>
      <path d="${line([join].concat(fut))}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 3" opacity=".8"/>
      ${withR?`<path d="${line([join].concat(withR))}" fill="none" stroke="${col}" stroke-width="2.5"/>`:""}
      <text x="${L}" y="${H-5}" font-size="10" fill="var(--ink-2)">${M.YEARS[0]}</text><text x="${x(LAST_HIST+0.5)}" y="${H-5}" font-size="10" text-anchor="middle" fill="var(--ink-2)">${LAST_HIST}</text><text x="${W-R}" y="${H-5}" font-size="10" text-anchor="end" fill="var(--ink-2)">${END}</text></svg><span class="zoomhint">⤢ Click for the full forecast</span></button>
      <div class="legend" style="font-size:12px;margin-bottom:6px"><span><i style="background:var(--ink)"></i>Census permits, then current law (dashed)</span>${withR?`<span><i style="background:${col}"></i>With ${esc(SCN_NAME[mapScn])}</span>`:""}<span><i style="background:var(--data);opacity:.25"></i>Shaded: 80% range, low to high${scaled?" (the state's, scaled to this county)":""}${clipped?"; current law's runs above the chart":""}</span></div>`;
  }
  function drawStateSummary(){ const el=document.getElementById("statesum"); if(el) el.innerHTML=stateSummary(); }
  /** The full list of sources, grouped, with what each is used for: the card below the map. */
  function drawAllSources(only){
    const D=st(), el=document.getElementById("allsources"), secs=stateSources().filter(sec=>!only || sec.name===only);
    if(only==="Data"){   // the data alone: one column per group, each dataset with its years and licence
      const groups = secs.length ? secs[0].groups : [];
      el.innerHTML = `<button class="btn ghost small srcclose" style="float:right">Close</button><h3>Data sources for ${esc(D.name)}</h3>
        <p class="sub">Every dataset behind ${D.abbr==="AZ"?"Arizona's numbers":"these numbers"}, with the years used and its licence (config/datasets.yaml). Personal details (names, addresses, deed numbers) are dropped as files download; parcel numbers are replaced by a one-way key.${D.abbr==="AZ"?"":` <span class="srcflag">national</span> Arizona's own data is listed on Arizona.`}</p>
        <div class="srccols">${groups.map(g=>`<div><h4 class="srcgroup">${g.label} <span style="opacity:.6">${g.items.length}</span></h4><ul class="evlist">${g.items.map(r=>srcItem(r,true)).join("")}</ul></div>`).join("")}</div>`;
      return;
    }
    el.innerHTML = `<button class="btn ghost small srcclose" style="float:right">Close</button><h3>Sources for ${esc(D.name)}</h3>
      <p class="sub">${D.abbr==="AZ"?"Arizona's state laws, city fee documents and research, with the national data every state uses.":`<span class="srcflag">national</span> Every source below is national: no ${esc(D.name)}-specific laws, fee documents or data have been added yet. Arizona's own documents are listed on Arizona.`} Documents marked "not yet checked" were found with AI and no person has yet confirmed they say what we use them for: do not cite them until then.</p>
      ${srcColumns(secs)}`;
  }
  function drawThisYear(){
    if(year===FIVE){ const D=st(), [lo,hi]=M.stateBaseRange(), el=document.getElementById("thisyear");
      const law = lawAndHow(), cut = law.indexOf('<div class="srcfoot">');
      el.innerHTML = `<p class="label">5 years · ${O}-${END} · ${kind(D.fips)==="rough"?"Forecast, national data":"Forecast, state and local data"}</p>
        <div id="statesum">${stateSummary()}</div>
        <dl class="stats"><p class="label" style="margin-bottom:var(--s2)">Current law, the baseline</p><div><dt>${esc(D.name)}, housing units permitted, 5 years</dt><dd>${fmt0(r50(d3.sum(M.fut(), M.stateBaseline)))}</dd></div><div><dt>A year, on average</dt><dd>${fmt0(r50(M.stateBaseLevel()))}</dd></div><div><dt>Range for a typical year</dt><dd>${fmt0(r50(lo))} to ${fmt0(r50(hi))}</dd></div></dl>
        ${law.slice(0, cut)}
        <details class="more"><summary>Notes and sources</summary><div class="body"><p>Pick a year above to see one year at a time. What each reform would add: the reform cards above, the <a href="#research/results">Research tab</a>, or click a county.</p>${law.slice(cut)}</div></details>`;
      return; }
    const D=st(), y=year, inF=y>=O, el=document.getElementById("thisyear"), [lo,hi]=M.stateBaseRange();
    const evs = EVENTS.filter(e=>Math.floor(e.yf)===y);
    const sofar = d3.sum(M.fut().filter(f=>f<=y), M.stateBaseline);
    el.innerHTML = `<div class="kicker">This year</div><div class="yr">${y}</div>
      <span class="chap" style="background:${inF?"rgba(44,123,182,.12)":"var(--ch-base)"};color:${inF?"#2c6fa3":"var(--warn)"}">${inF?"Forecast, current law":"Last Census year"}</span>
      <dl>${inF ? `<dt>${esc(D.name)}, housing units permitted</dt><dd>${fmt0(r50(M.stateBaseline(y)))}</dd><dt>80% range for ${y}</dt><dd>${fmt0(r50(M.stateBaseYear(y)[0]))} to ${fmt0(r50(M.stateBaseYear(y)[1]))}</dd>`
        : `<dt>${esc(D.name)}, housing units permitted (Census)</dt><dd>${fmt0(D.state_permits[M.yi(y)])}</dd>`}</dl>
      ${inF?`<div class="kicker">Permitted ${y===O?"in "+O:O+"-"+y}</div><div class="counter">${fmt0(r50(sofar))}</div>`:`<p class="foot">Pick a forecast year to see the current-law forecast.</p>`}
      ${evs.length?`<ul class="evlist">${evs.map(e=>`<li><b>${e.city||D.name}</b>: ${esc(e.id)}${e.verify?" <i>(to verify)</i>":""}</li>`).join("")}</ul>`:""}
      ${window.SCENARIOS && window.SCENARIOS.states[D.fips] ? `<p class="foot">What each reform would add: <a href="#research/results">Research tab</a>, or click a county.</p>` : ""}<div id="statesum">${stateSummary()}</div>${lawAndHow()}`;
  }
  function drawYearButtons(){
    const el=document.getElementById("yearbtns");
    el.innerHTML = `<button aria-pressed="${year===FIVE}" data-y="${FIVE}" title="The five forecast years together">${O}-${END}</button>` + YEAR_CHOICES.map(y=>`<button aria-pressed="${y===year}" data-y="${y}" title="${y<O?"Last Census year (actual permits)":"Forecast"}">${y}${y<O?" · Census":""}</button>`).join("");
    el.querySelectorAll("button").forEach(b=>b.onclick=()=>setYear(+b.dataset.y));
  }
  function drawNote(){
    const m=st().baseline.method;
    document.getElementById("ex-originnote").innerHTML = `${LAST_HIST}: Census permits. ${O}-${END}: current law, the tested baseline. ${st().baseline.national ? `Arizona's own method, the one that forecast its own counties best (the national method is shown dotted as a check)` : `The same method for every state, the one that forecast best across every county in the country`}: ${m.method==="trend"?`the trend of the last ${m.years} years`:m.method==="damped"?`the trend of the last ${m.years} years, fading each year ahead`:`the average of the last ${m.years} years`}.`;
  }

  // --- History check ---
  /** Draw the history check: each past five-year forecast against what was permitted, and the methods' scores. */
  function drawHistory(){
    const D=st(), B=D.baseline, el=document.getElementById("history");
    // The method used is the same in every state (D-143); the state's own scores are shown beside it as evidence.
    // The scores are national (every county in the country), the test that chose the one method all states use (D-143).
    // The method was chosen nationally (D-143); the table shows how each method did in this state.
    const used = B.method, same = r => r.method===used.method && r.years===used.years;
    const best = B.backtest.find(same) || B.backtest[0];
    el.innerHTML = `<button class="btn ghost small histclose" style="float:right">Close</button><div class="grid cols"><div><h3>Each forecast against what happened</h3><p class="sub">${B.national?"Arizona's own method's":"The national method's"} past forecasts for ${esc(D.name)}: standing in each year from 2009 to 2020, it forecast the next five years' total from the years before.</p><svg id="histchart" viewBox="0 0 520 240"></svg><div class="legend"><span><i style="background:var(--ink)"></i>Actual five-year total</span><span><i style="background:var(--data)"></i>Forecast</span></div></div>
      <div><h3>How each method did in ${esc(D.name)}</h3><p class="sub">We tested five methods on every county in the country and chose the one that missed least for every state${B.national?"; Arizona uses the one that missed least on its own counties, marked below":", this one included"}. Below, each method's typical miss on ${esc(D.name)}'s ${fmt0(B.backtest[0].forecasts_scored)} county forecasts, lower is better:</p>
      <div class="tablewrap"><table><thead><tr><th>Method</th><th class="n">Typical miss, ${esc(D.name)}</th></tr></thead><tbody>${B.backtest.map(r=>`<tr${r===best?' style="font-weight:700"':""}><td>${r.method==="trend"?"Trend":r.method==="damped"?"Fading trend":"Average"}, last ${r.years} years${r===best?(B.national?" ✓ used in Arizona":" ✓ used everywhere"):B.national&&r.method===B.national.method.method&&r.years===B.national.method.years?", used everywhere else":""}</td><td class="n">${r.typical_miss.toFixed(2)}</td></tr>`).join("")}</tbody></table></div>
      <p class="foot">A flat average misses lasting growth or decline, as the chart shows. Why one method serves every state, and why Arizona uses its own: notebook 14.</p></div></div>`;
    const svg=d3.select("#histchart"), x=d3.scaleBand(B.checks.map(c=>c.origin),[44,510]).padding(0.25), y=d3.scaleLinear([0,d3.max(B.checks,c=>Math.max(c.actual,c.forecast))*1.1],[210,10]).nice();
    svg.append("g").attr("class","axis").attr("transform","translate(0,210)").call(d3.axisBottom(x).tickValues(B.checks.map(c=>c.origin).filter((o,i)=>i%2===0)));
    svg.append("g").attr("class","axis").attr("transform","translate(44,0)").call(d3.axisLeft(y).ticks(4).tickFormat(d3.format("~s")));
    svg.append("g").selectAll("rect").data(B.checks).join("rect").attr("x",c=>x(c.origin)).attr("width",x.bandwidth()).attr("y",c=>y(c.actual)).attr("height",c=>210-y(c.actual)).attr("fill","var(--ink)").attr("opacity",.75)
      .append("title").text(c=>`From ${c.origin}: forecast ${fmt0(c.forecast)}, actual ${fmt0(c.actual)}`);
    svg.append("g").selectAll("line").data(B.checks).join("line").attr("x1",c=>x(c.origin)-3).attr("x2",c=>x(c.origin)+x.bandwidth()+3).attr("y1",c=>y(c.forecast)).attr("y2",c=>y(c.forecast)).attr("stroke","var(--data)").attr("stroke-width",3);
  }

  // --- Counties: every county, or one county's detail ---
  function toggleCounty(id){ if(!st().counties[id]) return; selCounty = selCounty===id ? null : id; cpaths.filter(d=>cid(d)===selCounty).raise(); drawMap(); drawCountyInfo(); if(selCounty) simTab("countyinfo"); }
  /** The model's added units for a county, by reform, as table cells. */
  const reformCells = c => REFORMS.map(([k])=>{ const v=countyValue(c,k), on={fee_homes:"fee",mid_homes:"mid",adu_homes:"adu"}[k]===active && selected.length===1; return `<td class="n${on?" on":""}">${v!=null?"+"+fmt0(r50(v)):"–"}</td>`; }).join("");
  let countiesOpen = null;   // the state whose full county list is open; otherwise the top five are shown
  function drawCountyInfo(){
    const D=st(), el=document.getElementById("countyinfo"), yrs=`${O}-${END}`, has=!!stateResults();   // every state with results shows the reforms
    const RK = {fee_homes:"fee", mid_homes:"mid", adu_homes:"adu"};
    const na = has && !verdicts();   // national-data state: the reforms are not analysed, so their columns are greyed
    const head = `<th class="n">${na ? "National preview, a year" : "Current law, a year"}</th>`+(has?REFORMS.map(([key])=>{ const k=RK[key]; return `<th class="n${na ? " na" : k===active && selected.length===1?" on":""}" style="--c:var(--${INFO[k].tok});--c-ink:var(--${INFO[k].tok}-ink)"><span class="rk">Reform ${INFO[k].n}</span><span class="rn">${INFO[k].title.replace(" (ADUs)","<br>(ADUs)").replace("fee reduction","fee<br>reduction").replace(" per lot","<br>per lot")}</span><span class="ru">added, 5 years</span></th>`; }).join(""):"");
    if(!selCounty){
      const all = M.COUNTY_IDS.filter(inMetro).sort((a,b)=>M.baseLevel(b)-M.baseLevel(a)), open = countiesOpen===D.fips, rows = open ? all : all.slice(0,5);
      el.innerHTML = `<h4 class="t-title" style="margin:0 0 var(--s2)">${metroSel==="all" ? "All counties" : METRO[metroSel]}</h4><p class="sub">Housing units permitted a year under current law, ${yrs}${na ? `, from national data only. The challenge's reforms are not analyzed for this state` : has?`, and the added units permitted over five years under each of the challenge's reforms (the simulation's middle; the model's results, compared one at a time and not to be added; they follow the sliders above)`:""}. Click a county on the map for detail.</p>
        <p class="scrollhint">Scroll sideways for all 3 reforms →</p>
        <div class="tablewrap flush"><table class="data"><thead><tr><th>County</th>${head}</tr></thead><tbody>${rows.map(c=>`<tr><td class="first">${D.counties[c].name}</td><td class="n">${fmt0(r50(M.baseLevel(c)))}</td>${na ? REFORMS.map(()=>`<td class="n na">–</td>`).join("") : has?reformCells(c):""}</tr>`).join("")}</tbody></table></div>`+
        (all.length>5 ? `<div class="tablefoot"><button class="btn" id="countiesmore">${open ? "Show the top five" : `Show all ${all.length} counties`}</button></div>` : "")+
        (D.balance_of_state.some(v=>v>0) ? `<p class="foot">Some counties do not report to the Census; their permits are in its "balance of state" estimate, included in the statewide figures but not in this table.</p>` : "");
      const more = document.getElementById("countiesmore");
      if(more) more.onclick=()=>{ countiesOpen = open ? null : D.fips; drawCountyInfo(); };
      return;
    }
    const C0=D.counties[selCounty], m=modelCounty(selCounty);
    const places = M.PLACES.filter(p=>p.county===selCounty).sort((a,b)=>M.placeBaseLevel(b)-M.placeBaseLevel(a)).slice(0,8);
    el.innerHTML = `<div class="kicker">County detail</div><h3 style="font-size:24px">${C0.name} County</h3>
      <p class="sub">${fmt0(C0.sf_homes)} single-family homes · median home value ${C0.median_value?"$"+fmt0(C0.median_value):"–"} · current law about ${fmt0(r50(M.baseLevel(selCounty)))} housing units permitted a year</p>
      ${m && verdicts() ? `<div class="grid cols3" style="margin:10px 0">${REFORMS.map(([k,n,col])=>`<div class="card" style="border-top:4px solid var(${col});padding:10px 14px"><div class="kicker">${n}</div><div style="font-family:var(--serif);font-size:26px;font-weight:700;color:var(${col})">+${fmt0(r50(countyValue(selCounty,k)))}</div><p class="sub" style="margin:0">added units permitted, ${yrs}${!atDefaults({fee_homes:"fee",mid_homes:"mid",adu_homes:"adu"}[k])?" (as proposed)":""}</p></div>`).join("")}</div>
        ${READY.has(D.fips) ? `<p><a class="btn ghost small" href="#project/${D.fips}/${selCounty}/${active}">See this county's Pro Forma →</a></p>` : ""}` : ""}
      <div class="tablewrap"><table><thead><tr><th>Place</th><th class="n">Permits ${LAST_HIST}</th><th class="n">Current law, a year</th></tr></thead><tbody>${places.map(p=>`<tr><td>${esc(p.name)}</td><td class="n">${fmt0(p.permits[M.yi(LAST_HIST)])}</td><td class="n">${fmt0(r50(M.placeBaseLevel(p)))}</td></tr>`).join("")}</tbody></table></div>
      <button class="btn ghost" id="allc" style="margin-top:10px">All counties</button>`;
    document.getElementById("allc").onclick=()=>toggleCounty(selCounty);
  }

  // --- Refresh and year ---
  function refresh(){ scales(); drawMap(); drawThisYear(); drawYearButtons(); drawNote(); drawCountyInfo(); }
  /** Show year v on the map and the this-year panel. */
  function setYear(v){ year = v===FIVE ? FIVE : Math.max(LAST_HIST,Math.min(END,v)); scales(); drawMap(); hideTip(); drawThisYear(); drawYearButtons(); }

  // --- Other states: baseline available, no state pack yet ---
  function renderOther(f, missing){
    const el=document.getElementById("ex-other"), name=nameOf(f);
    el.innerHTML = `<section style="padding-top:4px"><div class="kicker">${esc(name)} · forecast only</div>
      <h2>${esc(name)}'s forecast comes from national data; its reform results need its current housing laws</h2>
      ${missing ? `<p class="limits">This state's rough results haven't been built on this computer yet: run <code>scripts/build_rough_states.sh</code> (after <code>scripts/get_data.sh</code>).</p>` : ""}
      <p class="dek">The baseline runs for every state from the Census county files, with one method everywhere but Arizona: each county held at its average of the last three years (Arizona uses its own best-fitting method). The reform results also need the state's current housing laws: what state law already allows for ADUs and 2 to 6 units, and when each law took effect. Everything else comes from national data.</p>
      <div class="grid cols"><div class="card"><h3>What is needed to add a state</h3><ul class="check">${SITE.contract.map(c=>`<li><span class="no">○</span>${esc(c.label)}${c.required?"":" (recommended)"}</li>`).join("")}</ul><p class="foot">Format: <code>config/states/TEMPLATE.yaml</code>. Arizona has a state pack; every other state runs from national data.</p></div>
      <div class="card"><h3>Try a state that is ready</h3>${SITE.states.map(s=>`<p><a class="btn" href="#policy/${s}">${esc(window.STATE_DATA[s].name)}</a></p>`).join("")}</div></div></section>`;
  }

  // --- National map: the state picker ---
  let usPaths;
  function buildUSMap(){
    const geo = topojson.feature(window.US_STATES, window.US_STATES.objects.states);
    const path = d3.geoPath(d3.geoAlbersUsa().fitSize([975,610], geo));
    usPaths = d3.select("#ex-usmap").append("g").selectAll("path").data(geo.features.filter(f=>+f.id<60)).join("path")
      .attr("class","state").attr("d",path).attr("fill",d=>STATUS[shade(d.id)][1])
      .attr("tabindex",0).attr("role","button").attr("aria-label",d=>`${d.properties.name}: ${STATUS[shade(d.id)][0]}`)
      .on("click",(e,d)=>pick(d.id)).on("keydown",(e,d)=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); pick(d.id); } });
    usPaths.append("title").text(d=>`${d.properties.name} · ${STATUS[shade(d.id)][0]}${PRECEDENTS[d.id]?` · reform precedent: ${PRECEDENTS[d.id]}`:""}`);
    // States whose past reforms we analysed: their results set the uptake rates and the first-year ramp
    // (Research, "How we calculated these numbers"). Hatched over their usual colour.
    const svg=d3.select("#ex-usmap");
    svg.append("defs").append("pattern").attr("id","prechatch").attr("patternUnits","userSpaceOnUse").attr("width",8).attr("height",8).attr("patternTransform","rotate(45)")
      .append("line").attr("x1",0).attr("y1",0).attr("x2",0).attr("y2",8).attr("stroke","var(--ink)").attr("stroke-width",2).attr("opacity",.55);
    svg.append("g").attr("pointer-events","none").selectAll("path").data(geo.features.filter(f=>PRECEDENTS[f.id])).join("path")
      .attr("d",path).attr("fill","url(#prechatch)").attr("stroke","var(--ink)").attr("stroke-width",1.2);
    document.getElementById("ex-uslegend").innerHTML = ["ready","rough"].map(k=>`<span><i style="background:${STATUS[k][1]}"></i>${STATUS[k][0]}</span>`).join("")+
      `<span><i style="background:repeating-linear-gradient(45deg,var(--ink) 0 2px,transparent 2px 6px);opacity:.7"></i>Reform precedent we analysed (${Object.keys(PRECEDENTS).map(f=>nameOf(f)).join(", ")})</span>`;
  }
  let collapsed=false;   // the full U.S. map stays open after a state is picked (Jacob, 2026-11-22); scroll up to pick another
  /** Scroll to the first step shown below the state: the reform cards, or the map where a state has none. */
  function toNextStep(){ const r=document.getElementById("reforms"), o=document.getElementById("ex-other");
    const el = !o.classList.contains("hidden") ? o : !r.classList.contains("hidden") ? r : document.getElementById("step3h");
    el.scrollIntoView({behavior:"smooth", block:"start"}); }
  function pick(f){ location.hash="policy/"+f; setTimeout(toNextStep,30); }
  function drawStrip(f){
    document.getElementById("ex-natstrip").innerHTML = `<div class="card row" style="padding:10px 16px"><b style="font-family:var(--serif);font-size:20px">${esc(nameOf(f))}</b><span style="flex:1"></span><button class="btn ghost small" id="ex-expand">Change state on the map ▾</button></div>`;
    document.getElementById("ex-expand").onclick=()=>{ collapsed=false; setCollapsed(); };
  }
  function setCollapsed(){ document.getElementById("ex-natfull").classList.toggle("hidden",collapsed); document.getElementById("ex-natstrip").classList.toggle("hidden",!collapsed); }
  /** The full-model state's card in one short paragraph, like the national-data states' (the answer from the runs;
   *  the detail is on Home, Research and below). */
  function mapCardSummary(f){
    const S = window.SCENARIOS && window.SCENARIOS.states[f];
    if(!S || !S.simulation) return "";
    const by = Object.fromEntries(S.scenarios.map(x=>[x.key,x])), keys = ["fee","mid","adu"].filter(k=>by[k]);
    const SHORT = {fee:"halving fees", mid:"allowing 2 to 6 units per lot", adu:"an ADU on every lot"};
    const group = leadGroup(by, keys), behind = keys.filter(k=>!group.includes(k));
    const lead = group.length === 1 ? `${SHORT[group[0]][0].toUpperCase()+SHORT[group[0]].slice(1)} adds the most housing units`
      : group.length === 2 ? `${SHORT[group[0]][0].toUpperCase()+SHORT[group[0]].slice(1)} and ${SHORT[group[1]]} add about as many housing units as each other${behind.length ? `, well ahead of ${behind.map(k=>SHORT[k]).join(" and ")}` : ""}`
      : "No reform clearly adds the most housing units";
    const fee = by.fee && feeNetMiddle(S, by.fee), payers = keys.filter(k=>by[k].net_per_extra_home < 0);
    return `<p><b>State and local data.</b> In addition to national data, ${esc(nameOf(f))}'s model includes its current housing laws (HB 2720, HB 2721 and HB 2928), city fee schedules, land sales and tax rules. Across ${fmt0(S.simulation.runs)} simulated runs, ${lead.charAt(0).toLowerCase()+lead.slice(1)}.${fee > 0 ? ` The fee reduction forgoes about $${(fee/1e6).toFixed(2)} million of city fees per added unit${payers.length ? ", while the zoning reforms pay the public back" : ""}.` : ""}</p>`;
  }
  function drawStateInfo(f){
    usPaths.classed("sel",d=>d.id===f).filter(d=>d.id===f).raise();
    const k=kind(f), D=usable(f)?window.STATE_DATA[f]:null;
    const about = k==="ready" ? "The worked example: current law includes HB 2720 (ADUs in cities over 75,000), HB 2721 (middle housing near downtowns) and HB 2928 (ADUs on county land)."
      : k==="rough" ? "<b>National data.</b> This state uses public data available for every state. It does not include the state's housing laws or the local data used for Arizona, so its map shows each reform county by county as a demonstration, not a reviewed estimate; the reform cards and rankings are shown only for Arizona." : "";
    document.getElementById("ex-statebrief").innerHTML = k==="ready" ? `<b>State and local data:</b> ${esc(nameOf(f))}'s current housing laws (HB 2720, HB 2721, HB 2928), city fee schedules, land, sales and tax rules, on top of national data.`
      : k==="rough" ? "<b>National data:</b> public data available for every state, without the state's housing laws or Arizona's local data. The map shows each reform as a demonstration, not a reviewed estimate."
      : "<b>National data:</b> the forecast runs from national data; the reform results need the state's current housing laws.";
    document.getElementById("ex-stateinfo").innerHTML = k==="none" ? `<p>The forecast runs here from national data; the reform results need the state's current housing laws.</p>`
       : k==="rough" ? `<p>${about}</p>` : mapCardSummary(f);
    document.getElementById("seestate").textContent = `See ${nameOf(f)} ↓`;
    document.getElementById("aboutstate").textContent = `About ${nameOf(f)}'s model`;
    const sh=document.getElementById("show-state"); if(sh) sh.textContent = nameOf(f);
  }
  document.addEventListener("click",e=>{ if(e.target.closest("[data-scroll-xbar]")) toNextStep(); });

  // --- Wiring ---
  function build(){
    shell(); buildUSMap(); buildChart(); wireMapControls();
    document.getElementById("bracket").onchange=e=>{ showBracket=e.target.checked; updateNumbers(true); };
    document.querySelectorAll("#chartmode button").forEach(b=>b.onclick=()=>{ chartMode=b.dataset.cm; document.querySelectorAll("#chartmode button").forEach(x=>x.setAttribute("aria-pressed",x===b)); updateNumbers(true); });
    document.getElementById("resetadj").onclick=()=>{ EST_DIALS(active).forEach(d=>settings[active][d.k]=defaultsNow[active][d.k]); compute(active); syncDials(active); updateNumbers(true); };
    document.getElementById("ex-state").onchange=e=>{ location.hash = "policy/"+e.target.value; };
    // "How this forecast is made" and "About <state>'s model" open their notes; "Change ↑" goes back to the choices.
    const tog=(btnId, boxId)=>{ const b=document.getElementById(btnId); b.onclick=()=>{ const box=document.getElementById(boxId), open=box.hidden; box.hidden=!open; b.setAttribute("aria-expanded", String(open)); }; };
    tog("methodbtn","method"); tog("aboutstate","stateinfo-box");
    document.getElementById("tab-policy").addEventListener("click", e=>{ if(e.target.closest("[data-to-setup]")){ e.preventDefault(); document.getElementById("setup").scrollIntoView({behavior:"smooth", block:"start"}); } });
    // The chart is drawn at its box's width: redraw it when the width changes.
    let rz=null, lastW=0; window.addEventListener("resize", ()=>{ clearTimeout(rz); rz=setTimeout(()=>{ const box=document.getElementById("chartbox"); if(!box || !CH || !stateResults() || box.clientWidth===lastW) return; lastW=box.clientWidth; buildChart(); CH.key=null; updateChart(false); }, 150); });
    document.getElementById("compareall").onchange=e=>{ selected = e.target.checked ? [...DIALS.KEYS] : [active]; syncCards(); drawAdjust(); updateNumbers(true); };
    document.querySelectorAll("#simtabs [data-tab]").forEach(b=>b.onclick=()=>simTab(b.dataset.tab));
    // Metro size: both sets of buttons and the table's rows select a group.
    document.getElementById("tab-policy").addEventListener("click", e=>{ const b=e.target.closest("[data-m]"); if(b && !b.disabled) setMetro(b.dataset.m); });
    document.getElementById("tab-policy").addEventListener("keydown", e=>{ const r=e.target.closest("tr[data-m]"); if(r && (e.key==="Enter"||e.key===" ")){ e.preventDefault(); setMetro(r.dataset.m); } });
    // The side panel is redrawn with the year, so its "How well does this baseline forecast?" link is caught here:
    // it opens the forecast check below the map and scrolls to it.
    document.getElementById("history").addEventListener("click", e=>{ if(e.target.closest(".histclose")) document.getElementById("history").classList.add("hidden"); });
    document.getElementById("mapsource").addEventListener("click", e=>{ if(!e.target.closest(".histlink")) return; e.preventDefault();
      const h=document.getElementById("history"); h.classList.remove("hidden"); drawHistory(); h.scrollIntoView({behavior:"smooth", block:"start"}); });
    // The Five-years card's "Show all sources" link opens the full list below the map.
    document.getElementById("allsources").addEventListener("click", e=>{ if(e.target.closest(".srcclose")) document.getElementById("allsources").classList.add("hidden"); });
    document.getElementById("thisyear").addEventListener("click", e=>{ if(e.target.closest(".sumback")){ e.preventDefault(); if(selCounty) toggleCounty(selCounty); return; }
      const link=e.target.closest(".srclink"); if(!link) return; e.preventDefault();
      const c=document.getElementById("allsources"); c.classList.remove("hidden"); drawAllSources(link.dataset.only); c.scrollIntoView({behavior:"smooth", block:"start"}); });
    built=true;
  }
  /** Load state f into every part of the page. */
  function loadState(f){
    fips=f; M.setState(f); selCounty=null; year=FIVE; buildMap();
    if(metroSel!=="all" && !metroHas(metroSel)) metroSel="all";
    syncMetro(); refresh(); loadReforms();
    if(!document.getElementById("history").classList.contains("hidden")) drawHistory();
    if(!document.getElementById("allsources").classList.contains("hidden")) drawAllSources();
  }
  function show(f){
    if(kind(f)==="rough" && !loaded(f)){ loadRough(f, ok=>{ if(ok) show(f); else { drawStateInfo(f); drawStrip(f); setCollapsed(); document.getElementById("ex-state").value=f;
      document.getElementById("ex-state-page").classList.add("hidden");
      document.getElementById("ex-other").classList.remove("hidden"); renderOther(f, true); } }); return; }
    drawStateInfo(f); drawStrip(f); setCollapsed();
    if(usPaths) usPaths.attr("stroke", d=>d.id===f ? "var(--ink)" : null).attr("stroke-width", d=>d.id===f ? 3 : null).filter(d=>d.id===f).raise();   // outline the state shown
    const ready = usable(f);
    document.getElementById("ex-state").value = f;
    document.getElementById("ex-state-page").classList.toggle("hidden", !ready);
    document.getElementById("ex-other").classList.toggle("hidden", ready);
    if(!ready){ renderOther(f); return; }
    if(f!==fips || !cpaths) loadState(f);
  }
  RENDER.policy = build;
  RENDER.policy_sub = sub => { const f = sub && /^\d\d$/.test(sub) && +sub<60 ? sub : SITE.states[0]; show(f); };
  return { refresh: ()=>{ if(built && cpaths){ refresh(); if(stateResults()) updateNumbers(false); } } };
})();
