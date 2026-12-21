"use strict";
/** @file Provide the helpers, the tab router and the plain-language explanations that every tab shares.

   HousingCast estimates how many more housing units a statewide housing reform would bring over five years,
   for any state, with a range. The dashboard is one page with tabs (Home, Research,
   Simulator, Pro Forma, Evidence, About); each tab's code lives in its own file and registers a render
   function here. This file is loaded first. Why it matters: every other tab relies on it. */
// --- Formatting and text helpers ---

/** Read a CSS custom property (such as "--accent") from the page. */
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
/** fmt: thousands separators; fmt0: rounded to a whole number first. */
const fmt = d3.format(","), fmt0 = n => fmt(Math.round(n));
/** Round an estimate so it does not look more precise than it is: to the nearest 50 from 1,000 up, otherwise to the nearest 10. */
const r50 = n => Math.abs(n) >= 1000 ? Math.round(n/50)*50 : Math.round(n/10)*10;
/** Escape text for safe use inside HTML. */
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
// Badges that mark a figure as real data or an illustrative preview.
/** Remove internal record numbers (decision-log entries such as "D-119" and requirement codes such as
    "SCN-5") from text meant for readers; they live in the repository, not on the page. */
const plain = t => t.replace(/\s*\((?:D-\d{3})(?:,\s*D-\d{3})*\)/g, "").replace(/,\s*D-\d{3}(?=[),.;])/g, "")
  .replace(/(?<=[.;]) D-\d{3}\./g, "").replace(/\s*\(SCN-\d\)/g, "").replace(/\bSCN-(\d)\b/g, "challenge scenario $1")
  .replace(/\bD-\d{3}('s)?\s*/g, "");
/** Apply plain() to every string inside the page's data, once, as it loads. */
function plainAll(o){ if(!o || typeof o !== "object") return; for(const k of Object.keys(o)){ const v = o[k];
  if(typeof v === "string") o[k] = plain(v); else plainAll(v); } }
[window.SITE, window.STATE_DATA, window.SCENARIOS].forEach(plainAll);
const SITE = window.SITE;
const DECLOG = "../../../planning/decision_log.md";
/** Link to an entry in the decision log, which records why each choice was made. */
const decLink = id => `<a href="${DECLOG}" target="_blank" title="Decision log entry ${id}">${id}</a>`;

// --- Decision-log numbers are for the team, not readers: strip "D-123" references from what the page shows ---
const D_REFS = [[/\s*\((?:D-\d{3}(?:,\s*)?)+\)/g, ""], [/\((?:D-\d{3}(?:,\s*)?)+[;,]\s*/g, "("], [/[;,]\s*(?:D-\d{3}(?:,\s*)?)+\)/g, ")"],
  [/^\s*(?:D-\d{3}(?:,\s*)?)+[:.]\s*/g, ""], [/\s*·\s*(?:D-\d{3}(?:,\s*)?)+/g, ""], [/(?:D-\d{3}(?:,\s*)?)+\s*·\s*/g, ""],
  [/[;,]\s*(?:D-\d{3}(?:,\s*)?)+(?=[.\s]|$)/g, ""], [/\s*(?:D-\d{3}(?:,\s*)?)+\s*$/g, ""]];
/** A text with its decision-log references removed. */
const noDRefs = t => D_REFS.reduce((s,[re,to])=>s.replace(re,to), t);
/** Remove decision-log references from every text node and hover title under a node. */
function stripDRefs(root){
  if(!root || !/D-\d{3}/.test(root.textContent + (root.getAttribute ? (root.getAttribute("title")||"") : ""))) return;
  const w=document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while((n=w.nextNode())) if(/D-\d{3}/.test(n.nodeValue)){ const v=noDRefs(n.nodeValue); if(v!==n.nodeValue) n.nodeValue=v; }  // only on change, or the observer loops
  (root.querySelectorAll ? [root, ...root.querySelectorAll("[title]")] : []).forEach(e=>{ const t=e.getAttribute && e.getAttribute("title"); if(t && /D-\d{3}/.test(t) && noDRefs(t)!==t) e.setAttribute("title", noDRefs(t)); });
}
new MutationObserver(ms=>ms.forEach(m=>{ if(m.type==="characterData") stripDRefs(m.target.parentNode); else m.addedNodes.forEach(n=>stripDRefs(n.nodeType===3 ? n.parentNode : n)); }))
  .observe(document.documentElement, {childList:true, subtree:true, characterData:true});

// --- Notebook references link to the notebook on GitHub, where its saved tables and figures show without running it ---
const NOTEBOOK_URL = "https://github.com/JacobColombo4729/HousingCast/blob/main/notebooks/";
/** The file of notebook n (Research Appendix D's list, FINDINGS), or null if there is none. */
const notebookFile = n => { const row = typeof FINDINGS !== "undefined" && FINDINGS.find(r => +r[0] === +n); return row ? row[1] : null; };
const NB_REF = /\b([Nn]otebooks?)(\s+)(\d{1,2}(?:(?:,\s*|,?\s+and\s+|\s+or\s+)\d{1,2})*)/g;
const NB_SKIP = new Set(["A", "CODE", "PRE", "SCRIPT", "STYLE", "TEXTAREA", "BUTTON", "OPTION", "TITLE", "text", "tspan"]);
/** Turn every "notebook 12" (and "notebooks 3 and 6") under a node into links to those notebooks. */
function linkNotebooks(root){
  if(!root || root.nodeType !== 1 || !/[Nn]otebooks?\s+\d/.test(root.textContent)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), hits = []; let n;
  while((n = w.nextNode())){
    if(!/[Nn]otebooks?\s+\d/.test(n.nodeValue)) continue;
    let e = n.parentNode, skip = false;
    while(e && e !== document.body){ if(NB_SKIP.has(e.nodeName) || NB_SKIP.has(e.nodeName.toUpperCase())){ skip = true; break; } e = e.parentNode; }
    if(!skip) hits.push(n);
  }
  hits.forEach(t => {
    const v = t.nodeValue, frag = document.createDocumentFragment(); let last = 0, m, changed = false;
    NB_REF.lastIndex = 0;
    while((m = NB_REF.exec(v))){
      const nums = m[3].match(/\d{1,2}/g);
      if(!nums.every(notebookFile)) continue;
      changed = true;
      frag.append(v.slice(last, m.index));
      const link = (label, num) => { const a = document.createElement("a"); a.href = NOTEBOOK_URL + notebookFile(num);
        a.target = "_blank"; a.rel = "noopener"; a.title = "Open notebook " + num + " on GitHub"; a.textContent = label; return a; };
      if(nums.length === 1) frag.append(link(m[0], nums[0]));
      else { frag.append(m[1] + m[2]); let rest = m[3], k = 0;
        rest.replace(/\d{1,2}|\D+/g, part => { frag.append(/^\d/.test(part) ? link(part, nums[k++]) : part); return part; }); }
      last = m.index + m[0].length;
    }
    if(changed){ frag.append(v.slice(last)); t.parentNode.replaceChild(frag, t); }
  });
}
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(x=>linkNotebooks(x.nodeType===3 ? x.parentNode : x))))
  .observe(document.documentElement, {childList:true, subtree:true});

