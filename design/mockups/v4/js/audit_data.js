"use strict";
/** @file Draw the Audit and Data tabs, where a reader checks the model and sees which data get in.

   HousingCast asks to be trusted only as far as it can be checked. The Audit tab lets a reader run
   the checks themselves and see the hypotheses the team committed to before testing; the Data tab
   shows every data source with its fingerprint check, lets a reader add data or a state, and keeps a
   log of what was accepted or rejected and why. Why it matters: these two tabs are where a judge or
   legislator can verify the work instead of taking it on faith.
   Audit: A2, D-038, D-042. Data: A3, D-039, D-043.
   Audit runs the checks in checks.js and shows the hypotheses, forward predictions and model health;
   Data shows the intake pages (intake.js), the data log, the source digest, releases and documents. */

// --- Audit tab ---
// Four sections, each reachable by its own address (#audit/<section>).
const AUDIT_SECTIONS = [["run","Run checks"],["hypotheses","Hypotheses"],["predictions","Sealed and forward predictions"],["health","Model health"]];
// Whether the Hypotheses section shows example results.
let showExample=false;
/** Draw the Audit tab's frame; audit_sub fills in the chosen section. */
RENDER.audit = function(){
  document.getElementById("tab-audit").innerHTML = `<div class="wrap"><section style="padding-bottom:10px"><div class="kicker">Audit</div><h1>Run the checks yourself</h1>
    <p class="dek">Preset checks on the data, the model and the pre-registration run here, in your browser. Add your own. These checks show the code does what it says and how the method performed where we know the outcome; <b>they cannot show that Arizona's future will match.</b></p><div class="subnav" id="au-nav"></div></section><div id="au-body"></div></div>`;
};
/** Show one Audit section: run checks, hypotheses, predictions or model health. */
RENDER.audit_sub = function(sub){
  const cur = AUDIT_SECTIONS.some(s=>s[0]===sub) ? sub : "run";
  subnav(document.getElementById("au-nav"), AUDIT_SECTIONS, cur, k=>location.hash="audit/"+k);
  const el=document.getElementById("au-body");
  ({run:auditRun, hypotheses:auditScoreboard, predictions:auditPredictions, health:auditHealth})[cur](el);
};
// Labels and colours for check results.
const RES_LAB={pass:"Passed",fail:"Failed",warn:"Passed with notes"}, RES_CLS={pass:"st-pass",fail:"st-fail",warn:"st-rev"};
/**
 * Draw "Run checks": every check with its result, a form to add your own, and checks suggested by AI.
 * @param {HTMLElement} el - The section's container; redrawn after every change.
 */
