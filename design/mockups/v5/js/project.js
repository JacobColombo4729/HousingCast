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

RENDER.project = function(){
  // Only states with state and local data (Arizona): national-data states loaded in the Simulator are left out, since
  // their typical projects rest on national data alone (D-169).
  const S = window.SCENARIOS, name = f => (window.STATE_DATA[f]||{}).name || f;
  const states = Object.keys(S.states).filter(f => !S.states[f].rough).sort((a,b) => (b==="04") - (a==="04") || name(a).localeCompare(name(b)));
  const opt = (list) => list.map(([k,n])=>`<option value="${k}">${n}</option>`).join("");
  document.getElementById("tab-project").innerHTML = `<div class="wrap"><section style="padding-bottom:10px"><div class="kicker">Pro Forma</div><h1>The typical project behind a county's number</h1>
    <p class="dek">What one new housing unit costs to build in a county, what it is worth and what is left, for each of the challenge's reforms, and how the model turns that into added units permitted. These are the model's own numbers; the Research tab explains each line's source.</p>
    <div class="row pj-ctl" style="gap:12px;flex-wrap:wrap">
      <label class="xb-l">State <select id="pj-state">${states.map(f=>`<option value="${f}">${esc(window.STATE_DATA[f].name)}</option>`).join("")}</select></label>
      <label class="xb-l">County <select id="pj-county"></select></label>
      <label class="xb-l">Project <select id="pj-kind">${opt(PJ_PROJECTS)}</select></label>
      <label class="xb-l" id="pj-units-l">Homes in the building <select id="pj-units">${opt(PJ_UNITS)}</select></label>
      <label class="xb-l" id="pj-fees-l">Fees <select id="pj-fees"></select></label>
    </div></section><div id="pj-body"></div></div>`;
  const go = () => { const v = id => document.getElementById(id).value, k = v("pj-kind");
    location.hash = `project/${v("pj-state")}/${v("pj-county")}/${k}` + (k==="mid" ? `/${v("pj-units")}` : v("pj-fees") ? `/${v("pj-fees")}` : ""); };
  document.getElementById("pj-state").onchange = () => { location.hash = `project/${document.getElementById("pj-state").value}//${document.getElementById("pj-kind").value}`; };
  ["pj-county","pj-kind","pj-units","pj-fees"].forEach(id => document.getElementById(id).onchange = go);
};