// --- Router: show the tab named in the URL (#tab/sub) ---
// Each tab is drawn the first time it is opened, so the page starts quickly.
const TABS = ["home","research","research2","policy","project","audit","evidence","about"];
const RENDERED = {}, RENDER = {};
let currentTab = null;
/** Show the tab in location.hash, render it the first time, and pass any sub-path to its _sub handler. */
function route(){
  if(location.hash === "#results"){ location.replace("#research/results"); return; }   // the Results tab moved into Research
  const parts = (location.hash.slice(1) || "home").split("/"), tab = parts[0], sub = parts.slice(1).join("/");
  const t = TABS.includes(tab) ? tab : "home";
  TABS.forEach(x=>document.getElementById("tab-"+x).classList.toggle("on", x===t));
  document.querySelectorAll(".tabsnav a").forEach(a=>{ if(a.dataset.tab===t) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); });
  if(!RENDERED[t] && RENDER[t]){ RENDER[t](); RENDERED[t]=true; }
  if(RENDER[t+"_sub"]) RENDER[t+"_sub"](sub);
  if(currentTab!==t){ window.scrollTo(0,0); currentTab=t; }
}
/** Fill a sub-menu with one toggle button per [key, label], marking the current one as pressed. */
function subnav(el, items, current, onPick){
  el.innerHTML = items.map(([k,l])=>`<button aria-pressed="${k===current}" data-k="${k}">${l}</button>`).join("");
  el.querySelectorAll("button").forEach(b=>b.onclick=()=>onPick(b.dataset.k));
}

