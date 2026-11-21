"use strict";
/** @file Draw the Home, Audit and About tabs (the Research tab is js/research.js).

   These are the dashboard's reading tabs: Home asks the question HousingCast answers (how many more
   homes would a statewide reform bring over five years, and how sure can we be?) and shows one
   result per reform; About says who built it, what is real and how to reproduce it. Why it matters: it is
   what a first-time reader or judge sees before trying the numbers. */

// --- Home tab ---
RENDER.home = function(){
  const M=MODEL, D=M.st, O=M.S.origin, base=M.stateBaseLevel(), [lo,hi]=M.stateBaseRange();
  // The model's own results (window.SCENARIOS, from notebook 12) for the state shown, one tile per reform.
  const R = window.SCENARIOS && window.SCENARIOS.states[D.fips], COLORS = {fee:"--c-fees", mid:"--c-mmh", adu:"--c-adu"};
  const tiles = R ? R.scenarios.map(s=>`<a class="card tile" href="#research/results" style="border-top:4px solid var(${COLORS[s.key]})"><div class="kicker">${esc(s.label)}</div><div class="bignum" style="color:var(${COLORS[s.key]})">+${fmt0(r50(s.central))}</div><p class="sub" style="margin:2px 0 0">added homes permitted ${O}-${O+4} · range ${fmt0(r50(s.low))} to ${fmt0(r50(s.high))}</p><p class="sub" style="margin:4px 0 0">${s.key==="fee" ? "about $"+fmt0(Math.round(s.cost_per_extra_home/1000)*1000)+" of fees forgone per added home permitted" : "little direct cost to the public"}</p></a>`).join("") : "";
  const principles = [
    ["One cost engine, three views","A policy view for any state's baseline and where a reform's homes would be permitted, an evidence view for the reforms behind each estimate, and a project view for the typical project behind any county number.","D-111"],
    ["General by design, Arizona by example","The state is an input: laws and local data live in state packs, assumptions in one file, and the model code names no state. New Mexico shows the thin-data case.","D-122"],
    ["Proposals are statewide","Each result estimates a state law applied across the state, with a central estimate and a range from the uncertain inputs.","D-121"],
    ["The baseline is tested, not assumed","Five methods were tested on every county in the country; the recent three-year average forecast best and is used for every state.","D-116, D-143"],
    ["Ranges that hold","Ranges were checked out of sample and rebuilt when they failed: pooled by building type for counties, from every state's forecasts for the state.","D-120"],
    ["Assumptions checked against reality","Building costs were checked against new homes actually sold; when the first assumptions said nothing could be built, they were changed and the reason recorded.","D-119"],
    ["Compare reforms; never add them","Reforms compete for the same lots and builders, so a rough bracket replaces a sum.","D-032"],
    ["Statistics, not machine learning","The data are small and the questions causal, so the analysis uses trends, backtests and before-and-after comparisons, in notebooks anyone can rerun.","D-113"]];
  document.getElementById("tab-home").innerHTML = `
<div class="wrap">
  <section class="hero">
    <div class="kicker">Statewide housing reform estimates · built for any state, Arizona by example</div>
    <h1>What is the real cash value of a housing reform?</h1>
    <p class="dek">HousingCast estimates how many more homes would be permitted over five years if a state allowed accessory dwelling units, allowed 2 to 6 homes on single-family lots or cut development fees, and what each reform is worth: what it costs the public, what the new homes add back in property taxes, and whether a typical project pays for itself. It starts from a baseline tested on the state's own history, gives a range, and shows the evidence and the typical project behind every number.</p>
    <div class="row"><a class="btn" href="#research/results">See the results</a><a class="btn ghost" href="#evidence">See the evidence</a><a class="btn ghost" href="#policy">Explore a state</a></div>
  </section>
  <section>
    <div class="row between"><h2 style="margin:0">${esc(D.name)}, ${O}-${O+4}: three of the challenge's reforms ${REAL}</h2><span class="foot" style="margin:0">Each compared with current law; not to be added together. <a href="#research/results">Full results</a>.</span></div>
    <p class="sub">Under current law ${esc(D.name)} permits about ${fmt0(r50(base))} homes a year (range ${fmt0(r50(lo))} to ${fmt0(r50(hi))}, ${REAL}).</p>
    <div class="grid cols3">${tiles}</div>
  </section>
  <section>
    <h2>How it works</h2>
    <div class="grid cols3 steps">
      <div class="step"><h3>Baseline</h3><p>Census permits for every county since 2000. Two simple methods are tested on history, and the better one projects five years of current law, with a range checked out of sample.</p></div>
      <div class="step"><h3>Costs</h3><p>A typical project for each county: construction, land, parking, fees and soft costs against what new homes sell for. A policy's saving per home moves the margin.</p></div>
      <div class="step"><h3>Response</h3><p>A saving becomes added homes permitted through published supply responses; a newly legal home type through uptake rates seen after real reforms, built up over the first years.</p></div>
    </div>
    <div class="card" style="margin-top:18px;text-align:center;font-family:var(--serif);font-size:19px">added homes permitted = <span style="color:var(--data)">homes permitted under current law</span> × <span style="color:var(--accent)">response</span> × <span style="color:var(--checked)">saving ÷ price</span> &nbsp;·&nbsp; or &nbsp;<span style="color:var(--data)">newly eligible lots</span> × <span style="color:var(--accent)">uptake</span> × <span style="color:var(--checked)">ramp</span></div>
  </section>
  <section>
    <h2>Design decisions</h2>
    <p class="dek">The choices that make the numbers trustworthy.</p>
    <div class="grid cols2">${principles.map(([t,d,id])=>`<div class="card principle"><h3>${t}</h3><p style="margin:4px 0 6px">${d}</p></div>`).join("")}</div>
  </section>
</div>`;
};

