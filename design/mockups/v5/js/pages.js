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
  const tiles = M.PKEYS.map(k=>{ const p=M.POLICIES[k], t=M.SUM[k].total;
    return `<a class="card tile" href="#policy/${D.fips}" style="border-top:4px solid var(${p.color})"><div class="kicker">${p.long}</div><div class="bignum" style="color:var(${p.color})">+${fmt0(r50(t.p50))}</div><p class="sub" style="margin:2px 0 0">homes added ${O}-${O+4} · likely ${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))}</p><p class="sub" style="margin:4px 0 0">${p.desc} (${p.scn})</p></a>`; }).join("");
  const principles = [
    ["One cost engine, three views","A policy view for what a law would add, an evidence view for the reforms behind each estimate, and a project view for the typical project behind any county number.","D-111"],
    ["General by design, Arizona by example","The state is an input: laws and local data live in state packs, assumptions in one file, and the model code names no state. New Mexico shows the thin-data case.","D-122"],
    ["Proposals are statewide","Each card estimates a state law, set by policy dials from its text, beside assumption dials holding our estimates and their ranges.","D-121"],
    ["The baseline is tested, not assumed","A flat recent average and a capped recent trend are tested on twelve years of forecasts; the one that missed least leads in each state.","D-116"],
    ["Ranges that hold","Ranges were checked out of sample and rebuilt when they failed: pooled by building type for counties, from every state's forecasts for the state.","D-120"],
    ["Assumptions checked against reality","Building costs were checked against new homes actually sold; when the first assumptions said nothing could be built, they were changed and the reason recorded.","D-119"],
    ["Compare reforms; never add them","Reforms compete for the same lots and builders, so a rough bracket replaces a sum.","D-032"],
    ["Statistics, not machine learning","The data are small and the questions causal, so the analysis uses trends, backtests and before-and-after comparisons, in notebooks anyone can rerun.","D-113"]];
  document.getElementById("tab-home").innerHTML = `
<div class="wrap">
  <section class="hero">
    <div class="kicker">Statewide housing reform estimates · built for any state, Arizona by example</div>
    <h1>How many more homes would a state housing reform bring, and how sure can we be?</h1>
    <p class="dek">HousingCast estimates how many additional homes would be permitted over five years if a state allowed accessory dwelling units, allowed 2 to 6 homes on single-family lots, reduced parking minimums or cut development fees. It starts from a baseline tested on the state's own history, gives a range, and shows the evidence and the typical project behind every number.</p>
    <div class="row"><a class="btn" href="#policy">Try a policy</a><a class="btn ghost" href="#evidence">See the evidence</a><a class="btn ghost" href="#research">Read the research</a></div>
  </section>
  <section>
    <div class="row between"><h2 style="margin:0">${esc(D.name)}, ${O}-${O+4}, the challenge's scenarios ${ILL}</h2><span class="foot" style="margin:0">Each compared with current law; not to be added together.</span></div>
    <p class="sub">Under current law ${esc(D.name)} permits about ${fmt0(r50(base))} homes a year (range ${fmt0(r50(lo))} to ${fmt0(r50(hi))}, ${REAL}).</p>
    <div class="grid cols4">${tiles}</div>
  </section>
  <section>
    <h2>How it works</h2>
    <div class="grid cols3 steps">
      <div class="step"><h3>Baseline</h3><p>Census permits for every county since 2000. Two simple methods are tested on history, and the better one projects five years of current law, with a range checked out of sample.</p></div>
      <div class="step"><h3>Costs</h3><p>A typical project for each county: construction, land, parking, fees and soft costs against what new homes sell for. A policy's saving per home moves the margin.</p></div>
      <div class="step"><h3>Response</h3><p>A saving becomes extra homes through published supply responses; a newly legal home type through uptake rates seen after real reforms, built up over the first years.</p></div>
    </div>
    <div class="card" style="margin-top:18px;text-align:center;font-family:var(--serif);font-size:19px">added homes = <span style="color:var(--data)">current-law homes</span> × <span style="color:var(--accent)">response</span> × <span style="color:var(--checked)">saving ÷ price</span> &nbsp;·&nbsp; or &nbsp;<span style="color:var(--data)">newly eligible lots</span> × <span style="color:var(--accent)">uptake</span> × <span style="color:var(--checked)">ramp</span></div>
  </section>
  <section>
    <h2>Design decisions</h2>
    <p class="dek">The choices that make the numbers trustworthy. Each links to its entry in the decision log.</p>
    <div class="grid cols2">${principles.map(([t,d,id])=>`<div class="card principle"><h3>${t}</h3><p style="margin:4px 0 6px">${d}</p><div class="did">${decLink(id)}</div></div>`).join("")}</div>
  </section>
</div>`;
};