// --- Sources: State law, Economics, References and Data (Simulator card and Research Appendix F) ---
// Each section's groups, in order: [card code, label]. The codes are set in docs/references/references.yaml
// and config/datasets.yaml ("card"); the builder exports them as SITE.sources.
const SRC_SECTIONS = [
  ["State law",  [["law-state","State laws and bills"], ["law-local","City and county codes"]]],
  ["Economics",  [["econ-fees","Development fees"], ["econ-market","Market and costs"]]],
  ["References", [["ref-research","Research"], ["ref-tools","Tools and examples"]]],
  // Every dataset, with its years and licence (config/datasets.yaml).
  ["Data",       [["econ-data","Data in the model"], ["ref-evidence","Evidence from past reforms"], ["ref-maps","Maps and geography"],
                  ["data-layer","Arizona cost layer: downloaded, entering the model"]]]];
const SRC_LAW_NAMES = {adu:"ADUs", middle_housing:"Middle housing", fees:"Development fees", approvals:"Approval deadlines"};
/** The sources grouped by section: with az, Arizona's own documents and its state laws (events) too. */
function groupSources(az, events){
  const all=((window.SITE||{}).sources||[]).filter(r=>az || !r.az);
  const order=(x,y)=>(y.az-x.az) || (x.to_get-y.to_get) || ((y.year||0)-(x.year||0));
  const laws=(events||[]).filter(e=>e.scope==="state").map(e=>({law:e}));
  return SRC_SECTIONS.map(([name,groups])=>({name, groups: groups.map(([code,label])=>({label,
    items: (code==="law-state"?laws:[]).concat(all.filter(r=>r.card===code).sort(order))})).filter(g=>g.items.length)}));
}
/** How many sources each section holds, by section name. */
const srcCounts = secs => Object.fromEntries(secs.map(sec=>[sec.name, sec.groups.reduce((n,g)=>n+g.items.length, 0)]));
/** One source as a list item; full adds its note. */
function srcItem(r, full){
  if(r.law){ const e=r.law, bill=(e.citation||e.id).split(";")[0];
    return `<li><b>${SRC_LAW_NAMES[e.policy]||e.policy}:</b> ${e.url?`<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(bill)}</a>`:esc(bill)}${e.coverage?` <span style="opacity:.75">(${esc(e.coverage.split(";")[0])})</span>`:""}</li>`; }
  const t = r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.title)}</a>` : esc(r.title);
  const who = [r.publisher, r.year].filter(Boolean).join(", ");
  const flags = (r.to_get?` <span class="srcflag">to get</span>`:"") + (r.unchecked?` <span class="srcflag warn">not yet checked: do not cite</span>`:"");
  return `<li>${t}${who?` <span style="opacity:.75">(${esc(who)})</span>`:""}${flags}${full&&r.note?`<div class="srcnote">${esc(r.note)}</div>`:""}</li>`;
}
/** A short list: each section's first few sources, those we hold and have checked first, and how many more. */
function srcPreview(secs, shown){
  const rank=r=>r.law?0:(r.to_get?1:0)+(r.unchecked?2:0);
  return secs.map(sec=>{ const items=sec.groups.flatMap(g=>g.items);
    const top=items.map((r,i)=>[r,i]).sort((a,b)=>rank(a[0])-rank(b[0]) || a[1]-b[1]).slice(0,shown).map(x=>x[0]);
    return `<div><div class="kicker" style="margin-top:14px">${sec.name}</div>`+(top.length?`<ul class="evlist">${top.map(r=>srcItem(r,false)).join("")}</ul>`:`<p class="foot">None yet.</p>`)+
      (items.length>top.length?`<p class="foot" style="margin-top:4px">and ${items.length-top.length} more</p>`:"")+`</div>`; }).join("");
}
/** The full list in columns: State law, Economics, References and Data. */
const srcColumns = secs => `<div class="srccols">${secs.map(sec=>`<div><div class="kicker">${sec.name}</div>${sec.groups.map(g=>`<h4 class="srcgroup">${g.label} <span style="opacity:.6">${g.items.length}</span></h4><ul class="evlist">${g.items.map(r=>srcItem(r,true)).join("")}</ul>`).join("") || `<p class="foot">None yet.</p>`}</div>`).join("")}</div>`;
/** Metro size (review M4, D-166): each county's group from the USDA's 2023 Rural-Urban Continuum Codes. */
const METRO = {large: "Large metros", smaller: "Smaller metros", rural: "Rural"};
/** What one unit leaves after land, construction and soft costs, in words: "leaves $X a unit" or "falls $X a unit short", to the nearest $100. */
const roomWords = v => v >= 0 ? `leaves $${fmt0(Math.round(v / 100) * 100)} a unit` : `falls $${fmt0(Math.round(-v / 100) * 100)} a unit short`;
/** The names of a state's counties in one metro-size group, without "County". */
const metroCounties = (ST, g) => Object.values((ST && ST.counties) || {}).filter(c => c.metro === g)
  .sort((a, b) => (b.baseline || 0) - (a.baseline || 0)).map(c => c.name.replace(/ (County|Parish|Borough|Census Area|City and Borough|Municipality)$/, ""));

/** How many counties a zoning reform's typical project pays in, and how much of the state those counties hold
    (review M4): a bare count treats a rural county like Maricopa, so it always comes with the share of the lots
    the reform newly allows and of the units permitted under current law. kind: "adu" or "mid". Returns
    {pays, of, text}, text like "N of M counties, which hold X% of the newly allowed lots and Y% of the units
    permitted", or null without county results. */
// The ranking rules (docs/guide/CORE_QUESTION.md, Research 4.6): one reform is clearly ahead of another when its low
// estimate of added units is above the other's middle. The leading group is every reform no other is clearly ahead
// of, largest middle first: one reform is a clear leader, two tie for the lead, all three means no clear leader.
// What a reform's added units pay back within five years: taxes plus the fees they pay. For the fee cut that includes
// the half of the fee each added unit still pays, which the model keeps apart from its tax revenue, so every page's
// "paid back" means the same thing (Home, the Simulator's cards, Research Table 6).
/** The Scottsdale blind test, scored from the counted permits by its committed rule (SITE.blind, built by
 *  design/build_dashboard_data.py from notebook 25's inputs and config/blind/scottsdale_counts.csv). Null until counted. */
function blindTest(){
  const B = SITE && SITE.blind;
  if(!B) return null;
  const n1 = v => (v < 0 ? "−" : "") + Math.abs(v).toFixed(1);
  const day = d => new Date(d + "T00:00:00").toLocaleDateString("en-US", {month: "long", day: "numeric", year: "numeric"});
  const where = B.inside ? "inside" : B.side;
  const swing = B.added > B.spread_high ? `more than any of the 2022-2024 years' own swings (${n1(B.spread_low)} to +${n1(B.spread_high)})`
    : `within the 2022-2024 years' own swings (${n1(B.spread_low)} to +${n1(B.spread_high)})`;
  return {...B, n1, day,
    verdict: B.inside ? "Inside the predicted range" : "Outside the predicted range",
    result: `Scottsdale added ${n1(B.added)} ADU and guest-house permits in 2025 over its 2022-2024 average of ${n1(B.baseline)}: ${where} the predicted 80% range of ${n1(B.low)} to ${n1(B.high)} (middle ${n1(B.middle)}), at ${Math.round(B.share_of_middle * 100)}% of the middle, and ${swing}.`,
    meaning: B.inside ? "By its rule the test passes."
      : `By its rule the test fails. The model is not changed to fit it; its first-year ADU estimate may run ${B.side === "below" ? "high" : "low"} for cities like Scottsdale.`,
    figure: caption => `<figure class="fig r2-fig"><img src="figures/nb25_blind_result.svg" alt="Scottsdale's 2025 added permits against the predicted 80% range and the 2022-2024 years' own swings">${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>`};
}

