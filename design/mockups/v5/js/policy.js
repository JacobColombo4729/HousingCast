"use strict";
/** @file Draw the Policy tab: choose a state, propose statewide reforms and see the homes they add.

   This is the dashboard's main tool (the policy view, D-111, D-121). A reader picks a state, then
   plays its permits from 2010 through the five forecast years by county and city, picks one or more
   of four reforms (ADUs, middle housing, parking minimums, fee cut), sets what the proposed law does
   and our uncertain estimates, and compares the homes each adds with current law. Why it matters:
   it turns the model's numbers into something a legislator can question.
   Adapted from mockup v4's Explore tab. Numbers come from MODEL (model.js); the baseline is the
   tested model's output, the scenario results are illustrative until the engine writes them. */
const POLICY = (function(){
  const M = MODEL, H = M.H, P = M.POLICIES, PKEYS = M.PKEYS, LAST_HIST = 2025, O = M.S.origin, END = O+H-1;
  let built = false, fips = SITE.states[0];
  const READY = new Set(SITE.states);
  const US_LIST = topojson.feature(window.US_STATES, window.US_STATES.objects.states).features.filter(f=>+f.id<60)
    .map(f=>({fips:f.id, name:f.properties.name})).sort((a,b)=>a.name.localeCompare(b.name));
  const nameOf = f => (US_LIST.find(s=>s.fips===f)||{name:f}).name;
  let selected=["adu"], active="adu", metric="permits", year=2021, selCounty=null, showBracket=true;
  const st = () => M.st;

  // --- Layout ---
  /** Write the Policy tab's page structure (state picker, state bar, timeline, map, cards, chart, dials). */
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
    <span class="xb-l">Forecast ${O}-${END}</span>
    <span id="xb-reforms" class="row" style="gap:6px"><span class="xb-l">Reforms</span><span id="xb-chips" class="row" style="gap:4px"></span></span>
    <span id="xb-time" class="row" style="gap:4px;margin-left:auto"><button class="btn ghost small" id="xb-prev" aria-label="Previous year">◀</button><b id="xb-year" class="xb-year">2021</b><button class="btn ghost small" id="xb-next" aria-label="Next year">▶</button><button class="btn small playbtn" id="xb-play">▶ Play</button></span>
  </div>
  <div id="ex-other" class="hidden"></div>
  <div id="ex-state-page">
    <section style="padding-top:4px">
      <div class="kicker" id="tlkicker"></div>
      <div class="card">
        <svg id="timeline" viewBox="0 0 1120 205" role="img" aria-label="Timeline 2010 to 2030 with permits and reform events"></svg>
        <div class="tl-ctl" style="margin:8px 0 0">
          <button class="btn playbtn" id="play">▶ Play</button>
          <label><input type="checkbox" id="from2010"> Start from 2010</label>
          <button class="btn ghost" id="jump">Jump to 2025 · last Census year</button>
          <button class="btn ghost" id="histbtn" aria-expanded="false">How well does this baseline forecast?</button>
        </div>
        <p class="foot" id="ex-originnote"></p>
        <div id="history" class="hidden"></div>
      </div>
      <h2 id="maptitle" style="margin-top:22px"></h2>
      <div class="grid cols">
        <div class="card" style="position:relative">
          <div class="row between">
            <div class="seg" role="group" aria-label="Map measure"><button aria-pressed="true" data-metric="permits">Total homes</button><button aria-pressed="false" data-metric="added">Added by the reform</button></div>
            <span class="foot" style="margin:0" id="mapnote"></span>
          </div>
          <svg id="azmap" viewBox="0 0 520 560" role="img" aria-label="State map: circles are cities sized by permits; counties shaded per 1,000 single-family homes"></svg>
          <div class="legend" id="maplegend"></div>
          <div class="tip" id="maptip"></div>
        </div>
        <div class="card ty" id="thisyear" aria-live="polite"></div>
      </div>
      <div class="card" id="countyinfo" style="margin-top:20px"></div>
    </section>
    <section>
      <div class="kicker">Propose a state law</div>
      <h2>Four reforms, each compared with current law</h2>
      <p class="dek" style="margin-bottom:12px">Pick one or more to compare. Each starts at the challenge's benchmark scenario; change what the law does and our estimates below the chart.</p>
      <div class="policies" id="policies"></div>
      <div class="note-add"><b>Why they aren't added together:</b> the reforms compete for the same lots, builders and lenders, and a fee cut also makes some ADUs pay off. Adding the estimates would count some homes twice. With two or more selected, the chart shows a rough <b>package bracket</b> instead.</div>
    </section>
    <section>
      <div class="grid cols">
        <div class="card">
          <div class="kicker" id="chartkicker"></div>
          <div id="headline"></div>
          <div class="context" id="context"></div>
          <div id="bracketbox"></div>
          <label class="row" style="font-size:13px;color:var(--ink-2);margin:8px 0" id="bracketctl"><input type="checkbox" id="bracket" checked> Show package bracket</label>
          <div class="seg small" role="group" aria-label="Chart measure" style="margin:4px 0 8px"><button aria-pressed="true" data-chart="added">Added homes</button><button aria-pressed="false" data-chart="total">Total homes</button></div>
          <div class="chartwrap"><svg id="chart" viewBox="0 0 720 340" role="img" aria-label="Homes added per year for each selected reform, with ranges"></svg><div class="tip" id="tip"></div></div>
          <div class="legend" id="chartlegend"></div>
        </div>
        <div class="grid" style="align-content:start">
          <div class="card"><div class="tabs" id="tabs"></div>
            <div class="slgroup"><h3>The proposed law</h3><p class="sub">What the state would enact. Starts at the challenge's scenario (<span id="scnid"></span>).</p><div class="sliders" id="lawsliders"></div><button class="btn ghost small" id="resetlaw" style="margin-top:12px">Reset to the challenge scenario</button></div>
            <div class="slgroup"><h3>Our estimates</h3><p class="sub">Uncertain numbers, within the ranges the evidence supports (D-119). The range on the chart runs from every estimate at its low end to its high end.</p><div class="sliders" id="estsliders"></div><button class="btn ghost small" id="resetest" style="margin-top:12px">Reset to our estimates</button></div>
          </div>
          <div class="limits"><b>What this can't tell you:</b> which lots get built on; effects beyond five years; the effect of a package of reforms (the bracket is rough, not an estimate); how many permitted homes are finished. Scenario results are illustrative until the engine computes them.</div>
        </div>
      </div>
    </section>
  </div>
</div>`;
  }

  // --- Values for places, counties and the state ---
  /** Homes the followed reform adds to place pl in forecast year index t: by newly covered single-family homes (ADU), else by its share of the county. */
  const placeAdded = (pl,t) => { const c=M.SUM[active].county[pl.county]; if(!c) return 0; const cAdded=c.per[t];
    if(active==="adu"){ const e=M.exposureADU(pl.county,M.params.adu.threshold); return (e>0 && M.covered(pl,M.params.adu.threshold)) ? cAdded*(pl.sf_homes||0)/e : 0; }
    const cb=M.baseLevel(pl.county); return cb>0 ? cAdded*M.placeBaseLevel(pl)/cb : 0; };
  /** A place's value in year y: Census permits before the forecast, then baseline plus added (or added only). */
  function placeYear(pl,y){ const added = y>=O ? placeAdded(pl,y-O) : 0; const total = y<O ? pl.permits[M.yi(y)] : M.placeBaselineYear(pl,y)+added; return metric==="added" ? added : total; }
  /** A county's value in year y, per 1,000 single-family homes. */
  function countyYear(c,y){ const C=st().counties[c]; const added = y>=O ? M.SUM[active].county[c].per[y-O] : 0; const total = y<O ? C.permits[M.yi(y)] : M.baselineYear(c,y)+added; return C.sf_homes ? (metric==="added"?added:total)/C.sf_homes*1000 : 0; }
  /** Blend a yearly value between whole years, so playback moves smoothly. */
  const blend = (f,y) => { const y0=Math.floor(y), y1=Math.min(END,y0+1), w=y-y0; return f(y0)*(1-w)+f(y1)*w; };
  const stateProjected = y => M.stateBaseline(y) + M.SUM[active].years[y-O].p50;
  function addedSoFar(y){ let s=0; for(let t=0;t<H;t++){ const yy=O+t; s+=M.SUM[active].years[t].p50*Math.max(0,Math.min(1,y-(yy-0.5))); } return s; }

  // --- State map ---
  let azmap, cpaths, circles, plabels, pulseG, RSCALE, CSCALE, EVENTS, centroid;
  /** Draw the state's map: counties, place circles, labels, and reform events placed on it. */
  function buildMap(){
    const D=st(), geo = topojson.feature(D.topology, D.topology.objects.counties);
    const proj = d3.geoMercator().fitSize([520,560], geo), path = d3.geoPath(proj);
    azmap = d3.select("#azmap"); azmap.selectAll("*").remove();
    const cid = f => String(f.id).slice(2);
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
  /** Tooltip text for a place in the current year. */
  function placeTip(p){ const y=Math.round(year), inF=y>=O, t=y-O;
    const actual = y<=LAST_HIST ? p.permits[M.yi(y)] : null, added = inF ? placeAdded(p,t) : 0;
    const cov = active==="adu" && M.covered(p,M.params.adu.threshold);
    return `<b>${esc(p.name)}</b>${p.population?` · ${fmt0(p.population)} people`:""}<br>${y}: `+
      (inF ? `${fmt0(r50(M.placeBaselineYear(p,y)+added))} homes (current law ${fmt0(r50(M.placeBaselineYear(p,y)))} + ${fmt0(r50(added))} added)` : `${fmt0(actual)} permits (Census)`)+
      (active==="adu" ? `<br>${p.uninc?(M.law().adu_unincorporated?"Unincorporated: ADUs already allowed by state law":"Unincorporated land"):M.alreadyCovered(p)?"ADUs already allowed by state law":cov?"Newly covered by the proposed law":"Not covered at this threshold"}` : ""); }
  /** Tooltip text for a county in the current year. */
  function countyTip(c){ const C=st().counties[c]; if(!C) return ""; const y=Math.round(year), inF=y>=O;
    const total = y<O ? C.permits[M.yi(y)] : M.baselineYear(c,y)+M.SUM[active].county[c].per[y-O];
    return `<b>${C.name} County</b><br>${y}: ${fmt0(r50(total))} homes${inF?" (forecast)":" (Census)"} · ${C.sf_homes?(total/C.sf_homes*1000).toFixed(1):"–"} per 1,000 single-family homes`+
      (inF ? `<br>Added by ${P[active].name}: +${fmt0(r50(M.SUM[active].county[c].per[y-O]))}` : "")+`<br><span style="opacity:.75">Click for county detail</span>`; }

  /** Set the circle and county colour scales from the largest value in the years shown. */
  function scales(){
    const yrs = metric==="added" ? M.fut() : d3.range(2010, END+1);
    const pmax = d3.max(M.PLACES, p=>d3.max(yrs, y=>placeYear(p,y))) || 1;
    RSCALE = d3.scaleSqrt([0,pmax],[0, metric==="added"?18:24]);
    const cmax = d3.max(M.COUNTY_IDS, c=>d3.max(yrs, y=>countyYear(c,y))) || 1;
    CSCALE = metric==="added" ? d3.scaleSequentialSqrt([0,cmax],t=>d3.interpolateOranges(0.08+0.55*t)) : d3.scaleSequentialSqrt([0,cmax],t=>d3.interpolateBlues(0.05+0.5*t));
  }
  const cid = f => String(f.id).slice(2);
  /** Redraw the map for the current year. */
  function drawMap(){
    cpaths.attr("fill",d=>st().counties[cid(d)] ? CSCALE(blend(y=>countyYear(cid(d),y),year)) : "var(--rule)").classed("sel",d=>cid(d)===selCounty);
    const proj = year>=O-0.5;
    circles.attr("r",p=>RSCALE(Math.max(0,blend(y=>placeYear(p,y),year)))).classed("added",metric==="added")
      .classed("covered",p=>metric!=="added" && active==="adu" && proj && M.covered(p,M.params.adu.threshold));
    const live = EVENTS.filter(e=>e.place && Math.abs(year-e.yf)<0.7);
    pulseG.selectAll("circle").data(live,e=>e.id).join("circle").attr("class","pulse").attr("cx",e=>e.place.xy[0]).attr("cy",e=>e.place.xy[1])
      .attr("r",e=>14+20*Math.abs(year-e.yf)).attr("opacity",e=>1-Math.abs(year-e.yf)/0.7);
    const y=Math.round(year), kind = y<O ? "Census" : `projected with ${P[active].name.toLowerCase().replace("adus","ADUs")}`;
    document.getElementById("maptitle").textContent = `${st().name}: ` + (metric==="added" ? `homes added by the reform, ${y}` : `homes permitted, ${y}`) + ` · ${kind}`;
  }
  function drawMapLegend(){
    const cm=CSCALE.domain()[1], pm=RSCALE.domain()[1];
    document.getElementById("maplegend").innerHTML =
      `<span>Circles: ${metric==="added"?"homes added":"permits"} per year by city (largest ${fmt0(pm)})</span>`+
      `<span>Counties: per 1,000 single-family homes</span><span style="width:120px;height:10px;border-radius:5px;background:linear-gradient(90deg,${CSCALE(0)},${CSCALE(cm/2)},${CSCALE(cm)})"></span>`+
      (active==="adu"&&metric!=="added" ? `<span><i style="border:2px solid var(--c-adu);border-radius:50%;background:none"></i>Newly covered city (forecast years)</span>` : "")+
      (EVENTS.some(e=>e.place) ? `<span><i style="border:2px solid var(--accent);border-radius:50%;background:none"></i>Local reform takes effect</span>` : "");
    document.getElementById("mapnote").textContent = metric==="added" ? `Blank until ${O}: the reform starts then.` : "Blue: all homes. Orange: added by the reform.";
  }

  // --- This-year panel ---
  /** The years the chosen baseline method looked at (D-116). */
  const window0 = () => O - st().baseline.method.years;
  const chapters = () => [{from:2010,to:window0()-0.5,name:"History",color:"--ch-hist",ink:"--muted"},{from:window0()-0.5,to:O-0.5,name:"Recent years",color:"--ch-base",ink:"--warn"},{from:O-0.5,to:END+0.5,name:"Forecast",color:"--ch-scen",ink:"--accent"}];
  const chapterOf = y => chapters().find(c=>y>=c.from && y<c.to) || chapters()[2];
  /** One line describing reform k's current settings. */
  function scenarioCaption(k){ const p=M.params[k];
    return k==="adu" ? `ADUs · cities over ${p.threshold<=0?"0 (every city and town)":fmt0(p.threshold)} · uptake ${p.uptake.toFixed(1)} · ${Math.round(p.ramp*100)}% in year one`
      : k==="mmh" ? `Middle housing · ${Math.round(p.eligible*100)}% of single-family lots · up to ${p.perlot} homes, ${p.stories} stories · uptake ${p.uptake.toFixed(1)}`
      : k==="parking" ? `Parking · ${Math.round(p.removed*100)}% of ${p.required} spaces removed · builders keep ${Math.round(p.kept*100)}% · supply response ${p.e.toFixed(2)}`
      : `Fee cut ${Math.round(p.cut*100)}% of $${fmt0(p.fee)} · supply response ${p.e.toFixed(2)}`; }
  function drawThisYear(){
    const D=st(), y=Math.round(year), ch=chapterOf(year), el=document.getElementById("thisyear");
    const evs = EVENTS.filter(e=>Math.floor(e.yf)===y);
    const inF = y>=O, actual = y<=LAST_HIST ? D.state_permits[M.yi(y)] : null;
    el.innerHTML = `<div class="kicker">This year</div><div class="yr">${y}</div>
      <span class="chap" style="background:var(${ch.color});color:var(${ch.ink})">${ch.name}</span>
      <dl>${inF ? `<dt>${esc(D.name)} homes, forecast</dt><dd>${fmt0(r50(stateProjected(y)))}</dd><dt>Current law alone</dt><dd>${fmt0(r50(M.stateBaseline(y)))}</dd><dt>Added by the reform</dt><dd>+${fmt0(r50(M.SUM[active].years[y-O].p50))}</dd>` : ""}
      ${actual!=null ? `<dt>${esc(D.name)} permits, Census</dt><dd>${fmt0(actual)}</dd>` : ""}</dl>
      <div class="kicker">Added so far</div><div class="counter">+${fmt0(r50(addedSoFar(year)))}</div>
      ${ch.name==="Recent years"?`<p class="foot">The baseline method looks at these ${D.baseline.method.years} years (${window0()}-${O-1}): ${D.baseline.method.method==="trend"?"their steady rate of growth or decline, continued":"their average, held steady"} (D-116).</p>`:""}
      ${evs.length?`<ul class="evlist">${evs.map(e=>`<li><b>${e.city||D.name}</b>: ${esc(e.id)}${e.verify?" <i>(to verify)</i>":""}</li>`).join("")}</ul>`:""}
      <div class="scen-cap">Playing: ${scenarioCaption(active)}</div>`;
  }

  // --- Timeline ---
  const TW=1120, TM={l:120,r:20}, tx=d3.scaleLinear([2010,2030.5],[TM.l,TW-TM.r]);
  const TL={};
  function buildTimeline(){
    const tl=d3.select("#timeline"); tl.selectAll("*").remove();
    TL.ch=tl.append("g");
    TL.lab=tl.append("text").attr("x",8).attr("y",58).attr("font-size",11);
    tl.append("text").attr("x",8).attr("y",133).attr("font-size",11).text("State law");
    tl.append("text").attr("x",8).attr("y",184).attr("font-size",11).text("Local reforms");
    tl.append("g").attr("transform","translate(0,105)").attr("class","axis").call(d3.axisBottom(tx).tickValues(d3.range(2010,2031,2)).tickFormat(d3.format("d")).tickSize(3));
    TL.band=tl.append("path").attr("fill","var(--data)").attr("opacity",.12);
    TL.hist=tl.append("path").attr("class","hist");
    TL.base=tl.append("path").attr("class","base"); TL.proj=tl.append("path").attr("fill","none").attr("stroke-width",2.2);
    TL.state=tl.append("g").attr("class","tl-track"); TL.local=tl.append("g").attr("class","tl-track");
    TL.key=tl.append("text").attr("x",tx(2010)+6).attr("y",157).attr("font-size",10);
    TL.line=tl.append("line").attr("class","playline").attr("y1",20).attr("y2",201).attr("pointer-events","none");
    TL.handle=tl.append("circle").attr("class","handle").attr("r",7).attr("cy",20);
    const drag=d3.drag().on("start drag",e=>{ stopPlay(); setYear(tx.invert(Math.max(TM.l,Math.min(TW-TM.r,e.x)))); });
    tl.append("rect").attr("x",TM.l).attr("width",TW-TM.l-TM.r).attr("y",0).attr("height",205).attr("fill","transparent").style("cursor","pointer").call(drag);
    TL.handle.call(drag); TL.handle.raise();
  }
  function drawTimeline(){
    const D=st(), [lo,hi]=M.stateBaseRange();
    TL.ty=d3.scaleLinear([0,Math.max(d3.max(D.state_permits), hi, d3.max(M.fut(),stateProjected))*1.08],[100,24]);
    TL.lab.text(`${D.name} permits`);
    const chs = chapters();
    const g=TL.ch.selectAll("g").data(chs).join(en=>{ const g=en.append("g"); g.append("rect"); g.append("text").attr("class","chapter-label"); return g; });
    g.select("rect").attr("x",d=>tx(Math.max(2010,d.from))).attr("width",d=>Math.max(0,tx(d.to)-tx(Math.max(2010,d.from)))).attr("y",0).attr("height",205).attr("fill",d=>`var(${d.color})`);
    g.select("text").attr("x",d=>tx(Math.max(2010,d.from))+6).attr("y",14).style("fill",d=>`var(${d.ink})`).text(d=>d.name);
    TL.hist.attr("d",d3.line()(M.YEARS.map(y=>[tx(y),TL.ty(D.state_permits[M.yi(y)])])));
    TL.band.attr("d",d3.area().x(d=>tx(d)).y0(TL.ty(lo)).y1(TL.ty(hi))(M.fut()));
    const start=[tx(O-1),TL.ty(D.state_permits[M.yi(O-1)])];
    TL.base.attr("d",d3.line()([start,...M.fut().map(y=>[tx(y),TL.ty(M.stateBaseline(y))])]));
    TL.proj.attr("stroke",`var(${P[active].color})`).attr("d",d3.line()([start,...M.fut().map(y=>[tx(y),TL.ty(stateProjected(y))])]));
    const evYear = d => { const t=new Date(d+"T00:00:00"); return t.getFullYear()+(t.getMonth()+t.getDate()/31)/12; };
    const stateEv = D.events.filter(e=>e.scope==="state").flatMap(e=>[{yf:evYear(e.date),label:`${e.id} in effect`}].concat(e.compliance?[{yf:evYear(e.compliance),label:`${e.id} compliance`}]:[]))
      .sort((a,b)=>a.yf-b.yf).map((d,i)=>({...d,n:i+1}));
    const sg=TL.state.selectAll("g.ev").data(stateEv).join(en=>{ const g=en.append("g").attr("class","ev"); g.append("circle"); g.append("text"); return g; });
    sg.select("circle").attr("cx",d=>tx(d.yf)).attr("cy",d=>d.n%2?122:136).attr("r",6.5).attr("fill","var(--ink-2)");
    sg.select("text").attr("x",d=>tx(d.yf)).attr("y",d=>(d.n%2?122:136)+3.5).attr("text-anchor","middle").attr("font-size",9).attr("font-weight",700).style("fill","var(--surface)").text(d=>d.n);
    TL.key.text(stateEv.length ? stateEv.map(d=>`${d.n} ${d.label}`).join("  ·  ") : `No statewide ADU or middle housing law in ${D.name} yet.`);
    const local = EVENTS.filter(e=>e.scope==="local"), inSel = e => !selCounty || (e.place && e.place.county===selCounty);
    const lg=TL.local.selectAll("g").data(local,e=>e.id).join(en=>{ const g=en.append("g"); g.append("path"); g.append("text"); return g; });
    lg.attr("opacity",e=>inSel(e)?1:0.3);
    lg.select("path").attr("d",e=>`M${tx(e.yf)},174 l5,6 l-5,6 l-5,-6z`).attr("fill",e=>e.verify?"var(--surface)":"var(--accent)").attr("stroke","var(--accent)").attr("stroke-width",1.5);
    lg.select("text").attr("x",e=>tx(e.yf)+7).attr("y",183).text(e=>`${e.city} ${String(e.date).slice(0,4)}${e.verify?" (verify)":""}`);
    document.getElementById("tlkicker").textContent = `${D.name} · permits over time, and the baseline under current law`;
    const m=D.baseline.method;
    document.getElementById("ex-originnote").innerHTML = `Census permits 2010-2025 (line); ${O}-${END} under current law (dashed), with its range (shaded, D-120). Method chosen by testing on history: ${m.method==="trend"?`the trend of the last ${m.years} years`:`the average of the last ${m.years} years`} (D-116). The coloured line adds the followed reform ${ILL}. Drag the playhead or click the timeline.`;
    movePlayhead();
  }
  const movePlayhead = () => { TL.line.attr("x1",tx(year)).attr("x2",tx(year)); TL.handle.attr("cx",tx(year)); };

  // --- History check (D-116, D-118, D-120) ---
  /** Draw the history check: each past five-year forecast against what was permitted, and the methods' scores. */
  function drawHistory(){
    const D=st(), B=D.baseline, el=document.getElementById("history");
    const best = B.backtest.reduce((a,b)=>b.typical_miss<a.typical_miss?b:a);
    el.innerHTML = `<div class="grid cols" style="margin-top:14px"><div><h3>Each forecast against what happened ${REAL}</h3><p class="sub">Standing in each year from 2009 to 2020, the chosen method forecast the next five years' total from the years before.</p><svg id="histchart" viewBox="0 0 520 240"></svg><div class="legend"><span><i style="background:var(--ink)"></i>Actual five-year total</span><span><i style="background:var(--data)"></i>Forecast</span></div></div>
      <div><h3>Which method forecast best</h3><p class="sub">Typical miss on ${fmt0(B.backtest[0].forecasts_scored)} county forecasts (lower is better); the best leads (D-116).</p>
      <div class="tablewrap"><table><thead><tr><th>Method</th><th class="n">Typical miss</th></tr></thead><tbody>${B.backtest.map(r=>`<tr${r===best?' style="font-weight:700"':""}><td>${r.method==="trend"?"Trend":"Average"}, last ${r.years} years${r===best?" ✓":""}</td><td class="n">${r.typical_miss.toFixed(2)}</td></tr>`).join("")}</tbody></table></div>
      <p class="foot">It misses turning points: ${D.abbr==="AZ"?"too low after the 2010-2012 recovery and too high from 2020":"too low through the 2016-2020 rise"}. See notebook 01 and the Evidence tab.</p></div></div>`;
    const svg=d3.select("#histchart"), x=d3.scaleBand(B.checks.map(c=>c.origin),[44,510]).padding(0.25), y=d3.scaleLinear([0,d3.max(B.checks,c=>Math.max(c.actual,c.forecast))*1.1],[210,10]).nice();
    svg.append("g").attr("class","axis").attr("transform","translate(0,210)").call(d3.axisBottom(x).tickValues(B.checks.map(c=>c.origin).filter((o,i)=>i%2===0)));
    svg.append("g").attr("class","axis").attr("transform","translate(44,0)").call(d3.axisLeft(y).ticks(4).tickFormat(d3.format("~s")));
    svg.append("g").selectAll("rect").data(B.checks).join("rect").attr("x",c=>x(c.origin)).attr("width",x.bandwidth()).attr("y",c=>y(c.actual)).attr("height",c=>210-y(c.actual)).attr("fill","var(--ink)").attr("opacity",.75)
      .append("title").text(c=>`From ${c.origin}: forecast ${fmt0(c.forecast)}, actual ${fmt0(c.actual)}`);
    svg.append("g").selectAll("line").data(B.checks).join("line").attr("x1",c=>x(c.origin)-3).attr("x2",c=>x(c.origin)+x.bandwidth()+3).attr("y1",c=>y(c.forecast)).attr("y2",c=>y(c.forecast)).attr("stroke","var(--data)").attr("stroke-width",3);
  }

  // --- County detail ---
  function toggleCounty(id){ if(!st().counties[id]) return; selCounty = selCounty===id ? null : id; cpaths.filter(d=>cid(d)===selCounty).raise(); circles.raise(); plabels.raise(); drawMap(); drawCountyInfo(); drawTimeline(); }
  function drawCountyInfo(){
    const D=st(), el=document.getElementById("countyinfo"), S=M.SUM[active], yrs=`${O}-${END}`;
    if(!selCounty){
      const rows = M.COUNTY_IDS.map(c=>[c,S.county[c].mid]).sort((a,b)=>b[1]-a[1]);
      el.innerHTML = `<h3>All counties</h3><p class="sub">${P[active].long}: homes added ${yrs} ${ILL}. Click a county on the map for detail.</p><div class="tablewrap"><table><thead><tr><th>County</th><th class="n">Current law / yr</th><th class="n">Added, 5 yrs</th><th class="n">Range</th></tr></thead><tbody>${rows.map(([c,v])=>`<tr><td>${D.counties[c].name}</td><td class="n">${fmt0(M.baseLevel(c))}</td><td class="n">+${fmt0(r50(v))}</td><td class="n">${fmt0(r50(S.county[c].lo))} to ${fmt0(r50(S.county[c].hi))}</td></tr>`).join("")}</tbody></table></div>`+
        (D.balance_of_state.some(v=>v>0) ? `<p class="foot">Some counties do not report to the Census; their permits are in its "balance of state" estimate, included in the statewide figures but not in this table.</p>` : "");
      return;
    }
    const C0=D.counties[selCounty], s=S.county[selCounty];
    const places = M.PLACES.filter(p=>p.county===selCounty).map(p=>[p, d3.sum(d3.range(H),t=>placeAdded(p,t))]).sort((a,b)=>b[1]-a[1]).slice(0,8);
    el.innerHTML = `<div class="kicker">County detail</div><h3 style="font-size:24px">${C0.name} County</h3>
      <p class="sub">${fmt0(C0.sf_homes)} single-family homes · median home value ${C0.median_value?"$"+fmt0(C0.median_value):"–"} · current law ${fmt0(M.baseLevel(selCounty))} homes a year</p>
      <p>${P[active].long}: <b>+${fmt0(r50(s.mid))}</b> homes ${yrs} (range ${fmt0(r50(s.lo))} to ${fmt0(r50(s.hi))}) <button class="explain" data-k="${active}">Explain</button>
      ${D.typical_homes[selCounty] ? ` <a class="btn ghost small" href="#project/${D.fips}/${selCounty}">Typical project, line by line</a>` : ""}</p>
      <div class="tablewrap"><table><thead><tr><th>Place</th><th class="n">Permits 2025</th><th class="n">Added, 5 yrs</th></tr></thead><tbody>${places.map(([p,a])=>`<tr><td>${esc(p.name)}${active==="adu"&&M.covered(p,M.params.adu.threshold)?" <span style='color:var(--c-adu)'>●</span>":""}</td><td class="n">${fmt0(p.permits[15])}</td><td class="n">${a>0?"+"+fmt0(r50(a)):"—"}</td></tr>`).join("")}</tbody></table></div>
      <button class="btn ghost" id="allc" style="margin-top:10px">All counties</button>`;
    document.getElementById("allc").onclick=()=>toggleCounty(selCounty);
    el.querySelector(".explain").onclick=()=>EXPLAIN.open(active);
  }

  // --- Reform cards, chart and headline ---
  function drawChips(){
    const el=document.getElementById("xb-chips"); if(!el) return;
    el.innerHTML = PKEYS.map(k=>`<button class="chip ${k===active?"on":""} ${selected.includes(k)?"sel":""}" style="--pc:var(${P[k].color})" data-chip="${k}" aria-pressed="${k===active}" title="${selected.includes(k)?"Shown":"Not shown"} on the chart; click to follow this reform">${P[k].name}</button>`).join("");
    el.querySelectorAll("[data-chip]").forEach(b=>b.onclick=()=>{ const k=b.dataset.chip; if(!selected.includes(k)) selected=PKEYS.filter(x=>selected.includes(x)||x===k); active=k; buildSliders(); refresh(true); });
  }
  function drawCards(){
    document.getElementById("policies").innerHTML = PKEYS.map(k=>{ const p=P[k], t=M.SUM[k].total, on=selected.includes(k);
      return `<button class="policy" style="--pc:var(${p.color})" aria-pressed="${on}" data-p="${k}"><span class="tick">${on?"✓":""}</span><div class="pn">${p.long}</div><div class="pd">${p.desc} <span class="scn">${p.scn}</span></div><div class="pv">+${fmt0(r50(t.p50))}</div><div class="pr">homes added ${O}-${END} · range ${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))}</div></button>`; }).join("");
    document.querySelectorAll(".policy").forEach(b=>b.onclick=()=>{
      const k=b.dataset.p;
      if(selected.includes(k)){ if(selected.length>1){ selected=selected.filter(x=>x!==k); if(active===k) active=selected[0]; } }
      else { selected=[...selected,k]; active=k; }
      selected=PKEYS.filter(x=>selected.includes(x)); buildSliders(); refresh(true);
    });
  }
  const W=720, Hh=340, Mg={t:18,r:20,b:30,l:62}; let CH, x, chartMode="added";
  function buildChart(){
    const chart=d3.select("#chart"); chart.selectAll("*").remove();
    CH={chart, grid:chart.append("g"), xAxis:chart.append("g").attr("class","axis").attr("transform",`translate(0,${Hh-Mg.b})`), yAxis:chart.append("g").attr("class","axis").attr("transform",`translate(${Mg.l},0)`),
      base:chart.append("g"), bracket:chart.append("path"), bands:chart.append("g"), meds:chart.append("g"), zero:chart.append("line").attr("class","base"),
      mark:chart.append("line").attr("stroke","var(--ink)").attr("opacity",.35).attr("y1",Mg.t).attr("y2",Hh-Mg.b), overlay:chart.append("g"), top:null, key:null};
    chart.append("defs").append("pattern").attr("id","hatch").attr("patternUnits","userSpaceOnUse").attr("width",7).attr("height",7).attr("patternTransform","rotate(45)")
      .append("line").attr("x1",0).attr("y1",0).attr("x2",0).attr("y2",7).attr("stroke","var(--ink-2)").attr("stroke-width",1.4).attr("opacity",.45);
  }
  const bracketYears = () => d3.range(H).map(t=>({lo:d3.max(selected,k=>M.SUM[k].years[t].p50), hi:d3.sum(selected,k=>M.SUM[k].years[t].p50)}));
  /** Redraw the chart: added homes (each reform's middle line and range, the bracket), or total homes (current law with its range, plus each reform). */
  function updateChart(animate){
    const total = chartMode==="total", add = t => total ? M.stateBaseline(O+t) : 0;
    const key=selected.join(",")+"|"+showBracket+"|"+chartMode+"|"+fips, keyChanged=key!==CH.key; CH.key=key;
    x=d3.scaleLinear([O-1.4,END+0.3],[Mg.l,W-Mg.r]);
    CH.xAxis.call(d3.axisBottom(x).tickValues(d3.range(O-1,END+1)).tickFormat(d3.format("d")));
    const brk = !total && selected.length>1 && showBracket, [blo,bhi]=M.stateBaseRange();
    const need = total ? Math.max(bhi, d3.max(selected,k=>d3.max(M.SUM[k].years,(d,t)=>d.p90+add(t)))) : d3.max([d3.max(selected,k=>d3.max(M.SUM[k].years,d=>d.p90)), brk?d3.max(bracketYears(),d=>d.hi):0]);
    let rescale=false;
    if(keyChanged||CH.top===null){ CH.top=Math.max(total?1000:300,need*1.2); rescale=true; }
    else if(need>CH.top*0.97){ CH.top=need*1.4; rescale=true; }
    else if(need<CH.top*0.3 && CH.top>300){ CH.top=Math.max(300,need*1.3); rescale=true; }
    const y=d3.scaleLinear([0,CH.top],[Hh-Mg.b,Mg.t]).nice();
    const T=s=>(animate||rescale)?s.transition().duration(animate?420:250).ease(d3.easeCubicOut):s.interrupt();
    T(CH.yAxis).call(d3.axisLeft(y).ticks(5).tickFormat(d3.format(",")));
    CH.grid.selectAll("line").data(y.ticks(5)).join("line").attr("class","gridline").attr("x1",Mg.l).attr("x2",W-Mg.r); T(CH.grid.selectAll("line")).attr("y1",y).attr("y2",y);
    CH.zero.attr("x1",x(O-1)).attr("x2",x(END+0.3)).attr("y1",y(0)).attr("y2",y(0));
    const last = st().state_permits[M.yi(O-1)];
    const pts = k => [[O-1,{p10:total?last:0,p50:total?last:0,p90:total?last:0}],...M.fut().map((yy,i)=>[yy,{p10:M.SUM[k].years[i].p10+add(i),p50:M.SUM[k].years[i].p50+add(i),p90:M.SUM[k].years[i].p90+add(i)}])];
    const area=(lo,hi)=>d3.area().x(d=>x(d[0])).y0(d=>y(d[1][lo])).y1(d=>y(d[1][hi]));
    CH.base.selectAll("*").remove();
    if(total){ CH.base.append("path").attr("fill","var(--data)").attr("opacity",.10).attr("d",d3.area().x(d=>x(d)).y0(y(blo)).y1(y(bhi))(M.fut()));
      CH.base.append("path").attr("class","base").attr("d",d3.line()([[x(O-1),y(last)],...M.fut().map(yy=>[x(yy),y(M.stateBaseline(yy))])])); }
    T(CH.bands.selectAll("path").data(selected,k=>k).join("path").attr("fill",k=>`var(${P[k].color})`).attr("opacity",k=>k===active?0.22:0.13)).attr("d",k=>area("p10","p90")(pts(k)));
    T(CH.meds.selectAll("path").data(selected,k=>k).join("path").attr("fill","none").attr("stroke",k=>`var(${P[k].color})`).attr("stroke-width",k=>k===active?2.8:2)).attr("d",k=>d3.line().x(d=>x(d[0])).y(d=>y(d[1].p50))(pts(k)));
    const b=[[O-1,{lo:0,hi:0}],...M.fut().map((yy,i)=>[yy,bracketYears()[i]])];
    CH.bracket.attr("fill","url(#hatch)").attr("stroke","var(--ink-2)").attr("stroke-dasharray","3 3").attr("stroke-width",1).attr("display",brk?null:"none");
    if(brk) T(CH.bracket).attr("d",d3.area().x(d=>x(d[0])).y0(d=>y(d[1].lo)).y1(d=>y(d[1].hi))(b));
    moveChartMark();
    if(keyChanged) buildOverlay();
    document.getElementById("chartkicker").textContent = `${total?"Total homes":"Homes added"}, ${st().name}, ${O}-${END}`;
    document.getElementById("chartlegend").innerHTML = (total?`<span><i style="border-top:2px dashed var(--ink-2);height:0;border-radius:0"></i>Current law, with its range</span>`:"")+selected.map(k=>`<span><i style="background:var(${P[k].color})"></i>${P[k].name}${total?" added":""}</span>`).join("")+
      `<span><i style="background:var(--rule)"></i>Shaded: range across our estimates</span>`+(brk?`<span><i style="border:1px dashed var(--ink-2)"></i>Package bracket</span>`:"");
  }
  const moveChartMark = () => CH.mark.attr("display",year>=O-1.4?null:"none").attr("x1",x(year)).attr("x2",x(year));
  function buildOverlay(){
    const tip=document.getElementById("tip");
    CH.overlay.selectAll("rect").data(d3.range(O-1,END+1)).join("rect").attr("x",d=>x(d-0.5)).attr("width",d=>x(d+0.5)-x(d-0.5)).attr("y",Mg.t).attr("height",Hh-Mg.t-Mg.b).attr("fill","transparent").style("cursor","pointer")
      .on("click",(e,d)=>{ stopPlay(); setYear(d); })
      .on("mousemove",(e,d)=>{ const t=d-O; let s;
        if(t<0) s=`${d}: no reform yet`;
        else { s=`${d}: `+(chartMode==="total"?`current law ${fmt0(r50(M.stateBaseline(d)))} · `:"")+selected.map(k=>`${P[k].name} +${fmt0(r50(M.SUM[k].years[t].p50))}`).join(" · "); if(chartMode!=="total"&&selected.length>1&&showBracket){ const bb=bracketYears()[t]; s+=` · package ${fmt0(r50(bb.lo))} to ${fmt0(r50(bb.hi))}`; } }
        tip.textContent=s; const r=CH.chart.node().getBoundingClientRect(); tip.style.left=Math.min(e.clientX-r.left+12, r.width-260)+"px"; tip.style.top=(e.clientY-r.top-10)+"px"; tip.style.opacity=1; })
      .on("mouseleave",()=>tip.style.opacity=0);
  }
  function drawHeadline(){
    const base=M.stateBaseLevel(), [lo,hi]=M.stateBaseRange();
    document.getElementById("headline").innerHTML = selected.map(k=>{ const t=M.SUM[k].total; return `<div class="hl-row"><div class="hl-num" style="color:var(${P[k].color})">+${fmt0(r50(t.p50))}</div><div class="hl-txt"><b>${P[k].long}</b> · range ${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))} <button class="explain" data-k="${k}">Explain</button></div></div>`; }).join("");
    document.querySelectorAll("#headline .explain").forEach(b=>b.onclick=()=>EXPLAIN.open(b.dataset.k));
    const a=M.SUM[active].total.p50/5;
    document.getElementById("context").innerHTML = `Under current law ${esc(st().name)} permits about <b>${fmt0(r50(base))}</b> homes a year in ${O}-${END} (range ${fmt0(r50(lo))} to ${fmt0(r50(hi))}, ${REAL}). ${P[active].long} adds about <b>${fmt0(r50(a))}</b> a year (<b>+${(a/base*100).toFixed(1)}%</b>) ${ILL}.`;
    const brk=selected.length>1 && showBracket && chartMode!=="total", bb=document.getElementById("bracketbox");
    document.getElementById("bracketctl").classList.toggle("hidden", selected.length<2 || chartMode==="total");
    if(brk){ const l=d3.max(selected,k=>M.SUM[k].total.p50), h=d3.sum(selected,k=>M.SUM[k].total.p50);
      bb.innerHTML = `<div class="bracket-box"><b>Package bracket (rough, not an estimate):</b> a package of these ${selected.length} reforms would likely add somewhere between <b>${fmt0(r50(l))}</b> (the largest single reform) and <b>${fmt0(r50(h))}</b> (their sum, which ignores competition between them) over ${O}-${END}.</div>`; }
    else bb.innerHTML="";
  }

  // --- Dials: the proposed law, and our estimates ---
  const BADGE={obs:["Observed","b-obs"],est:["Estimated","b-est"],ass:["Assumed","b-ass"]};
  function showVal(s,v){ if(s.unit==="pct") return Math.round(v*100)+"%"; if(s.unit==="usd") return "$"+fmt0(v); if(s.unit==="pop") return v<=0?"every city and town":fmt0(v); if(s.unit==="n") return String(v); if(s.unit==="x1") return v.toFixed(1); return v.toFixed(2); }
  /** One slider's HTML: its label, badge, value, the range and any warning. */
  const slider = (s,v,law) => `<div class="sl${s.inert?" inert":""}"><label for="s-${s.k}"><span>${s.label}${law?"":`<span class="badge ${BADGE[s.badge][1]}">${BADGE[s.badge][0]}</span>`}</span><span class="val" id="v-${s.k}">${showVal(s,v)}</span></label>
      <input type="range" id="s-${s.k}" min="${s.min}" max="${s.max}" step="${s.step}" value="${v}"><div class="note"><span>${s.note[0]}</span><span>${s.note[1]}</span></div>${s.inert?`<div class="warnnote">Not wired yet: which sizes pay for themselves on each county's land comes from the pro forma (build step 3).</div>`:""}${s.warn?`<div class="warnnote">${s.warn}</div>`:""}</div>`;
  function lawNote(){
    if(active==="adu"){ const L=M.law();
      return L.adu_cities_over!=null ? `<p class="foot">Current law already allows ADUs in ${esc(st().name)}'s cities over ${fmt0(L.adu_cities_over)}${L.adu_unincorporated?" and on unincorporated land":""}, so the proposed law adds only the remaining cities and towns.</p>` : `<p class="foot">${esc(st().name)} has no statewide ADU law, so every single-family lot is new.</p>`; }
    if(active==="mmh" && st().abbr==="AZ") return `<p class="foot">Arizona's HB 2721 already allows middle housing within a mile of downtown in its largest cities; that small share is not yet subtracted.</p>`;
    return "";
  }
  function buildSliders(){
    document.getElementById("tabs").innerHTML = selected.map(k=>`<button style="--pc:var(${P[k].color})" aria-pressed="${k===active}" data-t="${k}">${P[k].name}</button>`).join("");
    document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>{ active=b.dataset.t; buildSliders(); refresh(true); });
    document.getElementById("scnid").textContent = P[active].scn;
    for(const g of ["law","est"]){
      const box=document.getElementById(g+"sliders"); box.style.setProperty("--pc",`var(${P[active].color})`);
      box.innerHTML = P[active][g].map(s=>slider(s, M.params[active][s.k], g==="law")).join("") + (g==="law" ? lawNote() : "");
      P[active][g].forEach(s=>{ const inp=document.getElementById("s-"+s.k);
        inp.addEventListener("input",()=>{ M.params[active][s.k]=+inp.value; document.getElementById("v-"+s.k).textContent=showVal(s,+inp.value); schedule(); }); });
    }
  }
  let pending=false;
  function schedule(){ if(pending) return; pending=true; requestAnimationFrame(()=>{ pending=false; M.recompute(active); refresh(false); }); }

  // --- Refresh, year and playback ---
  function refresh(animate){ drawChips(); scales(); drawMapLegend(); drawMap(); drawThisYear(); drawTimeline(); drawCountyInfo(); drawCards(); updateChart(animate); drawHeadline(); }
  let lastShown=null;
  function setYear(v){ year=Math.max(2010,Math.min(END,v)); drawMap(); movePlayhead(); moveChartMark(); hideTip();
    const yb=document.getElementById("xb-year"); if(yb) yb.textContent=Math.round(year);
    const r=Math.round(year); if(r!==lastShown){ lastShown=r; drawThisYear(); } else { const c=document.querySelector(".ty .counter"); if(c) c.textContent="+"+fmt0(r50(addedSoFar(year))); } }
  let raf=null;
  const speed = y => y<window0()-0.5 ? 3.0 : y<O-0.5 ? 1.2 : 0.75;
  function stopPlay(){ if(raf){ cancelAnimationFrame(raf); raf=null; } document.querySelectorAll(".playbtn").forEach(b=>b.textContent="▶ Play"); }
  function playStart(){ return document.getElementById("from2010").checked ? 2010 : window0(); }

  // --- Other states: baseline available, no state pack yet ---
  function renderOther(f){
    const el=document.getElementById("ex-other"), name=nameOf(f);
    el.innerHTML = `<section style="padding-top:4px"><div class="kicker">${esc(name)} · no state pack yet</div>
      <h2>${esc(name)}'s baseline can be built from national data; its scenario cards need a state pack</h2>
      <p class="dek">The baseline method runs for every state from the Census county files (D-121, D-122): the methods are tested on its own history and the best one projects five years ahead. The scenario cards also need the state's current housing laws, its counties' homes and values, and its cities' populations, which a state pack provides.</p>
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
    document.getElementById("ex-uslegend").innerHTML = `<span><i style="background:var(--accent)"></i>State pack ready: baseline and scenario cards</span><span><i style="background:var(--role-none)"></i>Baseline from national data; state pack not built yet</span>`;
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
      (ready ? `<p>${D.abbr==="AZ"?"The worked example: current law includes HB 2720 (ADUs in cities over 75,000), HB 2721 (middle housing near downtowns) and HB 2928 (ADUs on county land).":"The thin-data demonstration: national data only, and no statewide ADU or middle housing law yet (D-122)."}</p>
        <p class="sub">Under current law about ${fmt0(r50(d3.sum(Object.values(D.baseline.types),t=>t.central)))} homes a year in ${O}-${END}.</p><button class="btn" data-scroll-xbar>See ${esc(D.name)} ↓</button>`
      : `<p>The baseline method runs here from national data; the scenario cards need a state pack.</p>`);
  }
  document.addEventListener("click",e=>{ if(e.target.closest("[data-scroll-xbar]")) document.getElementById("xbar").scrollIntoView({behavior:"smooth"}); });

  // --- Wiring ---
  function build(){
    shell(); buildUSMap(); buildChart(); buildTimeline();
    document.getElementById("ex-state").onchange=e=>{ collapsed=true; location.hash = "policy/"+e.target.value; };
    const togglePlay=()=>{
      if(raf){ stopPlay(); return; }
      if(year>=END || year<2010.01 || year<playStart()) setYear(playStart());
      document.querySelectorAll(".playbtn").forEach(b=>b.textContent="❚❚ Pause"); let last=null;
      const step=ts=>{ if(last!==null) setYear(year+(ts-last)/1000*speed(year)); last=ts; if(year>=END){ stopPlay(); return; } raf=requestAnimationFrame(step); };
      raf=requestAnimationFrame(step);
    };
    document.querySelectorAll(".playbtn").forEach(b=>b.onclick=togglePlay);
    document.getElementById("xb-prev").onclick=()=>{ stopPlay(); setYear(Math.ceil(year-0.001)-1); };
    document.getElementById("xb-next").onclick=()=>{ stopPlay(); setYear(Math.floor(year+0.001)+1); };
    document.getElementById("from2010").onchange=()=>{ stopPlay(); setYear(playStart()); };
    document.getElementById("jump").onclick=()=>{ stopPlay(); setYear(2025); };
    document.getElementById("histbtn").onclick=e=>{ const h=document.getElementById("history"), open=h.classList.toggle("hidden")===false; e.target.setAttribute("aria-expanded",open); if(open) drawHistory(); };
    document.querySelectorAll("#tab-policy [data-metric]").forEach(b=>b.onclick=()=>{ metric=b.dataset.metric; document.querySelectorAll("#tab-policy [data-metric]").forEach(x=>x.setAttribute("aria-pressed",x===b)); scales(); drawMapLegend(); drawMap(); });
    document.querySelectorAll("#tab-policy [data-chart]").forEach(b=>b.onclick=()=>{ chartMode=b.dataset.chart; document.querySelectorAll("#tab-policy [data-chart]").forEach(x=>x.setAttribute("aria-pressed",x===b)); refresh(true); });
    document.getElementById("bracket").onchange=e=>{ showBracket=e.target.checked; refresh(true); };
    document.getElementById("resetlaw").onclick=()=>{ M.resetPolicy(active,"law"); buildSliders(); M.recompute(active); refresh(true); };
    document.getElementById("resetest").onclick=()=>{ M.resetPolicy(active,"est"); buildSliders(); M.recompute(active); refresh(true); };
    built=true;
  }
  /** Load state f into every part of the page. */
  function loadState(f){
    fips=f; M.setState(f); selCounty=null; buildMap(); buildSliders(); refresh(false); setYear(window0());
    if(!document.getElementById("history").classList.contains("hidden")) drawHistory();
  }
  function show(f){
    drawStateInfo(f); drawStrip(f); setCollapsed();
    const ready = READY.has(f);
    document.getElementById("ex-state").value = f;
    document.getElementById("ex-state-page").classList.toggle("hidden", !ready);
    ["xb-reforms","xb-time"].forEach(id=>document.getElementById(id).classList.toggle("hidden", !ready));
    document.getElementById("ex-other").classList.toggle("hidden", ready);
    if(!ready){ stopPlay(); renderOther(f); return; }
    if(f!==fips || !cpaths) loadState(f);
  }
  RENDER.policy = build;
  RENDER.policy_sub = sub => { const f = sub && /^\d\d$/.test(sub) && +sub<60 ? sub : SITE.states[0]; show(f); };
  return { refresh: ()=>built && refresh(false), selected: ()=>selected, active: ()=>active, stopPlay };
})();
