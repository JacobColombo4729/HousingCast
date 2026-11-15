"use strict";
/** @file Draw the Home, Research and About tabs. Content comes from window.SITE (generated from the repository).

   These are the dashboard's reading tabs: Home asks the question HousingCast answers (how many more
   homes would a housing reform bring, and how sure can we be?) and shows one estimate per reform;
   Research summarizes the questions, pre-registered hypotheses, Arizona facts and the states the
   evidence comes from; About explains who built it, what is real, how to reproduce it and how AI is
   used. Why it matters: it is what a first-time reader or judge sees before exploring the numbers. */
const SITE = window.SITE, AZD = window.AZ_DATA;
const DECLOG = "../../../planning/plan_v4/notes/decision_log.md";
/**
 * Link to an entry in the project's decision log, which records why each design choice was made.
 * @param {string} id - The entry, such as "D-031".
 * @returns {string} An HTML link that opens the decision log in a new tab.
 */
const decLink = id => `<a href="${DECLOG}" target="_blank" title="Decision log entry ${id}">${id}</a>`;

// --- Home tab ---
// The landing page: the question, the headline estimates and the design choices behind them.

/** Draw the Home tab: the question, one tile per reform, how it works and the design decisions. */
RENDER.home = function(){
  const M = MODEL, O = M.S.origin, base = M.stateBaseLevel();
  const tiles = M.PKEYS.map(k=>{ const p=M.POLICIES[k], t=M.SUM[k].total;
    return `<div class="card" style="border-top:4px solid var(${p.color})"><div class="kicker">${p.name}</div><div class="bignum" style="color:var(${p.color})">+${fmt0(r50(t.p50))}</div><p class="sub" style="margin:2px 0 0">added permits ${O}-${O+4} · likely ${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))}</p></div>`; }).join("");
  const principles = [
    ["Ranges, not single numbers","Every estimate comes with an 80% range from 10,000 simulations, and the assumptions that move it most.","D-031"],
    ["Learned elsewhere, proven here","Effects are learned from states that reformed years ago and tested on states the model never saw.","D-018"],
    ["California is a test, not a foundation","The model is trained without California, then asked to predict it.","D-004"],
    ["Pass marks committed first","Every hypothesis has a pass mark committed in git before any test ran. Failures are shown too.","D-025"],
    ["Compare reforms; never add them","Reforms compete for the same lots and builders; a rough bracket replaces a sum.","D-032"],
    ["Any state, any start year","State packs make Arizona one state among many; forecasts can start in 2027 and later.","D-036"],
    ["New data enters through gates","Contributions pass four gates and quality flags; the model updates in versioned releases.","D-039"],
    ["AI on this computer only","A local model in your browser or on Ollama answers from the project's public documents. Nothing leaves the computer, it never sees data you enter, and it never produces an estimate.","D-048"]];
  document.getElementById("tab-home").innerHTML = `
<div class="wrap">
  <section class="hero">
    <div class="kicker">Housing reform forecasts · Arizona first, built for any state</div>
    <h1>How many more homes would a housing reform bring, and how sure can we be?</h1>
    <p class="dek">HousingCast estimates how many additional homes would be permitted over five years if a state adopted a reform such as legalizing accessory dwelling units, removing parking minimums or cutting development fees. It gives a range, shows where the number comes from, and tests itself in public.</p>
    <div class="row"><a class="btn" href="#research">Read the research</a><a class="btn ghost" href="#explore">Explore Arizona</a><a class="btn ghost" href="#audit">Run the audit</a></div>
  </section>
  <section>
    <div class="row between"><h2 style="margin:0">Arizona, ${O}-${O+4} ${ILL}</h2><span class="foot" style="margin:0">Each compared with current law; not to be added together.</span></div>
    <p class="sub">Arizona permits about ${fmt0(r50(base))} homes a year (${O-5}-${O-1} average, Census).</p>
    <div class="grid cols3">${tiles}</div>
  </section>
  <section>
    <h2>How it works</h2>
    <div class="grid cols3 steps">
      <div class="step"><h3>Learn</h3><p>Measure how permitting changed in places that adopted a reform years ago: Oregon, Utah, New Hampshire, Minneapolis, Seattle and Arizona's own early-adopter cities.</p></div>
      <div class="step"><h3>Prove</h3><p>Predict places and states the model never saw, against simple benchmarks, with pass marks fixed in advance. California, Nevada and Idaho are held out as tests.</p></div>
      <div class="step"><h3>Predict</h3><p>Apply the evidence to each city and county in the target state, from its own homes, values and current law, and run the master equation 10,000 times for a range.</p></div>
    </div>
    <div class="card" style="margin-top:18px;text-align:center;font-family:var(--serif);font-size:20px">added permits = <span style="color:var(--data)">exposure</span> (homes the reform reaches) × <span style="color:var(--accent)">effect per home</span> (learned from other states)</div>
  </section>
  <section>
    <h2>Design decisions</h2>
    <p class="dek">The choices that make the numbers trustworthy. Each links to its entry in the project's decision log.</p>
    <div class="grid cols2">${principles.map(([t,d,id])=>`<div class="card principle"><h3>${t}</h3><p style="margin:4px 0 6px">${d}</p><div class="did">${decLink(id)}</div></div>`).join("")}</div>
  </section>
  <section>
    <h2>Inside HousingCast</h2>
    <div class="grid cols3">
      ${[["research","Research","Questions, hypotheses, what we found for Arizona and the evidence states."],
         ["explore","Explore","Maps, a timeline from 2010, three reforms to compare and sliders for every assumption."],
         ["data","Data","Add data or a whole state, see every source with its checksum, and the data log with quality flags."],
         ["audit","Audit","Run the preset checks yourself, add your own, and see every hypothesis and prediction."],
         ["chat","Chat","Ask Claude anything about the project, from the hypotheses to what a Monte Carlo simulation is."],
         ["about","About","The team, the challenge, how to reproduce the results, and how AI is used."]]
        .map(([h,t,d])=>`<a class="card tilelink" href="#${h}"><h3>${t}</h3><p class="sub" style="margin:0">${d}</p></a>`).join("")}
    </div>
  </section>
</div>`;
};

