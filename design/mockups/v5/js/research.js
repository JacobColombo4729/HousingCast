"use strict";
/** @file Draw the Research tab as a working paper on Arizona: abstract, numbered sections, figures, tables,
   references and appendices, with every unfinished part shown as a marked placeholder.

   The paper answers the core question (docs/guide/CORE_QUESTION.md) for Arizona. Its numbers are read from
   the model's output (window.SCENARIOS, window.STATE_DATA, SITE), so they update when the model is rebuilt;
   figures from notebooks that are not exported yet are typed with their notebook named. The interactive
   figures of the earlier Results section (drawResults in js/results.js) are drawn once into a hidden holder
   and moved into the paper's sections. Placeholders come from one list (GAPS), which Appendix D also shows,
   so the paper is also the list of research still to do (planning/priority_queue.md, build task 9).
   Why it matters: it is where a judge reads the study end to end. */

// Old addresses (#research/results and others) still land on the right part of the paper.
const RESEARCH_ALIASES = {results: "sec-results", how: "rx-how", outliers: "rx-conf", baseline: "sec-estimation",
  costs: "sec-framework", findings: "app-notebooks", sources: "app-sources", overview: "sec-intro"};
const PAPER_NAV = [["sec-abstract","Abstract"],["sec-intro","1 Introduction"],["sec-setting","2 Setting"],["sec-data","3 Data"],
  ["sec-framework","4 Framework"],["sec-estimation","5 Estimation"],["sec-results","6 Results"],["sec-robust","7 Robustness"],
  ["sec-discussion","8 Discussion"],["sec-conclusion","9 Conclusion"],["sec-refs","References"],["sec-appendix","Appendix"],["app-gaps","Research gaps"]];

/** The research still missing. Each item appears where it belongs in the paper and in Appendix D. */
const GAPS = [
  {id:"G1", sec:"2", kind:"Data", what:"Arizona's development fees by category", need:"How the Handbook's $50,000 a unit splits across planning, environmental review, building and impact fees in Arizona, from city fee schedules and fee studies (Phoenix's impact fee report is one source), each with its source.", task:"Priority queue E1, step 1"},
  {id:"G2", sec:"2", kind:"Data", what:"Environmental review and approval time in Arizona", need:"Whether Arizona has any state environmental review like California's (to confirm with Mark Stapp), what the category covers here, and typical approval times by city, to value review time as well as its fee.", task:"E1, step 2"},
  {id:"G3", sec:"7", kind:"Statistics", what:"Event study of Arizona's ADU law (HB 2720)", need:"ADU permits in Mesa and Tempe (covered from 2025) against comparable Arizona cities the law does not cover, by year: a difference-in-differences with an event-study plot, 95% confidence intervals, a test of parallel pre-trends and placebo reform dates. Uses only data already opened; the blind-test cities stay closed.", task:"Build task 9 (research paper), step 1"},
  {id:"G5", sec:"5", kind:"Analysis", what:"The supply response, justified for five years", need:"Measured in notebook 21 (D-156). Still open: a response to a cost cut alone rather than to price-driven margins; an S-shaped version; direct evidence from costs on building (Kouchekinia 2026; Rollet 2025).", task:"E3"},
  {id:"G6", sec:"5", kind:"Analysis", what:"Share of a fee cut absorbed by land prices, by fee type", need:"Estimates by category from the impact-fee literature, applied to Arizona's fee mix once G1 is filled.", task:"E4"},
  {id:"G7", sec:"5", kind:"Analysis", what:"Middle-housing uptake checked against broad upzonings", need:"Auckland, Chicago, New York and Terner's Tucson forecast converted to housing units a year per 1,000 newly eligible single-family homes, with a range.", task:"E5, step 5"},
  {id:"G8", sec:"7", kind:"Statistics", what:"Out-of-sample ADU test in Arizona cities whose data no one has opened", need:"Which cities, the pass mark and the date, fixed before the data are opened; then the model's prediction against the actual permits.", task:"E2 and team decision D2"},
  {id:"G9", sec:"7", kind:"Statistics", what:"Does a project's margin predict Arizona's permits?", need:"The national test (notebook 13) repeated for Arizona's counties and cities, with standard errors; a small sample, so reported with that caveat.", task:"Build task 9, step 3"},
  {id:"G11", sec:"6", kind:"Analysis", what:"The house already on the lot", need:"A 2-6 unit building usually replaces a house: test adding its value above the land, plus a sourced demolition cost, and report how many counties change.", task:"E5, step 3"},
  {id:"G12", sec:"8", kind:"Analysis", what:"What the public gives up or gets back, as the core question defines it", need:"The cost of services new housing needs (schools, roads, water), to net out as well. What the added units pay back within five years (city fees, construction sales tax, property tax) is already netted (Section 4.5).", task:"Essentials E11, step 4"},
  {id:"G13", sec:"8", kind:"Analysis", what:"The cash value against bond yields", need:"The fees forgone per added unit against what that money would earn or cost to borrow in Treasury or municipal bonds; the developer's return against a bond yield.", task:"Build task 16 (Luke's idea)"},
  {id:"G14", sec:"8", kind:"Writing", what:"Design considerations, infill, upzoning and affordability (AMI)", need:"What shapes real outcomes beyond the model (design, neighbours, fair housing), and who the added units serve relative to area median income.", task:"Build tasks 13 and 15"},
  {id:"G15", sec:"7", kind:"Review", what:"Documented outside review", need:"Mark Stapp and field experts review the method and its Arizona realism; reviews recorded with dates.", task:"F5"},
  {id:"G17", sec:"2", kind:"Data", what:"Arizona's current law, completed", need:"HB 2721's building-code and parking provisions, SB 1162's deadlines for zoning decisions, and any other Arizona law since 2019 that changes what can be built or what it costs, each read in the statute before it enters the baseline.", task:"E6"},
  {id:"G18", sec:"7", kind:"Statistics", what:"Reform precedents analysed", need:"Houston's minimum lot size reform (extended citywide in 2013) against other large Texas cities, and an event study for each precedent the model draws on (Seattle, Oregon, Portland, Minneapolis, California), each with its interval.", task:"Build task 11"},
  {id:"G19", sec:"2", kind:"Analysis", what:"The parking scenario", need:"The challenge's fourth benchmark scenario: where minimums bind, the cost saved per unit, the parking builders provide anyway, and the land freed for housing.", task:"Build task 12"},
  {id:"G16", sec:"1", kind:"Writing", what:"Literature review and authors", need:"A fuller review of related work (supply elasticities, upzoning, fees, approval time, simulators), each source checked by a person; the authors' names.", task:"Build task 9, step 5; small task 30"}];

// Appendix C: each notebook's question is copied from its first line (tests/test_notebooks.py checks they match).
const FINDINGS = [
  ["01", "01_permits_baseline.ipynb", "Permits and the baseline", "How many housing units does each county permit each year, in which kinds of building, and how much does that vary from year to year?", "The tested baseline; Census counts miss middle housing (Portland's 2-4 unit permits fell to 34 in 2025 while the city reported over 1,400 ADUs and middle housing units); ranges rebuilt after an out-of-sample check."],
  ["02", "02_cost_and_price.ipynb", "Cost and price", "Where in Arizona do houses sell for well above what they cost to build, and do those counties permit more?", "Counties where homes sell well above construction cost permit more (rank correlation 0.66 across 15 Arizona counties)."],
  ["03", "03_uptake_precedents.ipynb", "Uptake precedents", "When a place allows ADUs or 2-6 units on single-family lots, how many are permitted each year per 1,000 single-family homes?", "Portland 1.6 (middle housing alone; 2.7 with its ADUs) and Minneapolis 0.8 new housing units permitted a year per 1,000 single-family homes; Mesa's and Tempe's ADUs jumped in 2025, the first year after HB 2720."],
  ["04", "04_reform_outcomes.ipynb", "Reform outcomes", "After a state or city made ADUs and 2-6 unit buildings easier to build, how many were permitted, how fast, and did other housing fall?", "California ADUs rose every year for five years after its 2020 law, from 9,000 to 42,000 a year; Seattle's roughly tripled after 2019."],
  ["05", "05_building_costs.ipynb", "Building costs", "What does a new house cost to build in each county, and how much do the pro forma's assumptions (soft costs, the builder's required margin, a parking space) change whether a project pays for itself?", "A surface parking space's land is cheap ($370-$2,300 in Arizona) against a structured space ($29,000-$99,000); the reality check that set soft costs by kind of project."],
  ["06", "06_supply_response_and_uptake.ipynb", "Supply response and uptake", "When a reform makes building cheaper, how many more housing units get permitted, and when it makes a new kind of housing legal, how many get built each year and how fast does that build up?", "The supply response range and what it implies; the uptake and first-year ramp values."],
  ["07", "07_small_building_costs.ipynb", "Small building costs", "How should a county's cost of building a house be scaled for an ADU and for a unit in a 2-6 unit building, using only data every state has?", "A duplex unit costs about 0.44 of a new house to build in Arizona, a unit in a 3-4 unit building 0.63; ADUs in Mesa are about 600 to 875 square feet."],
  ["08", "08_rents_by_home_size.ipynb", "Rents by unit size", "How much do rents differ by number of bedrooms, county by county, and is that data reliable enough to value ADUs and 2-6 unit buildings?", "County rents by bedrooms, with utilities taken out; where a county's figure is unreliable, the state's pattern stands in."],
  ["09", "09_rental_values.ipynb", "Rental values", "What operating costs and capitalization rates do real small rental properties show, and how sure can we be of them?", "Operating costs of small rentals (about $3,240 a unit a year in 2-4 unit buildings); the survey cannot set a cap rate."],
  ["10", "10_property_tax_rates.ipynb", "Property tax rates", "Can free national data give a usable effective property tax rate for every county, and how well does it describe the new units a reform adds?", "Effective rates: Maricopa 0.44%, Pima 0.71%, Bernalillo 0.90%; a floor for new rentals."],
  ["11", "11_pays_for_itself.ipynb", "Does it pay for itself?", "How much margin per unit does each kind of project leave in Maricopa today?", "Each kind of project tested with its builder's costs and the return that builder needs; lenders' values for 2-6 unit buildings; the jump from duplexes to triplexes."],
  ["12", "12_scenarios.ipynb", "The scenarios", "For each of the challenge's three scenarios, how many more housing units come over five years, what does the public give up or get back, and how does it change whether a typical project pays for itself?", "The three reforms for Arizona: added units permitted, public cost, taxes added back and what moves them."],
  ["13", "13_profit_and_permits.ipynb", "Profit and permits", "Does a county's margin per unit predict how often small buildings are permitted there, so uptake could rise smoothly with margin instead of switching between two rates?", "Across U.S. counties, a project's margin predicts permits only weakly once county size and pace are accounted for, and not at all within states."],
  ["14", "14_baseline_window.ipynb", "The baseline window", "Which baseline method forecasts each state's permits best, can one method serve every state, and how much does the choice change the reforms' results?", "Arizona's own history favours a fading trend; using it changes only the fee cut, by less than its reported range."],
  ["15", "15_outliers.ipynb", "Outliers", "Across all 3,144 counties, which results look unusually high or low, is that the market or the data, and how far can states without their own housing law be trusted?", "Every confounder found in the county numbers and how the model handles it."],
  ["16", "16_apartment_values.ipynb", "Apartment values", "Would valuing apartments from their rent, as investors do, price them higher than cost plus a builder's margin, and how much would that move the fee cut?", "Valuing apartments from rents instead of costs moves Arizona's fee cut by 4% at most."],
  ["17", "17_floor_area_ratio.ipynb", "Floor area ratio", "How many units of a typical size fit on each county's typical lot under different floor area ratio caps, and where would a cap change the 2-6 units result?", "How a floor area cap limits the units that fit on a typical lot."],
  ["19", "19_fee_categories.ipynb", "Fee categories", "What do Arizona cities charge in each of the challenge's four fee categories, and do the categories differ in how much of a cut goes into land prices, the time they cost, and when they are paid?", "What Phoenix, Tucson and Mesa charge a new house by the Handbook's four fee categories: an infill house pays about $10,600 (Phoenix) to $16,300 (Tucson), 70-79% of it impact fees; by each city's fee mix, 23-42% of a cut goes into land prices, against the model's 20%."],
  ["20", "20_leave_one_precedent_out.ipynb", "Leave one precedent out", "If one past reform is left out and the uptake rate rebuilt from the rest, does the rebuilt rate predict what the left-out place permitted?", "Each past reform left out in turn and its uptake rate rebuilt from the rest; the model's own rates give about 30% to 60% of what each place measured, so the ADU and 2-6 unit results are probably on the low side."],
  ["21", "21_supply_curve.ipynb", "The supply response, measured", "Can we measure the supply response (how much permits rise when building pays more) from recent public data, for every state and for Arizona?", "Across every U.S. county since 2012, a saving worth 1% of a unit's value raises next year's permits by about 0.43% (0.32-0.54); Arizona's own counties are too few to measure their own, and use it."],
  ["22", "22_revenue_arizona.ipynb", "What added units pay back", "Under Arizona's tax rules, how much do the added units pay back, to whom, and what does the public give up or get back per added unit?", "What each added unit pays back under Arizona's own tax rules: the sales tax on construction, property tax by Arizona's formula, and the fees still paid; the zoning reforms pay the public back and the fee cut does not."],
  ["23", "23_terner_tucson.ipynb", "Beside Terner's Tucson forecast", "How do HousingCast's Pima County results for halving fees and up to six units a lot compare with Terner's forecast for Tucson, and why do they differ?", "Halving fees and six units a lot, as percentage changes beside Terner's forecast for Tucson, and why they differ: the typical project falls short in Pima."],
  ["24", "24_building_code_test.ipynb", "The building-code test", "If Arizona's middle-housing law removes the commercial code's cost jump where it applies, do triplexes to sixplexes pay for themselves there?", "A test, not a forecast: triplexes to sixplexes priced at the duplex's cost per unit where Arizona's middle-housing law bars the commercial code."],
  ["25", "25_scottsdale_blind_test.ipynb", "The Scottsdale blind test", "Does the model's ADU machinery, built only from Mesa and Tempe, predict how many ADUs a city it has never seen added in its first year under Arizona's ADU law?", "The blind test's prediction, fixed before anyone counts: Scottsdale's added ADU and guest-house permits in 2025, middle 34.9, 80% range 20.3 to 50.8; results to come."]];

