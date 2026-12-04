"use strict";
/** @file The Audit tab's test suite: every unit test and repository check, grouped by category, with buttons to run them.

   The list of tests comes from data/audit.js (scripts/audit_tests.py --save); it holds no results, so every test
   starts as not run. When the dashboard runs from the local server (bash scripts/run.sh), the buttons ask the server
   to run the tests and each result appears as it finishes. This visit's results stay while the page is open, across
   tabs, and clear when it is closed or reloaded. Every run is also recorded in the results file, data/audit_results.js:
   each test's latest result, stamped with the commit and time of its run. It carries across visits, the bar at the top
   summarizes it, and Download results saves it as a readable file. Nothing here types a result by hand. */

const AUDIT_STATE = {
  live: false,        // the local server answered, so tests can run
  running: false,     // a run is going: every Run button waits
  cats: (window.AUDIT && window.AUDIT.categories) || [],
  results: {},        // id -> {status, seconds, reason, commit, started}: this page's results only
  pending: new Set(), // ids queued or running in the current run
  runs: []            // each run on this page: {scope, commit, started}
};

// What each status looks like: a symbol and a word, so the status never rests on color alone.
const AU_LOOK = {
  passed:  {icon: "✓", word: "Passed", color: "var(--checked)"},
  failed:  {icon: "✗", word: "Failed", color: "var(--bad)"},
  skipped: {icon: "◐", word: "In progress", color: "var(--warn)"},
  running: {icon: "●", word: "Running", color: "var(--data)"},
  none:    {icon: "○", word: "Not run", color: "var(--muted)"}
};

/** Return a test's current status: running if queued in this run, else its last result, else "none". */
function auStatus(id){
  if(AUDIT_STATE.pending.has(id)) return "running";
  const r = AUDIT_STATE.results[id];
  return r ? r.status : "none";
}

/** Count a list of items by status. */
function auCount(items){
  const n = {passed: 0, failed: 0, skipped: 0, running: 0, none: 0};
  items.forEach(i => { n[auStatus(i.id)]++; });
  return n;
}

/** A group's status from its counts: running, then failed, then in progress (skipped), then passed or not run. */
function auRollup(n){
  if(n.running) return "running";
  if(n.failed) return "failed";
  if(n.skipped) return "skipped";
  if(n.passed && !n.none) return "passed";
  return n.passed ? "passed" : "none";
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

/** One line of counts, e.g. "138 tests: 137 passed, 1 in progress". */
function auCountsText(items, n){
  const parts = [];
  if(n.passed) parts.push(`${n.passed} passed`);
  if(n.failed) parts.push(`${n.failed} failed`);
  if(n.skipped) parts.push(`${n.skipped} in progress`);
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
      ${auBadge(s, true)}<span class="au-name">${esc(item.name)}</span>
      ${auRunButton((item.kind === "check" ? "" : "test:") + item.id, "Run")}</summary>
    <div class="au-body"><p>${esc(item.description)}</p>${reason}
      <p class="foot">${esc(item.where)}${item.kind === "test" ? " · " + esc(item.id) : ""}${when ? " · " + when : ""}${secs ? " · " + secs : ""}</p></div></details>`;
}

/** The rows of a category, with a short heading wherever the tests move to another test file or to the checks. */
function auRows(items){
  let last = null;
  return items.map(i => {
    const head = i.group !== last ? `<div class="au-group">${esc(auGroupTitle(i.group))}</div>` : "";
    last = i.group;
    return head + auTestRow(i);
  }).join("");
}

/** One category: its status, name, counts and Run button; opening it shows the intro and every test. */
function auCategory(cat, open){
  const fast = cat.items.filter(i => !i.slow), slow = cat.items.filter(i => i.slow);
  const n = auCount(cat.items), s = auRollup(n);
  const slowBlock = slow.length ? `<div class="au-slow"><p class="sub">${slow.length === 1 ? "One test reruns" : slow.length + " tests rerun"} every notebook from the top, which takes several minutes, so Run all leaves ${slow.length === 1 ? "it" : "them"} out.</p>
      ${auRunButton("slow:" + cat.id, "Rerun the notebooks")}</div>` : "";
  return `<details class="au-cat" data-au-cat="${esc(cat.id)}"${open ? " open" : ""}><summary>
      ${auBadge(s)}<span class="au-catname">${esc(cat.name)}</span><span class="au-counts">${auCountsText(cat.items, n)}</span>
      ${auRunButton("category:" + cat.id, "Run section")}</summary>
    <div class="au-catbody"><p class="au-intro">${esc(cat.intro)}</p>${slowBlock}
      ${auRows(fast.concat(slow))}</div></details>`;
}

/** Draw the whole suite into its section, keeping which categories and tests were open. */
function auDraw(){
  const el = document.getElementById("audit-suite-body");
  if(!el) return;
  const openCats = new Set([...el.querySelectorAll(".au-cat[open]")].map(d => d.dataset.auCat));
  const openTests = new Set([...el.querySelectorAll(".au-test[open]")].map(d => d.dataset.auId));
  const all = AUDIT_STATE.cats.flatMap(c => c.items), n = auCount(all);
  const last = AUDIT_STATE.runs[AUDIT_STATE.runs.length - 1];
  const source = last ? `This visit: last run ${esc(last.started.replace("T", " "))}${last.commit ? " at commit " + esc(last.commit) : ""}.`
    : "Nothing has run on this visit yet.";
  const how = AUDIT_STATE.live ? "The tests run on this computer through the dashboard's local server."
    : "To run the tests, start the dashboard with <code>bash scripts/run.sh</code>; the page it opens can run them.";
  const S = window.AUDIT_RESULTS, savedAll = auSavedRows().flatMap(g => g.rows);
  const savedLine = S && S.results && Object.keys(S.results).length
    ? `<div class="au-saved"><span><b>Results file:</b> latest run ${esc(String(S.updated).replace("T", " "))} at commit ${esc(S.commit)}. ${auCountsText(savedAll, auSavedCount(savedAll))}.</span>
        <button class="btn small ghost" data-au-download${AUDIT_STATE.running ? " disabled" : ""}>Download results</button></div>`
    : `<div class="au-saved"><span><b>Results file:</b> no run recorded yet. Each run is recorded here, stamped with its commit and date.</span></div>`;
  if(!all.length){ el.innerHTML = `<p class="sub">No list of tests found (data/audit.js). Run <code>python scripts/audit_tests.py --run all --save</code>.</p>`; return; }
  el.innerHTML = `<div class="au-bar">
      <div>${auBadge(auRollup(n))} <b>${auCountsText(all, n)}</b><div class="sub" style="margin:2px 0 0">${source} ${how}</div></div>
      <div class="au-actions">${auRunButton("all", AUDIT_STATE.running ? "Running…" : "Run all", "")}</div>${savedLine}</div>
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
        if(msg.type === "start"){ run = {scope: msg.scope, commit: msg.commit, started: msg.started}; AUDIT_STATE.runs.push(run); msg.ids.forEach(id => AUDIT_STATE.pending.add(id)); }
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
    auDraw();
    auReloadSaved();
  }
}

