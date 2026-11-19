"use strict";
/** @file Provide the helpers, the tab router and the plain-language explanations that every tab shares.

   HousingCast estimates how many more homes a statewide housing reform would bring over five years,
   for any state, with a range. The dashboard is one page with tabs (Home, Research,
   Simulator, Evidence, Pro Forma, About); each tab's code lives in its own file and registers a render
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
const REAL = '<span class="tag real">Real</span>', ILL = '<span class="tag ill">Illustrative</span>';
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

// --- Router: show the tab named in the URL (#tab/sub) ---
// Each tab is drawn the first time it is opened, so the page starts quickly.
const TABS = ["home","research","policy","evidence","project","about"];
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

// --- Explain: a plain-language note beside each result ---
// Opens a side panel saying where a number comes from, what drives it and where to check it.
const EXPLAIN = (function(){
  const TEXT = {
    adu: ["Accessory dwelling units",
      "Newly eligible single-family lots, times how many owners add an ADU each year, times how far the effect has built up.",
      ["<b>Eligible lots:</b> single-family homes (Census survey) in the cities and towns the proposed law newly covers. Lots current law already covers are left out.",
       "<b>Uptake:</b> 2.6 new homes a year per 1,000 single-family homes once the effect has built up (California ADUs), range 0.8 (Minneapolis) to 2.7 (Portland). Notebook 6.",
       "<b>Build-up:</b> 25% of the full rate in the first year (range 15% California to 35% Seattle), rising along a smooth curve to 95% by the years-to-full-effect setting (3). The shaded range is the 80% range from 600 random draws around these settings.",
       "<b>Implementation and net new homes:</b> how fully cities and homeowner associations let it work (100% as in the evidence places), and the share of ADUs that are new homes rather than converted space (85%)."],
      "Uptake comes from other places, not this state; Arizona's own ADU permits rose in 2025 but are still below these rates (notebook 3)."],
    mmh: ["Middle housing: 2 to 6 homes per lot",
      "Single-family lots the law opens, times how many get 2 to 6 homes each year, times the ramp.",
      ["<b>Eligible lots:</b> the share of single-family homes the law covers (all of them in the challenge's scenario).",
       "<b>Uptake:</b> set to 0.8 a year per 1,000 single-family homes (Minneapolis, the only middle-housing-only precedent); Portland's ADUs and middle housing together reached 2.7. Which to use is open.",
       "<b>Homes per lot and stories</b> will matter once the pro forma says which building sizes pay for themselves on each county's land (build step 3)."],
      "One middle-housing-only precedent; Census counts miss most middle housing, so outcomes come from city records (Evidence tab)."],
    parking: ["Parking minimums",
      "The cost of the spaces no longer required, as a share of a new home's price, times how strongly building responds to price.",
      ["<b>Saving per home:</b> the share of the minimum removed, times the share of projects where the minimum binds (30%, not yet sourced: elsewhere builders would build the spaces anyway), times the parking cost saved per home ($25,000), times how fully cities implement it.",
       "<b>Cost saved per home:</b> about 1.5 spaces; a structured space costs $29,000 to $99,000 (R5), the land under a surface space $370 to $2,300 in Arizona (FHFA), plus paving still to source.",
       "<b>Supply elasticity:</b> 1.5 more homes per 1% rise in what a home earns over its cost (v4's slider, 0.5 to 3; the studies suggest 0.3 to 1.6, pending a person's check). A saving is treated like an equal price rise."],
      "Where the minimum binds (how many spaces builders would build anyway), and the supply response."],
    fees: ["Development fees",
      "The fee saved as a share of a new home's price, times the supply response, applied to every new home under current law.",
      ["<b>Saving:</b> the challenge's benchmark is $50,000 a home, cut by 50%: $25,000, about 4.5% of a typical new home's price ($559,000, Mountain states, 2024-2025). Part of it (40%, assumed) ends up in higher land prices rather than builders' margins.",
       "<b>Supply elasticity:</b> 1.5 (v4's slider, 0.5 to 3; the studies suggest 0.3 to 1.6, pending a person's check).",
       "Real fees are often lower: Phoenix's single-family impact fees run $5,806 to $34,907, so set the fee dial to a state's own figure."],
      "Treating a fee saving like an equal price rise, and the supply response."],
  };
  /** Open the explanation for reform k in the side panel. */
  function open(k){
    const [title, how, parts, weak] = TEXT[k], d=document.getElementById("drawer");
    document.getElementById("drawertitle").textContent = title;
    document.getElementById("drawerbody").innerHTML = `<p><b>How it is worked out.</b> ${how}</p><ul>${parts.map(p=>`<li>${p}</li>`).join("")}</ul>
      <p><b>Weakest assumption:</b> ${weak}</p><p class="foot">Scenario results are an illustrative preview of the engine, computed in the page from the settings on the left. The baseline is the tested model's output. Evidence: <a href="#evidence">Evidence tab</a>; costs: <a href="#project">Pro Forma tab</a>.</p>`;
    d.hidden=false; document.getElementById("drawerclose").focus();
  }
  document.getElementById("drawerclose").onclick=()=>document.getElementById("drawer").hidden=true;
  document.addEventListener("keydown",e=>{ if(e.key==="Escape") document.getElementById("drawer").hidden=true; });
  return {open, TEXT};
})();