// --- Research tab ---
// Five sections, each reachable by its own address (#research/<section>).

const RESEARCH_SECTIONS = [["overview","Questions"],["hypotheses","Hypotheses"],["arizona","What we found for Arizona"],["evidence","Evidence states"],["method","Method and limits"]];
/** Draw the Research tab's frame; research_sub fills in the chosen section. */
RENDER.research = function(){
  document.getElementById("tab-research").innerHTML = `<div class="wrap"><section style="padding-bottom:10px"><div class="kicker">Research</div><h1>The research behind the numbers</h1>
    <p class="dek">A separate research publication backs the dashboard (${decLink("D-009")}). This tab summarizes it. Hypotheses and pass marks are the committed pre-registration, version ${SITE.prereg.version}.</p><div class="subnav" id="rs-nav"></div></section><div id="rs-body"></div></div>`;
};
/**
 * Show one Research section (questions, hypotheses, Arizona, evidence states, method).
 * @param {string} sub - The section key from the address; anything unknown shows the questions.
 */
RENDER.research_sub = function(sub){
  const cur = RESEARCH_SECTIONS.some(s=>s[0]===sub) ? sub : "overview";
  subnav(document.getElementById("rs-nav"), RESEARCH_SECTIONS, cur, k=>location.hash="research/"+k);
  const el = document.getElementById("rs-body");
  if(cur==="overview") el.innerHTML = `<section>
    <div class="card" style="font-family:var(--serif);font-size:21px;line-height:1.35">If Arizona adopted a given state-level housing reform, how many more housing units would be permitted over the next five years than under current rules, and how confident can we be?</div>
    <div class="grid cols3" style="margin-top:20px">
      <div class="card"><div class="kicker">Q1</div><h3>What did reforms do where they passed?</h3><p class="sub">How much comparable reforms changed permitting, and how that varied with local conditions. Answered by H1, H4.</p></div>
      <div class="card"><div class="kicker">Q2</div><h3>Does evidence travel between states?</h3><p class="sub">Whether relationships from some states predict states the model hasn't seen. Answered by H2, H5, H6, H7 and forward tests.</p></div>
      <div class="card"><div class="kicker">Q3</div><h3>What would it mean for Arizona?</h3><p class="sub">Five-year effects with uncertainty. Answered by H3 and the Monte Carlo ranges.</p></div>
    </div>
    <h3 style="margin-top:26px">Scenarios ${decLink("D-016")}</h3>
    <ul><li><b>ADU extension:</b> HB 2720's rules extended to cities and towns of 75,000 or fewer.</li><li><b>Parking reduction:</b> minimum parking requirements removed for new homes.</li><li><b>Development fee cut:</b> 50%, from the challenge's $50,000 benchmark to $25,000 per home.</li></ul>
    <p>The outcome is total units permitted ${decLink("D-017")}: Census building-type counts miss ADUs and most middle housing.</p></section>`;
  if(cur==="hypotheses") el.innerHTML = `<section><p class="sub">Committed ${esc(SITE.prereg_commit||SITE.prereg.confirmed)}, before any test ran. Seed ${SITE.prereg.seed}. Results appear in the <a href="#audit/hypotheses">Audit</a> tab.</p>
    ${SITE.prereg.hypotheses.map(h=>`<div class="hyp"><div class="hid">${h.id}</div><div><b>${esc(h.claim)}</b><div class="pass"><b>Test:</b> ${esc(h.test)}</div><div class="pass"><b>Pass mark:</b> ${esc(h.pass)}</div>${h.rationale?`<div class="pass" style="color:var(--muted)">${esc(h.rationale)}</div>`:""}</div><div><span class="tag ${h.tier==="Core"?"real":"ill"}" style="background:var(--bg);color:var(--ink-2)">${h.tier}</span></div></div>`).join("")}</section>`;
  if(cur==="arizona") researchArizona(el);
  if(cur==="evidence") researchEvidence(el);
  if(cur==="method") el.innerHTML = `<section><div class="grid cols2">
    <div><h3>Method</h3><ol>
      <li><b>Measure the response</b> where reforms passed: a stacked event study, with comparison places drawn first from states whose trends track the treated state.</li>
      <li><b>Find what drove it:</b> model each place's response on pre-reform conditions (2015-2019 Census, ${decLink("D-023")}); a condition counts only if it matters consistently.</li>
      <li><b>Carry it to the target state:</b> predict each place from its own conditions, flag places unlike anything in the evidence and widen their ranges. Training places can be weighted by similarity to the target ${decLink("D-008")}, kept only if that beats equal weighting (H6).</li>
      <li><b>Test it in Arizona:</b> compare predictions with what HB 2720's covered cities permitted (H3).</li></ol>
      <p>Results come from one master equation, <b>added permits = exposure × effect per home</b>, run 10,000 times with plausible inputs to give a range and a ranking of the assumptions that matter most.</p></div>
    <div><h3>Limitations</h3><ul>
      <li>Results are by city and statewide, not by neighborhood or lot.</li><li>Permits are approvals, not completions; the horizon is five years.</li>
      <li>Scenarios can't be added together ${decLink("D-032")}.</li><li>Data counts once: every fact has one record however many sources report it ${decLink("D-007")}.</li>
      <li>Total permits show whether ADU reforms raised permitting, not how many ADUs were added.</li><li>Fee and parking effects rest on published elasticities, because no state cut fees statewide.</li></ul>
      <div class="card"><h3>The publication</h3><p class="sub">Model and Assumptions Overview (up to 25 pages) and Policy Scenario Comparison (up to 4 pages). Drafted by December 10. ${ILL}</p><button class="btn ghost small" disabled>Download PDF (not yet written)</button></div></div></div></section>`;
};
/**
 * Draw "What we found for Arizona": descriptive facts and two charts from the data held (no model results).
 * @param {HTMLElement} el - The section's container.
 */
