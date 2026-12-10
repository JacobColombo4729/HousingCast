"use strict";
/** @file Draw the Research 2 tab: the study for Arizona as a web research article.

   A readable column of prose, led by the question and its answer, with the notebooks' figures (figures/*.svg, saved
   whenever the notebooks run) placed where they help the argument, and the paper's appendices A, B, C, E, F and G
   at the end, built by the same code as the Research tab (results.js, research.js) so the two cannot drift apart.
   Every number in the text is read from the model's output (window.SCENARIOS, window.STATE_DATA); nothing is
   typed, so a rebuild rewrites the numbers. Why it matters: it may replace the Research tab. */

const R2_NAV = [["r2s-findings","Key findings"],["r2s-question","The question"],["r2s-method","How we estimate it"],
  ["r2s-results","What we find"],["r2s-trust","How much to trust it"],["r2s-limits","What it cannot tell you"],
  ["r2s-meaning","What it means for Arizona"],["r2s-appendix","Appendix"]];
// The addresses the rest of the site uses for the paper's parts (#research/how and others) work here too.
const R2_ALIASES = {results: "r2s-results", scenarios: "r2-app-scenarios", how: "r2-app-how", outliers: "r2-app-conf", findings: "r2-app-notebooks",
  "app-notebooks": "r2-app-notebooks", sources: "r2-app-sources", "app-sources": "r2-app-sources", "app-inputs": "r2-app-inputs"};

