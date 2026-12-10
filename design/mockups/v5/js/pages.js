"use strict";
/** @file Draw the Home, Audit and About tabs (the Research tab is js/research.js).

   These are the dashboard's reading tabs: Home asks the question HousingCast answers (how many more
   housing units would a statewide reform bring over five years, and how sure can we be?) and shows one
   result per reform; About says who built it, what is real and how to reproduce it. Why it matters: it is
   what a first-time reader or judge sees before trying the numbers. */

// --- Home tab ---
/** The front page: the core question, Arizona's answer from the model, what is behind it and where to go next.
 *  Every figure is read from the model's output (SCENARIOS, STATE_DATA, SITE) or cites the notebook it comes from. */
RENDER.home = function(){
  const M=MODEL, D=M.st, O=M.S.origin, END=O+4, base=M.stateBaseLevel(), [lo,hi]=M.stateBaseRange();
  const R = window.SCENARIOS && window.SCENARIOS.states[D.fips], COLORS = {fee:"--c-fees", mid:"--c-mmh", adu:"--c-adu"};
  const SHORT = {fee:"Fee cut", mid:"2 to 6 units per lot", adu:"ADUs"}, NOUN = {fee:"fee cut", mid:"2-6 unit reform", adu:"ADU reform"};
  const money = v => v>=1e9 ? "$"+(v/1e9).toFixed(1)+" billion" : "$"+fmt0(Math.round(v/1000)*1000);
  const S = R ? Object.fromEntries(R.scenarios.map(s=>[s.key,s])) : {}, keys = R ? R.scenarios.map(s=>s.key) : [];
  // The ranking rules (docs/guide/CORE_QUESTION.md): a reform leads only if its low estimate beats every other's central.
  const group = R ? leadGroup(S, keys) : [], leader = group.length === 1 ? group[0] : null;
  const byHomes = [...keys].sort((a,b)=>S[b].central-S[a].central);
  // The fee cut's money (review M2): every new unit gets the cut and few are added, so its cost per added unit is large;
  // shown with its 80% range from the simulation, and at published supply responses where the state lists them.
  const cut = R && R.fee ? R.fee.benchmark * R.fee.cut : null, oneIn = S.fee && S.fee.central > 0 ? Math.round(R.baseline / S.fee.central) : null;
  const sim = R && R.simulation, feeRange = sim && sim.fee_net_per_unit ? sim.fee_net_per_unit : null;
  const r3 = v => money(Math.round(v/1000)*1000);
  const published = sim && sim.supply_checks ? sim.supply_checks.filter(c=>c.reference) : [];
  // What each added unit pays back within five years, the same way for every reform: taxes, plus the fees it pays
  // (for the fee cut, the half of the fee left after the cut, which its public cost already nets out).
  const paysBack = s => s.central > 0 ? paidBack(s, R) / s.central : 0;
  // "Which delivers the most?" in three short points: units, cost to the public, and what could change the answer.
  const mil = v => v>=1e6 ? "$"+(v/1e6).toFixed(2)+" million" : r3(v);
  const pays = keys.filter(x=>S[x].net_per_extra_home!=null && S[x].net_per_extra_home<0);
  const verdict = !R ? "" : `<ul class="hp-points">
      <li><b>Most added units:</b> ${leader
        ? `the ${NOUN[leader]}. Even its low estimate is above every other reform's middle.`
        : group.length === 2 ? `the ${NOUN[group[0]]} and the ${NOUN[group[1]]} tie. Both add clearly more than the ${keys.filter(x=>!group.includes(x)).map(x=>NOUN[x]).join(" and the ")}, but their ranges overlap too much to rank them; the ${NOUN[group[0]]} adds the most at the middle.`
        : `no clear winner. The ${NOUN[byHomes[0]]} adds the most at the middle, but the three ranges overlap too much to call it.`}</li>` +
    (S.fee && S.fee.net_per_extra_home > 0 ? `

      <li><b>Cost to the public:</b> ${pays.length ? `the ${pays.map(x=>NOUN[x]).join(" and the ")} pay${pays.length>1?"":"s"} the public back. ` : ""}The fee cut gives ${money(cut)} to every new unit, but only about 1 in ${oneIn} is a unit that would not be built otherwise. So cities forgo about ${mil(S.fee.net_per_extra_home)} in fees for each added unit${feeRange ? ` (80% range ${mil(feeRange.p10)} to ${mil(feeRange.p90)})` : ""}: money that moves to builders, landowners and buyers, which city budgets must replace.</li>` : "") +
    (published.length ? `

      <li><b>What could change this:</b> the fee cut rests on how strongly building responds to cost. At published estimates for Phoenix, it would cost ${published.map(c=>c.net_per_unit.p50).sort((a,b)=>a-b).map(mil).join(" to ")} per added unit${published.every(c=>c.leader==="fee") ? " and would add the most units" : ""}. Those estimates describe the housing stock over years, not yearly permits.</li>` : "") +
    // The scale of every reform against what the state builds anyway, and what our own tests say (review W5).
    (keys.length ? `
      <li><b>In proportion:</b> each reform adds only ${(d3.min(keys, x=>S[x].central/R.baseline)*100).toFixed(1)}% to ${(d3.max(keys, x=>S[x].central/R.baseline)*100).toFixed(1)}% to what ${esc(D.name)} builds anyway, and our own tests say the ADU and 2-6 unit estimates are probably low.</li>` : "") +
    `</ul>`;
  const card = s => `<div class="card tile hp-reform" style="border-top:4px solid var(${COLORS[s.key]})">
      <div class="kicker">${esc(SHORT[s.key])}</div>
      <div class="bignum" style="color:var(${COLORS[s.key]})">+${fmt0(r50(s.central))}</div>
      <p class="sub" style="margin:2px 0 10px">added units, ${O}-${END} · range ${fmt0(r50(s.low))} to ${fmt0(r50(s.high))}</p>
      <dl class="hp-dl"><dt>For the legislator</dt><dd>${s.net_per_extra_home==null ? "—" : s.net_per_extra_home>0
        ? `Net: about ${mil(feeNetMiddle(R, s))} of city fees forgone per added unit<span class="hp-sub">${s.key==="fee" && feeRange ? `80% range ${r3(feeRange.p10)} to ${mil(feeRange.p90)}. ` : ""}The added units pay back about $${fmt0(Math.round(paysBack(s)/100)*100)} each in taxes and the fees still paid.</span>`
        : `Pays back about $${fmt0(Math.round(paysBack(s)/100)*100)} per added unit in taxes and fees`}</dd>
        <dt>For the developer</dt><dd>${s.key==="fee" ? `${money(s.developer_per_home)} less cost a unit` : typicalRoom(s, R) ? `${typicalRoom(s, R).typical}${typicalRoom(s, R).metros ? `<span class="hp-sub">${typicalRoom(s, R).metros}</span>` : ""}<span class="hp-sub">For the lots this reform newly allows, weighted by those lots, so it can differ from the county table below.</span>` : "—"}</dd></dl>
      <p class="foot" style="margin:8px 0 0">${esc(s.applied||"")}</p></div>`;
  const scored = d3.max((SITE.national_backtest||[]).map(r=>r.forecasts_scored||0)) || 0;
  const states = (SITE.states||[]).length + Object.keys(SITE.rough_states||{}).length;
  const srcAZ = ((SITE.sources)||[]).length ? groupSources(true, D.events).reduce((n,sec)=>n+sec.groups.reduce((m,g)=>m+g.items.length,0),0) : 0;
  const laws = (D.events||[]).filter(e=>e.scope==="state").length;
  const facts = [
    [states>=51 ? "All 50" : fmt0(states), "states and DC", "Every state runs from free national data; Arizona in full, with its own laws, fees and sources."],
    [fmt0(scored), "past forecasts scored", "The baseline method was chosen by testing five methods on every county in the country."],
    ["$10,600-$16,300", "fees on a new infill house", "What Phoenix, Tucson and Mesa charge today, against the challenge's $50,000 (notebook 19)."],
    [fmt0(srcAZ), "sources behind Arizona", `${laws} state laws, city fee schedules, data and research, each listed with what it is used for.`]];
  const tour = [
    ["#policy", "Simulator", "Pick a state and a reform: the county map, change against current law, the 80% range, and a dial for every assumption."],
    ["#project", "Pro Forma", "The typical project behind any county's number, line by line, before and after the fees cities charge today."],
    ["#research", "Research", "The working paper: question, data, method, results, robustness and every source, written like a research article."],
    ["#evidence", "Evidence", "The reforms other states and cities passed, and what happened to building after them."],
    ["#audit", "Audit", "How to check the numbers, and how HousingCast compares with the Terner Housing Policy Simulator."],
    ["#about", "About", "What is real and what is modelled, how to rerun everything, and the data's licences."]];
  const principles = [
    ["Tested, not assumed","The baseline is the method that forecast best across every county in the country; its range was checked out of sample and rebuilt when it failed."],
    ["One engine, any state","The state is an input: laws, fees and local data live in state packs, assumptions in one file, and the model code names no state."],
    ["Real costs, real laws","Arizona's fees come from Phoenix's, Tucson's and Mesa's own schedules; its current law includes HB 2720, HB 2721, HB 2928, SB 1162 and the 2026 fee law."],
    ["Ranges, and the input behind them","Every result has a range and the input that moves it most; the fee cut's land-price share is also tested fee type by fee type."],
    ["Compare reforms; never add them","Reforms compete for the same lots and builders, so they are compared one at a time, with a rough bracket instead of a sum."],
    ["Open and rerunnable","Statistics in notebooks anyone can rerun from public data, with every number cited and every choice recorded in a decision log."]];
  const BT = blindTest();
  document.getElementById("tab-home").innerHTML = `