// --- Research tab ---
const RESEARCH_SECTIONS = [["overview","Question and scenarios"],["baseline","The baseline"],["costs","Costs and response"],["findings","Notebook findings"],["method","Method and limits"]];
RENDER.research = function(){
  document.getElementById("tab-research").innerHTML = `<div class="wrap"><section style="padding-bottom:10px"><div class="kicker">Research</div><h1>The research behind the numbers</h1>
    <p class="dek">The plan (plan v5), the analysis notebooks and the decision log back every number on this site. This tab summarizes them.</p><div class="subnav" id="rs-nav"></div></section><div id="rs-body"></div></div>`;
};
RENDER.research_sub = function(sub){
  const cur = RESEARCH_SECTIONS.some(s=>s[0]===sub) ? sub : "overview";
  subnav(document.getElementById("rs-nav"), RESEARCH_SECTIONS, cur, k=>location.hash="research/"+k);
  const el = document.getElementById("rs-body"), A=window.STATE_DATA["04"], N=window.STATE_DATA["35"], P=SITE.params;
  if(cur==="overview") el.innerHTML = `<section>
    <div class="card" style="font-family:var(--serif);font-size:21px;line-height:1.35">If a state adopted a given housing law, how many more homes would be permitted over the next five years than under current law, where, and how confident can we be?</div>
    <h3 style="margin-top:26px">The challenge's scenarios, as statewide laws ${decLink("D-121")}</h3>
    <ul><li><b>ADUs (SCN-1):</b> one ADU on every single-family lot, no added parking.</li><li><b>Middle housing (SCN-2):</b> 2 to 6 homes on single-family lots, up to three stories.</li><li><b>Parking (SCN-4):</b> minimum parking requirements reduced or removed.</li><li><b>Fees (SCN-5):</b> development fees cut by 50% from $50,000 a home.</li></ul>
    <p>Transit-oriented density (SCN-3) is not modelled. The outcome is homes permitted. Census building-type counts miss most ADUs and middle housing, so their outcomes come from city records and reports ${decLink("D-111")}.</p>
    <h3>Two states</h3><p><b>Arizona</b> is the worked example: current law already includes HB 2720, HB 2721 and HB 2928. <b>New Mexico</b> runs on national data alone, the thin-data demonstration ${decLink("D-122")}. The baseline runs for every state.</p></section>`;
  if(cur==="baseline") el.innerHTML = `<section><div class="grid cols2">
    <div><h3>Tested, not assumed ${decLink("D-116")}</h3><p>Four versions were fixed in advance: a flat average of the last 3 or 5 years, or a growth rate fitted to the last 5 or 10 years, capped at 15% a year. Standing in each year from 2009 to 2020, each forecast five years ahead from the years before; the one with the smallest typical miss leads.</p>
      <div class="tablewrap"><table><thead><tr><th>Method</th><th class="n">Arizona</th><th class="n">New Mexico</th></tr></thead><tbody>${A.baseline.backtest.map((r,i)=>`<tr><td>${r.method==="trend"?"Trend":"Average"}, last ${r.years} years</td><td class="n">${r.typical_miss.toFixed(2)}</td><td class="n">${N.baseline.backtest[i].typical_miss.toFixed(2)}</td></tr>`).join("")}</tbody></table></div>
      <p class="sub">Typical miss, lower is better. Arizona uses the 5-year trend; New Mexico the 3-year average. Scored on statewide totals, the same versions win.</p></div>
    <div><h3>Ranges that hold ${decLink("D-118")} ${decLink("D-120")}</h3><p>A county's own dozen past forecasts gave ranges that held the actual only 37-55% of the time out of sample. Pooled across counties by building type, 70-87%. For the state, every state's statewide forecasts held 64-75%: slightly narrow, which we report.</p>
      <h3>Why these windows and the cap</h3><ul><li>"The current trend" depends on how far back you look: Arizona's 5- and 10-year trends point opposite ways.</li><li>The 15% cap sits inside Arizona's real swings (-20% to +24% a year for single-family homes).</li><li>Testing from 2009 covers the crash, the recovery, the 2021 peak and the decline since.</li></ul>
      <p class="sub">It misses turning points: Arizona's trend is now downward, so a recovery would be missed. Notebook 01.</p></div></div></section>`;
  if(cur==="costs") el.innerHTML = `<section><div class="grid cols2">
    <div><h3>The typical project ${decLink("D-119")}</h3><p>Construction is the value builders declare per new one-unit home (2021-2025); land is a typical lot at the county's FHFA land price; soft costs are ${Math.round(P.soft_cost_share_single_family.value*100)}% of cost for production single-family homes and ${Math.round(P.soft_cost_share.value*100)}% for infill; a builder needs a ${Math.round(P.required_margin.value*100)}% margin; homes are valued at new-home prices.</p>
      <p>The first assumptions said no county's typical new home paid for itself, though Arizona builds tens of thousands a year. New homes sold in the Mountain states (median $${fmt0(SITE.new_home_price)}) leave 12-20% of the price for soft costs and margin, against 39% those assumptions needed, so single-family soft costs were cut and homes valued as new. The typical home now pencils in 6 of 14 Arizona counties, including Maricopa and Pinal. Notebook 05; <a href="#project">Project tab</a>.</p></div>
    <div><h3>From a saving to more homes</h3><p>A saving per home is set against a new home's price and multiplied by a supply response of 0.3 to 1.6 (Saiz 2010 for metro areas; Baum-Snow and Han 2024 for neighbourhoods; pending a person's check, D-112). The challenge's $25,000 fee cut is 4.5% of the price: 1.3% to 7.2% more homes.</p>
      <h3>Uptake of a newly legal home type</h3><p>${P.new_type_uptake.value} new homes a year per 1,000 single-family homes (range ${P.new_type_uptake.low} to ${P.new_type_uptake.high}), reaching ${Math.round(P.uptake_ramp_first_year_share.value*100)}% of that in the first year. <a href="#evidence">Evidence tab</a>.</p></div></div></section>`;
  if(cur==="findings") el.innerHTML = `<section><p class="dek">Each analysis is a notebook in <code>notebooks/</code> that anyone can rerun from the downloaded data ${decLink("D-113")}. Their findings, in brief:</p>
    <div class="grid cols2">${[
      ["01 · Permits and the baseline","The tested baseline; Census counts miss middle housing (Portland's 2-4 unit permits fell to 34 in 2025 while the city reported over 1,400 middle housing and ADU units); ranges rebuilt after an out-of-sample check."],
      ["02 · Cost and price","Counties where homes sell well above construction cost permit more (rank correlation 0.66 across 15 Arizona counties)."],
      ["03 · Uptake precedents","Portland 2.7 and Minneapolis 0.8 new homes a year per 1,000 single-family homes; Mesa's and Tempe's ADUs jumped in 2025, the first year after HB 2720."],
      ["04 · Reform outcomes","California ADUs rose every year for five years after its 2020 law, from 9,000 to 42,000 a year; Seattle's roughly tripled after 2019."],
      ["05 · Building costs","A surface parking space's land is cheap ($370-$2,300 in Arizona) against a structured space ($29,000-$99,000); the reality check that set soft costs by kind of project."],
      ["06 · Supply response and uptake","The supply response range and what it implies; the uptake and first-year ramp values."]].map(([t,d])=>`<div class="card"><h3>${t}</h3><p class="sub" style="margin:0">${d}</p></div>`).join("")}</div></section>`;
  if(cur==="method") el.innerHTML = `<section><div class="grid cols2">
    <div><h3>Method</h3><ol><li><b>Baseline</b> by county and building type from Census county files, tested on history (D-116, D-118, D-120).</li><li><b>Typical projects</b> by county and building type through a line-by-line pro forma (D-119).</li><li><b>Parking and fee scenarios</b> on all new housing: saving per home over price, times the supply response.</li><li><b>ADU and middle housing scenarios</b>: newly eligible lots, uptake from precedents, built up over the first years.</li><li><b>Ranges</b> from each assumption's tested range; the weakest assumption named on every card.</li></ol>
      <p class="sub">The scenario arithmetic on this site previews the engine, which is being built (PRIORITY_QUEUE item 4).</p></div>
    <div><h3>Limitations</h3><ul><li>Results are by county and statewide, not by lot.</li><li>Permits are approvals, not completions; the horizon is five years.</li><li>Scenarios can't be added together ${decLink("D-032")}.</li><li>Uptake rates come from other places; the supply response from studies of price, applied to costs.</li><li>Some assumptions are not yet sourced (parking minimums today, spaces builders keep, paving), and the cards say so.</li></ul></div></div></section>`;
};