RENDER.research2 = function(){
  const S = window.SCENARIOS, Z = S && S.states["04"], A = window.STATE_DATA && window.STATE_DATA["04"];
  const R = Z ? Object.fromEntries(Z.scenarios.map(s => [s.key, s])) : {};
  const el = document.getElementById("tab-research2");
  if (!Z || !R.fee || !R.mid || !R.adu) { el.innerHTML = `<div class="wrap"><article class="r2-article"><h1>Research 2</h1><p>The results need the model's output (data/scenarios.js); rebuild with scripts/rebuild.sh.</p></article></div>`; return; }

  // --- Numbers, formatted as the site does ---
  const k = x => fmt0(r50(x)), pct = x => Math.round(x * 100) + "%", p1 = x => (x * 100).toFixed(1) + "%";
  const mil = v => "$" + (v / 1e6).toFixed(1) + " million", mil2 = v => "$" + (v / 1e6).toFixed(2) + " million";
  const thou = v => "$" + fmt0(Math.round(v / 1000) * 1000), usd = v => (v < 0 ? "−$" : "$") + fmt0(Math.round(Math.abs(v) / 100) * 100);
  const big = n => n >= 1e9 ? "$" + (n / 1e9).toFixed(1) + " billion" : "$" + (n / 1e6).toFixed(1) + " million";
  const back = s => "$" + fmt0(Math.round(-s.net_per_extra_home / 100) * 100);
  const sim = Z.simulation || {}, runs = fmt0(sim.runs || 10000), fn = sim.fee_net_per_unit || {}, checks = sim.supply_checks || [];
  const feeMid = feeNetMiddle(Z, R.fee), fee = Z.fee || {}, cut = fee.benchmark * fee.cut;
  const group = leadGroup(R, ["fee", "mid", "adu"]);
  const tie = group.length === 2 && group.includes("fee") && group.includes("mid");
  const fewADUs = R.adu.central < 0.25 * Math.min(R.fee.central, R.mid.central);
  const payers = ["mid", "adu"].filter(x => R[x].net_per_extra_home < 0);
  const published = checks.filter(c => c.reference), measured = checks.find(c => c.reference == null && c.label === "measured");
  const overtakes = checks.filter(c => c.added.p50 > R.mid.central).map(c => c.value);
  const Ab = (A && A.baseline) || {}, Achecks = Ab.checks || [], record = Ab.record, total = Ab.total || {};
  const ratio = c => c.actual / c.forecast;
  const close = Achecks.filter(c => c.forecast > 0 && Math.abs(ratio(c) - 1) <= 0.15).length;
  const low = Achecks.filter(c => ratio(c) > 1.15), high = Achecks.filter(c => ratio(c) < 0.85);
  const span = list => list.length > 1 ? `${list[0].origin} to ${list[list.length - 1].origin}` : list.length ? `${list[0].origin}` : "";
  const counties = Object.values(Z.counties), paying = counties.filter(c => c.mid_room != null && c.mid_room >= 0);
  const duplexBest = paying.length && paying.every(c => c.mid_best_size === 2);
  const names = kind => counties.filter(c => c[kind + "_room"] != null && c[kind + "_room"] >= 0).map(c => c.name.replace(" County", "")).sort();
  const list = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a.join("");
  const mid = paysIn(Z, "mid"), adu = paysIn(Z, "adu");
  const mc = Z.counties["04013"] || {}, two = (mc.sizes || {})["2"], three = (mc.sizes || {})["3"];
  const left = c => c ? c.value - c.land - c.construction - c["soft costs"] : null;
  const SENS = {fee: "fee cut", mid: "2-6", adu: "ADU"};
  const top = x => (Z.sensitivity || []).filter(r => r.scenario === SENS[x]).map(r => ({...r, lo: Math.min(r.low, r.high), hi: Math.max(r.low, r.high)})).sort((a, b) => (b.hi - b.lo) - (a.hi - a.lo))[0];
  const inputName = r => r ? r.input.replace(/ \(.*$/, "") : "";
  const driver = x => sim.drivers && sim.drivers[x] && sim.drivers[x][0] ? sim.drivers[x][0][0] : "";
  const scale = spendingScale(Z, feeMid, "Arizona", true);

  // A figure from the notebooks, at the article's width, with its number and the notebook that draws it.
  let figN = 0;
  const fig = (file, alt, caption) => `<figure class="r2-afig"><img src="figures/${file}.svg" alt="${esc(alt)}"><figcaption><b>Figure ${++figN}.</b> ${caption}</figcaption></figure>`;

  const answer = (tie ? "Allowing 2 to 6 homes on single-family lots and halving development fees would add about as many housing units as each other" : group.length === 1 ? `${{fee: "Halving development fees", mid: "Allowing 2 to 6 units per lot", adu: "Allowing an ADU on every lot"}[group[0]]} would add the most housing` : "No reform clearly adds the most housing")
    + (fewADUs ? ", far more than allowing an ADU on every lot" : "") + ".";

  el.innerHTML = `<div class="wrap">
  <article class="r2-article">
    <header class="r2-ahead">
      <div class="kicker">HousingCast research · Arizona, 2026-2030</div>
      <h1>Which housing reform delivers the most for Arizona?</h1>
      <p class="r2-standfirst">${answer} ${payers.length === 2 ? "But only the zoning reforms pay the public back: the fee cut gives its saving to every new home, most of which would be built anyway." : ""}</p>
      <p class="r2-byline">HousingCast team · model run ${esc(SITE.built)}, commit ${esc(SITE.commit || "")} · every number on this page is read from that run</p>
    </header>
    <nav class="r2-toc" aria-label="Contents">${R2_NAV.map(([id, l]) => `<a href="#research2/${id}">${l}</a>`).join("")}</nav>

    <section id="r2s-findings" class="r2-keybox">
      <h2>Key findings</h2>
      <ul>
        <li>Over 2026-2030, allowing 2 to 6 units on single-family lots would add about ${k(R.mid.central)} housing units, halving development fees about ${k(R.fee.central)}, and allowing an ADU on every lot about ${k(R.adu.central)}, against ${k(Z.baseline)} Arizona would permit anyway.</li>
        ${tie ? `<li>The first two cannot be ranked: their ranges overlap too much under the rule we set before seeing the results.</li>` : ""}
        <li>The fee cut costs cities about ${mil(feeMid)} in fees for each unit it adds. Each unit the zoning reforms add pays back ${back(R.mid)} (2 to 6 units) or ${back(R.adu)} (ADUs) in taxes and fees within five years.</li>
        <li>The zoning reforms work only where a typical project already pays for itself: for 2 to 6 units, ${mid.pays} of Arizona's ${mid.of} counties; for ADUs, ${adu.pays}.</li>
      </ul>
    </section>

    <section id="r2s-question">
      <h2>The question</h2>
      <p>Legislators are asked to pass housing reforms without a clear sense of what each one is worth. We ask what three of the reforms most often proposed would be worth in Arizona over the next five years, from two sides: for the legislator, how many more housing units the reform brings and what the public gives up or gets back for each; for the developer, whether the typical project pays for itself.</p>
      <p>The three reforms are the challenge's benchmark scenarios, applied to Arizona's current law: cutting development fees by half, from a ${thou(fee.benchmark)} benchmark; allowing 2 to 6 homes on single-family lots; and allowing an accessory dwelling unit (ADU) on every single-family lot. Arizona already passed versions of the last two in 2024 (HB 2720 and HB 2721), so each reform here is what it would add beyond the laws already on the books.</p>
    </section>

    <section id="r2s-method">
      <h2>How we estimate it</h2>
      <p>We start from what Arizona would permit anyway. Census building permits for every county since 2010 are projected five years ahead with the method that forecast best when tested on past years: about ${k(total.central || Z.baseline / 5)} housing units a year, with a typical year between ${k(total.low)} and ${k(total.high)}.</p>
      ${fig("r2_permits_baseline", "Arizona's housing units permitted each year since 2010, and the baseline to 2030 with its range", "Housing units permitted in Arizona each year, all building types, and the five-year baseline under current law with its 80% range (notebook 1).")}
      <p>For each county we then price a typical project: what a new unit is worth against what its land, construction and soft costs come to. Where the typical ADU or 2 to 6 unit building is worth more than it costs, the zoning reform adds units at the pace seen in places that made the same change; where it is not, at a much lower pace. A fee cut works differently: it lowers the cost of every new home, and building responds by how much a lower cost has raised permits across every U.S. county since 2012.</p>
      <p>None of these inputs is known exactly, so the model runs ${runs} times, drawing every uncertain input at once. Each result below is the middle of those runs, and each range holds the middle 80% of them.</p>
    </section>

    <section id="r2s-results">
      <h2>What we find</h2>
      <h3>How many units each reform adds</h3>
      <p>Allowing 2 to 6 units per lot would add about ${k(R.mid.central)} housing units over five years (80% range ${k(R.mid.low)} to ${k(R.mid.high)}). Halving development fees would add about ${k(R.fee.central)} (${k(R.fee.low)} to ${k(R.fee.high)}), and an ADU on every lot about ${k(R.adu.central)} (${k(R.adu.low)} to ${k(R.adu.high)}). Each is ${p1(Math.min(R.fee.central, R.mid.central, R.adu.central) / Z.baseline)} to ${p1(Math.max(R.fee.central, R.mid.central, R.adu.central) / Z.baseline)} of what Arizona would build anyway.</p>
      ${fig("r2_added_units", "Added units by reform, with 80% ranges", "Added housing units over five years by reform: the middle of the runs and the 80% range (notebook 12, sections 5 and 5a).")}
      ${tie ? `<p>We set a rule before seeing the results: a reform leads only if even its low estimate is above another reform's middle. Neither 2 to 6 units nor the fee cut clears that bar against the other, so they tie, though both clear it against ADUs. Across the runs, 2 to 6 units add the most in ${pct(R.mid.share_largest)} of them and the fee cut in ${pct(R.fee.share_largest)}.</p>` : ""}
      ${fewADUs ? `<p>ADUs add few because Arizona's 2024 ADU law already allows one on most lots in its larger cities, so a statewide reform newly reaches few lots, and the typical ADU pays for itself only where rents are high against building costs.</p>` : ""}

      <h3>What each added unit costs the public</h3>
      <p>The fee cut gives ${thou(cut)} to each of the ${k(Z.baseline)} units Arizona would permit over five years, and about 1 in ${Math.round(Z.baseline / R.fee.central)} of them is a unit it adds. Cities would forgo about ${big(R.fee.public_cost)} in fees. The added units pay some of it back, about ${big(paidBack(R.fee, Z))} in construction sales tax, property tax and the half of the fee still paid, which leaves about ${mil(feeMid)} forgone for each unit the cut adds (80% range ${thou(fn.p10)} to ${mil2(fn.p90)}; above $1 million in ${pct(sim.fee_net_over_1m)} of runs). Most of that money moves to builders, landowners and buyers rather than disappearing, but it is revenue cities would need to replace.${scale ? " " + scale : ""}</p>
      ${fig("r2_cost_per_added_unit", "City fees forgone or paid back per added unit, by reform", "City fees forgone per added unit, net of what the added units pay back within five years (notebooks 12 and 22).")}
      <p>The zoning reforms cost the public nothing directly, and their added units pay back: about ${big(paidBack(R.mid, Z))} within five years for 2 to 6 units, or ${back(R.mid)} per added unit, and ${big(paidBack(R.adu, Z))} for ADUs, or ${back(R.adu)} per added unit, from city fees, construction sales tax and property tax under Arizona's own rules.</p>

      <h3>Where the zoning reforms work</h3>
      <p>A zoning reform only makes a project legal; it adds units where the project also pays. A 2 to 6 unit building pays for itself in ${mid.text}: ${list(names("mid"))}. An ADU pays in ${adu.text}: ${list(names("adu")) || "none"}. In the rest of the state, new homes are worth too little over their cost for a small builder or a homeowner to come out ahead.</p>
      ${fig("r2_where_projects_pay", "Arizona counties where a 2-6 unit building and an ADU pay for themselves", "Arizona counties where the typical project's value covers its land, construction and soft costs, before fees (notebook 12, section 4).")}

      <h3>Why duplexes, and not triplexes</h3>
      ${two && three ? `<p>Even where a 2 to 6 unit building pays, the size that pays is the duplex. In Maricopa County a duplex leaves about ${usd(left(two))} a unit after land, construction and soft costs; a triplex falls ${usd(-left(three))} short. Construction per unit jumps from ${thou(two.construction)} to ${thou(three.construction)}, because buildings of three or more units usually fall under the commercial building code, while value per unit falls from ${thou(two.value)} to ${thou(three.value)}. Sharing the lot saves little where land is cheap.</p>` : ""}
      ${fig("r2_pro_forma_maricopa", "The pro forma per housing unit for each building size in Maricopa", "Maricopa County, per housing unit: value against land, construction and soft costs, before fees, for each building size (notebook 12, sections 4 and 4b).")}
      <p>${duplexBest ? "The same holds in every county where 2 to 6 units pay. " : ""}Arizona's middle-housing law bars the commercial-code requirement in its larger cities from 2026; removing that cost jump brings a triplex close to paying, but the duplex stays the best size (notebook 24).</p>

      <h3>What the fee cut's result rests on</h3>
      <p>The fee cut's result rests most on how strongly building responds to a lower cost. We measure that response from every U.S. county's permits and builder margins: ${measured ? measured.value.toFixed(2) : "n/a"}, meaning a 1% higher margin brings that many percent more units permitted. ${published.length ? `Published estimates for Phoenix run higher (${list(published.map(c => `${esc(c.label.split(",")[0])}, ${c.value.toFixed(2)}`))}), but they describe how the housing stock responds over years, not yearly permits. At those values the fee cut would add ${list(published.map(c => k(c.added.p50)))} units, at ${list(published.map(c => thou(c.net_per_unit.p50)))} per added unit.` : ""} ${overtakes.length ? `From a response of ${overtakes[0].toFixed(2)} upward, the fee cut would add more than 2 to 6 units, so the answer to which reform adds the most turns on this one input.` : ""}</p>
      ${fig("r2_fee_cut_supply_response", "The fee cut's added units and cost per added unit at each supply response", "The fee cut with the supply response held at each value and every other input drawn: added units (left) and city fees forgone per added unit (right) (notebook 12, section 6a; notebook 21).")}
    </section>

    <section id="r2s-trust">
      <h2>How much to trust it</h2>
      <p>Three checks bear on the results: whether the baseline forecasts well, whether the uptake rates predict reforms they were not built from, and which inputs the results rest on.</p>
      <h3>The baseline</h3>
      <p>Standing in each year from ${Achecks.length ? Achecks[0].origin : ""} to ${Achecks.length ? Achecks[Achecks.length - 1].origin : ""}, we forecast the next five years with today's method using only what was known then. The forecast came within 15% of what was permitted in ${close} of ${Achecks.length} years. It missed the turning points: ${low.length ? `forecasts made in ${span(low)} came in well under what was built as building recovered from the crash` : ""}${low.length && high.length ? ", and " : ""}${high.length ? `forecasts made in ${span(high)} ran high as building slowed after 2021` : ""}. Arizona's trend now points down, so a recovery would be missed again; the range around the baseline is built from misses of that size${record ? `, and its top stays below Arizona's ${record.year} record of ${fmt0(record.homes)} units` : ""}.</p>
      ${fig("r2_baseline_backtest", "Each past five-year forecast against what Arizona permitted", "Each five-year forecast of the baseline, made with today's method, against what Arizona permitted (notebook 1).")}
      <h3>The uptake rates</h3>
      <p>How quickly owners build ADUs and small buildings once they are allowed comes from a handful of past reforms: Mesa and Tempe, California, Seattle, Minneapolis and Portland. To test the rates, we left out each of Portland, Minneapolis, California and Seattle in turn, rebuilt the rate from the others, and compared the prediction with what that place permitted, under a pass mark set before the run. Portland, which counts ADUs and middle housing together, was the clearest miss.</p>
      ${fig("r2_leave_one_out", "Each past reform's predicted uptake against what it permitted", "Each past reform left out in turn and predicted from the others; the shaded band is within a factor of two (notebook 20).")}
      ${(() => { const BT = blindTest(); return BT ? `<h3>A blind test</h3>
      <p>A stronger test: we predicted Scottsdale's 2025 ADU and guest-house permits, the first year Arizona's ADU law covered the city, and committed the prediction and the rule for judging it before anyone counted them. The person counting had not seen the prediction. ${BT.result} ${BT.meaning}</p>
      ${BT.figure(`<b>${esc(BT.verdict)}.</b> Scottsdale's permits added in 2025 against the range predicted in advance and the 2022-2024 years' own swings (notebook 25).`)}` : `<p>A stronger test is under way in Scottsdale; its result will be reported here whichever way it comes out.</p>`; })()}
      <h3>What the results rest on</h3>
      <p>Moving one input at a time across its range, with every other input central${top("mid") ? `, 2 to 6 units move most with the ${inputName(top("mid"))} (from ${k(top("mid").lo)} to ${k(top("mid").hi)} units)` : ""}${top("fee") ? `, the fee cut with the ${inputName(top("fee"))} (${k(top("fee").lo)} to ${k(top("fee").hi)})` : ""}${top("adu") ? `, and ADUs with the ${inputName(top("adu"))} (${k(top("adu").lo)} to ${k(top("adu").hi)})` : ""}. With every input varying together across the runs, the input that moves each result most is ${driver("mid")} for 2 to 6 units, ${driver("fee")} for the fee cut, and ${driver("adu")} for ADUs. These are where better evidence would narrow the ranges most.</p>
    </section>

    <section id="r2s-limits"><h2>What it cannot tell you</h2><div id="r2-slot-limits"></div></section>

    <section id="r2s-meaning">
      <h2>What it means for Arizona</h2>
      <p>For the legislator, the two zoning reforms are inexpensive and pay back, but they add units only where projects already pay for themselves, which today means mostly duplexes in the Phoenix area and a few other counties. The fee cut adds units wherever homes are built, at a high price per added unit, because every new home receives it. A reform that lowered the cost of building three or more units, not only allowed them, would reach further than either.</p>
      <p>For the developer, a duplex on a newly allowed lot pays in the counties that hold most of Arizona's building, and an ADU pays mainly in Maricopa. ${duplexBest ? "Wherever a small building pays, the duplex is the size that pays best at today's costs." : ""}</p>
    </section>

    <section id="r2s-appendix" class="r2-appendix">
      <h2>Appendix</h2>
      <h3 id="r2-app-scenarios">A. The challenge's scenarios</h3>
      ${scenarioAppendix()}
      <div id="r2-slot-how"></div>
      <div id="r2-slot-conf"></div>
      <h3 id="r2-app-notebooks">D. The analyses behind these findings</h3>
      <p>Every assumption is measured, chosen or tested in a notebook that calls the model's code, asks one question and ends with findings. Anyone can rerun them from the downloaded data.</p>
      ${appendixNotebooks()}
      <h3 id="r2-app-sources">F. Every source</h3>
      <p>The state laws, city fee documents, data and research behind the model; the same lists as the Simulator's "Show all sources".</p>
      <div id="r2-srcapp"></div>
      <h3 id="r2-app-inputs">G. Every model input</h3>
      ${appendixInputs("The ones that move Arizona's results are named under How much to trust it.")}
      <h3>G. Version</h3><p>Rebuilt with the model: ${esc(SITE.built)}, commit ${esc(SITE.commit || "")}.</p>
    </section>
  </article>
  <div id="r2-holder" hidden></div>
</div>`;

  // Appendices A and B and the limitations come from the same code as Home and Research (results.js).
  const holder = document.getElementById("r2-holder");
  drawResults(holder, "r2", ["04"]);
  const how = document.getElementById("r2-how"), conf = document.getElementById("r2-conf"), lim = document.getElementById("r2-limits");
  if(how){ document.getElementById("r2-slot-how").appendChild(how); const h = how.querySelector("h2"); if(h) h.outerHTML = `<h3 id="r2-app-how">B. How each number is calculated</h3>`; }
  if(conf){ document.getElementById("r2-slot-conf").appendChild(conf); const h = conf.querySelector("h2"); if(h) h.outerHTML = `<h3 id="r2-app-conf">C. Outliers and data problems, and how they are handled</h3>`; }
  if(lim){ const h = lim.querySelector("h2"); if(h) h.remove(); document.getElementById("r2-slot-limits").appendChild(lim); }
  holder.remove();
  drawSourcesAppendix("az", false, "r2-srcapp");
};
RENDER.research2_sub = function(sub){
  const id = R2_ALIASES[sub] || sub;
  if(!id) return;
  setTimeout(()=>{ const e = document.getElementById(id); if(e) e.scrollIntoView({block:"start"}); }, 40);
};
