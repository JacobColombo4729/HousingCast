"use strict";
/** @file Draw the Research 2 tab: the study for Arizona as an extended version of Home's Results.

   It follows Home's Results flow (the three reforms, where projects pay, does it pencil, the duplex-to-triplex
   jump, what moves the results, the assumptions) with the same interactive pieces, drawn by drawResults()
   (results.js), and adds the notebooks' figures (figures/*.svg, saved whenever the notebooks run) where they carry
   the reasoning. It ends with the paper's appendices A, B, C, E, F and G, built by the same code as the Research
   tab (results.js, research.js), so the two cannot drift apart. Every number in the words is read from the model's
   output; nothing is typed. Why it matters: it may replace the Research tab, so it must stand on its own. */

const R2_NAV = [["r2s-reforms","The three reforms"],["r2s-where","Where projects pay"],["r2s-pencil","Does it pencil?"],
  ["r2s-jump","Duplexes, not triplexes"],["r2s-moves","What moves the results"],["r2s-baseline","Is the baseline right?"],
  ["r2s-uptake","Do the uptake rates hold?"],["r2s-limits","Assumptions and limits"],["r2s-appendix","Appendix"]];
// The addresses the rest of the site uses for the paper's parts (#research/how and others) work here too.
const R2_ALIASES = {results: "r2s-reforms", how: "r2-app-how", outliers: "r2-app-conf", findings: "r2-app-notebooks",
  "app-notebooks": "r2-app-notebooks", sources: "r2-app-sources", "app-sources": "r2-app-sources", "app-inputs": "r2-app-inputs"};

