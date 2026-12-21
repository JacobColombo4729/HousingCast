"use strict";
/** @file The Audit tab's test suite: every unit test and repository check, grouped by category, with buttons to run them.

   The list of tests comes from data/audit.js (scripts/audit_tests.py --save); it holds no results. Until a test
   runs in this server session, its latest recorded result (below) stands in, so the tab opens on the last run. When the dashboard runs from the local server (bash scripts/run.sh), the buttons ask the server
   to run the tests and each result appears as it finishes. The server keeps this session's results, so they survive a
   refresh (and a run carries on through one); starting the server again starts the tab fresh. Every run is also recorded in the results file, data/audit_results.js:
   each test's latest result, stamped with the commit and time of its run. It carries across visits, the bar at the top
   summarizes it, and Download results saves it as a PDF (js/audit_pdf.js). Nothing here types a result by hand. */

const AUDIT_STATE = {
  live: false,        // the local server answered, so tests can run
  running: false,     // a run is going: every Run button waits
  cats: (window.AUDIT && window.AUDIT.categories) || [],
  results: {},        // id -> {status, seconds, reason, commit, started}: this server session's results
  pending: new Set(), // ids queued or running in the current run
  runs: [],           // each run in this server session: {scope, commit, started}
  total: 0            // how many tests the current run started with, for its progress count
};

// What each status looks like: a symbol and a word, so the status never rests on color alone.
const AU_LOOK = {
  passed:  {icon: "✓", word: "Passed", color: "var(--checked)"},
  failed:  {icon: "✗", word: "Failed", color: "var(--bad)"},
  running: {icon: "●", word: "Running", color: "var(--data)"},
  partial: {icon: "◔", word: "Partly run", color: "var(--muted)"},
  none:    {icon: "○", word: "Not run", color: "var(--muted)"}
};

/** Every test passes or fails: an older "skipped" result counts as failed. */
const auPassFail = status => status === "passed" ? "passed" : "failed";

/** Return a test's current status: running if queued in this run, else passed or failed, else "none". Until a test
    runs in this server session, its latest recorded result (the results file) stands in, so the tab opens on the last run. */
function auStatus(id){
  if(AUDIT_STATE.pending.has(id)) return "running";
  const saved = !AUDIT_STATE.runs.length && window.AUDIT_RESULTS && window.AUDIT_RESULTS.results;
  const r = AUDIT_STATE.results[id] || (saved && saved[id]);
  return r ? auPassFail(r.status) : "none";
}

/** Count a list of items by status. */
function auCount(items){
  const n = {passed: 0, failed: 0, running: 0, none: 0};
  items.forEach(i => { n[auStatus(i.id)]++; });
  return n;
}

/** A group's status from its counts: running, then failed, then partly run (some tests not yet run), then passed;
    not run if nothing has run. */
function auRollup(n){
  if(n.running) return "running";
  if(n.failed) return "failed";
  if(n.none) return n.passed ? "partial" : "none";
  return "passed";
}

/** The small status badge: symbol and word in the status color; compact shows the symbol, with the word for screen readers and on hover. */
function auBadge(status, compact){
  const L = AU_LOOK[status];
  return compact ? `<span class="au-badge" style="color:${L.color}" title="${L.word}"><span aria-hidden="true">${L.icon}</span><span class="au-vh">${L.word}</span></span>`
    : `<span class="au-badge" style="color:${L.color}"><span aria-hidden="true">${L.icon}</span> ${L.word}</span>`;
}

/** A short heading for a group of tests: the first sentence of its test file's description. */
function auGroupTitle(text){
  const t = String(text || "").split(/(?<=\.)\s/)[0];
  return t.replace(/\.$/, "");
}

/** One line of counts, e.g. "138 tests: 137 passed, 1 failed". */
function auCountsText(items, n){
  const parts = [];
  if(n.passed) parts.push(`${n.passed} passed`);
  if(n.failed) parts.push(`${n.failed} failed`);
  if(n.running) parts.push(`${n.running} running`);
  if(n.none) parts.push(`${n.none} not run`);
  return `${items.length} ${items.length === 1 ? "test" : "tests"}: ${parts.join(", ")}`;
}

/** A Run button; disabled while a run is going or when no local server answered. */
function auRunButton(scope, label, cls){
  const off = !AUDIT_STATE.live || AUDIT_STATE.running;
  const why = AUDIT_STATE.live ? "" : ` title="Start the dashboard with bash scripts/run.sh to run the tests"`;
  return `<button class="btn ${cls === undefined ? "small ghost" : cls}" data-au-run="${esc(scope)}"${off ? " disabled" : ""}${why}>${label}</button>`;
}

