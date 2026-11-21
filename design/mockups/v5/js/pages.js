"use strict";
/** @file Draw the Home, Research and About tabs.

   These are the dashboard's reading tabs: Home asks the question HousingCast answers (how many more
   homes would a statewide reform bring over five years, and how sure can we be?) and shows one
   result per reform; Research summarizes the plan, the method and its tests, and the notebook
   findings; About says who built it, what is real and how to reproduce it. Why it matters: it is
   what a first-time reader or judge sees before trying the numbers. */

// --- Home tab ---
RENDER.home = function(){
  const M=MODEL, D=M.st, O=M.S.origin, base=M.stateBaseLevel(), [lo,hi]=M.stateBaseRange();
  // The model's own results (window.SCENARIOS, from notebook 12) for the state shown, one tile per reform.
  const R = window.SCENARIOS && window.SCENARIOS.states[D.fips], COLORS = {fee:"--c-fees", mid:"--c-mmh", adu:"--c-adu"};
  const tiles = R ? R.scenarios.map(s=>`<a class="card tile" href="#research/results" style="border-top:4px solid var(${COLORS[s.key]})"><div class="kicker">${esc(s.label)}</div><div class="bignum" style="color:var(${COLORS[s.key]})">+${fmt0(r50(s.central))}</div><p class="sub" style="margin:2px 0 0">extra homes permitted ${O}-${O+4} · range ${fmt0(r50(s.low))} to ${fmt0(r50(s.high))}</p><p class="sub" style="margin:4px 0 0">${s.key==="fee" ? "about $"+fmt0(Math.round(s.cost_per_extra_home/1000)*1000)+" of fees forgone per extra home permitted" : "little direct cost to the public"}</p></a>`).join("") : "";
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
      <div class="step"><h3>Response</h3><p>A saving becomes extra homes permitted through published supply responses; a newly legal home type through uptake rates seen after real reforms, built up over the first years.</p></div>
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

// --- Research tab ---
const RESEARCH_SECTIONS = [["results","Results"],["overview","Question and scenarios"],["baseline","The baseline"],["costs","Costs and response"],["findings","Notebook findings"]];
RENDER.research = function(){
  document.getElementById("tab-research").innerHTML = `<div class="wrap"><section style="padding-bottom:10px"><div class="kicker">Research</div><h1>What we found, and how</h1>
    <p class="dek">The model's results for each reform first; then the question, the baseline, the costs and the notebook findings behind them. Every number comes from analysis anyone can rerun.</p><div class="subnav" id="rs-nav"></div></section><div id="rs-body"></div></div>`;
};
RENDER.research_sub = function(sub){
  // "how" is the Results section opened at "How we calculated these numbers" (linked from the Simulator).
  const cur = RESEARCH_SECTIONS.some(s=>s[0]===sub) ? sub : "results";
  subnav(document.getElementById("rs-nav"), RESEARCH_SECTIONS, cur, k=>location.hash="research/"+k);
  const el = document.getElementById("rs-body"), A=window.STATE_DATA["04"], N=window.STATE_DATA["35"], P=SITE.params, Q=(window.SCENARIOS||{}).assumptions||{};
  if(cur==="results"){ drawResults(el);
    const target = {how:"rx-how", outliers:"rx-conf"}[sub];   // linked from the Simulator's source line
    if(target) requestAnimationFrame(()=>{ const h=document.getElementById(target); if(h) h.scrollIntoView({block:"start"}); });
    return; }
  if(cur==="overview") el.innerHTML = `<section>
    <div class="card" style="font-family:var(--serif);font-size:21px;line-height:1.35">If a state adopted a given housing law, how many more homes would be permitted over the next five years than under current law, where, and how confident can we be?</div>
    <h3 style="margin-top:26px">The challenge's scenarios, as statewide laws</h3>
    <ul><li><b>ADUs:</b> one ADU allowed on every single-family lot, detached or semi-detached, at least 600 square feet, no added parking.</li><li><b>Middle housing:</b> 2 to 6 homes allowed on lots now limited to one, up to three stories.</li><li><b>Fees:</b> development fees cut by 50% from $50,000 a home.</li></ul>
    <p>These three are modelled. Parking minimums are not yet (two of their inputs have no source), and transit-oriented density is not modelled. The outcome is homes permitted. Census building-type counts miss most ADUs and middle housing, so their outcomes come from city records and reports.</p>
    <h3>Two states</h3><p><b>Arizona</b> is the worked example: current law already includes HB 2720, HB 2721 and HB 2928. <b>New Mexico</b> runs on national data alone, the thin-data demonstration. The baseline runs for every state.</p></section>`;
  if(cur==="baseline") el.innerHTML = `<section><div class="grid cols2">
    <div><h3>One method for every state, tested</h3><p>Each county keeps permitting at its average of the last three years. Five methods were fixed in advance: a flat average of the last 3 or 5 years, a growth rate fitted to the last 5 or 10 years (capped at 15% a year), and a 5-year growth rate that fades each year ahead. Standing in each year from 2009 to 2020, each forecast five years ahead; scored on every county in the country, the 3-year average missed least, and it did best in the years since COVID. Each state's own scores:</p>
      <div class="tablewrap"><table><thead><tr><th>Method</th><th class="n">Arizona</th><th class="n">New Mexico</th></tr></thead><tbody>${A.baseline.backtest.map((r,i)=>`<tr><td>${r.method==="trend"?"Trend":r.method==="damped"?"Fading trend":"Average"}, last ${r.years} years</td><td class="n">${r.typical_miss.toFixed(2)}</td><td class="n">${N.baseline.backtest[i].typical_miss.toFixed(2)}</td></tr>`).join("")}</tbody></table></div>
      <p class="sub">Typical miss, lower is better. Arizona's own history favours the fading trend; using it instead would lower Arizona's baseline by 16% and the fee cut's extra homes by 15%, inside the fee cut's reported range, and leave ADUs, middle housing and the reforms' ranking unchanged. Notebook 14.</p></div>
    <div><h3>Ranges that hold</h3><p>A county's own dozen past forecasts gave ranges that held the actual only 37-55% of the time out of sample. Pooled across counties by building type, 70-87%. For the state, every state's statewide forecasts held 64-75%: slightly narrow, which we report.</p>
      <h3>Why these windows and the cap</h3><ul><li>"The current trend" depends on how far back you look: Arizona's 5- and 10-year trends point opposite ways.</li><li>The 15% cap sits inside Arizona's real swings (-20% to +24% a year for single-family homes).</li><li>Testing from 2009 covers the crash, the recovery, the 2021 peak and the decline since.</li></ul>
      <p class="sub">A flat average misses lasting growth or decline: Arizona grew steadily for a decade, which is why its own history favours a trend. Notebooks 01 and 14.</p></div></div>
    <div class="card" style="margin-top:20px"><h3 style="margin-top:0">Is the difference significant?</h3>
      <p>Arizona's own history favours a fading trend (typical miss 0.34, against 0.48 for the national method). Every result for Arizona, under each:</p>
      <div class="tablewrap"><table><thead><tr><th></th><th class="n">National method (used)</th><th class="n">Arizona's best fit</th><th class="n">Difference</th></tr></thead><tbody>
      <tr><td>Baseline, homes over five years</td><td class="n">282,600</td><td class="n">236,500</td><td class="n">−16%</td></tr>
      <tr><td>Fee cut: extra homes (range)</td><td class="n">15,530 (4,660 to 24,850)</td><td class="n">13,080 (3,920 to 20,930)</td><td class="n">−16%</td></tr>
      <tr><td>Fee cut: public cost</td><td class="n">$6.7 billion</td><td class="n">$5.6 billion</td><td class="n">−16%</td></tr>
      <tr><td>Fee cut: cost per extra home</td><td class="n">$430,000</td><td class="n">$427,000</td><td class="n">−1%</td></tr>
      <tr><td>ADUs: extra homes</td><td class="n">1,080</td><td class="n">1,080</td><td class="n">none</td></tr>
      <tr><td>Middle housing: extra homes</td><td class="n">5,240</td><td class="n">5,240</td><td class="n">none</td></tr>
      </tbody></table></div>
      <p><b>No, not for the analysis.</b> Only the fee cut uses the baseline (its extra homes scale with it); ADUs and middle housing come from lots and uptake. The fee cut's change is 12% of the width of the range the model already reports for it, which comes from the supply response, a far larger uncertainty than the baseline method. The cost per extra home barely moves, and the three reforms rank the same. Notebook 14, section 6.</p></div></section>`;
  // Both sentences below are computed from the model's output (window.SCENARIOS), so they cannot go stale.
  const AZ = ((window.SCENARIOS||{}).states||{})["04"], pc = x => (x*100).toFixed(1)+"%";
  const penciled = () => {
    if(!AZ) return "";
    const cs = Object.values(AZ.counties), cost = h => h.land + h.construction + h["soft costs"], m = P.required_margin.value;
    const covers = cs.filter(c => c.house.value >= cost(c.house)), clears = cs.filter(c => c.house.value >= cost(c.house)*(1+m));
    return `In ${covers.length} of Arizona's ${cs.length} counties a typical new house now sells for more than it costs to build; in ${clears.length} it also clears the ${Math.round(m*100)}% margin a builder needs (${clears.map(c=>c.name.replace(" County","")).join(", ")}).`;
  };
  const feeLine = () => {
    const F = AZ && AZ.scenarios.find(s => s.key==="fee"), L = Q.fee_cut_land_absorption;
    if(!F || !L) return "";
    return `The challenge's $${fmt0(AZ.fee.benchmark*AZ.fee.cut)} fee cut leaves builders $${fmt0(F.developer_per_home)} a home once ${Math.round(L.value*100)}% of it goes into land prices; set against each building type's price, that is ${pc(F.central/AZ.baseline)} more homes permitted in Arizona over five years (${pc(F.low/AZ.baseline)} to ${pc(F.high/AZ.baseline)}).`;
  };
  if(cur==="costs") el.innerHTML = `<section><div class="grid cols2">
    <div><h3>The typical project</h3><p>Construction is the value builders declare per new one-unit home (2021-2025); land is a typical lot at the county's FHFA land price; soft costs are ${Math.round(P.soft_cost_share_single_family.value*100)}% of cost for production single-family homes and ${Math.round(P.soft_cost_share.value*100)}% for infill; a builder needs a ${Math.round(P.required_margin.value*100)}% margin; homes are valued at new-home prices.</p>
      <p>The first assumptions said no county's typical new home paid for itself, though Arizona builds tens of thousands a year. New homes sold in the Mountain states (median $${fmt0(SITE.new_home_price)}) leave 12-20% of the price for soft costs and margin, against 39% those assumptions needed, so single-family soft costs were cut and homes valued as new. ${penciled()} Notebook 05; <a href="#project">Pro Forma tab</a>.</p></div>
    <div><h3>From a saving to more homes permitted</h3><p>A saving per home is set against a new home's price and multiplied by a supply response of 0.3 to 1.6 (Saiz 2010 for metro areas; Baum-Snow and Han 2024 for neighbourhoods; pending a person's check). ${feeLine()}</p>
      <h3>Uptake of a newly legal home type</h3><p>ADUs: ${Q.adu_uptake?Q.adu_uptake.value:"?"} new homes permitted a year per 1,000 newly eligible single-family homes (range ${Q.adu_uptake?Q.adu_uptake.low:"?"} to ${Q.adu_uptake?Q.adu_uptake.high:"?"}); 2 to 6 homes: ${Q.middle_housing_uptake?Q.middle_housing_uptake.value:"?"} (range ${Q.middle_housing_uptake?Q.middle_housing_uptake.low:"?"} to ${Q.middle_housing_uptake?Q.middle_housing_uptake.high:"?"}), reaching ${Math.round(P.uptake_ramp_first_year_share.value*100)}% of that in the first year. Where the typical project does not pay for itself, the low rate. <a href="#evidence">Evidence tab</a>.</p></div></div></section>`;
  if(cur==="findings") el.innerHTML = `<section><p class="dek">Each analysis is a notebook in <code>notebooks/</code> that anyone can rerun from the downloaded data. Their findings, in brief:</p>
    <div class="grid cols2">${[
      ["01 · Permits and the baseline","The tested baseline; Census counts miss middle housing (Portland's 2-4 unit permits fell to 34 in 2025 while the city reported over 1,400 middle housing and ADU homes); ranges rebuilt after an out-of-sample check."],
      ["02 · Cost and price","Counties where homes sell well above construction cost permit more (rank correlation 0.66 across 15 Arizona counties)."],
      ["03 · Uptake precedents","Portland 2.7 and Minneapolis 0.8 new homes permitted a year per 1,000 single-family homes; Mesa's and Tempe's ADUs jumped in 2025, the first year after HB 2720."],
      ["04 · Reform outcomes","California ADUs rose every year for five years after its 2020 law, from 9,000 to 42,000 a year; Seattle's roughly tripled after 2019."],
      ["05 · Building costs","A surface parking space's land is cheap ($370-$2,300 in Arizona) against a structured space ($29,000-$99,000); the reality check that set soft costs by kind of project."],
      ["06 · Supply response and uptake","The supply response range and what it implies; the uptake and first-year ramp values."],
      ["07 · Small building costs","A duplex home costs about 0.44 of a new house to build in Arizona, a home in a 3-4 unit building 0.63; ADUs in Mesa are about 600 to 875 square feet."],
      ["08 · Rents by home size","County rents by bedrooms, with utilities taken out; where a county's figure is unreliable, the state's pattern stands in."],
      ["09 · Rental values","Operating costs of small rentals (about $3,240 a home a year in 2-4 home buildings); the survey cannot set a cap rate."],
      ["10 · Property tax rates","Effective rates: Maricopa 0.44%, Pima 0.71%, Bernalillo 0.90%; a floor for new rentals."],
      ["11 · Does it pay for itself?","Each kind of project judged by who builds it; lenders' values for 2-6 home buildings; the jump from duplexes to triplexes."],
      ["12 · The scenarios","The three reforms for Arizona and New Mexico: extra homes permitted, public cost, taxes added back and what moves them."]].map(([t,d])=>`<div class="card"><h3>${t}</h3><p class="sub" style="margin:0">${d}</p></div>`).join("")}</div></section>`;
};

// --- Audit tab ---
// A placeholder for the judges' check (planning/priority_queue.md, F1): to be built.
RENDER.audit = function(){
  document.getElementById("tab-audit").innerHTML = `<div class="wrap"><section><div class="kicker">Audit</div><h1>Audit</h1></section></div>`;
};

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
