"use strict";
/** @file Draw the Policy tab: choose any state, see its units permitted and the tested baseline by county and city.

   A reader picks a state on the national map, then sees the units permitted in its last Census year
   and the five forecast years under current law, by county and city, how well the baseline method
   forecast the state's own history, and, for states with a state pack, what each of the challenge's
   reforms adds in each county (the model's results, from window.SCENARIOS). Why it matters: it shows
   that the baseline runs for any state and where in a state the reforms' added units would be permitted.
   The reform sliders this tab used to have computed results in the page with older assumptions;
   they were removed so every reform number on the dashboard is the model's own (Research tab).
   Numbers come from MODEL (model.js, the baseline) and window.SCENARIOS (export_scenarios.py). */
const POLICY = (function(){
  const M = MODEL, H = M.H, LAST_HIST = 2025, O = M.S.origin, END = O+H-1;
  let built = false, fips = SITE.states[0];
  const READY = new Set(SITE.states);
  const US_LIST = topojson.feature(window.US_STATES, window.US_STATES.objects.states).features.filter(f=>+f.id<60)
    .map(f=>({fips:f.id, name:f.properties.name})).sort((a,b)=>a.name.localeCompare(b.name));
  const nameOf = f => (US_LIST.find(s=>s.fips===f)||{name:f}).name;
  let year=O, selCounty=null;
  const st = () => M.st;
  /** The model's results for county c of the state shown (added units permitted, by reform), or null. */
  const modelCounty = c => { const S = window.SCENARIOS && window.SCENARIOS.states[st().fips]; return S ? S.counties[st().fips+c] || null : null; };
  const REFORMS = [["fee_homes","Fee cut","--c-fees"],["mid_homes","2-6 homes","--c-mmh"],["adu_homes","ADUs","--c-adu"]];

  // --- Layout ---
  /** Write the tab's page structure (state picker, state bar, year buttons, map, this-year panel, county table). */
  function shell(){
    const stateOpts = US_LIST.map(s=>`<option value="${s.fips}">${s.name}${READY.has(s.fips)?" · ready":""}</option>`).join("");
    document.getElementById("tab-policy").innerHTML = `
<div class="wrap" style="padding-top:22px">
  <section style="padding:6px 0 18px" id="ex-national">
   <div id="ex-natstrip" class="hidden"></div>
   <div id="ex-natfull">
    <div class="kicker">Choose a state</div>
    <h2>Any state's baseline, from national data</h2>
    <div class="grid cols">
      <div class="card"><svg id="ex-usmap" viewBox="0 0 975 610" role="img" aria-label="United States map; states with a full state pack are highlighted; click one to explore it"></svg><div class="legend" id="ex-uslegend"></div></div>
      <div class="card" id="ex-stateinfo" aria-live="polite"></div>
    </div>
   </div>
  </section>
  <div class="xbar" id="xbar">
    <label class="xb-l">State <select id="ex-state">${stateOpts}</select></label>
    <span class="xb-l">Forecast ${O}-${END}, current law</span>
  </div>
  <div id="ex-other" class="hidden"></div>
  <div id="ex-state-page">
    <section style="padding-top:4px">
      <h2 id="maptitle"></h2>
      <div class="row" style="gap:10px;margin:0 0 12px;flex-wrap:wrap"><span class="xb-l">Year</span><span class="seg" role="group" aria-label="Year shown" id="yearbtns"></span>
        <button class="btn ghost small" id="histbtn" aria-expanded="false" style="margin-left:auto">How well does this baseline forecast?</button></div>
      <p class="foot" id="ex-originnote" style="margin-top:0"></p>
      <div class="card hidden" id="history" style="margin-bottom:20px"></div>
      <div class="grid cols">
        <div class="card" style="position:relative">
          <svg id="azmap" viewBox="0 0 520 560" role="img" aria-label="State map: circles are cities sized by units permitted; counties shaded per 1,000 single-family homes"></svg>
          <div class="legend" id="maplegend"></div>
          <div class="tip" id="maptip"></div>
        </div>
        <div class="card ty" id="thisyear" aria-live="polite"></div>
      </div>
      <div class="card" id="countyinfo" style="margin-top:20px"></div>
    </section>
  </div>
</div>`;
  }

  // --- Values for places and counties ---
  /** A place's units permitted in year y: Census permits up to the last Census year, then its share of the county's baseline. */
  const placeYear = (pl,y) => y<O ? pl.permits[M.yi(y)] : M.placeBaselineYear(pl,y);
  /** A county's units permitted in year y, per 1,000 single-family homes. */
  function countyYear(c,y){ const C=st().counties[c]; const total = y<O ? C.permits[M.yi(y)] : M.baselineYear(c,y); return C.sf_homes ? total/C.sf_homes*1000 : 0; }

  // --- State map ---
  let azmap, cpaths, circles, plabels, pulseG, RSCALE, CSCALE, EVENTS, centroid;
  const cid = f => String(f.id).slice(2);
  /** Draw the state's map: counties, place circles, labels, and reform events placed on it. */
  function buildMap(){
    const D=st(), geo = topojson.feature(D.topology, D.topology.objects.counties);
    const proj = d3.geoMercator().fitSize([520,560], geo), path = d3.geoPath(proj);
    azmap = d3.select("#azmap"); azmap.selectAll("*").remove();
    cpaths = azmap.append("g").selectAll("path").data(geo.features).join("path")
      .attr("class","county").attr("d",path).attr("tabindex",0).attr("role","button").attr("aria-label",d=>`${(D.counties[cid(d)]||{name:"?"}).name} County`)
      .on("click",(e,d)=>toggleCounty(cid(d))).on("keydown",(e,d)=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); toggleCounty(cid(d)); } });
    centroid = Object.fromEntries(geo.features.map(f=>[cid(f), path.centroid(f)]));
    const big = new Set(M.COUNTY_IDS.slice(0, D.abbr==="AZ"?15:10));
    azmap.append("g").selectAll("text").data(geo.features.filter(f=>big.has(cid(f)))).join("text").attr("class","clabel")
      .attr("transform",d=>`translate(${centroid[cid(d)][0]},${centroid[cid(d)][1]-14})`).attr("text-anchor","middle").attr("pointer-events","none").text(d=>(D.counties[cid(d)]||{}).name);
    M.PLACES.forEach(p=>{ const c=centroid[p.county]||[260,280]; p.xy = (p.uninc || p.lat==null) ? [c[0]+10, c[1]+8] : proj([p.lon,p.lat]); });
    pulseG = azmap.append("g");
    circles = azmap.append("g").selectAll("circle").data(M.PLACES.filter(p=>centroid[p.county]).sort((a,b)=>d3.max(b.permits)-d3.max(a.permits))).join("circle")
      .attr("class","place").attr("cx",p=>p.xy[0]).attr("cy",p=>p.xy[1]).style("cursor","default")
      .on("mousemove",(e,p)=>tip(e, placeTip(p))).on("mouseleave",hideTip);
    cpaths.on("mousemove",(e,d)=>tip(e, countyTip(cid(d)))).on("mouseleave",hideTip);
    const top = M.PLACES.filter(p=>!p.uninc && p.lat!=null).sort((a,b)=>d3.sum(b.permits.slice(-5))-d3.sum(a.permits.slice(-5))).slice(0,7);
    plabels = azmap.append("g").selectAll("text").data(top).join("text").attr("class","plabel")
      .attr("text-anchor",p=>p.xy[0]>300?"end":"start").attr("x",p=>p.xy[0]+(p.xy[0]>300?-8:8)).attr("y",p=>p.xy[1]+4).text(p=>p.name);
    const eventYear = e => { const d=new Date(e.date+"T00:00:00"); return d.getFullYear()+(d.getMonth()+d.getDate()/31)/12; };
    EVENTS = D.events.filter(e=>e.date).map(e=>({...e, yf:eventYear(e), place: e.city ? M.PLACES.find(p=>!p.uninc && p.name===e.city) : null}));
  }
  /** Show the map tooltip with html next to the pointer. */
  function tip(e, html){ const el=document.getElementById("maptip"), box=el.parentNode.getBoundingClientRect();
    el.innerHTML=html; el.style.opacity=1; el.style.whiteSpace="normal"; el.style.maxWidth="260px";
    const x=e.clientX-box.left+14, y=e.clientY-box.top+14; el.style.left=Math.min(x, box.width-270)+"px"; el.style.top=y+"px"; }
  function hideTip(){ const el=document.getElementById("maptip"); if(el) el.style.opacity=0; }
  /** Tooltip text for a place in the year shown. */
  function placeTip(p){ const y=year;
    return `<b>${esc(p.name)}</b>${p.population?` · ${fmt0(p.population)} people`:""}<br>${y}: `+
      (y>=O ? `about ${fmt0(r50(placeYear(p,y)))} units permitted (current law forecast)` : `${fmt0(placeYear(p,y))} units permitted (Census)`)+
      (M.alreadyCovered(p) ? `<br>ADUs already allowed by state law` : ""); }
  /** Tooltip text for a county in the year shown. */
  function countyTip(c){ const C=st().counties[c]; if(!C) return ""; const y=year, inF=y>=O;
    const total = inF ? M.baselineYear(c,y) : C.permits[M.yi(y)];
    return `<b>${C.name} County</b><br>${y}: ${fmt0(r50(total))} units permitted${inF?" (forecast)":" (Census)"} · ${C.sf_homes?(total/C.sf_homes*1000).toFixed(1):"–"} per 1,000 single-family homes<br><span style="opacity:.75">Click for county detail</span>`; }

  const YEAR_CHOICES = d3.range(LAST_HIST, END+1);
  /** Set the circle and county colour scales from the largest value in the years shown. */
  function scales(){
    const pmax = d3.max(M.PLACES, p=>d3.max(YEAR_CHOICES, y=>placeYear(p,y))) || 1;
    RSCALE = d3.scaleSqrt([0,pmax],[0,24]);
    const cmax = d3.max(M.COUNTY_IDS, c=>d3.max(YEAR_CHOICES, y=>countyYear(c,y))) || 1;
    CSCALE = d3.scaleSequentialSqrt([0,cmax],t=>d3.interpolateBlues(0.05+0.5*t));
  }
  /** Redraw the map for the year shown. */
  function drawMap(){
    cpaths.attr("fill",d=>st().counties[cid(d)] ? CSCALE(countyYear(cid(d),year)) : "var(--rule)").classed("sel",d=>cid(d)===selCounty);
    circles.attr("r",p=>RSCALE(Math.max(0,placeYear(p,year))));
    const live = EVENTS.filter(e=>e.place && Math.abs(year-e.yf)<0.7);
    pulseG.selectAll("circle").data(live,e=>e.id).join("circle").attr("class","pulse").attr("cx",e=>e.place.xy[0]).attr("cy",e=>e.place.xy[1])
      .attr("r",e=>14+20*Math.abs(year-e.yf)).attr("opacity",e=>1-Math.abs(year-e.yf)/0.7);
    document.getElementById("maptitle").textContent = `${st().name}: units permitted, ${year} · ${year<O ? "Census" : "current law forecast"}`;
  }
  function drawMapLegend(){
    const cm=CSCALE.domain()[1], pm=RSCALE.domain()[1];
    document.getElementById("maplegend").innerHTML =
      `<span>Circles: units permitted a year by city (largest ${fmt0(pm)})</span>`+
      `<span>Counties: per 1,000 single-family homes</span><span style="width:120px;height:10px;border-radius:5px;background:linear-gradient(90deg,${CSCALE(0)},${CSCALE(cm/2)},${CSCALE(cm)})"></span>`+
      (EVENTS.some(e=>e.place) ? `<span><i style="border:2px solid var(--accent);border-radius:50%;background:none"></i>Local reform takes effect</span>` : "");
  }

  // --- This-year panel and year buttons ---
  function drawThisYear(){
    const D=st(), y=year, inF=y>=O, el=document.getElementById("thisyear"), [lo,hi]=M.stateBaseRange();
    const evs = EVENTS.filter(e=>Math.floor(e.yf)===y);
    const sofar = d3.sum(M.fut().filter(f=>f<=y), M.stateBaseline);
    el.innerHTML = `<div class="kicker">This year</div><div class="yr">${y}</div>
      <span class="chap" style="background:var(${inF?"--ch-scen":"--ch-base"});color:var(${inF?"--accent":"--warn"})">${inF?"Forecast, current law":"Last Census year"}</span>
      <dl>${inF ? `<dt>${esc(D.name)}, units permitted</dt><dd>${fmt0(r50(M.stateBaseline(y)))}</dd><dt>Range for a typical year</dt><dd>${fmt0(r50(lo))} to ${fmt0(r50(hi))}</dd>`
        : `<dt>${esc(D.name)}, units permitted (Census)</dt><dd>${fmt0(D.state_permits[M.yi(y)])}</dd>`}</dl>
      ${inF?`<div class="kicker">Units permitted ${y===O?"in "+O:O+"-"+y}</div><div class="counter">${fmt0(r50(sofar))}</div>`:`<p class="foot">Pick a forecast year to see the current-law forecast.</p>`}
      ${evs.length?`<ul class="evlist">${evs.map(e=>`<li><b>${e.city||D.name}</b>: ${esc(e.id)}${e.verify?" <i>(to verify)</i>":""}</li>`).join("")}</ul>`:""}
      ${window.SCENARIOS && window.SCENARIOS.states[D.fips] ? `<p class="foot">What each reform would add: <a href="#research/results">Research tab</a>, or click a county.</p>` : ""}`;
  }
  function drawYearButtons(){
    const el=document.getElementById("yearbtns");
    el.innerHTML = YEAR_CHOICES.map(y=>`<button aria-pressed="${y===year}" data-y="${y}" title="${y<O?"Last Census year (actual units permitted)":"Forecast"}">${y}${y<O?" · Census":""}</button>`).join("");
    el.querySelectorAll("button").forEach(b=>b.onclick=()=>setYear(+b.dataset.y));
  }
  function drawNote(){
    const m=st().baseline.method;
    document.getElementById("ex-originnote").innerHTML = `${LAST_HIST}: Census permits. ${O}-${END}: current law, the tested baseline ${REAL}. Method chosen by testing on the state's history: ${m.method==="trend"?`the trend of the last ${m.years} years`:`the average of the last ${m.years} years`}.`;
  }

  // --- History check ---
  /** Draw the history check: each past five-year forecast against what was permitted, and the methods' scores. */
  function drawHistory(){
    const D=st(), B=D.baseline, el=document.getElementById("history");
    const best = B.backtest.reduce((a,b)=>b.typical_miss<a.typical_miss?b:a);
    el.innerHTML = `<div class="grid cols"><div><h3>Each forecast against what happened ${REAL}</h3><p class="sub">Standing in each year from 2009 to 2020, the chosen method forecast the next five years' total from the years before.</p><svg id="histchart" viewBox="0 0 520 240"></svg><div class="legend"><span><i style="background:var(--ink)"></i>Actual five-year total</span><span><i style="background:var(--data)"></i>Forecast</span></div></div>
      <div><h3>Which method forecast best</h3><p class="sub">Typical miss on ${fmt0(B.backtest[0].forecasts_scored)} county forecasts (lower is better); the best leads.</p>
      <div class="tablewrap"><table><thead><tr><th>Method</th><th class="n">Typical miss</th></tr></thead><tbody>${B.backtest.map(r=>`<tr${r===best?' style="font-weight:700"':""}><td>${r.method==="trend"?"Trend":"Average"}, last ${r.years} years${r===best?" ✓":""}</td><td class="n">${r.typical_miss.toFixed(2)}</td></tr>`).join("")}</tbody></table></div>
      <p class="foot">It misses turning points: ${D.abbr==="AZ"?"too low after the 2010-2012 recovery and too high from 2020":"too low through the 2016-2020 rise"}. See notebook 01 and the Evidence tab.</p></div></div>`;
    const svg=d3.select("#histchart"), x=d3.scaleBand(B.checks.map(c=>c.origin),[44,510]).padding(0.25), y=d3.scaleLinear([0,d3.max(B.checks,c=>Math.max(c.actual,c.forecast))*1.1],[210,10]).nice();
    svg.append("g").attr("class","axis").attr("transform","translate(0,210)").call(d3.axisBottom(x).tickValues(B.checks.map(c=>c.origin).filter((o,i)=>i%2===0)));
    svg.append("g").attr("class","axis").attr("transform","translate(44,0)").call(d3.axisLeft(y).ticks(4).tickFormat(d3.format("~s")));
    svg.append("g").selectAll("rect").data(B.checks).join("rect").attr("x",c=>x(c.origin)).attr("width",x.bandwidth()).attr("y",c=>y(c.actual)).attr("height",c=>210-y(c.actual)).attr("fill","var(--ink)").attr("opacity",.75)
      .append("title").text(c=>`From ${c.origin}: forecast ${fmt0(c.forecast)}, actual ${fmt0(c.actual)}`);
    svg.append("g").selectAll("line").data(B.checks).join("line").attr("x1",c=>x(c.origin)-3).attr("x2",c=>x(c.origin)+x.bandwidth()+3).attr("y1",c=>y(c.forecast)).attr("y2",c=>y(c.forecast)).attr("stroke","var(--data)").attr("stroke-width",3);
  }

  // --- Counties: every county, or one county's detail ---
  function toggleCounty(id){ if(!st().counties[id]) return; selCounty = selCounty===id ? null : id; cpaths.filter(d=>cid(d)===selCounty).raise(); circles.raise(); plabels.raise(); drawMap(); drawCountyInfo(); }
  /** The model's added units permitted for a county, by reform, as table cells. */
  const reformCells = c => { const m=modelCounty(c); return REFORMS.map(([k])=>`<td class="n">${m&&m[k]!=null?"+"+fmt0(r50(m[k])):"–"}</td>`).join(""); };
  function drawCountyInfo(){
    const D=st(), el=document.getElementById("countyinfo"), yrs=`${O}-${END}`, has=!!(window.SCENARIOS && window.SCENARIOS.states[D.fips]);
    const head = `<th class="n">Current law, a year</th>`+(has?REFORMS.map(([,n,col])=>`<th class="n" style="color:var(${col})">${n}, 5 yrs</th>`).join(""):"");
    if(!selCounty){
      const rows = M.COUNTY_IDS.slice().sort((a,b)=>M.baseLevel(b)-M.baseLevel(a));
      el.innerHTML = `<h3>All counties</h3><p class="sub">Units permitted a year under current law, ${yrs} ${REAL}${has?`, and the added units permitted over five years under each of the challenge's reforms (central estimate; the model's results, compared one at a time and not to be added)`:""}. Click a county on the map for detail.</p>
        <div class="tablewrap"><table><thead><tr><th>County</th>${head}</tr></thead><tbody>${rows.map(c=>`<tr><td>${D.counties[c].name}</td><td class="n">${fmt0(r50(M.baseLevel(c)))}</td>${has?reformCells(c):""}</tr>`).join("")}</tbody></table></div>`+
        (D.balance_of_state.some(v=>v>0) ? `<p class="foot">Some counties do not report to the Census; their permits are in its "balance of state" estimate, included in the statewide figures but not in this table.</p>` : "");
      return;
    }
    const C0=D.counties[selCounty], m=modelCounty(selCounty);
    const places = M.PLACES.filter(p=>p.county===selCounty).sort((a,b)=>M.placeBaseLevel(b)-M.placeBaseLevel(a)).slice(0,8);
    el.innerHTML = `<div class="kicker">County detail</div><h3 style="font-size:24px">${C0.name} County</h3>
      <p class="sub">${fmt0(C0.sf_homes)} single-family homes · median home value ${C0.median_value?"$"+fmt0(C0.median_value):"–"} · current law about ${fmt0(r50(M.baseLevel(selCounty)))} units permitted a year</p>
      ${m ? `<div class="grid cols3" style="margin:10px 0">${REFORMS.map(([k,n,col])=>`<div class="card" style="border-top:4px solid var(${col});padding:10px 14px"><div class="kicker">${n}</div><div style="font-family:var(--serif);font-size:26px;font-weight:700;color:var(${col})">+${fmt0(r50(m[k]))}</div><p class="sub" style="margin:0">added units permitted, ${yrs}</p></div>`).join("")}</div>
        <p><a class="btn ghost small" href="#project/${D.fips}/${selCounty}">Typical project, line by line</a></p>` : ""}
      <div class="tablewrap"><table><thead><tr><th>Place</th><th class="n">Units permitted ${LAST_HIST}</th><th class="n">Current law, a year</th></tr></thead><tbody>${places.map(p=>`<tr><td>${esc(p.name)}</td><td class="n">${fmt0(p.permits[M.yi(LAST_HIST)])}</td><td class="n">${fmt0(r50(M.placeBaseLevel(p)))}</td></tr>`).join("")}</tbody></table></div>
      <button class="btn ghost" id="allc" style="margin-top:10px">All counties</button>`;
    document.getElementById("allc").onclick=()=>toggleCounty(selCounty);
  }

  // --- Refresh and year ---
  function refresh(){ scales(); drawMapLegend(); drawMap(); drawThisYear(); drawYearButtons(); drawNote(); drawCountyInfo(); }
  /** Show year v on the map and the this-year panel. */
  function setYear(v){ year=Math.max(LAST_HIST,Math.min(END,v)); drawMap(); hideTip(); drawThisYear(); drawYearButtons(); }

  // --- Other states: baseline available, no state pack yet ---
  function renderOther(f){
    const el=document.getElementById("ex-other"), name=nameOf(f);
    el.innerHTML = `<section style="padding-top:4px"><div class="kicker">${esc(name)} · no state pack yet</div>
      <h2>${esc(name)}'s baseline can be built from national data; its reform results need a state pack</h2>
      <p class="dek">The baseline method runs for every state from the Census county files: the methods are tested on its own history and the best one projects five years ahead. The reform results also need the state's current housing laws, its counties' homes and values, and its cities' populations, which a state pack provides.</p>
      <div class="grid cols"><div class="card"><h3>What a state pack holds</h3><ul class="check">${SITE.contract.map(c=>`<li><span class="no">○</span>${esc(c.label)}${c.required?"":" (recommended)"}</li>`).join("")}</ul><p class="foot">Format: <code>config/states/TEMPLATE.yaml</code>. Arizona and New Mexico are built; New Mexico shows the thin-data case.</p></div>
      <div class="card"><h3>Try a state that is ready</h3>${SITE.states.map(s=>`<p><a class="btn" href="#policy/${s}">${esc(window.STATE_DATA[s].name)}</a></p>`).join("")}</div></div></section>`;
  }

  // --- National map: the state picker ---
  let usPaths;
  function buildUSMap(){
    const geo = topojson.feature(window.US_STATES, window.US_STATES.objects.states);
    const path = d3.geoPath(d3.geoAlbersUsa().fitSize([975,610], geo));
    usPaths = d3.select("#ex-usmap").append("g").selectAll("path").data(geo.features.filter(f=>+f.id<60)).join("path")
      .attr("class","state").attr("d",path).attr("fill",d=>READY.has(d.id)?"var(--accent)":"var(--role-none)")
      .attr("tabindex",0).attr("role","button").attr("aria-label",d=>`${d.properties.name}: ${READY.has(d.id)?"ready":"baseline only"}`)
      .on("click",(e,d)=>pick(d.id)).on("keydown",(e,d)=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); pick(d.id); } });
    usPaths.append("title").text(d=>`${d.properties.name} · ${READY.has(d.id)?"state pack ready":"baseline only"}`);
    document.getElementById("ex-uslegend").innerHTML = `<span><i style="background:var(--accent)"></i>State pack ready: baseline and reform results</span><span><i style="background:var(--role-none)"></i>Baseline from national data; state pack not built yet</span>`;
  }
  let collapsed=false;
  function pick(f){ collapsed=true; location.hash="policy/"+f; setTimeout(()=>document.getElementById("xbar").scrollIntoView({behavior:"smooth",block:"start"}),30); }
  function drawStrip(f){
    document.getElementById("ex-natstrip").innerHTML = `<div class="card row" style="padding:10px 16px"><span class="pill" style="background:${READY.has(f)?"var(--accent)":"var(--role-none)"};${READY.has(f)?"":"color:var(--ink-2)"}">${READY.has(f)?"Ready":"Baseline only"}</span><b style="font-family:var(--serif);font-size:20px">${esc(nameOf(f))}</b><span style="flex:1"></span><button class="btn ghost small" id="ex-expand">Change state on the map ▾</button></div>`;
    document.getElementById("ex-expand").onclick=()=>{ collapsed=false; setCollapsed(); };
  }
  function setCollapsed(){ document.getElementById("ex-natfull").classList.toggle("hidden",collapsed); document.getElementById("ex-natstrip").classList.toggle("hidden",!collapsed); }
  function drawStateInfo(f){
    usPaths.classed("sel",d=>d.id===f).filter(d=>d.id===f).raise();
    const ready=READY.has(f), D=ready?window.STATE_DATA[f]:null;
    document.getElementById("ex-stateinfo").innerHTML = `<span class="pill" style="background:${ready?"var(--accent)":"var(--role-none)"};${ready?"":"color:var(--ink-2)"}">${ready?"State pack ready":"Baseline only"}</span>
      <h3 style="margin-top:10px;font-size:24px">${esc(nameOf(f))}</h3>`+
      (ready ? `<p>${D.abbr==="AZ"?"The worked example: current law includes HB 2720 (ADUs in cities over 75,000), HB 2721 (middle housing near downtowns) and HB 2928 (ADUs on county land).":"The thin-data demonstration: national data only, and no statewide ADU or middle housing law yet."}</p>
        <p class="sub">Under current law about ${fmt0(r50(d3.sum(Object.values(D.baseline.types),t=>t.central)))} units permitted a year in ${O}-${END}.</p><button class="btn" data-scroll-xbar>See ${esc(D.name)} ↓</button>`
      : `<p>The baseline method runs here from national data; the reform results need a state pack.</p>`);
  }
  document.addEventListener("click",e=>{ if(e.target.closest("[data-scroll-xbar]")) document.getElementById("xbar").scrollIntoView({behavior:"smooth"}); });

  // --- Wiring ---
  function build(){
    shell(); buildUSMap();
    document.getElementById("ex-state").onchange=e=>{ collapsed=true; location.hash = "policy/"+e.target.value; };
    document.getElementById("histbtn").onclick=e=>{ const h=document.getElementById("history"), open=h.classList.toggle("hidden")===false; e.target.setAttribute("aria-expanded",open); if(open) drawHistory(); };
    built=true;
  }
  /** Load state f into every part of the page. */
  function loadState(f){
    fips=f; M.setState(f); selCounty=null; year=O; buildMap(); refresh();
    if(!document.getElementById("history").classList.contains("hidden")) drawHistory();
  }
  function show(f){
    drawStateInfo(f); drawStrip(f); setCollapsed();
    const ready = READY.has(f);
    document.getElementById("ex-state").value = f;
    document.getElementById("ex-state-page").classList.toggle("hidden", !ready);
    document.getElementById("ex-other").classList.toggle("hidden", ready);
    if(!ready){ renderOther(f); return; }
    if(f!==fips || !cpaths) loadState(f);
  }
  RENDER.policy = build;
  RENDER.policy_sub = sub => { const f = sub && /^\d\d$/.test(sub) && +sub<60 ? sub : SITE.states[0]; show(f); };
  return { refresh: ()=>built && cpaths && refresh() };
})();
