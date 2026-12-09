"use strict";
/** @file Draw the Research 2 tab: a short, figure-led version of the study for Arizona.

   Each section leads with one or two figures drawn in the notebooks (figures/*.svg, saved by notebook 12's
   section 8 whenever the notebooks run) and a short paragraph around them. Every number in the text is read from
   the model's output (window.SCENARIOS), so the words and the figures come from the same run; nothing is typed.
   The full paper stays on the Research tab. Why it matters: a judge can see the answer in four pictures. */

const R2_NAV = [["r2-question","1 Question"],["r2-data","2 Data"],["r2-method","3 Method"],["r2-results","4 Results"],
  ["r2-validation","5 Validation"],["r2-meaning","6 What it means"]];

RENDER.research2 = function(){
  document.getElementById("tab-research2").innerHTML = `<div class="wrap paper-wrap">
  <nav class="paper-nav" id="r2-nav" aria-label="Sections of Research 2">${R2_NAV.map(([id,l])=>`<button data-go="${id}">${l}</button>`).join("")}</nav>
  <article class="paper" id="r2-paper"></article></div>`;
  buildResearch2();
  document.querySelectorAll("#r2-nav [data-go]").forEach(b=>b.onclick=()=>{ location.hash = "research2/"+b.dataset.go; });
};
RENDER.research2_sub = function(sub){
  if(!sub) return;
  setTimeout(()=>{ const e=document.getElementById(sub); if(e) e.scrollIntoView({block:"start"}); },40);
};

