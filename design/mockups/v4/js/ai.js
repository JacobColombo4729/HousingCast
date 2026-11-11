"use strict";
/* The "Explain this" window (A6 §6, D-040).
   Mockup: answers are written from templates over the figures shown, and the in-browser model download
   is simulated. Two things are real: the WebGPU check, and the number check, which compares every
   number in an answer with the figures it was given. In the real tool, the local model writes the
   answers from the same figures, and the same number check applies. */
const AI = (function(){
  const st = { mode:"prewritten", local:"off", ctx:null, chat:[] };   // local: off | loading | ready
  const drawer=document.getElementById("drawer"), body=document.getElementById("drawerbody");
  const hasWebGPU = typeof navigator!=="undefined" && !!navigator.gpu;
  const nm = s => s.startsWith("ADU") ? s : s.charAt(0).toLowerCase()+s.slice(1);
  const live = () => st.mode==="local" && st.local==="ready";

  /* ---- traces: the only figures the model may use ---- */
  function traceReform(k){
    const M=MODEL, p=M.POLICIES[k], t=M.SUM[k].total, O=M.S.origin, base=M.stateBaseLevel(), per=t.p50/5, P=M.params[k];
    const top=M.COUNTY_IDS.map(c=>[c,M.SUM[k].county[c].mid]).sort((a,b)=>b[1]-a[1]);
    const sens=M.sensitivity(k).slice(0,3);
    const rows=[["Forecast years",`${O} to ${O+4}`],["Added permits, middle estimate",fmt0(r50(t.p50))],["80% range",`${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))}`],
      ["Baseline permits a year",fmt0(r50(base))],["Added per year",fmt0(r50(per))],["Share of baseline",`${(per/base*100).toFixed(1)}%`],
      ["Largest county",`${M.D.counties[top[0][0]].name}, ${fmt0(r50(top[0][1]))}`],["Second county",`${M.D.counties[top[1][0]].name}, ${fmt0(r50(top[1][1]))}`]];
    if(k==="adu") rows.push(["Homes in newly covered cities",fmt0(r50(d3.sum(Object.values(M.SUM.adu.expo))))],["Implementation",`${Math.round(P.theta*100)}%`],["ADUs that are new homes",`${Math.round(P.net*100)}%`],["Years to full effect",P.years.toFixed(1)]);
    if(k==="parking") rows.push(["Projects where the minimum binds",`${Math.round(P.bind*100)}%`],["Cost saved per home",`$${fmt0(P.cost)}`],["Supply elasticity",P.eps.toFixed(2)]);
    if(k==="fees") rows.push(["Fee cut",`${Math.round(P.cut*100)}%`],["Fees per home",`$${fmt0(P.fee)}`],["Absorbed by land prices",`${Math.round(P.phi*100)}%`],["Supply elasticity",P.eps.toFixed(2)]);
    sens.forEach((s,i)=>rows.push([`Sensitivity ${i+1}: ${s.label}`,`${fmt0(r50(Math.min(s.lo,s.hi)))} to ${fmt0(r50(Math.max(s.lo,s.hi)))}`]));
    const v=Object.fromEntries(rows), name=nm(p.name);
    const text = `From ${v["Forecast years"]}, the ${name} would add about ${v["Added permits, middle estimate"]} permits in Arizona, likely ${v["80% range"]}. `+
      `That is about ${v["Added per year"]} a year on top of a baseline of ${v["Baseline permits a year"]}, or ${v["Share of baseline"]} more. `+
      `The most comes from ${v["Largest county"].split(",")[0]} County (about ${v["Largest county"].split(", ")[1]}). `+
      (k==="adu" ? `The estimate rests on ${v["Homes in newly covered cities"]} single-family homes in cities the extension would newly cover, assuming ${v["Implementation"]} implementation, ${v["ADUs that are new homes"]} of ADUs being new homes and ${v["Years to full effect"]} years to full effect. `
       : k==="parking" ? `It assumes the parking minimum binds on ${v["Projects where the minimum binds"]} of projects, saving ${v["Cost saved per home"]} per home, with a supply elasticity of ${v["Supply elasticity"]}. `
       : `It assumes a ${v["Fee cut"]} cut to fees of ${v["Fees per home"]} per home, with ${v["Absorbed by land prices"]} absorbed by higher land prices and a supply elasticity of ${v["Supply elasticity"]}. `)+
      `The range is wide because the evidence comes from other states and the effect size is uncertain; it is not a guarantee.`;
    const lc=s=>/^[A-Z][a-z]/.test(s)?s.charAt(0).toLowerCase()+s.slice(1):s;
    const sl=i=>`${lc(sens[i].label)} (${v[`Sensitivity ${i+1}: ${sens[i].label}`]})`;
    const qa = {
      "Why is the range so wide?": `The 80% range, ${v["80% range"]}, comes from running the model many times with plausible values for what we don't know: how strongly places respond, how fast, and how that differs between counties. The evidence comes from other states, so Arizona's response could be smaller or larger. The middle estimate, ${v["Added permits, middle estimate"]}, is the most likely single value, not a promise.`,
      "Which assumption matters most?": `Moving one setting at a time across its full range, the estimate is most sensitive to ${sl(0)}, then ${sl(1)}, then ${sl(2)}. You can test these with the sliders in Explore.`,
      "Where does most of it happen?": `Mostly in ${v["Largest county"].split(",")[0]} County (about ${v["Largest county"].split(", ")[1]}) and ${v["Second county"].split(",")[0]} County (about ${v["Second county"].split(", ")[1]}). Click a county on the map in Explore for its cities.`,
      "Say it in one sentence for a legislator": `The ${name} would likely add ${v["80% range"]} homes in Arizona from ${v["Forecast years"]}, about ${v["Share of baseline"]} more than current law alone.`,
      "How does this compare with the baseline?": `Under current law Arizona permits about ${v["Baseline permits a year"]} homes a year. The ${name} adds about ${v["Added per year"]} a year, or ${v["Share of baseline"]}. It is a real but modest change compared with what is already being built.`
    };
    return {title:`${p.name}, Arizona`, rows, text, qa};
  }
  function traceCounty(c,k){
    const M=MODEL, s=M.SUM[k].county[c], C=M.D.counties[c], O=M.S.origin;
    const rows=[["County",C.name],["Forecast years",`${O} to ${O+4}`],["Added permits, middle estimate",fmt0(r50(s.mid))],["80% range",`${fmt0(r50(s.lo))} to ${fmt0(r50(s.hi))}`],
      ["Single-family homes",fmt0(C.sf_homes)],["Median home value",`$${fmt0(C.median_value)}`],["Baseline permits a year",fmt0(M.baseLevel(c))]];
    const v=Object.fromEntries(rows), name=nm(M.POLICIES[k].name);
    return {title:`${C.name} County · ${M.POLICIES[k].name}`, rows,
      text:`In ${C.name} County, the ${name} would add about ${v["Added permits, middle estimate"]} permits from ${v["Forecast years"]}, likely ${v["80% range"]}. The county has ${v["Single-family homes"]} single-family homes with a median value of ${v["Median home value"]}, and permits about ${v["Baseline permits a year"]} homes a year today.`,
      qa:{"Why this county?":`${C.name} County's estimate follows from how many homes the reform reaches there (${v["Single-family homes"]} single-family homes in all) and how much it builds today (${v["Baseline permits a year"]} permits a year). Higher home values, like its ${v["Median home value"]} median, make new homes more likely to pay off.`,
          "Say it in one sentence":`The ${name} would likely add ${v["80% range"]} homes in ${C.name} County from ${v["Forecast years"]}.`}};
  }
  function traceLog(r){
    const rows=[["Dataset",r.ds],["Date",r.d],["State",r.st],["Outcome",r.out],["Flags",r.fl.length?r.fl.map(f=>FLAGS[f][0]).join(", "):"none"],["Reason",r.note]];
    return {title:"Data log entry", rows,
      text:`This submission (${r.ds}) ended as "${r.out}". ${r.fl.length?`It was flagged for ${r.fl.map(f=>FLAGS[f][0].toLowerCase()).join(" and ")}. `:"It raised no flags. "}${r.note} ${r.fl.length?"Flags come from fixed rules; this summary only puts them into words.":""}`,
      qa:{"What should happen next?": r.out==="Rejected" ? "Fix the problem the failed gate names and submit again; the earlier attempt stays in the log." : r.out==="Needs review" ? "A person reviews the flags and records a decision. If accepted, the data enter the next model release and its influence on the estimate is checked then." : r.out==="Context only" ? "Nothing: the facts are already held, so they don't count twice. The submission stays in the log as context." : "It waits for the next model release, where gate 4 checks that it improves predictions for states the model hasn't seen."}};
  }
  function traceCheck(c,res){
    const rows=[["Check",`${c.id}: ${c.name}`],["What it tests",c.what],["Result",RES_LAB[res.result]],["Detail",res.detail]];
    return {title:"Check result", rows,
      text:`The check "${c.name}" ${res.result==="fail"?"failed":"passed"}. It tests that ${c.what.charAt(0).toLowerCase()+c.what.slice(1)} The result: ${res.detail}`,
      qa:{"What does this result mean?": c.source ? "This is an exploratory check you or the AI added. A failure means the value is outside the mark you set; it doesn't change any estimate or any pre-registered test. Either the expectation or the data deserve a second look." : "A failed preset check means something in the data or the model doesn't behave as designed. It is shown, not hidden, and a release can't ship until it is fixed or explained in the decision log."}};
  }
  const GLOSSARY = {
    "What is a baseline?":"The baseline is what Arizona would permit under current law: the average of the five years before the forecast starts, plus the rest of the ramp-up of laws already in force, such as HB 2720. Every reform is measured against it.",
    "Why aren't reforms added together?":"Reforms compete for the same lots, builders and lenders, and one can make another pay off. Adding their estimates would count some homes twice, so HousingCast compares them and shows a rough package bracket instead.",
    "What does the 80% range mean?":"The model runs many times with plausible values for what we don't know. In 80% of those runs the result falls inside the range; in one run in ten it is lower, and in one in ten higher."};
  const GLOSS_ROWS = [["Law in force","HB 2720"],["Range shown","80%"]];   // the figures glossary answers may use

  /* ---- number check (real) ---- */
  const nums = s => (s.match(/\$?\d[\d,]*(\.\d+)?%?/g)||[]).map(x=>x.replace(/[$,%]/g,"")).filter(x=>x!=="");
  function numberCheck(text, rows){ const pool=new Set(rows.flatMap(([a,b])=>nums(a+" "+b))); const found=nums(text); const miss=found.filter(n=>!pool.has(n)); return {n:found.length, miss}; }
  const checkLine = chk => `<div class="numcheck" style="${chk.miss.length?"color:var(--bad)":""}">${chk.miss.length?`Number check failed: ${chk.miss.join(", ")} not in the figures; a template sentence would be shown instead.`:chk.n?`✓ Number check: all ${chk.n} numbers appear in the figures.`:"✓ Number check: no numbers used."}</div>`;

  /* ---- free-text questions: route to the closest answer we can ground ---- */
  function route(q, tr){
    const s=q.toLowerCase(), qa=tr?tr.qa:{};
    const pick = (re, key) => re.test(s) && (qa[key]||GLOSSARY[key]) ? key : null;
    return pick(/range|wide|uncertain|sure|confiden/,"Why is the range so wide?") || pick(/assum|matter|sensitiv|driv|depend/,"Which assumption matters most?")
      || pick(/where|county|counties|city|cities/,"Where does most of it happen?") || pick(/legislat|sentence|short|simple|summar/,"Say it in one sentence for a legislator")
      || pick(/sentence|short|simple/,"Say it in one sentence") || pick(/compar|baseline|current law/,"How does this compare with the baseline?")
      || pick(/baseline|current law/,"What is a baseline?") || pick(/add|together|package|combine/,"Why aren't reforms added together?")
      || pick(/80|range|percent/,"What does the 80% range mean?") || pick(/next|happen|do now/,"What should happen next?") || pick(/mean|why/,"What does this result mean?") || pick(/why/,"Why this county?");
  }
  function ask(q){
    const tr = trace(); const key = route(q, tr);
    const ans = key ? (tr&&tr.qa[key]) || GLOSSARY[key] : "I can only answer from the figures shown here, and this question goes beyond them. Try one of the suggested questions, or click ✦ Explain beside a different number.";
    const rows = key && GLOSSARY[key] && !(tr&&tr.qa[key]) ? GLOSS_ROWS : (tr?tr.rows:[]);
    st.chat.push({q, a:ans, chk: numberCheck(ans, rows)}); render();
  }
  const trace = () => { const c=st.ctx; if(!c) return null; return c.type==="reform" ? traceReform(c.policy) : c.type==="county" ? traceCounty(c.county,c.policy) : c.type==="check" ? traceCheck(c.check,c.res) : traceLog(c.row); };

  /* ---- rendering ---- */
  function modePanel(){
    const lm = st.local==="ready" ? `<span class="status st-pass">ready · simulated</span>` : st.local==="loading" ? `<span class="status st-rev">downloading…</span>` : "";
    return `<details class="aimode" ${live()?"":"open"}><summary style="cursor:pointer" class="kicker">AI source: ${live()?"local AI in this browser":"prewritten explanations"}</summary>
      <label><input type="radio" name="aim" value="prewritten" ${st.mode==="prewritten"?"checked":""}><span>Prewritten explanations<small>Written ahead of time by the local model for the default scenarios. Always available.</small></span></label>
      <label><input type="radio" name="aim" value="local" ${st.mode==="local"?"checked":""}><span>Local AI in this browser ${lm}<small>${hasWebGPU?"WebGPU available on this computer.":"WebGPU not detected in this browser: prewritten explanations only."} Downloads a small open model (~1 GB) once; runs only here; nothing is sent anywhere. Lets you ask questions.</small></span></label>
      <div class="${st.mode==="local"&&st.local!=="ready"?"":"hidden"}" style="padding-left:24px">
        ${st.local==="loading"?`<div class="progress"><i id="prog"></i></div><span class="sub" id="progtxt"></span>`:`<div class="row"><button class="btn small" id="loadai" ${hasWebGPU?"":"disabled"}>Load model</button><button class="btn ghost small" id="noai">No thanks</button></div><p class="foot">Mockup: the download is simulated; nothing is fetched.</p>`}</div>
      <label><input type="radio" name="aim" value="server"><span>Local model server (advanced)<small>For people already running Ollama or llama.cpp. Not detected.</small></span></label>
      <label style="opacity:.55"><input type="radio" name="aim" value="api" disabled><span>AI service with your own key (off)<small>Better at reading statutes and permit tables; the text leaves your computer, costs money per use and needs a key. See About → How AI is used.</small></span></label></details>`;
  }
  function render(){
    let html = modePanel();
    const tr = trace();
    if(live()) html += `<div class="context" style="margin:0 0 12px"><b>Ready.</b> Ask a question below about ${tr?"this result":"HousingCast"}, or click <b>✦ Explain</b> beside any number in Explore, a data-log entry or a failed check to change the subject.</div>`;
    if(!tr){
      html += `<p>Pick a result to explain:</p><div class="grid" style="gap:8px">${MODEL.PKEYS.map(k=>`<button class="btn ghost" data-k="${k}">${MODEL.POLICIES[k].name}, Arizona</button>`).join("")}</div>`;
    } else {
      const chk = numberCheck(tr.text, tr.rows);
      html += `<h3 style="margin:4px 0">${esc(tr.title)}</h3>
        <div class="aiout">${esc(tr.text)}<div class="lbl">${AIT} ${live()?"Local model":"Prewritten"} · model: [small open model, version] · it does not change any estimate · ${ILL}</div></div>${checkLine(chk)}`;
    }
    const chips = live() ? Object.keys(tr?tr.qa:{}).concat(tr?[]:Object.keys(GLOSSARY)) : [];
    html += `<div style="margin-top:16px"><h3 style="margin:0 0 6px;font-size:15px">Ask a question</h3>
      ${live() ? `${st.chat.map(m=>`<div style="margin:10px 0"><div style="font-weight:600">${esc(m.q)}</div><div class="aiout" style="margin:6px 0">${esc(m.a)}<div class="lbl">${AIT} Local model (simulated) · answers only from the figures below · ${ILL}</div></div>${checkLine(m.chk)}</div>`).join("")}
        <div class="row" style="margin:8px 0">${chips.map(q=>`<button class="btn ghost small" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>
        <form id="askf" class="row"><input type="text" id="askq" placeholder="Ask about ${tr?"this result":"HousingCast"}…" style="flex:1"><button class="btn small">Ask</button></form>`
      : `<p class="sub">Turn on <b>Local AI in this browser</b> above to ask questions. Without it you still get the explanation above.</p>`}</div>`;
    if(tr) html += `<h3 style="margin:18px 0 4px;font-size:15px">The figures it was given</h3><table class="trace"><tbody>${tr.rows.map(([a,b])=>`<tr><td style="color:var(--muted)">${esc(a)}</td><td class="n">${esc(b)}</td></tr>`).join("")}</tbody></table>
        <p class="foot">Only these figures are given to the model. It can't see anything else and can't change them (D-040).</p>`;
    body.innerHTML = html;
    body.querySelectorAll("input[name=aim]").forEach(r=>r.onchange=()=>{ st.mode=r.value==="server"?"prewritten":r.value; render(); });
    body.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{ st.ctx={type:"reform",policy:b.dataset.k}; st.chat=[]; render(); });
    body.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>ask(b.dataset.q));
    const f=document.getElementById("askf"); if(f) f.onsubmit=e=>{ e.preventDefault(); const q=document.getElementById("askq").value.trim(); if(q) ask(q); };
    const l=document.getElementById("loadai"); if(l) l.onclick=simulateLoad;
    const n=document.getElementById("noai"); if(n) n.onclick=()=>{ st.mode="prewritten"; render(); };
  }
  function simulateLoad(){
    st.local="loading"; render(); let p=0;
    const tick=()=>{ p=Math.min(100,p+4+Math.random()*7); const bar=document.getElementById("prog"), t=document.getElementById("progtxt");
      if(bar) bar.style.width=p+"%"; if(t) t.textContent=`${Math.round(p*9.8)} MB of 980 MB · simulated`;
      if(p<100) setTimeout(tick,90); else { st.local="ready"; render(); } };
    setTimeout(tick,90);
  }
  function open(ctx){ st.ctx=ctx||null; st.chat=[]; drawer.hidden=false; render(); document.getElementById("drawerclose").focus(); }
  document.getElementById("drawerclose").onclick=()=>{ drawer.hidden=true; };
  document.addEventListener("keydown",e=>{ if(e.key==="Escape") drawer.hidden=true; });
  document.getElementById("aibtn").onclick=()=>drawer.hidden ? open(null) : (drawer.hidden=true);
  return {open, numberCheck, ask, _st:st};
})();
