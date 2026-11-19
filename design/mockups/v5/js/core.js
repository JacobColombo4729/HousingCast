"use strict";
/** @file Provide the helpers, the tab router and the plain-language explanations that every tab shares.

   HousingCast estimates how many more homes a statewide housing reform would bring over five years,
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
const TABS = ["home","research","policy","project","evidence","about"];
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