function auditRun(el){
  const C=CHECKS, all=C.all(), groups=[...new Set(all.map(c=>c.group))];
  const runnable=all.filter(c=>!c.blocked), ran=runnable.filter(c=>C.results[c.id]);
  const n=k=>ran.filter(c=>C.results[c.id].result===k).length;
  el.innerHTML = `<section>
    <div class="statebar"><button class="btn" id="runall">▶ Run all ${runnable.length} checks</button>
      <span><span class="status st-pass">${n("pass")} passed</span> <span class="status st-rev">${n("warn")} with notes</span> <span class="status st-fail">${n("fail")} failed</span> <span class="status st-wait">${runnable.length-ran.length} not run</span> <span class="status st-wait">${all.length-runnable.length} waiting for the model</span></span>
      <span style="flex:1"></span><button class="btn ghost small" id="export" ${ran.length?"":"disabled"}>Download results</button></div>
    <p class="sub">${REAL} Data, model and pre-registration checks really run. Model checks test the page's illustrative model, so they check behavior, not accuracy. Built from commit ${esc(SITE.commit||"")}.</p>
    ${groups.map(g=>`<h3 style="margin:22px 0 6px">${g}</h3><div class="tablewrap"><table><tbody>${all.filter(c=>c.group===g).map(c=>{ const r=C.results[c.id];
      return `<tr><td style="width:56px"><b>${esc(c.id)}</b></td><td><b>${esc(c.name)}</b>${c.source?` <span class="status st-rev">${c.source==="ai"?"exploratory · suggested by AI":"exploratory"} · ${esc(c.added)}</span>`:""}<div class="sub" style="margin:2px 0 0">${esc(c.what)}</div>${r?`<div style="font-size:13px;margin-top:4px">${esc(r.detail)} <span class="sub">(${r.ms.toFixed(0)} ms, ${r.at})</span>${r.result==="fail"?` <button class="explain" data-exp="${esc(c.id)}">✦ Explain</button>`:""}</div>`:""}</td>
        <td style="width:150px;text-align:right;white-space:nowrap">${c.blocked?`<span class="status st-wait" title="${esc(c.blocked)}">waiting for the model</span>`:`${r?`<span class="status ${RES_CLS[r.result]}">${RES_LAB[r.result]}</span> `:""}<button class="btn ghost small" data-run="${esc(c.id)}">Run</button>`}${c.source?` <button class="btn ghost small" data-del="${esc(c.id)}" title="Remove">×</button>`:""}</td></tr>`; }).join("")}</tbody></table></div>
      ${g==="Hypotheses"?`<p class="foot">H1-H7 run on the model's outputs after the first full run (CP2, Nov 26). Their pass marks are fixed: see the Hypotheses tab.</p>`:""}`).join("")}
    <div class="grid cols2" style="margin-top:24px">
      <div class="card"><h3>Add a check</h3><p class="sub">Your checks are exploratory, dated today, and can't change a pre-registered test (D-038). Saved in this browser.</p>
        <div class="grid" style="gap:8px"><input type="text" id="nc-name" placeholder="Name, e.g. Phoenix stays the largest permitter">
          <select id="nc-metric">${Object.entries(C.METRICS).map(([k,m])=>`<option value="${k}">${m.label}</option>`).join("")}</select><div class="row" id="nc-params"></div>
          <div class="row"><select id="nc-op"><option value="ge">at least</option><option value="le">at most</option><option value="between">between</option></select><input type="text" id="nc-a" placeholder="value" style="width:110px"><input type="text" id="nc-b" placeholder="and" style="width:110px" class="hidden"></div>
          <div class="row"><button class="btn" id="nc-add">Add and run</button><span class="sub" id="nc-preview" style="margin:0"></span></div></div></div>
      <div class="card"><h3>${AIT} Suggested by AI</h3><p class="sub">The model you've chosen in ✦ Ask AI (on this computer) reads the public project documents and the current values, and suggests exploratory checks. You approve or dismiss each; approved checks run like your own. Larger models suggest better checks.</p>
        <div class="row" style="margin-bottom:6px"><button class="btn small" id="sg-go" ${LLM.firstAvailable()||CHAT.S.ref?"":"disabled"}>✦ Suggest checks</button><span class="sub" id="sg-status" style="margin:0">${LLM.firstAvailable()||CHAT.S.ref?"Using "+esc(LLM.label(CHAT.S.ref&&LLM.available(CHAT.S.ref)?CHAT.S.ref:LLM.firstAvailable()))+".":'Choose a model first: ✦ Ask AI → ⚙.'}</span></div><div id="sugg"></div></div></div></section>`;
  // Buttons: run, delete, explain and export.
  const rerun=()=>auditRun(el);
  el.querySelector("#runall").onclick=()=>{ runnable.forEach(c=>C.runOne(c.id)); rerun(); };
  el.querySelectorAll("[data-run]").forEach(b=>b.onclick=()=>{ C.runOne(b.dataset.run); rerun(); });
  el.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{ const i=C.userChecks.findIndex(u=>u.id===b.dataset.del); if(i>=0){ C.userChecks.splice(i,1); C.save(); } rerun(); });
  el.querySelectorAll("[data-exp]").forEach(b=>b.onclick=()=>{ const c=all.find(x=>x.id===b.dataset.exp); AI.open({type:"check", check:c, res:C.results[c.id]}); });
  el.querySelector("#export").onclick=()=>{ const out={commit:SITE.commit, built:SITE.built, run_at:new Date().toISOString(), results:ran.map(c=>({id:c.id,group:c.group,name:c.name,...C.results[c.id]}))};
    try { const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:"application/json"})); a.download="housingcast_checks.json"; document.body.appendChild(a); a.click(); a.remove(); } catch(e){} };
  // The add-a-check form: parameter menus for the chosen metric, a live preview, and Add.
  const params=()=>{ const m=C.METRICS[el.querySelector("#nc-metric").value];
    el.querySelector("#nc-params").innerHTML = m.params.map(p=> p==="reform"?`<select data-p="reform">${MODEL.PKEYS.map(k=>`<option value="${k}">${MODEL.POLICIES[k].name}</option>`).join("")}</select>`
      : p==="county"?`<select data-p="county">${MODEL.COUNTY_IDS.map(c=>`<option value="${c}">${AZD.counties[c].name}</option>`).join("")}</select>`
      : p==="place"?`<select data-p="place">${C.places.map(x=>`<option value="${x.key}" ${x.name==="Phoenix"?"selected":""}>${esc(x.name)}</option>`).join("")}</select>`
      : p==="city"?`<select data-p="city"><option>Mesa</option><option>Tempe</option></select>`
      : `<select data-p="year">${AZD.years.slice().reverse().map(y=>`<option>${y}</option>`).join("")}</select>`).join(""); preview(); };
  // The check as the form currently describes it (commas in numbers are ignored).
  const spec=()=>{ const s={metric:el.querySelector("#nc-metric").value, params:{}, op:el.querySelector("#nc-op").value, a:+String(el.querySelector("#nc-a").value).replace(/,/g,""), b:+String(el.querySelector("#nc-b").value).replace(/,/g,"")};
    el.querySelectorAll("#nc-params [data-p]").forEach(x=>s.params[x.dataset.p]=x.dataset.p==="year"?+x.value:x.value); return s; };
  // Show the metric's current value beside the form, and the second box only for "between".
  const preview=()=>{ const s=spec(); el.querySelector("#nc-b").classList.toggle("hidden", s.op!=="between"); const v=C.METRICS[s.metric].f(s.params); el.querySelector("#nc-preview").textContent = v===undefined?"":`Current value: ${fmt(Math.round(v*10)/10)}`; };
  el.querySelector("#nc-metric").onchange=params; el.querySelector("#nc-op").onchange=preview; el.querySelector("#nc-params").onchange=preview; params();
  const today=new Date().toISOString().slice(0,10), nextId=()=>"U-"+String(C.userChecks.length+1).padStart(2,"0")+"-"+Date.now().toString(36).slice(-3);
  el.querySelector("#nc-add").onclick=()=>{ const s=spec(); if(isNaN(s.a)||String(el.querySelector("#nc-a").value).trim()==="") { el.querySelector("#nc-preview").textContent="Enter a value."; return; }
    const id=nextId(); C.userChecks.push({...s, id, name:el.querySelector("#nc-name").value.trim()||C.describe(s), source:"hand", added:today}); C.save(); C.runOne(id); rerun(); };
  // Suggestions from the AI model: accept (added as exploratory) or dismiss.
  const sg=el.querySelector("#sugg"), pending=C.SUGGESTED.filter(s=>!C.userChecks.some(u=>u.from===s.id) && !s.dismissed);
  sg.innerHTML = pending.map(s=>`<div style="border-bottom:1px solid var(--rule);padding:10px 0" data-s="${s.id}"><b>${esc(s.name)}</b><p style="margin:4px 0;font-size:13px">${esc(C.describe(s))}. <span class="sub">Why: ${esc(s.why)}</span></p><div class="row"><button class="btn small" data-a="ok">Approve and run</button><button class="btn ghost small" data-a="no">Dismiss</button></div></div>`).join("");
  sg.querySelectorAll("[data-s]").forEach(d=>d.querySelectorAll("button").forEach(b=>b.onclick=()=>{ const s=C.SUGGESTED.find(x=>x.id===d.dataset.s);
    if(b.dataset.a==="ok"){ const id=nextId(); C.userChecks.push({metric:s.metric,params:s.params,op:s.op,a:s.a,b:s.b,id,name:s.name,source:"ai",added:today,from:s.id}); C.save(); C.runOne(id); rerun(); }
    else { s.dismissed=true; d.innerHTML=`<p class="sub">${esc(s.name)}: dismissed ${today}.</p>`; } }));
  const go=el.querySelector("#sg-go"); if(go) go.onclick=async()=>{ const st=el.querySelector("#sg-status"); go.disabled=true; st.textContent="Asking the model…";
    try { const r=await C.suggest(); rerun(); const s2=el.querySelector("#sg-status"); if(s2) s2.textContent=`${r.count} suggestions${r.skipped?`; ${r.skipped} skipped because they didn't fit the metrics`:""}.`; }
    catch(e){ st.textContent=e.message; go.disabled=false; } };
}
/**
 * Draw "Hypotheses": each pre-registered hypothesis with its pass mark and status (or example results).
 * @param {HTMLElement} el - The section's container.
 */
