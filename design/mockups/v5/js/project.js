"use strict";
/** @file Draw the Pro Forma tab: the typical project behind a county's number, line by line.

   A reader picks a state, a county and a project: a new house under current law (status quo), the
   same house with the challenge's fee reduction, an ADU, or a building of 2 to 6 units (2, 3, 4 to 6,
   or all sizes combined). The tab shows what one housing unit costs to build (land, construction, soft
   costs), what it is worth, what is left, and how the model turns that into the county's added units
   permitted. Why it matters: every county number on the dashboard can be traced to a project a
   builder or a homeowner would recognise. Numbers are the model's own (window.SCENARIOS, written by
   design/export_scenarios.py from src/housing_model/assemble.py); nothing is computed here but sums. Under each
   line's source, a grey line shows the arithmetic behind it from the parts the model exports. */

// --- Choices ---
const PJ_PROJECTS = [["status","Status quo"],["fee","Fee reduction"],["adu","ADU"],["mid","2-6 units"],["parking","Parking reduction"]];
const PJ_UNITS = [["2","2 units"],["3","3 units"],["4-6","4-6 units"],["all","Combined"]];
const PJ_SIZES = {"2":["2"], "3":["3"], "4-6":["4","5","6"], "all":["2","3","4","5","6"]};
// How the All counties table is sorted: a column's key and direction (1 up, -1 down); none keeps the county menu's order.
let PJ_SORT = {key: null, dir: -1};

// The five choices, in the agreed order: tile label, name, colour token and the unit line under the state's total.
const PJ_TILES = {status: ["Status quo", "Current law, no reform", "st", "housing units permitted"], fee: ["Reform 1", "Development fee reduction", "r1", "added units permitted"],
  mid: ["Reform 2", "2 to 6 units per lot", "r2", "added units permitted"], adu: ["Reform 3", "Accessory dwelling units (ADUs)", "r3", "extra ADUs permitted"],
  parking: ["Also modeled", "Parking reduction", "r4", "added units permitted"]};
const PJ_ORDER = ["status", "fee", "mid", "adu", "parking"];
const pjLabel = k => k === "status" ? "Status quo: current law, no reform" : k === "parking" ? "Parking reduction" : `${PJ_TILES[k][0]} · ${PJ_TILES[k][1]}`;

RENDER.project = function(){
  // Only states with state and local data (Arizona): national-data states loaded in the Simulator are left out, since
  // their typical projects rest on national data alone (D-169).
  const S = window.SCENARIOS, name = f => (window.STATE_DATA[f]||{}).name || f;
  const states = Object.keys(S.states).filter(f => !S.states[f].rough).sort((a,b) => (b==="04") - (a==="04") || name(a).localeCompare(name(b)));
  document.getElementById("tab-project").innerHTML = `<section class="intro wrap">
    <p class="kick">Pro Forma</p>
    <h1>The typical project behind a county's number</h1>
    <div class="intro-side"><p class="lead">What one new housing unit costs to build in a county, what it is worth and what is left, for each of the challenge's reforms, and how the model turns that into added units permitted.</p>
      <p class="meta">These are the model's own numbers; the Research tab explains each line's source.</p></div>
  </section>
  <section class="setup" id="pj-setup" aria-labelledby="pj-setup-h"><div class="wrap">
    <div class="setup-head"><h2 class="t-title" id="pj-setup-h">Your analysis</h2><p>These two choices decide every table and chart below.</p></div>
    <div class="step"><span class="n">1</span><h3>Choose a reform</h3></div>
    <div class="tiles" id="pj-tiles" role="radiogroup" aria-label="Reform"></div>
    <div class="setup-row">
      <div class="pick-county"><div class="step"><span class="n">2</span><h3>Choose a county</h3></div>
        <div class="pickrow"><label class="select-big"><span class="sr">County</span><select id="pj-county"></select></label><p class="hint">or click a county in the table below</p></div></div>
      <div class="pick-state"><span class="label">State</span><label class="select-big quiet"><span class="sr">State</span><select id="pj-state">${states.map(f=>`<option value="${f}">${esc(window.STATE_DATA[f].name)}</option>`).join("")}</select></label></div>
    </div>
  </div></section>
  <div class="showing" role="status" aria-live="polite"><div class="wrap"><span class="label">Showing</span><span class="state" id="pj-show-st"></span><span class="sep s1">·</span>
    <span class="val"><span class="dot"></span><span class="rn" id="pj-show-rn"></span></span><span class="sep">·</span><span class="cty" id="pj-show-c"></span>
    <a class="change" href="#project" data-to-setup>Change<span class="long"> the reform or county</span> ↑</a></div></div>
  <section class="results wrap">
    <div class="panel" id="pj-allpanel">
      <div class="panel-head"><div><p class="label" id="pj-all-kicker"></p><h2 class="t-title-lg" id="pj-all-title"></h2></div><span class="tag" id="pj-all-tag"></span></div>
      <p class="scrollhint">Scroll sideways for every column →</p>
      <div class="tablewrap flush" id="pj-all"></div>
      <p class="caption allfoot" id="pj-allfoot"></p>
    </div>
    <div class="panel detail" id="pj-body"></div>
  </section>`;
  document.getElementById("pj-state").onchange = () => { location.hash = `project/${document.getElementById("pj-state").value}//${PJ_KIND}`; };
  document.getElementById("pj-county").onchange = () => { location.hash = `project/${document.getElementById("pj-state").value}/${document.getElementById("pj-county").value}/${PJ_KIND}`; };
  document.querySelector("#tab-project [data-to-setup]").onclick = e => { e.preventDefault(); document.getElementById("pj-setup").scrollIntoView({behavior: "smooth"}); };
};
// The reform shown, kept so the county and state menus can keep it.
let PJ_KIND = "status";