/** One test's row: status, name and Run button; opening it shows the description, where it lives and the last outcome. */
function auTestRow(item){
  const s = auStatus(item.id), r = AUDIT_STATE.results[item.id];
  const when = r && r.started ? `run ${esc(r.started.replace("T", " "))}${r.commit ? " at commit " + esc(r.commit) : ""}` : "";
  const secs = r && r.seconds != null ? `${r.seconds < 0.01 ? "<0.01" : r.seconds.toFixed(2)} s` : "";
  const reason = r && r.reason ? `<pre class="au-reason">${esc(r.reason)}</pre>` : "";
  return `<details class="au-test" data-au-id="${esc(item.id)}"><summary>
      ${auBadge(s, true)}<span class="au-name">${esc(item.name)}${item.needs_data ? ` <span class="au-tag" title="Uses the full downloaded data: bash scripts/get_data.sh">Needs data download</span>` : ""}${item.slow ? ` <span class="au-tag" title="Reruns every notebook from the top">Takes a few minutes</span>` : ""}</span>
      ${auRunButton((item.kind === "check" ? "" : "test:") + item.id, "Run")}</summary>
    <div class="au-body">${item.quote ? `<p class="au-quote"><b>The requirement:</b> “${esc(item.quote)}” <span class="au-src">${esc(item.source)}</span></p><p><b>What the test checks:</b> ${esc(item.description)}</p>` : `<p>${esc(item.description)}</p>`}${reason}
      <p class="foot">${esc(item.where)}${item.requirement ? " · requirement " + esc(item.requirement) : ""}${item.kind === "test" ? " · " + esc(item.id) : ""}${when ? " · " + when : ""}${secs ? " · " + secs : ""}</p></div></details>`;
}

/** What each subheading in a split category means, shown under it. */
const AU_WEIGHT = {
  key: ["Key formulas", "The logic that shapes the results, each checked on numbers worked out by hand."],
  simple: ["Simple checks", "One simple step (an average, a share, a sum) on made-up numbers, or that bad input is refused."]
};

/** The rows of a category, with a short heading wherever the tests move to another test file or to the checks.
    In a split category each group lists its key formulas first, then its simple checks, each under a subheading. */
function auRows(items){
  const groups = [];
  items.forEach(i => { const g = groups.find(x => x.name === i.group) || (groups.push({name: i.group, items: []}), groups[groups.length - 1]); g.items.push(i); });
  return groups.map(g => {
    const head = `<div class="au-group">${esc(auGroupTitle(g.name))}</div>`;
    if(!g.items.some(i => i.weight)) return head + g.items.map(auTestRow).join("");
    return head + ["key", "simple"].map(w => {
      const rows = g.items.filter(i => i.weight === w);
      return rows.length ? `<div class="au-weight"><b>${AU_WEIGHT[w][0]}</b> <span>${AU_WEIGHT[w][1]}</span></div>` + rows.map(auTestRow).join("") : "";
    }).join("");
  }).join("");
}

/** The settings table in the foundation category: each setting the model reads and what it rests on. */
function auSettings(cat){
  if(!cat.settings) return "";
  const word = {notebook: "Notebook", published: "Published source", rule: "Challenge rule", none: "No foundation"};
  const name = s => { const t = s.replace(/_/g, " ").replace(/\badu\b/g, "ADU").replace(/\bcv\b/g, "CV"); return t[0].toUpperCase() + t.slice(1); };
  const val = r => r.value == null ? "—" : (typeof r.value === "number" ? r.value.toLocaleString() : esc(r.value));
  return `<details class="au-test au-settings"><summary><span class="au-name"><b>The ${cat.settings.length} settings the model reads, and what each rests on</b></span></summary>
    <div class="au-body"><div class="tablewrap"><table style="width:100%"><thead><tr><th>Setting</th><th>Value</th><th>Rests on</th><th>Where</th></tr></thead><tbody>
    ${cat.settings.map(r => `<tr><td>${esc(name(r.setting))}<div class="foot" style="margin:0">${esc(r.unit || "")}</div></td><td>${val(r)}</td><td>${word[r.foundation] || esc(r.foundation)}</td><td>${esc(r.basis.replace(/^Published: |^Challenge rule: /, ""))}</td></tr>`).join("")}
    </tbody></table></div></div></details>`;
}