/** The challenge's three scenarios as it states them (the model's data, SCENARIOS), in the order the site lists them. */
function challengeScenarios(){
  const st = window.SCENARIOS && (window.SCENARIOS.states["04"] || Object.values(window.SCENARIOS.states)[0]);
  return ["adu", "mid", "fee"].map(k => st && (st.scenarios || []).find(x => x.key === k)).filter(s => s && s.challenge);
}
/** How the model reads each scenario against Arizona's current law. Written here: it describes the method, not a result. */
const SCENARIO_HOW = {
  adu: "Detached and semi-detached ADUs of at least 600 square feet, with no added parking, where current law does not already allow them: in Arizona, cities and towns of 75,000 or fewer, since HB 2720 already covers the larger cities.",
  mid: "2 to 6 units, up to three stories, on lots now limited to one: in Arizona, everywhere except the lots within a mile of downtown in cities over 75,000, which HB 2721 already covers.",
  fee: "The challenge's $50,000 of fees a unit, cut by half on every unit permitted, and split into the four fee categories by each city's own shares (notebook 19)."};
/** Research's Appendix A: each scenario in the challenge's words beside how the model reads it (Table A1). */
const scenarioAppendix = () => `<p>The challenge asks for a baseline and at least three of five benchmark scenarios. We model three of them as statewide laws. Table A1 gives each in the challenge's own words beside how the model reads it against Arizona's current law. Parking Requirement Reduction is modelled separately, for Maricopa, Pima and Pinal counties, whose cities' parking codes we read (Section 6.7). Transit-Oriented Density is not modelled (Section 8.3).</p>
  <div class="tablewrap"><table class="ptable"><caption><b>Table A1.</b> The challenge's scenarios</caption><thead><tr><th>Scenario</th><th>As the challenge states it</th><th>How we model it</th></tr></thead><tbody>${challengeScenarios().map(s => `<tr><td>${esc(s.label)}</td><td>${esc(s.challenge)}</td><td>${SCENARIO_HOW[s.key] || ""}</td></tr>`).join("")}</tbody></table></div>`;