function auditScoreboard(el){
  // Example results (illustrative), shown only when "Show example results" is ticked.
  const EX={H1:["pass","MAE 0.88 × benchmark (mark 0.95)"],H2:["pass","0.86 × naive; better in 5 of 6 states"],H3:["wait","Not yet testable: Arizona city records not received"],H4:["pass","Difference 1.9 per 1,000 homes, 90% interval 0.6 to 3.1"],H5:["fail","California total outside the range (predicted too low); Spearman 0.41"],H6:["rev","0.97 × equal weights: not enough; equal weights kept"],H7:["pass","Nevada and Idaho ranges include zero"]};
  const lab={wait:"Not yet run",pass:"Passed",fail:"Failed",rev:"Not adopted"}, cls={wait:"st-wait",pass:"st-pass",fail:"st-fail",rev:"st-rev"};
  el.innerHTML = `<section><div class="row between"><p class="sub" style="margin:0">Pass marks fixed ${esc(SITE.prereg_commit||"")}. ${showExample?ILL+" Example results, to show how passes and failures look.":REAL+" Current status: no test has run."}</p>
    <label class="row" style="font-size:13px"><input type="checkbox" id="exres" ${showExample?"checked":""}> Show example results</label></div>
    <div class="grid cols2" style="margin-top:14px">${SITE.prereg.hypotheses.map(h=>{ const [s,res]=showExample?EX[h.id]:["wait","Not yet run"];
      return `<div class="card"><div class="row between"><span class="hid" style="font-family:var(--serif);font-size:24px;font-weight:700;color:var(--accent)">${h.id}</span><span class="status ${cls[s]}">${lab[s]}</span></div><p style="margin:6px 0"><b>${esc(h.claim)}</b></p><p class="sub" style="margin:0"><b>Pass mark:</b> ${esc(h.pass)}</p><p style="font-size:13px;margin:8px 0 0">${esc(res)}</p></div>`; }).join("")}</div></section>`;
  document.getElementById("exres").onchange=e=>{ showExample=e.target.checked; auditScoreboard(el); };
}
/**
 * Draw "Sealed and forward predictions": the forward tests still to record, and how a scored one will look (illustrative).
 * @param {HTMLElement} el - The section's container.
 */