/** The Scottsdale blind test's verdict, figure and timeline, leading "Does the model predict well?". */
function auBlind(){
  const BT = blindTest();
  return BT ? `<div class="card au-blind" style="margin:8px 0 12px"><div class="kicker">Scottsdale blind test · ${esc(BT.verdict)}</div>
    <p style="margin:4px 0">${BT.result} ${BT.meaning}</p><div style="max-width:760px">${BT.figure("")}</div>
    <p class="foot" style="margin:4px 0 0">Prediction committed ${BT.day(BT.predicted_on)}; the counting rule and pass mark fixed ${BT.day(BT.rule_on)}, before anyone opened Scottsdale's 2025 permits. Counted by ${esc(BT.counted_by)}, who had not seen the prediction; his AI assistant had read the draft prediction earlier, which he disclosed, and he counted himself. The test below checks that this result is scored by the committed rule and shown as scored.</p></div>` : "";
}

/** One category: its status, name, counts and Run button; opening it shows the intro and every test. */
function auCategory(cat, open){
  const n = auCount(cat.items), s = auRollup(n);
  return `<details class="au-cat" data-au-cat="${esc(cat.id)}"${open ? " open" : ""}><summary>
      ${auBadge(s)}<span class="au-catname">${esc(cat.name)}</span><span class="au-counts">${auCountsText(cat.items, n)}</span>
      ${auRunButton("category:" + cat.id, "Run section")}</summary>
    <div class="au-catbody"><p class="au-intro">${esc(cat.intro)}</p>${cat.id === "predict" ? auBlind() : ""}${auSettings(cat)}
      ${auRows(cat.items)}</div></details>`;
}

/** Draw the whole suite into its section, keeping which categories and tests were open. */
function auDraw(){
  const el = document.getElementById("audit-suite-body");
  if(!el) return;
  const openCats = new Set([...el.querySelectorAll(".au-cat[open]")].map(d => d.dataset.auCat));
  const openTests = new Set([...el.querySelectorAll(".au-test[open]")].map(d => d.dataset.auId));
  const all = AUDIT_STATE.cats.flatMap(c => c.items), n = auCount(all);
  const last = AUDIT_STATE.runs[AUDIT_STATE.runs.length - 1];
  const done = AUDIT_STATE.total - AUDIT_STATE.pending.size;
  const source = AUDIT_STATE.running ? `Running: ${done} of ${AUDIT_STATE.total} done.`
    : last ? `Since the server started: last run ${esc(last.started.replace("T", " "))}${last.commit ? " at commit " + esc(last.commit) : ""}.`
    : window.AUDIT_RESULTS && window.AUDIT_RESULTS.updated ? `Showing the results file: last run ${esc(String(window.AUDIT_RESULTS.updated).replace("T", " "))} at commit ${esc(window.AUDIT_RESULTS.commit)}. Run all to check them again.`
    : "Nothing has run since the server started.";
  const how = AUDIT_STATE.live ? "The tests run on this computer through the dashboard's local server; Run all takes a few minutes, since it reruns every notebook."
    : "To run the tests, start the dashboard with <code>bash scripts/run.sh</code>; the page it opens can run them.";
  const S = window.AUDIT_RESULTS, savedAll = auSavedRows().flatMap(g => g.rows);
  const savedLine = S && S.results && Object.keys(S.results).length
    ? `<div class="au-saved"><span><b>Results file:</b> latest run ${esc(String(S.updated).replace("T", " "))} at commit ${esc(S.commit)}. ${auCountsText(savedAll, auSavedCount(savedAll))}.</span>
        <button class="btn small ghost" data-au-download${AUDIT_STATE.running ? " disabled" : ""}>Download results</button></div>`
    : `<div class="au-saved"><span><b>Results file:</b> no run recorded yet. Each run is recorded here, stamped with its commit and date.</span></div>`;
  const dataCount = all.filter(i => i.needs_data).length;
  const dataNote = dataCount ? `<div class="au-datanote">For a complete audit, download the data first: <code>bash scripts/get_data.sh</code> (about 800 MB). Without it, the ${dataCount} tests tagged <span class="au-tag">Needs data download</span> fail.</div>` : "";
  if(!all.length){ el.innerHTML = `<p class="sub">No list of tests found (data/audit.js). Run <code>python scripts/audit_tests.py --run all --save</code>.</p>`; return; }
  el.innerHTML = `<div class="au-bar">
      <div><b>${auCountsText(all, n)}</b><div class="sub" style="margin:2px 0 0">${source} ${how}</div></div>
      <div class="au-actions">${auRunButton("all", AUDIT_STATE.running ? "Running…" : "Run all", "")}</div>${dataNote}${savedLine}</div>
    ${AUDIT_STATE.cats.map(c => auCategory(c, openCats.has(c.id))).join("")}`;
  openTests.forEach(id => { const d = el.querySelector(`.au-test[data-au-id="${CSS.escape(id)}"]`); if(d) d.open = true; });
}

