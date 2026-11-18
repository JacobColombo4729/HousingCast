"use strict";
/** @file Check new data before it is used (A6 §5, D-039, D-043): the "Add data" and "Add or update a state" wizard.

   HousingCast is meant to grow: anyone can offer a new table (say, a city's own permit counts) or
   set up a new state. Before such data could reach the model it passes four gates: fit (the right
   columns and numbers), quality (no repeats, whole places, consistent geography), integrity (a
   declared source, no unexplained conflict with the official figures) and value (whether it
   improves the model's accuracy), and is labelled with quality flags. Why it matters: one bad
   file could otherwise move every estimate. Both use the data contract from config/states/TEMPLATE.yaml. The format and quality checks
   here really run, in the browser, against the data the page holds. Gates 3 (influence) and
   4 (value) need a model release, so they show as pending. Nothing is sent anywhere, AI never sees
   the files or the log (D-048), and nothing is saved: everything ends when the page reloads. */
// Memory only (D-048): submissions, pack drafts and added checks may be confidential, so nothing is
// written to browser storage. Everything ends when the page reloads; use the export buttons to keep it.
// STORE.get(key, default) and STORE.set(key, value) are shared by every tab.
const STORE = (function(){ const m=new Map(); return { get(k, d){ return m.has(k) ? m.get(k) : d; }, set(k, v){ m.set(k, v); } }; })();
const INTAKE = (function(){
  // --- Data the checks compare against ---
  // New rows are compared with what the page already holds (Census permits, Mesa and Tempe ADU
  // counts), indexed here for quick lookup.
  const AZ = window.AZ_DATA, CUR_YEAR = 2026;
  const userLog = STORE.get("userlog", []);
  const byKey = Object.fromEntries(AZ.places.map(p=>[p.key,p]));
  const byName = Object.fromEntries(AZ.places.filter(p=>!p.uninc).map(p=>[p.name.toLowerCase(),p]));
  const heldADU = Object.fromEntries(SITE.adu_counts.map(r=>[r.city.toLowerCase()+"|"+r.year, +r.adu]));
  /** The data contract category with key k. */
  const cat = k => CONTRACT.find(c=>c.key===k);
  const ABBR = {"04":"AZ","32":"NV"};
  // Every state (FIPS below 60, so no territories), sorted by name.
  const usStates = topojson.feature(window.US_STATES, window.US_STATES.objects.states).features.filter(f=>+f.id<60)
    .map(f=>({fips:f.id, name:f.properties.name})).sort((a,b)=>a.name.localeCompare(b.name));
  /** A state's name from its FIPS code (the code itself if unknown). */
  const stateName = f => (usStates.find(s=>s.fips===f)||{}).name || f;

  // --- Checks (real) ---
  // The four gates and the quality flags, run on the table in the browser.

  /**
   * Run the four gates (fit, quality, integrity, value) and the quality flags on an uploaded table.
   * @param {string} category - The data contract category, such as "permits" or "adu_counts".
   * @param {string} fips - The state's FIPS code; comparisons with held data run for Arizona ("04").
   * @param {Object[]} rows - The table's rows, as parseCSV returns them.
   * @param {string[]} cols - Its column names.
   * @returns {{gates: Object[], flags: Array<[string, string]>, notes: string[], outcome: string}}
   *   One {name, status, text} per gate, the flags raised, notes, and the outcome (such as
   *   "Rejected", "Needs review" or "Ready for the next release").
   */
  function check(category, fips, rows, cols){
    // Gate 1, fit: required columns present and numbers where numbers belong.
    const c = cat(category), need = c.columns || [], res = {gates:[], flags:[], notes:[]};
    const missing = need.filter(x=>!cols.includes(x));
    const numCols = ["year","units","sf_homes","median_value","median_rent","population","adu_permits","fee_per_home","parking_min_per_unit","lat","lon","value"].filter(x=>cols.includes(x));
    const bad = rows.filter(r=>numCols.some(k=>r[k]!=="" && r[k]!=null && isNaN(+r[k]))).length;
    const fit = rows.length>0 && !missing.length && !bad;
    res.gates.push({name:"Fit", status: fit?"ok":"no", text: !rows.length ? "The file has no rows." : missing.length ? `Missing columns: ${missing.join(", ")}.` : bad ? `${bad} rows have text where a number is expected.` : `${rows.length} rows; all ${need.length||"expected"} columns present; numbers parse.`});
    if(!fit){ res.gates.push({name:"Quality",status:"skip",text:"Not reached."},{name:"Integrity",status:"skip",text:"Not reached."},{name:"Value",status:"skip",text:"Not reached."}); res.outcome="Rejected"; return res; }

    // Compare with data already held: duplicates, conflicts with the official source, outliers.
    let dup=0, conflict=[], outlier=[], held=0;
    const partial = cols.includes("neighborhood")||cols.includes("district");
    if(category==="permits" && fips==="04"){
      if(!partial) rows.forEach(r=>{ const p=byKey[String(r.place_fips).padStart(5,"0")], i=AZ.years.indexOf(+r.year); if(!p||i<0) return; held++;
        const h=p.permits[i], v=+r.units; if(h===v) dup++; else if(Math.abs(v-h)>Math.max(2,0.05*h)) conflict.push(`${p.name} ${r.year}: file ${fmt0(v)}, Census ${fmt0(h)}`);
        if(p.baseline_avg>20 && v>3*p.baseline_avg) outlier.push(`${p.name} ${r.year}: ${fmt0(v)} is over 3× its 2021-25 average (${fmt0(p.baseline_avg)})`); });
      const places=new Set(rows.map(r=>String(r.place_fips))).size, total=AZ.places.filter(p=>!p.uninc).length;
      if(places<total*0.5 && !cols.includes("place_name")) res.notes.push(`Covers ${places} of ${total} places.`);
      if(cols.includes("neighborhood")||cols.includes("district")||places<total*0.5 && rows.some(r=>r.neighborhood)) res.flags.push(["selective",`Covers parts of places (neighborhoods), not whole places. Permits must cover every place in a state or whole places (A3 §5.5).`]);
    }
    if(category==="adu_counts" && fips==="04"){
      rows.forEach(r=>{ const nm=(r.place_name||(byKey[String(r.place_fips).padStart(5,"0")]||{}).name||"").toLowerCase(), k=nm+"|"+r.year; if(!(k in heldADU)) return; held++;
        const h=heldADU[k], v=+r.adu_permits; if(h===v) dup++; else conflict.push(`${nm.replace(/\b\w/g,c=>c.toUpperCase())} ${r.year}: file ${v}, held ${h}${+r.year===CUR_YEAR?" (held value is a partial year)":""}`); });
    }
    if(held && dup===rows.length) res.flags.push(["duplicate",`All ${dup} rows match data already held. One fact, one record (A3 §5.2).`]);
    else if(dup) res.notes.push(`${dup} rows match data already held and would be skipped.`);
    if(conflict.length) res.flags.push(["conflict",`${conflict.length} ${conflict.length===1?"value differs":"values differ"} from the official source: ${conflict.slice(0,3).join("; ")}${conflict.length>3?"…":""}. The official source governs; sent for review.`]);
    if(outlier.length) res.flags.push(["stale",`Outlier: ${outlier.slice(0,2).join("; ")}.`]);
    // Flags any table can raise: stale years, mixed geography levels, possible confounds.
    const years=rows.map(r=>+r.year).filter(y=>y>1900);
    if(years.length && d3.max(years) < CUR_YEAR-3) res.flags.push(["stale",`Latest year is ${d3.max(years)}; older than three years.`]);
    const fipsLens=new Set(rows.map(r=>String(r.place_fips||r.geoid||"").length).filter(n=>n));
    if(fipsLens.size>1 || (cols.includes("level") && new Set(rows.map(r=>r.level)).size>1)) res.flags.push(["geomix","Rows mix geography levels (for example cities and counties)."]);
    if(category==="adu_counts" && (STATES[fips]||[])[1]==="control" && rows.some(r=>+r.year>=2020 && +r.adu_permits>0)) res.flags.push(["confound",`${stateName(fips)} is a control state (H7). ADU permits after 2020 may mean a local reform; its placebo role needs a decision.`]);
    // Gates 2 to 4: quality (repeated keys, coverage), integrity (sources, conflicts), value (pending a model release).
    const keyCols = need.filter(k=>["place_fips","geoid","year","id","item"].includes(k)), seen=new Set(); let within=0;
    if(keyCols.length) rows.forEach(r=>{ const k=keyCols.map(c=>r[c]).join("|"); if(seen.has(k)) within++; seen.add(k); });
    const qBad = within>0 || res.flags.some(f=>f[0]==="geomix"||f[0]==="selective");
    res.gates.push({name:"Quality", status: qBad?"no":(res.flags.some(f=>f[0]==="duplicate")?"rev":"ok"), text: within?`${within} rows repeat the same key.` : qBad ? "Coverage or geography problem (see flags)." : res.flags.some(f=>f[0]==="duplicate") ? "Nothing new: every row is already held." : "Complete, consistent and new."});
    const srcOk = cols.includes("source") && rows.every(r=>(r.source||"").trim());
    const hard = res.flags.some(f=>["conflict","confound"].includes(f[0]));
    res.gates.push({name:"Integrity", status: !srcOk||hard?"rev":"ok", text: (srcOk?"Source declared on every row. ":"No source declared on some rows. ")+(hard?"Conflict or confound needs a person's review. ":"")+"Influence on the Arizona estimate is computed at the next model release."});
    res.gates.push({name:"Value", status:"pend", text:"Pending: leave-one-state-out error is compared at the next model release (gate 4)."});
    res.outcome = res.gates[1].status==="no" ? "Needs review" : res.flags.some(f=>f[0]==="duplicate") ? "Context only" : (hard||!srcOk) ? "Needs review" : "Ready for the next release";
    return res;
  }

  // --- Sample files (built from real data, some deliberately wrong) ---
  // Each sample shows a different gate or flag at work, so a reader can see the checks without a file of their own.
  const tempe=byName["tempe"], scott=byName["scottsdale"];
  const SAMPLES = [
    {id:"tempe", label:"Tempe permits 2024-2025, one value mistyped", category:"permits", fips:"04",
      csv:()=>"place_fips,place_name,county_fips,year,units,source\n"+[2024,2025].map(y=>`${tempe.key},Tempe,${tempe.county},${y},${y===2025?Math.round(tempe.permits[15]*1.4):tempe.permits[14]},City of Tempe annual report`).join("\n")},
    {id:"mesa", label:"Mesa ADU permits 2020-2025, already held", category:"adu_counts", fips:"04",
      csv:()=>"place_fips,place_name,year,adu_permits,method,source\n"+SITE.adu_counts.filter(r=>r.city==="Mesa"&&r.year>=2020&&r.year<=2025).map(r=>`${byName.mesa.key},Mesa,${r.year},${r.adu},nine ordered rules,Mesa open data`).join("\n")},
    {id:"scott", label:"Scottsdale permits, three neighborhoods", category:"permits", fips:"04",
      csv:()=>"place_fips,place_name,county_fips,year,units,neighborhood\n"+["North","Old Town","McCormick Ranch"].map((n,i)=>`${scott.key},Scottsdale,${scott.county},2025,${[310,120,45][i]},${n}`).join("\n")},
    {id:"nvhomes", label:"Nevada homes and values (sample values)", category:"homes_values", fips:"32",
      csv:()=>"geoid,name,sf_homes,median_value,median_rent,population,source\n"+Object.entries(window.NV_PACK.counties).slice(0,6).map(([id,c],i)=>`${id},${c.name},${[512000,104000,18000,9000,6000,4000][i]},${[421000,489000,265000,240000,215000,198000][i]},${[1480,1390,1050,990,940,910][i]},${[2300000,500000,60000,55000,28000,19000][i]},ACS 5-year 2020-2024 (sample values)`).join("\n")}
  ];

  // --- Add data ---
  // The page where a reader uploads one table and sees each gate's result.
  // Outcome -> CSS class for its coloured label.
  const outCls={"Accepted":"st-pass","Ready for the next release":"st-pass","Needs review":"st-rev","Context only":"st-wait","Rejected":"st-fail"};
  /** The CSS class for a gate status (ok, no, rev, skip or pend). */
  const gateCls = s => ({ok:"ok",no:"no",rev:"rev",skip:"skip",pend:"skip"})[s];
  /** The label shown for a gate status, such as "Passed" or "Pending release". */
  const gateLab = s => ({ok:"Passed",no:"Failed",rev:"Review",skip:"Not reached",pend:"Pending release"})[s];
  /** The four gates of a check() result as HTML boxes. */
  function gatesHTML(res){ return `<div class="gates">${res.gates.map((g,i)=>`<div class="gate ${gateCls(g.status)}"><b>${i+1}. ${g.name}</b>${gateLab(g.status)}<div class="sub" style="margin:4px 0 0;font-size:11.5px">${esc(g.text)}</div></div>`).join("")}</div>`; }
  /** The flags and notes of a check() result as HTML. */
  function flagsHTML(res){ return res.flags.map(([k,t])=>`<p style="margin:6px 0"><span class="flag ${FLAGS[k][2]?"hard":""}">${FLAGS[k][0]}</span> ${esc(t)}</p>`).join("") + res.notes.map(n=>`<p class="sub" style="margin:4px 0">${esc(n)}</p>`).join(""); }

  /**
   * Draw the "Add data" page: choose a state and kind of data, upload a file or a sample, see the checks.
   * @param {HTMLElement} el - The page's container.
   */
  function renderAdd(el){
    const stateOpts = usStates.map(s=>`<option value="${s.fips}" ${s.fips==="04"?"selected":""}>${s.name}${PACKS[s.fips]?"":" (no pack yet)"}</option>`).join("");
    el.innerHTML = `<section><p class="dek">Add a dataset to an existing state, or fill a gap. The format and quality checks run here, now, against the data HousingCast holds. ${REAL} Nothing leaves this computer, AI never sees the file, and nothing is saved after you reload.</p>
      <div class="grid cols"><div class="card">
        <div class="grid cols2" style="gap:12px"><label class="sub" style="margin:0">State<br><select id="ad-state" style="width:100%">${stateOpts}</select></label>
          <label class="sub" style="margin:0">What kind of data<br><select id="ad-cat" style="width:100%">${CONTRACT.map(c=>`<option value="${c.key}" ${c.key==="permits"?"selected":""}>${esc(c.label)}</option>`).join("")}</select></label></div>
        <div id="ad-help" style="margin:12px 0"></div>
        <div class="row"><input type="file" id="ad-file" accept=".csv,text/csv"><span class="sub" style="margin:0">CSV with a header row</span></div>
        <p class="sub" style="margin:14px 0 6px">Or try a sample file:</p><div class="row">${SAMPLES.map(s=>`<button class="btn ghost small" data-sample="${s.id}">${esc(s.label)}</button>`).join("")}</div>
      </div><div class="card" id="ad-result"><h3>Checks</h3><p class="sub">Choose a file or a sample to run the checks.</p></div></div></section>`;
    // Explain the chosen kind of data: why it matters, where to get it and the columns it needs.
    const help=()=>{ const c=cat(document.getElementById("ad-cat").value);
      document.getElementById("ad-help").innerHTML = `<p style="margin:0"><b>${esc(c.label)}</b> ${c.required?'<span class="status st-rev">required for predictions</span>':'<span class="status st-wait">recommended</span>'}</p><p class="sub" style="margin:4px 0">${esc(c.why)}</p><p class="sub" style="margin:4px 0"><b>Where to get it:</b> ${esc(c.where)}</p>${c.columns.length?`<p class="sub" style="margin:4px 0"><b>Columns:</b> ${c.columns.map(x=>`<code>${x}</code>`).join(" ")} · add <code>source</code> on every row</p>`:""}`; };
    document.getElementById("ad-cat").onchange=help; help();
    // Check a file's text and show the gates, flags and outcome, with a button to add it to the data log.
    const run=(text,name)=>{ const rows=parseCSV(text), cols=rows.columns||[], category=document.getElementById("ad-cat").value, fips=document.getElementById("ad-state").value;
      const res=check(category,fips,rows,cols), out=document.getElementById("ad-result");
      out.innerHTML = `<div class="kicker">${esc(stateName(fips))} · ${esc(cat(category).label)}</div><h3>${esc(name)}</h3><p class="sub">${rows.length} rows · columns: ${cols.map(c=>`<code>${esc(c)}</code>`).join(" ")}</p>
        ${gatesHTML(res)}${flagsHTML(res)}<p>Outcome: <span class="status ${outCls[res.outcome]}">${res.outcome}</span></p>
        <div class="row"><button class="btn" id="ad-log">Add to the data log</button></div>`;
      document.getElementById("ad-log").onclick=()=>{ addLog({d:new Date().toISOString().slice(0,10),who:"You (this computer)",st:ABBR[fips]||stateName(fips),ds:name,g:res.gates.map(g=>g.status==="pend"?"skip":g.status),out:res.outcome,fl:[...new Set(res.flags.map(f=>f[0]))],rel:"—",note:res.flags.map(f=>f[1]).join(" ")||res.gates.map(g=>g.text).join(" "),mine:true}); location.hash="data/log"; };
    };
    document.getElementById("ad-file").onchange=e=>{ const f=e.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>run(r.result,f.name); r.readAsText(f); };
    el.querySelectorAll("[data-sample]").forEach(b=>b.onclick=()=>{ const s=SAMPLES.find(x=>x.id===b.dataset.sample); document.getElementById("ad-cat").value=s.category; document.getElementById("ad-state").value=s.fips; help(); run(s.csv(), "Sample: "+s.label); });
  }
  /** Add an entry to the top of the data log (memory only). */
  function addLog(entry){ userLog.unshift(entry); STORE.set("userlog", userLog); }

  // --- State pack wizard ---
  // A guided form that walks through every data contract category for a state and produces its
  // pack file (config/states/<ST>.yaml) for a person to review.
  const STATUS = ["complete","partial","missing","not_applicable"];
  /**
   * The draft pack for a state: the draft kept in memory, else a copy of its committed pack, else a blank one.
   * @param {string} fips - The state's FIPS code.
   * @returns {Object} The draft: state, roles, forecast, reforms, future items and status per category.
   */
  function draftFor(fips){
    const saved = STORE.get("pack."+fips, null); if(saved) return saved;
    const pk = PACKS[fips], raw = pk ? pk.raw : null;
    return { state:{name:stateName(fips), abbr:raw?raw.state.abbr:"", fips},
      roles: raw ? {...raw.roles} : {adu:"none",parking:"none",fees:"none"},
      forecast: raw ? {...raw.forecast} : {last_census_year:2025, start_years:[2026], baseline_years:5},
      reforms: raw ? raw.reforms.map(r=>r.type) : [],
      future: [], status: Object.fromEntries(CONTRACT.map(c=>[c.key, raw&&raw.status[c.key] ? {status:raw.status[c.key].status, sources:(raw.status[c.key].sources||[]).join("; "), notes:raw.status[c.key].notes||""} : {status:c.key==="boundaries"?"complete":"missing", sources:c.key==="boundaries"?"us-atlas 3.0.1 counties":"", notes:""}])) };
  }
  /**
   * Draw the state pack wizard and wire its controls; every change updates the draft in memory.
   * @param {HTMLElement} el - The page's container.
   * @param {string} [fips] - The state's FIPS code; Nevada ("32") by default.
   */
  function renderState(el, fips){
    fips = fips || "32";
    const D = draftFor(fips), save=()=>STORE.set("pack."+fips, D);
    const req=CONTRACT.filter(c=>c.required), done=req.filter(c=>DONE(D.status[c.key].status)).length, rec=CONTRACT.filter(c=>!c.required), recDone=rec.filter(c=>DONE(D.status[c.key].status)).length;
    const can = done===req.length ? "Ready for predictions once the pack passes review." : D.status.permits.status==="complete" ? "Shows permit history and maps; no predictions until every required category is complete." : "Not enough to show yet: start with permit history.";
    const ROLES=["target","training","control","test","forward_test","none"];
    el.innerHTML = `<section><p class="dek">A guided template for a new state, or for updating one. Each category says why it matters and where to get it; upload a file to run the checks, or record what's missing. The result is a pack file in the format of <code>config/states/TEMPLATE.yaml</code>.</p>
      <div class="statebar"><label>State <select id="sw-state">${usStates.map(s=>`<option value="${s.fips}" ${s.fips===fips?"selected":""}>${s.name}${PACKS[s.fips]?" · has a pack":""}</option>`).join("")}</select></label>
        <span class="sub" style="margin:0">${PACKS[fips]?`Updating <code>config/states/${PACKS[fips].abbr}.yaml</code>`:"New state pack"} · draft kept until you reload (download it to keep it)</span>
        <span style="flex:1"></span><button class="btn ghost small" id="sw-reset">Reset draft</button></div>
      <div class="grid cols3"><div class="card"><div class="kicker">Required</div><div class="bignum" style="color:${done===req.length?"var(--checked)":"var(--warn)"}">${done} / ${req.length}</div><div class="progress"><i style="width:${done/req.length*100}%;background:${done===req.length?"var(--checked)":"var(--warn)"}"></i></div></div>
        <div class="card"><div class="kicker">Recommended</div><div class="bignum">${recDone} / ${rec.length}</div><div class="progress"><i style="width:${recDone/rec.length*100}%"></i></div></div>
        <div class="card"><div class="kicker">What it can do now</div><p style="margin:6px 0 0">${can}</p></div></div>
      <div class="card" style="margin-top:18px"><h3>Who the state is</h3><div class="grid cols3" style="gap:12px;margin-top:8px">
        <label class="sub" style="margin:0">Abbreviation<br><input type="text" id="sw-abbr" value="${esc(D.state.abbr)}" maxlength="2" style="width:80px"></label>
        <label class="sub" style="margin:0">Latest full year of Census permits<br><input type="text" id="sw-last" value="${esc(D.forecast.last_census_year)}" style="width:100px"></label>
        <div class="sub" style="margin:0">Roles by policy<br>${["adu","parking","fees"].map(p=>`${p} <select data-role="${p}">${ROLES.map(r=>`<option ${D.roles[p]===r?"selected":""}>${r}</option>`).join("")}</select>`).join(" ")}</div></div></div>
      <div id="sw-cats" style="margin-top:18px"></div>
      <div class="card" style="margin-top:18px"><h3>Finish</h3><p class="sub">Download the pack file to add it to <code>config/states/</code>, or submit it for review (it appears in the data log).</p>
        <div class="row"><button class="btn" id="sw-dl">Download ${esc(D.state.abbr||"STATE")}.yaml</button><button class="btn ghost" id="sw-sub">Submit for review</button></div><pre class="cmd hidden" id="sw-yaml"></pre></div></section>`;
    const cats=document.getElementById("sw-cats");
    cats.innerHTML = CONTRACT.map(c=>{ const s=D.status[c.key];
      return `<details class="card" style="margin-bottom:10px" ${!DONE(s.status)&&c.required?"open":""}><summary style="cursor:pointer;list-style:none" class="row between"><span><span class="${DONE(s.status)?"ok":"no"}" style="font-weight:700;color:${DONE(s.status)?"var(--checked)":s.status==="partial"?"var(--warn)":"var(--bad)"}">${DONE(s.status)?"✓":s.status==="partial"?"◐":"✗"}</span> <b>${esc(c.label)}</b> ${c.required?'<span class="status st-rev">required</span>':'<span class="status st-wait">recommended</span>'}</span><span class="sub" style="margin:0">${s.status.replace("_"," ")}</span></summary>
        <p class="sub" style="margin:8px 0 4px">${esc(c.why)}</p><p class="sub" style="margin:4px 0"><b>Where to get it:</b> ${esc(c.where)} <b>Already built in:</b> ${esc(c.builtin)}.</p>
        ${c.columns.length?`<p class="sub" style="margin:4px 0"><b>Columns:</b> ${c.columns.map(x=>`<code>${x}</code>`).join(" ")}</p>`:""}
        ${c.key==="reforms"?`<div class="row" style="margin:8px 0">${["adu_extension","parking_reduction","fee_cut","middle_housing"].map(r=>`<label class="row" style="font-size:13px;gap:4px"><input type="checkbox" data-reform="${r}" ${D.reforms.includes(r)?"checked":""}> ${r.replace("_"," ")}</label>`).join("")}</div>`:""}
        ${c.key==="future"?`<div style="margin:8px 0"><div class="row"><input type="text" id="fu-date" placeholder="Date (YYYY-MM-DD)" style="width:150px"><input type="text" id="fu-item" placeholder="What happens (e.g. counties must comply)" style="flex:1;min-width:200px"><button class="btn small" id="fu-add">Add</button></div><ul class="check">${D.future.map((f,i)=>`<li><span>${esc(f.date)}</span>${esc(f.item)} <button class="btn ghost small" data-fdel="${i}">Remove</button></li>`).join("")}</ul></div>`:""}
        <div class="grid cols3" style="gap:10px;margin-top:8px;align-items:end"><label class="sub" style="margin:0">Status<br><select data-status="${c.key}">${STATUS.map(x=>`<option ${s.status===x?"selected":""}>${x}</option>`).join("")}</select></label>
          <label class="sub" style="margin:0">Sources<br><input type="text" data-src="${c.key}" value="${esc(s.sources)}" style="width:100%"></label>
          <label class="sub" style="margin:0">Notes or gaps<br><input type="text" data-notes="${c.key}" value="${esc(s.notes)}" style="width:100%"></label></div>
        <div class="row" style="margin-top:8px"><input type="file" data-file="${c.key}" accept=".csv,text/csv"><span class="sub" style="margin:0" id="fr-${c.key}"></span></div></details>`; }).join("");
    // Controls: every change updates the draft; changes that affect the progress also redraw.
    const rerender=()=>{ save(); renderState(el,fips); };
    document.getElementById("sw-state").onchange=e=>{ location.hash="data/state/"+e.target.value; };
    document.getElementById("sw-reset").onclick=()=>{ try{ localStorage.removeItem("hc.v4.pack."+fips); }catch(e){} renderState(el,fips); };
    document.getElementById("sw-abbr").onchange=e=>{ D.state.abbr=e.target.value.toUpperCase(); rerender(); };
    document.getElementById("sw-last").onchange=e=>{ D.forecast.last_census_year=+e.target.value||D.forecast.last_census_year; save(); };
    el.querySelectorAll("[data-role]").forEach(s=>s.onchange=()=>{ D.roles[s.dataset.role]=s.value; save(); });
    el.querySelectorAll("[data-status]").forEach(s=>s.onchange=()=>{ D.status[s.dataset.status].status=s.value; rerender(); });
    el.querySelectorAll("[data-src]").forEach(s=>s.onchange=()=>{ D.status[s.dataset.src].sources=s.value; save(); });
    el.querySelectorAll("[data-notes]").forEach(s=>s.onchange=()=>{ D.status[s.dataset.notes].notes=s.value; save(); });
    el.querySelectorAll("[data-reform]").forEach(s=>s.onchange=()=>{ D.reforms = s.checked ? [...new Set([...D.reforms,s.dataset.reform])] : D.reforms.filter(r=>r!==s.dataset.reform); if(D.reforms.length && D.status.reforms.status==="missing") D.status.reforms.status="complete"; rerender(); });
    const fa=document.getElementById("fu-add"); if(fa) fa.onclick=()=>{ const d=document.getElementById("fu-date").value.trim(), it=document.getElementById("fu-item").value.trim(); if(!d||!it) return; D.future.push({date:d,item:it}); if(D.status.future.status==="missing") D.status.future.status="partial"; rerender(); };
    el.querySelectorAll("[data-fdel]").forEach(b=>b.onclick=()=>{ D.future.splice(+b.dataset.fdel,1); rerender(); });
    el.querySelectorAll("[data-file]").forEach(inp=>inp.onchange=e=>{ const f=e.target.files[0], key=inp.dataset.file; if(!f) return; const r=new FileReader();
      r.onload=()=>{ const rows=parseCSV(r.result), res=check(key,fips,rows,rows.columns||[]), fit=res.gates[0].status==="ok";
        D.status[key].sources = D.status[key].sources || f.name;
        if(fit && D.status[key].status==="missing") D.status[key].status = res.flags.length ? "partial" : "complete";
        save(); renderState(el,fips);
        const msg=document.getElementById("fr-"+key); if(msg) msg.innerHTML = `${esc(f.name)}: <span class="status ${outCls[res.outcome]}">${res.outcome}</span> ${res.flags.map(([k])=>`<span class="flag">${FLAGS[k][0]}</span>`).join("")} ${esc(res.gates[0].text)}`; };
      r.readAsText(f); });
    const yaml=()=>toYAML(D);
    document.getElementById("sw-dl").onclick=()=>{ const t=yaml(), pre=document.getElementById("sw-yaml"); pre.textContent=t; pre.classList.remove("hidden");
      try { const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([t],{type:"text/yaml"})); a.download=(D.state.abbr||"STATE")+".yaml"; document.body.appendChild(a); a.click(); a.remove(); } catch(e){} };
    document.getElementById("sw-sub").onclick=()=>{ addLog({d:new Date().toISOString().slice(0,10),who:"You (this computer)",st:D.state.abbr||stateName(fips),ds:`State pack ${PACKS[fips]?"update":"(new)"}: ${D.state.name}`,g:["ok",done===req.length?"ok":"rev","rev","skip"],out:"Needs review",fl:[],rel:"—",note:`${done} of ${req.length} required and ${recDone} of ${rec.length} recommended categories complete. A person reviews the pack before it is merged into config/states/.`,mine:true}); location.hash="data/log"; };
  }
  /**
   * Write a draft as a pack file in the config/states/TEMPLATE.yaml format.
   * @param {Object} D - The draft from draftFor().
   * @returns {string} The YAML text.
   */
  function toYAML(D){
    // Write a value as YAML: plain if it is simple text, quoted otherwise, and "" if empty.
    const q=v=>v===null||v===undefined||v===""?'""':(/^[\w ./()-]+$/.test(String(v))&&!/^\d/.test(String(v))?String(v):JSON.stringify(String(v)));
    const L=[`# ${D.state.name} state pack (format: config/states/TEMPLATE.yaml)`,`# Drafted in the HousingCast data wizard on ${new Date().toISOString().slice(0,10)}`,"",
      "state:",`  name: ${q(D.state.name)}`,`  abbr: ${q(D.state.abbr)}`,`  fips: "${D.state.fips}"`,"",
      `roles: {adu: ${D.roles.adu}, parking: ${D.roles.parking}, fees: ${D.roles.fees}}`,"",
      "forecast:",`  last_census_year: ${D.forecast.last_census_year}`,`  start_years: [${(D.forecast.start_years||[]).join(", ")}]`,`  baseline_years: ${D.forecast.baseline_years||5}`,"",
      "geography:","  levels: [county, place]","  boundaries: census_cartographic","",
      "current_law: []        # add event IDs from config/reform_events.yaml",
      "future_law: []",
      ...(D.future.length?["future_items:",...D.future.map(f=>`  - {date: ${q(f.date)}, item: ${q(f.item)}}`)]:[]),
      D.reforms.length?"reforms:":"reforms: []", ...D.reforms.map(r=>`  - type: ${r}`),"","status:"];
    CONTRACT.forEach(c=>{ const s=D.status[c.key]; const parts=[`status: ${s.status}`]; if(s.sources) parts.push(`sources: [${s.sources.split(";").map(x=>q(x.trim())).join(", ")}]`); if(s.notes) parts.push(`notes: ${q(s.notes)}`);
      L.push(`  ${(c.key+":").padEnd(14)}{${parts.join(", ")}}`); });
    return L.join("\n")+"\n";
  }
  // What the Data tab and the chat may use.
  return {renderAdd, renderState, userLog, check, SAMPLES, toYAML, addLog, states:()=>usStates, stateName};
})();
