"use strict";
/** @file Start the v4 dashboard by showing the build date, wiring the light/dark theme button and starting
   the tab router (route() in core.js). Loaded last, after every page script has registered its tab.

   The v4 dashboard is a single web page with tabs (Home, Research, Explore, Data, Audit, Chat,
   About) where a reader explores HousingCast's housing forecasts. Each tab's code lives in its own
   file and registers itself; this file runs last and turns the page on. Why it matters: it is the
   page's starting point, so if it does not run, no tab appears. */
document.getElementById("builtinfo").textContent = `${SITE.built} from commit ${SITE.commit||"?"}`;
// --- Theme button: switch light/dark and recolour what is drawn with computed colours ---
// Most colours follow the theme through CSS, but maps drawn with D3 hold colours read at draw
// time, so they are recoloured here.
document.getElementById("themebtn").onclick=()=>{
  const r=document.documentElement, dark=r.dataset.theme ? r.dataset.theme==="dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  r.dataset.theme = dark ? "light" : "dark";
  d3.selectAll(".state").attr("fill",d=>css(ROLE[(STATES[d.id]||[])[1]||"none"][1]));  // national maps in Explore and Research
  EXPLORE.refresh();
};
// --- Show the tab named in the URL, now and whenever it changes ---
// Keeping the tab in the address (#explore, #audit...) makes the back button and shared links work.
window.addEventListener("hashchange", route);
route();