<div class="wrap">
  <section class="hero hp-hero">
    <div class="kicker">HousingCast · statewide housing reform, priced for any state · Arizona in full</div>
    <h1>What is the real cash value of each housing reform, and which delivers the most?</h1>
    <p class="dek">HousingCast answers it two ways. <b>For the legislator:</b> how many more housing units the reform brings over five years against current law, and what the public gives up or gets back per added unit. <b>For the developer:</b> how much the reform changes whether a typical project pays for itself, in dollars per unit.</p>
    <div class="row" style="gap:10px;flex-wrap:wrap"><a class="btn" href="#policy">Open the Simulator</a><a class="btn ghost" href="#research">Read the paper</a><a class="btn ghost" href="#project">See a project's numbers</a></div>
  </section>

  ${R ? `<section>
    <div class="kicker">The answer for ${esc(D.name)}, ${O}-${END}</div>
    <h2 style="margin:4px 0 6px">Three reforms, each against current law</h2>
    <p class="sub" style="max-width:820px">Under current law ${esc(D.name)} permits about ${fmt0(r50(base))} housing units a year (a typical year's range ${fmt0(r50(lo))} to ${fmt0(r50(hi))}). ${esc(M.recordNote())} Each reform is the challenge's scenario as written; they are compared, not added together.</p>
    <p class="sub" style="max-width:820px;margin:14px 0 4px">We model three of the challenge's five benchmark scenarios as statewide laws:</p>
    <div style="margin-bottom:24px">${scenarioList()}</div>
    <div class="grid cols3" style="margin-top:14px">${byHomes.map(k=>card(S[k])).join("")}</div>
    <div class="card hp-verdict"><div class="kicker">Which delivers the most?</div>${verdict}</div>
  </section>` : ""}


  <section>
    <div class="grid hp-facts">${facts.map(([n,l,d])=>`<div class="hp-fact"><div class="bignum">${n}</div><div class="hp-fact-l">${l}</div><p class="foot" style="margin:4px 0 0">${d}</p></div>`).join("")}</div>
  </section>

  <section>
    <h2>Find your way around</h2>
    <div class="grid cols3">${tour.map(([h,t,d])=>`<a class="card tilelink" href="${h}"><h3 style="margin:0 0 4px">${t}</h3><p class="sub" style="margin:0">${d}</p></a>`).join("")}</div>
  </section>

  <div id="hp-results"></div>

  <section>
    <h2>How it works</h2>
    <div class="grid cols3 steps">
      <div class="step"><h3>Baseline</h3><p>Census permits for every county since 2010. The method that forecast best across every county in the country projects five years of current law, with a range checked out of sample.</p></div>
      <div class="step"><h3>Costs</h3><p>A typical project for each county: land, construction, soft costs and the fees cities charge, against what new homes are worth. A reform's saving moves the margin.</p></div>
      <div class="step"><h3>Response</h3><p>A saving becomes added units through a supply response measured from every U.S. county's permits and builder margins; a newly legal housing type through uptake rates seen after real reforms, built up over the first years.</p></div>
    </div>
    <div class="card" style="margin-top:18px;text-align:center;font-family:var(--serif);font-size:19px">added units = <span style="color:var(--data)">units under current law</span> × <span style="color:var(--accent)">response</span> × <span style="color:var(--checked)">saving ÷ price</span> &nbsp;·&nbsp; or &nbsp;<span style="color:var(--data)">newly eligible lots</span> × <span style="color:var(--accent)">uptake</span></div>
    <p class="foot" style="margin:12px 0 0">The details, in the Research paper's appendix: <a href="#research/how">how each number is calculated</a> (Appendix B) and <a href="#research/outliers">how we handled outliers and data problems</a> (Appendix C), and <a href="#research/app-notebooks">the notebook behind each assumption</a> (Appendix D).</p>
  </section>

  <section>
    <h2>Why the numbers can be trusted</h2>
    <div class="grid cols3">${principles.map(([t,d])=>`<div class="card principle"><h3>${t}</h3><p style="margin:4px 0 0">${d}</p></div>`).join("")}</div>
  </section>

  <section class="hp-foot">
    <p class="foot">Inspired by the Terner Housing Policy Simulator, built to determine the real cash value of each housing reform: Terner Labs' <a href="https://housing-policy-simulator-viz.ternerlabs.org/sandiego/baseline/status_quo/total_count/" target="_blank" rel="noopener">Housing Policy Simulator</a> · <a href="#audit/terner">how HousingCast differs</a>. Built for the Housing Data and Technology Innovation Challenge.</p>
  </section>