function auditPredictions(el){
  const fp=SITE.prereg.forward_predictions||{};
  const rows=[["Washington","2023 statewide ADU and middle housing laws","washington"],["Colorado","2024 ADU and transit-parking laws","colorado"],["Arizona HB 2720 (H3)","Covered cities without earlier local ordinances","arizona_hb2720"]];
  el.innerHTML = `<section><p class="dek">A forward prediction is committed to git before its outcome exists, then scored by the release that made it. Frozen predictions stay frozen (A3 §6).</p>
    <div class="grid cols3">${rows.map(([n,d])=>`<div class="card"><div class="kicker">Forward test</div><h3>${n}</h3><p class="sub">${d}</p><span class="status st-wait">Not yet recorded</span><p class="foot">Due at CP3 (December 4, 2026). ${REAL} the pre-registration's slot is empty.</p></div>`).join("")}</div>
    <h3 style="margin-top:24px">How a scored prediction will look ${ILL}</h3>
    <div class="card"><div class="row between"><b>Colorado ADU permits, 2026</b><span class="status st-pass">Inside the range</span></div><p class="sub">Sealed Dec 2, 2026 in commit 9f3e2a1 (model v1.0). Predicted +1,900 (likely 900 to 3,400). Actual: +2,350 (Colorado state data, Jan 2027). Scored by v1.0, then added to training in v1.1.</p></div></section>`;
}
/**
 * Draw "Model health": example charts of held-out error by release and movement of the headline (illustrative).
 * @param {HTMLElement} el - The section's container.
 */
function auditHealth(el){
  el.innerHTML = `<section><p class="dek">How well each release predicts states it never saw, and how far the headline moved between releases. ${ILL}</p>
    <div class="grid cols2"><div class="card health"><h3>Leave-one-state-out error by release</h3><svg id="hl1" viewBox="0 0 520 240"></svg><p class="foot">Mean absolute error per 1,000 homes. Gate 4: new data may not raise the pooled error.</p></div>
    <div class="card health"><h3>Movement of the Arizona ADU headline</h3><svg id="hl2" viewBox="0 0 520 240"></svg><p class="foot">Change in the middle estimate from the previous release. Above 10% needs a person's review (pre-registered).</p></div></div></section>`;
  const R=["v0.9","v1.0","v1.1","v1.2","v1.3"], S={Oregon:[1.9,1.7,1.6,1.6,1.5],Utah:[2.4,2.1,2.0,2.1,1.9],"New Hampshire":[1.6,1.6,1.5,1.4,1.4],Washington:[2.8,2.5,2.2,2.0,2.0],Pooled:[2.2,2.0,1.8,1.8,1.7]};
  const s1=d3.select("#hl1"), x=d3.scalePoint(R,[50,430]), y=d3.scaleLinear([1,3],[210,15]);
  s1.append("g").attr("class","axis").attr("transform","translate(0,210)").call(d3.axisBottom(x));
  s1.append("g").attr("class","axis").attr("transform","translate(50,0)").call(d3.axisLeft(y).ticks(4));
  const col=d3.scaleOrdinal(Object.keys(S),["var(--c-adu)","var(--data)","var(--c-parking)","var(--c-fees)","var(--ink)"]);
  Object.entries(S).forEach(([k,v])=>{ s1.append("path").attr("fill","none").attr("stroke",col(k)).attr("stroke-width",k==="Pooled"?3:1.6).attr("d",d3.line().x((d,i)=>x(R[i])).y(d=>y(d))(v));
    s1.append("text").attr("x",436).attr("y",y(v.at(-1))+4).attr("font-size",11).style("fill",col(k)).text(k); });
  const mv=[null,-0.04,0.07,0.03,0.12], s2=d3.select("#hl2"), y2=d3.scaleLinear([-0.15,0.15],[210,15]);
  s2.append("g").attr("class","axis").attr("transform","translate(0,"+y2(0)+")").call(d3.axisBottom(x).tickSize(0));
  s2.append("g").attr("class","axis").attr("transform","translate(50,0)").call(d3.axisLeft(y2).ticks(6).tickFormat(d3.format("+.0%")));
  [0.10,-0.10].forEach(v=>s2.append("line").attr("x1",50).attr("x2",470).attr("y1",y2(v)).attr("y2",y2(v)).attr("stroke","var(--warn)").attr("stroke-dasharray","4 3"));
  s2.append("text").attr("x",470).attr("y",y2(0.10)-4).attr("text-anchor","end").attr("font-size",11).text("review threshold");
  s2.selectAll("rect").data(mv.map((v,i)=>[R[i],v]).filter(d=>d[1]!=null)).join("rect").attr("x",d=>x(d[0])-14).attr("width",28)
    .attr("y",d=>y2(Math.max(0,d[1]))).attr("height",d=>Math.abs(y2(d[1])-y2(0))).attr("fill",d=>Math.abs(d[1])>0.10?"var(--warn)":"var(--data)");
}

