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
  const R = window.SCENARIOS && window.SCENARIOS.states[D.fips];
  // The reforms as the verdict names them: "Reform 2 (2 to 6 units per lot)"; "Reform 1, the fee reduction" in running text.
  const NOUN = {fee:"Reform 1 (development fee reduction)", mid:"Reform 2 (2 to 6 units per lot)", adu:"Reform 3 (ADUs)"}, RN = k => `Reform ${REFORM[k].n}`;
  const reword = h => h.replace(/\b([Tt])he fee cut\b/g, "$1he fee reduction").replace(/\ba fee cut\b/g, "a fee reduction");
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
  const verdict = !R ? "" : `<ul>
      <li><b>Most added units:</b> ${leader
        ? `${NOUN[leader]}. Even its low estimate is above every other reform's middle.`
        : group.length === 2 ? `${NOUN[group[0]]} and ${NOUN[group[1]]} tie; both add clearly more than ${keys.filter(x=>!group.includes(x)).map(x=>NOUN[x]).join(" and ")}.`
        : `no clear winner. ${NOUN[byHomes[0]]} adds the most at the middle, but the three ranges overlap too much to call it.`}</li>` +
    (S.fee && S.fee.net_per_extra_home > 0 ? `
      <li><b>Cost to the public:</b> ${pays.length ? `${pays.map(RN).join(" and ")} pay${pays.length>1?"":"s"} the public back. ` : ""}Reform 1, the fee reduction, costs about ${mil(feeNetMiddle(R, S.fee))} in city fees per added unit${feeRange ? ` (80% range ${mil(feeRange.p10)} to ${mil(feeRange.p90)})` : ""}: it gives ${money(cut)} to every new unit, but only about 1 in ${oneIn} would not be built otherwise.</li>` : "") +
    (published.length ? `
      <li><b>What could change this:</b> how strongly building responds to cost. At published estimates for Phoenix, the fee reduction would cost ${published.map(c=>c.net_per_unit.p50).sort((a,b)=>a-b).map(mil).join(" to ")} per added unit${published.every(c=>c.leader==="fee") ? " and would add the most units" : ""}.</li>` : "") +
    `</ul>`;
  // Each card answers the same three questions in the same order; everything else is behind "More detail".
  const max = R ? d3.max(keys, x=>S[x].high) : 1, bx = v => (100 * v / max).toFixed(1);
  const WHERE = {mid: ["Duplexes do the work", "3 to 6 unit buildings fall short in most places"],
                 fee: ["Adds units wherever housing is built", "but most of the cut goes to units built anyway"],
                 adu: ["Where rents are high relative to building costs", `${esc(D.name)}'s large cities already allow ADUs`]};
  const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
  const big = v => v>=1e9 ? "$"+(v/1e9).toFixed(1)+" billion" : v>=1e6 ? "$"+(v/1e6).toFixed(1)+" million" : "$"+fmt0(Math.round(v/1000)*1000);
  const card = s => {
    const back = paidBack(s, R), tr = typicalRoom(s, R), dev = s.key==="fee" ? `${money(s.developer_per_home)} less cost a unit` : tr ? cap(roomWords(s.developer_per_home)) : null, scale = s.key === "fee" ? spendingScale(R, s.net_per_extra_home, D.name) : "";
    const more = [
      s.key === "fee" && s.public_cost ? `<li><b>Fees forgone over five years:</b> ${big(s.public_cost)} at the challenge's ${money(R.fee.benchmark)} benchmark, an upper bound</li>` : "",
      `<li><b>Paid back within five years:</b> ${big(back)}${s.central > 0 ? `, about $${fmt0(Math.round(back/s.central/100)*100)} per added unit` : ""}</li>`,
      `<li><b>Property taxes added back:</b> at least ${big(s.taxes_a_year)} a year once built</li>`,
      tr && tr.metros ? `<li><b>By metro size:</b> ${tr.metros}</li>` : "",
      scale ? `<li><b>For scale:</b> ${scale}</li>` : "",
      s.applied ? `<li><b>Where it applies:</b> ${esc(s.applied)}</li>` : ""].join("");
    // The legislator's and developer's lines: a figure, then a caption under it.
    const leg = s.net_per_extra_home==null ? ["—", ""] : s.net_per_extra_home>0
      ? [`Costs about ${mil(feeNetMiddle(R, s))} per added unit`, `city fees forgone${s.key==="fee" && feeRange ? ` · 80% range ${r3(feeRange.p10)} to ${mil(feeRange.p90)}` : ""}`]
      : [`Pays back about $${fmt0(Math.round(paysBack(s)/100)*100)} per added unit`, "in taxes and fees"];
    const devl = s.key==="fee" ? [dev, `every new unit pays ${money(R.fee.benchmark - cut)} in fees instead of ${money(R.fee.benchmark)}`]
      : dev ? [dev, `the typical ${s.key==="adu" ? "ADU" : "2-6 unit building"} on a newly allowed lot`] : ["—", ""];
    const row = (lab, [v, c]) => `<div class="hc-row"><p class="label">${lab}</p><p class="v">${v}</p>${c ? `<p class="caption">${c}</p>` : ""}</div>`;
    return `<article class="hcard" style="${reformVars(s.key)}">
      <header><p class="hc-lab"><span class="sq"></span>Reform ${REFORM[s.key].n}</p><h3 class="hc-name">${REFORM[s.key].name}</h3></header>
      <div class="hc-num"><span class="big">+${fmt0(r50(s.central))}</span><span class="unit">added housing units</span></div>
      <div class="hc-rng"><div class="hp2-barw"><svg class="hp2-bar" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="100" y1="5" y2="5" class="hp2-axis"/><line x1="${bx(s.low)}" x2="${bx(s.high)}" y1="5" y2="5" class="hp2-rng"/></svg>
<div class="hp2-mid" style="left:${bx(s.central)}%"></div></div><p class="caption">80% range ${fmt0(r50(s.low))} to ${fmt0(r50(s.high))}</p></div>
      ${row("For the legislator", leg)}${row("For the developer", devl)}${row("Where it works", WHERE[s.key])}
      <details class="more hc-more"><summary>More detail</summary><div class="body"><ul>${reword(more)}</ul></div></details>
    </article>`;
  };
  const scored = d3.max((SITE.national_backtest||[]).map(r=>r.forecasts_scored||0)) || 0;
  const states = (SITE.states||[]).length + Object.keys(SITE.rough_states||{}).length;
  const srcAZ = ((SITE.sources)||[]).length ? groupSources(true, D.events).reduce((n,sec)=>n+sec.groups.reduce((m,g)=>m+g.items.length,0),0) : 0;
  const laws = (D.events||[]).filter(e=>e.scope==="state").length;
  const facts = [
    [states>=51 ? "All 50" : fmt0(states), "states and DC", "Every state runs from free national data; Arizona in full, with its own laws, fees and sources."],
    [fmt0(scored), "past forecasts scored", "The baseline method was chosen by testing five methods on every county in the country."],
    ...(R && R.house_fees ? [[R.house_fees.map(v=>"$"+fmt0(Math.round(v/100)*100)).join("–"), `${esc(D.name)}'s real fees on infill housing`, `What Phoenix, Tucson and Mesa charge today, against the ${money(R.fee.benchmark)} the challenge assumes (notebook 19).`]] : []),
    [fmt0(srcAZ), "sources behind Arizona", `${laws} state laws, city fee schedules, data and research, each listed with what it is used for.`]];
  const BT = blindTest();
  // Parking, also modeled: Arizona's total from Pro Forma's own helper, so the two pages show one figure.
  const PK = R && R.counties ? Object.values(R.counties).filter(c=>c.parking).map(c=>c.name.replace(/ County$/,"")) : [];
  const pkFirst = R && R.counties ? Object.keys(R.counties).find(i=>R.counties[i].parking && pjCountyIds(R).includes(i)) : null;
  const pkWhere = PK.length > 1 ? PK.slice(0,-1).join(", ") + " and " + PK[PK.length-1] : PK[0];
  const also = PK.length && pkFirst ? `<aside class="alsocard" aria-label="Also modeled"><div class="ac-head"><p class="hc-lab"><span class="sq"></span>Also modeled</p><h3 class="ac-name">Parking reduction</h3><p class="ac-desc">${PJ_TITLE.parking}</p></div>
    <p class="ac-num"><b>+${fmt0(pjStateTotal(R, "parking"))}</b><span>added units permitted, ${O}-${END}; ${esc(pkWhere)} only</span></p>
    <a class="ac-link" href="#project/${D.fips}/${pkFirst.slice(2)}/parking">See a project's numbers →</a></aside>` : "";
  const dek = `<b>For the legislator:</b> how many more housing units the reform brings over five years against current law, and what the public gives up or gets back per added unit. <b>For the developer:</b> how much the reform changes whether a typical project pays for itself, in dollars per unit.`;
  const aud = dek.split(/<b>(For the [a-z]+):<\/b>\s*/);   // the two audiences, numbered, each sentence starting with a capital
  document.getElementById("tab-home").innerHTML = `
  <section class="hero">
    <div class="wrap">
      <p class="kick"><span class="sqs" aria-hidden="true"><i></i><i></i><i></i></span><span>HousingCast · statewide housing reform, priced for any state · Arizona in full</span></p>
      <h1>What is the <em>real cash value</em> of each housing reform, and which delivers the most?</h1>
      <div class="hero-body">
        <p class="hero-lead">HousingCast answers it two ways.</p>
        <ol class="aud">${[1,3].map((i,n)=>`<li><span class="num" aria-hidden="true">${n+1}</span><div><p class="who">${aud[i]}:</p><p class="what">${aud[i+1].trim().replace(/^./, c=>c.toUpperCase())}</p></div></li>`).join("")}</ol>
      </div>
    </div>
    <div class="hero-cta"><div class="wrap"><div class="actions"><a class="btn primary" href="#policy">Open the Simulator →</a><a class="btn" href="#research">Read the paper</a><a class="btn" href="#project">See a project's numbers</a></div></div></div>
  </section>

  ${R ? `<section class="band results-band" id="results"><div class="wrap">
    <p class="label">Results for ${esc(D.name)}, ${O}-${END}</p>
    <h2>Three reforms, each against current law</h2>
    <p class="sub">Housing units added over five years, beyond the ${fmt0(r50(R.baseline))} ${esc(D.name)} would permit anyway. Each is the middle of 10,000 model runs; the bar shows where the middle 80% fall. The reforms are compared, not added together.</p>
    <details class="more scen"><summary>The three reforms, as the challenge wrote them</summary><div class="body">
      <p>Under current law ${esc(D.name)} permits about ${fmt0(r50(base))} housing units a year (a typical year's range ${fmt0(r50(lo))} to ${fmt0(r50(hi))}). ${esc(M.recordNote())} We model three of the challenge's five benchmark scenarios as statewide laws:</p>${scenarioList()}</div></details>
    <div class="hcards">${REFORM_ORDER.filter(k=>S[k]).map(k=>card(S[k])).join("")}</div>
    ${also}
    <div class="verdict"><p class="label">Which delivers the most?</p>${verdict}</div>
    <p class="caption r-foot">${keys.length ? `Each reform adds ${(d3.min(keys, x=>S[x].central/R.baseline)*100).toFixed(1)}% to ${(d3.max(keys, x=>S[x].central/R.baseline)*100).toFixed(1)}% to what ${esc(D.name)} builds anyway, and our own tests say the ADU and 2-6 unit estimates are probably low. ` : ""}Model and simulation: notebook 12, built ${esc(window.SCENARIOS.built)} from commit ${esc(window.SCENARIOS.commit)}.</p>
  </div></section>` : ""}

  <section class="facts-band"><div class="wrap facts">${facts.map(([n,l,d])=>`<div class="fact"><div class="fn">${n}</div><p class="fl">${l}</p><p class="caption">${d}</p></div>`).join("")}</div></section>

  <div id="hp-results"></div>

  <section class="wrap homefoot"><p class="caption">Inspired by the Terner Housing Policy Simulator, built to determine the real cash value of each housing reform: Terner Labs' <a href="https://housing-policy-simulator-viz.ternerlabs.org/sandiego/baseline/status_quo/total_count/" target="_blank" rel="noopener">Housing Policy Simulator</a> · <a href="#audit/terner">how HousingCast differs</a>. Built for the Housing Data and Technology Innovation Challenge.</p></section>`;
  // One "More detail" opens all three cards, so their rows stay level.
  const mores = [...document.querySelectorAll("#tab-home .hc-more")];
  mores.forEach(d => d.addEventListener("toggle", () => mores.forEach(x => { if(x.open !== d.open) x.open = d.open; })));
  // The results' charts, as the Research tab draws them (results.js), with their own ids ("hrx-") and Home's
  // layout, so the paper's copy (prefix "rx-") is untouched: one drawing code, one set of numbers.
  drawResults(document.getElementById("hp-results"), "hrx", ["04"]);   // Arizona only on Home; Research keeps every state
  // The blind test, after what the results rest on and before their limits.
  const lim = document.getElementById("hrx-limits");
  // Month and day stay together on one line (a no-break space after the month).
  const keepDates = t => t.replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December) (\d)/g, "$1\u00a0$2");
  if(BT && lim) lim.insertAdjacentHTML("beforebegin", `<section class="sec wrap" id="hrx-blind">
    <p class="label">Our blind test</p>
    <h2>Testing the model on a city it had never seen</h2>
    <p class="sub">${keepDates(`To test the model honestly, we wrote down a prediction for Scottsdale's first year under Arizona's ADU law on ${BT.day(BT.predicted_on)}, and the rule for scoring it on ${BT.day(BT.rule_on)}. ${esc(BT.counted_by)}, who had not seen the prediction, then counted Scottsdale's 2025 permits.`)}</p>
    <div class="bt3">
      <div class="btcard"><div class="fn">${BT.n1(BT.low)} to ${BT.n1(BT.high)}</div><p>predicted added permits, 80% range (middle ${BT.n1(BT.middle)})</p></div>
      <div class="btcard"><div class="fn">${BT.n1(BT.added)}</div><p>counted: ${BT.inside ? "inside" : BT.side} the range${BT.added > BT.spread_high ? ", but more than any of the 2022-2024 years' own swings" : ""}</p></div>
      <div class="btcard verdict-card"><div class="fn">${BT.inside ? "Inside the range" : "Outside the range"}</div><p>${BT.meaning}</p></div>
    </div>
    <div class="panel btchart"><h3 class="t-title">ADU and guest-house permits added in 2025 over the 2022-2024 average</h3><div class="chartscroll">${blindChart(BT)}</div>
      <p class="caption">City of Scottsdale permits, counted by ${esc(BT.counted_by)}; notebook 25 · <a href="#audit">the test on the Audit tab</a> · <a href="#research/sec-robust">Research, Section 7.6</a></p></div>
  </section>`);
};

/** The blind test as a number line in the page's own style: the 2022-2024 years' swings, the predicted 80% range with
    its middle, and the count. */
function blindChart(B){
  const lo = Math.floor(Math.min(B.spread_low, B.added, B.low, 0) / 10) * 10;
  const hi = Math.ceil(Math.max(B.spread_high, B.added, B.high) / 10) * 10;
  const W = 1000, x = v => 20 + (W - 40) * (v - lo) / (hi - lo), ticks = d3.range(lo, hi + 1, 10);
  return `<svg viewBox="0 0 ${W} 150" role="img" aria-label="Counted ${B.n1(B.added)}; predicted 80% range ${B.n1(B.low)} to ${B.n1(B.high)}">
    <rect x="${x(B.spread_low)}" y="50" width="${x(B.spread_high)-x(B.spread_low)}" height="34" fill="var(--ink-m1)"/>
    <text x="${(x(B.spread_low)+x(B.spread_high))/2}" y="40" text-anchor="middle" font-size="14" fill="var(--ink-2)">2022-2024: each year less their average</text>
    <rect x="${x(B.low)}" y="50" width="${x(B.high)-x(B.low)}" height="34" fill="var(--r3)" opacity=".16"/>
    <line x1="${x(B.middle)}" x2="${x(B.middle)}" y1="50" y2="84" stroke="var(--r3-solid)" stroke-width="3"/>
    <text x="${(x(B.low)+x(B.high))/2}" y="40" text-anchor="middle" font-size="14" fill="var(--ink-2)">Predicted 80% range, middle ${B.n1(B.middle)}</text>
    <circle cx="${x(B.added)}" cy="67" r="8" fill="var(--ink)"/>
    <text x="${x(B.added)}" y="40" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">Counted: ${B.n1(B.added)}</text>
    <line x1="20" x2="${W-20}" y1="108" y2="108" stroke="var(--rule)"/>
    ${ticks.map(t=>`<text x="${x(t)}" y="130" text-anchor="middle" font-size="13" fill="var(--muted)">${t<0?"−"+Math.abs(t):t}</text>`).join("")}
  </svg>`;
}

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
    ["How sure", "A forecast under three economic conditions.", "A range for every figure with the input that moves it most, compared by a fixed ranking rule: a reform is ahead of another only if its low estimate beats the other's middle, and never on units alone."]];
  // Review E3 (notebook 23): Pima County's results, every input central, from the model's county results.
  const PC = window.SCENARIOS && window.SCENARIOS.states["04"] && window.SCENARIOS.states["04"].counties["04019"];
  const pct = (v, b) => b > 0 ? (v / b * 100).toFixed(1) + "%" : "–";
  const ours = (v) => PC ? `+${fmt0(r50(v))} over five years (+${pct(v, PC.baseline)}), about ${fmt0(r50(v / 5))} a year` : "–";
  const tucson = [
    ["Current rules", "About 590 market-rate multifamily units a year", PC ? `About ${fmt0(r50(PC.baseline / 5))} housing units a year, every kind (Arizona's fading trend)` : "–"],
    ["Fees cut by half", "Fewer than 40 more (about 7%)", PC ? ours(PC.fee_homes) : "–"],
    ["Up to six units a lot", "About 300 more (51%)", PC ? ours(PC.mid_homes) : "–"],
    ["Denser near light rail", "About 177 more (30%)", "Not modelled"],
    ["No parking minimums", "About 210 more (35%)", PC && PC.parking ? (sum => `+${sum("central") < 10 ? sum("central").toFixed(1) : fmt0(sum("central"))} over five years (${fmt0(sum("low"))} to ${fmt0(sum("high"))}), buildings of two or more units (notebook 34)`)(c => Object.values(PC.parking[c]).reduce((t,p)=>t+p.added,0)) : "Not modelled"]];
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
const PHOTO = {JC: "figures/team/jacob-colombo.jpg", JN: "figures/team/jack-noble.jpg", LB: "figures/team/luke-barnesmoore.jpg"};   // team photos; initials until one arrives
RENDER.about = function(){
  document.getElementById("tab-about").innerHTML = `<div class="wrap">
  <section><div class="kicker">About</div><h1>Who built this, and how to check it</h1></section>
  <section><h2>The team</h2>
    <div class="grid cols2">${[["JC","Jacob Colombo","Lead developer and analyst","Jacob Colombo is HousingCast\'s lead developer and analyst. He built the model, its 33 analysis notebooks and the data pipeline, and worked alongside Jack Noble on the dashboard, research paper and Scottsdale blind test."],["JN","Jack Noble","Team leader, design and policy","Led the project\'s design, policy framing and the Scottsdale blind test. Jack is a creative director, development project manager, and affordable housing policy advocate."],["LB","Luke Barnesmoore","Policy and strategy","Shaped the project\'s framing and approach. Luke is the Executive Director of the Marin Senior Life Foundation."]]
      .map(([i,n,r,d])=>`<div class="card person"><div class="avatar">${PHOTO[i] ? `<img src="${PHOTO[i]}" alt="${n}" width="64" height="64">` : i}</div><div><b>${n}</b><div class="sub" style="margin:0">${r}</div><div class="sub">${d}</div></div></div>`).join("")}</div></section>
  <section id="about-challenge"><h2>The challenge</h2><p>HousingCast is an entry in the <b>Housing Data and Technology Innovation Challenge</b>. Submissions are due December 21, 2026. The challenge asks for open tools that estimate how state housing reforms would change housing production over five years, aggregated to the state.</p>
    <p>It asks for a baseline and at least three of five benchmark reforms. HousingCast models these three, in the challenge's own words:</p>${scenarioList()}</section>
  <section id="about-real"><h2>What comes from data, and what from the model</h2><div class="grid cols2">
    <div class="card"><h3>From data or the tested model</h3><ul><li>State and county boundaries (Census, via us-atlas); city locations (Census Gazetteer)</li><li>Census permits by place, county and state, 2010-2025, for every state</li><li>Homes, values and populations (ACS 2020-2024)</li><li>The baseline, its method, range and history check (<code>src/housing_model/baseline.py</code>)</li><li>Land prices (FHFA), new-home prices (Survey of Construction) and lenders' values (HMDA)</li><li>Every assumption's value and range (<code>config/parameters.yaml</code>)</li><li>The evidence: report figures, California's and Seattle's permits, Mesa's and Tempe's ADUs</li></ul></div>
    <div class="card"><h3>From the model's results</h3><ul><li>Every reform result and range, by state and county, and the typical projects behind them (<code>src/housing_model/assemble.py</code>, notebook 12, written to <code>data/scenarios.js</code>)</li><li>Not yet: the split of county results among cities</li></ul></div></div></section>
  <section id="about-next"><h2>Next steps</h2><p class="sub">What we would build next. None of it is in the results on this site.</p><ul>
    <li><b>The ZIP-code test.</b> Within Phoenix and within Tucson, are more ADUs permitted in ZIP codes where the model says an ADU pays better? Its rules were written before any of its data were opened (ZIP-TEST in <code>config/preregistration.yaml</code>); it was not built before the deadline.</li>
    <li><b>Economic scenarios.</b> Unfavorable and favorable economic conditions beside the baseline, for every reform.</li>
    <li><b>Compare two projects.</b> Two projects side by side on the Pro Forma tab, such as status quo against a reform in one county, or the same reform in two counties or states, with the difference line by line.</li>
    <li><b>Bond yields, for the developer.</b> The typical project's return on cost against a Treasury or municipal bond yield. The legislator's side, the fee cut's cost per added unit against bond yields, is in the Research paper (notebook 29).</li>
    <li><b>The house already on the lot.</b> The model prices a 2-6 unit building on the lot's land value alone; a version priced on the cheapest houses that could be replaced (notebook 26).</li>
    <li><b>City and county operating costs.</b> Police, fire, roads and parks per added household, and school costs for the district where units are built rather than the state average (notebook 27).</li>
    <li><b>More upzonings and precedents.</b> Portland's and Minneapolis's reforms tested year by year if their cities publish yearly counts; and Houston's lot-size reform against other large Texas cities (Research, Sections 5.2 and 7.5).</li>
    <li><b>An S-shaped supply response.</b> The logistic version of the supply curve set out before the national fit, beside the straight and curved versions already run (notebook 21).</li>
    <li><b>A second blind test.</b> The Scottsdale test again, on another Arizona city whose permits no one on the team has opened, with the prediction committed first (Research, Section 7.6).</li>
    <li><b>Affordability.</b> How many added units are affordable at a given share of area median income: rents by unit size against HUD's income limits, county by county.</li></ul></section>
  <section id="about-repro"><h2>Reproduce it</h2><p>Everything runs on a laptop with no keys and no paid services.</p>
    <pre class="cmd">scripts/get_data.sh                                   # download and log every source, with checksums
python3 design/build_dashboard_data.py GEO_DIR        # rebuild this site's data from data/raw/, config/ and src/
bash scripts/run.sh                                   # serve it on this computer only</pre>
    <p class="sub">Built from commit ${esc(SITE.commit||"")} on ${esc(SITE.built)}.</p></section>
  <section id="about-ai"><h2>How AI is used</h2><p>AI coding assistants, mainly Anthropic's Claude, helped write the code and documents and carry out the dashboard's redesign, and every change was reviewed and tested (disclosed in <code>docs/DISCLOSURES.md</code>). The site itself contains no AI: no assistant, no model and no calls to any AI service. An in-browser assistant from an earlier mockup was removed and recorded as future work.</p></section>
  <section id="about-license"><h2>License and citation</h2><p>Code: Apache License 2.0. Data: each source keeps its own terms, listed in <code>docs/DATA_PROVENANCE.md</code>.</p><p class="sub">Cite as: HousingCast (2026). <i>Estimating housing units permitted under statewide housing reforms.</i></p></section>
</div>`;
};
RENDER.about_sub = function(sub){ if(sub==="real") setTimeout(()=>document.getElementById("about-real").scrollIntoView(),30); };