/** The challenge's scenarios as a bulleted list (Home, About). */
/** The three reforms' agreed names, numbers and colour tokens (--r1, --r2, --r3), as the Simulator and Home show them. */
const REFORM = {fee: {n: 1, name: "Development fee reduction", tok: "r1"}, mid: {n: 2, name: "2 to 6 units per lot", tok: "r2"},
  adu: {n: 3, name: "Accessory dwelling units (ADUs)", tok: "r3"}};
const REFORM_ORDER = ["fee", "mid", "adu"];
const reformLabel = k => `Reform ${REFORM[k].n} · ${REFORM[k].name}`;
/** CSS variables for one reform's colours: --c (the hue), --cs (solid), --ci (ink), --cm2 (light map shade), --co (on navy). */
const reformVars = k => { const t = REFORM[k].tok; return `--c:var(--${t});--cs:var(--${t}-solid);--ci:var(--${t}-ink);--ct:var(--${t}-tint);--cm2:var(--${t}-m2);--co:var(--${t}-on)`; };
/** The challenge's scenarios, in the reforms' order, each titled "Reform N · " and its challenge name. */
const scenarioList = () => { const S = challengeScenarios();
  return `<ul class="scn">${REFORM_ORDER.map(k => S.find(s => s.key === k)).filter(Boolean).map(s => `<li style="${reformVars(s.key)}"><b><span class="sq"></span>Reform ${REFORM[s.key].n} · ${esc(s.label)}.</b> ${esc(s.challenge)}</li>`).join("")}</ul>`; };

function paidBack(s, ST){
  const still = s.key === "fee" && ST && ST.fee ? (ST.fee.benchmark - ST.fee.benchmark * ST.fee.cut) * s.central : 0;
  return s.revenue + still;
}

function leadGroup(S, keys){
  return keys.filter(x => !keys.some(y => y !== x && S[y].low > S[x].central)).sort((a, b) => S[b].central - S[a].central);
}

