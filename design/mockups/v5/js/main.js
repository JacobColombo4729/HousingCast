"use strict";
/** @file Start the dashboard: show the build date and start the tab router. The site is light only (redesign, Dec 21).

   Loaded last, after every page script has registered its tab with RENDER (core.js). Why it
   matters: it is the page's starting point, so if it does not run, no tab appears. */
// One model run for every number (review M3): the site data and the model's results carry the same run stamp; if they
// do not, every page says so.
(function(){
  const R = window.SCENARIOS || {}, same = R.built === SITE.built && R.commit === SITE.commit;
  document.getElementById("builtinfo").innerHTML = `model run ${esc(SITE.built)} from commit ${esc(SITE.commit||"?")}` +
    (same ? "" : ` <b style="color:var(--warn)">· the results are from a different run (${esc(R.built||"?")}, ${esc(R.commit||"?")}): rebuild with scripts/rebuild.sh</b>`);
})();
// Keeping the tab in the address (#policy, #evidence...) makes the back button and shared links work.
window.addEventListener("hashchange", route);
route();