</div>`;
  // The full results, as the Research tab first showed them (results.js), drawn with their own ids ("hrx-")
  // so the paper's copy (prefix "rx-") is untouched: one drawing code, one set of numbers.
  drawResults(document.getElementById("hp-results"), "hrx", ["04"]);   // Arizona only on Home; Research keeps every state
  // The blind test, after the results it tests and before their limits, formatted like the sections around it.
  const lim = document.getElementById("hrx-limits");
  if(BT && lim) lim.insertAdjacentHTML("beforebegin", `<section id="hrx-blind">
    <h2>Scottsdale's first year under Arizona's ADU law: ${BT.verdict.toLowerCase()}</h2>
    <p class="dek" style="max-width:none">On ${BT.day(BT.predicted_on)} we committed a prediction for a city the model had never seen, and on ${BT.day(BT.rule_on)} the rule for counting and judging it. ${esc(BT.counted_by)}, who had not seen the prediction, then counted Scottsdale's permits. ${BT.result} ${BT.meaning}</p>
    <div class="hp-blind-fig">${BT.figure("")}</div>
    <p class="foot" style="margin:6px 0 0">The prediction and the count: notebook 25 · <a href="#audit">the test on the Audit tab</a> · <a href="#research/sec-robust">Research, Section 7.6</a></p>
  </section>`);
};

// --- Audit tab ---
// First the test suite (js/audit.js; D-172): every unit test and repository check, by category, with Run buttons.
// Then HousingCast against the Terner Housing Policy Simulator, the foundation for its design (R55, W3; D-111, D-139; decision D6).
RENDER.audit = function(){
  const T = "https://ternercenter.berkeley.edu/wp-content/uploads/2026/05/HowLocalMarketConditionsShapePolicyOutcomes2026.pdf";
  const pair = [
    ["The question", "How likely each parcel in a city is to be developed, and how a policy changes the housing units a city can expect.", "What is the real cash value of each housing reform, and which delivers the most?"],
    ["For the legislator", "More housing units a year in the city.", "Added units over five years against current law, and what the public gives up or gets back per added unit."],
    ["For the developer", "The likelihood that a project pencils, parcel by parcel.", "How much the reform changes whether a typical project pays for itself, in dollars per unit: the pro forma behind <i>Does it pencil?</i>, the <i>Gap to break-even</i> and the <i>Drivers</i> (the law, the fees or the economics)."],
    ["Where", "City profiles built with local research partners (more than 20 jurisdictions; Tucson in Arizona).", "Any state from free public data, aggregated to the state as the challenge asks; answered in full for Arizona."],
    ["What gets built", "Multifamily market-rate units (two-bedroom apartments).", "ADUs and 2-6 unit buildings by homeowners and small builders, and the fee cut across building types."],
    ["How sure", "A forecast under three economic conditions.", "A range for every figure with the input that moves it most, compared by rules set in advance: a reform is ahead of another only if its low estimate beats the other's middle, and never on units alone."]];
  // Review E3 (notebook 23): Pima County's results, every input central, from the model's county results.
  const PC = window.SCENARIOS && window.SCENARIOS.states["04"] && window.SCENARIOS.states["04"].counties["04019"];
  const pct = (v, b) => b > 0 ? (v / b * 100).toFixed(1) + "%" : "–";
  const ours = (v) => PC ? `+${fmt0(r50(v))} over five years (+${pct(v, PC.baseline)}), about ${fmt0(r50(v / 5))} a year` : "–";
  const tucson = [
    ["Current rules", "About 590 market-rate multifamily units a year", PC ? `About ${fmt0(r50(PC.baseline / 5))} housing units a year, every kind (Arizona's fading trend)` : "–"],
    ["Fees cut by half", "Fewer than 40 more (about 7%)", PC ? ours(PC.fee_homes) : "–"],
    ["Up to six units a lot", "About 300 more (51%)", PC ? ours(PC.mid_homes) : "–"],
    ["Denser near light rail", "About 177 more (30%)", "Not modelled"],
    ["No parking minimums", "About 210 more (35%)", "Not modelled"]];
  document.getElementById("tab-audit").innerHTML = `<div class="wrap">
  <section><div class="kicker">Audit</div><h1>Audit</h1>
    <p class="dek">How to check HousingCast's numbers. Every figure on this site comes from code that the project's own tests check: the model's arithmetic worked by hand, one model run behind every page, tests whose rules were fixed before their data were seen, and every challenge requirement that can be checked automatically. Run them below, then see how HousingCast compares with the tool that inspired it.</p></section>
  <section id="audit-suite"><h2>Test suite</h2>
    <p class="sub">Every test starts as not run: press Run all (a few minutes, since it reruns every notebook), or run one section or one test, and watch each result arrive. In the Model section, Key formulas check the logic that shapes the results; Simple checks test one simple step or that bad input is refused. Results stay until the dashboard's server is restarted, even if you refresh the page. Each run is also recorded in the results file at the top, stamped with its commit and date, which can be downloaded as a PDF. Open a section to see its tests; open a test to see what it checks and its outcome. Every test passes or fails; a failed test says why, such as a challenge requirement not yet met.</p>
    <div id="audit-suite-body"></div><p id="audit-suite-error" class="sub" style="color:var(--bad)" role="status"></p></section>
  <section id="audit-terner"><h2>Our foundation: the Terner Housing Policy Simulator</h2>
    <p>Our simulator was inspired by Terner Labs' <a href="https://housing-policy-simulator-viz.ternerlabs.org/sandiego/baseline/status_quo/total_count/" target="_blank" rel="noopener">Housing Policy Simulator</a>, which was the foundation for its design. We took its kind of engine, whether a project pencils, and its map design as that foundation, then built our own model, open source and statewide, around a different question: <b>what is the real cash value of each housing reform, and which delivers the most?</b> Terner forecasts how a city's parcels respond to policy; HousingCast prices each reform for the legislator and the developer. Where both cover a reform, the results are compared here, gaps included.</p>
    <div class="tablewrap"><table style="table-layout:fixed;width:100%"><colgroup><col style="width:16%"><col style="width:42%"><col style="width:42%"></colgroup>
      <thead><tr><th></th><th>Terner Housing Policy Simulator</th><th>HousingCast</th></tr></thead>
      <tbody>${pair.map(([k,a,b])=>`<tr><td><b>${k}</b></td><td>${a}</td><td>${b}</td></tr>`).join("")}</tbody></table></div>
    <h3>Tucson, side by side</h3>
    <p class="sub">Terner's figures are its baseline-conditions forecast for the city of Tucson (Terner Center brief, May 2026). HousingCast counts every unit permitted in Pima County, so the two are compared as percentage changes (notebook 23; HousingCast with every input central).</p>
    <div class="tablewrap"><table style="table-layout:fixed;width:100%"><colgroup><col style="width:24%"><col style="width:38%"><col style="width:38%"></colgroup>
      <thead><tr><th>Reform</th><th>Terner, city of Tucson</th><th>HousingCast, Pima County</th></tr></thead>
      <tbody>${tucson.map(([k,a,b])=>`<tr><td>${k}</td><td>${a}</td><td>${b}</td></tr>`).join("")}</tbody></table></div>
    <p><b>Why they differ.</b> On the fee cut, Terner's response per dollar saved is more than ten times ours: it counts apartment projects near the edge of feasibility in one city, where a small saving tips many parcels, while HousingCast applies a supply response measured across every U.S. county to every unit permitted. On six units a lot, the gap is the typical project: in Pima the typical duplex and ADU fall short of paying for themselves${PC ? ` (by about $${fmt0(Math.round(-PC.mid_room/100)*100)} and $${fmt0(Math.round(-PC.adu_room/100)*100)} a unit)` : ""}, so HousingCast applies its low uptake rate everywhere, while Terner prices each parcel for denser apartments (three stories, 75% coverage, less parking) and finds many that pencil. The tools also differ in where (city against county), what (market-rate apartments against every unit) and how (each parcel's chance of development against one typical project per county).</p>
    <p class="foot">Source: Hawke et al., <i>How Local Market Conditions Shape Housing Policy Outcomes</i>, Terner Center, May 2026, pp. 4-5, 9-15 (reference R55); notebook 23.</p>
  </section></div>`;
  renderAuditSuite();
};
RENDER.audit_sub = function(sub){ if(sub==="terner") setTimeout(()=>{ const e=document.getElementById("audit-terner"); if(e) e.scrollIntoView(); },30); };