/** Ask the local server to run a scope and update each row as its result arrives. */
async function auRun(scope){
  if(AUDIT_STATE.running || !AUDIT_STATE.live) return;
  AUDIT_STATE.running = true;
  auDraw();
  try {
    const res = await fetch("/api/tests/run?scope=" + encodeURIComponent(scope), {method: "POST", headers: {"X-HousingCast": "run"}});
    if(res.status === 409) throw new Error("another run is already going (perhaps in another window); its results will appear here when you reopen this tab");
    if(!res.ok || !res.body) throw new Error("the server answered " + res.status);
    const reader = res.body.getReader(), dec = new TextDecoder();
    let buf = "", run = null;
    for(;;){
      const {value, done} = await reader.read();
      if(done) break;
      buf += dec.decode(value, {stream: true});
      let cut;
      while((cut = buf.indexOf("\n")) >= 0){
        const line = buf.slice(0, cut); buf = buf.slice(cut + 1);
        if(!line.trim()) continue;
        const msg = JSON.parse(line);
        if(msg.type === "start"){ run = {scope: msg.scope, commit: msg.commit, started: msg.started}; AUDIT_STATE.runs.push(run); msg.ids.forEach(id => AUDIT_STATE.pending.add(id)); AUDIT_STATE.total = msg.ids.length; }
        if(msg.type === "result"){ AUDIT_STATE.pending.delete(msg.id); AUDIT_STATE.results[msg.id] = Object.assign({}, msg, {commit: run && run.commit, started: run && run.started}); }
        auDraw();
      }
    }
  } catch(err) {
    const el = document.getElementById("audit-suite-error");
    if(el) el.textContent = "The run stopped: " + err.message + ". Is the dashboard still running (bash scripts/run.sh)?";
  } finally {
    AUDIT_STATE.pending.clear();
    AUDIT_STATE.running = false;
    AUDIT_STATE.total = 0;
    auDraw();
    auReloadSaved();
  }
}

/** The results file's tests in catalog order with their recorded result (or none). */
function auSavedRows(){
  const saved = (window.AUDIT_RESULTS && window.AUDIT_RESULTS.results) || {};
  return AUDIT_STATE.cats.map(cat => ({cat, rows: cat.items.map(i => ({item: i, r: saved[i.id]}))}));
}

/** Count recorded results by status: passed, failed, and none for a test never recorded. */
function auSavedCount(rows){
  const n = {passed: 0, failed: 0, running: 0, none: 0};
  rows.forEach(x => { n[x.r ? auPassFail(x.r.status) : "none"]++; });
  return n;
}