RENDER.project_sub = function(sub){
  const S = window.SCENARIOS, [f0,c0,k0,u0] = (sub||"").split("/");
  const f = S.states[f0] && !S.states[f0].rough ? f0 : S.states["04"] ? "04" : Object.keys(S.states)[0], ST = S.states[f], D = window.STATE_DATA[f];
  const ids = pjCountyIds(ST);
  // "all" or no county shows the first county: the All counties table is always on the page, above the county.
  const c = ids.includes(f+c0) ? f+c0 : ids.includes(c0) ? c0 : ids[0];
  const kind = PJ_PROJECTS.some(([k])=>k===k0) ? k0 : "status", units = PJ_SIZES[u0] ? u0 : "all";
  PJ_KIND = kind;
  document.getElementById("pj-state").value = f;
  // The reform's colours for the whole tab, the tiles with each project's state total, and the Showing bar.
  const tok = PJ_TILES[kind][2], tab = document.getElementById("tab-project");
  ["", "-solid", "-ink", "-tint", "-line"].forEach(x => tab.style.setProperty("--rc" + x, `var(--${tok}${x})`));
  const pkWhere = (() => { const n = Object.values(ST.counties).filter(x=>x.parking).map(x=>x.name.replace(/ County$/,"")); return n.length>1 ? n.slice(0,-1).join(", ")+" and "+n[n.length-1] : n[0]; })();
  const yrs0 = `${MODEL.S.origin}-${MODEL.S.origin+4}`, nobr = t => `<span style="white-space:nowrap">${t}</span>`;
  const tiles = document.getElementById("pj-tiles");
  tiles.innerHTML = PJ_ORDER.filter(k => k!=="parking" || pkWhere).map(k => { const [lab, nm, , unit] = PJ_TILES[k];
    return `<button type="button" class="tile" role="radio" aria-checked="${k===kind}" data-k="${k}"><span class="tl"><span class="radio"></span>${lab}</span>
      <span class="tn">${nm.replace("Development fee", "Development&nbsp;fee").replace(" (ADUs)", "&nbsp;(ADUs)")}</span>
      <span class="tv">${k==="status"?"":"+"}${fmt0(pjStateTotal(ST, k, ids))}</span><span class="tu">${unit}, ${nobr(yrs0)}${k==="parking" ? `; ${esc(pkWhere)} only` : ""}</span></button>`; }).join("");
  tiles.querySelectorAll(".tile").forEach(t => t.onclick = () => { location.hash = `project/${f}/${c.slice(2)}/${t.dataset.k}`; });
  document.getElementById("pj-show-st").textContent = D.name;
  document.getElementById("pj-show-rn").textContent = pjLabel(kind);
  document.getElementById("pj-show-c").textContent = ST.counties[c].name;
  document.getElementById("pj-all-tag").textContent = pjLabel(kind);
  document.getElementById("pj-all-tag").classList.toggle("neutral", kind==="status");
  // Grouped by metro size (D-166) when the model has it; counties with none stay in a plain list after the groups.
  const optOf = i => `<option value="${i.slice(2)}" ${i===c?"selected":""}>${esc(ST.counties[i].name)}</option>`;
  const groups = ["large","smaller","rural"].map(g=>[g, ids.filter(i=>ST.counties[i].metro===g)]).filter(([,l])=>l.length);
  document.getElementById("pj-county").innerHTML = (groups.length
    ? groups.map(([g,l])=>`<optgroup label="${METRO[g]}">${l.map(optOf).join("")}</optgroup>`).join("") + ids.filter(i=>!ST.counties[i].metro).map(optOf).join("")
    : ids.map(optOf).join(""));
  pjAllCounties(ST, D, ids, kind, c);
  const C = ST.counties[c], A = S.assumptions, O = MODEL.S.origin, yrs = `${O}-${O+4}`;
  const money = v => (v<0?"−$":"$")+fmt0(Math.abs(v)), pct = v => Math.round(v*100)+"%";
  // The Fees menu: the challenge's benchmark, or one of the county's own cities' fees on a new house (notebook 19),
  // for a new house only; the model's added units and every other result stay on the benchmark.
  const own = (kind==="status" || kind==="fee") && C.house_fees_by_city || [];
  const ownFees = n => { const m = n.match(/^(.*?) \((.*)\)$/); return m ? `${esc(m[1])}'s own fees (${esc(m[2])})` : `${esc(n)}'s own fees`; };
  const city = own[+u0] && /^\d+$/.test(u0||"") ? own[+u0] : null;
  // The county view's own menus, in its header row: the building size (2 to 6 units) and the Fees menu (a new house).
  const ctl = (id, lab, opts) => `<label class="ctl"><span class="label">${lab}</span><select id="${id}">${opts}</select></label>`;
  const ctls = (kind==="mid" ? ctl("pj-units", "Homes in the building", PJ_UNITS.map(([k,n])=>`<option value="${k}"${k===units?" selected":""}>${n}</option>`).join("")) : "")
    + (own.length ? ctl("pj-fees", "Fees", `<option value="">The challenge's ${money(ST.fee.benchmark)}</option>` + own.map(([n,v],i)=>`<option value="${i}"${city && +u0===i?" selected":""}>${ownFees(n)}, ${money(Math.round(v/100)*100)}</option>`).join("")) : "");
  const bench = ST.fee.benchmark, benchSaving = bench*ST.fee.cut;
  const fee = city ? city[1] : bench, cutFee = fee*(1-ST.fee.cut), saving = fee-cutFee;
  const feeSource = city ? `${ownFees(city[0])} on a new house today (notebook 19)` : `The challenge's benchmark, ${money(fee)} a unit`;
  // The arithmetic behind each line (design/export_scenarios.py, project_parts), a grey line under its source.
  const X = C.parts, cents = v => "$"+(+v).toFixed(2), math = t => t ? `<span class="pj-math">${t}</span>` : "";
  const FEE_PARTS = [["water_sewer","water and sewer"],["other","other impact fees"],["building","building permit"],["environmental","environmental review"],["planning","planning review"]];
  const cityParts = city && (C.house_fee_parts_by_city||[]).find(([n])=>n===city[0]);
  const feeMath = cityParts ? FEE_PARTS.filter(([k])=>cityParts[1][k]>0).map(([k,n])=>`${n[0].toUpperCase()+n.slice(1)} ${money(cityParts[1][k])}`).join(" · ") : "";
  const houseMath = X ? {land: `${fmt0(X.lot_sqft)} sq ft × ${cents(X.land_per_sqft)} a sq ft`, construction: `${fmt0(X.house_sqft)} sq ft × ${cents(X.cost_per_sqft)} a sq ft`, fees: feeMath} : {fees: feeMath};
  const cityNote = city ? `<p class="caption dfoot">The model's added units permitted, here and on every other tab, use the challenge's ${money(bench)} benchmark, as the challenge requires; this choice changes only the Fees line and what is left.</p>` : "";
  const room = p => p.value - p.land - p.construction - p["soft costs"];
  const where = `${esc(C.name)}, ${esc(D.name)}`;
  const head = title => `<div class="head"><div><p class="label">${where}</p><h2 class="t-title-lg">${title}</h2></div>${ctls ? `<div class="ctls">${ctls}</div>` : ""}</div>`;
  /** One "Where each line comes from" drawer under the chart: each line's source and arithmetic. */
  const drawer = notes => notes.length ? `<details class="more"><summary>Where each line comes from</summary><div class="body"><dl class="notes">${notes.map(([n,t])=>`<dt>${n}</dt><dd>${t}</dd>`).join("")}</dl></div></details>` : "";
  const amt = v => `${v<0?' class="n neg"':' class="n"'}`;
  let html;

  /** The "after fees" line (D-150): what the project would pay in fees in the county's cities today, beside
   *  the before-fees result above. Arizona only for now; ADUs under Laws 2026, ch. 121's cap. */
  function afterFees(which){
    if(C.adu_fees==null || !C.fee_cities) return "";
    const cities = C.fee_cities.length>1 ? C.fee_cities.slice(0,-1).join(", ")+" and "+C.fee_cities.slice(-1) : C.fee_cities[0];
    const mean = C.fee_cities.length>1 ? "the average of " : "";
    if(which==="adu"){ const left=C.adu_room_after_fees;
      return `<div class="after"><p class="label">After fees</p><p><b${left<0?' class="neg"':""}>${money(left)}</b> left after about <b>${money(C.adu_fees)}</b> of fees (${money(C.adu_fees_low)} to ${money(C.adu_fees_high)}), ${mean}what ${esc(cities)} would charge this ADU today.</p>
        <p class="foot">Arizona's Laws 2026, chapter 121 (from September 12, 2026) caps an ADU's fees: water and sewer only for its added demand, other development fees at most a quarter of a house's. Mesa charges its water and sewer capacity fee only for a new or larger meter, so an ADU on the house's meter pays none there. Building permit fees follow its value.</p></div>`; }
    const h = String(C.mid_best_size_after_fees||C.mid_best_size), fee = (C.mid_fees||{})[h], left = C.mid_room_after_fees;
    if(fee==null || left==null) return "";
    return `<div class="after"><p class="label">After fees</p><p>The best size after fees, <b>${h} units</b>, leaves <b${left<0?' class="neg"':""}>${money(left)}</b> a unit after about <b>${money(fee)}</b> of fees a unit, ${mean}what ${esc(cities)} would charge today.</p>
      <p class="foot">Each unit pays a house's water, sewer and other development fees and building permit fees by its value; the building's planning and site review fees are shared.</p></div>`;
  }
  /** A cost-and-value table for one or more projects: columns are projects, rows the lines; numbers only. Each line's
   *  source goes into notes (for the drawer under the chart). cols: [header, project, shown (tinted), sub-label].
   *  opts.fees: one fee for every column, or one per column. */
  function table(cols, opts={}){
    const notes = [], feeOf = i => opts.fees==null ? 0 : Array.isArray(opts.fees) ? opts.fees[i] : opts.fees;
    const total = (p,i) => p.land + p.construction + p["soft costs"] + feeOf(i);
    const row = (name, f, note, bold, key) => { note = (note||"") + math((opts.math||{})[key]); if(note) notes.push([name, note]);
      return `<tr${bold?' class="b"':""}><td class="first">${name}</td>${cols.map(([,p,on],i)=>{ const v = f(p,i); return `<td class="n${on?" on":""}${v<0?" neg":""}">${money(v)}</td>`; }).join("")}</tr>`; };
    const body = `${row("Land", p=>p.land, opts.landNote, false, "land")}
      ${row("Construction", p=>p.construction, opts.conNote, false, "construction")}
      ${row("Soft costs", p=>p["soft costs"], opts.softNote)}
      ${opts.fees!=null ? row("Fees", (p,i)=>feeOf(i), opts.feeNote, false, "fees") : ""}
      ${row("Total cost", (p,i)=>total(p,i), "", true)}
      ${row(opts.valueName||"Value", p=>p.value, opts.valueNote, false, "value")}
      ${row(opts.fees!=null ? "Left after fees" : "Left before fees", (p,i)=>p.value-total(p,i), opts.leftNote, true)}
      ${opts.building ? row("Left for the whole building", (p,i)=>(p.value-total(p,i))*p.homes, "per unit × units in the building") : ""}`;
    return {notes, html: `<div class="tablewrap flush"><table class="data pfone"><thead><tr><th>${opts.first||"Per unit"}</th>${cols.map(([h,,on,sub])=>`<th class="n${on?" on":""}">${h}${sub?`<span class="best">${sub}</span>`:""}</th>`).join("")}</tr></thead><tbody>
      ${body}</tbody></table></div>`};
  }
  /** Cost against value for each column: a Cost bar (land, construction, soft costs, fees) and a Value bar, each ending in
   *  the table's own Total cost and Value. */
  function bars(cols, fees, valueName){
    const pieces = [["Land","land","--pf-land"],["Construction","construction","--pf-con"],["Soft costs","soft costs","--pf-soft"]].concat(fees?[["Fees","fees","--pf-fees"]]:[]);
    const feeOf = i => fees ? fees[i] : 0, part = (p,k,i) => k==="fees" ? feeOf(i) : p[k];
    const cost = (p,i) => p.land + p.construction + p["soft costs"] + feeOf(i);
    const max = d3.max(cols, ([,p],i)=>Math.max(cost(p,i), p.value)), w = v => (Math.max(0,v) / max * 78).toFixed(2) + "%";
    return `<div class="bars">${cols.map(([h,p],i)=>`<div><div class="bh">${h}</div>
      <div class="bt"><span>Cost</span><span class="track2"><span class="stack" style="width:${w(cost(p,i))}">${pieces.map(([n,k,c])=>`<i style="width:${(part(p,k,i)/cost(p,i)*100).toFixed(2)}%;background:var(${c})" title="${n}: ${money(part(p,k,i))}"></i>`).join("")}</span><span class="bv">${money(cost(p,i))}</span></span></div>
      <div class="bt"><span>Value</span><span class="track2"><span class="stack" style="width:${w(p.value)}"><i style="width:100%;background:var(--pf-value)" title="${valueName||"Value"}: ${money(p.value)}"></i></span><span class="bv">${money(p.value)}</span></span></div></div>`).join("")}</div>
      <div class="keys bars-keys">${pieces.map(([n,,c])=>`<span><i style="background:var(${c})"></i>${n}</span>`).join("")}<span><i style="background:var(--pf-value)"></i>${valueName||"Value"}</span></div>`;
  }
  /** The side: how the project becomes the county's number, its figure large in the reform's ink. */
  const card = (title, big, biglab, body) => `<aside class="side"><div><h3>${title}</h3><div class="big">${big}</div><p class="biglab">${biglab}</p></div><div>${body}</div></aside>`;
  const grid = (main, side, wide) => `<div class="detail-grid${wide?" wide":""}"><div class="main">${main}</div>${side}</div>`;
  const houseNotes = {landNote:"The county's typical lot: lot size × land value per square foot (FHFA)", conNote:"What builders declare on permits for a new house (Census, 2021-2025)",
    softNote:`${pct(A.soft_cost_share_single_family.value)} of total cost, a production builder's`, valueNote:"New homes' median sale price in the Census division, scaled to the county's newer homes (Survey of Construction, ACS)"};
  let cols;

  if(kind==="status" || kind==="fee"){
    const H = C.house, cut = kind==="fee";
    cols = cut ? [["Current law", H, false], ["Reform 1", H, true]] : [["New house", H, false]];
    const left = H.value - H.land - H.construction - H["soft costs"];
    const T = cut
      ? table(cols, {...houseNotes, math: {...houseMath, fees: feeMath && feeMath+", each halved by the cut"}, fees: [fee, cutFee], feeNote: `${feeSource}, cut by ${pct(ST.fee.cut)}`, leftNote: `The builder keeps ${money(saving)} more a unit`})
      : table(cols, {...houseNotes, math: houseMath, fees: fee, feeNote: city ? feeSource : `The challenge's benchmark for all fees, ${money(fee)} a unit`});
    // The fee cost per added unit in Home's rounding ("$1.27 million").
    const perAdded = (benchSaving*C.baseline - (bench-benchSaving)*C.fee_homes)/C.fee_homes;
    const mil = v => v>=1e6 ? "$"+(v/1e6).toFixed(2)+" million" : money(Math.round(v/1000)*1000);
    // Totals of a billion or more in Home's form ("$3.5 billion").
    const bn = v => v>=1e9 ? "$"+(v/1e9).toFixed(1)+" billion" : money(v);
    const side = cut
      ? card("How the saving becomes added units permitted", "+"+fmt0(r50(C.fee_homes)), `added units permitted in ${esc(C.name)}, ${yrs}`,
          `<p>Saving ÷ value: ${money(benchSaving)} ÷ ${money(H.value)} = <b>${(benchSaving/H.value*100).toFixed(1)}%</b> of a new unit's price.</p>
          <p>Added units permitted = housing units permitted under current law (${fmt0(r50(C.baseline))} over five years) × supply response (${A.supply_response_to_cost.value}; range ${A.supply_response_to_cost.low} to ${A.supply_response_to_cost.high}) × ${(benchSaving/H.value*100).toFixed(1)}% = <b>${fmt0(r50(C.fee_homes))}</b>.</p>
          <p class="sub">Public cost: fees forgone on every unit permitted, less the fees the added units permitted still pay: ${money(benchSaving)} × ${fmt0(r50(C.baseline))} − ${money(bench-benchSaving)} × ${fmt0(r50(C.fee_homes))} ≈ <b>${bn(Math.round((benchSaving*C.baseline - (bench-benchSaving)*C.fee_homes)/1e6)*1e6)}</b> over five years, about ${mil(perAdded)} per added unit permitted.</p>`)
      : card("Under current law", fmt0(r50(C.baseline)), `housing units permitted in ${esc(C.name)}, ${yrs} (the tested baseline)`,
          `<p>The typical new house leaves <b>${money(left)}</b> before fees (${pct(left/H.value)} of its value) and <b>${money(left-bench)}</b> after the challenge's ${money(bench)} in fees.</p>
          <p class="sub">The baseline is the county's own permit history, not this project: these lines show what a builder faces today, the starting point for the reforms.</p>`);
    html = head(cut?"A new house with the fee reduction":"A new house under current law") +
      grid(T.html + bars(cols, cut ? [fee, cutFee] : [fee]) + drawer(T.notes) + cityNote, side);
  }
  else if(kind==="adu"){
    const P = C.adu, left = room(P), pays = left >= 0;
    cols = [["ADU", P, false]];
    const T = table(cols, {landNote:"None: the homeowner already owns the lot",
      conNote:`The county's new-house cost per sq ft × ${A.adu_cost_ratio.value} (small homes cost more per sq ft) × ${fmt0(A.adu_size_square_feet.value)} sq ft`,
      softNote:`${pct(A.soft_cost_share.value)} of total cost`, valueName:"Loan its rent can carry",
      valueNote:`1-bedroom rent less vacancy, ${money(A.operating_cost_single_home.value)} a year of operating costs and property taxes, over 30 years at ${(S.inputs.mortgage_rate*100).toFixed(1)}%`,
      leftNote:"Positive: the rent repays the loan that builds it",
      math: X ? {construction: `${cents(X.cost_per_sqft)} a sq ft × ${X.adu_ratio} × ${fmt0(X.adu_sqft)} sq ft`,
        value: X.adu_value ? (V => `${money(V.rent)} a month × 12 (raised halfway toward newer homes' rents), less ${(V.vacancy*100).toFixed(1)}% vacancy, ${money(V.operating)} of costs and ${money(V.tax)} of tax = ${money(V.net_rent)} a year, over ${V.years} years at ${(V.rate*100).toFixed(1)}%`)(X.adu_value) : ""} : {}});
    html = head(`An ADU, built by the homeowner: ${pays?"pays for itself":"does not pay for itself"}`) + grid(T.html + bars(cols, null, "Loan its rent can carry") + drawer(T.notes) +
      `<p class="caption dfoot">Before fees: the model's test leaves fees out. ${P.value<0?"Here the rent does not even cover operating costs and taxes, so it carries no loan.":""}</p>${afterFees("adu")}`,
      card("How the county's extra ADUs permitted are counted", "+"+fmt0(r50(C.adu_homes)), `extra ADUs permitted in ${esc(C.name)}, ${yrs}`, `
        <p>Single-family homes the reform newly reaches: <b>${fmt0(r50(C.eligible_adu))}</b> of ${fmt0(r50(C.single_family))}${C.eligible_adu<C.single_family?" (state law already allows ADUs on the rest)":""}.</p>
        <p>× <b>${pays?A.adu_uptake.value:A.adu_uptake.low}</b> ADUs a year per 1,000 of them (${pays?"the central rate, because the typical ADU pays for itself here":"the low rate, held flat, because the typical ADU does not pay for itself here"}), ${pays?`built up over the first years (${pct(A.uptake_ramp_first_year_share.value)} in year one, full by year four)`:"for five years"}.</p>`));
  }
  else if(kind==="parking"){
    // Removing parking minimums (PARKING-REDUCTION; notebook 34): by building type, every input central.
    const PK = C.parking, SP = ST.parking, cov = SP && SP.coverage;
    const counties = Object.values(ST.counties).filter(x=>x.parking).map(x=>x.name.replace(/ County$/,""));
    const which = counties.length>1 ? counties.slice(0,-1).join(", ")+" and "+counties.slice(-1) : counties[0];
    const reach = cov ? `${esc(which)}, which hold ${pct(cov.units/cov.state_units)} of the housing units ${esc(D.name)}'s baseline expects in buildings of two or more units` : "";
    if(!PK){
      html = head("Parking reduction: no result for this county") + `<div class="noresult"><p>The model has a parking result only where it has read a city's parking code: ${reach}. No city code stands for ${esc(C.name)}.</p></div>`;
      document.getElementById("pj-body").innerHTML = html;
      return;
    }
    const K = [["2","2-unit"],["3-4","3-4 unit"],["5+","5 or more"]].filter(([k])=>PK.central && PK.central[k]);
    const cen = k => PK.central[k], two = v => (+v).toFixed(2);
    const r = (name, f, note, bold) => `<tr${bold?' class="b"':""}><td class="first">${name}</td>${K.map(([k])=>`<td class="n">${f(cen(k), k)}</td>`).join("")}</tr>`;
    const tbl = `<div class="tablewrap flush"><table class="data pfone"><thead><tr><th>Per unit, every input central</th>${K.map(([,n])=>`<th class="n">${n}</th>`).join("")}</tr></thead><tbody>
      ${r("Spaces required", p=>two(p.spaces))}
      ${r("Share builders stop building", p=>pct(p.share))}
      ${r("Cost of a space", p=>money(p.cost_per_space))}
      ${r("Saving", p=>money(p.saving), "", true)}
      ${r("Price of a new unit", p=>money(p.price))}
      ${r("Saving, share of the price", p=>(p.saving/p.price*100).toFixed(2)+"%")}
      ${r(`Units permitted under current law, ${yrs}`, p=>fmt0(r50(p.units)))}
      ${r(`Added units permitted, ${yrs}`, p=>"+"+(p.added<10 ? p.added.toFixed(1) : fmt0(p.added)), "", true)}</tbody></table></div>`;
    const notes = [["Spaces required", "What the county's cities require per unit, from their own codes; a county with two cities takes their average. Where HB 2721 caps small buildings at one space per unit near downtown, the cap is weighed in by the share of the city it reaches"],
      ["Share builders stop building", `The middle of ten U.S. places' reductions after their minimums ended, scaled down because most of them are cores or near transit (range ${pct(A.parking_share_dropped.low)} to ${pct(A.parking_share_dropped.high)})`],
      ["Cost of a space", `The land under a surface space: ${fmt0(A.surface_parking_square_feet_per_space.value)} sq ft${X?` × ${cents(X.land_per_sqft)} a sq ft`:""} (FHFA); paving is not counted, so the saving is understated`],
      ["Price of a new unit", "As in the fee reduction: a unit in a 2-4 unit building at lenders' value, in a building of 5 or more at its cost to build plus a builder's margin"],
      ["Added units permitted", `Units permitted under current law × supply response (${A.supply_response_to_cost.value}) × saving ÷ price, as for the fee reduction`]];
    const sum = c => Object.values(PK[c]||{}).reduce((t,p)=>t+p.added,0);
    html = head("Removing parking minimums, buildings of two or more units") + grid(tbl + drawer(notes) +
      `<p class="caption dfoot">New houses are left out: a house's own driveway or garage is part of its construction cost. The rules were fixed before any parking number was computed (notebook 34).</p>`,
      card("How the saving becomes added units permitted", "+"+fmt0(sum("central")), `added units permitted in ${esc(C.name)}, ${yrs}`, `
        <p>Range <b>${fmt0(sum("low"))}</b> to <b>${fmt0(sum("high"))}</b>. The low end assumes builders keep every required space, as some places' builders did. The high end prices every space as an above-ground structured one (${money(PK.high[K[K.length-1][0]].cost_per_space)}), with the most spaces required and the largest share dropped.</p>
        <p class="sub">The low and high ends take every input's own low or high value at once, so they are the corners of the range, not a likely spread. The model has a parking result for ${reach}.</p>`), K.length >= 3);
    document.getElementById("pj-body").innerHTML = html;
    return;
  }
  else {
    const sizes = PJ_SIZES[units].filter(h=>C.sizes[h]), best = String(C.mid_best_size);
    cols = sizes.map(h=>[`${h} units${C.sizes[h].measured?"":" *"}`, {...C.sizes[h], homes:+h}, units==="all" && h===best, units==="all" && h===best ? "Best size" : ""]);
    const T = table(cols, {landNote:"The county's typical lot, shared among the units on it",
      conNote:`The new-house cost × ${ST.small_building_ratio["2"].toFixed(2)} for a duplex unit, × ${ST.small_building_ratio["3"].toFixed(2)} for 3 or more (Census permits)`,
      softNote:`${pct(A.soft_cost_share.value)} of total cost, a small builder's`, valueNote:"What lenders relied on for buildings of that size, per unit (HMDA), raised halfway toward newer homes' rents", building:true,
      math: X ? {land: `${money(C.house.land)} ÷ units in the building`, construction: `of a new house's ${money(C.house.construction)}`,
        value: `Lenders' value per unit × ${X.value_factor.toFixed(3)}`} : {}});
    const pays = C.mid_room >= 0;
    html = head(`${units==="all"?"Buildings of 2 to 6 units":PJ_UNITS.find(([k])=>k===units)[1].replace(" units"," unit")+" buildings"}, built by a small builder`) +
      grid(T.html + bars(cols.map(([h,p])=>[h.replace(" *",""),p])) + drawer(T.notes) + `<p class="caption dfoot">Before fees: the model's test leaves fees out.${sizes.some(h=>!C.sizes[h].measured)?" * 5 and 6 units continue the trend from 2 to 4 units; lenders' records have too few buildings of that size to measure.":""}${C.values_from&&C.values_from!=="county"?` Lenders' values here: ${esc(C.values_from)}.`:""}</p>${afterFees("mid")}`,
      card("How the county's added units permitted are counted", "+"+fmt0(r50(C.mid_homes)), `added units in 2-6 unit buildings permitted in ${esc(C.name)}, ${yrs}`, `
        <p>The model picks the best size for the county: here <b>${best} units</b>, leaving ${money(C.mid_room)} a unit, so the typical building ${pays?"pays for itself":"does not pay for itself"}.</p>
        <p>Single-family homes the reform newly reaches: <b>${fmt0(r50(C.eligible_mid))}</b> × <b>${pays?A.middle_housing_uptake.value:A.middle_housing_uptake.low}</b> housing units permitted a year per 1,000 (${pays?"the central rate, built up over the first years":"the low rate, held flat"}).</p>
        ${units!=="all"?`<p class="sub">The added units permitted are for 2 to 6 unit buildings together: the uptake rates come from reforms that counted them together, so the model does not split them by size.</p>`:""}`), sizes.length >= 3);
  }
  document.getElementById("pj-body").innerHTML = html;
  // The county view's menus change only the county view.
  const uSel = document.getElementById("pj-units"), fSel = document.getElementById("pj-fees");
  if(uSel) uSel.onchange = () => { location.hash = `project/${f}/${c.slice(2)}/mid/${uSel.value}`; };
  if(fSel) fSel.onchange = () => { location.hash = `project/${f}/${c.slice(2)}/${kind}` + (fSel.value ? `/${fSel.value}` : ""); };
};