// --- Data tab ---
// Six sections, each reachable by its own address (#data/<section>); the quality flags and the
// example log are shared with intake.js and the chat.
const DATA_SECTIONS = [["add","Add data"],["state","Add or update a state"],["log","Data log"],["digest","Source digest"],["releases","Releases"],["documents","Documents"]];
// Quality flags: key -> [label, meaning, whether it is a hard flag that needs a person's review].
const FLAGS = {
  duplicate:["Duplicate or overlap","The same fact is already held, or the data are derived from data we hold.",false],
  conflict:["Conflict","A value disagrees with an official source; the official source wins and the item goes to review.",true],
  confound:["Confound","Another reform or shock hit the same places and years, or pre-reform trends fail.",true],
  selective:["Selective coverage","Covers only some of a state's places.",true],
  influence:["Influence","Moves the Arizona median more than 5% (submission) or 10% (submitter, cumulative).",false],
  geomix:["Geography mix","Mixes geography levels within a state.",false],
  stale:["Stale or outlier","An old vintage, or values far outside the place's own history.",false]};
const LOG = [   // illustrative submissions (A6 §5)
  {d:"2027-05-02",who:"Census Bureau (automatic)",st:"All",ds:"Building Permits Survey, 2026 annual place files",g:["ok","ok","ok","ok"],out:"Accepted",fl:[],rel:"v1.3",note:"Opens the 2027 forecast start year (D-036)."},
  {d:"2027-03-02",who:"City planning department",st:"AZ",ds:"Mesa ADU permits, full year 2026",g:["ok","ok","ok","ok"],out:"Accepted",fl:[],rel:"v1.2",note:"Replaces the partial-year 2026 count."},
  {d:"2027-02-20",who:"University researcher",st:"WA",ds:"Spokane ADU permits 2022-2026",g:["ok","ok","ok","ok"],out:"Accepted",fl:[],rel:"v1.2",note:"Pooled held-out error fell from 1.83 to 1.79."},
  {d:"2027-02-14",who:"Advocacy group A",st:"AZ",ds:"Phoenix permits 2023 by month",g:["ok","ok","no","skip"],out:"Context only",fl:["duplicate"],rel:"—",note:"Monthly totals sum to the Census annual totals already held; one fact, one record."},
  {d:"2027-02-10",who:"University researcher",st:"OR",ds:"Portland ADU counts 2016-2025",g:["ok","ok","ok","rev"],out:"Needs review",fl:["influence"],rel:"—",note:"Moves the Arizona ADU median by 6.2%, above the 5% per-submission mark."},
  {d:"2027-02-02",who:"Unidentified submitter",st:"AZ",ds:"Scottsdale ADU permits, three neighborhoods",g:["ok","no","skip","skip"],out:"Rejected",fl:["selective"],rel:"—",note:"Covers 3 of the city's neighborhoods and no source is declared."},
  {d:"2027-01-28",who:"State housing agency",st:"CO",ds:"Statewide ADU permits 2025-2026",g:["ok","ok","ok","ok"],out:"Accepted",fl:[],rel:"v1.1",note:"First scored against the sealed Colorado forward prediction, then trained on."},
  {d:"2027-01-21",who:"City planning department",st:"AZ",ds:"Tucson casita permits 2018-2026",g:["ok","ok","rev","skip"],out:"Needs review",fl:["conflict"],rel:"—",note:"2023 total permits differ from Census by 18%; Census governs totals, city data kept for ADU counts."},
  {d:"2027-01-15",who:"University researcher",st:"ID",ds:"Boise permits with ADU flag 2019-2026",g:["ok","ok","rev","skip"],out:"Needs review",fl:["confound"],rel:"—",note:"Boise changed ADU rules in 2023; Idaho is a control state (H7), so its placebo role needs a decision."},
  {d:"2027-01-09",who:"Builders' association",st:"AZ",ds:"Development fee schedules, 12 cities",g:["ok","ok","ok","skip"],out:"Context only",fl:["stale"],rel:"—",note:"2024 schedules. Fees are inputs, not outcomes: offered as local values in Explore."},
  {d:"2026-12-18",who:"Advocacy group A",st:"AZ",ds:"Gilbert ADU permits 2020-2026",g:["ok","ok","rev","skip"],out:"Needs review",fl:["influence"],rel:"—",note:"With this group's earlier accepted data, its cumulative influence reaches 11% (mark 10%)."},
  {d:"2026-12-12",who:"University researcher",st:"UT",ds:"Salt Lake County ADU permits",g:["ok","ok","ok","no"],out:"Rejected",fl:[],rel:"—",note:"Gate 4: pooled held-out error rose from 1.98 to 2.04."},
  {d:"2026-12-05",who:"City planning department",st:"AZ",ds:"Chandler permits by city and county",g:["ok","no","skip","skip"],out:"Needs review",fl:["geomix"],rel:"—",note:"Rows mix city and county totals; Arizona uses places and county unincorporated areas."},
  {d:"2026-11-20",who:"University researcher",st:"MN",ds:"Minneapolis permits, 2010-2025",g:["ok","ok","ok","ok"],out:"Accepted",fl:["stale"],rel:"v1.0",note:"2021 is three times the city's own average; checked against the city's annual report and kept."}];