function researchArizona(el){
  const sp=AZD.state_permits, Y=AZD.years, i=y=>Y.indexOf(y);
  const base=Math.round(d3.mean([2021,2022,2023,2024,2025],y=>sp[i(y)]));
  const mar=AZD.counties["04013"], marShare=mar.permits[i(2025)]/sp[i(2025)];
  const top=AZD.places.filter(p=>!p.uninc).sort((a,b)=>b.permits[15]-a.permits[15]).slice(0,6);
  const cov=SITE.az_cities, adu=SITE.adu_counts.filter(r=>r.year>=2016);
  el.innerHTML = `<section><p class="dek">Descriptive facts from the data we hold, not model results. ${REAL}</p>
    <div class="grid cols3">
      <div class="card"><div class="kicker">Permits grew fast</div><div class="bignum">${(sp[i(2025)]/sp[i(2015)]).toFixed(2)}×</div><p class="sub">Arizona permits 2015 to 2025 (${fmt0(sp[i(2015)])} to ${fmt0(sp[i(2025)])}); peak ${fmt0(d3.max(sp))} in ${Y[sp.indexOf(d3.max(sp))]}.</p></div>
      <div class="card"><div class="kicker">The baseline</div><div class="bignum">${fmt0(base)}</div><p class="sub">permits a year, 2021-2025 average ${decLink("D-030")}; revised to current law projected forward ${decLink("D-036")}.</p></div>
      <div class="card"><div class="kicker">One county dominates</div><div class="bignum">${Math.round(marShare*100)}%</div><p class="sub">of 2025 permits were in Maricopa County.</p></div>
    </div>
    <div class="grid cols2" style="margin-top:20px">
      <div class="card"><h3>Arizona permits, 2010-2025</h3><svg id="az-hist" viewBox="0 0 520 200"></svg><p class="foot">Census Building Permits Survey, total units, all places.</p></div>
      <div class="card"><h3>ADU permits in Mesa and Tempe</h3><svg id="az-adu" viewBox="0 0 520 200"></svg><div class="legend"><span><i style="background:var(--c-adu)"></i>Mesa</span><span><i style="background:var(--data)"></i>Tempe</span><span>2026: January to early November</span></div><p class="foot">City open-data permits, cleaned by nine ordered rules (${decLink("D-014")}; ${SITE.unit_tests} unit tests). Both cities roughly doubled in 2025, the first year of HB 2720 compliance.</p></div>
    </div>
    <div class="grid cols2" style="margin-top:20px">
      <div class="card"><h3>Who HB 2720 covers</h3><p>${cov.over_75k} of ${cov.total} Arizona cities and towns are above 75,000 residents (2024 Census estimates). Extending the rules to every city would newly cover <b>${cov.newly_covered_by_threshold["0"]}</b>; to cities over 25,000, <b>${cov.newly_covered_by_threshold["25000"]}</b>.</p>
        <p class="sub">Which population count the law uses is open (O-01): with 2024 estimates Maricopa (76,654) is above 75,000.</p>
        <p>HB 2720 is modeled as a <b>loosening</b> of existing ADU rules, because most covered cities already allowed ADUs ${decLink("D-021")}.</p></div>
      <div class="card"><h3>Largest permitting places, 2025</h3><table><thead><tr><th>Place</th><th class="n">2025</th><th class="n">2021-25 avg</th></tr></thead><tbody>${top.map(p=>`<tr><td>${p.name}</td><td class="n">${fmt0(p.permits[15])}</td><td class="n">${fmt0(p.baseline_avg)}</td></tr>`).join("")}</tbody></table>
        <h3 style="margin-top:16px">Early adopters</h3><p class="sub">Queen Creek (2015), Tucson (2022) and Phoenix (2023) changed ADU rules before HB 2720. They train the model and are excluded from the H3 test ${decLink("D-026")}. Records requests for their permit data were sent November 9-11, 2026; replies pending.</p></div>
    </div></section>`;
  // Chart: Arizona permits by year, 2021 on highlighted as the baseline years.
  const svg=d3.select("#az-hist"), xs=d3.scaleBand(Y,[44,510]).padding(.2), ys=d3.scaleLinear([0,d3.max(sp)*1.08],[180,10]);
  svg.append("g").attr("class","axis").attr("transform","translate(0,180)").call(d3.axisBottom(xs).tickValues(Y.filter(y=>y%3===1)).tickFormat(d3.format("d")));
  svg.append("g").attr("class","axis").attr("transform","translate(44,0)").call(d3.axisLeft(ys).ticks(4).tickFormat(d3.format("~s")));
  svg.selectAll("rect").data(Y).join("rect").attr("x",y=>xs(y)).attr("width",xs.bandwidth()).attr("y",y=>ys(sp[i(y)])).attr("height",y=>180-ys(sp[i(y)])).attr("fill",y=>y>=2021?"var(--warn)":"var(--data)").attr("opacity",.8);
  // Chart: ADU permits in Mesa and Tempe; the line after 2025 (a partial year) is dashed.
  const a=d3.select("#az-adu"), ay=[...new Set(adu.map(r=>r.year))].sort(), ax=d3.scaleLinear(d3.extent(ay),[40,496]), amax=d3.max(adu,r=>+r.adu);
  const ays=d3.scaleLinear([0,amax*1.15],[180,10]);
  a.append("g").attr("class","axis").attr("transform","translate(0,180)").call(d3.axisBottom(ax).ticks(6).tickFormat(d3.format("d")));
  a.append("g").attr("class","axis").attr("transform","translate(40,0)").call(d3.axisLeft(ays).ticks(4));
  [["Mesa","--c-adu"],["Tempe","--data"]].forEach(([c,col])=>{ const rows=adu.filter(r=>r.city===c);
    a.append("path").attr("fill","none").attr("stroke",`var(${col})`).attr("stroke-width",2.2).attr("d",d3.line().x(r=>ax(r.year)).y(r=>ays(+r.adu))(rows.filter(r=>r.year<=2025)));
    a.append("path").attr("fill","none").attr("stroke",`var(${col})`).attr("stroke-width",2).attr("stroke-dasharray","3 3").attr("d",d3.line().x(r=>ax(r.year)).y(r=>ays(+r.adu))(rows.filter(r=>r.year>=2025)));
    a.selectAll(null).data(rows).join("circle").attr("cx",r=>ax(r.year)).attr("cy",r=>ays(+r.adu)).attr("r",3).attr("fill",`var(${col})`).append("title").text(r=>`${c} ${r.year}: ${r.adu}`); });
}
/**
 * Draw "Evidence states": a US map coloured by each state's role, and the reform events used.
 * @param {HTMLElement} el - The section's container.
 */