/** All counties: each county's typical project for the chosen reform, one row each, sortable by any column. The
 *  model has no statewide typical project (it never averages counties), so the Arizona row adds only the units,
 *  which are the state's results on Home and in the Simulator. A county's name opens its own Pro Forma. */
/** The counties with a typical project, largest first: the rows of the all-counties table. */
const pjCountyIds = ST => Object.keys(ST.counties).filter(i=>ST.counties[i].house && ST.counties[i].house.value!=null).sort((a,b)=>ST.counties[b].single_family-ST.counties[a].single_family);
/** Each project kind's heading, as the all-counties table and Home's parking card show it. */
const PJ_TITLE = {status:"A new house under current law", fee:"A new house with the fee reduction", adu:"An ADU, built by the homeowner", mid:"Buildings of 2 to 6 units, at each county's best size", parking:"Removing parking minimums, buildings of two or more units"};
/** The table's rows for one kind: 2 to 6 units needs the best size's value; parking only where a city's parking code was read. */
const pjRows = (ST, ids, kind) => ids.map(i => { const C = ST.counties[i]; return {i, C, P: (C.sizes||{})[String(C.mid_best_size)] || {}}; })
  .filter(r => (kind!=="mid" || r.P.value!=null) && (kind!=="parking" || r.C.parking));