// The data log row shown in the detail panel.
let logSel=0;
/** Draw the Data tab's frame; data_sub fills in the chosen section. */
RENDER.data = function(){
  document.getElementById("tab-data").innerHTML = `<div class="wrap"><section style="padding-bottom:10px"><div class="kicker">Data</div><h1>Add data, and see what gets in</h1>
    <p class="dek">Add a dataset or a whole state; every submission is checked, flagged and logged. The model's weights change only in versioned releases, never live (A3 §6).</p><div class="subnav" id="da-nav"></div></section><div id="da-body"></div></div>`;
};
/** Show one Data section; #data/state/<FIPS> opens the state wizard for that state. */
RENDER.data_sub = function(sub){
  const [s0, arg] = (sub||"").split("/");
  const cur = DATA_SECTIONS.some(s=>s[0]===s0) ? s0 : "add";
  subnav(document.getElementById("da-nav"), DATA_SECTIONS, cur, k=>location.hash="data/"+k);
  const el=document.getElementById("da-body");
  ({add:INTAKE.renderAdd, state:e=>INTAKE.renderState(e,arg), digest:dataDigest, log:dataLog, releases:dataReleases, documents:dataDocuments})[cur](el);
};
/**
 * Draw "Source digest": each data/raw/ folder with its file count and checksum results.
 * @param {HTMLElement} el - The section's container.
 */
function dataDigest(el){
  const DESC={census_bps:["Census Building Permits Survey","Permits by place, 2010-2025, three regions","Public domain"],census_acs:["American Community Survey 5-year","Homes, values, rents, population","Public domain"],
    census_gazetteer:["Census Gazetteer","City locations","Public domain"],league_city_town:["League of Arizona Cities and Towns","City populations, counties, services","No license stated: derived values only"],
    az_city_permits:["Mesa and Tempe open data","Building permits; addresses and names removed at download","City open-data terms"]};
  el.innerHTML = `<section><p class="sub">${REAL} From <code>data/raw/download_log.tsv</code>; each file re-hashed on ${SITE.built}.</p><div class="tablewrap"><table><thead><tr><th>Source</th><th>What it gives us</th><th class="n">Files</th><th>Checksums</th><th>Downloaded</th><th>Terms</th></tr></thead><tbody>
    ${SITE.digest.map(g=>{ const d=DESC[g.folder]||[g.folder,"",""]; return `<tr><td><b>${d[0]}</b><div class="sub" style="margin:0"><code>data/raw/${g.folder}/</code></div></td><td>${d[1]}</td><td class="n">${g.files}</td><td>${g.mismatch||g.missing?`<span class="status st-fail">${g.mismatch} differ, ${g.missing} missing</span>`:`<span class="status st-pass">${g.match} match</span>`}<div class="sub" style="margin:2px 0 0">e.g. ${g.example_sha}…</div></td><td>${g.latest}</td><td>${d[2]}</td></tr>`; }).join("")}
    </tbody></table></div><p class="foot">Plus us-atlas 3.0.1 boundaries (ISC) and the challenge's data source list. Requested and not yet received: Phoenix, Tucson and Queen Creek ADU permit records; League survey of city ADU rules.</p></section>`;
}
/**
 * Draw "Data log": your submissions and the example ones, with search, filters and a detail panel.
 * @param {HTMLElement} el - The section's container.
 */
