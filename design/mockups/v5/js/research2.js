"use strict";
/** @file Draw the Research 2 tab: the study for Arizona as a web page in Home's style, led by its figures.

   A hero with the question and the answer, a row of headline numbers, then one band per finding: a short claim
   beside its figure. The figures are drawn in the notebooks (figures/*.svg, saved whenever the notebooks run);
   every number in the words is read from the model's output (window.SCENARIOS, window.STATE_DATA), so words and
   figures come from the same run and nothing is typed. The full working paper stays on the Research tab.
   Why it matters: a judge can see the answer, and how we know it, in a few minutes. */

RENDER.research2 = function(){
  const S = window.SCENARIOS, Z = S && S.states["04"], A = window.STATE_DATA && window.STATE_DATA["04"];
  const R = Z ? Object.fromEntries(Z.scenarios.map(s=>[s.key,s])) : {};
  const el = document.getElementById("tab-research2");
  if (!Z || !R.fee || !R.mid || !R.adu) { el.innerHTML = `<div class="wrap"><section class="hero"><h1>Research 2</h1><p class="dek">The results need the model's output (data/scenarios.js); rebuild with scripts/rebuild.sh.</p></section></div>`; return; }
  const k = x => fmt0(r50(x)), pct = x => Math.round(x*100) + "%";
  const mil = v => "$" + (v/1e6).toFixed(1) + " million", thou = v => "$" + fmt0(Math.round(v/1000)*1000);
  const back = s => "$" + fmt0(Math.round(-s.net_per_extra_home/100)*100);
  const COLORS = {fee:"--c-fees", mid:"--c-mmh", adu:"--c-adu"};
  const NAME = {fee:"the fee cut", mid:"2 to 6 units per lot", adu:"an ADU on every lot"};
  const sim = Z.simulation || {}, fn = sim.fee_net_per_unit || {}, checks = sim.supply_checks || [];
  const feeMid = feeNetMiddle(Z, R.fee), O = 2026, END = O + 4;
  // A figure from the notebooks, shown as saved, with the notebook that draws it.
  const fig = (file, alt, nb) => `<figure class="r2-fig"><img src="figures/${file}.svg" alt="${esc(alt)}" loading="lazy"><figcaption class="foot">Drawn in ${nb}.</figcaption></figure>`;
  // One band: a short claim beside its figure.
  const band = (kicker, title, text, figure) => `<section class="r2-row"><div><div class="kicker">${kicker}</div><h2 class="r2-h">${title}</h2>${text}</div>${figure}</section>`;

  // The answer, from the ranking rule (core.js leadGroup) and who pays the public back.
  const group = leadGroup(R, ["fee","mid","adu"]);
  const answer = group.length === 1 ? `${NAME[group[0]][0].toUpperCase() + NAME[group[0]].slice(1)} adds the most housing.`
    : group.length === 2 ? `Allowing ${group.includes("mid") ? "2 to 6 units per lot" : NAME[group[0]]} and ${group.includes("fee") ? "halving development fees" : NAME[group[1]]} add about as much housing as each other, far more than ADUs.`
    : "No reform clearly adds the most housing.";
  const payers = ["mid","adu"].filter(x => R[x].net_per_extra_home < 0);
  const mid = paysIn(Z, "mid"), adu = paysIn(Z, "adu");
  const published = checks.filter(c => c.reference);
  const A_checks = A && A.baseline && A.baseline.checks ? A.baseline.checks : [];
  const close = A_checks.filter(c => c.forecast > 0 && Math.abs(c.actual / c.forecast - 1) <= 0.15).length;
  const paying = Object.values(Z.counties).filter(c => c.mid_room != null && c.mid_room >= 0);
  const duplexBest = paying.length && paying.every(c => c.mid_best_size === 2);

  // The band headlines follow the results, so a rebuild that changes the answer changes the words.
  const tie = group.length === 2 && group.includes("fee") && group.includes("mid");
  const fewADUs = R.adu.central < 0.25 * Math.min(R.fee.central, R.mid.central);
  const unitsTitle = tie && fewADUs ? "Two reforms add thousands of units; ADUs add few" : "How many units each reform adds";
  const unitsText = (tie ? "Allowing 2 to 6 units per lot and halving fees add a similar number, and their ranges overlap too much to rank them. " : "")
    + (fewADUs ? "ADUs add few because state law already allows one on most lots." : "");
  const costTitle = payers.length === 2 ? "The fee cut is expensive per unit; the zoning reforms pay back" : "What each added unit costs the public";
  const share = d3.sum(paying, c => c.baseline || 0) / d3.sum(Object.values(Z.counties), c => c.baseline || 0);
  const facts = [
    ["mid", `+${k(R.mid.central)}`, "units from 2 to 6 per lot", `range ${k(R.mid.low)} to ${k(R.mid.high)}`],
    ["fee", `+${k(R.fee.central)}`, "units from halving fees", `range ${k(R.fee.low)} to ${k(R.fee.high)}`],
    ["adu", `+${k(R.adu.central)}`, "units from an ADU on every lot", `range ${k(R.adu.low)} to ${k(R.adu.high)}`],
    ["fee", mil(feeMid), "of city fees forgone per unit the fee cut adds", payers.length === 2 ? "the zoning reforms pay the public back" : ""]];

  el.innerHTML = `<div class="wrap">
  <section class="hero hp-hero">
    <div class="kicker">Research 2 · Arizona, ${O}-${END}</div>
    <h1>Which housing reform delivers the most for Arizona?</h1>
    <p class="dek">${answer} ${payers.length === 2 ? "Only the zoning reforms pay the public back; the fee cut gives its saving to every new unit, most of which would be built anyway." : ""}</p>
    <div class="row" style="gap:10px;flex-wrap:wrap"><a class="btn" href="#research">Read the full paper</a><a class="btn ghost" href="#policy">Open the Simulator</a></div>
  </section>

  <section>
    <div class="grid hp-facts">${facts.map(([key, n, l, d]) => `<div class="hp-fact" style="border-top-color:var(${COLORS[key]})"><div class="bignum" style="color:var(${COLORS[key]})">${n}</div><div class="hp-fact-l">${l}</div><p class="foot" style="margin:4px 0 0">${d}</p></div>`).join("")}</div>
    <p class="foot">Added housing units over five years, on top of about ${k(Z.baseline / 5)} a year under current law. Each is the middle of ${fmt0(sim.runs || 10000)} model runs; the range holds the middle 80%.</p>
  </section>

  ${band("Added units", unitsTitle, `<p>${unitsText}</p>`,
    fig("r2_added_units", "Added units by reform, with 80% ranges", "notebook 12, sections 5 and 5a"))}

  ${band("Cost to the public", costTitle,
    `<p>Every new unit gets the fee cut, but only about 1 in ${Math.round(Z.baseline / R.fee.central)} is one it adds, so cities forgo about ${mil(feeMid)} per added unit. Each unit the zoning reforms add pays back ${back(R.mid)} (2 to 6 units) or ${back(R.adu)} (ADUs) in taxes and fees.</p>`,
    fig("r2_cost_per_added_unit", "City fees forgone or paid back per added unit, by reform", "notebooks 12 and 22"))}

  ${band("Where it works", "Zoning reforms add units only where a project pays",
    `<p>A 2 to 6 unit building pays for itself in ${mid.pays} of ${mid.of} counties, which hold ${pct(share)} of the units Arizona permits; an ADU in ${adu.pays}. Elsewhere the new rules allow buildings that would not pay.</p>`,
    fig("r2_where_projects_pay", "Arizona counties where a 2-6 unit building and an ADU pay for themselves", "notebook 12, section 4"))}

  ${band("What could change it", "The fee cut rests on how strongly building responds",
    `<p>Our measured response gives the result above. ${published.length ? `Published estimates for Phoenix, which describe the housing stock over years, would make the fee cut add more and cost ${published.map(c => thou(c.net_per_unit.p50)).sort().join(" to ")} per added unit.` : ""}</p>`,
    fig("r2_fee_cut_supply_response", "The fee cut's added units and cost per added unit at each supply response", "notebook 12, section 6a"))}

  <section>
    <div class="kicker">How we know</div>
    <h2 style="margin:4px 0 14px">Public data, one test per county, checked against what happened</h2>
    <div class="grid cols2">
      <div class="card"><h3 style="margin:0 0 4px">The baseline</h3><p class="sub" style="margin:0 0 10px">Census permits since 2010 project five years of current law, with a range.</p>${fig("r2_permits_baseline", "Arizona's permits and the baseline with its range", "notebook 1")}</div>
      <div class="card"><h3 style="margin:0 0 4px">The test</h3><p class="sub" style="margin:0 0 10px">Each county's typical project: is it worth more than its land, construction and soft costs?</p>${fig("r2_pro_forma_maricopa", "The pro forma per housing unit for each building size in Maricopa", "notebook 12, section 4b")}</div>
      <div class="card"><h3 style="margin:0 0 4px">The baseline, checked</h3><p class="sub" style="margin:0 0 10px">Within 15% in ${close} of ${A_checks.length} past years; it misses turning points.</p>${fig("r2_baseline_backtest", "Each past five-year forecast against what Arizona permitted", "notebook 1")}</div>
      <div class="card"><h3 style="margin:0 0 4px">The uptake rates, checked</h3><p class="sub" style="margin:0 0 10px">Each past reform predicted without its own data. Scottsdale's blind test comes next.</p>${fig("r2_leave_one_out", "Each past reform's predicted uptake against what it permitted", "notebook 20")}</div>
    </div>
  </section>

  <section>
    <h2>What it means</h2>
    <div class="grid cols2">
      <div class="card hp-verdict"><div class="kicker">For the legislator</div><p style="margin:6px 0 0">The zoning reforms cost little and pay back, but add units only where projects already pay. The fee cut adds units anywhere, at a high price per unit, because every new unit gets it.</p></div>
      <div class="card hp-verdict"><div class="kicker">For the developer</div><p style="margin:6px 0 0">${duplexBest ? "Where a 2 to 6 unit building pays, the duplex is the size that pays." : "The size that pays differs by county."} The cost of three or more units, not only whether they are allowed, decides how far the reform reaches.</p></div>
    </div>
    <p class="foot" style="margin-top:14px">Model run ${esc(SITE.built)}, commit ${esc(SITE.commit||"")}. Every figure is drawn in a notebook anyone can rerun; the full method, sources and robustness checks are in the <a href="#research">Research</a> paper.</p>
  </section>
</div>`;
};