/** A state's housing units for one kind, as the all-counties table's state row shows them: the counties' units added up,
 *  rounded to 50 (parking, a small total, to the unit). Home's parking card reads the same figure. */
const PJ_ADDED = {status: r=>r.C.baseline, fee: r=>r.C.fee_homes, adu: r=>r.C.adu_homes, mid: r=>r.C.mid_homes,
  parking: r=>Object.values(r.C.parking.central).reduce((t,p)=>t+p.added,0)};
function pjStateTotal(ST, kind, ids=pjCountyIds(ST)){
  const total = pjRows(ST, ids, kind).reduce((t,r)=>t+(PJ_ADDED[kind](r)||0),0);
  return kind==="parking" ? total : r50(total);
}
function pjAllCounties(ST, D, ids, kind, sel){
  const S = window.SCENARIOS, A = S.assumptions, O = MODEL.S.origin, yrs = `${O}-${O+4}`;
  const money = v => v==null ? "—" : (v<0?"−$":"$")+fmt0(Math.abs(v)), fee = ST.fee.benchmark, cutFee = fee*(1-ST.fee.cut);
  const cost = p => p.land + p.construction + p["soft costs"];
  const pays = v => v==null ? "—" : v ? "Pays" : "Does not pay";
  const col = (key, head, get, show, num=true) => ({key, head, get, show: show || (r => money(get(r))), num});
  // The columns for each reform; units columns are the ones the Arizona row adds.
  const cols = {
    status: [col("land","Land",r=>r.C.house.land), col("construction","Construction",r=>r.C.house.construction), col("soft","Soft costs",r=>r.C.house["soft costs"]),
      col("fees","Fees",()=>fee), col("total","Total cost",r=>cost(r.C.house)+fee), col("value","Value",r=>r.C.house.value),
      col("left","Left after fees",r=>r.C.house.value-cost(r.C.house)-fee), col("units",`Units permitted, ${yrs}`,r=>r.C.baseline,r=>fmt0(r50(r.C.baseline)))],
    fee: [col("land","Land",r=>r.C.house.land), col("construction","Construction",r=>r.C.house.construction), col("soft","Soft costs",r=>r.C.house["soft costs"]),
      col("fees","Fees, current law",()=>fee), col("feescut","Fees, fee reduction",()=>cutFee),
      col("total","Total cost, current law",r=>cost(r.C.house)+fee), col("totalcut","Total cost, fee reduction",r=>cost(r.C.house)+cutFee),
      col("value","Value",r=>r.C.house.value), col("left","Left after the reduced fees",r=>r.C.house.value-cost(r.C.house)-cutFee),
      col("units",`Added units permitted, ${yrs}`,r=>r.C.fee_homes,r=>"+"+fmt0(r50(r.C.fee_homes)))],
    adu: [col("construction","Construction",r=>r.C.adu.construction), col("soft","Soft costs",r=>r.C.adu["soft costs"]), col("total","Total cost",r=>cost(r.C.adu)),
      col("value","Loan its rent can carry",r=>r.C.adu.value), col("left","Left before fees",r=>r.C.adu.value-cost(r.C.adu)),
      col("pays","The typical ADU",r=>r.C.adu_pays===true?1:r.C.adu_pays===false?0:-1,r=>pays(r.C.adu_pays),false),
      col("units",`Extra ADUs permitted, ${yrs}`,r=>r.C.adu_homes,r=>"+"+fmt0(r50(r.C.adu_homes)))],
    mid: [col("size","Best size",r=>r.C.mid_best_size,r=>`${r.C.mid_best_size} units`), col("land","Land",r=>r.P.land), col("construction","Construction",r=>r.P.construction),
      col("soft","Soft costs",r=>r.P["soft costs"]), col("total","Total cost",r=>cost(r.P)), col("value","Value",r=>r.P.value),
      col("left","Left before fees",r=>r.P.value-cost(r.P)), col("pays","The typical building",r=>r.C.mid_pays===true?1:r.C.mid_pays===false?0:-1,r=>pays(r.C.mid_pays),false),
      col("units",`Added units permitted, ${yrs}`,r=>r.C.mid_homes,r=>"+"+fmt0(r50(r.C.mid_homes)))],
    parking: [col("spaces","Spaces required, buildings of 5 or more",r=>(r.C.parking.central["5+"]||{}).spaces,r=>{const v=(r.C.parking.central["5+"]||{}).spaces; return v==null?"—":(+v).toFixed(2);}),
      col("cost","Cost of a space",r=>(r.C.parking.central["5+"]||{}).cost_per_space), col("saving","Saving per unit, buildings of 5 or more",r=>(r.C.parking.central["5+"]||{}).saving),
      col("base",`Units in buildings of 2 or more under current law, ${yrs}`,r=>Object.values(r.C.parking.central).reduce((t,p)=>t+p.units,0),r=>fmt0(r50(Object.values(r.C.parking.central).reduce((t,p)=>t+p.units,0)))),
      col("units",`Added units permitted, ${yrs}`,r=>Object.values(r.C.parking.central).reduce((t,p)=>t+p.added,0),r=>"+"+fmt0(Object.values(r.C.parking.central).reduce((t,p)=>t+p.added,0))),
      col("range","Range",r=>Object.values(r.C.parking.high).reduce((t,p)=>t+p.added,0),r=>`${fmt0(Object.values(r.C.parking.low).reduce((t,p)=>t+p.added,0))} to ${fmt0(Object.values(r.C.parking.high).reduce((t,p)=>t+p.added,0))}`)]}[kind];
  const rows = pjRows(ST, ids, kind);
  const sorted = () => { const k = cols.find(x=>x.key===PJ_SORT.key); return k ? rows.slice().sort((a,b)=>(k.get(a)-k.get(b))*PJ_SORT.dir) : rows; };
  const title = PJ_TITLE[kind];
  // Two header rows: a group row ("Per housing unit", "County total, 2026-2030") over short column labels on two lines.
  const HEAD = {land: "Land", construction: "Construction", soft: "Soft costs", fees: "Fees", total: "Total cost", value: "Value", left: "Left after<br>fees", units: "Units<br>permitted",
    ...({fee: {fees: "Fees,<br>current law", feescut: "Fees,<br>Reform 1", total: "Total cost,<br>current law", totalcut: "Total cost,<br>Reform 1", left: "Left after the<br>reduced fees", units: "Added units<br>permitted"},
      adu: {value: "Loan its rent<br>can carry", left: "Left before<br>fees", pays: "The typical<br>ADU", units: "Extra ADUs<br>permitted"},
      mid: {size: "Best<br>size", left: "Left before<br>fees", pays: "The typical<br>building", units: "Added units<br>permitted"},
      parking: {spaces: "Spaces<br>required", cost: "Cost of<br>a space", saving: "Saving<br>per unit", base: "Units in buildings of<br>2 or more, current law", units: "Added units<br>permitted", range: "Range"}}[kind] || {})};
  const GROUP = {mid: "Per housing unit, at the county's best size", parking: "Buildings of 5 or more units"}[kind] || "Per housing unit";
  const isTot = x => kind==="parking" ? ["base","units","range"].includes(x.key) : x.key==="units";
  const nTot = cols.filter(isTot).length, nPer = cols.length - nTot;
  if(PJ_SORT.key && !cols.some(x=>x.key===PJ_SORT.key)) PJ_SORT = {key: null, dir: -1};
  const draw = () => {
    const head = cols.map(x=>{ const on = PJ_SORT.key===x.key;
      return `<th class="sort${isTot(x)?" tot":""}${on?" on":""}" data-sort="${x.key}" aria-sort="${on?(PJ_SORT.dir>0?"ascending":"descending"):"none"}"><button type="button" title="Sort by this column">${HEAD[x.key]||x.head}<span class="ar">${on?(PJ_SORT.dir>0?"▲":"▼"):""}</span>${nTot===1 && isTot(x) ? `<span class="ru">County total, <span class="nb">${yrs}</span></span>` : ""}</button></th>`; }).join("");
    const cell = (x, r) => { const v = x.get(r); return `<td class="n${isTot(x)?" tot":""}${x.num && v<0?" neg":""}">${x.show(r)}</td>`; };
    const body = sorted().map(r=>`<tr data-c="${r.i.slice(2)}"${r.i===sel?' class="sel" aria-selected="true"':""}><td class="first"><a href="#project/${D.fips||"04"}/${r.i.slice(2)}/${kind}">${esc(r.C.name.replace(/ County$/,""))}</a></td>${cols.map(x=>cell(x, r)).join("")}</tr>`).join("");
    const az = `<tr class="total"><td class="first">${esc(D.name)}</td>${cols.map(x=>`<td class="n${isTot(x)?" tot":""}">${x.key==="units" ? (kind==="status"?"":"+")+fmt0(pjStateTotal(ST, kind, ids)) : ""}</td>`).join("")}</tr>`;
    document.getElementById("pj-all").innerHTML = `<table class="data pfall"><thead>
      <tr><th class="blank" aria-hidden="true"></th><th colspan="${nPer}" class="grp">${GROUP}</th>${nTot===1 ? '<th class="grp tot blank" aria-hidden="true"></th>' : `<th colspan="${nTot}" class="grp tot">County total, ${yrs}</th>`}</tr>
      <tr><th class="cty">County</th>${head}</tr></thead><tbody>${body}${az}</tbody></table>`;
    document.querySelectorAll("#pj-all th[data-sort] button").forEach(b => b.onclick = () => { const k = b.parentElement.dataset.sort;
      PJ_SORT = PJ_SORT.key===k ? {key: k, dir: -PJ_SORT.dir} : {key: k, dir: -1}; draw(); });
    // The whole row selects its county, shown below the table.
    document.querySelectorAll("#pj-all tbody tr[data-c]").forEach(tr => tr.onclick = e => { e.preventDefault();
      location.hash = `project/${D.fips||"04"}/${tr.dataset.c}/${kind}`;
      setTimeout(() => { const d = document.getElementById("pj-body"), t = d.getBoundingClientRect().top; if(t > innerHeight*.6 || t < 0) d.scrollIntoView({behavior: "smooth", block: "start"}); }, 60); });
  };
  document.getElementById("pj-all-kicker").textContent = `${D.name}, all counties`;
  document.getElementById("pj-all-title").textContent = title;
  document.getElementById("pj-allfoot").innerHTML = `Each county's typical project, as on its own Pro Forma (click a county to show it below); click a column's heading to sort by it.${kind==="status"||kind==="fee" ? ` Fees are the challenge's ${money(fee)} a unit${kind==="fee"?`, cut by ${Math.round(ST.fee.cut*100)}%`:""}.` : kind==="parking" ? "" : " Before fees: the model's test leaves fees out."} The model has no statewide typical project, since it never averages projects across counties, so the ${esc(D.name)} row adds only the units: ${kind==="status" ? "the housing units the baseline expects" : "the reform's added units"}${kind==="parking" ? "" : ", the state's result on Home and in the Simulator"}.${kind==="parking" && ST.parking && ST.parking.coverage ? ` Only counties where the model has read a city's parking code have a result; they hold ${Math.round(ST.parking.coverage.units/ST.parking.coverage.state_units*100)}% of the housing units the baseline expects in buildings of two or more units (notebook 34). Every input central; the range takes every input's low or high value at once.` : ""}`;
  draw();
}