function dataLog(el){
  const outs=["All","Accepted","Needs review","Context only","Rejected"];
  const LOGALL = INTAKE.userLog.concat(LOG);
  el.innerHTML = `<section><p class="sub">${INTAKE.userLog.length?`${INTAKE.userLog.length} of your submissions (checks ${REAL}; kept until you reload) and `:""}example submissions ${ILL}. AI never sees this log (D-048). ${decLink("D-039")} <a href="#data/add">Add data →</a> ${INTAKE.userLog.length?'<button class="linkbtn" id="lexport">Download your submissions</button>':""}</p>
    <div class="row" style="margin-bottom:10px"><input type="search" id="lq" placeholder="Search the log" style="flex:1;min-width:180px">
      <select id="lo">${outs.map(o=>`<option>${o}</option>`).join("")}</select>
      <select id="lf"><option value="">Any flag</option><option value="any">Has a flag</option>${Object.entries(FLAGS).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join("")}</select>
      <select id="ls"><option value="">Any state</option>${[...new Set(LOGALL.map(r=>r.st))].sort().map(s=>`<option>${s}</option>`).join("")}</select></div>
    <div class="grid cols"><div><div class="log"><table><thead><tr><th>Date</th><th>Dataset</th><th>State</th><th>Outcome</th><th>Flags</th></tr></thead><tbody id="lbody"></tbody></table></div>
      <p class="foot" id="lcount"></p>
      <div class="legend">${Object.values(FLAGS).map(f=>`<span class="flag ${f[2]?"hard":""}" title="${esc(f[1])}">${f[0]}</span>`).join("")}</div></div>
    <div class="card" id="ldetail"></div></div></section>`;
  const outCls={"Accepted":"st-pass","Ready for the next release":"st-pass","Needs review":"st-rev","Context only":"st-wait","Rejected":"st-fail"};
  // Redraw the log table with the search and filters applied; clicking a row shows its detail.
  const draw=()=>{ const q=document.getElementById("lq").value.toLowerCase(), o=document.getElementById("lo").value, f=document.getElementById("lf").value, s=document.getElementById("ls").value;
    const rows=LOGALL.map((r,i)=>[r,i]).filter(([r])=>(!q||(r.ds+r.who+r.note).toLowerCase().includes(q))&&(o==="All"||r.out===o)&&(!f||(f==="any"?r.fl.length:r.fl.includes(f)))&&(!s||r.st===s));
    document.getElementById("lbody").innerHTML = rows.map(([r,i])=>`<tr data-i="${i}" class="${i===logSel?"sel":""}"><td style="white-space:nowrap">${r.d}</td><td>${esc(r.ds)}<div class="sub" style="margin:0">${esc(r.who)}${r.mine?' <span class="tag real">yours</span>':""}</div></td><td>${r.st}</td><td><span class="status ${outCls[r.out]||"st-wait"}">${r.out}</span></td><td>${r.fl.map(k=>`<span class="flag ${FLAGS[k][2]?"hard":""}">${FLAGS[k][0]}</span>`).join("")}</td></tr>`).join("");
    document.getElementById("lcount").textContent = `${rows.length} of ${LOGALL.length} submissions`;
    document.querySelectorAll("#lbody tr").forEach(tr=>tr.onclick=()=>{ logSel=+tr.dataset.i; draw(); detail(); }); };
  // The detail panel: the four gates and any flags for the chosen submission.
  const detail=()=>{ const r=LOGALL[logSel]||LOGALL[0], G=[["Fit","Does it match the data contract?"],["Quality","Is it complete, consistent and counted once?"],["Integrity","Is its source declared, and does it conflict, confound or carry too much influence?"],["Value","Does it help predict states the model hasn't seen?"]];
    const lab={ok:"Passed",no:"Failed",rev:"Review",skip:"Not reached / pending"};
    document.getElementById("ldetail").innerHTML = `<div class="kicker">${r.d} · ${r.st}</div><h3>${esc(r.ds)}</h3><p class="sub">${esc(r.who)} · outcome <b>${r.out}</b>${r.rel!=="—"?` · enters ${r.rel}`:""}</p>
      <div class="gates">${G.map((g,i)=>`<div class="gate ${r.g[i]}"><b>${i+1}. ${g[0]}</b>${lab[r.g[i]]}<div class="sub" style="margin:4px 0 0;font-size:11.5px">${g[1]}</div></div>`).join("")}</div>
      ${r.fl.map(k=>`<p style="margin:6px 0"><span class="flag ${FLAGS[k][2]?"hard":""}">${FLAGS[k][0]}</span> ${FLAGS[k][1]}</p>`).join("")}
      <p>${esc(r.note)}</p>`; };
  const ex=document.getElementById("lexport"); if(ex) ex.onclick=()=>{ try { const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([JSON.stringify(INTAKE.userLog,null,2)],{type:"application/json"})); a.download="housingcast_submissions.json"; document.body.appendChild(a); a.click(); a.remove(); } catch(e){} };
  ["lq","lo","lf","ls"].forEach(id=>document.getElementById(id)[id==="lq"?"oninput":"onchange"]=draw);
  draw(); detail();
}
/**
 * Draw "Releases": an illustrative timeline of model releases.
 * @param {HTMLElement} el - The section's container.
 */
