"use strict";
/** @file Draw the Results tab: the model's own scenario results for each state (D-132, D-138).

   Reads window.SCENARIOS, written by design/export_scenarios.py from notebook 12, and the county
   maps in window.STATE_DATA. For each scenario it shows the extra homes over five years with their
   range, the public's cost per extra home, the property taxes added back and the developer's dollars
   per home; a county map of where the typical ADU or 2-6 home building pays for itself; and which
   inputs move each result most. Why it matters: these are the numbers the core question asks for. */
RENDER.results = function(){
  const el = document.getElementById("tab-results"), S = window.SCENARIOS;
  if(!S){ el.innerHTML = `<section class="wrap"><p>No scenario results yet: run <code>python3 design/export_scenarios.py</code>.</p></section>`; return; }
  const money = n => n == null ? "n/a" : (n < 0 ? "-$" : "$") + fmt0(Math.abs(n));
  const big = n => n >= 1e9 ? "$" + (n/1e9).toFixed(1) + " billion" : n >= 1e6 ? "$" + (n/1e6).toFixed(1) + " million" : money(n);
  const NOTES = {fee: "Most homes at central settings, but the highest cost to the public per extra home: every home the baseline expects gets the cut.",
                 mid: "Duplexes do the work; 3 to 6 home buildings fall short in most places (land is cheap, and cost per home jumps at three homes).",
                 adu: "Arizona's large cities already allow ADUs; the typical ADU pays for itself by renting only where rents are high relative to building costs."};
  let fips = "04", layer = "mid";
  el.innerHTML = `<section class="wrap">
    <h1>Results: the cash value of three reforms ${REAL}</h1>
    <p class="dek">Three of the challenge’s five benchmark reforms, each as the challenge defines it (quoted on each card), applied to each state’s current law.</p>
    <p class="dek">Extra homes permitted over five years (2026-2030) against current law, by the model (notebook 12). The ranges run from the low to the high setting of every assumption at once. Built ${esc(S.built)} from commit ${esc(S.commit)}.</p>
    <div class="subnav" id="rx-state"></div>
    <div class="grid cols3" id="rx-cards" style="margin-top:16px"></div>
    <p class="dek" id="rx-rank" style="margin-top:12px"></p>
  </section>
  <section class="wrap">
    <h2>Inside 2-6 homes: the jump from duplexes to triplexes</h2>
    <p class="dek">The challenge's scenario is one category, 2 to 6 homes on a single-family lot, and the results above treat it as one. Inside it, what a typical project leaves changes sharply between 2 and 3 homes. Each bar is what one home in the building costs; the dot is what it is worth (notebook 12, section 4b).</p>
    <div class="grid cols2">
      <div><label for="rx-county" class="dek">County </label><select id="rx-county"></select>
        <svg id="rx-jump" viewBox="0 0 520 330" style="width:100%" role="img" aria-label="Cost and value per home by building size"></svg>
        <div class="legend"><span><i style="background:#9bb7d4"></i>Land</span><span><i style="background:#4f6d8f"></i>Construction</span><span><i style="background:#c9b18a"></i>Soft costs (30%)</span><span><i style="background:var(--ink);border-radius:50%"></i>Value per home</span></div></div>
      <div id="rx-why"></div>
    </div>
  </section>
  <section class="wrap"><div class="grid cols2">
    <div><h2>Where the typical project pays for itself</h2><div class="subnav" id="rx-layer"></div>
      <svg id="rx-map" viewBox="0 0 520 560" style="width:100%;max-width:520px" role="img" aria-label="County map"></svg>
      <div class="legend"><span><i style="background:var(--checked)"></i>Pays for itself (central uptake rate)</span><span><i style="background:#c0504d"></i>Falls short (low uptake rate)</span><span><i style="background:var(--rule)"></i>No data</span></div>
      <p class="dek" id="rx-mapnote"></p></div>
    <div><h2>Which inputs move each result most</h2><p class="dek">One input at a time from its low to its high end, the rest at their central values (notebook 12, section 7).</p><div id="rx-sens"></div></div>
  </div></section>`;

  /** Draw one scenario card: central homes, a range bar, and the cash value lines. */
  function card(s, max){
    const W = 260, x = v => 10 + (W - 20) * v / max;
    const cost = s.key === "fee" ? `${money(Math.round(s.cost_per_extra_home / 1000) * 1000)} of fees forgone per extra home (net; ${big(s.public_cost)} over five years)` : "Little direct cost to the public";
    return `<div class="card"><h3>${esc(s.label)}</h3>
      <details open style="margin:4px 0 8px"><summary class="dek" style="cursor:pointer">What the challenge proposes</summary>
        <blockquote style="margin:6px 0;padding-left:10px;border-left:3px solid var(--rule);font-size:14px">${esc(s.challenge)}</blockquote>
        <p class="dek" style="margin:4px 0 0"><b>Here:</b> ${esc(s.applied)}</p></details>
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
        return `${c.name}: ${room}; about ${fmt0(homes)} extra homes over five years` + (layer === "mid" && c.values_from && c.values_from !== "county" ? " (state lenders' values, scaled: less certain)" : ""); });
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
    const sizes = Object.keys(c.sizes).map(Number).sort((a, b) => a - b), P = h => c.sizes[String(h)];
    const cost = h => P(h).land + P(h).construction + P(h)["soft costs"];
    const W = 520, H = 330, m = {l: 64, r: 10, t: 34, b: 40};
    const x = d3.scaleBand().domain(sizes).range([m.l, W - m.r]).padding(0.35);
    const y = d3.scaleLinear().domain([0, d3.max(sizes, h => Math.max(cost(h), P(h).value)) * 1.12]).nice().range([H - m.b, m.t]);
    svg.append("g").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(v => "$" + v / 1000 + "k")).call(g => g.select(".domain").remove());
    svg.append("g").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickFormat(h => `${h} homes`)).call(g => g.select(".domain").remove());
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
    const two = P(2), three = P(3), r2 = two.value - cost(2), r3 = three.value - cost(3), ratio = st.small_building_ratio, pm = st.permits_a_year;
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
      <p><b>Builders' choices agree.</b> Homes permitted a year in ${esc(window.STATE_DATA[fips].name)}, 2021-2025:</p>
      ${bar("Houses", pm["1"])}${bar("Duplex homes", pm["2"])}${bar("Homes in 3-4 unit buildings", pm["3-4"])}`;
  }

  function draw(){
    const st = S.states[fips], max = Math.max(...st.scenarios.map(s => s.high));
    document.getElementById("rx-cards").innerHTML = st.scenarios.map(s => card(s, max)).join("");
    const [fee, mid] = [st.scenarios.find(s => s.key === "fee"), st.scenarios.find(s => s.key === "mid")];
    document.getElementById("rx-rank").innerHTML = `Baseline under current law: ${fmt0(r50(st.baseline))} homes over five years. ` +
      (fee.low < mid.central || mid.high > fee.high ? "<b>The ranking of the fee cut and 2-6 homes is not robust:</b> their ranges overlap. Per dollar of public cost, the zoning reforms come first." : "The fee cut brings the most homes across the ranges.");
    subnav(document.getElementById("rx-state"), Object.keys(S.states).sort().map(f => [f, window.STATE_DATA[f] ? window.STATE_DATA[f].name : S.states[f].abbr]), fips, k => { fips = k; draw(); });
    subnav(document.getElementById("rx-layer"), [["mid", "2-6 home buildings"], ["adu", "ADUs"]], layer, k => { layer = k; draw(); });
    const withSizes = Object.entries(st.counties).filter(([f, c]) => c.sizes && c.sizes["2"] && c.sizes["3"]).sort((a, b) => b[1].single_family - a[1].single_family);
    const sel = document.getElementById("rx-county");
    sel.innerHTML = withSizes.map(([f, c]) => `<option value="${f}">${esc(c.name)}${c.values_from && c.values_from !== "county" ? " (state values, less certain)" : ""}</option>`).join("");
    sel.onchange = () => drawJump(sel.value);
    if(withSizes.length) drawJump(withSizes[0][0]);
    drawMap(); drawSensitivity();
  }
  draw();
};
