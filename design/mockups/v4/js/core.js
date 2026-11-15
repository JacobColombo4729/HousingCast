"use strict";
/** @file Provide the helpers, state roles and state packs that every tab shares.
   In the real tool, packs come from config/states/<ST>.yaml (A6 §1, D-035); here they are defined inline. */
// --- Formatting and text helpers ---

/** The value of a CSS custom property (such as "--role-target") on the page. */
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const fmt = d3.format(","), fmt0 = n => fmt(Math.round(n));
/** Round for display: to the nearest 50 from 1,000 up, otherwise to the nearest 10. */
const r50 = n => Math.abs(n) >= 1000 ? Math.round(n/50)*50 : Math.round(n/10)*10;
/** Escape text for safe use inside HTML. */
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/** Escape text, then render **bold** and `code` as HTML. */
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/`([^`]+)`/g,"<code>$1</code>");
/* CSV to objects without d3.csvParse, which compiles a function from a string and is (rightly) blocked
   by the dashboard's Content-Security-Policy (no 'unsafe-eval'). d3.csvParseRows does no such thing. */
function parseCSV(text){ const rows=d3.csvParseRows(String(text).replace(/^\uFEFF/,"")); const cols=(rows.shift()||[]).map(c=>c.trim());
  const out=rows.filter(r=>r.some(x=>x!=="")).map(r=>Object.fromEntries(cols.map((c,i)=>[c, r[i]===undefined?"":r[i]]))); out.columns=cols; return out; }
// Badges that mark a figure as real data, illustrative, or written by AI.
const REAL = '<span class="tag real">Real</span>', ILL = '<span class="tag ill">Illustrative</span>', AIT = '<span class="tag ai">AI</span>';

// --- State roles and the states set up so far ---

// Role key -> [label, CSS colour variable].
const ROLE = {target:["Target","--role-target"],training:["Training","--role-training"],control:["Control","--role-control"],
  test:["Test","--role-test"],forward:["Forward test","--role-forward"],none:["Not yet set up","--role-none"]};
// State FIPS -> [name, role, what the state is used for].
const STATES = {
  "04":["Arizona","target","Fully set up. HB 2720 (2024) and HB 2928 (2025) are current law; the model predicts the effect of extending them, and of parking and fee reforms."],
  "41":["Oregon","training","Trains ADU and middle housing effects: SB 1051 (2018), HB 2001 (2021-22)."],
  "49":["Utah","training","Trains ADU effects: internal ADUs statewide from October 1, 2021 (HB 82)."],
  "33":["New Hampshire","training","Trains ADU effects: statewide ADU law effective June 1, 2017 (SB 146)."],
  "09":["Connecticut","training","Trains ADU effects if three post-reform years exist: as-of-right ADUs from 2023 (PA 21-29)."],
  "23":["Maine","training","Trains ADU effects if three post-reform years exist: compliance January 1, 2024 (LD 2003)."],
  "50":["Vermont","training","Trains ADU effects if three post-reform years exist: 2023 HOME Act."],
  "27":["Minnesota","training","Trains the parking estimate: Minneapolis removed parking minimums (2015, 2021)."],
  "53":["Washington","forward","Seattle (2019) and Spokane (2022) train the model; the 2023 statewide laws are a forward test."],
  "08":["Colorado","forward","Forward test: statewide ADU and transit-parking laws, June 30, 2025 deadline."],
  "32":["Nevada","control","Comparison state with no comparable reform; the placebo test (H7). The second state pack, as a stub."],
  "16":["Idaho","control","Comparison state with no comparable reform; closest permit trend to Arizona's. Placebo test (H7)."],
  "06":["California","test","Test state (H5): never trained on; the model predicts its ADU response after the 2020 laws."]
};

// --- State packs ---

/* State packs come from config/states/<ST>.yaml (D-035); the data contract from config/states/TEMPLATE.yaml (D-043).
   A pack is ready when every required category is complete (or not applicable). */
const CONTRACT = SITE.contract;
/** True if a state pack category's status counts as done: complete or not applicable. */
const DONE = s => s==="complete" || s==="not_applicable";
const PACKS = Object.fromEntries(Object.entries(SITE.packs).map(([fips,pk])=>{
  const st = pk.status || {}, last = pk.forecast.last_census_year;
  const items = CONTRACT.map(c=>({key:c.key, label:c.label, required:c.required, status:(st[c.key]||{}).status||"missing", notes:(st[c.key]||{}).notes||"", sources:(st[c.key]||{}).sources||[]}));
  return [fips, {fips, abbr:pk.state.abbr, name:pk.state.name, raw:pk, items,
    ready: items.filter(i=>i.required).every(i=>DONE(i.status)),
    checklist: items.map(i=>[i.label+(i.required?"":" (recommended)")+(i.notes?" · "+i.notes:""), DONE(i.status), i.status]),
    lastCensus:last, origins:pk.forecast.start_years||[], nextOrigin:last+2}];
}));

// --- Router: show the tab named in the URL (#tab/sub) ---

const TABS = ["home","research","explore","data","audit","chat","about"];
const RENDERED = {};
const RENDER = {};          // tab -> render function, registered by each page script
let currentTab = null;
/** Show the tab in location.hash, render it the first time, and pass any sub-path to its _sub handler. */
function route(){
  const parts = (location.hash.slice(1) || "home").split("/"), tab = parts[0], sub = parts.slice(1).join("/");
  const t = TABS.includes(tab) ? tab : "home";
  TABS.forEach(x=>document.getElementById("tab-"+x).classList.toggle("on", x===t));
  document.querySelectorAll(".tabsnav a").forEach(a=>{ if(a.dataset.tab===t) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); });
  if(!RENDERED[t] && RENDER[t]){ RENDER[t](); RENDERED[t]=true; }
  if(RENDER[t+"_sub"]) RENDER[t+"_sub"](sub);
  if(currentTab!==t){ window.scrollTo(0,0); currentTab=t; }
  if(t==="explore" && window.EXPLORE) EXPLORE.onShow();
}
/** Fill el with one toggle button per [key, label] item; onPick(key) runs on click. */
function subnav(el, items, current, onPick){
  el.innerHTML = items.map(([k,l])=>`<button aria-pressed="${k===current}" data-k="${k}">${l}</button>`).join("");
  el.querySelectorAll("button").forEach(b=>b.onclick=()=>onPick(b.dataset.k));
}