// --- About tab ---
RENDER.about = function(){
  document.getElementById("tab-about").innerHTML = `<div class="wrap">
  <section><div class="kicker">About</div><h1>Who built this, and how to check it</h1></section>
  <section><h2>The team</h2><p class="sub">Placeholders until the team agrees what to publish (the repository is public; ${decLink("D-037")}).</p>
    <div class="grid cols3">${[["Lead developer and analyst","Builds the model, data pipeline and dashboard."],["Team member","Policy research and review."],["Team member","Policy research and review."]]
      .map(([r,d])=>`<div class="card person"><div class="avatar">?</div><div><b>[Name]</b><div class="sub" style="margin:0">${r}</div><div style="font-size:13px">${d}</div></div></div>`).join("")}</div></section>
  <section><h2>The challenge</h2><p>HousingCast is an entry in the <b>Housing Data and Technology Innovation Challenge</b>, administered by The Turnout and sponsored by Arnold Ventures. Submissions are due December 16, 2026. The challenge asks for open tools that estimate how state housing reforms would change housing production over five years, aggregated to the state.</p></section>
  <section id="about-real"><h2>What's real in this mockup</h2><div class="grid cols2">
    <div class="card"><h3>${REAL} From data or the tested model</h3><ul><li>State and county boundaries (Census, via us-atlas); city locations (Census Gazetteer)</li><li>Census permits by place, county and state, 2010-2025, for Arizona and New Mexico</li><li>Homes, values and populations (ACS 2020-2024)</li><li>The baseline, its method, range and history check (<code>src/housing_model/baseline.py</code>)</li><li>The typical new home per county (<code>proforma.py</code>), land prices (FHFA) and new-home prices (Survey of Construction)</li><li>Every assumption's value and range (<code>config/parameters.yaml</code>)</li><li>The evidence: report figures, California's and Seattle's permits, Mesa's and Tempe's ADUs</li></ul></div>
    <div class="card"><h3>${ILL} Previews until the engine runs</h3><ul><li>Every scenario result and range, and the package bracket: simple arithmetic in the page (<code>js/model.js</code>) that previews the planned engine</li><li>The split of county results among cities</li><li>Middle housing's homes-per-lot and stories dials, which change nothing yet</li></ul></div></div></section>
  <section><h2>Reproduce it</h2><p>Everything runs on a laptop with no keys and no paid services.</p>
    <pre class="cmd">scripts/get_data.sh                                   # download and log every source, with checksums
python3 design/build_dashboard_data.py GEO_DIR        # rebuild this site's data from data/raw/, config/ and src/
bash scripts/run.sh                                   # serve it on this computer only</pre>
    <p class="sub">Built from commit ${esc(SITE.commit||"")} on ${esc(SITE.built)}.</p></section>
  <section><h2>How AI is used</h2><p>AI coding assistants helped write the code and documents, and every change was reviewed and tested (disclosed in <code>docs/DISCLOSURES.md</code>). The site itself contains no AI: no assistant, no model and no calls to any AI service. An in-browser assistant from an earlier mockup was removed and recorded as future work ${decLink("D-123")}.</p></section>
  <section><h2>License and citation</h2><p>Code: Apache License 2.0. Data: each source keeps its own terms, listed in <code>docs/DATA_PROVENANCE.md</code>.</p><p class="sub">Cite as: HousingCast (2026). <i>Estimating homes permitted under statewide housing reforms.</i></p></section>
</div>`;
};
RENDER.about_sub = function(sub){ if(sub==="real") setTimeout(()=>document.getElementById("about-real").scrollIntoView(),30); };