/** Download the results file as a PDF: the latest recorded result of every test, with its commit and time (js/audit_pdf.js). */
function auDownload(){
  const S = window.AUDIT_RESULTS;
  if(!S || !S.results) return;
  const groups = auSavedRows(), all = groups.flatMap(g => g.rows);
  const commits = [...new Set(all.map(x => x.r && x.r.commit).filter(Boolean))];
  const ink = [0.11, 0.1, 0.09], grey = [0.42, 0.4, 0.37];
  const tone = {passed: [0.06, 0.46, 0.43], failed: [0.73, 0.11, 0.11], none: [0.48, 0.46, 0.42]};
  const when = t => String(t || "").replace("T", " ");
  const blocks = [
    {text: "HousingCast test results", size: 20, bold: true},
    {text: `Latest run ${when(S.updated)} at commit ${S.commit || "unknown"}. Commits in this file: ${commits.join(", ") || "unknown"}.`, size: 10, color: grey, gap: 6},
    {text: `${auCountsText(all, auSavedCount(all))}.`, size: 12, bold: true, gap: 10},
    {text: "Each line is the latest recorded result of one test, from the project's own test suite, run from the dashboard's Audit tab (or scripts/audit_tests.py). Every test passes or fails; a failed test says why, such as a challenge requirement not yet met or data not downloaded. A commit ending in -modified was run with changes not yet committed.", size: 9, color: grey, gap: 4}];
  groups.forEach(({cat, rows}) => {
    blocks.push({text: cat.name, size: 14, bold: true, gap: 18});
    blocks.push({text: `${auCountsText(rows, auSavedCount(rows))}. ${cat.intro}`, size: 9, color: grey, gap: 2});
    let group = null, weight = null;
    const order = [...new Set(rows.map(x => x.item.group))], rank = x => order.indexOf(x.item.group) * 2 + (x.item.weight === "simple" ? 1 : 0);
    rows.map((x, k) => [x, k]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(p => p[0]).forEach(({item, r}) => {
      const s = r ? auPassFail(r.status) : "none";
      if(item.group !== group){ group = item.group; weight = null; blocks.push({text: auGroupTitle(group), size: 9, bold: true, color: grey, gap: 8}); }
      if(item.weight && item.weight !== weight){ weight = item.weight; blocks.push({text: AU_WEIGHT[weight][0], size: 8.5, bold: true, color: grey, indent: 66, gap: 3}); }
      blocks.push({text: item.name + (item.needs_data ? "  (needs data download)" : ""), size: 9.5, indent: 66, color: ink, gap: 2, label: {text: AU_LOOK[s].word, color: tone[s]}});
      if(s !== "passed" && item.quote) blocks.push({text: `Requirement: “${item.quote}” (${item.source})`, size: 8.5, indent: 66, color: grey, gap: 1});
      if(r && s !== "passed" && r.reason) blocks.push({text: r.reason.trim().split("\n").slice(-4).join(" "), size: 8.5, indent: 66, color: s === "failed" ? tone.failed : grey, gap: 1});
    });
  });
  const blob = pdfDocument(blocks, `HousingCast test results, ${when(S.updated).slice(0, 10)}, commit ${S.commit || "unknown"}`);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `housingcast-test-results-${S.commit || "local"}-${String(S.updated).slice(0, 10)}.pdf`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Load the results file again after a run (the server has just rewritten it), then redraw. */
function auReloadSaved(){
  const tag = document.createElement("script");
  tag.src = "data/audit_results.js?v=" + Date.now();
  tag.onload = tag.onerror = () => { tag.remove(); auDraw(); };
  document.head.appendChild(tag);
}

/** Take this server session's results from the server: after a refresh, the tab shows what already ran.
    If a run is still going (it carries on through a refresh), keep asking until it ends. */
function auLoadSession(){
  return fetch("/api/tests/session").then(r => r.ok ? r.json() : null).then(sess => {
    if(!sess) return;
    AUDIT_STATE.results = sess.results || {};
    AUDIT_STATE.runs = sess.runs || [];
    const going = sess.running;
    AUDIT_STATE.pending = new Set(going ? going.ids : []);
    if(going && !AUDIT_STATE.total) AUDIT_STATE.total = going.ids.length + Object.values(AUDIT_STATE.results).filter(r => r.started === going.started).length;
    const was = AUDIT_STATE.running;
    AUDIT_STATE.running = !!going;
    if(!going) AUDIT_STATE.total = 0;
    auDraw();
    if(going) setTimeout(auLoadSession, 1000);
    else if(was) auReloadSaved();
  }).catch(() => {});
}

/** Fill the Audit tab's test-suite section, then check for the local server and, if it answers, load the current list of tests. */
function renderAuditSuite(){
  auDraw();
  const el = document.getElementById("audit-suite-body");
  if(el && !el.dataset.wired){
    el.dataset.wired = "1";
    el.addEventListener("click", e => {
      if(e.target.closest("[data-au-download]")){ auDownload(); return; }
      const b = e.target.closest("[data-au-run]");
      if(!b) return;
      e.preventDefault(); e.stopPropagation();   // a button in a row's summary must not open or close the row
      if(!b.disabled) auRun(b.dataset.auRun);
    });
  }
  if(location.protocol !== "http:" && location.protocol !== "https:") return;
  fetch("/api/health").then(r => r.ok ? r.json() : null).then(h => {
    if(!h || h.server !== "housingcast-local") return null;
    return fetch("/api/tests").then(r => r.ok ? r.json() : null).then(cats => {
      if(!cats || !cats.length){   // a server started before the Audit tab's runner was added: it can't run tests
        const err = document.getElementById("audit-suite-error");
        if(err) err.textContent = "The dashboard's server running now is an older copy that can't run tests. Stop it (Ctrl+C in its window, or close that window) and start it again with bash scripts/run.sh.";
        return;
      }
      AUDIT_STATE.cats = cats;
      AUDIT_STATE.live = true;
      return auLoadSession();
    });
  }).catch(() => {});
}
