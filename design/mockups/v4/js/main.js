"use strict";
document.getElementById("builtinfo").textContent = `${SITE.built} from commit ${SITE.commit||"?"}`;
document.getElementById("themebtn").onclick=()=>{
  const r=document.documentElement, dark=r.dataset.theme ? r.dataset.theme==="dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  r.dataset.theme = dark ? "light" : "dark";
  d3.selectAll(".state").attr("fill",d=>css(ROLE[(STATES[d.id]||[])[1]||"none"][1]));  // national maps in Explore and Research
  EXPLORE.refresh();
};
window.addEventListener("hashchange", route);
route();