function researchEvidence(el){
  el.innerHTML = `<section><div class="grid cols"><div class="card"><svg id="evmap" viewBox="0 0 975 610" role="img" aria-label="United States map colored by each state's role"></svg><div class="legend" id="evlegend"></div></div><div class="card" id="evinfo"><h3>Click a state</h3><p class="sub">Each state has one role per policy (${decLink("D-018")}). Arizona is the target; Nevada is the second state pack, as a stub.</p></div></div>
    <h3 style="margin-top:24px">Reform events used ${REAL}</h3><p class="sub">From <code>config/reform_events.yaml</code> (committed ${esc(SITE.events_commit||"")}). Full list in <a href="#data/documents">Data → Documents</a>.</p>
    <div class="tablewrap"><table><thead><tr><th>State</th><th>Event</th><th>Policy</th><th>Role</th><th>Status</th></tr></thead><tbody>${SITE.events.map(e=>`<tr><td>${e.state}${e.city?" · "+esc(e.city):""}</td><td>${esc(e.citation||e.id)}</td><td>${esc(e.policy)}</td><td>${esc(e.role)}</td><td>${statusTag(e.status)}</td></tr>`).join("")}</tbody></table></div></section>`;
  const statesGeo = topojson.feature(window.US_STATES, window.US_STATES.objects.states);
  const path = d3.geoPath(d3.geoAlbersUsa().fitSize([975,610], statesGeo));
  d3.select("#evmap").append("g").selectAll("path").data(statesGeo.features).join("path").attr("class","state").attr("d",path)
    .attr("fill",d=>css(ROLE[(STATES[d.id]||[])[1]||"none"][1])).attr("tabindex",0)
    .on("click",(e,d)=>pick(d)).on("keydown",(e,d)=>{ if(e.key==="Enter"){ pick(d); } });
  document.getElementById("evlegend").innerHTML = Object.values(ROLE).map(r=>`<span><i style="background:var(${r[1]})"></i>${r[0]}</span>`).join("");
  /**
   * Show the role, reform events and readiness of the state clicked on the map.
   * @param {Object} d - The state's map feature (its id is the state FIPS code).
   */
  function pick(d){
    d3.selectAll("#evmap .state").classed("sel",x=>x.id===d.id).filter(x=>x.id===d.id).raise();
    const s=STATES[d.id], role=s?s[1]:"none", name=s?s[0]:d.properties.name, pk=PACKS[d.id];
    const evs=SITE.events.filter(e=>STATES[d.id] && e.state===({"04":"AZ","41":"OR","49":"UT","33":"NH","09":"CT","23":"ME","50":"VT","27":"MN","53":"WA","08":"CO","06":"CA","32":"NV","16":"ID"})[d.id]);
    document.getElementById("evinfo").innerHTML = `<span class="pill" style="background:var(${ROLE[role][1]});${role==="none"?"color:var(--ink-2)":""}">${ROLE[role][0]}</span><h3 style="margin-top:10px;font-size:24px">${name}</h3><p>${s?s[2]:"Not part of the evidence yet."}</p>
      ${evs.length?`<p class="sub">${evs.length} reform event${evs.length>1?"s":""}: ${evs.map(e=>esc(e.id)).join(", ")}</p>`:""}
      <a class="btn ${pk&&pk.ready?"":"ghost"}" href="#explore/${d.id}">${pk&&pk.ready?"Explore "+name:"See its readiness"}</a>`;
  }
}
/** A coloured tag for a reform event's verification status ("verified", "partly_verified" or other). */
const statusTag = s => `<span class="status ${s==="verified"?"st-pass":s==="partly_verified"?"st-rev":"st-wait"}">${esc((s||"").replace("_"," "))}</span>`;

