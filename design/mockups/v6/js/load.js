"use strict";
/** @file Load the dashboard's data and scripts, in order, each with "?v=" and the time.

   Browsers keep files opened from disk cached, so after the data or code changes a plain refresh
   could show the old page. Adding the time to each address makes every refresh fetch the newest
   files. The libraries in ../vendor never change, so they keep their plain names. A separate file
   (not a script inside index.html) because the local server's security policy allows no inline scripts. */
(function(){
  var v = Date.now(), files = ["../vendor/d3-7.9.0.min.js", "../vendor/topojson-client-3.1.0.min.js", "../v5/data/us_states.js", "../v5/data/site.js", "../v5/data/state_az.js", "../v5/data/scenarios.js", "../v5/data/audit.js", "../v5/data/audit_results.js", "js/core.js", "js/model.js", "js/dials.js", "js/how.js", "js/policy.js", "js/pages.js", "js/audit_pdf.js", "js/audit.js", "js/views.js", "js/results.js", "js/research.js", "js/research2.js", "js/project.js", "js/main.js"];
  files.forEach(function(src){ document.write('<script src="' + src + (src.indexOf("../vendor/") === 0 ? "" : "?v=" + v) + '"><\/script>'); });
})();