// --- About tab ---
RENDER.about = function(){
  document.getElementById("tab-about").innerHTML = `<div class="wrap">
  <section><div class="kicker">About</div><h1>Who built this, and how to check it</h1></section>
  <section><h2>The team</h2><p class="sub">Each team member writes their own line before submission.</p>
    <div class="grid cols3">${[["Lead developer and analyst","Builds the model, data pipeline and dashboard."],["Team member","Policy research and review."],["Team member","Policy research and review."]]
      .map(([r,d])=>`<div class="card person"><div class="avatar">?</div><div><b>[Name]</b><div class="sub" style="margin:0">${r}</div><div style="font-size:13px">${d}</div></div></div>`).join("")}</div></section>
  <section><h2>The challenge</h2><p>HousingCast is an entry in the <b>Housing Data and Technology Innovation Challenge</b>. Submissions are due December 16, 2026. The challenge asks for open tools that estimate how state housing reforms would change housing production over five years, aggregated to the state.</p>
    <p>It asks for a baseline and at least three of five benchmark reforms. HousingCast models these three, in the challenge's own words:</p>${scenarioList()}</section>
  <section id="about-real"><h2>What's real in this tool</h2><div class="grid cols2">
    <div class="card"><h3>From data or the tested model</h3><ul><li>State and county boundaries (Census, via us-atlas); city locations (Census Gazetteer)</li><li>Census permits by place, county and state, 2010-2025, for every state</li><li>Homes, values and populations (ACS 2020-2024)</li><li>The baseline, its method, range and history check (<code>src/housing_model/baseline.py</code>)</li><li>Land prices (FHFA), new-home prices (Survey of Construction) and lenders' values (HMDA)</li><li>Every assumption's value and range (<code>config/parameters.yaml</code>)</li><li>The evidence: report figures, California's and Seattle's permits, Mesa's and Tempe's ADUs</li></ul></div>
    <div class="card"><h3>From the model's results</h3><ul><li>Every reform result and range, by state and county, and the typical projects behind them (<code>src/housing_model/assemble.py</code>, notebook 12, written to <code>data/scenarios.js</code>)</li><li>Not yet: the split of county results among cities</li></ul></div></div></div></section>
  <section id="about-next"><h2>Next steps</h2><p class="sub">What we would build next. None of it is in the results on this site.</p><ul>
    <li><b>Parking minimums.</b> A fourth reform: where parking minimums bind on small Arizona projects, what removing them saves per unit, and the added units that follow. Dropped before submission because no parking setting yet rests on a notebook or a published source.</li>
    <li><b>The ZIP-code test.</b> Within Phoenix and within Tucson, are more ADUs permitted in ZIP codes where the model says an ADU pays better? Its rules were written before any of its data were opened (ZIP-TEST in <code>config/preregistration.yaml</code>); it was not built before the deadline.</li>
    <li><b>Economic scenarios.</b> Unfavorable and favorable economic conditions beside the baseline, for every reform.</li>
    <li><b>Compare two projects.</b> Two projects side by side on the Pro Forma tab, such as status quo against a reform in one county, or the same reform in two counties or states, with the difference line by line.</li>
    <li><b>Bond yields, for the developer.</b> The typical project's return on cost against a Treasury or municipal bond yield. The legislator's side, the fee cut's cost per added unit against bond yields, is in the Research paper (notebook 29).</li>
    <li><b>The house already on the lot.</b> The model prices a 2-6 unit building on the lot's land value alone; a version priced on the cheapest houses that could be replaced (notebook 26).</li>
    <li><b>City and county operating costs.</b> Police, fire, roads and parks per added household, and school costs for the district where units are built rather than the state average (notebook 27).</li>
    <li><b>More upzonings and precedents.</b> Auckland's, Chicago's and New York's upzonings converted to the model's middle-housing units once a person has checked the studies' figures; Portland's and Minneapolis's reforms tested year by year if their cities publish yearly counts; and Houston's lot-size reform against other large Texas cities (Research, Sections 5.2 and 7.5).</li>
    <li><b>An S-shaped supply response.</b> The logistic version of the supply curve set out before the national fit, beside the straight and curved versions already run (notebook 21).</li>
    <li><b>A second blind test.</b> The Scottsdale test again, on another Arizona city whose permits no one on the team has opened, with the prediction committed first (Research, Section 7.6).</li>
    <li><b>Affordability.</b> How many added units are affordable at a given share of area median income: rents by unit size against HUD's income limits, county by county.</li></ul></section>
  <section><h2>Reproduce it</h2><p>Everything runs on a laptop with no keys and no paid services.</p>
    <pre class="cmd">scripts/get_data.sh                                   # download and log every source, with checksums
python3 design/build_dashboard_data.py GEO_DIR        # rebuild this site's data from data/raw/, config/ and src/
bash scripts/run.sh                                   # serve it on this computer only</pre>
    <p class="sub">Built from commit ${esc(SITE.commit||"")} on ${esc(SITE.built)}.</p></section>
  <section><h2>How AI is used</h2><p>AI coding assistants helped write the code and documents, and every change was reviewed and tested (disclosed in <code>docs/DISCLOSURES.md</code>). The site itself contains no AI: no assistant, no model and no calls to any AI service. An in-browser assistant from an earlier mockup was removed and recorded as future work.</p></section>
  <section><h2>License and citation</h2><p>Code: Apache License 2.0. Data: each source keeps its own terms, listed in <code>docs/DATA_PROVENANCE.md</code>.</p><p class="sub">Cite as: HousingCast (2026). <i>Estimating housing units permitted under statewide housing reforms.</i></p></section>
</div>`;
};
RENDER.about_sub = function(sub){ if(sub==="real") setTimeout(()=>document.getElementById("about-real").scrollIntoView(),30); };