function dataReleases(el){
  const R=[["v1.3","2027-05-02","Data through 2026 · forecasts 2027-2031","Census 2026 permits added; forecast start moves to 2027; HB 2720's remaining ramp-up enters the baseline. ADU headline +12%: reviewed and logged."],
    ["v1.2","2027-03-06","Data through 2025","Mesa 2026 and Spokane added. ADU range narrowed from 1,900-5,200 to 2,000-4,900."],
    ["v1.1","2027-02-01","Data through 2025","Colorado forward test scored (inside the range), then trained on."],
    ["v1.0","2026-12-10","Data through 2025 · forecasts 2026-2030","Submission release; forward predictions sealed Dec 2."],
    ["v0.9","2026-11-26","Data through 2025","First full run (CP2)."]];
  el.innerHTML = `<section><p class="sub">${ILL} Each release is a full rebuild with its data checksums, audit report and a change record. Earlier releases stay reproducible from their git tag.</p>
    <div class="timeline-v">${R.map(r=>`<div class="rel"><div class="row"><b style="font-family:var(--serif);font-size:18px">${r[0]}</b><span class="sub" style="margin:0">${r[1]} · ${r[2]}</span></div><p style="margin:4px 0 0">${r[3]}</p></div>`).join("")}</div></section>`;
}
/**
 * Draw "Documents": the reform events table (filtered by state and status), records requests and statutes.
 * @param {HTMLElement} el - The section's container.
 */
function dataDocuments(el){
  const states=[...new Set(SITE.events.map(e=>e.state))];
  el.innerHTML = `<section><h3>Reform events ${REAL}</h3><p class="sub"><code>config/reform_events.yaml</code> · ${SITE.events.length} events · dates are confirmed against statute or ordinance text before use.</p>
    <div class="row" style="margin-bottom:8px"><select id="es"><option value="">All states</option>${states.map(s=>`<option>${s}</option>`).join("")}</select><select id="ev"><option value="">Any status</option><option>verified</option><option>partly_verified</option><option>verify</option></select></div>
    <div class="log"><table><thead><tr><th>Event</th><th>Coverage</th><th>Dates</th><th>Citation</th><th>Role</th><th>Status</th></tr></thead><tbody id="ebody"></tbody></table></div>
    <div class="grid cols2" style="margin-top:22px">
      <div class="card"><h3>Records requests ${REAL}</h3><table><tbody>
        <tr><td>Phoenix</td><td>ADU permit records (A.R.S. § 39-121)</td><td>Sent Nov 2026</td><td><span class="status st-wait">awaiting reply</span></td></tr>
        <tr><td>Tucson</td><td>ADU permit records</td><td>Sent Nov 2026</td><td><span class="status st-wait">awaiting reply</span></td></tr>
        <tr><td>Queen Creek</td><td>ADU permit records</td><td>Sent Nov 2026</td><td><span class="status st-wait">awaiting reply</span></td></tr>
        <tr><td>League of Arizona Cities and Towns</td><td>City ADU rules and data</td><td>Sent Nov 2026</td><td><span class="status st-wait">awaiting reply</span></td></tr></tbody></table></div>
      <div class="card"><h3>Statutes</h3><p>HB 2720 (Laws 2024, ch. 196; A.R.S. § 9-461.18) and HB 2928 (Laws 2025, ch. 217; A.R.S. § 11-810.01), with links to the Arizona Legislature. ${AIT} Drafting new events from statute text is a maintainer AI task; drafts are marked "verify" until a person confirms them.</p></div></div></section>`;
  // Redraw the reform events table with the state and status filters applied.
  const draw=()=>{ const s=document.getElementById("es").value, v=document.getElementById("ev").value;
    document.getElementById("ebody").innerHTML = SITE.events.filter(e=>(!s||e.state===s)&&(!v||e.status===v)).map(e=>`<tr><td><b>${esc(e.id)}</b><div class="sub" style="margin:0">${esc(e.policy)} · ${esc(e.kind)}</div></td><td>${esc(e.coverage||e.city||"")}</td><td style="font-size:12px">${Object.entries(e.dates).filter(([,x])=>x).map(([k,x])=>`${k}: ${esc(x)}`).join("<br>")}</td><td style="font-size:12px">${esc(e.citation)}</td><td>${esc(e.role)}</td><td>${statusTag(e.status)}${e.to_verify?`<div class="sub" style="margin:2px 0 0;font-size:11.5px">${esc(e.to_verify)}</div>`:""}</td></tr>`).join(""); };
  document.getElementById("es").onchange=draw; document.getElementById("ev").onchange=draw; draw();
}