function paysIn(ST, kind){
  if (!ST || !ST.counties) return null;
  const roomKey = kind === "adu" ? "adu_room" : "mid_room", lotKey = kind === "adu" ? "eligible_adu" : "eligible_mid";
  const C = Object.values(ST.counties), W = C.filter(c => c[roomKey] != null), P = W.filter(c => c[roomKey] >= 0);
  const pct = (part, all, key) => { const t = d3.sum(all, c => c[key] || 0); return t > 0 ? Math.round(100 * d3.sum(part, c => c[key] || 0) / t) + "%" : "n/a"; };
  return {pays: P.length, of: W.length,
    text: `${P.length} of ${W.length} counties, which hold ${pct(P, W, lotKey)} of the newly allowed lots and ${pct(P, C, "baseline")} of the units permitted`};
}

/** The typical ADU or 2-6 unit building in a state, in words, with its weighting said (review M4, D-166).
    "Typical" is the middle county weighted by the single-family lots the reform newly allows (the model's
    developer_per_home), which can sit far from where most units are built: Arizona's large cities already allow
    ADUs, so most lots the ADU reform newly reaches are outside them. So the same figure is given for each metro
    size (large metros, smaller metros, rural; the model's metro_size rows). Works for any state.
    Returns {typical, metros} as sentences, or null for the fee cut or when there is no figure. */
function typicalRoom(s, ST){
  if (!s || s.key === "fee" || s.developer_per_home == null || !ST) return null;
  const kind = s.key === "adu" ? "ADU" : "2-6 unit building";
  const rows = (ST.metro_size || []).filter(r => r[`${s.key}_typical`] != null);
  return {typical: `The typical ${kind} on a newly allowed lot ${roomWords(s.developer_per_home)}.`,
    metros: rows.length ? rows.map(r => `${METRO[r.group]}: ${roomWords(r[`${s.key}_typical`])}`).join(" · ") : ""};
}

/**
 * The fee cut's cost per added unit as every page shows it: the simulation's middle, so the figure and its 80% range
 * come from the same runs (decided 2026-12-05). Other reforms, or a state without the runs, keep the model's figure.
 * @param {Object} ST - the state's results (with .simulation).
 * @param {Object} s - one reform's results (with .key and .net_per_extra_home).
 * @returns {?number} dollars per added unit.
 */
function feeNetMiddle(ST, s){
  const r = ST && ST.simulation && ST.simulation.fee_net_per_unit;
  return s && s.key === "fee" && r && r.p50 != null ? r.p50 : s ? s.net_per_extra_home : null;
}

/**
 * For scale beside the fee cut's net public cost per added unit: what the state's own housing programs spend per
 * new unit they help build (the pack's spending_context; queue E11 step 3b). "" where the pack lists none.
 * @param {object} ST - the state's results (window.SCENARIOS.states[fips]).
 * @param {number} net - the fee cut's net public cost per added unit.
 * @param {string} name - the state's name.
 * @param {boolean} short - one clause, for tight spaces.
 */
function spendingScale(ST, net, name, short){
  const C = (ST && ST.spending_context) || [];
  if (!C.length || !(net > 0)) return "";
  const k = v => "$" + fmt0(Math.round(v / 1000) * 1000), per = C.map(c => c.per_unit);
  const range = `${k(Math.min(...per))} to ${k(Math.max(...per))}`, main = C.reduce((a, c) => c.units > a.units ? c : a);
  if (short) return `For scale, ${name}'s own housing programs spend about ${range} per new income-restricted unit they help build.`;
  const cites = [...new Set(C.map(c => c.cite).filter(Boolean))].join("; ");
  // Review M2: no multiple ("about four times"), which does not survive the published supply responses, and the
  // difference in what is bought is said: those programs fund income-restricted units.
  return `${name}'s own housing programs put about ${range} of public money into each new unit they help build${cites ? ` (${cites})` : ""}. ` +
    `Those are mostly federal tax credits for income-restricted units, a different thing from the market-rate units a fee cut adds, so the comparison is for scale only; ` +
    `the fee cut's money is fees cities forgo on every new unit, most of which would be built anyway.`;
}