function buildResearch2(){
  const S = window.SCENARIOS, Z = S && S.states["04"];
  const R = Z ? Object.fromEntries(Z.scenarios.map(s=>[s.key,s])) : {};
  const k = x => fmt0(r50(x)), pct = x => Math.round(x*100) + "%";
  const money = n => "$" + fmt0(Math.abs(n));
  const mil = v => "$" + (v/1e6).toFixed(2) + " million";
  const thou = v => "$" + fmt0(Math.round(v/1000)*1000);
  const status = s => `<span class="sec-status st-${s}">${{done:"Drafted",part:"Partly drafted",todo:"Placeholder"}[s]}</span>`;
  // A figure from the notebooks, shown as saved; its caption names the notebook that draws it.
  const fig = (n, file, alt, caption) => `<figure class="fig r2-fig"><img src="figures/${file}.svg" alt="${esc(alt)}" loading="lazy">
    <figcaption><b>Figure ${n}.</b> ${caption}</figcaption></figure>`;
  const planned = what => `<div class="ph"><div class="ph-h"><span class="ph-tag">To come</span> ${what}</div></div>`;

  let results = planned("The results need the model's output (data/scenarios.js); rebuild with scripts/rebuild.sh.");
  if (Z && R.fee && R.mid && R.adu) {
    const sim = Z.simulation || {}, fn = sim.fee_net_per_unit, checks = sim.supply_checks || [];
    const group = leadGroup(R, ["fee","mid","adu"]);
    const LC = {fee:"the fee cut", mid:"2 to 6 units per lot", adu:"an ADU on every lot"};
    const lead = group.length === 1 ? `${LC[group[0]]} is the clear leader: its low estimate is above the others' middles.`
      : group.length === 2 ? `${LC[group[0]]} and ${LC[group[1]]} tie for the lead: their ranges overlap too much to rank them, though both are clearly ahead of ${LC[["fee","mid","adu"].find(x=>!group.includes(x))]}.`
      : "no reform is a clear leader: every range overlaps another's middle.";
    const mid = paysIn(Z, "mid"), adu = paysIn(Z, "adu");
    const payNames = kind => Object.values(Z.counties).filter(c => c[kind + "_room"] != null && c[kind + "_room"] >= 0).map(c => c.name.replace(" County", "")).sort();
    const measured = checks.find(c => c.reference == null && /^measured$/.test(c.label));
    const published = checks.filter(c => c.reference);
    const overtakes = checks.filter(c => c.added.p50 > R.mid.central).map(c => c.value);
    results = `
    <p>Each reform's result is the middle of ${fmt0(sim.runs || 10000)} runs of the model, every uncertain input drawn at once, with the range that holds the middle 80% of runs. The baseline is ${k(Z.baseline)} housing units permitted in Arizona over 2026-2030 under current law.</p>

    <h3>4.1 How many units each reform adds</h3>
    ${fig("4.1", "r2_added_units", "Added units by reform, with 80% ranges", `Added housing units over five years, by reform: middle and 80% range of the runs (notebook 12, sections 5 and 5a).`)}
    <p>Allowing 2 to 6 units per lot adds about <b>${k(R.mid.central)}</b> housing units (80% range ${k(R.mid.low)} to ${k(R.mid.high)}), halving development fees about <b>${k(R.fee.central)}</b> (${k(R.fee.low)} to ${k(R.fee.high)}) and an ADU on every lot about <b>${k(R.adu.central)}</b> (${k(R.adu.low)} to ${k(R.adu.high)}). Under the ranking rule set before the results, ${lead} Across the runs, 2 to 6 units add the most in ${pct(R.mid.share_largest)} and the fee cut in ${pct(R.fee.share_largest)}. ADUs add few because state law already allows an ADU on most lots.</p>

    <h3>4.2 What each added unit costs the public</h3>
    ${fig("4.2", "r2_cost_per_added_unit", "City fees forgone or paid back per added unit, by reform", `City fees forgone per added unit, net of the taxes and fees the added units pay back within five years (notebooks 12, sections 6 and 6a, and 22).`)}
    <p>The fee cut gives the cut to every unit permitted, about 1 in ${Math.round(Z.baseline / R.fee.central)} of which it adds, so cities forgo about <b>${mil(feeNetMiddle(Z, R.fee))}</b> of fees per added unit (80% range ${thou(fn.p10)} to ${mil(fn.p90)}), more than $1 million in ${pct(sim.fee_net_over_1m)} of runs. That money mostly moves to builders, landowners and buyers. The zoning reforms cost the public little and pay it back: about <b>${money(Math.round(-R.mid.net_per_extra_home/100)*100)}</b> per added unit for 2 to 6 units and <b>${money(Math.round(-R.adu.net_per_extra_home/100)*100)}</b> for ADUs, in construction sales tax, property tax and city fees.</p>

    <h3>4.3 Where the zoning reforms work</h3>
    ${fig("4.3", "r2_where_projects_pay", "Arizona counties where a 2-6 unit building and an ADU pay for themselves", `Arizona counties where the typical project's value covers its land, construction and soft costs, before fees (notebook 12, section 4).`)}
    <p>The zoning reforms add units only where the typical project pays for itself. A 2 to 6 unit building does in ${mid.text} (${payNames("mid").join(", ")}); an ADU does in ${adu.text} (${payNames("adu").join(", ")}). Everywhere else the new rules allow buildings that would not pay, so they add nothing there.</p>

    <h3>4.4 What the fee cut's result rests on</h3>
    ${fig("4.4", "r2_fee_cut_supply_response", "The fee cut's added units and cost per added unit at each supply response", `The fee cut with the supply response held at our measured value and its 90% interval, and at published estimates for Phoenix; every other input drawn (notebook 12, section 6a; notebook 21).`)}
    <p>The fee cut's result rests most on how strongly building responds to a lower cost. With the response held at our measured ${measured ? measured.value.toFixed(2) : "n/a"}, it adds about ${measured ? k(measured.added.p50) : "n/a"} units at ${measured ? mil(measured.net_per_unit.p50) : "n/a"} per added unit. ${published.length ? `At published estimates for Phoenix, which describe how the housing stock responds over years rather than yearly permits, it adds ${published.map(c => `${k(c.added.p50)} (${esc(c.label.split(",")[0])}, ${c.value.toFixed(2)})`).join(" or ")} at ${published.map(c => thou(c.net_per_unit.p50)).join(" or ")} per added unit.` : ""} ${overtakes.length ? `From a response of ${overtakes[0].toFixed(2)} up, its middle passes 2 to 6 units' ${k(R.mid.central)}.` : ""}</p>`;
  }

  document.getElementById("r2-paper").innerHTML = `
  <header class="paper-head">
    <div class="kicker">HousingCast · Research 2 · Arizona</div>
    <h1>Which Housing Reform Delivers the Most for Arizona?</h1>
    <p class="paper-meta">A short, figure-led version of the study; the full working paper is on the <a href="#research">Research</a> tab. This version: ${esc(SITE.built)}, commit ${esc(SITE.commit||"")}. Every figure is drawn in a notebook and every number comes from the same model run.</p>
  </header>
  <section id="r2-question"><h2>1 Question ${status("todo")}</h2>${planned("What is the cash value of each reform in Arizona, and which delivers the most? Figure: the three reforms and what each changes.")}</section>
  <section id="r2-data"><h2>2 Data ${status("todo")}</h2>${planned("Where the inputs come from. Figure: Arizona's permits, 2010-2025, and the baseline with its range (notebook 1).")}</section>
  <section id="r2-method"><h2>3 Method ${status("todo")}</h2>${planned("Does the typical project pay for itself, and how much more gets built when it does. Figure: the pro forma for a duplex in Maricopa (notebook 12, section 4b).")}</section>
  <section id="r2-results"><h2>4 Results ${status("part")}</h2>${results}</section>
  <section id="r2-validation"><h2>5 Validation ${status("todo")}</h2>${planned("How well the model predicts. Figures: the baseline's backtest (notebook 1) and the leave-one-out uptake test (notebook 20); the Scottsdale blind test once the counts are in (notebook 25).")}</section>
  <section id="r2-meaning"><h2>6 What it means ${status("todo")}</h2>${planned("For the legislator and the developer, in a few lines.")}</section>`;
}