// --- Audit tab ---
// The judges' check (planning/priority_queue.md, F1) is still to be built. The first section places HousingCast
// against the Terner Housing Policy Simulator, the foundation for its design (R55, W3; D-111, D-139; decision D6).
RENDER.audit = function(){
  const T = "https://ternercenter.berkeley.edu/wp-content/uploads/2026/05/HowLocalMarketConditionsShapePolicyOutcomes2026.pdf";
  const pair = [
    ["The question", "How likely each parcel in a city is to be developed, and how a policy changes the homes a city can expect.", "What is the real cash value of each housing reform, and which delivers the most?"],
    ["For the legislator", "More homes a year in the city.", "Added homes over five years against current law, and the net public cost per added home (public cost minus the property taxes the new homes add back)."],
    ["For the developer", "The likelihood that a project pencils, parcel by parcel.", "How much the reform changes whether a typical project pays for itself, in dollars per home: the pro forma behind <i>Does it pencil?</i>, the <i>Gap to break-even</i> and the <i>Drivers</i> (the law, the fees or the economics)."],
    ["Where", "City profiles built with local research partners (more than 20 jurisdictions; Tucson in Arizona).", "Any state from free public data, aggregated to the state as the challenge asks; answered in full for Arizona."],
    ["What gets built", "Multifamily market-rate homes (two-bedroom apartments).", "ADUs and 2-6 home buildings by homeowners and small builders, and the fee cut across building types."],
    ["How sure", "A forecast under three economic conditions.", "A range for every figure with the input that moves it most, judged by written rules: a reform leads only if its low estimate beats every other's central one, and never on homes alone."]];
  const tucson = [
    ["Current rules", "About 590 homes a year", "Baseline: each county's last three Census years"],
    ["Fees cut by half", "Fewer than 40 more (about 7%)", "Comparison in progress"],
    ["Up to six homes a lot", "About 300 more (51%)", "Comparison in progress"],
    ["Denser near light rail", "About 177 more (30%)", "Not modelled"],
    ["No parking minimums", "About 210 more (35%)", "Not modelled"]];
  document.getElementById("tab-audit").innerHTML = `<div class="wrap">
  <section><div class="kicker">Audit</div><h1>Audit</h1>
    <p class="dek">How to check HousingCast's numbers. The judges' check is being built; this page starts with the tool that was the foundation for our simulator's design, and how the two compare.</p></section>
  <section id="audit-terner"><h2>Our foundation: the Terner Housing Policy Simulator</h2>
    <p>Our simulator was inspired by Terner Labs' <a href="${T}" target="_blank" rel="noopener">Housing Policy Simulator</a>, which was the foundation for its design. We took its kind of engine, whether a project pencils, and its map design as that foundation, then built our own model, open source and statewide, around a different question: <b>what is the real cash value of each housing reform, and which delivers the most?</b> Terner forecasts how a city's parcels respond to policy; HousingCast prices each reform for the legislator and the developer. Where both cover a reform, the results are compared here, gaps included.</p>
    <div class="tablewrap"><table style="table-layout:fixed;width:100%"><colgroup><col style="width:16%"><col style="width:42%"><col style="width:42%"></colgroup>
      <thead><tr><th></th><th>Terner Housing Policy Simulator</th><th>HousingCast</th></tr></thead>
      <tbody>${pair.map(([k,a,b])=>`<tr><td><b>${k}</b></td><td>${a}</td><td>${b}</td></tr>`).join("")}</tbody></table></div>
    <h3>Tucson, side by side</h3>
    <p class="sub">Terner's figures are its baseline-conditions forecast for the city of Tucson (Terner Center brief, May 2026). HousingCast counts every home permitted in Pima County, so the two are compared as percentage changes, in a notebook, before any number appears here.</p>
    <div class="tablewrap"><table style="table-layout:fixed;width:100%"><colgroup><col style="width:24%"><col style="width:38%"><col style="width:38%"></colgroup>
      <thead><tr><th>Reform</th><th>Terner, city of Tucson</th><th>HousingCast, Pima County</th></tr></thead>
      <tbody>${tucson.map(([k,a,b])=>`<tr><td>${k}</td><td>${a}</td><td>${b}</td></tr>`).join("")}</tbody></table></div>
    <p class="foot">Source: Hawke et al., <i>How Local Market Conditions Shape Housing Policy Outcomes</i>, Terner Center, May 2026, pp. 4-5, 9-15 (reference R55).</p>
  </section></div>`;
};
RENDER.audit_sub = function(sub){ if(sub==="terner") setTimeout(()=>{ const e=document.getElementById("audit-terner"); if(e) e.scrollIntoView(); },30); };

