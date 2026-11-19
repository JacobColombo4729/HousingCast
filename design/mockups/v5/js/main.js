"use strict";
/** @file Start the dashboard: show the build date, wire the light/dark theme button and start the tab router.

   Loaded last, after every page script has registered its tab with RENDER (core.js). Why it
   matters: it is the page's starting point, so if it does not run, no tab appears. */
document.getElementById("builtinfo").textContent = `${SITE.built} from commit ${SITE.commit||"?"}`;
// Most colours follow the theme through CSS; the State explorer is redrawn so colours read at draw time update.
document.getElementById("themebtn").onclick=()=>{
  const r=document.documentElement, dark=r.dataset.theme ? r.dataset.theme==="dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  r.dataset.theme = dark ? "light" : "dark";
  POLICY.refresh();
};
// Keeping the tab in the address (#policy, #evidence...) makes the back button and shared links work.
window.addEventListener("hashchange", route);
route();