RENDER.project_sub = function(sub){
  const S = window.SCENARIOS, [f0,c0,k0,u0] = (sub||"").split("/");
  const f = S.states[f0] && !S.states[f0].rough ? f0 : S.states["04"] ? "04" : Object.keys(S.states)[0], ST = S.states[f], D = window.STATE_DATA[f];
  const ids = pjCountyIds(ST);
  const all = c0 === "all" || !(ids.includes(f+c0) || ids.includes(c0)), c = ids.includes(f+c0) ? f+c0 : ids.includes(c0) ? c0 : ids[0];
  const kind = PJ_PROJECTS.some(([k])=>k===k0) ? k0 : "status", units = PJ_SIZES[u0] ? u0 : "all";
  document.getElementById("pj-state").value = f;
  // Grouped by metro size (D-166) when the model has it; counties with none stay in a plain list after the groups.
  const optOf = i => `<option value="${i.slice(2)}" ${i===c?"selected":""}>${esc(ST.counties[i].name)}</option>`;
  const groups = ["large","smaller","rural"].map(g=>[g, ids.filter(i=>ST.counties[i].metro===g)]).filter(([,l])=>l.length);
  document.getElementById("pj-county").innerHTML = `<option value="all" ${all?"selected":""}>All counties</option>` + (groups.length
    ? groups.map(([g,l])=>`<optgroup label="${METRO[g]}">${l.map(optOf).join("")}</optgroup>`).join("") + ids.filter(i=>!ST.counties[i].metro).map(optOf).join("")
    : ids.map(optOf).join(""));
  if(all) document.getElementById("pj-county").value = "all";
  document.getElementById("pj-kind").value = kind;
  document.getElementById("pj-units").value = units;
  document.getElementById("pj-units-l").classList.toggle("hidden", kind!=="mid" || all);
  if(all) return pjAllCounties(ST, D, ids, kind);
  const C = ST.counties[c], A = S.assumptions, O = MODEL.S.origin, yrs = `${O}-${O+4}`;
  const money = v => (v<0?"−$":"$")+fmt0(Math.abs(v)), pct = v => Math.round(v*100)+"%";
  // The Fees menu: the challenge's benchmark, or one of the county's own cities' fees on a new house (notebook 19),
  // for a new house only; the model's added units and every other result stay on the benchmark.
  const own = (kind==="status" || kind==="fee") && C.house_fees_by_city || [];
  const ownFees = n => { const m = n.match(/^(.*?) \((.*)\)$/); return m ? `${esc(m[1])}'s own fees (${esc(m[2])})` : `${esc(n)}'s own fees`; };
  const city = own[+u0] && /^\d+$/.test(u0||"") ? own[+u0] : null;
  document.getElementById("pj-fees").innerHTML = `<option value="">The challenge's ${money(ST.fee.benchmark)}</option>` + own.map(([n,v],i)=>`<option value="${i}">${ownFees(n)}, ${money(Math.round(v/100)*100)}</option>`).join("");
  document.getElementById("pj-fees").value = city ? u0 : "";
  document.getElementById("pj-fees-l").classList.toggle("hidden", !own.length);
  const bench = ST.fee.benchmark, benchSaving = bench*ST.fee.cut;
  const fee = city ? city[1] : bench, cutFee = fee*(1-ST.fee.cut), saving = fee-cutFee;
  const feeSource = city ? `${ownFees(city[0])} on a new house today (notebook 19)` : `The challenge's benchmark, ${money(fee)} a unit`;
  // The arithmetic behind each line (design/export_scenarios.py, project_parts), a grey line under its source.
  const X = C.parts, cents = v => "$"+(+v).toFixed(2), math = t => t ? `<span class="pj-math">${t}</span>` : "";
  const FEE_PARTS = [["water_sewer","water and sewer"],["other","other impact fees"],["building","building permit"],["environmental","environmental review"],["planning","planning review"]];
  const cityParts = city && (C.house_fee_parts_by_city||[]).find(([n])=>n===city[0]);
  const feeMath = cityParts ? FEE_PARTS.filter(([k])=>cityParts[1][k]>0).map(([k,n])=>`${n[0].toUpperCase()+n.slice(1)} ${money(cityParts[1][k])}`).join(" · ") : "";
  const houseMath = X ? {land: `${fmt0(X.lot_sqft)} sq ft × ${cents(X.land_per_sqft)} a sq ft`, construction: `${fmt0(X.house_sqft)} sq ft × ${cents(X.cost_per_sqft)} a sq ft`, fees: feeMath} : {fees: feeMath};
  const cityNote = city ? `<p class="foot">The model's added units permitted, here and on every other tab, use the challenge's ${money(bench)} benchmark, as the challenge requires; this choice changes only the Fees line and what is left.</p>` : "";
  const room = p => p.value - p.land - p.construction - p["soft costs"];
  const where = `${esc(C.name)}, ${esc(D.name)}`;
  let html;

  /** The "after fees" line (D-150): what the project would pay in fees in the county's cities today, beside
   *  the before-fees result above. Arizona only for now; ADUs under Laws 2026, ch. 121's cap. */
  function afterFees(which){
    if(C.adu_fees==null || !C.fee_cities) return "";
    const cities = C.fee_cities.length>1 ? C.fee_cities.slice(0,-1).join(", ")+" and "+C.fee_cities.slice(-1) : C.fee_cities[0];
    const mean = C.fee_cities.length>1 ? "the average of " : "";
    if(which==="adu"){ const left=C.adu_room_after_fees;
      return `<div class="pj-after"><div class="kicker">After fees</div><p><b style="color:var(${left>=0?"--checked":"--bad"})">${money(left)}</b> left after about <b>${money(C.adu_fees)}</b> of fees (${money(C.adu_fees_low)} to ${money(C.adu_fees_high)}), ${mean}what ${esc(cities)} would charge this ADU today.</p>
        <p class="foot">Arizona's Laws 2026, chapter 121 (from September 12, 2026) caps an ADU's fees: water and sewer only for its added demand, other development fees at most a quarter of a house's. Mesa charges its water and sewer capacity fee only for a new or larger meter, so an ADU on the house's meter pays none there. Building permit fees follow its value.</p></div>`; }
    const h = String(C.mid_best_size_after_fees||C.mid_best_size), fee = (C.mid_fees||{})[h], left = C.mid_room_after_fees;
    if(fee==null || left==null) return "";
    return `<div class="pj-after"><div class="kicker">After fees</div><p>The best size after fees, <b>${h} units</b>, leaves <b style="color:var(${left>=0?"--checked":"--bad"})">${money(left)}</b> a unit after about <b>${money(fee)}</b> of fees a unit, ${mean}what ${esc(cities)} would charge today.</p>
      <p class="foot">Each unit pays a house's water, sewer and other development fees and building permit fees by its value; the building's planning and site review fees are shared.</p></div>`;
  }
  /** A cost-and-value table for one or more projects: columns are projects, rows the lines. */
  function table(cols, opts={}){
    const wide = cols.length >= 3, notes = [];   // with many columns, sources go under the table, not beside it
    const row = (name, f, note, bold, key) => { note = (note||"") + math((opts.math||{})[key]); if(wide && note) notes.push([name, note]);
      return `<tr${bold?' style="font-weight:700"':""}><td>${name}</td>${cols.map(([,p])=>`<td class="n" style="white-space:nowrap">${f(p)}</td>`).join("")}${wide?"":`<td class="sub" style="margin:0">${note||""}</td>`}</tr>`; };
    const feeRows = opts.fees!=null ? row("Fees", ()=>money(opts.fees), opts.feeNote, false, "fees") : "";
    const total = p => p.land + p.construction + p["soft costs"] + (opts.fees||0);
    const body = `${row("Land", p=>money(p.land), opts.landNote, false, "land")}
      ${row("Construction", p=>money(p.construction), opts.conNote, false, "construction")}
      ${row("Soft costs", p=>money(p["soft costs"]), opts.softNote)}
      ${feeRows}
      ${row("Total cost", p=>money(total(p)), "", true)}
      ${row(opts.valueName||"Value", p=>money(p.value), opts.valueNote, false, "value")}
      ${row(opts.fees!=null ? "Left after fees" : "Left before fees", p=>`<span style="color:var(${p.value-total(p)>=0?"--checked":"--bad"})">${money(p.value-total(p))}</span>`, opts.leftNote, true)}
      ${opts.building ? row("Left for the whole building", p=>money((p.value-total(p))*p.homes), "per unit × units in the building") : ""}`;
    return `<div class="tablewrap"><table><thead><tr><th>Per unit</th>${cols.map(([h,,best])=>`<th class="n"${best?' style="color:var(--accent)"':""}>${h}${best?" ✓":""}</th>`).join("")}${wide?"":"<th>Where it comes from</th>"}</tr></thead><tbody>
      ${body}</tbody></table></div>${wide?`<dl class="pj-notes" style="display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:13px;color:var(--ink-2);margin:12px 0">${notes.map(([n,t])=>`<dt style="font-weight:600">${n}</dt><dd style="margin:0">${t}</dd>`).join("")}</dl>`:""}`;
  }
  /** Cost stacked against value, one pair of bars per column. */
  function bars(cols, fees){
    const pieces = [["land","--c-fees"],["construction","--data"],["soft costs","--warn"]].concat(fees?[["fees","--accent"]]:[]);
    const feeOf = i => fees ? fees[i] : 0, cost = (p,i) => p.land + p.construction + p["soft costs"] + feeOf(i);
    const max = d3.max(cols, ([,p],i)=>Math.max(cost(p,i), p.value)), x = d3.scaleLinear([0,max],[0,440]);
    const svg = d3.select("#pj-bars").attr("viewBox",`0 0 560 ${cols.length*62+10}`);
    cols.forEach(([h,p],i)=>{ const y=i*62+6; let acc=0;
      svg.append("text").attr("x",0).attr("y",y+14).attr("font-size",12).style("fill","var(--ink-2)").text(h);
      pieces.forEach(([k,col])=>{ const v = k==="fees" ? feeOf(i) : p[k]; svg.append("rect").attr("x",110+x(acc)).attr("y",y).attr("width",Math.max(0,x(v))).attr("height",20).attr("fill",`var(${col})`).append("title").text(`${k}: ${money(v)}`); acc+=v; });
      svg.append("rect").attr("x",110).attr("y",y+24).attr("width",Math.max(0,x(Math.max(0,p.value)))).attr("height",20).attr("fill","var(--checked)").attr("opacity",.7).append("title").text(`value: ${money(p.value)}`);
      svg.append("text").attr("x",104).attr("y",y+14).attr("text-anchor","end").attr("font-size",12).style("fill","var(--ink-2)").text("cost");
      svg.append("text").attr("x",104).attr("y",y+38).attr("text-anchor","end").attr("font-size",12).style("fill","var(--ink-2)").text("value"); });
    document.getElementById("pj-legend").innerHTML = pieces.map(([k,col])=>`<span><i style="background:var(${col})"></i>${k[0].toUpperCase()+k.slice(1)}</span>`).join("")+`<span><i style="background:var(--checked);opacity:.7"></i>Value</span>`;
  }
  const card = (title, body) => `<div class="card"><h3>${title}</h3>${body}</div>`;
  const stat = (n, label, col) => `<div style="font-family:var(--serif);font-size:30px;font-weight:700;color:var(${col||"--ink"})">${n}</div><p class="sub" style="margin:0 0 8px">${label}</p>`;
  const houseNotes = {landNote:"The county's typical lot: lot size × land value per square foot (FHFA)", conNote:"What builders declare on permits for a new house (Census, 2021-2025)",
    softNote:`${pct(A.soft_cost_share_single_family.value)} of total cost, a production builder's`, valueNote:"New homes' median sale price in the Census division, scaled to the county's newer homes (Survey of Construction, ACS)"};
  let cols;

  if(kind==="status" || kind==="fee"){
    const H = C.house, cut = kind==="fee";
    cols = cut ? [["Current law", H, false], ["Fee reduction", H, true]] : [["New house", H, false]];
    const left = H.value - H.land - H.construction - H["soft costs"];
    const tbl = cut
      ? `<div class="tablewrap"><table><thead><tr><th>Per unit</th><th class="n">Current law</th><th class="n" style="color:var(--accent)">Fee reduction</th><th>Where it comes from</th></tr></thead><tbody>
          <tr><td>Land</td><td class="n">${money(H.land)}</td><td class="n">${money(H.land)}</td><td class="sub">${houseNotes.landNote}${math(houseMath.land)}</td></tr>
          <tr><td>Construction</td><td class="n">${money(H.construction)}</td><td class="n">${money(H.construction)}</td><td class="sub">${houseNotes.conNote}${math(houseMath.construction)}</td></tr>
          <tr><td>Soft costs</td><td class="n">${money(H["soft costs"])}</td><td class="n">${money(H["soft costs"])}</td><td class="sub">${houseNotes.softNote}</td></tr>
          <tr><td>Fees</td><td class="n">${money(fee)}</td><td class="n">${money(cutFee)}</td><td class="sub">${feeSource}, cut by ${pct(ST.fee.cut)}${math(feeMath && feeMath+", each halved by the cut")}</td></tr>
          <tr style="font-weight:700"><td>Total cost</td><td class="n">${money(H.land+H.construction+H["soft costs"]+fee)}</td><td class="n">${money(H.land+H.construction+H["soft costs"]+cutFee)}</td><td></td></tr>
          <tr><td>Value</td><td class="n">${money(H.value)}</td><td class="n">${money(H.value)}</td><td class="sub">${houseNotes.valueNote}</td></tr>
          <tr style="font-weight:700"><td>Left after fees</td><td class="n">${money(left-fee)}</td><td class="n">${money(left-cutFee)}</td><td class="sub">The builder keeps ${money(saving)} more a unit</td></tr></tbody></table></div>`
      : table(cols, {...houseNotes, math: houseMath, fees: fee, feeNote: city ? feeSource : `The challenge's benchmark for all fees, ${money(fee)} a unit`});
    const side = cut
      ? card("How the saving becomes added units permitted", `${stat("+"+fmt0(r50(C.fee_homes)), `added units permitted in ${esc(C.name)}, ${yrs}`, "--c-fees")}
          <p>Saving ÷ value: ${money(benchSaving)} ÷ ${money(H.value)} = <b>${(benchSaving/H.value*100).toFixed(1)}%</b> of a new unit's price.</p>
          <p>Added units permitted = housing units permitted under current law (${fmt0(r50(C.baseline))} over five years) × supply response (${A.supply_response_to_cost.value}; range ${A.supply_response_to_cost.low} to ${A.supply_response_to_cost.high}) × ${(benchSaving/H.value*100).toFixed(1)}% = <b>${fmt0(r50(C.fee_homes))}</b>.</p>
          <p class="sub">Public cost: fees forgone on every unit permitted, less the fees the added units permitted still pay: ${money(benchSaving)} × ${fmt0(r50(C.baseline))} − ${money(bench-benchSaving)} × ${fmt0(r50(C.fee_homes))} ≈ <b>${money(Math.round((benchSaving*C.baseline - (bench-benchSaving)*C.fee_homes)/1e6)*1e6)}</b> over five years, about ${money(Math.round((benchSaving*C.baseline - (bench-benchSaving)*C.fee_homes)/C.fee_homes/1000)*1000)} per added unit permitted.</p>`)
      : card("Under current law", `${stat(fmt0(r50(C.baseline)), `housing units permitted in ${esc(C.name)}, ${yrs} (the tested baseline)`)}
          <p>The typical new house leaves <b>${money(left)}</b> before fees (${pct(left/H.value)} of its value) and <b>${money(left-bench)}</b> after the challenge's ${money(bench)} in fees.</p>
          <p class="sub">The baseline is the county's own permit history, not this project: these lines show what a builder faces today, the starting point for the reforms.</p>`);
    html = `<div class="grid cols2"><div class="card"><div class="kicker">${where}</div><h2 style="margin:4px 0 10px">${cut?"A new house with the fee reduction":"A new house under current law"}</h2>${tbl}${cityNote}<svg id="pj-bars" style="width:100%;max-width:620px"></svg><div class="legend" id="pj-legend"></div></div><div class="grid" style="align-content:start">${side}</div></div>`;
  }
  else if(kind==="adu"){
    const P = C.adu, left = room(P), pays = left >= 0;
    cols = [["ADU", P, false]];
    const tbl = table(cols, {landNote:"None: the homeowner already owns the lot",
      conNote:`The county's new-house cost per sq ft × ${A.adu_cost_ratio.value} (small homes cost more per sq ft) × ${fmt0(A.adu_size_square_feet.value)} sq ft`,
      softNote:`${pct(A.soft_cost_share.value)} of total cost`, valueName:"Loan its rent can carry",
      valueNote:`1-bedroom rent less vacancy, ${money(A.operating_cost_single_home.value)} a year of operating costs and property taxes, over 30 years at ${(S.inputs.mortgage_rate*100).toFixed(1)}%`,
      leftNote:"Positive: the rent repays the loan that builds it",
      math: X ? {construction: `${cents(X.cost_per_sqft)} a sq ft × ${X.adu_ratio} × ${fmt0(X.adu_sqft)} sq ft`,
        value: X.adu_value ? (V => `${money(V.rent)} a month × 12 (raised halfway toward newer homes' rents), less ${(V.vacancy*100).toFixed(1)}% vacancy, ${money(V.operating)} of costs and ${money(V.tax)} of tax = ${money(V.net_rent)} a year, over ${V.years} years at ${(V.rate*100).toFixed(1)}%`)(X.adu_value) : ""} : {}});
    html = `<div class="grid cols2"><div class="card"><div class="kicker">${where}</div><h2 style="margin:4px 0 10px">An ADU, built by the homeowner: ${pays?"pays for itself":"does not pay for itself"}</h2>${tbl}<svg id="pj-bars" style="width:100%;max-width:620px"></svg><div class="legend" id="pj-legend"></div>
      <p class="foot">Before fees: the model's test leaves fees out. ${P.value<0?"Here the rent does not even cover operating costs and taxes, so it carries no loan.":""}</p>${afterFees("adu")}</div>
      <div class="grid" style="align-content:start">${card("How the county's extra ADUs permitted are counted", `${stat("+"+fmt0(r50(C.adu_homes)), `extra ADUs permitted in ${esc(C.name)}, ${yrs}`, "--c-adu")}
        <p>Single-family homes the reform newly reaches: <b>${fmt0(r50(C.eligible_adu))}</b> of ${fmt0(r50(C.single_family))}${C.eligible_adu<C.single_family?" (state law already allows ADUs on the rest)":""}.</p>
        <p>× <b>${pays?A.adu_uptake.value:A.adu_uptake.low}</b> ADUs a year per 1,000 of them (${pays?"the central rate, because the typical ADU pays for itself here":"the low rate, held flat, because the typical ADU does not pay for itself here"}), ${pays?`built up over the first years (${pct(A.uptake_ramp_first_year_share.value)} in year one, full by year four)`:"for five years"}.</p>`)}</div></div>`;
  }
  else if(kind==="parking"){
    // Removing parking minimums (PARKING-REDUCTION; notebook 34): by building type, every input central.
    const PK = C.parking, SP = ST.parking, cov = SP && SP.coverage;
    const counties = Object.values(ST.counties).filter(x=>x.parking).map(x=>x.name.replace(/ County$/,""));
    const which = counties.length>1 ? counties.slice(0,-1).join(", ")+" and "+counties.slice(-1) : counties[0];
    const reach = cov ? `${esc(which)}, which hold ${pct(cov.units/cov.state_units)} of the housing units ${esc(D.name)}'s baseline expects in buildings of two or more units` : "";
    if(!PK){
      html = `<div class="card"><div class="kicker">${where}</div><h2 style="margin:4px 0 10px">Parking reduction: no result for this county</h2>
        <p>The model has a parking result only where it has read a city's parking code: ${reach}. No city code stands for ${esc(C.name)}.</p></div>`;
      document.getElementById("pj-body").innerHTML = `<section>${html}</section>`;
      return;
    }
    const K = [["2","2-unit"],["3-4","3-4 unit"],["5+","5 or more"]].filter(([k])=>PK.central && PK.central[k]);
    const cen = k => PK.central[k], two = v => (+v).toFixed(2);
    const r = (name, f, note, bold) => `<tr${bold?' style="font-weight:700"':""}><td>${name}</td>${K.map(([k])=>`<td class="n" style="white-space:nowrap">${f(cen(k), k)}</td>`).join("")}</tr>`;
    const tbl = `<div class="tablewrap"><table><thead><tr><th>Per unit, every input central</th>${K.map(([,n])=>`<th class="n">${n}</th>`).join("")}</tr></thead><tbody>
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
    html = `<div class="grid cols2"><div class="card"><div class="kicker">${where}</div><h2 style="margin:4px 0 10px">Removing parking minimums, buildings of two or more units</h2>${tbl}
      <dl class="pj-notes" style="display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:13px;color:var(--ink-2);margin:12px 0">${notes.map(([n,t])=>`<dt style="font-weight:600">${n}</dt><dd style="margin:0">${t}</dd>`).join("")}</dl>
      <p class="foot">New houses are left out: a house's own driveway or garage is part of its construction cost. The rules were fixed before any parking number was computed (notebook 34).</p></div>
      <div class="grid" style="align-content:start">${card("How the saving becomes added units permitted", `${stat("+"+fmt0(sum("central")), `added units permitted in ${esc(C.name)}, ${yrs}`, "--c-parking")}
        <p>Range <b>${fmt0(sum("low"))}</b> to <b>${fmt0(sum("high"))}</b>. The low end assumes builders keep every required space, as some places' builders did. The high end prices every space as an above-ground structured one (${money(PK.high[K[K.length-1][0]].cost_per_space)}), with the most spaces required and the largest share dropped.</p>
        <p class="sub">The low and high ends take every input's own low or high value at once, so they are the corners of the range, not a likely spread. The model has a parking result for ${reach}.</p>`)}</div></div>`;
    document.getElementById("pj-body").innerHTML = `<section>${html}</section>`;
    return;
  }
  else {
    const sizes = PJ_SIZES[units].filter(h=>C.sizes[h]), best = String(C.mid_best_size);
    cols = sizes.map(h=>[`${h} units${C.sizes[h].measured?"":" *"}`, {...C.sizes[h], homes:+h}, units==="all" && h===best]);
    const tbl = table(cols, {landNote:"The county's typical lot, shared among the units on it",
      conNote:`The new-house cost × ${ST.small_building_ratio["2"].toFixed(2)} for a duplex unit, × ${ST.small_building_ratio["3"].toFixed(2)} for 3 or more (Census permits)`,
      softNote:`${pct(A.soft_cost_share.value)} of total cost, a small builder's`, valueNote:"What lenders relied on for buildings of that size, per unit (HMDA), raised halfway toward newer homes' rents", building:true,
      math: X ? {land: `${money(C.house.land)} ÷ units in the building`, construction: `of a new house's ${money(C.house.construction)}`,
        value: `Lenders' value per unit × ${X.value_factor.toFixed(3)}`} : {}});
    const pays = C.mid_room >= 0;
    html = `<div class="grid ${sizes.length>=3?"":"cols2"}"><div class="card"><div class="kicker">${where}</div><h2 style="margin:4px 0 10px">${units==="all"?"Buildings of 2 to 6 units":PJ_UNITS.find(([k])=>k===units)[1].replace(" units"," unit")+" buildings"}, built by a small builder</h2>${tbl}<svg id="pj-bars" style="width:100%;max-width:620px"></svg><div class="legend" id="pj-legend"></div>
      <p class="foot">Before fees: the model's test leaves fees out.${sizes.some(h=>!C.sizes[h].measured)?" * 5 and 6 units continue the trend from 2 to 4 units; lenders' records have too few buildings of that size to measure.":""}${C.values_from&&C.values_from!=="county"?` Lenders' values here: ${esc(C.values_from)}.`:""}</p>${afterFees("mid")}</div>
      <div class="grid" style="align-content:start">${card("How the county's added units permitted are counted", `${stat("+"+fmt0(r50(C.mid_homes)), `added units in 2-6 unit buildings permitted in ${esc(C.name)}, ${yrs}`, "--c-mmh")}
        <p>The model picks the best size for the county: here <b>${best} units</b>, leaving ${money(C.mid_room)} a unit, so the typical building ${pays?"pays for itself":"does not pay for itself"}.</p>
        <p>Single-family homes the reform newly reaches: <b>${fmt0(r50(C.eligible_mid))}</b> × <b>${pays?A.middle_housing_uptake.value:A.middle_housing_uptake.low}</b> housing units permitted a year per 1,000 (${pays?"the central rate, built up over the first years":"the low rate, held flat"}).</p>
        ${units!=="all"?`<p class="sub">The added units permitted are for 2 to 6 unit buildings together: the uptake rates come from reforms that counted them together, so the model does not split them by size.</p>`:""}`)}</div></div>`;
  }
  document.getElementById("pj-body").innerHTML = `<section>${html}</section>`;
  bars(cols.map(([h,p])=>[h.replace(" *",""),p]), kind==="status" ? [fee] : kind==="fee" ? [fee, cutFee] : null);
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
function pjAllCounties(ST, D, ids, kind){
  document.getElementById("pj-fees-l").classList.add("hidden");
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
  const per = kind==="mid" ? "Per unit, the county's best size" : kind==="parking" ? "County" : "Per unit";
  const draw = () => {
    const head = cols.map(x=>`<th class="${x.num?"n":""}" style="cursor:pointer;white-space:normal" data-sort="${x.key}" title="Sort by this column">${x.head}${PJ_SORT.key===x.key?(PJ_SORT.dir>0?" ▲":" ▼"):""}</th>`).join("");
    const body = sorted().map(r=>`<tr><td><a href="#project/${D.fips||"04"}/${r.i.slice(2)}/${kind}">${esc(r.C.name.replace(/ County$/,""))}</a></td>${cols.map(x=>`<td class="${x.num?"n":""}" style="white-space:nowrap">${x.show(r)}</td>`).join("")}</tr>`).join("");
    const az = `<tr style="font-weight:700;border-top:2px solid var(--rule)"><td>${esc(D.name)}</td>${cols.map(x=>`<td class="n">${x.key==="units" ? (kind==="status"?"":"+")+fmt0(pjStateTotal(ST, kind, ids)) : ""}</td>`).join("")}</tr>`;
    document.getElementById("pj-all").innerHTML = `<table><thead><tr><th>${per}</th>${head}</tr></thead><tbody>${body}${az}</tbody></table>`;
    document.querySelectorAll("#pj-all th[data-sort]").forEach(th => th.onclick = () => {
      PJ_SORT = PJ_SORT.key===th.dataset.sort ? {key: th.dataset.sort, dir: -PJ_SORT.dir} : {key: th.dataset.sort, dir: -1}; draw(); });
  };
  document.getElementById("pj-body").innerHTML = `<section><div class="card"><div class="kicker">${esc(D.name)}, all counties</div><h2 style="margin:4px 0 10px">${title}</h2>
    <div class="tablewrap" id="pj-all"></div>
    <p class="foot">Each county's typical project, as on its own Pro Forma (click a county's name to open it); click a column's heading to sort by it.${kind==="status"||kind==="fee" ? ` Fees are the challenge's ${money(fee)} a unit${kind==="fee"?`, cut by ${Math.round(ST.fee.cut*100)}%`:""}.` : kind==="parking" ? "" : " Before fees: the model's test leaves fees out."} The model has no statewide typical project, since it never averages projects across counties, so the ${esc(D.name)} row adds only the units: ${kind==="status" ? "the housing units the baseline expects" : "the reform's added units"}${kind==="parking" ? "" : ", the state's result on Home and in the Simulator"}.${kind==="parking" && ST.parking && ST.parking.coverage ? ` Only counties where the model has read a city's parking code have a result; they hold ${Math.round(ST.parking.coverage.units/ST.parking.coverage.state_units*100)}% of the housing units the baseline expects in buildings of two or more units (notebook 34). Every input central; the range takes every input's low or high value at once.` : ""}</p></div></section>`;
  draw();
}
