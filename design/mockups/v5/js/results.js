"use strict";
/** @file Draw the Research tab's Results section: the model's own scenario results for each state (D-132, D-138).

   Reads window.SCENARIOS, written by design/export_scenarios.py from notebook 12, and the county
   maps in window.STATE_DATA. For each scenario it shows the added units permitted over five years with their
   range, the public's cost per added unit permitted, the property taxes added back and the developer's dollars
   per unit; a county map of where the typical ADU or 2-6 unit building pays for itself; and which
   inputs move each result most. Why it matters: these are the numbers the core question asks for. */
function drawResults(el, IDP="rx", ONLY=null){   // IDP prefixes every element id, so the Home tab and the paper can both draw it; ONLY limits the states offered
  const S = window.SCENARIOS;
  if(!S){ el.innerHTML = `<section><p>No scenario results yet: run <code>python3 design/export_scenarios.py</code>.</p></section>`; return; }
  const money = n => n == null ? "n/a" : (n < 0 ? "-$" : "$") + fmt0(Math.abs(n));
  const big = n => n >= 1e9 ? "$" + (n/1e9).toFixed(1) + " billion" : n >= 1e6 ? "$" + (n/1e6).toFixed(1) + " million" : money(n);
  const NOTES = {fee: "Adds units wherever new housing is built, but forgoes the most city revenue per added unit: every unit permitted under current law gets the cut, and that money mostly moves to builders, landowners and buyers.",
                 mid: "Duplexes do the work; 3 to 6 unit buildings fall short in most places (land is cheap, and cost per unit jumps at three units).",
                 adu: "Arizona's large cities already allow ADUs; the typical ADU pays for itself by renting only where rents are high relative to building costs."};
  let fips = "04", layer = "mid", pinned = "Maricopa County";
  // Home ("hrx") draws the same results in its own order, each section as a finding, a chart and detail behind a
  // click; its scenario cards are drawn by pages.js. Research ("rx") and the Brief ("r2") keep the layout below.
  const HOME = IDP === "hrx";
  if(HOME) el.innerHTML = `<section class="sec wrap" id="where">
    <p class="label">Where it works</p>
    <h2 id="${IDP}-maph"></h2>
    <p class="sub">Hover or tap a county for its margin per unit. The fee reduction isn't mapped, since it makes no new kind of project legal.</p>
    <div class="map-grid">
      <div class="map-col">
        <div class="panel-top"><span class="seg reform" id="${IDP}-layer" role="group" aria-label="Map shows"></span></div>
        <div class="mapbox"><svg id="${IDP}-map" viewBox="0 0 520 560" role="img" aria-label="County map"></svg></div>
      </div>
      <aside class="map-side">
        <div class="mapfacts" id="${IDP}-mapfacts"></div>
        <div class="keys stack" id="${IDP}-mapkeys"></div>
        <div class="readout" id="${IDP}-readout" aria-live="polite"></div>
        <p class="caption" id="${IDP}-mapnote"></p>
      </aside>
    </div>
  </section>
  <section class="sec wrap" id="pencil">
    <p class="label">Does it pencil?</p>
    <h2 id="${IDP}-pencilh"></h2>
    <p class="sub">What one unit leaves after its land, construction and soft costs, before fees: positive means the typical project pays for itself in this county.</p>
    <label class="county-pick"><span class="label">County</span><select id="${IDP}-county"></select></label>
    <div class="two">
      <div class="panel"><h3 class="t-title">Every project type</h3><p class="caption cap">Margin per unit, before fees</p>
        <div class="chartscroll"><svg id="${IDP}-pencil" viewBox="0 0 620 300" role="img" aria-label="Margin per unit by kind of project"></svg></div>
        <div class="keys"><span><i style="background:var(--ink-m5)"></i>New house</span><span><i style="background:var(--r3-m4)"></i>ADU</span><span><i style="background:var(--r2-m4)"></i>2 to 6 units</span><span class="note">Darker: pays for itself; lighter: falls short</span></div></div>
      <div class="panel"><h3 class="t-title">Why it drops at three units</h3><p class="caption cap">Cost per unit (bars) against value per unit (dot)</p>
        <div id="${IDP}-code"></div><div class="chartscroll"><svg id="${IDP}-jump" viewBox="0 0 620 340" role="img" aria-label="Cost and value per unit by building size"></svg></div>
        <div class="keys"><span><i style="background:var(--pf-land)"></i>Land</span><span><i style="background:var(--pf-con)"></i>Construction</span><span><i style="background:var(--pf-soft)"></i>Soft costs (30%)</span><span><i class="dot" style="background:var(--brand)"></i>Value per unit</span></div>
        <div class="caption" id="${IDP}-code-note"></div></div>
    </div>
    <details class="more"><summary>Why the margin drops at three units, and what Arizona's middle-housing law changes</summary><div class="body" id="${IDP}-why"></div></details>
    <details class="more"><summary>How each kind of project is tested</summary><div class="body" id="${IDP}-pencil-note"></div></details>
    <p class="caption">Notebook 12, section 4b; notebook 24.</p>
  </section>
  <section class="sec wrap" id="rest">
    <p class="label">What the results rest on</p>
    <h2 id="${IDP}-sensh"></h2>
    <p class="sub">Each input from its low to its high end, the rest at their central values (notebook 12, section 7).</p>
    <div class="two">
      <div class="panel" id="${IDP}-sens"></div>
      <div class="panel" id="${IDP}-assump"></div>
    </div>
  </section>
  <section class="sec wrap" id="${IDP}-limits"></section>`;
  else el.innerHTML = `<section>
    <h2>Results: the cash value of three reforms</h2>
    <p class="dek">Three of the challenge’s five benchmark reforms, applied to each state’s current law.</p>
    <p class="dek">Added units permitted over five years (2026-2030) against current law, by the model (notebook 12). To show how sure we are, we use a Monte Carlo simulation: we run the model 10,000 times. Each time, every uncertain input takes a different value from within its range, with values close to our best estimate chosen most often. The number we report is the middle of those 10,000 results, and the range is where the middle 80% of them fall. Built ${esc(S.built)} from commit ${esc(S.commit)}.</p>
    <div class="subnav" id="${IDP}-state"></div>
    <div class="grid cols3" id="${IDP}-cards" style="margin-top:16px"></div>
    <p class="dek" id="${IDP}-rank" style="margin-top:12px"></p>
  </section>
  <section><div class="grid cols2">
    <div><h2>Where the typical project pays for itself</h2><div class="subnav" id="${IDP}-layer"></div>
      <svg id="${IDP}-map" viewBox="0 0 520 560" style="width:100%;max-width:520px" role="img" aria-label="County map"></svg>
      <div class="legend" id="${IDP}-mapkeys"></div>
      <p class="dek" id="${IDP}-mapnote"></p>
      <p class="foot" style="margin:6px 0 0">The fee cut isn't on this map since it makes no new kind of project legal.</p></div>
    <div><h2>Which inputs move each result most</h2><p class="dek">One input at a time from its low to its high end, the rest at their central values (notebook 12, section 7).</p><div id="${IDP}-sens"></div></div>
  </div></section>
  <section>
    <h2>Does it pencil?</h2>
    <p class="dek">What one unit leaves, in dollars, after its land, construction and soft costs, before fees: positive means the typical project pays for itself in this county, negative how far it falls short (notebook 12, section 4b).</p>
    <div class="grid cols2">
      <div><label for="${IDP}-county" class="dek">County </label><select id="${IDP}-county"></select>
        <div class="chartscroll" style="--vbw:620px"><svg id="${IDP}-pencil" viewBox="0 0 620 300" style="width:100%" role="img" aria-label="Margin per unit by kind of project"></svg></div>
        <div class="legend"><span><i style="background:var(--ink-m5)"></i>New house</span><span><i style="background:var(--r3-m4)"></i>ADU</span><span><i style="background:var(--r2-m4)"></i>2 to 6 units</span><span>Darker: pays for itself; lighter: falls short</span></div></div>
      <div id="${IDP}-pencil-note" class="dek"></div>
    </div>
  </section>
  <section>
    <h2>Inside 2-6 units: the jump from duplexes to triplexes</h2>
    <p class="dek">The results above treat 2 to 6 units as one reform, as the challenge does. Inside it, what a typical project leaves changes sharply between 2 and 3 units. Each bar is what one unit costs, before fees; the dot is what it is worth (same county as above).</p>
    <div class="grid cols2">
      <div><div id="${IDP}-code"></div><div class="chartscroll" style="--vbw:620px"><svg id="${IDP}-jump" viewBox="0 0 620 340" style="width:100%" role="img" aria-label="Cost and value per unit by building size"></svg></div>
        <div class="legend"><span><i style="background:var(--pf-land)"></i>Land</span><span><i style="background:var(--pf-con)"></i>Construction</span><span><i style="background:var(--pf-soft)"></i>Soft costs (30%)</span><span><i style="background:var(--brand);border-radius:50%"></i>Value per unit</span></div>
        <div id="${IDP}-code-note"></div></div>
      <div id="${IDP}-why"></div>
    </div>
  </section>
  <section id="${IDP}-how"></section>
  <section id="${IDP}-limits"></section>
  <section id="${IDP}-conf"></section>`;

  /** Draw one scenario card: central added units, a range bar, and the cash value lines. */
  function card(s, max, stateName, st){
    const W = 260, x = v => 10 + (W - 20) * v / max;
    const cost = "Little direct cost to the public";
    // The fee cut leads with its cost per added unit; its total is labelled as what it is: fees cities forgo under the
    // challenge's benchmark, an upper bound (every unit permitted anyway gets the cut, each charged a house's full fee).
    const real = st && st.house_fees ? ` ${esc(stateName)}'s own cities charge a new house ${money(Math.round(st.house_fees[0] / 100) * 100)} to ${money(Math.round(st.house_fees[1] / 100) * 100)}.` : "";
    const forgone = s.key === "fee" ? `${big(s.public_cost)} over five years at the challenge's ${money(st ? st.fee.benchmark : 50000)} benchmark. An upper bound: every unit permitted anyway gets the cut, each charged a house's full fee. That money moves to builders, landowners and buyers.${real}` : "";
    // What the added units pay back within the five years (E11), by the streams the state has.
    // The fee cut's added units also pay the half of the fee left after the cut (netted in its public cost), counted here as
    // the zoning reforms' fees are, so every card's "paid back" means the same thing (review M2).
    const stillPaid = s.key === "fee" && st && st.fee ? (st.fee.benchmark - st.fee.benchmark * st.fee.cut) * s.central : 0;
    const back = paidBack(s, st);
    const parts = [s.construction_tax > 0 && "construction sales tax", "property tax", (s.fees_paid > 0 || stillPaid > 0) && (stillPaid > 0 ? "the fees still paid" : "city fees")].filter(Boolean).join(", ");
    const net = s.net_per_extra_home == null ? "" : s.net_per_extra_home > 0
      ? `about ${money(Math.round(feeNetMiddle(st, s) / 1000) * 1000)} per added unit` +
        // Its 80% range from the simulation (review M2).
        (s.key === "fee" && st && st.simulation && st.simulation.fee_net_per_unit
          ? ` (80% range ${money(Math.round(st.simulation.fee_net_per_unit.p10 / 1000) * 1000)} to ${money(Math.round(st.simulation.fee_net_per_unit.p90 / 1000) * 1000)})` : "")
      : `pays back about ${money(Math.round(-s.net_per_extra_home / 100) * 100)} per added unit`;
    return `<div class="card" style="position:relative"><h3>${esc(s.label)}</h3>
      <button class="scopebtn" aria-expanded="false" aria-label="Where this reform applies in ${esc(stateName)}">Where it applies ▾</button>
      <div class="scopepop" role="dialog" hidden><b>In ${esc(stateName)}:</b> ${esc(s.applied)}</div>
      <div style="font-size:32px;font-weight:700">+${fmt0(r50(s.central))} <span style="font-size:14px;font-weight:400">housing units permitted</span></div>
      <svg viewBox="0 0 ${W} 28" style="width:100%" aria-label="Range ${fmt0(s.low)} to ${fmt0(s.high)}">
        <line x1="${x(s.low)}" x2="${x(s.high)}" y1="14" y2="14" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" opacity=".35"/>
        <circle cx="${x(s.central)}" cy="14" r="6" fill="var(--accent)"/></svg>
      <div class="dek">Range ${fmt0(r50(s.low))} to ${fmt0(r50(s.high))}</div>
      ${s.key === "fee"
        ? `<p><b>Public cost:</b> fees cities forgo, ${forgone}</p>
      <p><b>Paid back within five years:</b> ${big(back)} (${parts}), about ${money(Math.round(back / s.central / 100) * 100)} per added unit</p>
      <p><b>Net to the public:</b> city fees forgone, ${net}. It is large because most of the cut goes to units that would be built anyway, and it does not depend on the fee level.</p>`
        : `<p><b>Public cost:</b> ${cost}</p>
      <p><b>Paid back within five years:</b> ${big(back)} (${parts})</p>
      <p><b>Net to the public:</b> ${net}</p>`}
      ${s.key === "fee" && spendingScale(st, s.net_per_extra_home, stateName) ? `<p class="dek"><b>For scale:</b> ${spendingScale(st, s.net_per_extra_home, stateName)}</p>` : ""}
      <p><b>Property taxes added back:</b> at least ${big(s.taxes_a_year)} a year once built</p>
      <p><b>Developer:</b> ${s.key === "fee" ? money(s.developer_per_home) + " saved per unit permitted" : (typicalRoom(s, st) ? `${typicalRoom(s, st).typical}${typicalRoom(s, st).metros ? ` By metro size: ${typicalRoom(s, st).metros}.` : ""} (After land, construction and soft costs, before fees.)` : "n/a")}</p>
      <p class="dek">${NOTES[s.key]}</p></div>`;
  }

  /** Colour each county by whether the typical project of the chosen kind pays for itself. */
  function drawMap(){
    const D = window.STATE_DATA[fips], R = S.states[fips].counties, svg = d3.select("#"+IDP+"-map");
    svg.selectAll("*").remove();
    const geo = topojson.feature(D.topology, D.topology.objects.counties);
    const path = d3.geoPath(d3.geoMercator().fitSize([520, 560], geo));
    const key = layer === "mid" ? "mid_room" : "adu_room", t = REFORM[layer].tok;
    // The map takes the layer's reform colour: pays in its solid shade, falls short in its lightest; a 2px outline under
    // the counties draws a fine edge around the state.
    svg.append("g").attr("class", "outline").selectAll("path").data(geo.features).join("path").attr("d", path)
      .attr("fill", "none").attr("stroke", "var(--ink-3)").attr("stroke-width", 2).attr("stroke-linejoin", "round");
    const fillOf = f => { const c = R[f.id]; return !c || c[key] == null ? "var(--bg-2)" : c[key] >= 0 ? `var(--${t}-solid)` : `var(--${t}-m1)`; };
    svg.append("g").attr("class", "counties").selectAll("path").data(geo.features).join("path").attr("d", path)
      .attr("stroke", "#fff").attr("stroke-width", 1)
      .attr("fill", fillOf)
      .append("title").text(f => { const c = R[f.id]; if(!c) return "No data";
        const room = c[key] == null ? "no data" : (c[key] >= 0 ? money(c[key]) + " margin" : money(-c[key]) + " short") + " per unit after soft costs";
        const homes = layer === "mid" ? c.mid_homes : c.adu_homes;
        return `${c.name}: ${room}; about ${fmt0(homes)} added units permitted over five years` + (layer === "mid" && c.values_from && c.values_from !== "county" ? " (state lenders' values, scaled: less certain)" : ""); });
    const keyItems = [[`var(--${t}-solid)`, "Pays for itself (central uptake rate)"], [`var(--${t}-m1)`, "Falls short (low uptake rate)"], ["var(--bg-2);box-shadow:inset 0 0 0 1px var(--line-2)", "No data"]];
    const keyEl = document.getElementById(IDP+"-mapkeys");
    if(keyEl) keyEl.innerHTML = keyItems.map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join("");
    if(HOME){ const pi = paysIn(S.states[fips], layer === "mid" ? "mid" : "adu"), kind = layer === "mid" ? "2-6 unit building" : "ADU";
      document.getElementById("where").style.cssText = reformVars(layer) + ";" + ["", "-solid", "-ink", "-tint", "-line"].map(x => `--rc${x}:var(--${t}${x})`).join(";");
      const pct = pi.text.match(/\d+%/g) || [];
      document.getElementById(IDP+"-maph").textContent = `The typical ${kind} pays for itself in ${pi.pays} of ${pi.of} counties, which hold ${pct[0]} of the newly allowed lots`;
      document.getElementById(IDP+"-mapfacts").innerHTML = [[pct[0], "of the newly allowed lots are in those counties"], [pct[1], `of ${esc(window.STATE_DATA[fips].name)}'s housing units permitted are there too`]]
        .filter(f => f[0]).map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join("");
      document.getElementById(IDP+"-mapnote").textContent = "At central settings: midpoint value of new housing, 30% soft costs.";
      // The county readout: the map's own hover text, kept on screen; hover shows a county, a tap or click pins it.
      const paths = svg.selectAll("g.counties path").nodes(), named = p => p.__data__ && R[p.__data__.id];
      const show = p => { if(!p) return; paths.forEach(x => x.classList.remove("on")); p.classList.add("on"); p.parentNode.appendChild(p);
        const txt = p.querySelector("title").textContent, name = txt.split(":")[0], rest = txt.slice(name.length + 1).trim();
        const m = rest.match(/^(.*?)\s*(\([^)]*\))$/), body = m ? m[1] : rest, note = m ? m[2] : "";
        const f = fillOf(p.__data__), k = f.includes("-solid") ? 0 : f.includes("-m1") ? 1 : 2, pays = k === 0;
        const parts = body.match(/^(\$[\d,]+) (.+?); (.+)$/), u = parts && parts[3].match(/^(about )?([\d,]+) (.+)$/);
        // Every piece is escaped: the readout rebuilds the county's hover text as HTML.
        const val = parts ? `<div class="figs"><p><b class="fig${pays ? " pays" : ""}">${esc(parts[1])}</b><span>${esc(parts[2])}</span></p>` +
          (u ? `<p><b class="fig">${u[1] ? `<small>${esc(u[1].trim())}</small> ` : ""}${esc(u[2])}</b><span>${esc(u[3])}</span></p>` : `<p><span>${esc(parts[3])}</span></p>`) + `</div>` : `<p class="rv">${esc(body)}</p>`;
        document.getElementById(IDP+"-readout").innerHTML = `<h3 class="t-title">${esc(name)}</h3><p class="st"><i style="background:${keyItems[k][0]}"></i>${keyItems[k][1]}</p>${val}<p class="caption rnote">${note ? esc(note) : "&nbsp;"}</p>`; };
      const byName = n => paths.find(p => named(p) && R[p.__data__.id].name === n);
      paths.forEach(p => { if(!named(p)) return; p.addEventListener("mouseenter", () => show(p)); p.addEventListener("click", () => { pinned = R[p.__data__.id].name; show(p); }); });
      svg.node().onmouseleave = () => show(byName(pinned));
      show(byName(pinned) || paths.find(named));
      return; }
    document.getElementById(IDP+"-mapnote").textContent = `At central settings (midpoint value of new housing, 30% soft costs), the typical ${layer === "mid" ? "2-6 unit building" : "ADU"} pays for itself in ${paysIn(S.states[fips], layer === "mid" ? "mid" : "adu").text}. Hover a county for its margin per unit.`;
  }

  /** Draw horizontal low-to-high bars for each input, largest spread first, one block per scenario. */
  function drawSensitivity(){
    const rows = S.states[fips].sensitivity, names = {"2-6": "2-6 units", "ADU": "ADUs", "fee cut": "Fee cut"};
    if(HOME){ const top = sc => { const r = rows.filter(x => x.scenario === sc).sort((a, b) => (b.high - b.low) - (a.high - a.low))[0]; return r ? r.input.replace(/\s*\(.*$/, "") : null; };
      const t = {fee: top("fee cut"), mid: top("2-6"), adu: top("ADU")}, cap = w => w.charAt(0).toUpperCase() + w.slice(1);
      document.getElementById(IDP+"-sensh").textContent = t.mid && t.mid === t.adu && t.fee
        ? `${cap(t.mid)} moves the zoning results most; ${t.fee} moves the fee reduction most`
        : "Which inputs move each result most"; }
    document.getElementById(IDP+"-sens").innerHTML = ["fee cut", "2-6", "ADU"].map(sc => {
      const r = rows.filter(x => x.scenario === sc).sort((a, b) => (b.high - b.low) - (a.high - a.low));
      if(!r.length) return "";
      const max = Math.max(...r.map(x => x.high)), W = 300, x = v => 4 + (W - 8) * v / max, k = {"fee cut": "fee", "2-6": "mid", "ADU": "adu"}[sc];
      // Each bar in its reform's light shade (--cm2), the middle as an ink tick.
      const bar = v => `<svg viewBox="0 0 ${W} 18"${HOME ? "" : ` style="width:100%"`}><rect x="${x(Math.min(v.low, v.high))}" y="4" width="${Math.max(2, Math.abs(x(v.high) - x(v.low)))}" height="10" fill="var(--cm2)"/>
        <line x1="${x(v.central)}" x2="${x(v.central)}" y1="1" y2="17" stroke="var(--ink)" stroke-width="2"/>
        <title>${esc(v.input)}: ${fmt0(v.low)} to ${fmt0(v.high)} (central ${fmt0(v.central)})</title></svg>`;
      if(HOME) return `<div class="sens-group" style="${reformVars(k)}"><h3><span class="sq"></span>${reformLabel(k)}</h3>` +
        r.map(v => `<div class="sens-row"><span>${esc(v.input)}</span>${bar(v)}</div>`).join("") + `</div>`;
      return `<div style="${reformVars(k)}"><h3 style="margin-top:14px">${names[sc]}</h3>` + r.map(v => `<div style="display:grid;grid-template-columns:200px 1fr;gap:8px;align-items:center;font-size:13px">
        <span>${esc(v.input)}</span>
        ${bar(v)}</div>`).join("") + `</div>`;
    }).join("");
  }

  /** Draw cost per unit (stacked) against value per unit for 2 to 6 units in one county, and explain the jump.
   *  noCode: price every size at the duplex's construction cost per unit (the building-code test, notebook 24),
   *  offered only where the state's middle-housing law bars the commercial code (county.code_test). */
  function drawJump(county, noCode){
    const st = S.states[fips], c = st.counties[county], svg = d3.select("#"+IDP+"-jump");
    svg.selectAll("*").remove();
    const test = c.code_test; noCode = !!(noCode && test);
    const toggle = document.getElementById(IDP+"-code");
    toggle.innerHTML = test ? `<div class="seg small" role="group" aria-label="Building code" style="margin:0 0 14px"><button aria-pressed="${!noCode}" data-code="0">As built today</button><button aria-pressed="${noCode}" data-code="1">Without the commercial code's cost jump</button></div>` : "";
    document.getElementById(IDP+"-code-note").innerHTML = noCode ? `<p class="foot" style="margin:10px 0 0">Dashed outline: the construction cost per unit above a duplex's, with its soft costs, that the test removes (notebook 24).</p>` : "";
    toggle.querySelectorAll("button").forEach(b => b.onclick = () => drawJump(county, b.dataset.code === "1"));
    const order = Object.keys(c.sizes).sort();
    const two0 = c.sizes["2"], softPer = two0 ? two0["soft costs"] / (two0.land + two0.construction) : 0;   // soft costs per dollar of land and construction
    const atDuplex = h => { const s0 = c.sizes[h]; if(!noCode || h === "2") return s0;
      return {...s0, construction: two0.construction, "soft costs": (s0.land + two0.construction) * softPer, today: s0.land + s0.construction + s0["soft costs"]}; };
    const label = {house: "New house", adu: "ADU"}, P = k => k === "house" ? {...c.house, measured: true} : k === "adu" ? {...c.adu, measured: true} : atDuplex(k);
    const sizes = order.filter(k => P(k) && P(k).value != null);
    const cost = h => P(h).land + P(h).construction + P(h)["soft costs"];
    const W = 620, H = 340, m = {l: 64, r: 10, t: 34, b: 44};
    const x = d3.scaleBand().domain(sizes).range([m.l, W - m.r]).padding(0.32);
    const top = h => Math.max(cost(h), P(h).value, (c.sizes[h] ? c.sizes[h].land + c.sizes[h].construction + c.sizes[h]["soft costs"] : 0));   // today's cost too, so both views share one axis
    const y = d3.scaleLinear().domain([0, d3.max(sizes, top) * 1.12]).nice().range([H - m.b, m.t]);
    // Value ticks as light gridlines across the chart, no tick marks; the sizes along the bottom without ticks.
    svg.append("g").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat(v => "$" + v / 1000 + "k"))
      .call(g => g.select(".domain").remove()).call(g => g.selectAll(".tick line").attr("class", "grid").attr("stroke", "var(--line)")).call(g => g.selectAll(".tick text").attr("x", -8));
    svg.append("g").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickSize(0).tickPadding(10).tickFormat(h => label[h] || `${h} units`)).call(g => g.select(".domain").remove());
    const colors = {land: "var(--pf-land)", construction: "var(--pf-con)", "soft costs": "var(--pf-soft)"};
    sizes.forEach(h => {
      let y0 = 0; const g = svg.append("g").attr("opacity", P(h).measured ? 1 : 0.5);
      ["land", "construction", "soft costs"].forEach(k => { g.append("rect").attr("x", x(h)).attr("width", x.bandwidth())
        .attr("y", y(y0 + P(h)[k])).attr("height", y(y0) - y(y0 + P(h)[k])).attr("fill", colors[k])
        .append("title").text(`${k}: ${money(P(h)[k])} a unit`); y0 += P(h)[k]; });
      if(P(h).today) g.append("rect").attr("x", x(h)).attr("width", x.bandwidth()).attr("y", y(P(h).today)).attr("height", y(cost(h)) - y(P(h).today))
        .attr("fill", "none").attr("stroke", "var(--pf-con)").attr("stroke-dasharray", "4 3").append("title").text(`Construction removed: ${money(P(h).today - cost(h))} a unit, with its soft costs`);
      const room = P(h).value - cost(h);
      g.append("circle").attr("cx", x(h) + x.bandwidth() / 2).attr("cy", y(P(h).value)).attr("r", 6).attr("fill", "var(--brand)").attr("stroke", "#fff").attr("stroke-width", 2).append("title").text(`Value: ${money(P(h).value)} a unit`);
      g.append("text").attr("x", x(h) + x.bandwidth() / 2).attr("y", y(Math.max(cost(h), P(h).value, P(h).today || 0)) - 12).attr("text-anchor", "middle")
        .attr("font-size", 12).attr("font-weight", 700).attr("fill", room >= 0 ? "var(--ink)" : "var(--neg)")
        .text(Math.abs(room) < 1000 ? "about $0" : (room >= 0 ? "+" : "-") + "$" + fmt0(Math.abs(room) / 1000) + "k");
      if(!P(h).measured) g.append("text").attr("x", x(h) + x.bandwidth() / 2).attr("y", H - 6).attr("text-anchor", "middle").attr("font-size", 12).attr("fill", "var(--ink-2)").text("bracketed");
    });
    const two = c.sizes["2"], three = c.sizes["3"], ratio = st.small_building_ratio, pm = st.permits_a_year;
    const today = h => c.sizes[h].value - c.sizes[h].land - c.sizes[h].construction - c.sizes[h]["soft costs"];
    const r2 = today("2"), r3 = today("3");
    const dp = c.drop_parts, share = v => Math.round(100 * v / dp.drop);
    const best = m => Object.keys(m).reduce((a, b) => m[b] > m[a] ? b : a);
    const sizeName = h => ({"2": "duplex", "3": "triplex", "4": "fourplex"})[h] || `${h}-unit building`;
    const lawHere = Object.values(st.counties).some(x => x.code_test);
    const codeLine = test ? `<li><b>Without the commercial code's cost jump.</b> Arizona's middle-housing law (HB 2721, enacted in 2024; cities must comply by January 1, 2026) bars a municipality of 75,000 or more from requiring middle housing to meet the commercial building code or have fire sprinklers. Here that covers ${esc(test.cities.join(", "))}, ${Math.round(test.share * 100)}% of the county's single-family homes. Priced at a duplex's construction cost per unit, a triplex leaves ${money(test.margin["3"])} instead of ${money(r3)}, and the gap from a duplex shrinks from ${money(r2 - r3)} to ${money(test.margin["2"] - test.margin["3"])} a unit. The best size is ${best(test.margin) === "2" ? "still the duplex" : "now the " + sizeName(best(test.margin))}. The costs come from permits issued in 2021-2025, before that deadline, so they reflect the commercial code where it applied. A test, not a forecast: it assumes all of the construction jump is the code (notebook 24).</li>`
      : lawHere ? `<li><b>Building code.</b> No municipality here has 75,000 people, so Arizona's middle-housing law does not lift the commercial code here; the test (notebook 24) covers the four counties where it does.</li>` : "";
    const partsLine = dp && dp.drop < 0 ? `<li><b>What makes up the drop.</b> The margin falls ${money(-dp.drop)} a unit from a duplex to a triplex: costlier construction (with its soft costs) is ${share(dp.construction)}% of it, lower value per unit ${share(dp.value)}%, and cheaper land per unit offsets ${-share(dp.land)}%. A building code can act only on the construction part.</li>` : "";
    const pct = (a, b) => Math.round((b / a - 1) * 100);
    const reversed = ratio["2"] >= ratio["3"];
    const maxP = Math.max(pm["1"], pm["2"], pm["3-4"]), bar = (label, v) => `<div style="display:grid;grid-template-columns:190px 1fr 60px;gap:8px;align-items:center;font-size:13px"><span style="white-space:nowrap">${label}</span><span style="background:var(--accent);opacity:.5;height:10px;width:${Math.max(1, 100 * v / maxP)}%"></span><span>${fmt0(v)}</span></div>`;
    document.getElementById(IDP+"-why").innerHTML = `<h3>${esc(c.name)}: margin per unit ${money(r2)} for a duplex, ${money(r3)} for a triplex</h3>

      ${reversed ? `<p>In ${esc(window.STATE_DATA[fips].name)} the jump runs the other way: the state's duplex cost ratio (${ratio["2"].toFixed(2)}, from few units) is above the 3-4 unit ratio it uses (${ratio["3"].toFixed(2)}, national), so a triplex comes out less short than a duplex. Every size falls short, because lenders' values are low against building costs.</p>` :
      `<ul>
        <li><b>Construction per unit jumps ${pct(two.construction, three.construction)}%</b> (${money(two.construction)} to ${money(three.construction)}): builders declare a unit in a 3-4 unit building at ${ratio["3"].toFixed(2)} of a new house's cost, a duplex unit at ${ratio["2"].toFixed(2)} (Census permits issued 2021-2025, median year). A likely reason: three or more housing units usually fall under the commercial building code (fire separation, sprinklers); permits cannot confirm it.</li>
        <li><b>Sharing the lot saves little:</b> land per unit falls only from ${money(two.land)} to ${money(three.land)}, because land is cheap here.</li>
        <li><b>Value per unit falls</b> from ${money(two.value)} to ${money(three.value)}: units in bigger buildings are smaller (lenders' values, HMDA).</li>
        <li><b>Beyond three units</b> cost per unit stays flat while value keeps falling, so 4 to 6 unit buildings do slightly worse (5 and 6 are bracketed, not measured).</li>
        ${partsLine}
        ${codeLine}
      </ul>`}
      <p><b>Builders' choices agree.</b> Housing units permitted a year in ${esc(window.STATE_DATA[fips].name)}, 2021-2025, by the Census permit survey's building sizes (it counts 5 and 6 unit buildings with larger apartments, so they are not shown):</p>
      ${bar("Houses", pm["1"])}${bar("Duplex units", pm["2"])}${bar("Units in 3-4 unit buildings", pm["3-4"])}`;
  }

  /** Margin per unit for a new house, an ADU and each 2-6 unit building size, as diverging bars. */
  function drawPencil(county){
    const c = S.states[fips].counties[county], svg = d3.select("#"+IDP+"-pencil");
    svg.selectAll("*").remove();
    const room = p => p.value - p.land - p.construction - p["soft costs"];
    const rows = [["New house", room(c.house), true], ["ADU", room(c.adu), true],
      ...Object.keys(c.sizes).sort().map(h => [`${h} units`, room(c.sizes[h]), !!c.sizes[h].measured])];
    const W = 620, H = 300, m = {l: 150, r: 70, t: 10, b: 20};
    const ext = d3.max(rows, r => Math.abs(r[1])) * 1.05;
    const x = d3.scaleLinear().domain([-ext, ext]).range([m.l, W - m.r]), y = d3.scaleBand().domain(rows.map(r => r[0])).range([m.t, H - m.b]).padding(0.28);
    svg.append("line").attr("x1", x(0)).attr("x2", x(0)).attr("y1", m.t).attr("y2", H - m.b).attr("stroke", "var(--ink-3)");
    rows.forEach(([name, v, measured]) => {
      const g = svg.append("g").attr("opacity", measured ? 1 : 0.5);
      g.append("text").attr("x", 8).attr("y", y(name) + y.bandwidth() / 2 + 4).attr("text-anchor", "start").attr("font-size", 12).text(name + (measured ? "" : "*"));
      // Each bar in its project's colour (new house ink, ADU Reform 3's, 2 to 6 units Reform 2's): darker where it pays, lighter where it falls short; 1.25x the band.
      const tok = name === "New house" ? "ink" : name === "ADU" ? "r3" : "r2", hh = y.bandwidth() * 1.25;
      g.append("rect").attr("x", Math.min(x(0), x(v))).attr("width", Math.abs(x(v) - x(0))).attr("y", y(name) - (hh - y.bandwidth()) / 2).attr("height", hh)
        .attr("fill", tok === "ink" ? (v >= 0 ? "var(--ink-m5)" : "var(--ink-m2)") : `var(--${tok}-${v >= 0 ? "m4" : "m2"})`);
      g.append("text").attr("x", v >= 0 ? x(v) + 6 : x(v) - 6).attr("y", y(name) + y.bandwidth() / 2 + 4).attr("text-anchor", v >= 0 ? "start" : "end")
        .attr("font-size", 12).attr("font-weight", 700).text((v >= 0 ? "+" : "-") + "$" + fmt0(Math.abs(v) / 1000) + "k");
    });
    if(HOME){ const r2 = room(c.sizes["2"]), r3 = room(c.sizes["3"]), w = v => v >= 0 ? `leaves ${money(Math.round(v / 100) * 100)} a unit` : `falls ${money(Math.round(-v / 1000) * 1000)} short`;
      document.getElementById(IDP+"-pencilh").textContent = `In ${c.name} a duplex ${w(r2)}; a triplex ${w(r3)}`; }
    document.getElementById(IDP+"-pencil-note").innerHTML = `<p><b>${esc(c.name)}.</b> A new house leaves ${money(room(c.house))} a unit and a duplex ${money(room(c.sizes["2"]))}; an ADU ${money(room(c.adu))}; a triplex ${money(room(c.sizes["3"]))}.</p>
      <p>Each project is tested with its builder's costs and the return that builder needs. A <b>new house</b> is a production builder's (soft costs 10%), valued at what new houses sell for. An <b>ADU</b> is a homeowner's, on land they already own; its "value" is the loan its rent can carry. <b>2-6 unit buildings</b> are a small builder's (soft costs 30%), valued from lenders' values.</p>
      <p>Fees and the builder's or owner's return come out of this margin (the challenge's benchmark fee is $50,000 a unit, $25,000 after its fee cut). * 5 and 6 units are estimated from the trend, not measured.</p>`;
  }

  /** The formulas and sources behind every number: the same section the Simulator shows (js/how.js). */
  function drawHow(){
    const el = document.getElementById(IDP+"-how");
    if(!el) return;   // Home's layout has no place for it
    // Home links to it instead; the papers (Research, the Brief) show it (Research, Appendix B), so the formulas appear once.
    if(IDP !== "rx" && IDP !== "r2"){ el.remove(); return; }
    el.style.scrollMarginTop = "90px";
    el.innerHTML = `<h2>How we calculated these numbers</h2>${HOW.html()}`;
  }

  /** Every confounder found in the numbers, where it shows, and how the model handles it. Counties it affects
      say so in the Simulator's hover box. */
  function drawConfounders(){
    const r = (what, where, how, ref) => `<tr><td><b>${what}</b></td><td>${where}</td><td>${how}</td><td class="sub" style="margin:0">${ref}</td></tr>`;
    const el = document.getElementById(IDP+"-conf");
    if(!el) return;   // Home's layout has no place for it
    // Home links to it instead; the papers (Research, the Brief) show it (Research, Appendix C), so it appears once.
    if(IDP !== "rx" && IDP !== "r2"){ el.remove(); return; }
    el.style.scrollMarginTop = "90px";
    el.innerHTML = `<h2>How we handled outliers</h2>
      <p class="dek" style="max-width:none">Things in the data that could make a county's number look higher or lower than it is, found by checking unusually high and low counties across all 51 states (notebook 15). Where one applies to a county, the Simulator's hover box says so.</p>
      <div class="tablewrap"><table style="table-layout:fixed;width:100%"><colgroup><col style="width:17%"><col style="width:27%"><col style="width:41%"><col style="width:15%"></colgroup>
      <thead><tr><th>What we found</th><th>Where it shows</th><th>How we handle it</th><th>Source</th></tr></thead><tbody>
      ${r("The 2021-2022 permit spike", "A trend through recent years carries the pandemic-era peak and the decline after it.", "The 3-year average for every state, chosen because it forecast best across every county in the country; Arizona uses the fading trend that forecast its own history best, which follows the decline since 2022 without carrying the spike.", "Notebook 14 · D-143, D-157")}
      ${r("Small counties", "A county permitting a few dozen housing units swings by large percentages.", "In percent views, counties under 100 housing units permitted in 2025 are hatched, kept out of the colour scale and shown by their counts.", "Simulator map")}
      ${r("Rural home values run low", "The estimated value of a new house (owners' own estimates, scaled) is below its cost to build in 65% of U.S. counties (81% of the smaller half); manufactured homes and homes on tribal land likely pull it down.", "The fee cut never measures its saving against less than the cost to build. \"Does it pencil?\" and \"Why not here?\" keep the estimate, so they may look too pessimistic there; the hover box flags those counties. Open: a better rural value.", "D-144")}
      ${r("Apartments in the fee cut", "The cut saves the same dollars on every unit, but a unit in a big building is worth less than a house, so the saving is a larger share of it.", "Each building type gets its own price: a house its value; a unit in a 2-4 unit building its lenders' value; a unit in a building of 5 or more its cost to build plus a builder's 15% margin (still a floor: the land under it is not measured), blended by the county's mix. Valuing apartments from their rents instead moves Arizona's fee cut by 4% at most (cap rates 4.5% to 6.5%).", "D-145 · notebook 16")}
      ${r("Counties without land prices", "FHFA's land estimates skip some counties, which then had no cost and no price floor.", "The state's median lot is used; the hover box says so.", "D-145")}
      ${r("Declared costs far below a house's", "Some places declare far less than a house costs on their permits (Montgomery County, MS: $39,400 a house).", "Below half the state's figure, the state's construction value is used (390 counties, with those that declare none); the hover box says so.", "D-145")}
      ${r("Thin lenders' records", "Counties with fewer than 100 loans on small buildings.", "The state's values scaled to the county's home values, marked less certain.", "D-130")}
      ${r("State law not yet added", "States other than Arizona.", "Labelled \"National data\": public data available for every state, without the state's housing laws or Arizona's local data. Not finished estimates; where a state already allows ADUs or middle housing, those results are likely too high.", "D-140")}
      ${r("Rules the model does not test", "City fees on ADUs and small buildings, height and setback limits, transit-oriented density, design review and permitting time.", "Listed in \"Drivers\"; where they bind, a county shown as \"the economics\" may be held back by them instead.", "D-174")}
      ${r("Parking in three counties only", "Parking minimums are priced only where the model has read a city's parking code: Maricopa, Pima and Pinal.", "Other counties get no parking result; the three hold most of the units the baseline expects in buildings of two or more (notebook 34).", "notebook 34")}
      ${r("Fees that help approvals", "In Florida suburbs, impact fees for schools, roads and parks raised housing construction, apparently by easing approvals (Burge and Ihlanfeldt 2006).", "Listed as a limit of the fee cut: where fees fund what approval depends on, a cut may add fewer housing units than the model says.", "Burge and Ihlanfeldt 2006 · D-146")}
      ${r("A response measured from price-driven margins", "The supply response is fitted from every county's permits and builder margins since 2012, and margins moved mostly with prices.", "Used as the response to a fee cut; errors in the margin pull it toward zero, and older and simulated estimates run higher, so the fee cut may be understated.", "D-156")}
      ${r("Uptake borrowed from other places", "ADU and middle-housing rates come from Arizona cities, California, Seattle, Minneapolis and Portland.", "The same rates in every state, central where the typical project pays and low where not; an open question for experts.", "D-133")}
      ${r("Census counts miss ADUs and middle housing", "Building-type counts in permit files undercount both.", "Their outcomes come from city records and reports, not Census building types.", "D-111")}
      </tbody></table></div>`;
  }

  /** What the numbers assume and what they cannot say. */
  function drawLimits(){
    const A = S.assumptions, rng = a => `${a.value} (${a.low} to ${a.high})`;
    if(HOME) return drawHomeLimits(A, rng);
    document.getElementById(IDP+"-limits").innerHTML = `<h2>Assumptions and limitations</h2>
      <div class="grid cols2"><div><h3>The assumptions that matter most</h3><table><thead><tr><th>Assumption</th><th>Central (range)</th><th>From</th></tr></thead><tbody>
      <tr><td>ADUs built a year per 1,000 newly eligible houses</td><td>${rng(A.adu_uptake)}</td><td>Arizona's first year under its ADU law (Mesa, Tempe); California</td></tr>
      <tr><td>Homes in 2-6 unit buildings a year per 1,000</td><td>${rng(A.middle_housing_uptake)}</td><td>Minneapolis; Portland</td></tr>
      <tr><td>Response of building to a cost cut</td><td>${rng(A.supply_response_to_cost)}</td><td>Measured from every U.S. county's permits and margins (notebook 21)</td></tr>
      <tr><td>Soft costs, small buildings and ADUs</td><td>${Math.round(A.soft_cost_share.value*100)}% (${Math.round(A.soft_cost_share.low*100)}% to ${Math.round(A.soft_cost_share.high*100)}%)</td><td>Infill case studies</td></tr>
      <tr><td>Share of the new-home rent premium given to new small homes</td><td>Half (none to all)</td><td>An assumption: between an old building and a new complex</td></tr>
      <tr><td>Horizon</td><td>${A.horizon_years.value} years</td><td>The challenge</td></tr>
      </tbody></table><p class="dek">Every assumption, with its source and range, is in the project's assumptions file; the bars above show which move the results most.</p></div>
      <div><h3>What these numbers cannot tell you</h3><ul>
      <li><b>Rents, prices and who benefits.</b> The model counts housing units permitted, not whether rents fall or who moves in.</li>
      <li><b>What the public gives up or gets back.</b> What the added units pay within the five years is netted: city fees, property tax and, where the state has one (Arizona), construction sales tax. It is gross of the cost of services new housing needs (schools, roads, water), which is not counted. The fee cut's total of fees forgone is an upper bound: it charges every unit the challenge's benchmark fee, above what Arizona's cities charge, and it is mostly city revenue that moves to builders, landowners and buyers.</li>
      <li><b>Exact numbers.</b> The zoning reforms' ranges are wide: uptake rests on a few places' experience.</li>
      <li><b>Rural counties.</b> Where a county has little data, state figures stand in, and its result is less certain.</li>
      <li><b>5 and 6 unit buildings</b> are estimated from the trend across 2 to 4, not measured. The Census permit survey counts them with larger apartments, so no apartment data enter the 2-6 unit results; buildings of 5 to 9 units hold about 4% of the units in buildings of 5 or more completed in the West, 2021-2025 (U.S. Census Bureau), so the overlap is small.</li>
      <li><b>How cities carry out state laws.</b> The scenarios assume full adoption; permits Census does not tie to a county (in some states) get no added units from zoning.</li>
      <li><b>Gross units.</b> Some added units permitted would have been permitted in another form anyway.</li>
      <li><b>Places and years.</b> It does not predict a particular lot, or which year within the five.</li></ul></div></div>`;
  }

  /** Home's version: the assumptions table beside the inputs chart, and each limit in a line, with the full list behind a click. */
  function drawHomeLimits(A, rng){
    document.getElementById(IDP+"-assump").innerHTML = `<h3 class="t-title">The assumptions that matter most</h3><p class="caption cap">Central value and range; every assumption, with its source, is in the project's assumptions file</p>
      <div class="tablewrap flush"><table class="data compact"><thead><tr><th>Assumption</th><th>Central (range)</th><th>From</th></tr></thead><tbody>
      <tr><td>ADUs built a year per 1,000 newly eligible houses</td><td>${rng(A.adu_uptake)}</td><td>Arizona's first year under its ADU law (Mesa, Tempe); California</td></tr>
      <tr><td>Homes in 2-6 unit buildings a year per 1,000</td><td>${rng(A.middle_housing_uptake)}</td><td>Minneapolis; Portland</td></tr>
      <tr><td>Response of building to a cost cut</td><td>${rng(A.supply_response_to_cost)}</td><td>Measured from every U.S. county's permits and margins (notebook 21)</td></tr>
      <tr><td>Soft costs, small buildings and ADUs</td><td>${Math.round(A.soft_cost_share.value*100)}% (${Math.round(A.soft_cost_share.low*100)}% to ${Math.round(A.soft_cost_share.high*100)}%)</td><td>Infill case studies</td></tr>
      <tr><td>Share of the new-home rent premium given to new small homes</td><td>Half (none to all)</td><td>An assumption: between an old building and a new complex</td></tr>
      <tr><td>Horizon</td><td>${A.horizon_years.value} years</td><td>The challenge</td></tr>
      </tbody></table></div>`;
    const short = [["Rents, prices and who benefits", "Housing units permitted, not whether rents fall or who moves in."],
      ["What the public gives up or gets back", "Taxes and fees are netted; the cost of services new housing needs is not counted."],
      ["Exact numbers", "The zoning reforms' ranges are wide: uptake rests on a few places' experience."],
      ["Rural counties", "Where a county has little data, state figures stand in."],
      ["5 and 6 unit buildings", "Estimated from the trend across 2 to 4 units, not measured."],
      ["How cities carry out state laws", "The scenarios assume full adoption."],
      ["Gross units", "Some added units would have been permitted in another form anyway."],
      ["Places and years", "Not a particular lot, or which year within the five."]];
    document.getElementById(IDP+"-limits").innerHTML = `<p class="label">Limits</p><h2>What these numbers cannot tell you</h2>
      <ul class="lims">${short.map(([b, t]) => `<li><b>${b}.</b> ${t}</li>`).join("")}</ul>
      <details class="more"><summary>Read each limit in full</summary><div class="body"><ul>
      <li><b>Rents, prices and who benefits.</b> The model counts housing units permitted, not whether rents fall or who moves in.</li>
      <li><b>What the public gives up or gets back.</b> What the added units pay within the five years is netted: city fees, property tax and, where the state has one (Arizona), construction sales tax. It is gross of the cost of services new housing needs (schools, roads, water), which is not counted. The fee reduction's total of fees forgone is an upper bound: it charges every unit the challenge's benchmark fee, above what Arizona's cities charge, and it is mostly city revenue that moves to builders, landowners and buyers.</li>
      <li><b>Exact numbers.</b> The zoning reforms' ranges are wide: uptake rests on a few places' experience.</li>
      <li><b>Rural counties.</b> Where a county has little data, state figures stand in, and its result is less certain.</li>
      <li><b>5 and 6 unit buildings</b> are estimated from the trend across 2 to 4, not measured. The Census permit survey counts them with larger apartments, so no apartment data enter the 2-6 unit results; buildings of 5 to 9 units hold about 4% of the units in buildings of 5 or more completed in the West, 2021-2025 (U.S. Census Bureau), so the overlap is small.</li>
      <li><b>How cities carry out state laws.</b> The scenarios assume full adoption; permits Census does not tie to a county (in some states) get no added units from zoning.</li>
      <li><b>Gross units.</b> Some added units permitted would have been permitted in another form anyway.</li>
      <li><b>Places and years.</b> It does not predict a particular lot, or which year within the five.</li></ul></div></details>`;
  }

  function draw(){
    const st = S.states[fips], max = Math.max(...st.scenarios.map(s => s.high));
    if(!HOME){
    document.getElementById(IDP+"-cards").innerHTML = st.scenarios.map(s => card(s, max, window.STATE_DATA[fips].name, st)).join("");
    // "Where it applies" opens a small panel over the card, so the cards stay the same height.
    const closeAll = except => document.querySelectorAll("#"+IDP+"-cards .scopepop").forEach(p => { if(p !== except){ p.hidden = true; p.previousElementSibling.setAttribute("aria-expanded", "false"); } });
    document.querySelectorAll("#"+IDP+"-cards .scopebtn").forEach(b => b.onclick = e => { e.stopPropagation(); const p = b.nextElementSibling;
      closeAll(p); p.hidden = !p.hidden; b.setAttribute("aria-expanded", String(!p.hidden)); });
    document.addEventListener("click", () => closeAll(null));
    document.addEventListener("keydown", e => { if(e.key === "Escape") closeAll(null); });
    const [fee, mid] = [st.scenarios.find(s => s.key === "fee"), st.scenarios.find(s => s.key === "mid")];
    document.getElementById(IDP+"-rank").innerHTML = `Baseline under current law: ${fmt0(r50(st.baseline))} housing units permitted over five years. ` +
      (fee.low < mid.central || mid.high > fee.high ? "<b>The ranking of the fee cut and 2-6 units is not robust:</b> their ranges overlap. Per dollar of public cost, the zoning reforms come first." : "The fee cut brings the most units across the ranges.");
    const shown = Object.keys(S.states).sort().filter(f => !ONLY || ONLY.includes(f));
    document.getElementById(IDP+"-state").style.display = shown.length < 2 ? "none" : "";   // one state: no picker
    subnav(document.getElementById(IDP+"-state"), shown.map(f => [f, window.STATE_DATA[f] ? window.STATE_DATA[f].name : S.states[f].abbr]), fips, k => { fips = k; draw(); });
    }
    subnav(document.getElementById(IDP+"-layer"), [["mid", (HOME ? "Reform 2 · " : "") + "2-6 unit buildings"], ["adu", (HOME ? "Reform 3 · " : "") + "ADUs"]], layer, k => { layer = k; draw(); });
    const withSizes = Object.entries(st.counties).filter(([f, c]) => c.sizes && c.sizes["2"] && c.sizes["3"] && c.house && c.house.value != null && c.adu && c.adu.value != null).sort((a, b) => b[1].single_family - a[1].single_family);
    const sel = document.getElementById(IDP+"-county");
    sel.innerHTML = withSizes.map(([f, c]) => `<option value="${f}">${esc(c.name)}${c.values_from && c.values_from !== "county" ? " (state values, less certain)" : ""}</option>`).join("");
    sel.onchange = () => { drawPencil(sel.value); drawJump(sel.value); };
    if(withSizes.length){ drawPencil(withSizes[0][0]); drawJump(withSizes[0][0]); }
    drawMap(); drawSensitivity(); drawHow(); drawLimits(); drawConfounders();
  }
  draw();
}