RENDER.research2 = function(){
  const S = window.SCENARIOS, Z = S && S.states["04"], A = window.STATE_DATA && window.STATE_DATA["04"];
  const R = Z ? Object.fromEntries(Z.scenarios.map(s=>[s.key,s])) : {};
  const el = document.getElementById("tab-research2");
  if (!Z || !R.fee || !R.mid || !R.adu) { el.innerHTML = `<div class="wrap"><section class="hero"><h1>Research 2</h1><p class="dek">The results need the model's output (data/scenarios.js); rebuild with scripts/rebuild.sh.</p></section></div>`; return; }
  const k = x => fmt0(r50(x)), pct = x => Math.round(x*100) + "%";
  const mil = v => "$" + (v/1e6).toFixed(1) + " million", mil2 = v => "$" + (v/1e6).toFixed(2) + " million";
  const thou = v => "$" + fmt0(Math.round(v/1000)*1000), usd = v => (v < 0 ? "−$" : "$") + fmt0(Math.round(Math.abs(v)/100)*100);
  const big = n => n >= 1e9 ? "$" + (n/1e9).toFixed(1) + " billion" : "$" + (n/1e6).toFixed(1) + " million";
  const back = s => "$" + fmt0(Math.round(-s.net_per_extra_home/100)*100);
  const NAME = {fee:"Fee cut by half", mid:"2 to 6 units per lot", adu:"ADU on every lot"};
  const sim = Z.simulation || {}, checks = sim.supply_checks || [], fn = sim.fee_net_per_unit || {}, feeMid = feeNetMiddle(Z, R.fee);
  const fee = Z.fee || {}, cut = fee.benchmark * fee.cut;
  // A figure from the notebooks, shown as saved, with the notebook that draws it.
  const fig = (file, alt, nb) => `<figure class="r2-fig"><img src="figures/${file}.svg" alt="${esc(alt)}"><figcaption class="foot">Drawn in ${nb}.</figcaption></figure>`;
  // One finding: its title, the figure at a readable width, then what it shows and why, and its numbers behind a
  // toggle for readers who want them. Two columns only where the piece is narrow (the map, the sensitivity bars).
  const panel = (figure, title, points, numbers) => `<div class="r2-block"><h3>${title}</h3>${figure}
    <ul class="r2-points">${points.filter(Boolean).map(p => `<li>${p}</li>`).join("")}</ul>${numbers || ""}</div>`;
  const table = (caption, head, rows, note) => `<details class="r2-numbers"><summary>${caption}</summary><div class="tablewrap"><table class="r2-table"><thead><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ""}>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="n"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${note ? `<p class="foot" style="margin:4px 0 0">${note}</p>` : ""}</details>`;

  const group = leadGroup(R, ["fee","mid","adu"]);
  const tie = group.length === 2 && group.includes("fee") && group.includes("mid");
  const fewADUs = R.adu.central < 0.25 * Math.min(R.fee.central, R.mid.central);
  const payers = ["mid","adu"].filter(x => R[x].net_per_extra_home < 0);
  const answer = (tie ? "Allowing 2 to 6 units per lot and halving development fees add about as much housing as each other" : group.length === 1 ? `${NAME[group[0]]} adds the most housing` : "No reform clearly adds the most housing")
    + (fewADUs ? ", far more than ADUs." : ".") + (payers.length === 2 ? " Only the zoning reforms pay the public back." : "");
  const published = checks.filter(c => c.reference), measured = checks.find(c => c.reference == null && c.label === "measured");
  const overtakes = checks.filter(c => c.added.p50 > R.mid.central).map(c => c.value);
  const Ab = (A && A.baseline) || {}, Achecks = Ab.checks || [], record = Ab.record, total = Ab.total || {};
  const close = Achecks.filter(c => c.forecast > 0 && Math.abs(c.actual / c.forecast - 1) <= 0.15).length;
  const ratio = c => c.actual / c.forecast;
  const low = Achecks.filter(c => ratio(c) > 1.15), high = Achecks.filter(c => ratio(c) < 0.85);
  const span = list => list.length ? (list.length > 1 ? `${list[0].origin} to ${list[list.length-1].origin}` : `${list[0].origin}`) : "";
  const counties = Object.values(Z.counties), paying = counties.filter(c => c.mid_room != null && c.mid_room >= 0);
  const duplexBest = paying.length && paying.every(c => c.mid_best_size === 2);
  const names = kind => counties.filter(c => c[kind + "_room"] != null && c[kind + "_room"] >= 0).map(c => c.name.replace(" County", "")).sort().join(", ");
  const mid = paysIn(Z, "mid"), adu = paysIn(Z, "adu");
  const drivers = key => (sim.drivers && sim.drivers[key] || []).slice(0, 2).map(([n, r]) => `${n} (${r.toFixed(2)})`).join(", then ");
  const parts = s => [s.fees_paid > 0 && `city fees ${big(s.fees_paid)}`, s.construction_tax > 0 && `construction sales tax ${big(s.construction_tax)}`,
    s.property_tax > 0 && `property tax ${big(s.property_tax)}`].filter(Boolean).join(", ");
  const mc = Z.counties["04013"] || {}, sizes = mc.sizes || {};
  const per = c => c ? c.value - c.land - c.construction - c["soft costs"] : null;
  const scale = spendingScale(Z, feeMid, "Arizona", true);

  // --- The three reforms: added units, and what each costs the public ---
  const unitsPanel = panel(fig("r2_added_units", "Added units by reform, with 80% ranges", "notebook 12, sections 5 and 5a"),
    `How many units each reform adds: ${tie ? "2 to 6 units and the fee cut tie" : "see the table"}${fewADUs ? "; ADUs add few" : ""}`,
    [tie && `<b>The ranking.</b> Under the rule set before the results, a reform leads only if its low estimate is above the others' middles. Neither 2 to 6 units nor the fee cut clears that against the other, so they tie; both clear it against ADUs. Across the runs 2 to 6 units add the most in ${pct(R.mid.share_largest)}, the fee cut in ${pct(R.fee.share_largest)}.`,
     `<b>Why the zoning reforms add what they do.</b> They add units only where the typical project pays for itself: a 2 to 6 unit building in ${mid.pays} of ${mid.of} counties, which hold most of the lots it newly allows; an ADU in ${adu.pays}.`,
     fewADUs && `<b>Why ADUs add few.</b> State law (HB 2720) already allows an ADU on most lots in Arizona's larger cities, so the reform newly reaches few lots, and the typical ADU pays for itself only where rents are high against building costs.`,
     `<b>Why the fee cut adds what it does.</b> It lowers the cost of every new unit by ${usd(cut)}, and building responds: by the measured supply response, about ${(R.fee.central / Z.baseline * 100).toFixed(1)}% more units than under current law.`,
     `<b>What moves each range most</b> (rank correlation across the runs): the fee cut, ${drivers("fee")}; 2 to 6 units, ${drivers("mid")}; ADUs, ${drivers("adu")}.`,
     `<b>In proportion.</b> Each reform adds ${(Math.min(...["fee","mid","adu"].map(x => R[x].central)) / Z.baseline * 100).toFixed(1)}% to ${(Math.max(...["fee","mid","adu"].map(x => R[x].central)) / Z.baseline * 100).toFixed(1)}% to what Arizona builds anyway.`],
    table("The figure's numbers, 2026-2030", ["Reform", "Added units", "80% range", "Of the baseline", "Adds the most in"],
          ["mid","fee","adu"].map(x => [NAME[x], k(R[x].central), `${k(R[x].low)} to ${k(R[x].high)}`, (R[x].central / Z.baseline * 100).toFixed(1) + "%", pct(R[x].share_largest || 0) + " of runs"]),
          `Baseline under current law: ${k(Z.baseline)} housing units over five years. Each figure is the middle of ${fmt0(sim.runs || 10000)} runs.`));
  const costPanel = panel(fig("r2_cost_per_added_unit", "City fees forgone or paid back per added unit, by reform", "notebooks 12 (sections 6 and 6a) and 22"),
    `What each added unit costs the public: about ${mil(feeMid)} for the fee cut; the zoning reforms pay back ${back(R.mid)} and ${back(R.adu)}`,
    [`<b>Why the fee cut costs so much per unit.</b> It gives ${thou(cut)} to each of the ${k(Z.baseline)} units Arizona permits over five years under current law, and about 1 in ${Math.round(Z.baseline / R.fee.central)} is a unit it adds. Cities forgo about ${big(R.fee.public_cost)} in fees, a transfer that mostly moves to builders, landowners and buyers.`,
     `<b>What its added units pay back.</b> About ${big(paidBack(R.fee, Z))} within five years (${parts(R.fee)}, and the half of the fee still paid), about ${thou(paidBack(R.fee, Z) / R.fee.central)} per added unit.`,
     `<b>How sure.</b> Across the runs the 80% range is ${thou(fn.p10)} to ${mil2(fn.p90)}, above $1 million in ${pct(sim.fee_net_over_1m)} of runs. It does not depend on the fee level: halving a smaller fee adds proportionally fewer units.`,
     `<b>The zoning reforms pay the public back.</b> 2 to 6 units: about ${big(paidBack(R.mid, Z))} within five years (${parts(R.mid)}). ADUs: about ${big(paidBack(R.adu, Z))} (${parts(R.adu)}). Neither costs the public directly.`,
     `<b>What would change it.</b> The fee cut's figure rests most on how strongly building responds to cost${published.length ? `: at published estimates for Phoenix it falls to ${published.map(c => thou(c.net_per_unit.p50)).sort().join(" to ")} per added unit (What moves the results)` : ""}. Every figure is gross of the services new housing needs.`,
     scale && `<b>For scale.</b> ${scale.replace(/^For scale, /, "").replace(/^./, c => c.toUpperCase())}`],
    table("The figure's numbers, over five years", ["Reform", "Added units", "Fees forgone", "Paid back", "Net per added unit"],
          ["fee","mid","adu"].map(x => { const s = R[x], net = x === "fee" ? feeMid : s.net_per_extra_home;
            return [NAME[x], k(s.central), s.public_cost > 0 ? big(s.public_cost) : "none", big(paidBack(s, Z)), net > 0 ? thou(net) + " forgone" : back(s) + " back"]; }),
          `Paid back: construction sales tax, property tax and city fees the added units pay within five years, by Arizona's rules; for the fee cut, the half of the fee still paid. Fees forgone: at the challenge's ${thou(fee.benchmark)} benchmark, an upper bound. The fee cut's net is the middle of the runs.`));

  // --- Duplexes, not triplexes: Maricopa size by size ---
  const sizeRows = [["One house", mc.house], ["ADU", mc.adu]].concat(["2","3","4","5","6"].map(n => [`${n} units`, sizes[n]])).filter(([, c]) => c);
  const jumpPanel = panel(fig("r2_pro_forma_maricopa", "The pro forma per housing unit for each building size in Maricopa", "notebook 12, sections 4 and 4b"),
    `In Maricopa a duplex leaves ${usd(per(sizes["2"]))} a unit; a triplex falls ${usd(-per(sizes["3"]))} short`,
    [sizes["2"] && sizes["3"] && `<b>Construction jumps at three units.</b> From ${thou(sizes["2"].construction)} to ${thou(sizes["3"].construction)} a unit (${Math.round((sizes["3"].construction / sizes["2"].construction - 1) * 100)}%): buildings of three or more units usually fall under the commercial building code.`,
     sizes["2"] && sizes["3"] && `<b>Value per unit falls.</b> From ${thou(sizes["2"].value)} to ${thou(sizes["3"].value)}: units in bigger buildings are smaller and lenders value them lower. Sharing the lot saves little, because land here is cheap.`,
     duplexBest && `<b>Across Arizona.</b> In every county where a 2 to 6 unit building pays (${names("mid")}), the duplex is the size that pays best, so the reform's result is mostly duplexes.`,
     `<b>What would change it.</b> Removing the building code's cost jump, as Arizona's middle-housing law does for cities over 75,000 from 2026, brings a triplex close to paying but leaves the duplex best (notebook 24; the panel above, "Without the commercial code's cost jump").`],
    table("Maricopa County, per housing unit, before fees", ["Size", "Value", "Land", "Construction", "Soft costs", "Left"],
          sizeRows.map(([n, c]) => [n, thou(c.value), thou(c.land), thou(c.construction), thou(c["soft costs"]), usd(per(c))]),
          "Left: value less land, construction and soft costs; positive means the project pays for itself before fees. 5 and 6 units continue the trend across 2 to 4."));

  // --- What moves the results: the supply response ---
  const supplyPanel = panel(fig("r2_fee_cut_supply_response", "The fee cut's added units and cost per added unit at each supply response", "notebook 12, section 6a; notebook 21"),
    `The fee cut's result rests on how strongly building responds to cost`,
    [measured && `<b>Our measured response.</b> ${measured.value.toFixed(2)}: a 1% higher margin brings ${measured.value.toFixed(2)}% more units permitted, fitted from every U.S. county's permits and builder margins (notebook 21). Held there, the fee cut adds about ${k(measured.added.p50)} units at ${mil(measured.net_per_unit.p50)} per added unit.`,
     published.length && `<b>Published estimates for Phoenix</b> describe how the housing stock responds over years rather than yearly permits: ${published.map(c => `${esc(c.label)}, ${c.value.toFixed(2)}`).join("; ")}. At those the fee cut adds ${published.map(c => k(c.added.p50)).join(" or ")} units at ${published.map(c => thou(c.net_per_unit.p50)).join(" or ")} per added unit.`,
     overtakes.length && `<b>When the ranking changes.</b> From a response of ${overtakes[0].toFixed(2)} up, the fee cut's middle passes 2 to 6 units' ${k(R.mid.central)}, so the answer to "which adds the most" depends on this one input.`,
     `<b>Why we use the measured value.</b> It is fitted on the same yearly permits the model forecasts; the published values measure a slower, longer response. Both are shown so a reader can take either.`],
    table("The figure's numbers: the fee cut at each supply response", ["Supply response", "Value", "Added units", "Net per added unit"],
          checks.map(c => [esc(c.label), c.value.toFixed(2), `${k(c.added.p50)} (${k(c.added.p10)} to ${k(c.added.p90)})`, thou(c.net_per_unit.p50)]),
          "Each row holds the supply response at that value and draws every other input; middle and 80% range of the runs."));

  // --- Is the baseline right? ---
  const baselinePanel = panel(fig("r2_permits_baseline", "Arizona's permits and the baseline with its range", "notebook 1"),
    `About ${k(total.central || Z.baseline / 5)} housing units a year under current law, 2026-2030`,
    [`<b>The method.</b> Each county's growth over its last five years, carried forward but fading by a fifth each year and capped at 15% a year. On Arizona's own counties it missed least of five methods tested on forecasts made 2009-2020 (notebook 1).`,
     total.low && `<b>The range.</b> A typical year ${k(total.low)} to ${k(total.high)}, from how far past five-year forecasts of every state's total missed, using forecasts made since 2013.`,
     record && `<b>Against the record.</b> Arizona's record is ${fmt0(record.homes)} units in ${record.year}; ${total.high < record.homes ? "the range's top stays below it" : "the range's top is above it"}.`,
     `<b>Each reform is added to this.</b> A higher or lower baseline moves the fee cut's added units in proportion; the zoning reforms depend on lots, not the baseline.`]);
  const backtestPanel = panel(fig("r2_baseline_backtest", "Each past five-year forecast against what Arizona permitted", "notebook 1"),
    `Within 15% in ${close} of ${Achecks.length} past years; it misses turning points`,
    [`<b>How it was tested.</b> Standing in each year from ${Achecks.length ? Achecks[0].origin : ""} to ${Achecks.length ? Achecks[Achecks.length-1].origin : ""}, the method used today forecast the next five years from what was known then, and the forecast is compared with what was permitted.`,
     low.length && `<b>Too low after the crash.</b> Forecasts made in ${span(low)} came in well under what was built: the trend pointed down just as building recovered.`,
     high.length && `<b>Too high at the peak.</b> Forecasts made in ${span(high)} ran above what was built, as building slowed after 2021.`,
     `<b>What it means here.</b> Arizona's trend now points down, so a recovery in 2026-2030 would be missed again; the range is built to cover misses of that size.`],
    table("Forecasts against what was permitted, five years each", ["Made in", "Forecast", "Permitted", "Permitted ÷ forecast"],
          Achecks.map(c => [c.origin, fmt0(c.forecast), fmt0(c.actual), ratio(c).toFixed(2)])));

  // --- Do the uptake rates hold? ---
  const uptakePanel = panel(fig("r2_leave_one_out", "Each past reform's predicted uptake against what it permitted", "notebook 20"),
    `Rebuilt without each past reform, the uptake rates predict it within a factor of two in most cases`,
    [`<b>Why it matters.</b> How fast owners build ADUs and small buildings once allowed comes from a few past reforms: Mesa and Tempe, California, Seattle, Minneapolis and Portland. These rates drive the zoning reforms' results.`,
     `<b>The test.</b> Each of Portland, Minneapolis, California and Seattle was left out in turn, the rate rebuilt from the others, and the prediction compared with what that place permitted. The pass mark, set before the run, was three of four within a factor of two and inside the rebuilt range.`,
     `<b>The miss.</b> Portland, which counts ADUs and middle housing together, ran well above a pool built mostly from ADUs alone.`,
     `<b>Next: a blind test.</b> Scottsdale's 2025 ADU and guest-house permits were predicted and the rule committed before anyone counted them. Its 2022-2024 counts are in; the 2025 count, and the result, follow here.`]);

  el.innerHTML = `<div class="wrap">
  <section class="hero hp-hero" style="padding-bottom:10px">
    <div class="kicker">Research 2 · Arizona, 2026-2030</div>
    <h1>Which housing reform delivers the most for Arizona?</h1>
    <p class="dek">${answer} Our findings in full: what each reform adds, what it costs the public, where it works, and how we know.</p>
  </section>
  <nav class="paper-nav" id="r2-nav" aria-label="Sections of Research 2">${R2_NAV.map(([id,l])=>`<button data-go="${id}">${l}</button>`).join("")}</nav>
  <div id="r2-holder" hidden></div>

  <section id="r2s-reforms"><h2>The three reforms</h2><div id="r2-slot-cards"></div>${unitsPanel}${costPanel}</section>
  <section id="r2s-where"><h2>Where the typical project pays for itself</h2>
    <div class="r2-panel"><div id="r2-slot-map"></div><div class="r2-detail"><h3>Where a 2 to 6 unit building pays for itself, and where an ADU does</h3><ul>
      <li><b>The test.</b> The typical project in each county: is what a new unit is worth more than its land, construction and soft costs, before fees? Where it is, the reform adds units at the central uptake rate; where not, at the low rate.</li>
      <li><b>2 to 6 units.</b> ${mid.text}: ${names("mid")}.</li>
      <li><b>ADUs.</b> ${adu.text}: ${names("adu") || "none"}.</li>
      <li><b>Why the map looks this way.</b> Where homes are worth far more than they cost to build, as in the Phoenix area, a duplex pays; in rural counties new homes are worth little more than their cost. An ADU pays where rents are high against building costs.</li>
      </ul></div></div>
  </section>
  <section id="r2s-pencil"><div id="r2-slot-pencil"></div></section>
  <section id="r2s-jump"><div id="r2-slot-jump"></div>${jumpPanel}</section>
  <section id="r2s-moves"><h2>What moves the results</h2>
    <div class="r2-panel"><div id="r2-slot-sens"></div><div class="r2-detail"><h3>One input at a time, and all at once</h3><ul>
      <li><b>One at a time</b> (the bars): each input moved from its low to its high value, the rest central (notebook 12, section 7).</li>
      <li><b>All at once</b> (rank correlation across the ${fmt0(sim.runs || 10000)} runs): the fee cut moves most with ${drivers("fee")}; 2 to 6 units with ${drivers("mid")}; ADUs with ${drivers("adu")}.</li>
      <li><b>Where new evidence would help most.</b> The uptake rates set both zoning reforms' ranges; the share of the fee cut land prices absorb and the supply response set the fee cut's.</li></ul></div></div>
    ${supplyPanel}
  </section>
  <section id="r2s-baseline"><h2>Is the baseline right?</h2>${baselinePanel}${backtestPanel}</section>
  <section id="r2s-uptake"><h2>Do the uptake rates hold?</h2>${uptakePanel}</section>
  <section id="r2s-limits"><div id="r2-slot-limits"></div></section>

  <section id="r2s-appendix"><h2>Appendix</h2>
    <div id="r2-slot-how"></div>
    <div id="r2-slot-conf"></div>
    <h3 id="r2-app-notebooks">C. The analyses behind these findings</h3>
    <p>Every assumption is measured, chosen or tested in a notebook that calls the model's code, asks one question and ends with findings. Anyone can rerun them from the downloaded data.</p>
    ${appendixNotebooks()}
    <h3 id="r2-app-sources">E. Every source</h3>
    <p>The state laws, city fee documents, data and research behind the model; the same lists as the Simulator's "Show all sources".</p>
    <div id="r2-srcapp"></div>
    <h3 id="r2-app-inputs">F. Every model input</h3>
    ${appendixInputs("The ones that move Arizona's results are under What moves the results.")}
    <h3>G. Version</h3><p>Rebuilt with the model: ${esc(SITE.built)}, commit ${esc(SITE.commit||"")}.</p>
  </section>
</div>`;

  // Home's Results pieces, drawn once and moved into place.
  const holder = document.getElementById("r2-holder");
  drawResults(holder, "r2", ["04"]);
  const secs = Array.from(holder.children);   // 0 cards, 1 map + sensitivity, 2 pencil, 3 jump, then how, limits, outliers
  const put = (node, slot, dropHeading) => { if(!node) return; if(dropHeading){ const h = node.querySelector("h2"); if(h) h.remove(); } document.getElementById(slot).appendChild(node); };
  const cards = secs[0]; if(cards){ cards.querySelector("h2").remove(); }
  put(cards, "r2-slot-cards");
  const [mapCol, sensCol] = secs[1] ? secs[1].querySelectorAll(":scope > .grid > div") : [];
  if(mapCol){ const note = mapCol.querySelector(`#r2-mapnote`); put(mapCol, "r2-slot-map", true); if(note) note.remove(); }
  put(sensCol, "r2-slot-sens", true);
  put(secs[2], "r2-slot-pencil");
  put(secs[3], "r2-slot-jump");
  const how = document.getElementById("r2-how"), conf = document.getElementById("r2-conf"), lim = document.getElementById("r2-limits");
  if(how){ document.getElementById("r2-slot-how").appendChild(how); const h = how.querySelector("h2"); if(h) h.outerHTML = `<h3 id="r2-app-how">A. How each number is calculated</h3>`; }
  if(conf){ document.getElementById("r2-slot-conf").appendChild(conf); const h = conf.querySelector("h2"); if(h) h.outerHTML = `<h3 id="r2-app-conf">B. Outliers and data problems, and how they are handled</h3>`; }
  if(lim) document.getElementById("r2-slot-limits").appendChild(lim);
  holder.remove();
  drawSourcesAppendix("az", false, "r2-srcapp");
  document.querySelectorAll("#r2-nav [data-go]").forEach(b => b.onclick = () => { location.hash = "research2/" + b.dataset.go; });
};
RENDER.research2_sub = function(sub){
  const id = R2_ALIASES[sub] || sub;
  if(!id) return;
  setTimeout(()=>{ const e = document.getElementById(id); if(e) e.scrollIntoView({block:"start"}); }, 40);
};
