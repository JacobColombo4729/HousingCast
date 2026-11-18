"use strict";
/** @file Draw the Evidence and Project tabs (the evidence view and the project view, D-111).

   The Evidence tab shows the real reforms behind each uptake range and why they were chosen: what
   cities reported, what California's and Seattle's permits did, Arizona's own ADU permits, how fast
   the effect built up, and why official Census counts miss middle housing. The Project tab opens the
   typical new home behind any county number, every cost and revenue line from the tested pro forma
   (src/housing_model/proforma.py), and what each policy's saving does to it. Read-only during the
   competition. Why it matters: a judge can check where every estimate comes from. */

/** Draw a small line chart in svg: series [{label, color, points:[[x,y]...], dash}], with an optional marker year. */
function lineChart(svg, series, opts={}){
  const W=520, H=220, m={l:46,r:12,t:12,b:26}, all=series.flatMap(s=>s.points);
  const x=d3.scaleLinear(d3.extent(all,p=>p[0]),[m.l,W-m.r]), y=d3.scaleLinear([0,d3.max(all,p=>p[1])*1.12],[H-m.b,m.t]).nice();
  svg.attr("viewBox",`0 0 ${W} ${H}`);
  svg.append("g").attr("class","axis").attr("transform",`translate(0,${H-m.b})`).call(d3.axisBottom(x).ticks(7).tickFormat(d3.format("d")));
  svg.append("g").attr("class","axis").attr("transform",`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickFormat(opts.pct?d3.format(".0%"):y.domain()[1]<10?d3.format(".1f"):d3.format("~s")));
  if(opts.mark) { svg.append("line").attr("x1",x(opts.mark[0])).attr("x2",x(opts.mark[0])).attr("y1",m.t).attr("y2",H-m.b).attr("stroke","var(--accent)").attr("stroke-dasharray","3 3");
    svg.append("text").attr("x",x(opts.mark[0])+4).attr("y",m.t+10).attr("font-size",10).style("fill","var(--accent)").text(opts.mark[1]); }
  series.forEach(s=>{ svg.append("path").attr("fill","none").attr("stroke",`var(${s.color})`).attr("stroke-width",2.2).attr("stroke-dasharray",s.dash||null).attr("d",d3.line().x(p=>x(p[0])).y(p=>y(p[1]))(s.points));
    svg.append("g").selectAll("circle").data(s.points).join("circle").attr("cx",p=>x(p[0])).attr("cy",p=>y(p[1])).attr("r",2.6).attr("fill",`var(${s.color})`).append("title").text(p=>`${s.label} ${p[0]}: ${opts.pct?(p[1]*100).toFixed(1)+"%":fmt0(p[1])}`); });
}
const legend = series => `<div class="legend">${series.map(s=>`<span><i style="background:var(${s.color})"></i>${s.label}</span>`).join("")}</div>`;

// --- Evidence tab ---
RENDER.evidence = function(){
  const E=SITE.evidence, P=SITE.params;
  const ca=E.california, caY=Object.keys(ca).map(Number), adu=y=>ca[y].ADU||0;
  const caRise = d3.mean([2021,2022,2023,2024,2025],adu) - d3.mean([2018,2019],adu);
  const sea=E.seattle, seaY=Object.keys(sea).map(Number), seaAdu=y=>(sea[y].adu_attached||0)+(sea[y].adu_detached||0);
  const ramp = (series, before, first) => { const b=d3.mean(before,series), a=d3.mean([2023,2024,2025],series); return (series(first)-b)/(a-b); };
  const rows = E.reports.map(r=>({...r, rate:1000*r.homes/r.sf_homes/(r.months/12)}))
    .concat([{place:"California, cities", reform:"AB 68 and others (2020)", what:"rise in ADUs a year, 2021-2025 over 2018-2019", source:"HCD APR Table A2", homes:caRise, sf_homes:E.california_sf_homes, rate:1000*caRise/E.california_sf_homes, months:null}]);
  document.getElementById("tab-evidence").innerHTML = `<div class="wrap">
  <section style="padding-bottom:10px"><div class="kicker">Evidence</div><h1>What happened where reforms passed</h1>
    <p class="dek">No state has run our scenarios in Arizona, so the uptake and ramp behind the ADU and middle housing cards come from places that did something similar. Each is named here, with why it was chosen and what its counts can and can't show ${decLink("D-114")}. The numbers are real ${REAL}; before-and-after counts are not causal, because interest rates and the pandemic moved in the same years.</p></section>
  <section><h2>Uptake: newly allowed homes per 1,000 single-family homes a year</h2>
    <div class="tablewrap"><table><thead><tr><th>Place</th><th>Reform</th><th>What was counted</th><th class="n">Homes a year</th><th class="n">Per 1,000 single-family homes</th><th>Source</th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td>${esc(r.place)}</td><td>${esc(r.reform)}</td><td>${esc(r.what)}</td><td class="n">${fmt0(r.months?r.homes/(r.months/12):r.homes)}</td><td class="n"><b>${r.rate.toFixed(2)}</b></td><td>${esc(r.source)}</td></tr>`).join("")}</tbody></table></div>
    <p>The model carries <b>${P.new_type_uptake.value}</b> (range ${P.new_type_uptake.low} to ${P.new_type_uptake.high}) ${decLink("D-119")}. Middle housing alone has one precedent, Minneapolis, three times slower than ADUs and middle housing together; whether middle housing gets its own rate is open. Counts are gross: a duplex replacing a house adds one net home.</p></section>
  <section><div class="grid cols2">
    <div class="card"><h3>California: ADUs permitted each year</h3><svg id="ev-ca"></svg>${legend([{label:"ADUs",color:"--c-adu"},{label:"Detached single-family homes",color:"--ink-2"}])}<p class="foot">Annual Progress Reports, Table A2 (homes with building permits). ADUs went from ${fmt0(adu(2018))} in 2018 to ${fmt0(adu(2025))} in 2025, from ${(100*adu(2018)/d3.sum(Object.values(ca[2018]))).toFixed(0)}% to ${(100*adu(2025)/d3.sum(Object.values(ca[2025]))).toFixed(0)}% of all homes permitted. Chosen because every jurisdiction reports every permit, ADUs separately.</p></div>
    <div class="card"><h3>Seattle: new homes permitted each year, by kind</h3><svg id="ev-sea"></svg>${legend([{label:"ADUs",color:"--c-adu"},{label:"Single-family houses",color:"--ink-2"},{label:"Townhouses",color:"--data"}])}<p class="foot">City permits (Public Domain Dedication). The 2019 reform allowed two ADUs per lot with no owner-occupancy or parking requirement. ADUs went from about ${fmt0(d3.mean([2017,2018],seaAdu))} a year before to about ${fmt0(d3.mean([2023,2024,2025],seaAdu))} a year by 2023-2025, while houses stayed level.</p></div>
  </div></section>
  <section><div class="grid cols2">
    <div class="card"><h3>How fast it builds up: the first-year share</h3><p>The first full year's rise over the level before, divided by the rise once it levelled off (2023-2025).</p>
      <div class="tablewrap"><table><thead><tr><th>Place</th><th class="n">Before</th><th class="n">First full year</th><th class="n">Levelled off</th><th class="n">First-year share</th></tr></thead><tbody>
        <tr><td>Seattle ADUs (2019 reform; 2020)</td><td class="n">${fmt0(d3.mean([2017,2018],seaAdu))}</td><td class="n">${fmt0(seaAdu(2020))}</td><td class="n">${fmt0(d3.mean([2023,2024,2025],seaAdu))}</td><td class="n"><b>${ramp(seaAdu,[2017,2018],2020).toFixed(2)}</b></td></tr>
        <tr><td>California ADUs (AB 68; 2020)</td><td class="n">${fmt0(d3.mean([2018,2019],adu))}</td><td class="n">${fmt0(adu(2020))}</td><td class="n">${fmt0(d3.mean([2023,2024,2025],adu))}</td><td class="n"><b>${ramp(adu,[2018,2019],2020).toFixed(2)}</b></td></tr></tbody></table></div>
      <p class="sub">The model carries ${P.uptake_ramp_first_year_share.value} (range ${P.uptake_ramp_first_year_share.low} to ${P.uptake_ramp_first_year_share.high}). Both first years were also the first pandemic year, so the shares may be low.</p></div>
    <div class="card"><h3>Arizona's own ADUs: Mesa and Tempe</h3><svg id="ev-az"></svg>${legend([{label:"Mesa",color:"--c-adu"},{label:"Tempe",color:"--data"}])}<p class="foot">ADUs a year per 1,000 single-family homes, from city open-data permits cleaned by tested rules (<code>adu_permits.py</code>). Both rose in 2025, the first year after HB 2720's compliance date; 2026 is partial. Still well below the precedents. Mesa and Tempe may tune the model, never test it ${decLink("D-111")}.</p></div>
  </div></section>
  <section><div class="grid cols2">
    <div class="card"><h3>Why official counts miss middle housing</h3><svg id="ev-census"></svg>${legend([{label:"Portland",color:"--c-mmh"},{label:"Minneapolis",color:"--c-parking"}])}<p class="foot">Homes in 2- to 4-unit buildings in the Census permit files. Portland's fell after its 2021 reform, while the city reports over 1,400 ADU and middle housing units from August 2021 to June 2024 (R9 p5): the Census counts townhouses, and many plexes built as separate structures, as one-unit buildings. So middle housing outcomes come from city records and reports.</p></div>
    <div class="card"><h3>How much building responds to cost</h3><div class="tablewrap"><table><thead><tr><th>Study</th><th>Where</th><th class="n">Response</th></tr></thead><tbody>
      <tr><td>Saiz (2010), Table VI (R31)</td><td>Phoenix-Mesa metro</td><td class="n">1.61</td></tr><tr><td>Saiz (2010), Table VI</td><td>Tucson metro</td><td class="n">1.42</td></tr><tr><td>Saiz (2010), Table VI</td><td>Albuquerque metro</td><td class="n">2.11</td></tr>
      <tr><td>Baum-Snow and Han (2024) (R32)</td><td>Neighbourhoods, housing units</td><td class="n">0.3</td></tr><tr><td>Baum-Snow and Han (2024)</td><td>Neighbourhoods, floor space</td><td class="n">0.5</td></tr></tbody></table></div>
      <p class="sub">The percent change in housing built for a 1% change in price. The model carries 0.3 to 1.6 ${decLink("D-119")}, pending a person's check of both studies (D-112). Treating a cost saving like an equal price rise is the assumption to question first.</p></div>
  </div></section></div>`;
  lineChart(d3.select("#ev-ca"), [{label:"ADUs",color:"--c-adu",points:caY.map(y=>[y,adu(y)])},{label:"Detached single-family",color:"--ink-2",points:caY.map(y=>[y,ca[y].SFD||0])}], {mark:[2020,"AB 68"]});
  lineChart(d3.select("#ev-sea"), [{label:"ADUs",color:"--c-adu",points:seaY.map(y=>[y,seaAdu(y)])},{label:"Houses",color:"--ink-2",points:seaY.map(y=>[y,sea[y].single_family||0])},{label:"Townhouses",color:"--data",points:seaY.map(y=>[y,sea[y].townhouse||0])}], {mark:[2019.6,"2019 reform"]});
  const azs = ["Mesa","Tempe"].map((c,i)=>({label:c,color:i?"--data":"--c-adu",points:E.arizona_adus.filter(r=>r.city===c).map(r=>[r.year,1000*r.adus/E.arizona_sf[c]])}));
  if(azs.every(s=>s.points.length)) lineChart(d3.select("#ev-az"), azs, {mark:[2025,"HB 2720 compliance"]});
  const cm=E.census_middle; lineChart(d3.select("#ev-census"), [{label:"Portland",color:"--c-mmh",points:Object.entries(cm.Portland||{}).map(([y,v])=>[+y,v])},{label:"Minneapolis",color:"--c-parking",points:Object.entries(cm.Minneapolis||{}).map(([y,v])=>[+y,v])}], {mark:[2021.6,"Portland reform"]});
};

// --- Project tab ---
RENDER.project = function(){
  document.getElementById("tab-project").innerHTML = `<div class="wrap"><section style="padding-bottom:10px"><div class="kicker">Project</div><h1>The typical project behind a county's number</h1>
    <p class="dek">A typical new single-family home in each county, line by line, from the tested pro forma (<code>src/housing_model/proforma.py</code>) and the data behind it ${decLink("D-119")}. Read-only during the competition; after it, a builder could enter their own numbers ${decLink("D-111")}. Typical 2-6 home buildings and larger ones come with build step 3.</p>
    <div class="row" style="gap:10px"><label class="xb-l">State <select id="pj-state">${SITE.states.map(f=>`<option value="${f}">${esc(window.STATE_DATA[f].name)}</option>`).join("")}</select></label><label class="xb-l">County <select id="pj-county"></select></label></div></section><div id="pj-body"></div></div>`;
  document.getElementById("pj-state").onchange=e=>{ location.hash=`project/${e.target.value}`; };
  document.getElementById("pj-county").onchange=e=>{ location.hash=`project/${document.getElementById("pj-state").value}/${e.target.value}`; };
};
RENDER.project_sub = function(sub){
  const [f0,c0]=(sub||"").split("/"), f=SITE.states.includes(f0)?f0:SITE.states[0], D=window.STATE_DATA[f], T=D.typical_homes;
  const ids=Object.keys(T).sort((a,b)=>D.counties[b].sf_homes-D.counties[a].sf_homes), c=T[c0]?c0:ids[0];
  document.getElementById("pj-state").value=f;
  document.getElementById("pj-county").innerHTML=ids.map(i=>`<option value="${i}" ${i===c?"selected":""}>${esc(D.counties[i].name)}</option>`).join("");
  const C=D.counties[c], t=T[c], I=t.inputs, L=t.lines, P=SITE.params, money=v=>"$"+fmt0(v);
  const feeSave=I.fees_per_home*P.fee_cut_share.value, newMargin=L.total_value/(L.total_cost-feeSave/(1-I.soft_cost_share))-1;
  const lines=[["Land",L.land,`${fmt0(I.land_cost/C.land_per_sqft)} sq ft lot at $${C.land_per_sqft.toFixed(2)} a sq ft (FHFA)`],["Construction",L.construction,`${fmt0(I.home_square_feet)} sq ft at $${I.construction_cost_per_square_foot.toFixed(0)} a sq ft (declared per new home, 2021-2025)`],
    ["Parking",L.parking,"Garage built into the house; no separate structure"],["Fees",L.fees,"The challenge's benchmark ($50,000 a home)"],["Soft costs",L.soft_costs,`${Math.round(I.soft_cost_share*100)}% of total cost: design, permits, financing, overhead`]];
  const others=ids.map(i=>[i,T[i].lines]).sort((a,b)=>b[1].margin-a[1].margin);
  document.getElementById("pj-body").innerHTML = `<section><div class="grid cols2">
    <div class="card"><div class="kicker">${esc(C.name)} County, ${esc(D.name)} ${REAL}</div><h2 style="margin:4px 0 10px">${L.pencils?"Pays for itself":"Does not pay for itself"} at a ${Math.round(I.required_margin*100)}% margin</h2>
      <div class="tablewrap"><table><thead><tr><th>Line</th><th class="n">Amount</th><th>Where it comes from</th></tr></thead><tbody>
      ${lines.map(([n,v,s])=>`<tr><td>${n}</td><td class="n">${money(v)}</td><td class="sub" style="margin:0">${s}</td></tr>`).join("")}
      <tr style="font-weight:700"><td>Total cost</td><td class="n">${money(L.total_cost)}</td><td></td></tr>
      <tr><td>Value</td><td class="n">${money(L.total_value)}</td><td class="sub" style="margin:0">ACS median $${fmt0(C.median_value)} × new-home premium ${SITE.new_home_premium.toFixed(2)} (Survey of Construction)</td></tr>
      <tr style="font-weight:700"><td>Margin on cost</td><td class="n">${(L.margin*100).toFixed(0)}%</td><td class="sub" style="margin:0">needs ${Math.round(I.required_margin*100)}%</td></tr>
      <tr><td>Break-even value</td><td class="n">${money(L.break_even_value_per_home)}</td><td class="sub" style="margin:0">the price at which it would just pay for itself</td></tr></tbody></table></div>
      <svg id="pj-bar" viewBox="0 0 520 70"></svg></div>
    <div class="grid" style="align-content:start">
      <div class="card"><h3>What each policy saves on this home ${ILL}</h3><ul>
        <li><b>Fee cut (50% of $50,000):</b> saves ${money(feeSave)} plus the soft costs on it; the margin goes from ${(L.margin*100).toFixed(0)}% to ${(newMargin*100).toFixed(0)}%.</li>
        <li><b>Parking:</b> this home has no separate parking structure, so removing minimums saves little; the saving is larger for buildings of five or more homes with structured spaces ($29,000 to $99,000 each).</li>
        <li><b>ADUs and middle housing</b> add homes on lots like this one; their typical projects come with build step 3.</li></ul>
        <p class="sub">Rent or price needed as a share of area median income comes once HUD's income limits are added (D-115).</p></div>
      <div class="card"><h3>Every county's typical new home</h3><div class="tablewrap"><table><thead><tr><th>County</th><th class="n">Cost</th><th class="n">Value</th><th class="n">Margin</th></tr></thead><tbody>
        ${others.map(([i,l])=>`<tr${i===c?' style="font-weight:700"':""}><td><a href="#project/${f}/${i}">${esc(D.counties[i].name)}</a></td><td class="n">${money(l.total_cost)}</td><td class="n">${money(l.total_value)}</td><td class="n" style="color:${l.pencils?"var(--checked)":"var(--bad)"}">${(l.margin*100).toFixed(0)}%</td></tr>`).join("")}</tbody></table></div>
        <p class="foot">Counties missing a land price or declared construction value are left out. The regional new-home premium probably values the largest metros' new homes too high; county new-home prices would fix it (D-119).</p></div>
    </div></div></section>`;
  const svg=d3.select("#pj-bar"), max=Math.max(L.total_cost,L.total_value), x=d3.scaleLinear([0,max],[0,500]);
  let acc=0; const cols=["--c-fees","--data","--c-parking","--accent","--warn"];
  lines.forEach(([n,v],i)=>{ svg.append("rect").attr("x",10+x(acc)).attr("y",8).attr("width",Math.max(0,x(v))).attr("height",20).attr("fill",`var(${cols[i]})`).append("title").text(`${n}: ${money(v)}`); acc+=v; });
  svg.append("rect").attr("x",10).attr("y",38).attr("width",x(L.total_value)).attr("height",20).attr("fill","var(--checked)").attr("opacity",.7).append("title").text(`Value: ${money(L.total_value)}`);
  svg.append("text").attr("x",14).attr("y",22).attr("font-size",11).style("fill","#fff").text("Cost");
  svg.append("text").attr("x",14).attr("y",52).attr("font-size",11).style("fill","#fff").text("Value");
};