// --- About tab ---
RENDER.about = function(){
  document.getElementById("tab-about").innerHTML = `<div class="wrap">
  <section><div class="kicker">About</div><h1>Who built this, and how to check it</h1></section>
  <section><h2>The team</h2><p class="sub">Placeholders until the team agrees what to publish (the repository is public;).</p>
    <div class="grid cols3">${[["Lead developer and analyst","Builds the model, data pipeline and dashboard."],["Team member","Policy research and review."],["Team member","Policy research and review."]]
      .map(([r,d])=>`<div class="card person"><div class="avatar">?</div><div><b>[Name]</b><div class="sub" style="margin:0">${r}</div><div style="font-size:13px">${d}</div></div></div>`).join("")}</div></section>
  <section><h2>The challenge</h2><p>HousingCast is an entry in the <b>Housing Data and Technology Innovation Challenge</b>, administered by The Turnout and sponsored by Arnold Ventures. Submissions are due December 16, 2026. The challenge asks for open tools that estimate how state housing reforms would change housing production over five years, aggregated to the state.</p></section>
  <section id="about-real"><h2>What's real in this mockup</h2><div class="grid cols2">
    <div class="card"><h3>${REAL} From data or the tested model</h3><ul><li>State and county boundaries (Census, via us-atlas); city locations (Census Gazetteer)</li><li>Census permits by place, county and state, 2010-2025, for Arizona and New Mexico</li><li>Homes, values and populations (ACS 2020-2024)</li><li>The baseline, its method, range and history check (<code>src/housing_model/baseline.py</code>)</li><li>Land prices (FHFA), new-home prices (Survey of Construction) and lenders' values (HMDA)</li><li>Every assumption's value and range (<code>config/parameters.yaml</code>)</li><li>The evidence: report figures, California's and Seattle's permits, Mesa's and Tempe's ADUs</li></ul></div>
    <div class="card"><h3>From the model's results</h3><ul><li>Every reform result and range, by state and county, and the typical projects behind them (<code>src/housing_model/assemble.py</code>, notebook 12, written to <code>data/scenarios.js</code>)</li><li>Not yet: the split of county results among cities</li></ul></div></div></div></section>
  <section><h2>Reproduce it</h2><p>Everything runs on a laptop with no keys and no paid services.</p>
    <pre class="cmd">scripts/get_data.sh                                   # download and log every source, with checksums
python3 design/build_dashboard_data.py GEO_DIR        # rebuild this site's data from data/raw/, config/ and src/
bash scripts/run.sh                                   # serve it on this computer only</pre>
    <p class="sub">Built from commit ${esc(SITE.commit||"")} on ${esc(SITE.built)}.</p></section>
  <section><h2>How AI is used</h2><p>AI coding assistants helped write the code and documents, and every change was reviewed and tested (disclosed in <code>docs/DISCLOSURES.md</code>). The site itself contains no AI: no assistant, no model and no calls to any AI service. An in-browser assistant from an earlier mockup was removed and recorded as future work.</p></section>
  <section><h2>License and citation</h2><p>Code: Apache License 2.0. Data: each source keeps its own terms, listed in <code>docs/DATA_PROVENANCE.md</code>.</p><p class="sub">Cite as: HousingCast (2026). <i>Estimating homes permitted under statewide housing reforms.</i></p></section>
</div>`;
};
RENDER.about_sub = function(sub){ if(sub==="real") setTimeout(()=>document.getElementById("about-real").scrollIntoView(),30); };