/** Appendix C's table: each notebook, its question and what it found (shared by Research and Research 2). */
function appendixNotebooks(){
  return `<div class="tablewrap"><table class="ptable"><caption><b>Table C1.</b> The notebooks: the question each asks and what it found</caption><thead><tr><th>Notebook</th><th>Question</th><th>Finding</th></tr></thead><tbody>${FINDINGS.map(([n,file,t,q,d])=>`<tr><td><code>notebooks/${file}</code><br><span style="color:var(--muted)">${t}</span></td><td>${q}</td><td>${d}</td></tr>`).join("")}</tbody></table></div>`;
}

/** Appendix F: every model input from config/parameters.yaml, behind a toggle (shared by Research and Research 2).
 *  @param {string} note - the sentence that says where the inputs that matter most are shown. */
function appendixInputs(note){
  const P = SITE.params;
  const paramRows = Object.entries(P).map(([key,p])=>`<tr><td><code>${key}</code></td><td class="n">${p.value==null?"—":p.value}</td><td class="n">${p.low==null?"":p.low+" to "+p.high}</td><td>${esc(p.unit||"")}</td><td><span class="lbl lbl-${(p.label||"").toLowerCase().replace(/\s+/g,"-")}">${esc(p.label||"")}</span></td><td class="sub" style="margin:0">${esc(p.source||"")}</td></tr>`).join("");
  return `<p>All ${Object.keys(P).length} inputs from <code>config/parameters.yaml</code>, with their units, labels and full sources. ${note}</p>
    <details class="estdrop"><summary>Show all ${Object.keys(P).length} inputs</summary>
    <div class="tablewrap"><table class="ptable small"><caption><b>Table F1.</b> Model inputs (config/parameters.yaml)</caption><thead><tr><th>Input</th><th class="n">Central</th><th class="n">Range</th><th>Unit</th><th>Status</th><th>Source</th></tr></thead><tbody>${paramRows}</tbody></table></div></details>`;
}

RENDER.research = function(){
  document.getElementById("tab-research").innerHTML = `<div class="wrap paper-wrap">
  <nav class="paper-nav" id="paper-nav" aria-label="Sections of the paper">${PAPER_NAV.map(([id,l])=>`<button data-go="${id}">${l}</button>`).join("")}</nav>
  <article class="paper" id="paper"></article>
  <div id="paper-holder" hidden></div></div>`;
  buildPaper();
  document.querySelectorAll("#paper-nav [data-go]").forEach(b=>b.onclick=()=>{ location.hash = "research/"+b.dataset.go; });
};
RENDER.research_sub = function(sub){
  const id = RESEARCH_ALIASES[sub] || sub;
  if(!id) return;
  setTimeout(()=>{ const e=document.getElementById(id); if(e) e.scrollIntoView({block:"start"}); },40);
};

