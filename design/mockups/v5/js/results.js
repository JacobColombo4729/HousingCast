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
    <p class="dek">Extra homes permitted over five years (2026-2030) against current law, by the model (notebook 12, ${decLink("D-132")}). The ranges run from the low to the high setting of every assumption at once. Built ${esc(S.built)} from commit ${esc(S.commit)}.</p>
    <div class="subnav" id="rx-state"></div>
    <div class="grid cols3" id="rx-cards" style="margin-top:16px"></div>
    <p class="dek" id="rx-rank" style="margin-top:12px"></p>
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
      <div style="font-size:32px;font-weight:700">+${fmt0(r50(s.central))} <span style="font-size:14px;font-weight:400">homes</span></div>
      <svg viewBox="0 0 ${W} 28" style="width:100%" aria-label="Range ${fmt0(s.low)} to ${fmt0(s.high)}">
        <line x1="${x(s.low)}" x2="${x(s.high)}" y1="14" y2="14" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" opacity=".35"/>
        <circle cx="${x(s.central)}" cy="14" r="6" fill="var(--accent)"/></svg>
      <div class="dek">Range ${fmt0(r50(s.low))} to ${fmt0(r50(s.high))}</div>
      <p><b>Public cost:</b> ${cost}</p>
      <p><b>Property taxes added back:</b> at least ${big(s.taxes_a_year)} a year once built ${decLink("D-129")}</p>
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

  function draw(){
    const st = S.states[fips], max = Math.max(...st.scenarios.map(s => s.high));
    document.getElementById("rx-cards").innerHTML = st.scenarios.map(s => card(s, max)).join("");
    const [fee, mid] = [st.scenarios.find(s => s.key === "fee"), st.scenarios.find(s => s.key === "mid")];
    document.getElementById("rx-rank").innerHTML = `Baseline under current law: ${fmt0(r50(st.baseline))} homes over five years. ` +
      (fee.low < mid.central || mid.high > fee.high ? "<b>The ranking of the fee cut and 2-6 homes is not robust:</b> their ranges overlap. Per dollar of public cost, the zoning reforms come first." : "The fee cut brings the most homes across the ranges.");
    subnav(document.getElementById("rx-state"), Object.keys(S.states).sort().map(f => [f, window.STATE_DATA[f] ? window.STATE_DATA[f].name : S.states[f].abbr]), fips, k => { fips = k; draw(); });
    subnav(document.getElementById("rx-layer"), [["mid", "2-6 home buildings"], ["adu", "ADUs"]], layer, k => { layer = k; draw(); });
    drawMap(); drawSensitivity();
  }
  draw();
};