/** The results file's tests in catalog order with their recorded result (or none). */
function auSavedRows(){
  const saved = (window.AUDIT_RESULTS && window.AUDIT_RESULTS.results) || {};
  return AUDIT_STATE.cats.map(cat => ({cat, rows: cat.items.map(i => ({item: i, r: saved[i.id]}))}));
}

/** Count recorded results by status: passed, failed, skipped, and none for a test never recorded. */
function auSavedCount(rows){
  const n = {passed: 0, failed: 0, skipped: 0, running: 0, none: 0};
  rows.forEach(x => { n[x.r ? x.r.status : "none"]++; });
  return n;
}

/** Download the results file as readable Markdown: the latest recorded result of every test, with its commit and time. */
function auDownload(){
  const S = window.AUDIT_RESULTS;
  if(!S || !S.results) return;
  const groups = auSavedRows(), all = groups.flatMap(g => g.rows);
  const commits = [...new Set(all.map(x => x.r && x.r.commit).filter(Boolean))];
  const out = ["# HousingCast test results", "",
    `Latest run: ${String(S.updated).replace("T", " ")} at commit ${S.commit || "unknown"}`,
    `Commits in this file: ${commits.join(", ") || "unknown"}`, "",
    `Totals: ${auCountsText(all, auSavedCount(all))}`, ""];
  groups.forEach(({cat, rows}) => {
    out.push(`## ${cat.name}`, "", auCountsText(rows, auSavedCount(rows)), "");
    rows.forEach(({item, r}) => {
      const s = r ? r.status : "none";
      const when = r ? `, ${String(r.started).replace("T", " ")}, commit ${r.commit}` : "";
      out.push(`- ${AU_LOOK[s].word}: ${item.name} (${item.id}${when})` + (r && r.status !== "passed" && r.reason ? `\n  - ${r.reason.trim().split("\n").slice(-3).join(" / ")}` : ""));
    });
    out.push("");
  });
  const blob = new Blob([out.join("\n")], {type: "text/markdown"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `housingcast-test-results-${S.commit || "local"}-${String(S.updated).slice(0, 10)}.md`;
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
      auDraw();
    });
  }).catch(() => {});
}
