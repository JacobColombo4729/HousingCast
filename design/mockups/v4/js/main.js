"use strict";
/** @file Start the v4 dashboard by showing the build date, wiring the light/dark theme button and starting
   the tab router (route() in core.js). Loaded last, after every page script has registered its tab. */
document.getElementById("builtinfo").textContent = `${SITE.built} from commit ${SITE.commit||"?"}`;
// --- Theme button: switch light/dark and recolour what is drawn with computed colours ---
document.getElementById("themebtn").onclick=()=>{
  const r=document.documentElement, dark=r.dataset.theme ? r.dataset.theme==="dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  r.dataset.theme = dark ? "light" : "dark";
  d3.selectAll(".state").attr("fill",d=>css(ROLE[(STATES[d.id]||[])[1]||"none"][1]));  // national maps in Explore and Research
  EXPLORE.refresh();
};
// --- Show the tab named in the URL, now and whenever it changes ---
window.addEventListener("hashchange", route);
route();