// --- About tab ---
// Who built HousingCast, what in the mockup is real or made up, and how the AI keeps data private.

/** Draw the About tab: team, challenge, what is real, how to reproduce it and how AI is used. */
RENDER.about = function(){
  document.getElementById("tab-about").innerHTML = `<div class="wrap">
  <section><div class="kicker">About</div><h1>Who built this, and how to check it</h1></section>
  <section><h2>The team</h2><p class="sub">Placeholders until the team agrees what to publish (the repository is public; ${decLink("D-037")}).</p>
    <div class="grid cols3">${[["Lead developer and analyst","Builds the model, data pipeline and dashboard."],["Team member","Policy research and review."],["Team member","Policy research and review."]]
      .map(([r,d])=>`<div class="card person"><div class="avatar">?</div><div><b>[Name]</b><div class="sub" style="margin:0">${r}</div><div style="font-size:13px">${d}</div></div></div>`).join("")}</div></section>
  <section><h2>The challenge</h2><p>HousingCast is an entry in the <b>Housing Data and Technology Innovation Challenge</b>, administered by The Turnout and sponsored by Arnold Ventures. Submissions are due December 16, 2026. The challenge asks for open tools that estimate how state housing reforms would change housing production, for legislators and other decision-makers.</p></section>
  <section id="about-real"><h2>What's real in this mockup</h2><div class="grid cols2">
    <div class="card"><h3>${REAL} From data or the repository</h3><ul><li>State and county boundaries (Census, via us-atlas); city locations (Census Gazetteer)</li><li>Census permits by place, county and state, 2010-2025 (Arizona and Nevada)</li><li>Homes, values and populations (ACS, League of Arizona Cities and Towns)</li><li>Mesa and Tempe ADU permit counts</li><li>Reform events, hypotheses, pass marks and state packs, generated from the repository</li><li>Every check you run in the Audit tab, and the format and quality checks on data you add</li><li>Data checksums, re-verified when the mockup was built (${SITE.built})</li></ul></div>
    <div class="card"><h3>${ILL} Made up for the design</h3><ul><li>Every projection, range, bracket and slider effect (the model hasn't run)</li><li>The remaining ramp-up of HB 2720 in the baseline</li><li>Hypothesis results, sealed predictions and model health</li><li>The example data log entries, and releases</li><li>Nothing about AI: Chat, Explain and suggested checks are live answers from the local model you choose</li></ul></div></div></section>
  <section><h2>Reproduce it</h2><p>Everything runs on a laptop with no keys and no paid services.</p>
    <pre class="cmd">scripts/get_data.sh                                  # download and log every source, with checksums
python3 -I design/build_mockup_data.py GEO_DIR       # rebuild this mockup's data from data/raw/ and config/</pre>
    <p class="sub">The real tool adds the model run and an audit bundle with the expected results checksum (A2). Built from commit ${esc(SITE.commit||"")}.</p></section>
  <section><h2>How AI is used</h2><div class="grid cols2">
    <div><p>The <b>✦ Ask AI</b> sidebar (any tab), the <a href="#chat">Chat</a> tab, the <b>✦ Explain</b> buttons beside results, and the checks suggested in the Audit tab use a model <b>on this computer only</b> ${decLink("D-048")}:</p>
      <ul><li><b>In this browser:</b> a small open model (Qwen3, Phi-4 mini or SmolLM2; Apache 2.0 or MIT), downloaded once from AI setup ${decLink("D-049")} and run through WebGPU. Nothing else to install.</li>
        <li><b>Ollama on this computer:</b> any model you've pulled, or one of the suggested models, downloaded from AI setup. Ollama's cloud models, which send prompts to ollama.com, are hidden.</li></ul>
      <p>There are no third-party AI services and no web access. In the chat, <code>/check</code> drafts a check that you approve before it's added, and <code>/data</code> opens an intake card for a file on this computer.</p>
      <p>AI explains, answers questions and suggests. <b>It never produces, adjusts or chooses an estimate, a weight or a pass mark</b> ${decLink("D-040")}.</p></div>
    <div class="limits"><b>How your data is protected.</b>
      <ul style="margin:6px 0 0;padding-left:18px">
        <li>AI runs only when the dashboard is started with <code>make run</code> (or <code>bash scripts/run.sh</code>). That server listens on this computer only, serves only the dashboard's own files, and sends a security policy that stops the page from connecting anywhere except itself and Ollama on this computer. Opened straight from disk, the dashboard works but AI stays off.</li>
        <li>The one time anything uses the internet is when you select <b>Download</b> in AI setup: the server (or Ollama) fetches a model from a fixed list of public files and sends nothing about you or your data. The page itself still can't reach the internet, and other websites can't start a download.</li>
        <li>The AI sees only the public project documents and the dashboard's public and illustrative figures. It never sees files you add, the data log, state-pack drafts or their contents.</li>
        <li>Nothing is saved: submissions, drafts, checks and chats live in memory and end when you reload. Use the download buttons to keep them.</li>
        <li>Browser extensions can read any page. For confidential work, use a browser profile with no extensions.</li></ul></div></div></section>
  <section><h2>License and citation</h2><p>Code: Apache License 2.0. Data: each source keeps its own terms, listed in <a href="#data/digest">Data → Digest</a>.</p><p class="sub">Cite as: HousingCast (2026). <i>Forecasting housing permits under state reforms.</i> Version and commit shown in the Audit tab.</p></section>
</div>`;
};
/** Handle an About sub-address: #about/real scrolls to "What's real in this mockup". */
RENDER.about_sub = function(sub){ if(sub==="real") setTimeout(()=>document.getElementById("about-real").scrollIntoView(),30); };
