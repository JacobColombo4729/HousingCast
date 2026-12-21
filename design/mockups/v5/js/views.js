"use strict";
/** @file Draw the Evidence and Pro Forma tabs (the evidence view and the project view, D-111).

   The Evidence tab shows the real reforms behind each uptake range and why they were chosen: what
   cities reported, what California's and Seattle's permits did, Arizona's own ADU permits, how fast
   the effect built up, and why official Census counts miss middle housing. The Pro Forma tab opens the
   typical new housing unit behind any county number, every cost and revenue line from the tested pro forma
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
    // In the chart's right 30%, the label ends left of the line so it stays inside the chart.
    const right = x(opts.mark[0]) > W*0.7;
    svg.append("text").attr("x",x(opts.mark[0])+(right?-8:4)).attr("y",m.t+10).attr("text-anchor",right?"end":"start").attr("font-size",12).style("fill","var(--accent)").text(opts.mark[1]); }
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
  <section style="padding-bottom:10px"><div class="kicker">Evidence</div><h1>The precedents behind the uptake rates</h1>
    <p class="dek">No state has run our scenarios in Arizona, so the uptake and ramp behind the ADU and middle housing cards come from places that did something similar. Each is named here, with why it was chosen and what its counts can and can't show. The numbers are real; before-and-after counts are not causal, because interest rates and the pandemic moved in the same years.</p></section>
  <section><h2>Uptake: newly allowed units a year per 1,000 single-family homes</h2>
    <div class="tablewrap"><table><thead><tr><th>Place</th><th>Reform</th><th>What was counted</th><th class="n">Units a year</th><th class="n">Per 1,000 single-family homes</th><th>Source</th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td>${esc(r.place)}</td><td>${esc(r.reform)}</td><td>${esc(r.what)}</td><td class="n">${fmt0(r.months?r.homes/(r.months/12):r.homes)}</td><td class="n"><b>${r.rate.toFixed(2)}</b></td><td>${esc(r.source)}</td></tr>`).join("")}</tbody></table></div>
    <p>The model carries separate rates: ADUs <b>${P.adu_uptake.value}</b> (range ${P.adu_uptake.low} to ${P.adu_uptake.high}) and 2 to 6 units <b>${P.middle_housing_uptake.value}</b> (range ${P.middle_housing_uptake.low} to ${P.middle_housing_uptake.high}), new housing units a year per 1,000 newly eligible single-family homes. Counts are gross: a duplex replacing a house adds one net unit.</p></section>
  <section><div class="grid cols2">
    <div class="card"><h3>California: ADUs permitted each year</h3><div class="chartscroll" style="--vbw:520px"><svg id="ev-ca"></svg></div>${legend([{label:"ADUs",color:"--c-adu"},{label:"Detached single-family homes",color:"--ink-2"}])}<p class="foot">Annual Progress Reports, Table A2 (housing units with building permits). ADUs went from ${fmt0(adu(2018))} in 2018 to ${fmt0(adu(2025))} in 2025, from ${(100*adu(2018)/d3.sum(Object.values(ca[2018]))).toFixed(0)}% to ${(100*adu(2025)/d3.sum(Object.values(ca[2025]))).toFixed(0)}% of all housing units permitted. Chosen because every jurisdiction reports every permit, ADUs separately.</p></div>
    <div class="card"><h3>Seattle: new housing units permitted each year, by kind</h3><div class="chartscroll" style="--vbw:520px"><svg id="ev-sea"></svg></div>${legend([{label:"ADUs",color:"--c-adu"},{label:"Single-family houses",color:"--ink-2"},{label:"Townhouses",color:"--c-mmh"}])}<p class="foot">City permits (Public Domain Dedication). The 2019 reform allowed two ADUs per lot with no owner-occupancy or parking requirement. ADUs went from about ${fmt0(d3.mean([2017,2018],seaAdu))} a year before to about ${fmt0(d3.mean([2023,2024,2025],seaAdu))} a year by 2023-2025, while houses stayed level.</p></div>
  </div></section>
  <section><div class="grid cols2">
    <div class="card"><h3>How fast it builds up: the first-year share</h3><p>The first full year's rise over the level before, divided by the rise once it levelled off (2023-2025).</p>
      <div class="tablewrap"><table><thead><tr><th>Place</th><th class="n">Before</th><th class="n">First full year</th><th class="n">Levelled off</th><th class="n">First-year share</th></tr></thead><tbody>
        <tr><td>Seattle ADUs (2019 reform; 2020)</td><td class="n">${fmt0(d3.mean([2017,2018],seaAdu))}</td><td class="n">${fmt0(seaAdu(2020))}</td><td class="n">${fmt0(d3.mean([2023,2024,2025],seaAdu))}</td><td class="n"><b>${ramp(seaAdu,[2017,2018],2020).toFixed(2)}</b></td></tr>
        <tr><td>California ADUs (AB 68; 2020)</td><td class="n">${fmt0(d3.mean([2018,2019],adu))}</td><td class="n">${fmt0(adu(2020))}</td><td class="n">${fmt0(d3.mean([2023,2024,2025],adu))}</td><td class="n"><b>${ramp(adu,[2018,2019],2020).toFixed(2)}</b></td></tr></tbody></table></div>
      <p class="sub">The model carries ${P.uptake_ramp_first_year_share.value} (range ${P.uptake_ramp_first_year_share.low} to ${P.uptake_ramp_first_year_share.high}). Both first years were also the first pandemic year, so the shares may be low.</p></div>
    <div class="card"><h3>Arizona's own ADUs: Mesa and Tempe</h3><div class="chartscroll" style="--vbw:520px"><svg id="ev-az"></svg></div>${legend([{label:"Mesa",color:"--c-adu"},{label:"Tempe",color:"--r3-m3"}])}<p class="foot">ADUs a year per 1,000 single-family homes, from city open-data permits cleaned by tested rules (<code>adu_permits.py</code>). Both rose in 2025, the first year after HB 2720's compliance date; 2026 is partial. Still well below the precedents. Mesa and Tempe may tune the model, never test it.</p></div>
  </div></section>
  <section><div class="grid cols2">
    <div class="card"><h3>Why official counts miss middle housing</h3><div class="chartscroll" style="--vbw:520px"><svg id="ev-census"></svg></div>${legend([{label:"Portland",color:"--c-mmh"},{label:"Minneapolis",color:"--r2-m3"}])}<p class="foot">Homes in 2- to 4-unit buildings in the Census permit files. Portland's fell after its 2021 reform, while the city reports over 1,400 ADUs and middle housing units from August 2021 to June 2024 (City of Portland 2025, p. 5): the Census counts townhouses, and many plexes built as separate structures, as one-unit buildings. So middle housing outcomes come from city records and reports.</p></div>
    <div class="card"><h3>How much building responds to cost</h3><div class="tablewrap"><table><thead><tr><th>Source</th><th>Where</th><th>Years</th><th class="n">Response</th></tr></thead><tbody>
      <tr><td><b>HousingCast, notebook 21 (used)</b></td><td>Every U.S. county</td><td>2012-2023</td><td class="n"><b>${P.supply_response_to_cost.value}</b> (${P.supply_response_to_cost.low}-${P.supply_response_to_cost.high})</td></tr>
      <tr><td>HousingCast, notebook 21</td><td>Arizona's counties</td><td>2012-2023</td><td class="n">too uncertain to use</td></tr>
      <tr><td>Terner simulator (Hawke et al. 2026)</td><td>Tucson, apartments only</td><td>today</td><td class="n">1.6-4.4</td></tr>
      <tr><td>Wheaton et al. (2014)</td><td>Phoenix; Tucson (10-year)</td><td>1980-2014</td><td class="n">1.01; 0.44</td></tr>
      <tr><td>Saks (2004)</td><td>Phoenix-Mesa; Tucson</td><td>1980-2000</td><td class="n">0.69; 0.59</td></tr>
      <tr><td>Saiz (2010), Table VI</td><td>Phoenix-Mesa; Tucson; Albuquerque</td><td>1970-2000</td><td class="n">1.61; 1.42; 2.11</td></tr>
      <tr><td>Baum-Snow and Han (2024)</td><td>Neighbourhoods, housing units</td><td>2000-2010</td><td class="n">0.2-0.9</td></tr></tbody></table></div>
      <p class="sub">The percent change in housing units built for a 1% change in what building earns. The model's value is measured from every county's permits and builder margins (notebook 21, D-156); Arizona's own counties are too few, and too dominated by Maricopa, to measure their own. The older studies mostly measure the housing stock over decades, and Terner's simulates apartments near the profitability line; both run higher.</p></div>
  </div></section></div>`;
  lineChart(d3.select("#ev-ca"), [{label:"ADUs",color:"--c-adu",points:caY.map(y=>[y,adu(y)])},{label:"Detached single-family",color:"--ink-2",points:caY.map(y=>[y,ca[y].SFD||0])}], {mark:[2020,"AB 68"]});
  lineChart(d3.select("#ev-sea"), [{label:"ADUs",color:"--c-adu",points:seaY.map(y=>[y,seaAdu(y)])},{label:"Houses",color:"--ink-2",points:seaY.map(y=>[y,sea[y].single_family||0])},{label:"Townhouses",color:"--c-mmh",points:seaY.map(y=>[y,sea[y].townhouse||0])}], {mark:[2019.6,"2019 reform"]});
  const azs = ["Mesa","Tempe"].map((c,i)=>({label:c,color:i?"--r3-m3":"--c-adu",points:E.arizona_adus.filter(r=>r.city===c).map(r=>[r.year,1000*r.adus/E.arizona_sf[c]])}));
  if(azs.every(s=>s.points.length)) lineChart(d3.select("#ev-az"), azs, {mark:[2025,"HB 2720 compliance"]});
  const cm=E.census_middle; lineChart(d3.select("#ev-census"), [{label:"Portland",color:"--c-mmh",points:Object.entries(cm.Portland||{}).map(([y,v])=>[+y,v])},{label:"Minneapolis",color:"--r2-m3",points:Object.entries(cm.Minneapolis||{}).map(([y,v])=>[+y,v])}], {mark:[2021.6,"Portland reform"]});
};