function buildPaper(){
  const A = window.STATE_DATA["04"], S = window.SCENARIOS, Z = S && S.states["04"], P = SITE.params;
  const money = n => n == null ? "n/a" : (n < 0 ? "−$" : "$") + fmt0(Math.abs(n));
  const big = n => n >= 1e9 ? "$" + (n/1e9).toFixed(1) + " billion" : n >= 1e6 ? "$" + (n/1e6).toFixed(1) + " million" : money(n);
  const k = x => fmt0(r50(x)), pct = x => (x*100).toFixed(1) + "%";
  // Review M3: Section 7.1's checks and Table 8 come from the data, never typed.
  const RC = A && A.baseline && A.baseline.range_checks, NAT = RC && RC.national;
  const held = c => c && c.checked ? Math.round(c.held / c.checked * 100) + "%" : "n/a", ofn = c => c ? `${c.held} of ${c.checked} times` : "";
  const BC = Z && Z.baseline_check, diff = (a, b) => b ? `${a/b-1>=0?"+":""}${Math.round((a/b-1)*100)}%` : "";
  const mil = v => v == null ? "—" : v >= 1e6 ? "$" + (v/1e6).toFixed(2) + " million" : "$" + fmt0(Math.round(v/1000)*1000);
  const gap = id => { const g = GAPS.find(x=>x.id===id); return `<div class="ph" id="gap-${g.id}"><div class="ph-h"><span class="ph-tag">${g.kind} · ${g.id}</span> To complete: ${g.what}</div><p>${g.need}</p><p class="ph-task">Carried by: ${g.task}</p></div>`; };
  // A figure drawn in a notebook and saved to figures/ whenever the notebooks run.
  const nbFig = (n, file, alt, caption) => `<figure class="fig r2-fig"><img src="figures/${file}.svg" alt="${esc(alt)}"><figcaption><b>Figure ${n}.</b> ${caption}</figcaption></figure>`;
  const figPh = (n, title, need) => `<figure class="fig ph-fig"><div class="ph-box">Figure to come</div><figcaption><b>Figure ${n}.</b> ${title} <span class="ph-inline">${need}</span></figcaption></figure>`;
  const status = s => `<span class="sec-status st-${s}">${{done:"Drafted",part:"Partly drafted",todo:"Placeholder"}[s]}</span>`;
  const R = Z ? Object.fromEntries(Z.scenarios.map(s=>[s.key,s])) : {};
  const LABEL = {fee:"Fee cut by half", mid:"2-6 units per lot", adu:"An ADU on every single-family lot"};
  const counties = Z ? Object.values(Z.counties) : [];
  const nCounties = counties.length, baseYear = Z ? Z.baseline/5 : null;
  const TYPES = ["1","2","3-4","5+"];
  // The statewide total's range (review M1); data built before it fall back to adding the types' ranges.
  const [bLo, bHi] = A.baseline.total ? [A.baseline.total.low, A.baseline.total.high] : [d3.sum(TYPES,t=>A.baseline.types[t].low), d3.sum(TYPES,t=>A.baseline.types[t].high)];

  // Ranking rules (CORE_QUESTION.md): a leader only if its low estimate is above every other reform's central.
  const keys = ["fee","mid","adu"].filter(x=>R[x]);
  const group = Z ? leadGroup(R, keys) : [], leader = group.length === 1 ? group[0] : null;
  const lc = x => LABEL[x][0].toLowerCase() + LABEL[x].slice(1), behind = keys.filter(x => !group.includes(x));
  const ranking = [...keys].sort((a,b)=>R[b].central-R[a].central);
  const SENS_KEY = {"fee cut":"fee","2-6":"mid","ADU":"adu"};
  const robust = keys.map(x => {
    const rows = Z.sensitivity.filter(r=>SENS_KEY[r.scenario]===x).sort((a,b)=>Math.abs(b.high-b.low)-Math.abs(a.high-a.low));
    if(!rows.length) return null;
    const top = rows[0].input, at = end => Object.fromEntries(keys.map(y => { const r = Z.sensitivity.find(q=>SENS_KEY[q.scenario]===y && q.input===top); return [y, r ? r[end] : R[y].central]; }));
    const order = v => [...keys].sort((a,b)=>v[b]-v[a]).join(">");
    return {key:x, input:top, low:rows[0].low, high:rows[0].high, flips: order(at("low")) !== order(at("high"))};
  }).filter(Boolean);
  const leaderLine = leader ? `<b>${LABEL[leader]}</b> is the clear leader: its low estimate is above every other reform's central estimate.` :
    group.length === 2 ? `<b>${LABEL[group[0]]} and ${lc(group[1])} tie for the lead.</b> Each one's low estimate is above the central estimate for ${behind.map(lc).join(" and ")}, but their ranges overlap too much to rank them; by the simulation's middles, ${lc(group[0])} adds the most.` :
    `<b>No reform is a clear leader</b>: no reform's low estimate is above another reform's central estimate. By the simulation's middles the ranking by added units is ${ranking.map(lc).join(", then ")}.`;

  // The abstract's verdict, in plain words, from the leading group and who pays the public back.
  const ABS = {fee:"the fee cut", mid:"2-6 units", adu:"ADUs"};
  const payers = group.filter(x => R[x] && R[x].net_per_extra_home < 0);
  const absLead = !Z ? "" : leader ? `${ABS[leader]} adds the most units, clearly ahead of the others.` :
    group.length === 2 ? `${ABS[group[0]]} and ${ABS[group[1]]} tie for the most added units, both well ahead of ${behind.map(x=>ABS[x]).join(" and ")}${payers.length === 1 ? `, but only ${ABS[payers[0]]} does it while paying the public back` : ""}.` :
    "no reform is clearly ahead of the others.";

  // Summary statistics across Arizona's counties, from the model's typical project in each.
  const stat = (label, unit, f) => { const v = counties.map(f).filter(x=>x!=null && isFinite(x)).sort((a,b)=>a-b);
    return `<tr><td>${label}</td><td>${unit}</td><td class="n">${v.length}</td><td class="n">${fmt0(d3.mean(v))}</td><td class="n">${fmt0(d3.median(v))}</td><td class="n">${fmt0(v[0])}</td><td class="n">${fmt0(v[v.length-1])}</td></tr>`; };
  // Review M4: counties where a 3-6 unit building pays at its best size, with the share of units they hold.
  const roomOf = z => z.value - z.land - z.construction - z["soft costs"];
  const threeP = counties.filter(c => c.sizes && ["3","4","5","6"].some(n => c.sizes[n] && roomOf(c.sizes[n]) >= 0));
  const threePlus = counties.some(c => c.sizes) ? (threeP.length ? `${threeP.length} of ${counties.filter(c => c.sizes).length} counties, which hold ${Math.round(100 * d3.sum(threeP, c => c.baseline || 0) / d3.sum(counties, c => c.baseline || 0))}% of the units permitted` : "no Arizona county") : "";
  // Section 6.5, by metro size (review M4, D-166): every figure from the model's metro_size rows and county
  // results, so a rebuild updates the text. The Pima paragraph appears only while the data say Pima is the large
  // metro where neither project pays and Maricopa's do.
  const MS = (Z && Z.metro_size) || [], msRow = g => MS.find(r => r.group === g);
  const share = v => v == null ? "n/a" : Math.round(v * 100) + "%";
  const named = g => { const n = metroCounties(Z, g); return n.length > 6 ? `${n.length} counties` : n.join(", ").replace(/, ([^,]*)$/, " and $1"); };
  const metroTable = MS.length ? `<div class="tablewrap"><table class="ptable"><caption><b>Table 11.</b> Arizona by metro size: where the reforms add units and where the typical project pays</caption><thead>
      <tr><th>Metro size</th><th>Counties</th><th class="n">Units permitted today</th><th class="n">Fee cut: added units</th><th class="n">2-6 units: added units</th><th class="n">ADUs: added units</th><th class="n">Typical 2-6 unit building</th><th class="n">Typical ADU</th></tr></thead><tbody>
      ${MS.map(r => `<tr><td>${METRO[r.group]}</td><td>${esc(named(r.group))}</td><td class="n">${share(r.units_share)}</td><td class="n">${share(r.fee_share)}</td><td class="n">${share(r.mid_share)}</td><td class="n">${share(r.adu_share)}</td><td class="n">${r.mid_typical == null ? "n/a" : roomWords(r.mid_typical)}</td><td class="n">${r.adu_typical == null ? "n/a" : roomWords(r.adu_typical)}</td></tr>`).join("")}</tbody></table>
      <p class="tnote">Metro size from the U.S. Department of Agriculture's 2023 Rural-Urban Continuum Codes: large metros are counties in metro areas of 1 million people or more; smaller metros, in metro areas under 1 million; rural, every county outside a metro area. Shares are of the state's total (units permitted under current law, and each reform's added units with every input central; the state's headline is the simulation's middle, which does not split by county). Typical: the middle county of the group, weighted by the lots the reform newly allows, after land, construction and soft costs, before fees. Notebook 12; model output of ${esc(S.built)}.</p></div>` : "";
  const C = fips => Z && Z.counties[fips];
  /** The building-code test's numbers for Research 6.4 (notebook 24), from the exported data: Maricopa's drop from a
   *  duplex to a triplex and its parts, the gap with and without the code's cost jump, and the range across counties. */
  const codeNumbers = () => {
    const m = C("04013"); if(!m || !m.drop_parts || !m.code_test) return "";
    const d = m.drop_parts, pc = v => Math.round(100 * v / d.drop), t = m.code_test.margin;
    const shares = Object.values(Z.counties).filter(c => c.drop_parts && c.drop_parts.drop < 0).map(c => c.drop_parts.construction / c.drop_parts.drop).sort((a, b) => a - b);
    const mid = shares.length % 2 ? shares[(shares.length - 1) / 2] : (shares[shares.length / 2 - 1] + shares[shares.length / 2]) / 2;
    return `In Maricopa the margin per unit falls ${money(-d.drop)} from a duplex to a triplex: costlier construction, with its soft costs, is ${pc(d.construction)}% of the drop, lower value per unit ${pc(d.value)}%, and cheaper land offsets ${-pc(d.land)}%. Without the code's cost jump the triplex leaves ${money(t["3"])} and the gap shrinks to ${money(t["2"] - t["3"])} a unit. Across Arizona's ${shares.length} counties construction is ${Math.round(100 * shares[0])}% to ${Math.round(100 * shares[shares.length - 1])}% of the drop (middle ${Math.round(100 * mid)}%). `;
  };
  const mar = C("04013"), pim = C("04019"), pin = C("04021");
  const usd = v => "$" + fmt0(Math.round(v / 1000) * 1000), rate = v => (v * 100).toFixed(2) + "%";
  const v2 = c => c && c.sizes && c.sizes["2"] ? c.sizes["2"].value : null;
  const pimaOdd = mar && pim && pim.adu_room < 0 && pim.mid_room < 0 && mar.adu_room >= 0 && mar.mid_room >= 0;
  const L = msRow("large"), Sm = msRow("smaller"), Ru = msRow("rural");
  // Which county sets the large metros' typical ADU (the lot-weighted middle), and the lots each holds (review M4, option b).
  const largeC = Z ? Object.values(Z.counties).filter(c => c.metro === "large").sort((x, y) => (y.eligible_adu || 0) - (x.eligible_adu || 0)) : [];
  const aduSetter = L ? largeC.find(c => c.adu_room === L.adu_typical) : null;
  const biggest = largeC.slice().sort((x, y) => (y.baseline || 0) - (x.baseline || 0))[0];
  const nm = c => c.name.replace(/ County$/, ""), thou = v => fmt0(Math.round(v / 1000) * 1000);
  const aduNote = aduSetter && biggest && aduSetter !== biggest ? ` The large metros' typical ADU is ${nm(aduSetter)}'s, not ${nm(biggest)}'s: the state's ADU law already covers the largest cities, so the lots the ADU reform newly reaches are split among ${largeC.slice(0, -1).map(c => `${nm(c)} (${thou(c.eligible_adu)})`).join(", ")} and ${nm(largeC[largeC.length - 1])} (${thou(largeC[largeC.length - 1].eligible_adu)}), and the middle of them falls in ${nm(aduSetter)}; in ${nm(biggest)} the typical ADU ${roomWords(biggest.adu_room)}.` : "";
  const metroText = !MS.length ? "" : `
    <p>A state total hides where a reform works. Table 11 groups Arizona's counties by the size of their metro area: the large metros (${esc(named("large"))}), the smaller metros (${esc(named("smaller"))}) and the rural counties (${esc(named("rural"))}). ${L ? `The large metros permit ${share(L.units_share)} of the state's housing units under current law, and they take ${share(L.mid_share)} of the 2-6 unit reform's added units and ${share(L.adu_share)} of the ADU reform's.` : ""}</p>
    <p>${L && Sm && Ru ? `The pattern runs from large metros to rural counties. In the large metros the typical 2-6 unit building ${roomWords(L.mid_typical)} and the typical ADU ${roomWords(L.adu_typical)}.${aduNote} In the smaller metros a 2-6 unit building ${L.mid_typical >= 0 && Sm.mid_typical >= 0 ? "still " : ""}${roomWords(Sm.mid_typical)}, and an ADU ${roomWords(Sm.adu_typical)}. In rural counties a 2-6 unit building ${roomWords(Ru.mid_typical)} and an ADU ${roomWords(Ru.adu_typical)}: new units there are worth too little against what they cost to build. The fee cut is different: it reaches every unit already being built, so its added units follow today's permits (${share(L.fee_share)} in the large metros, against ${share(L.units_share)} of permits).` : ""}</p>
    ${pimaOdd ? `<p><b>Pima: the large metro where neither project pays.</b> In Pima (Tucson) the typical ADU ${roomWords(pim.adu_room)} and the typical 2-6 unit building ${roomWords(pim.mid_room)}, where Maricopa's ADU ${roomWords(mar.adu_room)} and its 2-6 unit building ${roomWords(mar.mid_room)}. Three measured inputs explain most of it. Rents are lower: a 1-bedroom rents for $${fmt0(Math.round(pim.rent_1br))} a month in Pima against $${fmt0(Math.round(mar.rent_1br))} in Maricopa (American Community Survey, utilities out), and an ADU's value is the loan its rent can carry. Lenders value a unit in a duplex lower: ${usd(v2(pim))} against ${usd(v2(mar))} (Home Mortgage Disclosure Act records). And the property tax rate is higher, ${rate(pim.tax_rate)} against ${rate(mar.tax_rate)}, which takes more of each year's rent. Pima's builders also declare a higher cost for a new house on their permits (${usd(pim.house.construction)} against ${usd(mar.house.construction)}). That figure is per house, not per square foot, so it may partly reflect larger or more custom-built houses in Pima rather than a higher cost to build; county data cannot separate the two. ${pin ? `Pinal, the third large-metro county, has lower rents still ($${fmt0(Math.round(pin.rent_1br))} for a 1-bedroom) but far lower declared costs (${usd(pin.house.construction)} a house), so its 2-6 unit buildings ${pin.mid_room >= 0 ? "pay" : "do not pay"} and its ADUs ${pin.adu_room >= 0 ? "pay" : "do not"}.` : ""} Being a large metro is not enough: what decides whether a newly allowed unit gets built is rent and value against the cost to build.</p>` : ""}`;

  const ev = A.events.map(e=>`<tr><td>${esc(e.id.replace(/^AZ-/,"").replace(/-/g," "))}</td><td>${{adu:"ADUs",middle_housing:"Middle housing",fees:"Development fees",approvals:"Approval deadlines"}[e.policy]||esc(e.policy)}</td><td>${esc(e.city||"Statewide")}</td><td>${esc(e.date)}</td><td class="sub" style="margin:0">${esc(e.citation||"")}</td></tr>`).join("");
  // Table 4: only the inputs that move Arizona's results, ranked by how far each moves its result (the
  // sensitivity rows from notebook 12); every input is in Appendix F.
  const INPUT_OF = [["supply response","supply_response_to_cost"],["share into land prices","fee_cut_land_absorption"],
    ["uptake rate","ADU","adu_uptake"],["uptake rate","2-6","middle_housing_uptake"],["ramp's first-year share","uptake_ramp_first_year_share"],
    ["soft costs","soft_cost_share"],["value of new housing","new_home_value_share_of_premium"],["ADU cost ratio","adu_cost_ratio"],["ADU size","adu_size_square_feet"]];
  const SCN_SHORT = {"fee cut":"Fee cut","2-6":"2-6 units","ADU":"ADUs"};
  // Reference IDs (R1, W3) are the team's; readers see author and year (docs/references/references.yaml).
  const REF_NAMES = {R1:"Harvard Graduate School of Design 2024", R2:"Terner Center 2022", R3:"Terner Center and Mapcraft 2024", R5:"UCLA 2026",
    R9:"City of Portland 2025", R31:"Saiz 2010", R32:"Baum-Snow and Han 2024", R38:"Esri", R43:"Topel and Rosen 1986", R44:"Goodman and Thibodeau 2005",
    R45:"Burge 2012", R46:"Burge 2014", R47:"Burge and Ihlanfeldt 2006", R48:"Ihlanfeldt and Shaughnessy 2004", R49:"Evans-Cowley et al. 2005",
    R50:"U.S. Census Bureau", R100:"Arizona Department of Housing 2024", R101:"Office of the Arizona Governor 2025", R98:"Arizona Department of Revenue 2026a", R99:"Arizona Department of Revenue 2026b", W3:"Terner Labs simulator"};
  const shortSrc = t => [...new Set((String(t||"").match(/\b(R\d+|D-\d+|W\d+)\b|notebooks?\/?\s?\d{2}|notebook \d+/g)||[]).map(x=>REF_NAMES[x] || x.replace(/notebooks?\/?\s?/,"notebook ")))].join("; ").replace(/(^|; )D-\d+(?=;|$)/g,"").replace(/^; |; $/g,"") || (plain(String(t||"")).replace(/^[\s:;,.·-]+/,"").split(/(?<=\.)\s/)[0].slice(0,90) || "—");
  const keyInputs = (Z ? Z.sensitivity : []).map(r=>{
      const k = INPUT_OF.find(m=>r.input.startsWith(m[0]) && (m.length===2 || m[1]===r.scenario));
      return k && P[k[k.length-1]] ? {key:k[k.length-1], scn:r.scenario, lo:Math.min(r.low,r.high), hi:Math.max(r.low,r.high), c:r.central, swing:(Math.max(r.low,r.high)-Math.min(r.low,r.high))/(r.central||1)} : null; })
    .filter(Boolean).sort((a,b)=>b.swing-a.swing)
    .filter((r,i,a)=>a.findIndex(q=>q.key===r.key)===i);
  const r10 = v => fmt0(Math.round(v/10)*10);
  const keyRows = keyInputs.map(r=>{ const p=P[r.key]; return `<tr><td>${esc(r.key.replace(/_/g," "))}<br><code class="sub" style="margin:0">${r.key}</code></td><td class="n">${p.value==null?"—":p.value}</td><td class="n">${p.low==null?"":p.low+" to "+p.high}</td><td><span class="lbl lbl-${(p.label||"").toLowerCase().replace(/\s+/g,"-")}">${esc(p.label||"")}</span></td><td>${SCN_SHORT[r.scn]||r.scn}: ${r10(r.lo)} to ${r10(r.hi)} units</td><td class="sub" style="margin:0">${esc(shortSrc(p.source))}</td></tr>`; }).join("");
  const btName = r => (r.method==="trend"?"Growth trend":r.method==="damped"?"Fading trend":"Flat average")+`, last ${r.years} years`;
  const natBT = SITE.national_backtest || [];
  // Net public cost per added unit (E11): rounded to $1,000 where it is a cost, $100 where the added units pay the public back.
  // Every cost figure with its range (review M2): the fee cut's 80% range from the simulation (notebook 12, section 6a).
  const feeR = Z && Z.simulation && Z.simulation.fee_net_per_unit;
  const netUnit = s => s.net_per_extra_home==null ? "—" : s.net_per_extra_home>0 ? money(Math.round(feeNetMiddle(Z, s)/1000)*1000) + (s.key==="fee" && feeR ? ` (${money(Math.round(feeR.p10/1000)*1000)} to ${money(Math.round(feeR.p90/1000)*1000)})` : "") : "returns "+money(Math.round(-s.net_per_extra_home/100)*100);
  const resultRow = x => { const s=R[x]; return `<tr><td>${LABEL[x]}</td><td class="n">${k(s.central)}</td><td class="n">${k(s.low)} to ${k(s.high)}</td><td class="n">${pct(s.central/Z.baseline)}</td><td class="n">${x==="fee"?big(s.public_cost):"Little direct cost"}</td><td class="n">${big(paidBack(s, Z))}</td><td class="n">${netUnit(s)}</td><td class="n">${x==="fee"?money(s.developer_per_home)+" saved":s.developer_per_home>=0?money(Math.round(s.developer_per_home))+" margin":money(Math.round(-s.developer_per_home))+" short"}</td></tr>`; };

  const REFS = [
    ["Arizona Department of Housing (2024).","Fiscal Year 2024 Annual Report.","https://housing.az.gov/sites/default/files/2024-12/ADOH-2024-Annual-Report.pdf",""],
    ["Arizona Department of Revenue (2026a).","Arizona State, County and City Transaction Privilege and Other Tax Rate Tables.","https://azdor.gov/sites/default/files/document/TPT_RATETABLE_12012026.pdf",""],
    ["Arizona Department of Revenue (2026b).","2026 State and County Abstract of the Assessment Roll.","https://azdor.gov/sites/default/files/document/PROPERTY_AbstractAssessmentRoll.pdf",""],
    ["Barrall, A. and P. Monkkonen (2024).","The Fair Housing Land Use Score in California: An Evaluation of 199 Municipal Plans. UCLA Lewis Center for Regional Policy Studies.","https://escholarship.org/uc/item/6fn5g105",""],
    ["Baum-Snow, N. and L. Han (2024).","The Microgeography of Housing Supply. <i>Journal of Political Economy</i> 132(6).","",""],
    ["Burge, G. (2012).","The Capitalization Effects of Development Impact Fees: Commercial and Residential Land Values. Lincoln Institute of Land Policy Working Paper WP12GB1.","https://www.lincolninst.edu/app/uploads/2024/04/2134_1456_Burge_WP12GB1.pdf",""],
    ["Burge, G. (2014).","The capitalization effects of school, residential, and commercial impact fees on undeveloped land values. <i>Regional Science and Urban Economics</i> 44, 1-13.","https://sites.create.ou.edu/gregburge1978/wp-content/uploads/sites/1914/2023/03/RSUE-IF-Land-Prices.pdf",""],
    ["Burge, G. and K. Ihlanfeldt (2006).","Impact fees and single-family home construction. <i>Journal of Urban Economics</i> 60, 284-306.","https://sites.create.ou.edu/gregburge1978/wp-content/uploads/sites/1914/2023/03/JUE2006_SFIF.pdf",""],
    ["City of Phoenix (2026).","Annual Development Impact Fee Report, fiscal year ended June 30, 2026 (pre-audit).","https://www.phoenix.gov/content/dam/phoenix/pddsite/documents/impact-fees/annual-reports/fy2025-26-impact-fee-annual-report.pdf",""],
    ["City of Portland (2025).","Middle Housing Progress Report 2018-2024.","",""],
    ["Evans-Cowley, J., F. Forgey and R. Rutherford (2005).","The effect of development impact fees on land values. <i>Growth and Change</i>.","",""],
    ["Freemark, Y. (2020).","Upzoning Chicago: Impacts of a Zoning Reform on Property Values and Housing Construction. <i>Urban Affairs Review</i>.","https://yonahfreemark.com/wp-content/uploads/2019/01/Freemark-Upzoning-Chicago.pdf",""],
    ["Gabriel, S. and E. Kung (2024).","Development Approval Timelines, Approval Uncertainty, and New Housing Supply: Evidence from Los Angeles. Working paper, UCLA Anderson School of Management (June 18).","https://anderson.ucla.edu/sites/default/files/document/2024-06/2024-10wp-sg-ec.pdf",""],
    ["Greenaway-McGrevy, R. and P. C. B. Phillips (2023).","The Impact of Upzoning on Housing Construction in Auckland. <i>Journal of Urban Economics</i>; University of Auckland Economic Policy Centre working paper 006.","",""],
    ["Office of the Arizona Governor (2025).","Governor Katie Hobbs Celebrates First Single-Family, Affordable Homes Funded and Completed During Administration (16 June).","https://azgovernor.gov/node/6552",""],
    ["Casey, A., B. Metcalf, D. Garcia, H. R. Tiu and I. Romem (2022).","Modeling New Housing Supply in Los Angeles: Simulations from the Terner Housing Policy Dashboard. Terner Center and Terner Labs.","https://ternercenter.berkeley.edu/wp-content/uploads/2022/10/Dashboard-Brief-Final.pdf",""],
    ["Harvard Graduate School of Design (2024).","Missing Middle Housing: Keys to Unlock the Missing Middle.","https://www.gsd.harvard.edu/project/missing-middle-housing-keys-to-unlock-the-missing-middle/",""],
    ["Hawke, S., A. Casey, A. Dehnow, M. Moore and B. Metcalf (2026).","How Local Market Conditions Shape Housing Policy Outcomes: Comparing Denver, San Diego, and Tucson. Terner Center for Housing Innovation and Terner Labs.","https://ternercenter.berkeley.edu/wp-content/uploads/2026/05/HowLocalMarketConditionsShapePolicyOutcomes2026.pdf",""],
    ["Ihlanfeldt, K. and T. Shaughnessy (2004).","An empirical investigation of the effects of impact fees on housing and land markets. <i>Regional Science and Urban Economics</i> 34(6), 639-661.","https://econpapers.repec.org/RePEc:eee:regeco:v:34:y:2004:i:6:p:639-661",""],
    ["Kouchekinia, N. (2026).","Inclusionary Zoning and Housing Supply: Evidence from California's Palmer Fix. Working paper, University of California, Irvine (version of October 12, 2026).","",""],
    ["Manville, M., P. Monkkonen, N. Gray and S. Phillips (2023).","Does Discretion Delay Development? The Impact of Approval Pathways on Multifamily Housing's Time to Permit. <i>Journal of the American Planning Association</i> 89(3), 336-347.","https://doi.org/10.1080/01944363.2022.2106291",""],
    ["Rollet, V. (2025).","Zoning and the Dynamics of Urban Redevelopment. Working paper, MIT.","https://vrollet.github.io/files/city_structure.pdf",""],
    ["Saks, R. E. (2004).","Housing Supply Restrictions Across the United States. <i>Wharton Real Estate Review</i>, Fall 2004.","https://realestate.wharton.upenn.edu/wp-content/uploads/2017/03/498.pdf",""],
    ["Saiz, A. (2010).","The Geographic Determinants of Housing Supply. <i>Quarterly Journal of Economics</i> 125(3), 1253-1296.","",""],
    ["Terner Center for Housing Innovation (2022).","Unlocking the Potential of Missing Middle Housing.","https://ternercenter.berkeley.edu/wp-content/uploads/2022/12/Missing-Middle-Brief-December-2022.pdf",""],
    ["Terner Labs (n.d.).","Housing Policy Simulator, Data Solutions Lab.","https://housing-policy-simulator-viz.ternerlabs.org/sandiego/baseline/status_quo/total_count/",""],
    ["Topel, R. and S. Rosen (1986).","A Time-Series Model of Housing Investment in the U.S. NBER Working Paper 1818.","https://www.nber.org/papers/w1818.pdf",""],
    ["Wheaton, W. C., S. Chervachidze and G. Nechayev (2014).","Error Correction Models of MSA Housing \"Supply\" Elasticities: Implications for Price Recovery. MIT, second draft.","https://economics.mit.edu/research/publications/error-correction-models-msa-housing-supply-elasticities",""]];

  document.getElementById("paper").innerHTML = `
  <header class="paper-head">
    <div class="kicker">HousingCast working paper · Arizona</div>
    <h1>The Cash Value of Housing Reform: Pro Forma Estimates for Arizona</h1>
    <p class="paper-authors">[Authors to be added] · HousingCast team</p>
    <p class="paper-meta">Working paper, updated with every model rebuild. This version: ${esc(SITE.built)}, commit ${esc(SITE.commit||"")}. Draft: incomplete sections are marked, and each names the research still needed (<a href="#research/app-gaps">Appendix D</a>).</p>
    <p class="paper-legend"><span class="sec-status st-done">Drafted</span> <span class="sec-status st-part">Partly drafted</span> <span class="sec-status st-todo">Placeholder</span> <span class="ph-tag">To complete</span> research still to do</p>
  </header>

  <section id="sec-abstract" class="abstract"><h2>Abstract ${status("part")}</h2>
    <p>Policymakers struggle to determine whether a housing reform is worth their time and money. We ask: <b>what is the real cash value of each housing reform in Arizona, and which delivers the most?</b> We built an open-source model that forecasts how many additional housing units Arizona will permit over the next five years under current law, about ${k(Z.baseline)}, and then estimates how many more each reform would add on top of that by changing whether a typical project pays for itself in each county. The model runs for any state from free national data; for Arizona, we added a layer with the state's housing laws, city fees, land sales and tax rules. Cutting development fees in half adds about ${k(R.fee.central)} units (range ${k(R.fee.low)} to ${k(R.fee.high)}), but because homes that would have been built anyway also receive the cut, cities give up about $${(feeNetMiddle(Z, R.fee)/1e6).toFixed(1)} million in fees for each added unit. Allowing 2 to 6 units on single-family lots adds about ${k(R.mid.central)} units (${k(R.mid.low)} to ${k(R.mid.high)}), and allowing an ADU on every single-family lot adds about ${k(R.adu.central)} (${k(R.adu.low)} to ${k(R.adu.high)}), a small number because state law already allows ADUs on most lots. Both zoning reforms pay the public back, about ${money(Math.round(-R.mid.net_per_extra_home/1000)*1000)} and ${money(Math.round(-R.adu.net_per_extra_home/1000)*1000)} per added unit in taxes and fees. Each estimate is the middle of ${fmt0(Z.simulation ? Z.simulation.runs : 10000)} Monte Carlo runs, with a range covering the middle 80%. Under rules set before seeing the results, ${absLead} Every assumption is measured or tested in notebooks that anyone can rerun. <span class="ph-inline">[To add: the out-of-sample ADU test and the event study of HB 2720 (G3, G8).]</span></p>
    <p class="kw"><b>Keywords:</b> housing supply, zoning reform, accessory dwelling units, middle housing, development fees, pro forma, Arizona. <b>JEL:</b> R31, R38, R52, H71.</p></section>

  <section id="sec-intro"><h2>1 Introduction ${status("part")}</h2>
    <p>Arizona permits about ${k(baseYear)} housing units a year under current law (range ${k(bLo)} to ${k(bHi)}), and its legislature has already acted: in 2024 it required cities over 75,000 people to allow accessory dwelling units (HB 2720) and to allow middle housing near their downtowns (HB 2721), and in 2025 it extended ADUs to county land (HB 2928). The next reforms on the table, the five benchmark scenarios of the Housing Data and Technology Innovation Challenge, raise a practical question for the legislators who would pass them and the builders who would use them.</p>
    <div class="rq"><div class="kicker">Research question</div>What is the real cash value of each housing reform in Arizona, and which delivers the most?</div>
    <p>We answer from two sides. <b>For the legislator</b>, the value of a reform is the number of housing units it adds over five years against current law, and what the public gives up or gets back for each added unit (Section 4.5). <b>For the developer</b>, it is how much the reform changes whether a typical project pays for itself, in dollars per unit. Every figure carries a range and the input that moves it most, and the reforms are compared by rules written down before the comparison (Section 4.6).</p>
    <p>Our approach is a pro forma: for the typical project in each county, what it would sell or rent for, against its land, construction, soft costs and fees. The Terner Housing Policy Simulator was the foundation for this design (Terner Labs n.d.; Hawke et al. 2026): it asks, parcel by parcel, whether a project pencils. We apply the same logic statewide from free public data, so the model runs for any state, and point it at a different outcome: the cash value of each reform rather than a city's parcel forecast. Following the Handbook's guidance, we favour state-level breadth over parcel-level precision.</p>
    <p><b>Preview of results.</b> ${leaderLine} The fee cut adds units by giving the cut to every new unit, most of which would be built anyway, so it forgoes far more city revenue per added unit, money that mostly moves to builders, landowners and buyers; the zoning reforms cost the public little and pay back taxes and fees, but add units only where the typical project pays for itself (for 2-6 unit buildings, ${paysIn(Z,"mid").text}; for ADUs, ${paysIn(Z,"adu").text}).</p>
    <p><b>Contribution and related work.</b> We run no new case studies. Our contribution is a transparent model built on public data: we measure how building responds to builders' margins across every U.S. county, and set it beside published estimates (Saiz 2010; Baum-Snow and Han 2024; Topel and Rosen 1986) and Terner's simulation (Casey et al. 2022; Hawke et al. 2026); we combine it with evidence on upzoning (Freemark 2020; Greenaway-McGrevy and Phillips 2023; Rollet 2025), on fees and costs imposed on building (Burge and Ihlanfeldt 2006; Burge 2014; Ihlanfeldt and Shaughnessy 2004; Kouchekinia 2026) and on approval time (Gabriel and Kung 2024; Manville et al. 2023), with Arizona's own permits, prices and laws, in a model anyone can rerun. Where the published evidence is thin, we say so and show its effect on the range.</p>
    ${gap("G16")}
    <p><b>Roadmap.</b> Section 2 describes Arizona's setting and the reforms. Section 3 presents the data, Section 4 the model and how we decide which reform leads, Section 5 how its inputs are estimated or calibrated. Section 6 reports the results, Section 7 tests them, Section 8 discusses mechanisms, policy and limits, and Section 9 concludes.</p></section>

  <section id="sec-setting"><h2>2 Policy Setting: Arizona ${status("part")}</h2>
    <h3>2.1 Current law</h3>
    <p>The baseline includes Arizona's laws as enacted. Table 1 lists the state laws and earlier local reforms the model records.</p>
    <div class="tablewrap"><table class="ptable"><caption><b>Table 1.</b> Arizona housing laws and local reforms in the model</caption><thead><tr><th>Event</th><th>Policy</th><th>Where</th><th>Date</th><th>Citation</th></tr></thead><tbody>${ev}</tbody></table></div>
    ${gap("G17")}
    <h3>2.2 The reforms studied</h3>
    <p>We model three of the challenge's five benchmark scenarios as statewide laws. <b>ADUs:</b> one ADU allowed on every single-family lot, detached or semi-detached, at least 600 square feet, with no added parking. <b>Middle housing:</b> 2 to 6 units allowed on lots now limited to one, up to three stories. <b>Fees:</b> development fees cut by half from the Handbook's $50,000 a unit. Parking minimums and transit-oriented density are not yet modelled; the reasons are in Section 8.3.</p>
    ${gap("G19")}
    <h3>2.3 Development fees and review in Arizona</h3>
    ${gap("G1")}${gap("G2")}</section>

  <section id="sec-data"><h2>3 Data and Descriptive Statistics ${status("part")}</h2>
    <p>Every dataset is public, downloaded by script from its publisher with its address, version, date and checksum recorded (Data Provenance lists all 16). Table 2 lists the main sources.</p>
    <div class="tablewrap"><table class="ptable"><caption><b>Table 2.</b> Main data sources</caption><thead><tr><th>Source</th><th>Publisher</th><th>Used for</th></tr></thead><tbody>
      <tr><td>Building Permits Survey, by county and place, 2010-2025</td><td>U.S. Census Bureau</td><td>The baseline; housing units by building type; declared construction value per unit</td></tr>
      <tr><td>American Community Survey, 2020-2024</td><td>U.S. Census Bureau</td><td>Single-family homes, home values, rents, populations</td></tr>
      <tr><td>Land prices by county</td><td>Federal Housing Finance Agency</td><td>Land cost of the typical lot</td></tr>
      <tr><td>Survey of Construction</td><td>U.S. Census Bureau</td><td>New-home prices and sizes</td></tr>
      <tr><td>Home Mortgage Disclosure Act records</td><td>Consumer Financial Protection Bureau</td><td>Lenders' values for units in 2-4 unit buildings</td></tr>
      <tr><td>ADU permits</td><td>Cities of Mesa and Tempe; California HCD; City of Seattle</td><td>Uptake of newly legal ADUs</td></tr>
      <tr><td>Middle housing reports</td><td>City of Portland; Minneapolis (Terner Center 2022)</td><td>Uptake of newly legal 2-6 unit buildings</td></tr>
      <tr><td>State laws</td><td>Arizona Legislature</td><td>Current law in the baseline</td></tr></tbody></table></div>
    <p>Figure 1 shows Arizona's permits since 2010 and the baseline. Table 3 summarises the typical project the model builds for each county.</p>
    <figure class="fig"><svg id="pf-permits" viewBox="0 0 720 320" role="img" aria-label="Arizona housing units permitted a year by building type, 2010-2025, and the baseline"></svg>
      <figcaption><b>Figure 1.</b> Housing units permitted a year in Arizona by building type, 2010-2025 (Census Building Permits Survey), and the current-law baseline for 2026-2030: about ${k(baseYear)} a year, with each year's 80% range shaded, widening with the years ahead.</figcaption></figure>
    <div class="tablewrap"><table class="ptable"><caption><b>Table 3.</b> Arizona's counties: the typical project and its setting (model's data)</caption><thead><tr><th>Variable</th><th>Unit</th><th class="n">Counties</th><th class="n">Mean</th><th class="n">Median</th><th class="n">Min</th><th class="n">Max</th></tr></thead><tbody>
      ${stat("Single-family homes","homes",c=>c.single_family)}
      ${stat("Baseline permits, five years","units",c=>c.baseline*5)}
      ${stat("Typical lot","square feet",c=>c.lot_sqft)}
      ${stat("New house: value","dollars",c=>c.house&&c.house.value)}
      ${stat("New house: land","dollars",c=>c.house&&c.house.land)}
      ${stat("New house: construction","dollars",c=>c.house&&c.house.construction)}
      ${stat("ADU: margin per unit","dollars",c=>c.adu_room)}
      ${stat("2-6 units: margin per unit","dollars",c=>c.mid_room)}</tbody></table>
      <p class="tnote">Margin per unit is value less land, construction and soft costs, before fees. Unweighted across counties: every county counts once, so small rural counties weigh as much as Maricopa. Weighted instead by the lots each reform newly allows (the figure on the Home and Results cards), ${[R.adu,R.mid].map(s=>typicalRoom(s,Z)).filter(Boolean).map(t=>t.typical.replace(/^The/,"the").replace(/\.$/,"")).join(", and ")}. Section 6.5 gives the same figures by metro size. <span class="ph-inline">[To add: Census undercount of ADUs and middle housing, quantified for Arizona.]</span></p></div></section>

  <section id="sec-framework"><h2>4 Empirical Framework ${status("done")}</h2>
    <p>The model is a calibrated pricing model, not a causal estimate: it applies causal responses estimated elsewhere to Arizona's measured costs and prices. Section 7 tests how far that can be trusted.</p>
    <h3>4.1 The baseline</h3>
    <p>Each county keeps permitting at its average of the last three years, by building type. This method was chosen from five fixed in advance because it forecast best across every county in the country (Section 5.1). <b>Arizona:</b> each county follows the growth of its last five years, fading by a fifth each year ahead, the method that forecast Arizona's own history best; the national method is kept as a check (Section 7.2).</p>
    <h3>4.2 The typical project</h3>
    <p>For a project of kind <i>j</i> (a new house, an ADU, a building of 2 to 6 units) in county <i>c</i>, the margin per unit is</p>
    <div class="eq">margin<sub>jc</sub> = V<sub>jc</sub> − L<sub>jc</sub> − C<sub>jc</sub> − s<sub>j</sub>(L<sub>jc</sub> + C<sub>jc</sub>)<span class="eqn">(1)</span></div>
    <p>where V is the value of a new housing unit, L land per unit, C construction per unit and s<sub>j</sub> the soft-cost share for who builds it (a production builder, a homeowner or a small builder). Fees and the builder's return come out of the margin.</p>
    <h3>4.3 A reform that lowers a cost</h3>
    <div class="eq">ΔH<sub>c</sub> = B<sub>c</sub> × ε × (1 − λ) Δf ⁄ p<sub>c</sub><span class="eqn">(2)</span></div>
    <p>B<sub>c</sub> is the county's baseline housing units, Δf the fee saving per unit, λ the share absorbed by higher land prices, p<sub>c</sub> the price of a unit (by building type, blended by the county's mix) and ε the supply response.</p>
    <h3>4.4 A reform that newly allows a housing type</h3>
    <div class="eq">ΔH<sub>c</sub> = E<sub>c</sub> × u<sub>c</sub> × Σ<sub>t</sub> r<sub>t</sub>, &nbsp; u<sub>c</sub> = u<sup>central</sup> if margin<sub>jc</sub> ≥ 0, u<sup>low</sup> otherwise<span class="eqn">(3)</span></div>
    <p>E<sub>c</sub> is the number of newly eligible single-family homes, u the uptake rate per 1,000 a year and r<sub>t</sub> the share of full uptake reached in year t.</p>
    <h3>4.5 The cash value</h3>
    <div class="eq">Fees forgone = Δf × B − (f − Δf) × ΔH, &nbsp; R = Σ<sub>c</sub> ΔH<sub>c</sub> × (s<sub>c</sub> + g<sub>c</sub> + t<sub>c</sub> × ȳ<sub>c</sub>), &nbsp; given up per added unit = (Fees forgone − R) ⁄ ΔH<span class="eqn">(4)</span></div>
    <p>For the legislator: the fees forgone on every unit the baseline expects, less the fees the added units still pay, against R, what the added units pay back within the five years. In county c each added unit pays construction sales tax s<sub>c</sub> when built, the city fees g<sub>c</sub> (zoning reforms; the fee cut's remaining fees are already in its cost) and property tax t<sub>c</sub> a year from the year after it is permitted, for ȳ<sub>c</sub> years on average. The national engine counts fees and property tax at the county's effective rate (a gross floor) and no construction tax. <b>Arizona:</b> 65% of the contract taxed at the state, county and city prime contracting rates (Arizona Department of Revenue 2026a), and property tax as limited value × 10% assessment ratio × the county's average rate (Arizona Department of Revenue 2026b; notebook 22). The net figure is gross of the cost of services new housing needs. The total forgone is an upper bound and mostly a transfer: it charges every unit the challenge's benchmark fee (Arizona's cities charge a new house ${Z.house_fees ? money(Math.round(Z.house_fees[0]/100)*100)+" to "+money(Math.round(Z.house_fees[1]/100)*100) : "less"}, and apartments typically pay less per unit). That money moves to builders, landowners and buyers. The figure per added unit does not depend on the fee level, which is why the paper leads with it; below zero, the added units pay the public back. For the developer: the change in margin per unit from equation (1).</p>
    <h3>4.6 How we decide which reform leads, set in advance</h3>
    <ol><li><b>Leader.</b> One reform is clearly ahead of another when its low estimate of added units is above the other's central estimate. The reforms no other is clearly ahead of share the lead: one is a clear leader, two tie for the lead, and if all three do, no reform is a clear leader; the ranking at central settings is reported either way. Since the simulation (D-161), the low estimate is its 10th percentile and the central estimate its middle.</li>
      <li><b>Robustness.</b> For each result, the single input that moves it most, and whether moving that input from low to high changes the ranking.</li>
      <li><b>Value for money.</b> Cost per added unit and the developer's change per unit are shown next to added units; reforms are never ranked on units alone.</li></ol>
    <p class="tnote">Arizona's results existed before these rules were written, which is why the out-of-sample test is fixed in advance (Section 7.6).</p></section>

  <section id="sec-estimation"><h2>5 Estimation and Calibration ${status("part")}</h2>
    <p>The model has ${Object.keys(P).length} inputs; Table 4 shows the ${keyInputs.length} that move Arizona's results, ranked by how far each moves its result when set from its low to its high value with everything else at central settings (Section 7.3). Every input, with its unit and full source, is in <a href="#research/app-inputs">Appendix F</a>. Inputs marked "To source" are not yet used in the results.</p>
    <div class="tablewrap"><table class="ptable small"><caption><b>Table 4.</b> The inputs that move Arizona's results most</caption><thead><tr><th>Input</th><th class="n">Central</th><th class="n">Range</th><th>Status</th><th>Moves (Arizona, five years)</th><th>Source</th></tr></thead><tbody>${keyRows}</tbody></table>
      <p class="tnote">Moves: the reform's added units with this input at its low and its high value. Source: references (R) and notebooks, or the start of the source when it names neither; the full text is in <a href="#research/app-inputs">Appendix F</a>.</p></div>
    <h3>5.1 Choosing the baseline method</h3>
    <p>Five methods were fixed in advance and scored by standing in each year from 2009 to 2020 and forecasting five years ahead (Table 5). The three-year flat average missed least across every county in the country and is used for every state but Arizona. Arizona's own history favours a fading trend (it missed least on Arizona's counties), so Arizona uses it; Section 7.2 compares the two.</p>
    <div class="tablewrap"><table class="ptable"><caption><b>Table 5.</b> Baseline methods: typical miss of five-year forecasts (lower is better)</caption><thead><tr><th>Method</th><th class="n">Arizona</th><th class="n">Forecasts</th><th class="n">All U.S. counties</th><th class="n">Forecasts</th></tr></thead><tbody>
      ${A.baseline.backtest.map((r,i)=>`<tr><td>${btName(r)}</td><td class="n">${r.typical_miss.toFixed(2)}</td><td class="n">${fmt0(r.forecasts_scored)}</td><td class="n">${natBT[i]?natBT[i].typical_miss.toFixed(2):""}</td><td class="n">${natBT[i]?fmt0(natBT[i].forecasts_scored):""}</td></tr>`).join("")}</tbody></table>
      <p class="tnote">Typical miss: the median absolute log error of a county's five-year total (notebooks 01 and 14).</p></div>
    <h3>5.2 Uptake of newly legal housing types</h3>
    <p>ADU uptake comes from Arizona's own first year under HB 2720: Mesa's and Tempe's ADU permits rose over their 2019-2024 levels by about 0.44 a year per 1,000 single-family homes, scaled up by the first-year share to the built-up rate; California's rise sets the high end. Middle-housing uptake comes from Minneapolis (central) and Portland (high). Seattle's ADUs rose about 3.3 a year per 1,000 single-family homes after its 2019 reform, above every rate the model uses. Leaving each precedent out in turn and predicting it from the others passes the test fixed in advance, narrowly, and suggests the model's rates are on the low side (Section 7.6).</p>
    ${gap("G7")}
    <h3>5.3 The supply response</h3>
    <p>Terner's core insight is that the more profitable building is somewhere, the more likely housing gets built there (Casey et al. 2022). HousingCast measures it county by county: for every U.S. county with FHFA land values, next year's permits against the builder's margin (what a typical unit is worth, less its land, less its declared cost, as a share of its value), each county compared with itself across years and each year with the same year elsewhere (notebook 21; method fixed before the run, SUPPLY-CURVE). A saving worth 1% of a unit's value raises permits by ${P.supply_response_to_cost.value}% (90% interval ${P.supply_response_to_cost.low} to ${P.supply_response_to_cost.high}), from 1,053 counties, 2012-2023. Arizona uses this national figure: its own 12 counties give -0.11 (-0.87 to 0.65), not different from it, because two thirds of its permits are in Maricopa and its margins moved together, leaving too little to measure from. Older estimates run higher, mostly measuring the housing stock over decades (Saiz 2010: Phoenix 1.61; Wheaton et al. 2014: Phoenix 1.01 over ten years; Saks 2004: 0.69), as does Terner's simulation of Tucson apartments (1.6 to 4.4; Hawke et al. 2026). The limits: the margin moves mostly with prices, so this is a response to price-driven margins rather than to a cost cut alone; the values are for existing homes and declared costs understate building costs; and errors in the margin pull the slope toward zero, so the true response may be somewhat higher.</p>
    ${gap("G5")}
    <h3>5.4 Land prices and fees</h3>
    <p>The share of a fee cut absorbed by higher land prices is ${P.fee_cut_land_absorption.value} (range ${P.fee_cut_land_absorption.low} to ${P.fee_cut_land_absorption.high}), between studies that find about a tenth (Evans-Cowley et al. 2005), a sixth to a half by fee type (Burge 2014) and nearly all (Ihlanfeldt and Shaughnessy 2004).</p>
    ${gap("G6")}</section>

  <section id="sec-results"><h2>6 Results ${status("part")}</h2>
    <h3>6.1 Added units and their cash value</h3>
    <p>Table 6 reports each reform against current law over 2026-2030. Each figure is the middle of 10,000 simulated runs, each drawing every uncertain input from its own range at once, and each range runs from the 10th to the 90th percentile of the runs (Section 7.3). Reforms compete for the same lots and builders, so their effects are compared, never added.</p>
    <div class="tablewrap"><table class="ptable"><caption><b>Table 6.</b> Arizona, 2026-2030: added units and the cash value of each reform</caption><thead><tr><th>Reform</th><th class="n">Added units</th><th class="n">Range</th><th class="n">Of baseline</th><th class="n">Fees forgone, 5 years (benchmark)</th><th class="n">Paid back, 5 years</th><th class="n">Net per added unit</th><th class="n">Developer, per unit</th></tr></thead><tbody>${keys.map(resultRow).join("")}</tbody></table>
      <p class="tnote">Baseline: ${k(Z.baseline)} housing units over five years. Paid back: what the added units pay within the five years, in construction sales tax, property tax (both by Arizona's own rules) and city fees; gross of the cost of services. Net per added unit: the fees forgone less what is paid back, per added unit, the figure that does not depend on the fee level. Fees forgone: at the challenge's $50,000 benchmark, cut by half, on every unit permitted anyway; an upper bound, since Arizona's cities charge a new house less and apartments typically pay less per unit, and mostly city revenue that moves to builders, landowners and buyers. Developer: dollars saved per unit (fee cut) or margin per unit after soft costs, before fees (zoning reforms), for the typical project: the middle county weighted by the lots the reform newly allows; by metro size in Table 11. Notebook 12; model output of ${esc(S.built)}.</p></div>
    ${R.fee && Z.simulation && Z.simulation.supply_checks ? (()=>{ const f=R.fee, cut=Z.fee.benchmark*Z.fee.cut, still=Z.fee.benchmark-cut, back=f.revenue/f.central, kk=v=>"$"+fmt0(Math.round(v/1000)*1000);
      const SC=Z.simulation.supply_checks, ref=c=>c.reference?` (${({R31:"Saiz 2010",R95:"Wheaton et al. 2014"})[c.reference]||c.reference})`:"", lead=c=>c.leader?esc(LABEL[c.leader]):"none";
      return `<p><b>What the fee cut's cost is.</b> The fee cut gives ${kk(cut)} to each of the ${fmt0(Math.round(Z.baseline/100)*100)} units permitted over five years; about 1 in ${Math.round(Z.baseline/f.central)} is a unit it adds. Cities forgo about $${(f.public_cost/1e9).toFixed(1)} billion over five years. That is a budget cost, which cities must replace from other revenue or by building less of what the fees paid for; for the economy as a whole it is mostly a transfer, to builders, landowners (a fifth, at the central land share) and buyers. Divided by the added units alone, it is ${kk(feeNetMiddle(Z, f))} per added unit${feeR?` (80% range ${kk(feeR.p10)} to ${kk(feeR.p90)})`:""}: how much city revenue each extra unit takes, not resources used up. It is about the price of a new unit ÷ (the supply response × the share of the cut builders keep), less the fee still paid and what is paid back, so it rests most on the supply response. Table 10 gives it at the ends of the measured interval and at published estimates for Phoenix, which describe how the housing stock responds over years rather than yearly permits. ${(()=>{ const m=SC.find(c=>c.label==="measured"), P=SC.filter(c=>c.reference); if(!m||!P.length) return "";
        const u=P.map(c=>c.added.p50/m.added.p50), q=P.map(c=>c.net_per_unit.p50/m.net_per_unit.p50), x1=v=>v.toFixed(1);
        return `At those, the fee cut adds ${x1(Math.min(...u))} to ${x1(Math.max(...u))} times as many units at ${Math.round(Math.min(...q)*100)}% to ${Math.round(Math.max(...q)*100)}% of the cost per added unit${P.every(c=>c.leader==="fee")?", and it leads under our rule":""}.`; })()}</p>
      <div class="tablewrap"><table class="ptable small"><caption><b>Table 10.</b> Arizona: the fee cut at each supply response, every other input drawn (10,000 runs; notebook 12, section 6a)</caption><thead><tr><th>Supply response</th><th class="n">Value</th><th class="n">Added units, middle (80% range)</th><th class="n">Fees forgone per added unit, middle (80% range)</th><th>Leader under the rule</th></tr></thead><tbody>
        ${SC.map(c=>`<tr><td>${esc(c.reference?c.label:c.label.replace(/^measured/,"Measured (notebook 21)"))}</td><td class="n">${c.value.toFixed(2)}</td><td class="n">${fmt0(Math.round(c.added.p50/10)*10)} (${fmt0(Math.round(c.added.p10/10)*10)} to ${fmt0(Math.round(c.added.p90/10)*10)})</td><td class="n">${kk(c.net_per_unit.p50)} (${kk(c.net_per_unit.p10)} to ${kk(c.net_per_unit.p90)})</td><td>${lead(c)}</td></tr>`).join("")}</tbody></table>
        <p class="tnote">Measured: every U.S. county's permits against builders' margins, 2013-2023, in the units the model uses (notebook 21). Published: Wheaton, Chervachidze and Nechayev (2014), Phoenix's short-run response of the housing stock to prices; Saiz (2010), Table VI, Phoenix-Mesa's long-run response. Those measure the stock over years, so they are checks, not inputs. The middles here are computed run by run, so the measured row's differs slightly from the headline figure, which is the cost at the middle number of added units. The rule: a reform leads only if its 10th percentile is above every other reform's middle. ${(Z.spending_context||[]).length ? `Arizona's own housing programs spend about ${kk(Math.min(...Z.spending_context.map(c=>c.per_unit)))} to ${kk(Math.max(...Z.spending_context.map(c=>c.per_unit)))} of public money per unit they help build, mostly tax credits for income-restricted units, a different thing from the market-rate units a fee cut adds.` : ""}</p></div>
      <p class="tnote"><b>Illustration, not an estimate.</b> What an added unit uses up is mainly the infrastructure it needs. If the challenge's ${kk(Z.fee.benchmark)} benchmark fee were what that infrastructure costs, each added unit would need about ${kk(Z.fee.benchmark)} of it, and pay about ${kk(still)} in the fees it still owes and ${kk(back)} in taxes within five years, leaving about ${kk(Z.fee.benchmark-still-back)} per added unit. That fees equal infrastructure costs is an assumption we have not sourced.</p>`; })() : ""}
    <figure class="fig"><svg id="pf-forest" viewBox="0 0 720 170" role="img" aria-label="Added units by reform, the simulation's middle and range"></svg>
      <figcaption><b>Figure 2.</b> Added units over five years by reform: the simulation's middle (dot) and its 10th to 90th percentile (line).</figcaption></figure>
    ${nbFig("2b", "r2_cost_per_added_unit", "City fees forgone or paid back per added unit, by reform", "City fees forgone per added unit, net of what the added units pay back within five years: the fee cut at the middle of the runs with its 80% range, and what each zoning reform pays back (Table 6; notebooks 12, sections 6 and 6a, and 22).")}
    ${nbFig("2c", "r2_fee_cut_supply_response", "The fee cut's added units and cost per added unit at each supply response", "The fee cut with the supply response held at the measured value and the ends of its 90% interval, and at published estimates for Phoenix, every other input drawn: added units (left) and city fees forgone per added unit (right), middle and 80% range (Table 10; notebook 12, section 6a).")}
    <h3>6.2 Which reform delivers the most?</h3>
    <p><b>Rule 1, leader.</b> ${leaderLine}</p>
    <p><b>Rule 2, robustness.</b></p>
    <div class="tablewrap"><table class="ptable"><caption><b>Table 7.</b> The input that moves each result most, and whether it changes the ranking</caption><thead><tr><th>Reform</th><th>Input that moves it most</th><th class="n">At low</th><th class="n">At high</th><th>Ranking changes?</th></tr></thead><tbody>
      ${robust.map(r=>`<tr><td>${LABEL[r.key]}</td><td>${esc(r.input)}</td><td class="n">${k(r.low)}</td><td class="n">${k(r.high)}</td><td>${r.flips?"<b>Yes</b>":"No"}</td></tr>`).join("")}</tbody></table></div>
    <p><b>Rule 3, value for money.</b> Per dollar of public cost the zoning reforms come first: the fee cut forgoes about ${money(Math.round(feeNetMiddle(Z, R.fee)/1000)*1000)} of city fees per added unit${feeR ? ` (80% range ${money(Math.round(feeR.p10/1000)*1000)} to ${money(Math.round(feeR.p90/1000)*1000)})` : ""} after what the added units pay back, because most of the cut goes to units that would be built anyway, while 2-6 unit buildings and ADUs pay back about ${money(Math.round(-R.mid.net_per_extra_home/100)*100)} and ${money(Math.round(-R.adu.net_per_extra_home/100)*100)} per added unit. The developer's gain is largest under the fee cut (${money(R.fee.developer_per_home)} a unit) but reaches every project, including those that would have been built anyway.</p>
    <h3>6.3 Where the typical project pays for itself</h3>
    <div id="slot-map"></div><div id="slot-pencil"></div>
    ${gap("G11")}
    <h3>6.4 Inside 2-6 units: the jump from duplexes to triplexes</h3>
    <div id="slot-jump"></div>
    <p><b>Is the jump the building code? A test, not a forecast.</b> A unit in a building of three or more usually falls under the commercial building code, with fire separation and sprinklers; that may explain the jump in construction per unit, but permits do not say. Arizona's middle-housing law bars cities of 75,000 or more from requiring the commercial code or fire sprinklers for middle housing (A.R.S. § 9-462.13). Notebook 24 prices 3-6 unit buildings at the duplex's cost per unit in the four counties with such a city, and leaves the other eleven unchanged. A triplex then about breaks even in Maricopa and pays in Yuma; Pima and Coconino still fall short. The duplex stays the best size in all four, so the 2-6 units result does not change. The drop from a duplex to a triplex has three parts: construction, lower value per unit, and cheaper land per unit, which offsets some of the others. ${codeNumbers()}Construction is most of the drop in every county, but lower value per unit is a real part of it, and no building code acts on value. The construction costs come from Census permits issued in 2021-2025 (the median year's ratio), all before cities had to comply with the law (enacted in 2024; compliance by January 1, 2026), so they reflect the commercial code where it applied. The test assumes all of the construction jump is the code; those permits cannot separate it from larger units or other costs.</p>
    ${MS.length ? `<h3>6.5 By metro size: where the reforms work</h3>${metroText}${metroTable}` : ""}</section>

  <section id="sec-robust"><h2>7 Validation and Robustness ${status("part")}</h2>
    <h3>7.1 The baseline out of sample</h3>
    <p>Standing in each year from 2009 to 2020, the chosen method's five-year forecast for Arizona is compared with what was actually permitted (Figure 6). A county's own dozen past forecasts give ranges far too narrow to hold its actual, so county ranges pool every county's forecasts for the same building type (notebook 1). The state's range comes from every state's past misses for its total, all building types together: adding the types' ranges instead assumed every type booms in the same year and put Arizona's yearly top above its record of ${A.baseline.record ? fmt0(A.baseline.record.homes)+" ("+A.baseline.record.year+", the sum of Census's county permit files)" : ""}. Every one of the largest misses came from forecasts made in 2009-2012, at the bottom of the 2008 crash, which the recovery beat by two to three times; treating that as a one-off break, the ranges use only forecasts made since ${RC ? RC.start : 2013} (decided after seeing the numbers; notebook 1 shows both). Arizona's range is then about ${k(A.baseline.total.low)} to ${k(A.baseline.total.high)} a year${A.baseline.record && A.baseline.total.high < A.baseline.record.homes ? ", below its record" : ""}${RC ? `; with every year since ${RC.first} it would be ${k(RC.every_year.low)} to ${k(RC.every_year.high)}` : ""}.${RC && NAT ? ` Out of sample, against every state's total from 2017, ranges from ${RC.start} held ${held(RC.coverage.since)} (Arizona's method) and ${held(NAT.since)} (the national method, its band centred) against an 80% target, where every year gave ${held(RC.coverage.every)} and ${held(NAT.every)}.` : ""} For the national method, which every state but Arizona uses, the band is centred on the forecast (its past misses divided by their median, as the simulation does): a test written down and committed before it was run chose it from three ways to draw the band, as the one that held closest to 80% year by year (notebook 1; preregistration BAND-TEST).${A.baseline.total.years ? ` Year by year, each forecast year's band comes from the same forecasts' misses that many years ahead, so it widens from about ${k(A.baseline.total.years[0][0])} to ${k(A.baseline.total.years[0][1])} in 2026 to ${k(A.baseline.total.years[4][0])} to ${k(A.baseline.total.years[4][1])} in 2030` : ""}${RC ? `; out of sample (checked from 2013), Arizona's yearly bands held the actual ${ofn(RC.yearly[0])} one year ahead and ${ofn(RC.yearly[4])} five years ahead` : ""} (notebook 1). In Arizona's decade of growth the flat average forecast fewer housing units than were permitted in every year from 2010 to 2020, the pattern behind Arizona's preference for a trend (Section 7.2).</p>
    <figure class="fig"><svg id="pf-backtest" viewBox="0 0 720 300" role="img" aria-label="Five-year baseline forecasts against actual permits, Arizona"></svg>
      <figcaption><b>Figure 6.</b> Arizona: the baseline method's five-year forecast made in each year from 2009 to 2020 (dashed) against the housing units actually permitted in the following five years (solid).</figcaption></figure>
    <h3>7.2 The national baseline, as a check</h3>
    <div class="tablewrap"><table class="ptable"><caption><b>Table 8.</b> Every result for Arizona under its own baseline method and under the national method (notebook 14)</caption><thead><tr><th></th><th class="n">Arizona's own method (used)</th><th class="n">National method (check)</th><th class="n">Difference</th></tr></thead><tbody>
      ${BC ? [["Baseline, housing units over five years", k(BC.used.baseline), k(BC.national.baseline), diff(BC.national.baseline, BC.used.baseline)],
        ["Fee cut: added units (range)", `${k(BC.used.fee_added)} (${k(BC.used.fee_low)} to ${k(BC.used.fee_high)})`, `${k(BC.national.fee_added)} (${k(BC.national.fee_low)} to ${k(BC.national.fee_high)})`, diff(BC.national.fee_added, BC.used.fee_added)],
        ["Fee cut: fees forgone (benchmark)", big(BC.used.public_cost), big(BC.national.public_cost), diff(BC.national.public_cost, BC.used.public_cost)],
        ["Fee cut: fees forgone per added unit, gross", mil(BC.used.cost_per_added), mil(BC.national.cost_per_added), diff(BC.national.cost_per_added, BC.used.cost_per_added)],
        ["ADUs: added units", k(R.adu.central), k(R.adu.central), "none"],
        ["Middle housing: added units", k(R.mid.central), k(R.mid.central), "none"]].map(r=>`<tr><td>${r[0]}</td><td class="n">${r[1]}</td><td class="n">${r[2]}</td><td class="n">${r[3]}</td></tr>`).join("") : ""}</tbody></table>
      <p class="tnote">Only the fee cut uses the baseline. Both columns come from the same model run as every other figure (${esc(S.built)}), computed by the engine (notebook 14 checks it). ${BC ? `The national method's fee cut sits ${BC.national.fee_added >= R.fee.low && BC.national.fee_added <= R.fee.high ? "inside" : "outside"} the range the model reports for Arizona's. ${R.mid.central > Math.max(BC.used.fee_added, BC.national.fee_added) ? `Under either method the 2-6 unit reform's middle (${k(R.mid.central)}) is above the fee cut's (${k(BC.used.fee_added)} here, ${k(BC.national.fee_added)} under the national method)` : `The fee cut's middle is ${k(BC.used.fee_added)} here and ${k(BC.national.fee_added)} under the national method, against the 2-6 unit reform's ${k(R.mid.central)}`}, but each sits inside the other's range, so the order between them is not settled (Section 6.2).` : ""}</p></div>
    <h3>7.3 Sensitivity to each input</h3>
    <div id="slot-sens"></div>
    ${(()=>{ const r = Z && Z.sensitivity.find(q=>q.input.startsWith("land share by fee type")); if(!r) return "";
      const fmtH = v => fmt0(Math.round(v/10)*10);
      return `<p><b>The land share by fee type.</b> The fee cut assumes 20% of the saving goes into land prices (D-146). The studies differ by fee type: about half for water and sewer fees, none detectable for road, park and other impact fees (Burge 2014). Weighting them by what Phoenix, Tucson and Mesa charge (notebook 19) puts 41% of a cut into land in Phoenix, 42% in Mesa and 23% in Tucson. With those shares by county, Arizona's fee cut adds ${fmtH(r.low)} housing units over five years instead of ${fmtH(r.central)} (${Math.round((r.low/r.central-1)*100)}%), ${r.low > Math.max(...Z.scenarios.filter(x=>x.key!=="fee").map(x=>x.central)) ? "still the most of the three reforms" : "no longer the most of the three reforms"}. We keep the single 20% for the challenge's across-the-board cut, because it does not follow any one city's fee mix and the by-type split rests mainly on one study; the land share is revisited once more studies are checked (E4).</p>`; })()}
    <p><b>Every input at once (simulation).</b> The rows above move one input at a time. To see what the inputs do together, the model is run 10,000 times (notebook 12, section 5a; D-161). Each run draws every uncertain input from its own range: the supply response from a normal curve with its measured 90% interval (0.32 to 0.54); the inputs we set (the land share of a fee cut, the uptake rates, the ramp, the share of ADUs that are new homes, the value of new housing and soft costs) from a triangle peaking at the central value; and the baseline's miss from every state's past misses for its total, centred on the baseline's own forecast. One draw per input applies statewide. Each result is the middle of the runs, and its range is the 10th to 90th percentile (80%, D-159). Where an input's range is lopsided around its central value, the middle moves away from the result with every input central (Table 9): the land share's range runs from 0% to 80% around 20%, which lowers the fee cut's middle, and the share of ADUs that are new homes is 1.0 at the top of its range, which lowers the ADUs'.</p>
    ${Z ? `<div class="tablewrap"><table class="ptable small"><caption><b>Table 9.</b> Arizona: every input central against the simulation (10,000 runs)</caption><thead><tr><th>Reform</th><th class="n">Every input central</th><th class="n">Simulation: middle</th><th class="n">10th to 90th percentile</th><th class="n">Adds the most, share of runs</th></tr></thead><tbody>${keys.map(x=>{ const r=R[x]; return `<tr><td>${esc(LABEL[x])}</td><td class="n">${r.inputs_central!=null?fmt0(Math.round(r.inputs_central/10)*10):"n/a"}</td><td class="n">${fmt0(Math.round(r.central/10)*10)}</td><td class="n">${fmt0(Math.round(r.low/10)*10)} to ${fmt0(Math.round(r.high/10)*10)}</td><td class="n">${r.share_largest!=null?Math.round(r.share_largest*100)+"%":"n/a"}</td></tr>`; }).join("")}</tbody></table>
      <p class="tnote">Every result on this site and in this paper uses the simulation's middle and range; each county is scaled by its state's ratio, and the Simulator applies the same ratios to whatever its dials give. Model output of ${esc(S.built)}.</p></div>` : ""}
    ${Z && Z.simulation ? (()=>{ const sm=Z.simulation, fn=sm.fee_net_per_unit, usd=v=>v>=1e6?"$"+(v/1e6).toFixed(2)+" million":"$"+fmt0(Math.round(v/1000)*1000), d=k=>sm.drivers[k]&&sm.drivers[k][0];
      return `<p><b>What the runs add.</b> The city fees the fee cut forgoes per added unit, net of what the added units pay back and computed in every run, range from ${usd(fn.p10)} to ${usd(fn.p90)} (10th to 90th percentile) and exceeds $1 million in ${Math.round(sm.fee_net_over_1m*100)}% of runs. Ranking each input by how closely its draws move with each result (rank correlation, notebook 12, section 6a): the fee cut moves most with ${d("fee")[0]} (${d("fee")[1].toFixed(2)}), the 2-6 unit reform with ${d("mid")[0]} (${d("mid")[1].toFixed(2)}) and the ADUs with ${d("adu")[0]} (${d("adu")[1].toFixed(2)}).${/new housing units/.test(d("adu")[0]) ? " The last has no source yet (Table F1), so it is where new evidence would narrow the ADU range most." : ""}</p>`; })() : ""}
    <h3>7.4 Does a project's margin predict permits?</h3>
    <p>The zoning reforms assume uptake is higher where the typical project pays for itself. Across 3,093 U.S. counties (notebook 13), each $10,000 of margin for a 2-6 unit building goes with about 3.3% more permits in 2-4 unit buildings, 0.6% (standard error 0.3%) once county size and pace of building are accounted for, and 0.0% (0.33%) comparing counties within a state. The link is weak, which is why uptake is a switch between two rates rather than a smooth function of profit.</p>
    ${gap("G9")}
    <h3>7.5 Did Arizona's ADU law raise ADU permits?</h3>
    ${gap("G3")}
    ${figPh(8, "Event study: ADU permits per 1,000 single-family homes in cities covered by HB 2720 against cities not covered, by year relative to 2025, with 95% confidence intervals.", "[To come: G3.]")}
    <h3>7.6 Out-of-sample test, fixed in advance</h3>
    <p><b>Leaving one precedent out</b> (notebook 20; rule LOO-PRECEDENT, committed before the run). Each of Portland, Minneapolis, California and Seattle was predicted from the others: California at 1.03 times what it measured, Seattle 0.59, Minneapolis 1.98 and Portland 0.43. Three of four fall within a factor of two and three of four inside the rebuilt range, so it passes, narrowly. Four places measuring different things make this weak evidence. Carried onto each place's own years, the model's rates give 0.31 to 0.58 of what each measured, so the ADU and middle-housing estimates are probably low (Figure 8b).</p>
    ${nbFig("8b", "r2_leave_one_out", "Each past reform's predicted uptake against what it permitted", "Each precedent left out in turn and predicted from the others: predicted over measured, on a log scale; the shaded band is within a factor of two, the pass mark set before the run (notebook 20).")}
    <p><b>The blind test in Scottsdale</b> (notebook 25; rule BLIND-SCOTTSDALE, committed before anyone opened Scottsdale's permits and confirmed in writing by the person counting, who has not seen the prediction). It predicts Scottsdale's 2025 ADU and guest-house permits over its 2022-2024 average. The 2022-2024 counts are in; the 2025 count and the result follow. Further blind tests in Arizona's cities:</p>
    ${gap("G8")}
    <h3>7.7 External benchmarks</h3>
    <p>Terner Labs' Housing Policy Simulator forecasts for the city of Tucson that halving fees adds about 7% more multifamily units and allowing up to six units a lot about 51% (Hawke et al. 2026); for Pima County HousingCast gives ${(()=>{ const pc=Z&&Z.counties["04019"]; return pc ? `${(pc.fee_homes/pc.baseline*100).toFixed(1)}% and ${(pc.mid_homes/pc.baseline*100).toFixed(1)}%` : "smaller figures"; })()} over five years, every input central (notebook 23). On fees Terner's response per dollar saved is more than ten times ours, because it counts apartment projects near the edge of feasibility in one city; on six units a lot the gap is the typical project, which falls short in Pima, so the low uptake rate applies everywhere. The comparison is on the <a href="#audit/terner">Audit tab</a>. Broad upzonings elsewhere bracket our middle-housing uptake: Auckland permitted about 21,800 more housing units in five years after upzoning about three quarters of its residential land (Greenaway-McGrevy and Phillips 2023), while in Chicago (Freemark 2020) and New York (Rollet 2025) little was built where prices were low.</p>
    ${gap("G18")}${gap("G15")}</section>

  <section id="sec-discussion"><h2>8 Discussion ${status("part")}</h2>
    <h3>8.1 Interpreting the results</h3>
    <p>The fee cut's high cost per added unit follows from its design: it reaches every unit the baseline expects, most of which would have been built anyway. ${spendingScale(Z, R.fee.net_per_extra_home, "Arizona")} Rollet (2025) finds the same for property tax breaks on new buildings in New York, which mostly subsidise projects that would have gone ahead. The zoning reforms cost the public little and pay back taxes and fees, but they add units only where a typical project pays for itself, and ${threePlus ? `a building of three or more housing units pays in ${threePlus}` : ""} (Section 6.4). Cutting fees and allowing more housing units act on different constraints, so a combined reform may matter more than either alone (Hawke et al. 2026); we do not add them.</p>
    ${L && Ru ? `<p><b>Where the reforms reach (Section 6.5).</b> The two kinds of reform reach different places. Allowing more units adds housing mainly in the large metros, which take ${share(L.mid_share)} of the 2-6 unit reform's added units and ${share(L.adu_share)} of the ADU reform's, and only where rents and values there cover the cost to build: ${pimaOdd ? "Pima, a large metro where they do not, gains little. " : ""}In rural counties neither project pays at today's values, so allowing more there adds little until values rise or costs fall. The fee cut instead reaches every county in proportion to what it already builds, the rural counties included. So a reform's state total says less than where it lands: the zoning reforms act mostly in the large metros, the fee cut statewide.</p>` : ""}
    <h3>8.2 Implications for Arizona's legislators</h3>
    <div class="ph"><div class="ph-h"><span class="ph-tag">Writing</span> To complete: policy implications</div><p>What the results mean for the next reforms, once the gaps in Sections 5 and 7 are filled; with the cash value against bond yields (G13) and the cost of services new housing needs, to net out too (G12).</p></div>
    ${gap("G12")}${gap("G13")}
    <h3>8.3 Limitations</h3>
    <div id="slot-limits"></div>
    <h3>8.4 Beyond the model: design, infill and affordability</h3>
    ${gap("G14")}</section>

  <section id="sec-conclusion"><h2>9 Conclusion ${status("part")}</h2>
    <p>We priced three statewide housing reforms for Arizona from public data, from the legislator's and the developer's side. ${leaderLine} The fee cut adds units but forgoes a large amount of city revenue for each one, because every unit built anyway also gets the cut; that money mostly moves to builders, landowners and buyers rather than being lost; allowing ADUs and 2-6 units per lot adds units, and pays the public back in taxes and fees, where projects pay for themselves. Each reform adds only ${pct(d3.min(keys, x=>R[x].central/Z.baseline))} to ${pct(d3.max(keys, x=>R[x].central/Z.baseline))} to what Arizona builds anyway, and our own leave-one-out test says the ADU and 2-6 unit estimates are probably low (notebook 20). The model, its data and every assumption are open, so the estimates can be rerun as Arizona's data and laws change.</p>
    <p class="ph-inline">[To revise when the validation in Section 7 is complete.]</p></section>

  <section id="sec-refs"><h2>References</h2>
    <ol class="refs">${REFS.map(([a,t,u,flag])=>`<li>${a} ${u?`<a href="${u}" target="_blank" rel="noopener">${t}</a>`:t}${flag==="check"?' <span class="ph-inline">[awaiting a person\'s check]</span>':flag==="prelim"?' <span class="ph-inline">[preliminary: a citable version is needed]</span>':""}</li>`).join("")}</ol>
    <p class="tnote">Every source behind the model, not only those cited here, is in <a href="#research/sources">Appendix E</a>.</p></section>

  <section id="sec-appendix"><h2>Appendix</h2>
    <div id="slot-how"></div>
    <div id="slot-conf"></div>
    <h3 id="app-notebooks">C. The analyses behind this paper</h3>
    <p>The assumptions that shape our model are measured, chosen or tested in a notebook. The model's code lives in <code>src/</code>; each notebook calls it, asks one question, and ends with findings. Some set a default value (what a duplex costs against a house), some check the model against outside evidence (Terner's Tucson forecast, past reforms), and some test how much a result depends on an assumption (the building-code test). Anyone can rerun them from the downloaded data.</p>
    ${appendixNotebooks()}
    <h3 id="app-gaps">D. Research still to do</h3>
    <p>Every placeholder in this paper, in one list. Each is also a task in the project's priority queue.</p>
    <div class="tablewrap"><table class="ptable"><caption><b>Table D1.</b> Research gaps</caption><thead><tr><th>Gap</th><th>Section</th><th>Kind</th><th>What is needed</th><th>Carried by</th></tr></thead><tbody>${GAPS.map(g=>`<tr><td><a href="#research/gap-${g.id}">${g.id}</a></td><td>${g.sec}</td><td>${g.kind}</td><td><b>${g.what}${/[?.]$/.test(g.what)?"":"."}</b> ${g.need}</td><td>${g.task}</td></tr>`).join("")}</tbody></table></div>
    <h3 id="app-sources">E. Every source</h3>
    <p>The References above are the works this paper cites. Behind the model sit more: state laws and city fee documents, the data, and the research we drew on. They are the same lists as the Simulator's "Show all sources".</p>
    <div id="srcapp"></div>
    <h3 id="app-inputs">F. Every model input</h3>
    ${appendixInputs("The ones that move Arizona's results are in Table 4.")}
    <h3>G. Version</h3><p>This paper is rebuilt with the model. Version of ${esc(SITE.built)}, commit ${esc(SITE.commit||"")}.</p></section>`;

  drawPermits(A, baseYear, bLo, bHi);
  drawForest(keys.map(x=>({...R[x], label:LABEL[x]})));
  drawBacktest(A.baseline.checks);
  placeResultsFigures();
  drawSourcesAppendix("az", false);

  // Highlight the section being read in the bar.
  const nav = document.getElementById("paper-nav");
  const io = new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ nav.querySelectorAll("button").forEach(b=>b.classList.toggle("on", b.dataset.go===e.target.id)); } }), {rootMargin:"-30% 0px -65% 0px"});
  PAPER_NAV.forEach(([id])=>{ const e=document.getElementById(id); if(e) io.observe(e); });
}

/** Appendix E: every source, for Arizona (state and local data) or the national-data states,
 *  as a short summary that opens to the full grouped list. view is "az" or "national". */
function drawSourcesAppendix(view, open, id="srcapp"){
  const el=document.getElementById(id); if(!el) return;
  const az = view==="az", AZ = Object.values(window.STATE_DATA||{}).find(d=>d.abbr==="AZ");
  const secs = groupSources(az, az && AZ ? AZ.events : []), n = srcCounts(secs), total = d3.sum(Object.values(n));
  el.innerHTML = `${open ? `<p class="tnote">Documents marked "not yet checked" were found with AI and no person has yet confirmed they say what we use them for: do not cite them until then.</p>${srcColumns(secs)}` : `<div class="srccols">${srcPreview(secs, 3)}</div>`}
    <p style="margin-top:14px">${az ? "Arizona's state laws, city fee documents and research, with the national data every state uses." : `<span class="srcflag">national</span> Every source for the other states is national: no state-specific laws, fee documents or data have been added for them yet.`}
      ${fmt0(total)} sources: ${n["State law"]} state law, ${n["Economics"]} economics, ${n["References"]} references and ${n["Data"]} datasets, each with its years and licence.
      <a href="#" class="srcapp-toggle">${open ? "Show the short list" : `Show all ${fmt0(total)} sources`}</a></p>`;
  el.querySelectorAll("button[data-v]").forEach(b=>b.onclick=()=>drawSourcesAppendix(b.dataset.v, open, id));
  el.querySelector(".srcapp-toggle").onclick = e => { e.preventDefault(); drawSourcesAppendix(view, !open, id); };
}

/** Figure 1: housing units permitted a year by building type, stacked, with the baseline and its range for 2026-2030. */
function drawPermits(A, base, lo, hi){
  const svg = d3.select("#pf-permits"), W=720, H=320, m={l:60,r:16,t:16,b:40};
  const types = ["1","2","3-4","5+"], names = {"1":"Single-family","2":"2 units","3-4":"3-4 units","5+":"5 or more"};
  const colors = {"1":"#4f6d8f","2":"#9bb7d4","3-4":"#c9b18a","5+":"#8a6f9e"};
  const rows = A.years.map((y,i)=>Object.assign({year:y}, ...types.map(t=>({[t]:A.state_by_type[t][i]||0}))));
  const stack = d3.stack().keys(types)(rows);
  const x = d3.scaleLinear().domain([A.years[0], 2030]).range([m.l, W-m.r]);
  // Each year's forecast and its band from past misses that many years ahead (the cone); a flat band where the data predate it.
  const yrs = d3.range(2026, 2031), cone = (A.baseline.total || {}).years;
  const mid = yrs.map((yy,i)=>d3.sum(Object.keys(A.baseline.types), t=>(A.baseline.types[t].path||[])[i]||0) || base);
  const band = yrs.map((yy,i)=>cone && cone[i] ? cone[i] : [lo, hi]);
  const y = d3.scaleLinear().domain([0, Math.max(d3.max(stack[stack.length-1], d=>d[1]), d3.max(band, b=>b[1]))*1.08]).nice().range([H-m.b, m.t]);
  svg.append("g").attr("transform",`translate(0,${H-m.b})`).call(d3.axisBottom(x).ticks(10).tickFormat(d3.format("d")));
  svg.append("g").attr("transform",`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(v=>fmt0(v)));
  svg.append("g").selectAll("path").data(stack).join("path").attr("fill",d=>colors[d.key]).attr("opacity",.85)
    .attr("d", d3.area().x(d=>x(d.data.year)).y0(d=>y(d[0])).y1(d=>y(d[1])));
  svg.append("path").attr("fill","var(--accent)").attr("opacity",.15).attr("d", d3.area().x((d,i)=>x(yrs[i])).y0(d=>y(d[0])).y1(d=>y(d[1]))(band));
  svg.append("path").attr("fill","none").attr("stroke","var(--accent)").attr("stroke-width",2.5).attr("stroke-dasharray","6 4").attr("d", d3.line().x((d,i)=>x(yrs[i])).y(d=>y(d))(mid));
  svg.append("text").attr("x",x(2026)).attr("y",y(band[0][1])-6).attr("font-size",11).attr("fill","var(--ink-2)").text("Baseline, 2026-2030");
  const lg = svg.append("g").attr("transform",`translate(${m.l+8},${m.t+4})`);
  types.forEach((t,i)=>{ lg.append("rect").attr("x",i*110).attr("width",10).attr("height",10).attr("fill",colors[t]); lg.append("text").attr("x",i*110+14).attr("y",9).attr("font-size",11).text(names[t]); });
}

/** Figure 2: central estimate and range of added units for each reform. */
function drawForest(rows){
  const svg = d3.select("#pf-forest"), W=720, H=170, m={l:250,r:30,t:10,b:30};
  const x = d3.scaleLinear().domain([0, d3.max(rows,r=>r.high)*1.05]).nice().range([m.l, W-m.r]);
  const y = d3.scaleBand().domain(rows.map(r=>r.label)).range([m.t, H-m.b]).padding(.4);
  svg.append("g").attr("transform",`translate(0,${H-m.b})`).call(d3.axisBottom(x).ticks(6).tickFormat(v=>fmt0(v)));
  rows.forEach(r=>{ const cy = y(r.label)+y.bandwidth()/2;
    svg.append("text").attr("x",8).attr("y",cy+4).attr("font-size",12).text(r.label);
    svg.append("line").attr("x1",x(r.low)).attr("x2",x(r.high)).attr("y1",cy).attr("y2",cy).attr("stroke","var(--accent)").attr("stroke-width",4).attr("opacity",.5);
    svg.append("circle").attr("cx",x(r.central)).attr("cy",cy).attr("r",6).attr("fill","var(--accent)");
    svg.append("text").attr("x",x(r.high)+6).attr("y",cy+4).attr("font-size",11).attr("fill","var(--ink-2)").text(fmt0(r50(r.central))); });
}

/** Figure 3: the baseline method's five-year forecasts against actual permits. */
function drawBacktest(checks){
  const svg = d3.select("#pf-backtest"), W=720, H=300, m={l:70,r:16,t:16,b:40};
  const x = d3.scaleLinear().domain(d3.extent(checks,c=>c.origin)).range([m.l, W-m.r]);
  const y = d3.scaleLinear().domain([0, d3.max(checks,c=>Math.max(c.forecast,c.actual))*1.08]).nice().range([H-m.b, m.t]);
  svg.append("g").attr("transform",`translate(0,${H-m.b})`).call(d3.axisBottom(x).ticks(12).tickFormat(d3.format("d")));
  svg.append("g").attr("transform",`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(v=>fmt0(v)));
  const line = k => d3.line().x(c=>x(c.origin)).y(c=>y(c[k]));
  svg.append("path").datum(checks).attr("d",line("actual")).attr("fill","none").attr("stroke","var(--ink)").attr("stroke-width",2);
  svg.append("path").datum(checks).attr("d",line("forecast")).attr("fill","none").attr("stroke","var(--accent)").attr("stroke-width",2).attr("stroke-dasharray","6 4");
  svg.append("text").attr("x",m.l+8).attr("y",m.t+10).attr("font-size",11).text("Solid: actual five-year total · Dashed: forecast made in that year");
  svg.append("text").attr("x",W/2).attr("y",H-6).attr("text-anchor","middle").attr("font-size",11).attr("fill","var(--ink-2)").text("Year the forecast was made");
}

/** Draw the earlier Results figures (js/results.js) once, for Arizona, and move them into the paper. */
function placeResultsFigures(){
  const holder = document.getElementById("paper-holder");
  drawResults(holder, "rx", ["04"]);   // the paper is about Arizona only
  const secs = Array.from(holder.children);   // 0 cards, 1 map + sensitivity, 2 pencil, 3 jump, then how, limits, confounders
  const move = (node, slot, title, caption) => {
    if(!node) return;
    const h = node.querySelector("h2"); if(h){ if(title){ const n=document.createElement("h4"); n.textContent=title; h.replaceWith(n); } else h.remove(); }
    if(caption){ const c=document.createElement("p"); c.className="figcap"; c.innerHTML=caption; node.appendChild(c); }
    document.getElementById(slot).appendChild(node);
  };
  const [mapCol, sensCol] = secs[1] ? secs[1].querySelectorAll(":scope > .grid > div") : [];
  const state = holder.querySelector("#rx-layer"); if(state) state.style.marginBottom = "8px";
  move(mapCol, "slot-map", null, "<b>Figure 3.</b> Arizona counties where the typical 2-6 unit building or ADU pays for itself at central settings (switch with the buttons above the map).");
  move(secs[2], "slot-pencil", "Does it pencil?", "<b>Figure 4.</b> Margin per unit by kind of project in one county: what one unit leaves after land, construction and soft costs, before fees.");
  move(secs[3], "slot-jump", null, "<b>Figure 5.</b> Cost per unit (stacked) against value per unit for buildings of 2 to 6 units, in the county chosen in Figure 4.");
  move(sensCol, "slot-sens", null, "<b>Figure 7.</b> Added units with one input at a time moved from its low to its high value, the rest central (notebook 12, section 7).");
  const how = document.getElementById("rx-how"), conf = document.getElementById("rx-conf"), lim = document.getElementById("rx-limits");
  if(how){ document.getElementById("slot-how").appendChild(how); const h=how.querySelector("h2"); if(h) h.outerHTML = "<h3 id=\"app-how\">A. How each number is calculated</h3>"; }
  if(conf){ document.getElementById("slot-conf").appendChild(conf); const h=conf.querySelector("h2"); if(h) h.outerHTML = "<h3 id=\"app-conf\">B. Outliers and data problems, and how they are handled</h3>"; }
  if(lim){ document.getElementById("slot-limits").appendChild(lim); const h=lim.querySelector("h2"); if(h) h.remove(); }
  // Figures are numbered in reading order: 3-5 in Section 6, 6-9 in Section 7.
}
