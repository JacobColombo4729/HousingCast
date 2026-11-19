"use strict";
/** @file Draw the Research tab's Results section: the model's own scenario results for each state (D-132, D-138).

   Reads window.SCENARIOS, written by design/export_scenarios.py from notebook 12, and the county
   maps in window.STATE_DATA. For each scenario it shows the added units permitted over five years with their
   range, the public's cost per added unit, the property taxes added back and the developer's dollars
   per home; a county map of where the typical ADU or 2-6 home building pays for itself; and which
   inputs move each result most. Why it matters: these are the numbers the core question asks for. */
function drawResults(el){
  const S = window.SCENARIOS;
  if(!S){ el.innerHTML = `<section><p>No scenario results yet: run <code>python3 design/export_scenarios.py</code>.</p></section>`; return; }
  const money = n => n == null ? "n/a" : (n < 0 ? "-$" : "$") + fmt0(Math.abs(n));
  const big = n => n >= 1e9 ? "$" + (n/1e9).toFixed(1) + " billion" : n >= 1e6 ? "$" + (n/1e6).toFixed(1) + " million" : money(n);
  const NOTES = {fee: "Most homes at central settings, but the highest cost to the public per added unit: every unit the baseline expects gets the cut.",
                 mid: "Duplexes do the work; 3 to 6 home buildings fall short in most places (land is cheap, and cost per home jumps at three homes).",
                 adu: "Arizona's large cities already allow ADUs; the typical ADU pays for itself by renting only where rents are high relative to building costs."};
  let fips = "04", layer = "mid";
  el.innerHTML = `<section>
    <h2>Results: the cash value of three reforms ${REAL}</h2>
    <p class="dek">Three of the challenge’s five benchmark reforms, applied to each state’s current law.</p>
    <p class="dek">Added units permitted over five years (2026-2030) against current law, by the model (notebook 12). A unit permitted is a housing unit approved for construction by a building permit (a fourplex is 4); most are finished a year or more later, and some never are. The ranges run from the low to the high setting of every assumption at once. Built ${esc(S.built)} from commit ${esc(S.commit)}.</p>
    <div class="subnav" id="rx-state"></div>
    <div class="grid cols3" id="rx-cards" style="margin-top:16px"></div>
    <p class="dek" id="rx-rank" style="margin-top:12px"></p>
  </section>
  <section><div class="grid cols2">
    <div><h2>Where the typical project pays for itself</h2><div class="subnav" id="rx-layer"></div>
      <svg id="rx-map" viewBox="0 0 520 560" style="width:100%;max-width:520px" role="img" aria-label="County map"></svg>
      <div class="legend"><span><i style="background:var(--checked)"></i>Pays for itself (central uptake rate)</span><span><i style="background:#c0504d"></i>Falls short (low uptake rate)</span><span><i style="background:var(--rule)"></i>No data</span></div>
      <p class="dek" id="rx-mapnote"></p></div>
    <div><h2>Which inputs move each result most</h2><p class="dek">One input at a time from its low to its high end, the rest at their central values (notebook 12, section 7).</p><div id="rx-sens"></div></div>
  </div></section>
  <section>
    <h2>Does it pencil?</h2>
    <p class="dek">What one home leaves, in dollars, after its land, construction and soft costs, before fees: positive means the typical project pays for itself in this county, negative how far it falls short (notebook 12, section 4b).</p>
    <div class="grid cols2">
      <div><label for="rx-county" class="dek">County </label><select id="rx-county"></select>
        <svg id="rx-pencil" viewBox="0 0 620 300" style="width:100%" role="img" aria-label="Room per home by kind of project"></svg></div>
      <div id="rx-pencil-note" class="dek"></div>
    </div>
  </section>
  <section>
    <h2>Inside 2-6 homes: the jump from duplexes to triplexes</h2>
    <p class="dek">The results above treat 2 to 6 homes as one reform, as the challenge does. Inside it, what a typical project leaves changes sharply between 2 and 3 homes. Each bar is what one home costs, before fees; the dot is what it is worth (same county as above).</p>
    <div class="grid cols2">
      <div><svg id="rx-jump" viewBox="0 0 620 340" style="width:100%" role="img" aria-label="Cost and value per home by building size"></svg>
        <div class="legend"><span><i style="background:#9bb7d4"></i>Land</span><span><i style="background:#4f6d8f"></i>Construction</span><span><i style="background:#c9b18a"></i>Soft costs (30%)</span><span><i style="background:var(--ink);border-radius:50%"></i>Value per home</span></div></div>
      <div id="rx-why"></div>
    </div>
  </section>
  <section id="rx-how"></section>
  <section id="rx-limits"></section>`;

  /** Draw one scenario card: central homes, a range bar, and the cash value lines. */
  function card(s, max, stateName){
    const W = 260, x = v => 10 + (W - 20) * v / max;
    const cost = s.key === "fee" ? `${money(Math.round(s.cost_per_extra_home / 1000) * 1000)} of fees forgone per added unit (net; ${big(s.public_cost)} over five years)` : "Little direct cost to the public";
    return `<div class="card" style="position:relative"><h3>${esc(s.label)}</h3>
      <button class="scopebtn" aria-expanded="false" aria-label="Where this reform applies in ${esc(stateName)}">Where it applies ▾</button>
      <div class="scopepop" role="dialog" hidden><b>In ${esc(stateName)}:</b> ${esc(s.applied)}</div>
      <div style="font-size:32px;font-weight:700">+${fmt0(r50(s.central))} <span style="font-size:14px;font-weight:400">homes</span></div>
      <svg viewBox="0 0 ${W} 28" style="width:100%" aria-label="Range ${fmt0(s.low)} to ${fmt0(s.high)}">
        <line x1="${x(s.low)}" x2="${x(s.high)}" y1="14" y2="14" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" opacity=".35"/>
        <circle cx="${x(s.central)}" cy="14" r="6" fill="var(--accent)"/></svg>
      <div class="dek">Range ${fmt0(r50(s.low))} to ${fmt0(r50(s.high))}</div>
      <p><b>Public cost:</b> ${cost}</p>
      <p><b>Property taxes added back:</b> at least ${big(s.taxes_a_year)} a year once built</p>
      <p><b>Developer:</b> ${s.key === "fee" ? money(s.developer_per_home) + " saved per home" : (s.developer_per_home >= 0 ? money(s.developer_per_home) + " of room per home" : money(-s.developer_per_home) + " short per home") + " (typical county, after soft costs)"}</p>
      <p class="dek">${NOTES[s.key]}</p></div>`;
  }

  /** Colour each county by whether the typical project of the chosen kind pays for itself. */
  function drawMap(){
    const D = window.STATE_DATA[fips], R = S.states[fips].counties, svg = d3.select("#rx-map");
    svg.selectAll("*").remove();
    const geo = topojson.feature(D.topology, D.topology.objects.counties);
    const path = d3.geoPath(d3.geoMercator().fitSize([520, 560], geo));
    const key = layer === "mid" ? "mid_room" : "adu_room";
    svg.append("g").selectAll("path").data(geo.features).join("path").attr("d", path)
      .attr("stroke", "var(--surface)").attr("stroke-width", 1)
      .attr("fill", f => { const c = R[f.id]; return !c || c[key] == null ? "var(--rule)" : c[key] >= 0 ? "var(--checked)" : "#c0504d"; })
      .append("title").text(f => { const c = R[f.id]; if(!c) return "No data";
        const room = c[key] == null ? "no data" : (c[key] >= 0 ? money(c[key]) + " of room" : money(-c[key]) + " short") + " per home after soft costs";
        const homes = layer === "mid" ? c.mid_homes : c.adu_homes;
        return `${c.name}: ${room}; about ${fmt0(homes)} added units permitted over five years` + (layer === "mid" && c.values_from && c.values_from !== "county" ? " (state lenders' values, scaled: less certain)" : ""); });
    const counts = Object.values(R).filter(c => c[key] != null), pays = counts.filter(c => c[key] >= 0).length;
    document.getElementById("rx-mapnote").textContent = `${pays} of ${counts.length} counties pay for themselves at central settings (midpoint value of new homes, 30% soft costs). Hover a county for its room per home.`;
  }

  /** Draw horizontal low-to-high bars for each input, largest spread first, one block per scenario. */
  function drawSensitivity(){
    const rows = S.states[fips].sensitivity, names = {"2-6": "2-6 homes", "ADU": "ADUs", "fee cut": "Fee cut"};
    document.getElementById("rx-sens").innerHTML = ["fee cut", "2-6", "ADU"].map(sc => {
      const r = rows.filter(x => x.scenario === sc).sort((a, b) => (b.high - b.low) - (a.high - a.low));
      if(!r.length) return "";
      const max = Math.max(...r.map(x => x.high)), W = 300, x = v => 4 + (W - 8) * v / max;
      return `<h3 style="margin-top:14px">${names[sc]}</h3>` + r.map(v => `<div style="display:grid;grid-template-columns:200px 1fr;gap:8px;align-items:center;font-size:13px">
        <span>${esc(v.input)}</span>
        <svg viewBox="0 0 ${W} 18" style="width:100%"><rect x="${x(Math.min(v.low, v.high))}" y="4" width="${Math.max(2, Math.abs(x(v.high) - x(v.low)))}" height="10" fill="var(--accent)" opacity=".45"/>
        <line x1="${x(v.central)}" x2="${x(v.central)}" y1="1" y2="17" stroke="var(--ink, #222)" stroke-width="2"/>
        <title>${esc(v.input)}: ${fmt0(v.low)} to ${fmt0(v.high)} (central ${fmt0(v.central)})</title></svg></div>`).join("");
    }).join("");
  }

  /** Draw cost per home (stacked) against value per home for 2 to 6 homes in one county, and explain the jump. */
  function drawJump(county){
    const st = S.states[fips], c = st.counties[county], svg = d3.select("#rx-jump");
    svg.selectAll("*").remove();
    const order = Object.keys(c.sizes).sort();
    const label = {house: "New house", adu: "ADU"}, P = k => k === "house" ? {...c.house, measured: true} : k === "adu" ? {...c.adu, measured: true} : c.sizes[k];
    const sizes = order.filter(k => P(k) && P(k).value != null);
    const cost = h => P(h).land + P(h).construction + P(h)["soft costs"];
    const W = 620, H = 340, m = {l: 64, r: 10, t: 34, b: 44};
    const x = d3.scaleBand().domain(sizes).range([m.l, W - m.r]).padding(0.32);
    const y = d3.scaleLinear().domain([0, d3.max(sizes, h => Math.max(cost(h), P(h).value)) * 1.12]).nice().range([H - m.b, m.t]);
    svg.append("g").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(v => "$" + v / 1000 + "k")).call(g => g.select(".domain").remove());
    svg.append("g").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickFormat(h => label[h] || `${h} homes`)).call(g => g.select(".domain").remove());
    const colors = {land: "#9bb7d4", construction: "#4f6d8f", "soft costs": "#c9b18a"};
    sizes.forEach(h => {
      let y0 = 0; const g = svg.append("g").attr("opacity", P(h).measured ? 1 : 0.5);
      ["land", "construction", "soft costs"].forEach(k => { g.append("rect").attr("x", x(h)).attr("width", x.bandwidth())
        .attr("y", y(y0 + P(h)[k])).attr("height", y(y0) - y(y0 + P(h)[k])).attr("fill", colors[k])
        .append("title").text(`${k}: ${money(P(h)[k])} a home`); y0 += P(h)[k]; });
      const room = P(h).value - cost(h);
      g.append("circle").attr("cx", x(h) + x.bandwidth() / 2).attr("cy", y(P(h).value)).attr("r", 6).attr("fill", "var(--ink)").append("title").text(`Value: ${money(P(h).value)} a home`);
      g.append("text").attr("x", x(h) + x.bandwidth() / 2).attr("y", y(Math.max(cost(h), P(h).value)) - 12).attr("text-anchor", "middle")
        .attr("font-size", 12).attr("font-weight", 700).attr("fill", room >= 0 ? "var(--checked)" : "#c0504d")
        .text((room >= 0 ? "+" : "-") + "$" + fmt0(Math.abs(room) / 1000) + "k");
      if(!P(h).measured) g.append("text").attr("x", x(h) + x.bandwidth() / 2).attr("y", H - 6).attr("text-anchor", "middle").attr("font-size", 10).attr("fill", "var(--ink-2)").text("bracketed");
    });
    const two = P("2"), three = P("3"), r2 = two.value - cost(2), r3 = three.value - cost(3), ratio = st.small_building_ratio, pm = st.permits_a_year;
    const pct = (a, b) => Math.round((b / a - 1) * 100);
    const reversed = ratio["2"] >= ratio["3"];
    const maxP = Math.max(pm["1"], pm["2"], pm["3-4"]), bar = (label, v) => `<div style="display:grid;grid-template-columns:150px 1fr 60px;gap:8px;align-items:center;font-size:13px"><span>${label}</span><span style="background:var(--accent);opacity:.5;height:10px;width:${Math.max(1, 100 * v / maxP)}%"></span><span>${fmt0(v)}</span></div>`;
    document.getElementById("rx-why").innerHTML = `<h3>${esc(c.name)}: room per home ${money(r2)} for a duplex, ${money(r3)} for a triplex</h3>

      ${reversed ? `<p>In ${esc(window.STATE_DATA[fips].name)} the jump runs the other way: the state's duplex cost ratio (${ratio["2"].toFixed(2)}, from few homes) is above the 3-4 unit ratio it uses (${ratio["3"].toFixed(2)}, national), so a triplex comes out less short than a duplex. Every size falls short, because lenders' values are low against building costs.</p>` :
      `<ul>
        <li><b>Construction per home jumps ${pct(two.construction, three.construction)}%</b> (${money(two.construction)} to ${money(three.construction)}): builders declare a home in a 3-4 unit building at ${ratio["3"].toFixed(2)} of a new house's cost, a duplex home at ${ratio["2"].toFixed(2)} (Census permits, median year). A likely reason, not yet checked: three or more homes usually fall under the commercial building code (fire separation, sprinklers).</li>
        <li><b>Sharing the lot saves little:</b> land per home falls only from ${money(two.land)} to ${money(three.land)}, because land is cheap here.</li>
        <li><b>Value per home falls</b> from ${money(two.value)} to ${money(three.value)}: homes in bigger buildings are smaller (lenders' values, HMDA).</li>
        <li><b>Beyond three homes</b> cost per home stays flat while value keeps falling, so 4 to 6 home buildings do slightly worse (5 and 6 are bracketed, not measured).</li>
        <li><b>HB 2721</b> bars cities from requiring the commercial code or sprinklers for middle housing, which could narrow the jump where it applies; the ratio comes from permits before it.</li>
      </ul>`}
      <p><b>Builders' choices agree.</b> Units permitted a year in ${esc(window.STATE_DATA[fips].name)}, 2021-2025:</p>
      ${bar("Houses", pm["1"])}${bar("Duplex homes", pm["2"])}${bar("Homes in 3-4 unit buildings", pm["3-4"])}`;
  }

  /** Room per home for a new house, an ADU and each 2-6 home building size, as diverging bars. */
  function drawPencil(county){
    const c = S.states[fips].counties[county], svg = d3.select("#rx-pencil");
    svg.selectAll("*").remove();
    const room = p => p.value - p.land - p.construction - p["soft costs"];
    const rows = [["New house", room(c.house), true], ["ADU", room(c.adu), true],
      ...Object.keys(c.sizes).sort().map(h => [`${h} homes`, room(c.sizes[h]), !!c.sizes[h].measured])];
    const W = 620, H = 300, m = {l: 150, r: 70, t: 10, b: 20};
    const ext = d3.max(rows, r => Math.abs(r[1])) * 1.05;
    const x = d3.scaleLinear().domain([-ext, ext]).range([m.l, W - m.r]), y = d3.scaleBand().domain(rows.map(r => r[0])).range([m.t, H - m.b]).padding(0.28);
    svg.append("line").attr("x1", x(0)).attr("x2", x(0)).attr("y1", m.t).attr("y2", H - m.b).attr("stroke", "var(--ink-2)");
    rows.forEach(([name, v, measured]) => {
      const g = svg.append("g").attr("opacity", measured ? 1 : 0.5);
      g.append("text").attr("x", 8).attr("y", y(name) + y.bandwidth() / 2 + 4).attr("text-anchor", "start").attr("font-size", 12).text(name + (measured ? "" : "*"));
      g.append("rect").attr("x", Math.min(x(0), x(v))).attr("width", Math.abs(x(v) - x(0))).attr("y", y(name)).attr("height", y.bandwidth())
        .attr("fill", v >= 0 ? "var(--checked)" : "#c0504d");
      g.append("text").attr("x", v >= 0 ? x(v) + 6 : x(v) - 6).attr("y", y(name) + y.bandwidth() / 2 + 4).attr("text-anchor", v >= 0 ? "start" : "end")
        .attr("font-size", 12).attr("font-weight", 700).text((v >= 0 ? "+" : "-") + "$" + fmt0(Math.abs(v) / 1000) + "k");
    });
    document.getElementById("rx-pencil-note").innerHTML = `<p><b>${esc(c.name)}.</b> A new house leaves ${money(room(c.house))} a home and a duplex ${money(room(c.sizes["2"]))}; an ADU ${money(room(c.adu))}; a triplex ${money(room(c.sizes["3"]))}.</p>
      <p>Each kind is judged by who builds it. A <b>new house</b> is a production builder's (soft costs 10%), valued at what new houses sell for. An <b>ADU</b> is a homeowner's, on land they already own; its "value" is the loan its rent can carry. <b>2-6 home buildings</b> are a small builder's (soft costs 30%), valued from lenders' values.</p>
      <p>Fees and the builder's or owner's return come out of this room (the challenge's benchmark fee is $50,000 a home, $25,000 after its fee cut). * 5 and 6 homes are estimated from the trend, not measured.</p>`;
  }

  /** The formulas and sources behind every number on this tab. */
  function drawHow(){
    const A = S.assumptions, I = S.inputs, st = S.states[fips], r = st.small_building_ratio, pct = v => Math.round(v * 100) + "%";
    document.getElementById("rx-how").innerHTML = `<h2>How we calculated these numbers</h2>
      <div class="grid cols2"><div>
      <h3>Per home, for each county</h3><table><tbody>
      <tr><td><b>Land</b></td><td>The county's typical lot: lot size × land value per square foot (FHFA land price estimates, 2024), shared among the homes on the lot. A house uses the whole lot; an ADU uses none (the owner already has it).</td></tr>
      <tr><td><b>Construction</b></td><td>What builders declare on permits for a new house (Census Building Permits Survey, county files, 2021-2025). A home in a duplex costs ${r["2"].toFixed(2)} of that, in a 3 to 6 home building ${r["3"].toFixed(2)} (the state's median year, Census permits; the national figure where a state built fewer than 500 such homes). An ADU: the new house's cost per square foot (over ${fmt0(A.new_home_square_feet.value)} sq ft, the typical new home sold, Survey of Construction) × ${A.adu_cost_ratio.value} (small homes cost more per square foot, Survey of Construction) × ${fmt0(A.adu_size_square_feet.value)} sq ft (Mesa's ADU permits).</td></tr>
      <tr><td><b>Soft costs</b></td><td>Design, permits, financing and overhead, as a share of total cost: ${pct(A.soft_cost_share.value)} for ADUs and small buildings (range ${pct(A.soft_cost_share.low)} to ${pct(A.soft_cost_share.high)}; infill case studies), ${pct(A.soft_cost_share_single_family.value)} for a production house. Soft costs = (land + construction) × share ÷ (1 − share).</td></tr>
      <tr><td><b>Value per home</b></td><td><b>New house:</b> the median sale price of new homes in the Census division ($${fmt0(I.division_sale)}, Survey of Construction, 2023-2025), scaled by the county's value of homes built since 2020 against the division's (American Community Survey). <b>2 to 6 homes:</b> the median value lenders relied on for investor-owned buildings of that size, per home (Home Mortgage Disclosure Act records, 2022-2025; the state's, scaled to the county's home values, where a county has fewer than ${fmt0(A.lender_min_loans.value)} loans), raised halfway toward what units built since 2020 rent for (American Community Survey). 5 and 6 homes continue the trend across 2 to 4. <b>ADU:</b> the loan its rent can carry: 1-bedroom rent (American Community Survey, utilities out, raised halfway toward new units' rents) less vacancy, $${fmt0(A.operating_cost_single_home.value)} a year of operating costs (Rental Housing Finance Survey) and property taxes, over 30 years at ${(I.mortgage_rate * 100).toFixed(1)}% (Freddie Mac).</td></tr>
      <tr><td><b>Room</b></td><td>Value − land − construction − soft costs. Fees, and the builder's or owner's return, must fit in it.</td></tr>
      </tbody></table></div><div>
      <h3>Added units permitted over five years</h3><table><tbody>
      <tr><td><b>ADUs, 2-6 homes</b></td><td>Single-family homes the reform newly reaches (American Community Survey, less what state law already allows) × homes built a year per 1,000 of them × a ramp (${pct(A.uptake_ramp_first_year_share.value)} of the full rate in year one, full by year four). The rate is ${A.adu_uptake.value} for ADUs and ${A.middle_housing_uptake.value} for 2-6 homes where the typical project pays for itself, ${A.adu_uptake.low} and ${A.middle_housing_uptake.low} where it does not.</td></tr>
      <tr><td><b>Fee cut</b></td><td>Homes the baseline expects × ${A.supply_response_to_cost.value} (how strongly building responds to a cost cut; range ${A.supply_response_to_cost.low} to ${A.supply_response_to_cost.high}) × $25,000 ÷ a new home's value.</td></tr>
      <tr><td><b>Baseline</b></td><td>Each county's units permitted, projected flat or on trend, whichever forecast history better (Census Building Permits Survey, 2000-2025); the state is the sum of its counties.</td></tr>
      <tr><td><b>Public cost</b></td><td>Fee cut: $25,000 on every unit the baseline expects, less the $25,000 still paid on the added units. The zoning reforms: little directly.</td></tr>
      <tr><td><b>Property taxes</b></td><td>Added units permitted × value × the county's effective rate (median taxes ÷ median value, owner-occupied homes, American Community Survey; the state's where unreliable), counting every unit permitted as built. The rate is a floor (rentals and new homes likely pay more); some units permitted are never built.</td></tr>
      </tbody></table></div></div>`;
  }

  /** What the numbers assume and what they cannot say. */
  function drawLimits(){
    const A = S.assumptions, rng = a => `${a.value} (${a.low} to ${a.high})`;
    document.getElementById("rx-limits").innerHTML = `<h2>Assumptions and limitations</h2>
      <div class="grid cols2"><div><h3>The assumptions that matter most</h3><table><thead><tr><th>Assumption</th><th>Central (range)</th><th>From</th></tr></thead><tbody>
      <tr><td>ADUs built a year per 1,000 newly eligible houses</td><td>${rng(A.adu_uptake)}</td><td>Arizona's first year under its ADU law (Mesa, Tempe); California</td></tr>
      <tr><td>Homes in 2-6 home buildings a year per 1,000</td><td>${rng(A.middle_housing_uptake)}</td><td>Minneapolis; Portland</td></tr>
      <tr><td>Response of building to a cost cut</td><td>${rng(A.supply_response_to_cost)}</td><td>Published studies of housing supply</td></tr>
      <tr><td>Soft costs, small buildings and ADUs</td><td>${Math.round(A.soft_cost_share.value*100)}% (${Math.round(A.soft_cost_share.low*100)}% to ${Math.round(A.soft_cost_share.high*100)}%)</td><td>Infill case studies</td></tr>
      <tr><td>Share of the new-unit rent premium given to new small homes</td><td>Half (none to all)</td><td>An assumption: between an old building and a new complex</td></tr>
      <tr><td>Horizon</td><td>${A.horizon_years.value} years</td><td>The challenge</td></tr>
      </tbody></table><p class="dek">Every assumption, with its source and range, is in the project's assumptions file; the bars above show which move the results most.</p></div>
      <div><h3>What these numbers cannot tell you</h3><ul>
      <li><b>Rents, prices and who benefits.</b> The model counts units permitted, not whether rents fall or who moves in.</li>
      <li><b>Net public cost.</b> Property taxes are gross and a floor; the cost of services new homes need is not counted.</li>
      <li><b>Exact numbers.</b> The zoning reforms' ranges are wide: uptake rests on a few places' experience.</li>
      <li><b>Rural counties.</b> Where a county has little data, state figures stand in, and its result is less certain.</li>
      <li><b>5 and 6 home buildings</b> are estimated from the trend across 2 to 4, not measured.</li>
      <li><b>How cities carry out state laws.</b> The scenarios assume full adoption; New Mexico's permits not tied to a county get no zoning homes.</li>
      <li><b>Units permitted, not finished homes.</b> The model counts housing units given a building permit. Some are never built, and the rest are finished a year or more later.</li>
      <li><b>Gross units.</b> Some added units would have been permitted in another form anyway.</li>
      <li><b>Places and years.</b> It does not predict a particular lot, or which year within the five.</li></ul></div></div>`;
  }

  function draw(){
    const st = S.states[fips], max = Math.max(...st.scenarios.map(s => s.high));
    document.getElementById("rx-cards").innerHTML = st.scenarios.map(s => card(s, max, window.STATE_DATA[fips].name)).join("");
    // "Where it applies" opens a small panel over the card, so the cards stay the same height.
    const closeAll = except => document.querySelectorAll("#rx-cards .scopepop").forEach(p => { if(p !== except){ p.hidden = true; p.previousElementSibling.setAttribute("aria-expanded", "false"); } });
    document.querySelectorAll("#rx-cards .scopebtn").forEach(b => b.onclick = e => { e.stopPropagation(); const p = b.nextElementSibling;
      closeAll(p); p.hidden = !p.hidden; b.setAttribute("aria-expanded", String(!p.hidden)); });
    document.addEventListener("click", () => closeAll(null));
    document.addEventListener("keydown", e => { if(e.key === "Escape") closeAll(null); });
    const [fee, mid] = [st.scenarios.find(s => s.key === "fee"), st.scenarios.find(s => s.key === "mid")];
    document.getElementById("rx-rank").innerHTML = `Baseline under current law: ${fmt0(r50(st.baseline))} homes over five years. ` +
      (fee.low < mid.central || mid.high > fee.high ? "<b>The ranking of the fee cut and 2-6 homes is not robust:</b> their ranges overlap. Per dollar of public cost, the zoning reforms come first." : "The fee cut brings the most homes across the ranges.");
    subnav(document.getElementById("rx-state"), Object.keys(S.states).sort().map(f => [f, window.STATE_DATA[f] ? window.STATE_DATA[f].name : S.states[f].abbr]), fips, k => { fips = k; draw(); });
    subnav(document.getElementById("rx-layer"), [["mid", "2-6 home buildings"], ["adu", "ADUs"]], layer, k => { layer = k; draw(); });
    const withSizes = Object.entries(st.counties).filter(([f, c]) => c.sizes && c.sizes["2"] && c.sizes["3"] && c.house && c.house.value != null && c.adu && c.adu.value != null).sort((a, b) => b[1].single_family - a[1].single_family);
    const sel = document.getElementById("rx-county");
    sel.innerHTML = withSizes.map(([f, c]) => `<option value="${f}">${esc(c.name)}${c.values_from && c.values_from !== "county" ? " (state values, less certain)" : ""}</option>`).join("");
    sel.onchange = () => { drawPencil(sel.value); drawJump(sel.value); };
    if(withSizes.length){ drawPencil(withSizes[0][0]); drawJump(withSizes[0][0]); }
    drawMap(); drawSensitivity(); drawHow(); drawLimits();
  }
  draw();
}
