"use strict";
/** @file Draw the Explore tab: choose a state, then follow Arizona's permits and each reform's added homes over time.

   This is where a reader explores the forecasts: pick a state on the national map; for Arizona, play
   the years from 2010 to the end of the forecast and watch building permits rise and fall by county
   and city, see when reforms such as HB 2720 (Arizona's 2024 law on accessory dwelling units, or
   ADUs: small second homes on a lot) took effect, compare the three reforms, and move the sliders
   to test each assumption. Why it matters: it is the dashboard's main tool, turning the model's
   numbers into something a legislator can question.
   v3's dashboard, driven by a state pack and a forecast start year (A6 §1-2): a national map and state bar,
   then for Arizona a timeline, a county and city map, reform cards, a chart and assumption sliders.
   Numbers come from MODEL (model.js); the router in core.js calls RENDER.explore and RENDER.explore_sub. */
const EXPLORE = (function(){
  // --- Settings and page state ---
  // What the reader has chosen (state, reforms, year, county) lives here, so every view draws the same choice.
  const M = MODEL, D = M.D, YEARS = M.YEARS, LAST_HIST = 2025, H = M.H, P = M.POLICIES, PKEYS = M.PKEYS;
  // built: the tab has been drawn; packId: the state shown.
  let built=false, packId="04";
  // Every state (FIPS codes below 60, so no territories), sorted by name, for the state menu.
  const US_LIST = topojson.feature(window.US_STATES, window.US_STATES.objects.states).features.filter(f=>+f.id<60)
    .map(f=>({fips:f.id, name:f.properties.name})).sort((a,b)=>a.name.localeCompare(b.name));
  /** A state's name from its FIPS code (the code itself if unknown). */
  const nameOf = f => (STATES[f]||[])[0] || (US_LIST.find(s=>s.fips===f)||{name:f}).name;
  // Reforms on the chart, the one being followed, the map measure, the year shown, the chosen county, bracket on or off.
  let selected=["adu"], active="adu", metric="permits", year=2021, selCounty=null, showBracket=true;
  /** O: the forecast start year; END: the last forecast year. */
  const O = () => M.S.origin, END = () => O()+H-1;

  // --- Layout ---
  // The page's HTML is written once; the functions below fill and redraw its parts.
  /** Write the Explore tab's page structure (state bar, map, timeline, cards, chart, sliders). */
  function shell(){
    const stateOpts = US_LIST.map(s=>`<option value="${s.fips}">${s.name}${PACKS[s.fips]?(PACKS[s.fips].ready?" · ready":" · stub pack"):STATES[s.fips]?" · not set up":""}</option>`).join("");
    document.getElementById("tab-explore").innerHTML = `
<div class="wrap" style="padding-top:22px">
  <section style="padding:6px 0 18px" id="ex-national">
   <div id="ex-natstrip" class="hidden"></div>
   <div id="ex-natfull">
    <div class="kicker">Choose a state</div>
    <h2>Where the evidence comes from, and where it predicts</h2>
    <div class="grid cols">
      <div class="card"><svg id="ex-usmap" viewBox="0 0 975 610" role="img" aria-label="United States map colored by each state's role; click a state to explore it"></svg><div class="legend" id="ex-uslegend"></div></div>
      <div class="card" id="ex-stateinfo" aria-live="polite"></div>
    </div>
   </div>
  </section>
  <div class="xbar" id="xbar">
    <label class="xb-l">State <select id="ex-state">${stateOpts}</select></label>
    <span id="ex-origin-wrap" class="row" style="gap:6px"><span class="xb-l">Forecast from</span><span class="seg small" id="ex-origin"></span></span>
    <span id="xb-reforms" class="row" style="gap:6px"><span class="xb-l">Reform</span><span id="xb-chips" class="row" style="gap:4px"></span></span>
    <span id="xb-time" class="row" style="gap:4px;margin-left:auto"><button class="btn ghost small" id="xb-prev" aria-label="Previous year">◀</button><b id="xb-year" class="xb-year">2021</b><button class="btn ghost small" id="xb-next" aria-label="Next year">▶</button><button class="btn small playbtn" id="xb-play">▶ Play</button></span>
  </div>
  <div id="ex-other" class="hidden"></div>
  <div id="ex-az">
    <section style="padding-top:4px">
      <div class="kicker">Arizona · cities and counties over time</div>
      <div class="card">
        <svg id="timeline" viewBox="0 0 1120 205" role="img" aria-label="Timeline 2010 to 2030 with chapters, Arizona permits and reform events"></svg>
        <div class="tl-ctl" style="margin:8px 0 0">
          <button class="btn playbtn" id="play">▶ Play</button>
          <label><input type="checkbox" id="from2010"> Start from 2010</label>
          <button class="btn ghost" id="jump">Jump to 2025 · last Census year</button>
          <span class="seg" role="group" aria-label="Baseline"><button aria-pressed="true" data-base="avg">Baseline: 5-year average</button><button aria-pressed="false" data-base="last">Last year only</button></span>
        </div>
        <p class="foot" id="ex-originnote"></p>
      </div>
      <h2 id="maptitle" style="margin-top:22px"></h2>
      <div class="grid cols">
        <div class="card" style="position:relative">
          <div class="row between">
            <div class="seg" role="group" aria-label="Map measure"><button aria-pressed="true" data-metric="permits">Permits</button><button aria-pressed="false" data-metric="added">Added by the reform</button></div>
            <span class="foot" style="margin:0" id="mapnote"></span>
          </div>
          <svg id="azmap" viewBox="0 0 520 560" role="img" aria-label="Arizona map: circles are cities sized by permits; counties shaded by permits per 1,000 homes"></svg>
          <div class="legend" id="maplegend"></div>
          <div class="tip" id="maptip"></div>
        </div>
        <div class="card ty" id="thisyear" aria-live="polite"></div>
      </div>
      <div class="card" id="countyinfo" style="margin-top:20px"></div>
    </section>
    <section>
      <div class="kicker">Choose reforms to compare</div>
      <h2>Three reforms, each compared with current law</h2>
      <p class="dek" style="margin-bottom:12px">Select up to all three to compare them. The map and timeline follow the reform whose assumptions you're adjusting.</p>
      <div class="policies" id="policies"></div>
      <div class="note-add"><b>Why they aren't added together:</b> the reforms compete for the same lots, builders and lenders, and a fee cut also makes some ADUs pay off. Adding the estimates would count some homes twice. With two or more selected, the chart can show a rough <b>package bracket</b> instead.</div>
    </section>
    <section>
      <div class="grid cols">
        <div class="card">
          <div class="kicker" id="chartkicker"></div>
          <div id="headline"></div>
          <div class="context" id="context"></div>
          <div id="bracketbox"></div>
          <label class="row" style="font-size:13px;color:var(--ink-2);margin:8px 0" id="bracketctl"><input type="checkbox" id="bracket" checked> Show package bracket</label>
          <div class="chartwrap"><svg id="chart" viewBox="0 0 720 340" role="img" aria-label="Added permits per year for each selected reform, with ranges"></svg><div class="tip" id="tip"></div></div>
          <div class="legend" id="chartlegend"></div>
        </div>
        <div class="grid" style="align-content:start">
          <div class="card"><h3>Adjust the assumptions</h3><p class="sub">Continuous sliders, within ranges the evidence supports</p><div class="tabs" id="tabs"></div><div class="sliders" id="sliders"></div><button class="btn ghost" id="reset" style="margin-top:14px">Reset to our estimate</button></div>
          <div class="limits"><b>What this can't tell you:</b> which lots get built on; effects beyond five years; the effect of a package of reforms (the bracket is rough, not an estimate); how many permitted homes are finished.</div>
        </div>
      </div>
    </section>
  </div>
</div>`;
  }

  // --- Values for places, counties and the state ---
  // The numbers the map, timeline and panels show: Census permits for past years, then the forecast
  // (baseline plus the followed reform) for the five forecast years.
  /**
   * Permits the followed reform adds to one place in one forecast year: its county's added permits, shared by covered homes (ADU) or by baseline (others).
   * @param {Object} pl - A place from AZ_DATA.places.
   * @param {number} t - The forecast year's index, 0 for the start year.
   * @returns {number}
   */
  const placeAdded = (pl,t) => { const S=M.SUM[active], cAdded=S.county[pl.county].per[t];
    if(active==="adu"){ const e=S.expo[pl.county]; return (e>0 && M.covered(pl,M.params.adu.threshold)) ? cAdded*(pl.sf_homes||0)/e : 0; }
    const cb=M.baseLevel(pl.county); return cb>0 ? cAdded*M.placeBaseLevel(pl)/cb : 0; };
  /**
   * A place's value in a year: Census permits before the start year, then baseline plus added (or added only, if the map shows added permits).
   * @param {Object} pl - A place from AZ_DATA.places.
   * @param {number} y - A whole year.
   * @returns {number}
   */
  function placeYear(pl,y){ const added = y>=O() ? placeAdded(pl,y-O()) : 0; const total = y<O() ? pl.permits[M.yi(y)] : M.placeBaselineYear(pl,y)+added; return metric==="added" ? added : total; }
  /**
   * The same for a county, per 1,000 single-family homes.
   * @param {string} c - The county's FIPS code.
   * @param {number} y - A whole year.
   * @returns {number}
   */
  function countyYear(c,y){ const added = y>=O() ? M.SUM[active].county[c].per[y-O()] : 0; const total = y<O() ? D.counties[c].permits[M.yi(y)] : M.baselineYear(c,y)+added; return (metric==="added"?added:total)/D.counties[c].sf_homes*1000; }
  /**
   * A yearly value at a fractional year, blended between the two whole years, so playback moves smoothly.
   * @param {function(number): number} f - Gives the value for a whole year.
   * @param {number} y - The year, possibly fractional, such as 2027.4.
   * @returns {number}
   */
  const blend = (f,y) => { const y0=Math.floor(y), y1=Math.min(END(),y0+1), w=y-y0; return f(y0)*(1-w)+f(y1)*w; };
  /** Arizona's forecast permits in year y: current law plus the followed reform's middle estimate. */
  const stateProjected = y => M.stateBaseline(y) + M.SUM[active].years[y-O()].p50;
  /** Arizona's permits at a fractional year y: Census before the start year, the forecast after. */
  const stateTotalAt = y => blend(yy => yy<O() ? D.state_permits[M.yi(yy)] : stateProjected(yy), y);
  /** Middle-estimate permits added from the start year up to year y. */
  function addedSoFar(y){ let s=0; for(let t=0;t<H;t++){ const yy=O()+t; s+=M.SUM[active].years[t].p50*Math.max(0,Math.min(1,y-(yy-0.5))); } return s; }

  // --- Arizona map ---
  // Counties shaded and cities drawn as circles, so a reader sees where permits and added homes fall.
  let azmap, cpaths, circles, plabels, pulseG, RSCALE, CSCALE, EVENTS, centroid;
  /** Draw the Arizona map once: counties, place circles, labels, and reform events placed on it. */
  function buildMap(){
    const azGeo = topojson.feature(window.AZ_COUNTIES, window.AZ_COUNTIES.objects.counties);
    const proj = d3.geoMercator().fitSize([520,560], azGeo), azPath = d3.geoPath(proj);
    azmap = d3.select("#azmap");
    cpaths = azmap.append("g").selectAll("path").data(azGeo.features).join("path")
      .attr("class","county").attr("d",azPath).attr("tabindex",0).attr("role","button").attr("aria-label",d=>`${D.counties[d.id].name} County`)
      .on("click",(e,d)=>toggleCounty(d.id)).on("keydown",(e,d)=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); toggleCounty(d.id); } });
    centroid = Object.fromEntries(azGeo.features.map(f=>[f.id, azPath.centroid(f)]));
    azmap.append("g").selectAll("text").data(azGeo.features).join("text").attr("class","clabel")
      .attr("transform",d=>`translate(${centroid[d.id][0]},${centroid[d.id][1]-14})`).attr("text-anchor","middle").attr("pointer-events","none").text(d=>D.counties[d.id].name);
    M.PLACES.forEach(p=>{ p.xy = p.uninc ? [centroid[p.county][0]+10, centroid[p.county][1]+8] : proj([p.lon,p.lat]); });
    pulseG = azmap.append("g");
    circles = azmap.append("g").selectAll("circle").data(M.PLACES.slice().sort((a,b)=>d3.max(b.permits)-d3.max(a.permits))).join("circle")
      .attr("class","place").attr("cx",p=>p.xy[0]).attr("cy",p=>p.xy[1]).style("cursor","default")
      .on("mousemove",(e,p)=>tip(e, placeTip(p))).on("mouseleave",hideTip);
    cpaths.on("mousemove",(e,d)=>tip(e, countyTip(d.id))).on("mouseleave",hideTip);
    const LABELS = {"Phoenix":"end","Mesa":"start","Buckeye":"end","Queen Creek":"start","Tucson":"start","Flagstaff":"start","Yuma":"start","Lake Havasu City":"start","Prescott Valley":"start"};
    plabels = azmap.append("g").selectAll("text").data(M.PLACES.filter(p=>!p.uninc && LABELS[p.name])).join("text").attr("class","plabel")
      .attr("text-anchor",p=>LABELS[p.name]).attr("x",p=>p.xy[0]+(LABELS[p.name]==="end"?-8:8)).attr("y",p=>p.xy[1]+(p.name==="Phoenix"?-6:4)).text(p=>p.name);
    // An event's date as a fractional year (for example mid-2024 is about 2024.5), to place it on the timeline.
    const eventYear = e => { const d=new Date(e.date+"T00:00:00"); return d.getFullYear()+(d.getMonth()+d.getDate()/31)/12; };
    EVENTS = D.events.map(e=>({...e, yf:eventYear(e), place: e.city ? M.PLACES.find(p=>!p.uninc && p.name===e.city) : null}));
  }
  // --- Hover details ---
  // Hovering over a city or county shows its exact numbers for the year shown.
  /** Show the map tooltip with html next to the pointer. */
  function tip(e, html){ const el=document.getElementById("maptip"), box=el.parentNode.getBoundingClientRect();
    el.innerHTML=html; el.style.opacity=1; el.style.whiteSpace="normal"; el.style.maxWidth="260px";
    const x=e.clientX-box.left+14, y=e.clientY-box.top+14; el.style.left=Math.min(x, box.width-270)+"px"; el.style.top=y+"px"; }
  /** Hide the map tooltip. */
  function hideTip(){ const el=document.getElementById("maptip"); if(el) el.style.opacity=0; }
  /** Tooltip text for a place in the current year: Census permits, or the forecast with its parts and ADU coverage. */
  function placeTip(p){ const y=Math.round(year), inF=y>=O(), t=y-O();
    const actual = y<=LAST_HIST ? p.permits[M.yi(y)] : null, added = inF ? placeAdded(p,t) : 0;
    const cov = active==="adu" && M.covered(p,M.params.adu.threshold);
    return `<b>${esc(p.name)}</b>${p.population?` · ${fmt0(p.population)} people`:""}<br>${y}: `+
      (inF ? `${fmt0(r50(M.placeBaselineYear(p,y)+added))} permits forecast (current law ${fmt0(r50(M.placeBaselineYear(p,y)))} + ${fmt0(r50(added))} added)${actual!=null?`; actual ${fmt0(actual)}`:""}` : `${fmt0(actual)} permits (Census)`)+
      (active==="adu" ? `<br>${p.uninc?"Unincorporated: covered by HB 2928 from 2026":cov?"Newly covered by the ADU extension":p.population>M.LAW?"Already covered by HB 2720":"Not covered at this threshold"}` : ""); }
  /** Tooltip text for a county in the current year. */
  function countyTip(c){ const C=D.counties[c], y=Math.round(year), inF=y>=O();
    const total = y<O() ? C.permits[M.yi(y)] : M.baselineYear(c,y)+M.SUM[active].county[c].per[y-O()];
    return `<b>${C.name} County</b><br>${y}: ${fmt0(r50(total))} permits${inF?" (forecast)":" (Census)"} · ${(total/C.sf_homes*1000).toFixed(1)} per 1,000 homes`+
      (inF ? `<br>Added by ${P[active].name.toLowerCase().replace("adu","ADU")}: +${fmt0(r50(M.SUM[active].county[c].per[y-O()]))}` : "")+`<br><span style="opacity:.75">Click for county detail</span>`; }

  // --- Redraw the map ---
  // Runs on every year change and slider move, so it only updates colours and sizes.
  /** Set the circle-size and county-colour scales from the largest value in the years shown. */
  function scales(){
    const yrs = metric==="added" ? M.fut() : d3.range(2010, END()+1);
    const pmax = d3.max(M.PLACES, p=>d3.max(yrs, y=>placeYear(p,y))) || 1;
    RSCALE = d3.scaleSqrt([0,pmax],[0, metric==="added"?18:24]);
    const cmax = d3.max(M.COUNTY_IDS, c=>d3.max(yrs, y=>countyYear(c,y))) || 1;
    CSCALE = metric==="added" ? d3.scaleSequentialSqrt([0,cmax],t=>d3.interpolateOranges(0.08+0.55*t)) : d3.scaleSequentialSqrt([0,cmax],t=>d3.interpolateBlues(0.05+0.5*t));
  }
  /** Redraw the map for the current year: county colours, circle sizes, covered cities and reform pulses. */
  function drawMap(){
    cpaths.attr("fill",d=>CSCALE(blend(y=>countyYear(d.id,y),year))).classed("sel",d=>d.id===selCounty);
    const proj = year>=O()-0.5;
    circles.attr("r",p=>RSCALE(Math.max(0,blend(y=>placeYear(p,y),year)))).classed("added",metric==="added")
      .classed("covered",p=>metric!=="added" && active==="adu" && proj && M.covered(p,M.params.adu.threshold));
    const live = EVENTS.filter(e=>e.place && Math.abs(year-e.yf)<0.7);
    pulseG.selectAll("circle").data(live,e=>e.id).join("circle").attr("class","pulse").attr("cx",e=>e.place.xy[0]).attr("cy",e=>e.place.xy[1])
      .attr("r",e=>14+20*Math.abs(year-e.yf)).attr("opacity",e=>1-Math.abs(year-e.yf)/0.7);
    const y=Math.round(year), kind = y<O() ? "Census" : `projected under ${P[active].name}`;
    document.getElementById("maptitle").textContent = (metric==="added" ? `Homes added by the reform, ${y}` : `Permits, ${y}`) + ` · ${kind}`;
  }
  /** Redraw the map legend and note. */
  function drawMapLegend(){
    const cm=CSCALE.domain()[1], pm=RSCALE.domain()[1];
    document.getElementById("maplegend").innerHTML =
      `<span>Circles: ${metric==="added"?"homes added":"permits"} per year by city (largest ${fmt0(pm)})</span>`+
      `<span>Counties: per 1,000 homes</span><span style="width:120px;height:10px;border-radius:5px;background:linear-gradient(90deg,${CSCALE(0)},${CSCALE(cm/2)},${CSCALE(cm)})"></span>`+
      (active==="adu"&&metric!=="added" ? `<span><i style="border:2px solid var(--c-adu);border-radius:50%;background:none"></i>Newly covered city (forecast years)</span>` : "")+
      `<span><i style="border:2px solid var(--accent);border-radius:50%;background:none"></i>Local reform takes effect</span>`;
    document.getElementById("mapnote").textContent = metric==="added" ? `Blank until ${O()}: the reform starts then.` : "Blue: all permits. Orange: added by the reform.";
  }

  // --- This-year panel ---
  // A plain-language summary of the year shown: which chapter it is in, its permits and its events.
  /** The timeline's three chapters: history, the five baseline years, and the forecast. */
  const chapters = () => [{from:2010,to:O()-5.5,name:"History",color:"--ch-hist",ink:"--muted"},{from:O()-5.5,to:O()-0.5,name:"Baseline window",color:"--ch-base",ink:"--warn"},{from:O()-0.5,to:END()+0.5,name:"Forecast",color:"--ch-scen",ink:"--accent"}];
  /** The chapter that year y falls in (the forecast if beyond them). */
  const chapterOf = y => chapters().find(c=>y>=c.from && y<c.to) || chapters()[2];
  const EVTEXT = {"AZ-2024-HB2720":"HB 2720 takes effect (large cities must allow ADUs)","AZ-2025-HB2928":"HB 2928 signed (counties must allow ADUs from 2026)","AZ-QC-2015-ADU":"ADUs allowed by right","AZ-TUC-2022-ADU":"casitas with kitchens allowed","AZ-PHX-2023-ADU":"detached ADUs with kitchens approved"};
  /** One line describing reform k's current settings. */
  function scenarioCaption(k){ const p=M.params[k];
    return k==="adu" ? `ADU extension · cities over ${p.threshold<=0?"0 (every city)":fmt0(p.threshold)} · ${Math.round(p.theta*100)}% implementation · ${Math.round(p.net*100)}% new homes · ${p.years.toFixed(1)} yrs to full effect`
      : k==="parking" ? `Parking reduction · binds on ${Math.round(p.bind*100)}% of projects · $${fmt0(p.cost)} saved per home · elasticity ${p.eps.toFixed(2)} · ${Math.round(p.theta*100)}% implementation`
      : `Fee cut ${Math.round(p.cut*100)}% of $${fmt0(p.fee)} · ${Math.round(p.phi*100)}% absorbed by land prices · elasticity ${p.eps.toFixed(2)}`; }
  /** Redraw the "This year" panel: chapter, permits, events and what is added. */
  function drawThisYear(){
    const y=Math.round(year), ch=chapterOf(year), el=document.getElementById("thisyear");
    const evs = EVENTS.filter(e=>Math.floor(e.yf)===y);
    const inF = y>=O(), actual = y<=LAST_HIST ? D.state_permits[M.yi(y)] : null;
    el.innerHTML = `<div class="kicker">This year</div><div class="yr">${y}</div>
      <span class="chap" style="background:var(${ch.color});color:var(${ch.ink})">${ch.name}</span>
      <dl>${inF ? `<dt>Arizona permits, forecast</dt><dd>${fmt0(r50(stateProjected(y)))}</dd>` : ""}
      ${actual!=null ? `<dt>Arizona permits, ${inF?"what happened":"Census"}</dt><dd>${fmt0(actual)}</dd>` : ""}
      ${inF ? `<dt>Current law alone</dt><dd>${fmt0(r50(M.stateBaseline(y)))}</dd><dt>Added by the reform</dt><dd>+${fmt0(r50(M.SUM[active].years[y-O()].p50))}</dd>` : ""}</dl>
      <div class="kicker">Added so far</div><div class="counter">+${fmt0(r50(addedSoFar(year)))}</div>
      ${ch.name==="Baseline window"?`<p class="foot">These five years (${O()-5}-${O()-1}) set the baseline: ${fmt0(M.stateBaseLevel())} permits a year${M.S.baseMode==="avg"?" on average":""}.</p>`:""}
      ${inF && y<=LAST_HIST ? `<p class="foot">Back-test: the reform wasn't enacted, so compare "what happened" with "current law alone".</p>` : ""}
      ${evs.length?`<ul class="evlist">${evs.map(e=>`<li><b>${e.city||"Arizona"}</b>: ${EVTEXT[e.id]||e.id}${e.verify?" <i>(to verify)</i>":""}</li>`).join("")}</ul>`:""}
      <div class="scen-cap">Playing: ${scenarioCaption(active)} · forecast from ${O()}</div>`;
  }

  // --- Timeline ---
  // Arizona's permits from 2010 through the forecast, with the laws that shaped them, as one story to play.
  // Timeline size and its year-to-x scale (2010 to 2030).
  const TW=1120, TM={l:120,r:20}, tx=d3.scaleLinear([2010,2030.5],[TM.l,TW-TM.r]);
  // The timeline's SVG layers, kept between redraws.
  const TL={};
  /** Draw the timeline's fixed parts once: track labels, year axis, lines, playhead and drag area. */
  function buildTimeline(){
    const tl=d3.select("#timeline");
    TL.ch=tl.append("g");
    tl.append("text").attr("x",8).attr("y",58).attr("font-size",11).text("Arizona permits");
    tl.append("text").attr("x",8).attr("y",133).attr("font-size",11).text("State law");
    tl.append("text").attr("x",8).attr("y",184).attr("font-size",11).text("Local reforms");
    tl.append("g").attr("transform","translate(0,105)").attr("class","axis").call(d3.axisBottom(tx).tickValues(d3.range(2010,2031,2)).tickFormat(d3.format("d")).tickSize(3));
    TL.ty=d3.scaleLinear([0,72000],[100,24]);
    TL.hist=tl.append("path").attr("class","hist"); TL.after=tl.append("path").attr("class","hist").attr("stroke-dasharray","2 3").attr("opacity",.6);
    TL.dots=tl.append("g"); TL.base=tl.append("path").attr("class","base"); TL.proj=tl.append("path").attr("fill","none").attr("stroke-width",2.2);
    TL.state=tl.append("g").attr("class","tl-track"); TL.local=tl.append("g").attr("class","tl-track");
    TL.line=tl.append("line").attr("class","playline").attr("y1",20).attr("y2",201).attr("pointer-events","none");
    TL.handle=tl.append("circle").attr("class","handle").attr("r",7).attr("cy",20);
    const drag=d3.drag().on("start drag",e=>{ stopPlay(); setYear(tx.invert(Math.max(TM.l,Math.min(TW-TM.r,e.x)))); });
    tl.append("rect").attr("x",TM.l).attr("width",TW-TM.l-TM.r).attr("y",0).attr("height",205).attr("fill","transparent").style("cursor","pointer").call(drag);
    TL.handle.call(drag); TL.handle.raise();
  }
  /** Redraw the timeline: chapters, Census permits, forecast lines, and state-law and local reform events. */
  function drawTimeline(){
    const chs = chapters().concat(END()<2030 ? [{from:END()+0.5,to:2030.5,name:"Beyond",color:"--bg",ink:"--muted"}] : []);
    const g=TL.ch.selectAll("g").data(chs).join(en=>{ const g=en.append("g"); g.append("rect"); g.append("text").attr("class","chapter-label"); return g; });
    g.select("rect").attr("x",d=>tx(Math.max(2010,d.from))).attr("width",d=>Math.max(0,tx(d.to)-tx(Math.max(2010,d.from)))).attr("y",0).attr("height",205).attr("fill",d=>`var(${d.color})`);
    g.select("text").attr("x",d=>tx(Math.max(2010,d.from))+6).attr("y",14).style("fill",d=>`var(${d.ink})`).text(d=>d.name);
    const hy = YEARS.filter(y=>y<O()), ay = YEARS.filter(y=>y>=O()-1);
    TL.hist.attr("d",d3.line()(hy.map(y=>[tx(y),TL.ty(D.state_permits[M.yi(y)])])));
    TL.after.attr("d",ay.length>1?d3.line()(ay.map(y=>[tx(y),TL.ty(D.state_permits[M.yi(y)])])):null);
    TL.dots.selectAll("circle").data(YEARS.filter(y=>y>=O())).join("circle").attr("class","actual").attr("r",3.5).attr("cx",y=>tx(y)).attr("cy",y=>TL.ty(D.state_permits[M.yi(y)]));
    const start=[tx(O()-1),TL.ty(D.state_permits[M.yi(O()-1)])];
    TL.base.attr("d",d3.line()([start,...M.fut().map(y=>[tx(y),TL.ty(M.stateBaseline(y))])]));
    TL.proj.attr("stroke",`var(${P[active].color})`).attr("d",d3.line()([start,...M.fut().map(y=>[tx(y),TL.ty(stateProjected(y))])]));
    // State-law milestones, numbered on the track and explained in the key below it.
    const stateEv=[{yf:2024.7,n:1,label:"HB 2720 in effect, Sept 2024"},{yf:2025.0,n:2,label:"cities comply, Jan 2025"},{yf:2025.4,n:3,label:"HB 2928 signed, May 2025"},{yf:2026.0,n:4,label:"counties comply, Jan 2026"}];
    const sg=TL.state.selectAll("g.ev").data(stateEv).join(en=>{ const g=en.append("g").attr("class","ev"); g.append("circle"); g.append("text"); return g; });
    sg.select("circle").attr("cx",d=>tx(d.yf)).attr("cy",d=>d.n%2?122:136).attr("r",6.5).attr("fill","var(--ink-2)");
    sg.select("text").attr("x",d=>tx(d.yf)).attr("y",d=>(d.n%2?122:136)+3.5).attr("text-anchor","middle").attr("font-size",9).attr("font-weight",700).style("fill","var(--surface)").text(d=>d.n);
    TL.key = TL.key || TL.state.append("text").attr("x",tx(2010)+6).attr("y",157).attr("font-size",10);
    TL.key.text(stateEv.map(d=>`${d.n} ${d.label}`).join("  ·  "));
    const local = EVENTS.filter(e=>e.scope==="local"), inSel = e => !selCounty || (e.place && e.place.county===selCounty);
    const lg=TL.local.selectAll("g").data(local,e=>e.id).join(en=>{ const g=en.append("g"); g.append("path"); g.append("text"); return g; });
    lg.attr("opacity",e=>inSel(e)?1:0.3);
    lg.select("path").attr("d",e=>`M${tx(e.yf)},174 l5,6 l-5,6 l-5,-6z`).attr("fill",e=>e.verify?"var(--surface)":"var(--accent)").attr("stroke","var(--accent)").attr("stroke-width",1.5);
    lg.select("text").attr("x",e=>tx(e.yf)+7).attr("y",183).text(e=>`${e.city} ${String(e.date).slice(0,4)}${e.verify?" (verify)":""}`);
    movePlayhead();
  }
  /** Move the playhead line and handle to the current year. */
  const movePlayhead = () => { TL.line.attr("x1",tx(year)).attr("x2",tx(year)); TL.handle.attr("cx",tx(year)); };

  // --- County detail ---
  // Choosing a county narrows the panel to its homes, baseline and the places adding the most permits.
  /** Select county id (or clear the selection if it is already chosen) and redraw. */
  function toggleCounty(id){ selCounty = selCounty===id ? null : id; cpaths.filter(d=>d.id===selCounty).raise(); circles.raise(); plabels.raise(); drawMap(); drawCountyInfo(); drawTimeline(); }
  /** Fill the county panel: a table of all counties, or the chosen county's detail. */
  function drawCountyInfo(){
    const el=document.getElementById("countyinfo"), S=M.SUM[active], yrs=`${O()}-${END()}`;
    // No county chosen: every county, ranked by added permits.
    if(!selCounty){
      const rows = M.COUNTY_IDS.map(c=>[c,S.county[c].mid]).sort((a,b)=>b[1]-a[1]);
      el.innerHTML = `<h3>All counties</h3><p class="sub">${P[active].name}: added permits ${yrs}, middle estimate ${ILL}. Click a county on the map for detail.</p><div class="tablewrap"><table><thead><tr><th>County</th><th class="n">Baseline / yr</th><th class="n">Added, 5 yrs</th><th class="n">80% range</th></tr></thead><tbody>${rows.map(([c,v])=>`<tr><td>${D.counties[c].name}</td><td class="n">${fmt0(M.baseLevel(c))}</td><td class="n">+${fmt0(r50(v))}</td><td class="n">${fmt0(r50(S.county[c].lo))} to ${fmt0(r50(S.county[c].hi))}</td></tr>`).join("")}</tbody></table></div>`;
      return;
    }
    // One county: its homes, baseline and added permits, and the eight places adding the most.
    const C0=D.counties[selCounty], s=S.county[selCounty];
    const places = M.PLACES.filter(p=>p.county===selCounty).map(p=>[p, d3.sum(d3.range(H),t=>placeAdded(p,t))]).sort((a,b)=>b[1]-a[1]).slice(0,8);
    el.innerHTML = `<div class="kicker">County detail</div><h3 style="font-size:24px">${C0.name} County</h3>
      <p class="sub">${fmt0(C0.sf_homes)} single-family homes · median home value $${fmt0(C0.median_value)} · baseline ${fmt0(M.baseLevel(selCounty))} permits a year</p>
      <p>${P[active].name}: <b>+${fmt0(r50(s.mid))}</b> added permits ${yrs} (likely ${fmt0(r50(s.lo))} to ${fmt0(r50(s.hi))}) <button class="explain" data-county="${selCounty}">✦ Explain</button></p>
      <div class="tablewrap"><table><thead><tr><th>Place</th><th class="n">Permits 2025</th><th class="n">Added, 5 yrs</th></tr></thead><tbody>${places.map(([p,a])=>`<tr><td>${p.name}${active==="adu"&&M.covered(p,M.params.adu.threshold)?" <span style='color:var(--c-adu)'>●</span>":""}</td><td class="n">${fmt0(p.permits[15])}</td><td class="n">${a>0?"+"+fmt0(r50(a)):"—"}</td></tr>`).join("")}</tbody></table></div>
      <button class="btn ghost" id="allc" style="margin-top:10px">All counties</button>`;
    document.getElementById("allc").onclick=()=>toggleCounty(selCounty);
    el.querySelector(".explain").onclick=()=>AI.open({type:"county", county:selCounty, policy:active});
  }

  // --- Reform cards, chart and headline ---
  // Compare reforms side by side; reforms are never added together, only bracketed (D-032).
  /** Draw the reform chips in the state bar; clicking one puts it on the chart and follows it. */
  function drawChips(){
    const el=document.getElementById("xb-chips"); if(!el) return;
    el.innerHTML = PKEYS.map(k=>`<button class="chip ${k===active?"on":""} ${selected.includes(k)?"sel":""}" style="--pc:var(${P[k].color})" data-chip="${k}" aria-pressed="${k===active}" title="${selected.includes(k)?"Shown":"Not shown"} on the chart; click to follow this reform">${({adu:"ADU extension",parking:"Parking",fees:"Fee cut"})[k]}</button>`).join("");
    el.querySelectorAll("[data-chip]").forEach(b=>b.onclick=()=>{ const k=b.dataset.chip; if(!selected.includes(k)) selected=PKEYS.filter(x=>selected.includes(x)||x===k); active=k; buildSliders(); refresh(true); });
  }
  /** Draw the reform cards with their added permits; clicking one toggles it on the chart (at least one stays). */
  function drawCards(){
    document.getElementById("policies").innerHTML = PKEYS.map(k=>{ const p=P[k], t=M.SUM[k].total, on=selected.includes(k);
      return `<button class="policy" style="--pc:var(${p.color})" aria-pressed="${on}" data-p="${k}"><span class="tick">${on?"✓":""}</span><div class="pn">${p.name}</div><div class="pd">${p.desc}${k==="adu"&&!M.hb2720On()?" <i>From a 2024 start, HB 2720 itself isn't yet law.</i>":""}</div><div class="pv">+${fmt0(r50(t.p50))}</div><div class="pr">added ${O()}-${END()} · likely ${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))}</div></button>`; }).join("");
    document.querySelectorAll(".policy").forEach(b=>b.onclick=()=>{
      const k=b.dataset.p;
      if(selected.includes(k)){ if(selected.length>1){ selected=selected.filter(x=>x!==k); if(active===k) active=selected[0]; } }
      else { selected=[...selected,k]; active=k; }
      selected=PKEYS.filter(x=>selected.includes(x)); buildSliders(); refresh(true);
    });
  }
  // Chart size and margins; CH holds its SVG layers and x its year scale.
  const W=720, Hh=340, Mg={t:18,r:20,b:30,l:58}; let CH, x;
  /** Draw the chart's fixed layers once, with the hatch pattern for the package bracket. */
  function buildChart(){
    const chart=d3.select("#chart");
    CH={chart, grid:chart.append("g"), xAxis:chart.append("g").attr("class","axis").attr("transform",`translate(0,${Hh-Mg.b})`), yAxis:chart.append("g").attr("class","axis").attr("transform",`translate(${Mg.l},0)`),
      bracket:chart.append("path"), bands:chart.append("g"), meds:chart.append("g"), zero:chart.append("line").attr("class","base"), sealed:chart.append("g"),
      mark:chart.append("line").attr("stroke","var(--ink)").attr("opacity",.35).attr("y1",Mg.t).attr("y2",Hh-Mg.b), overlay:chart.append("g"), top:null, key:null};
    chart.append("defs").append("pattern").attr("id","hatch").attr("patternUnits","userSpaceOnUse").attr("width",7).attr("height",7).attr("patternTransform","rotate(45)")
      .append("line").attr("x1",0).attr("y1",0).attr("x2",0).attr("y2",7).attr("stroke","var(--ink-2)").attr("stroke-width",1.4).attr("opacity",.45);
  }
  /** The package bracket for each forecast year: the largest single reform (lo) to the sum of those selected (hi). */
  const bracketYears = () => d3.range(H).map(t=>({lo:d3.max(selected,k=>M.SUM[k].years[t].p50), hi:d3.sum(selected,k=>M.SUM[k].years[t].p50)}));
  /** Redraw the chart: each selected reform's middle line and 80% range, the bracket and sealed predictions; animate eases the change. */
  function updateChart(animate){
    const key=selected.join(",")+"|"+M.S.baseMode+"|"+showBracket+"|"+O(), keyChanged=key!==CH.key; CH.key=key;
    x=d3.scaleLinear([O()-1.4,END()+0.3],[Mg.l,W-Mg.r]);
    CH.xAxis.call(d3.axisBottom(x).tickValues(d3.range(O()-1,END()+1)).tickFormat(d3.format("d")));
    const brk = selected.length>1 && showBracket;
    const need = d3.max([d3.max(selected,k=>d3.max(M.SUM[k].years,d=>d.p90)), brk?d3.max(bracketYears(),d=>d.hi):0]);
    // Keep the y-axis steady while sliders move: rescale only when the lines outgrow it or shrink well below it.
    let rescale=false;
    if(keyChanged||CH.top===null){ CH.top=Math.max(300,need*1.3); rescale=true; }
    else if(need>CH.top*0.97){ CH.top=need*1.6; rescale=true; }
    else if(need<CH.top*0.3 && CH.top>300){ CH.top=Math.max(300,need*1.4); rescale=true; }
    const y=d3.scaleLinear([0,CH.top],[Hh-Mg.b,Mg.t]).nice();
    const T=s=>(animate||rescale)?s.transition().duration(animate?420:250).ease(d3.easeCubicOut):s.interrupt();
    T(CH.yAxis).call(d3.axisLeft(y).ticks(5).tickFormat(d3.format(",")));
    CH.grid.selectAll("line").data(y.ticks(5)).join("line").attr("class","gridline").attr("x1",Mg.l).attr("x2",W-Mg.r); T(CH.grid.selectAll("line")).attr("y1",y).attr("y2",y);
    CH.zero.attr("x1",x(O()-1)).attr("x2",x(END()+0.3)).attr("y1",y(0)).attr("y2",y(0));
    // Reform k's points for the chart: zero the year before the start, then each forecast year's percentiles.
    const pts = k => [[O()-1,{p10:0,p50:0,p90:0}],...M.fut().map((yy,i)=>[yy,M.SUM[k].years[i]])];
    const area=(lo,hi)=>d3.area().x(d=>x(d[0])).y0(d=>y(d[1][lo])).y1(d=>y(d[1][hi]));
    T(CH.bands.selectAll("path").data(selected,k=>k).join("path").attr("fill",k=>`var(${P[k].color})`).attr("opacity",k=>k===active?0.22:0.13)).attr("d",k=>area("p10","p90")(pts(k)));
    T(CH.meds.selectAll("path").data(selected,k=>k).join("path").attr("fill","none").attr("stroke",k=>`var(${P[k].color})`).attr("stroke-width",k=>k===active?2.8:2)).attr("d",k=>d3.line().x(d=>x(d[0])).y(d=>y(d[1].p50))(pts(k)));
    const b=[[O()-1,{lo:0,hi:0}],...M.fut().map((yy,i)=>[yy,bracketYears()[i]])];
    CH.bracket.attr("fill","url(#hatch)").attr("stroke","var(--ink-2)").attr("stroke-dasharray","3 3").attr("stroke-width",1).attr("display",brk?null:"none");
    if(brk) T(CH.bracket).attr("d",d3.area().x(d=>x(d[0])).y0(d=>y(d[1].lo)).y1(d=>y(d[1].hi))(b));
    const sd=CH.sealed.selectAll("circle").data(selected,k=>k).join(en=>en.append("circle").attr("class","sealed").attr("r",5.5).call(c=>c.append("title").text("Sealed prediction (illustrative): committed to git before the data exist")));
    T(sd).attr("cx",x(O())).attr("cy",k=>y(M.SUM[k].years[0].p50)).attr("stroke",k=>`var(${P[k].color})`);
    moveChartMark();
    if(keyChanged) buildOverlay();
    document.getElementById("chartkicker").textContent = `Added permits, Arizona, ${O()}-${END()}`;
    document.getElementById("chartlegend").innerHTML = selected.map(k=>`<span><i style="background:var(${P[k].color})"></i>${P[k].name}</span>`).join("")+
      `<span><i style="background:var(--rule)"></i>Shaded: 80% range</span><span><i style="border:2px solid var(--checked);background:var(--surface);border-radius:50%"></i>Sealed prediction</span>`+(brk?`<span><i style="border:1px dashed var(--ink-2)"></i>Package bracket</span>`:"");
  }
  /** Move the chart's year marker to the current year (hidden left of the chart). */
  const moveChartMark = () => CH.mark.attr("display",year>=O()-1.4?null:"none").attr("x1",x(year)).attr("x2",x(year));
  /** Add a hover and click strip for each chart year: the tooltip lists each reform's added permits; a click jumps there. */
  function buildOverlay(){
    const tip=document.getElementById("tip");
    CH.overlay.selectAll("rect").data(d3.range(O()-1,END()+1)).join("rect").attr("x",d=>x(d-0.5)).attr("width",d=>x(d+0.5)-x(d-0.5)).attr("y",Mg.t).attr("height",Hh-Mg.t-Mg.b).attr("fill","transparent").style("cursor","pointer")
      .on("click",(e,d)=>{ stopPlay(); setYear(d); })
      .on("mousemove",(e,d)=>{ const t=d-O(); let s;
        if(t<0) s=`${d}: no reform yet`;
        else { s=`${d}: `+selected.map(k=>`${P[k].name} +${fmt0(r50(M.SUM[k].years[t].p50))}`).join(" · "); if(selected.length>1&&showBracket){ const bb=bracketYears()[t]; s+=` · package ${fmt0(r50(bb.lo))} to ${fmt0(r50(bb.hi))}`; } }
        tip.textContent=s; const r=CH.chart.node().getBoundingClientRect(); tip.style.left=Math.min(e.clientX-r.left+12, r.width-260)+"px"; tip.style.top=(e.clientY-r.top-10)+"px"; tip.style.opacity=1; })
      .on("mouseleave",()=>tip.style.opacity=0);
  }
  /** Write the headline numbers, the context sentence and the package-bracket box. */
  function drawHeadline(){
    const base=M.stateBaseLevel();
    document.getElementById("headline").innerHTML = selected.map(k=>{ const t=M.SUM[k].total; return `<div class="hl-row"><div class="hl-num" style="color:var(${P[k].color})">+${fmt0(r50(t.p50))}</div><div class="hl-txt"><b>${P[k].name}</b> · likely ${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))} <button class="explain" data-k="${k}">✦ Explain</button></div></div>`; }).join("");
    document.querySelectorAll("#headline .explain").forEach(b=>b.onclick=()=>AI.open({type:"reform", policy:b.dataset.k}));
    const a=M.SUM[active].total.p50/5, ramp=M.stateBaseline(END())-base;
    document.getElementById("context").innerHTML = `Arizona permits about <b>${fmt0(r50(base))}</b> homes a year (${M.S.baseMode==="avg"?`${O()-5}-${String(O()-1).slice(2)} average`:O()-1}). ${P[active].name} adds about <b>${fmt0(r50(a))}</b> a year (<b>+${(a/base*100).toFixed(1)}%</b>).`+
      (ramp>1 ? ` <br><span style="font-size:13px">Current law also includes the rest of HB 2720's ramp-up: about +${fmt0(r50(ramp))} a year by ${END()} ${ILL}.</span>` : "");
    const brk=selected.length>1 && showBracket, bb=document.getElementById("bracketbox");
    document.getElementById("bracketctl").classList.toggle("hidden", selected.length<2);
    if(brk){ const lo=d3.max(selected,k=>M.SUM[k].total.p50), hi=d3.sum(selected,k=>M.SUM[k].total.p50);
      bb.innerHTML = `<div class="bracket-box"><b>Package bracket (rough, not an estimate):</b> a package of these ${selected.length} reforms would likely add somewhere between <b>${fmt0(r50(lo))}</b> (the largest single reform) and <b>${fmt0(r50(hi))}</b> (their sum, which ignores competition between them) over ${O()}-${END()}. The model does not estimate how the reforms interact.</div>`; }
    else bb.innerHTML="";
  }

  // --- Assumption sliders ---
  // Each slider is one assumption of the followed reform, so a reader can see how much the answer depends on it.
  // Evidence badge shown beside each slider: observed, estimated or assumed.
  const BADGE={obs:["Observed","b-obs"],est:["Estimated","b-est"],ass:["Assumed","b-ass"]};
  /** Slider s's value v in its unit: percent, dollars, population threshold, years or a plain number. */
  function showVal(s,v){ if(s.unit==="pct") return Math.round(v*100)+"%"; if(s.unit==="usd") return "$"+fmt0(v); if(s.unit==="pop") return v<=0?"every city":fmt0(v); if(s.unit==="yrs") return v.toFixed(1)+" yrs"; return v.toFixed(2); }
  /** Draw the reform tabs and the followed reform's sliders; moving a slider updates its setting and schedules a redraw. */
  function buildSliders(){
    document.getElementById("tabs").innerHTML = selected.map(k=>`<button style="--pc:var(${P[k].color})" aria-pressed="${k===active}" data-t="${k}">${P[k].name}</button>`).join("");
    document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>{ active=b.dataset.t; buildSliders(); refresh(true); });
    const box=document.getElementById("sliders"); box.style.setProperty("--pc",`var(${P[active].color})`);
    box.innerHTML = P[active].sliders.map(s=>`<div class="sl"><label for="s-${s.k}"><span>${s.label}<span class="badge ${BADGE[s.badge][1]}">${BADGE[s.badge][0]}</span></span><span class="val" id="v-${s.k}">${showVal(s,M.params[active][s.k])}</span></label>
      <input type="range" id="s-${s.k}" min="${s.min}" max="${s.max}" step="${s.step}" value="${M.params[active][s.k]}"><div class="note"><span>${s.note[0]}</span><span>${s.note[1]}</span></div></div>`).join("");
    P[active].sliders.forEach(s=>{ const inp=document.getElementById("s-"+s.k);
      inp.addEventListener("input",()=>{ M.params[active][s.k]=+inp.value; document.getElementById("v-"+s.k).textContent=showVal(s,+inp.value); schedule(); }); });
  }
  let pending=false;
  /** Recompute and redraw at most once per animation frame while a slider moves. */
  function schedule(){ if(pending) return; pending=true; requestAnimationFrame(()=>{ pending=false; M.recompute(active); refresh(false); }); }

  // --- Refresh, year and playback ---
  // Keeps every view in step when the reader changes something, and plays the years like a film.
  /** Redraw everything on the Arizona page; animate eases the chart. */
  function refresh(animate){ drawChips(); scales(); drawMapLegend(); drawMap(); drawThisYear(); drawTimeline(); drawCountyInfo(); drawCards(); updateChart(animate); drawHeadline(); }
  // The whole year the this-year panel last showed.
  let lastShown=null;
  /** Show year v (kept between 2010 and the last forecast year); the this-year panel is redrawn only when the whole year changes. */
  function setYear(v){ year=Math.max(2010,Math.min(END(),v)); drawMap(); movePlayhead(); moveChartMark(); hideTip();
    const yb=document.getElementById("xb-year"); if(yb) yb.textContent=Math.round(year);
    const r=Math.round(year); if(r!==lastShown){ lastShown=r; drawThisYear(); } else { const c=document.querySelector(".ty .counter"); if(c) c.textContent="+"+fmt0(r50(addedSoFar(year))); } }
  // The running playback's animation frame, or null when paused.
  let raf=null;
  /** Playback speed in years per second: fast through history, slower in the baseline window, slowest in the forecast. */
  const speed = y => y<O()-5.5 ? 3.0 : y<O()-0.5 ? 1.2 : 0.75;
  /** Stop playback and reset the play buttons. */
  function stopPlay(){ if(raf){ cancelAnimationFrame(raf); raf=null; } document.querySelectorAll(".playbtn").forEach(b=>b.textContent="▶ Play"); }
  /** The year playback starts from: 2010 if ticked, otherwise the first baseline year. */
  function playStart(){ return document.getElementById("from2010").checked ? 2010 : O()-5; }

  /** Draw the forecast start-year buttons and the note under the timeline; choosing a year recomputes everything. */
  function renderOrigin(){
    const seg=document.getElementById("ex-origin"), pk=PACKS["04"];
    seg.innerHTML = pk.origins.map(o=>`<button aria-pressed="${o===O()}" data-o="${o}" title="${o<=pk.lastCensus?"Back-test: the forecast is shown beside what actually happened":"Forecast from the latest Census data"}">${o}${o<=pk.lastCensus?"*":""}</button>`).join("")+
      `<button disabled title="Available when 2026 Census permit data are released">${pk.nextOrigin}</button>`;
    seg.querySelectorAll("button[data-o]").forEach(b=>b.onclick=()=>{ stopPlay(); M.S.origin=+b.dataset.o; M.recomputeAll(); renderOrigin(); refresh(true); setYear(O()-5); });
    document.getElementById("ex-originnote").innerHTML = `Baseline ${O()-5}-${O()-1}; forecast ${O()}-${END()}`+
      (M.hb2720On() ? ", including the rest of HB 2720's ramp-up" : " (HB 2720 not yet in force)")+
      (O()<=LAST_HIST ? `. <b>Back-test:</b> dots show what actually happened in ${O()}-${Math.min(END(),LAST_HIST)}.` : ".")+
      ` Start years marked * are back-tests; ${PACKS["04"].nextOrigin} opens when 2026 Census data arrive. Hollow markers are dates still to verify. Drag the playhead or click the timeline.`;
  }

  // --- Other states ---
  // States without a complete pack cannot predict yet; their page says what is missing.
  /** Draw the page for a state that cannot predict yet: its role, readiness checklist and, for Nevada, its permits. */
  function renderOther(fips){
    const el=document.getElementById("ex-other"), s=STATES[fips], pk=PACKS[fips];
    const name = nameOf(fips), role = s ? s[1] : "none";
    const checklist = pk ? pk.checklist : CONTRACT.map(c=>[c.label+(c.required?"":" (recommended)"), false, "missing"]);
    el.innerHTML = `<section style="padding-top:4px"><div class="kicker">${name} · ${pk?"stub state pack":"no state pack yet"}</div>
      <h2>${name} isn't ready for predictions</h2>
      <p class="dek"><span class="pill" style="background:var(${ROLE[role][1]});${role==="none"?"color:var(--ink-2)":""}">${ROLE[role][0]}</span> ${s?s[2]:""} The page below is drawn from the state pack; predictions appear only when every item in the checklist passes.</p>
      <div class="grid cols"><div class="card">${pk && window.NV_PACK && fips==="32" ? `<h3>Permits by county, 2025 ${REAL}</h3><svg id="nvmap" viewBox="0 0 420 520"></svg><div class="legend" id="nvlegend"></div>` : `<h3>No map yet</h3><p class="sub">A state pack names the geography levels and boundary files to draw.</p>`}</div>
      <div class="grid" style="align-content:start"><div class="card"><h3>Readiness checklist</h3><ul class="check">${checklist.map(([t,ok,s])=>`<li><span class="${ok?"ok":"no"}">${ok?"✓":s==="partial"?"◐":"✗"}</span>${esc(t)}</li>`).join("")}</ul>
      <p class="foot">${checklist.filter(c=>c[1]).length} of ${checklist.length} categories complete. ${pk?`From <code>config/states/${pk.abbr}.yaml</code>.`:""}</p>
      <a class="btn" href="#data/state/${fips}">${pk?"Update this state pack":"Start a state pack"}</a></div>
      ${pk && fips==="32" ? `<div class="card"><h3>Statewide permits ${REAL}</h3><svg id="nvline" viewBox="0 0 400 160"></svg><p class="foot">Census Building Permits Survey, total units. Nevada's role is the placebo test (H7): the model should predict no effect here.</p></div>` : ""}</div></div></section>`;
    if(pk && fips==="32") drawNV();
  }
  /** Draw Nevada's county map and statewide permits line from NV_PACK (the placebo state, H7). */
  function drawNV(){
    const N=window.NV_PACK, geo=topojson.feature(N.topology, N.topology.objects.counties);
    const path=d3.geoPath(d3.geoMercator().fitSize([420,520],geo)), svg=d3.select("#nvmap");
    const v=id=>(N.counties[id]||{permits:[0]}).permits.at(-1), mx=d3.max(Object.keys(N.counties),v)||1;
    const sc=d3.scaleSequentialSqrt([0,mx],t=>d3.interpolateBlues(0.06+0.6*t));
    svg.selectAll("path").data(geo.features).join("path").attr("class","county").attr("d",path).attr("fill",d=>sc(v(d.id))).append("title").text(d=>`${N.counties[d.id].name}: ${fmt0(v(d.id))} permits in 2025`);
    svg.selectAll("text").data(geo.features.filter(f=>v(f.id)>500)).join("text").attr("class","clabel").attr("text-anchor","middle").attr("transform",d=>`translate(${path.centroid(d)})`).text(d=>N.counties[d.id].name);
    document.getElementById("nvlegend").innerHTML = `<span>Permits in 2025 (largest ${fmt0(mx)})</span><span style="width:120px;height:10px;border-radius:5px;background:linear-gradient(90deg,${sc(0)},${sc(mx/2)},${sc(mx)})"></span>`;
    const l=d3.select("#nvline"), xs=d3.scaleLinear([2010,2025],[40,390]), ys=d3.scaleLinear([0,d3.max(N.state_permits)*1.1],[140,10]);
    l.append("g").attr("class","axis").attr("transform","translate(0,140)").call(d3.axisBottom(xs).ticks(5).tickFormat(d3.format("d")));
    l.append("g").attr("class","axis").attr("transform","translate(40,0)").call(d3.axisLeft(ys).ticks(4).tickFormat(d3.format("~s")));
    l.append("path").attr("class","hist").attr("d",d3.line()(N.years.map((y,i)=>[xs(y),ys(N.state_permits[i])])));
  }

  // --- National map ---
  // Where the reader starts: every state coloured by its role, to choose which one to explore.
  let usPaths;
  /** Draw the national map once, each state coloured by its role; clicking a state opens it. */
  function buildUSMap(){
    const geo = topojson.feature(window.US_STATES, window.US_STATES.objects.states);
    const path = d3.geoPath(d3.geoAlbersUsa().fitSize([975,610], geo));
    // A state's role key, or "none" if it is not set up.
    const role = id => (STATES[id]||[])[1] || "none";
    usPaths = d3.select("#ex-usmap").append("g").selectAll("path").data(geo.features.filter(f=>+f.id<60)).join("path")
      .attr("class","state").attr("d",path).attr("fill",d=>css(ROLE[role(d.id)][1]))
      .attr("tabindex",0).attr("role","button").attr("aria-label",d=>`${d.properties.name}: ${ROLE[role(d.id)][0]}`)
      .on("click",(e,d)=>pick(d.id))
      .on("keydown",(e,d)=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); pick(d.id); } });
    usPaths.append("title").text(d=>`${d.properties.name} · ${ROLE[role(d.id)][0]}`);
    document.getElementById("ex-uslegend").innerHTML = Object.values(ROLE).map(r=>`<span><i style="background:var(${r[1]})"></i>${r[0]}</span>`).join("");
  }
  // Whether the national map is folded into the one-line strip.
  let collapsed=false;
  /** Open state fips: fold the national map, route to the state and scroll to the state bar. */
  function pick(fips){ collapsed=true; location.hash="explore/"+fips; setTimeout(()=>document.getElementById("xbar").scrollIntoView({behavior:"smooth",block:"start"}),30); }
  /** Draw the one-line strip that stands in for the folded national map. */
  function drawStrip(fips){
    const s=STATES[fips], role=s?s[1]:"none", pk=PACKS[fips];
    document.getElementById("ex-natstrip").innerHTML = `<div class="card row" style="padding:10px 16px"><span class="pill" style="background:var(${ROLE[role][1]});${role==="none"?"color:var(--ink-2)":""}">${ROLE[role][0]}</span><b style="font-family:var(--serif);font-size:20px">${esc(nameOf(fips))}</b><span class="sub" style="margin:0">${pk?(pk.ready?"State pack ready":"Stub state pack"):"No state pack yet"}</span><span style="flex:1"></span><button class="btn ghost small" id="ex-expand">Change state on the map ▾</button></div>`;
    document.getElementById("ex-expand").onclick=()=>{ collapsed=false; setCollapsed(); };
  }
  /** Show the national map or the strip, following collapsed. */
  function setCollapsed(){ document.getElementById("ex-natfull").classList.toggle("hidden",collapsed); document.getElementById("ex-natstrip").classList.toggle("hidden",!collapsed); }
  // The "See ... over time" button in the state panel scrolls to the state bar.
  document.addEventListener("click",e=>{ if(e.target.closest("[data-scroll-xbar]")) document.getElementById("xbar").scrollIntoView({behavior:"smooth"}); });
  /** Fill the state panel beside the national map: role, description and state pack progress. */
  function drawStateInfo(fips){
    usPaths.classed("sel",d=>d.id===fips).filter(d=>d.id===fips).raise();
    const s=STATES[fips], pk=PACKS[fips], role=s?s[1]:"none";
    const name = s ? s[0] : (usPaths.data().find(d=>d.id===fips)||{properties:{name:fips}}).properties.name;
    const req = pk ? pk.items.filter(i=>i.required) : null;
    document.getElementById("ex-stateinfo").innerHTML = `<span class="pill" style="background:var(${ROLE[role][1]});${role==="none"?"color:var(--ink-2)":""}">${ROLE[role][0]}</span>
      <h3 style="margin-top:10px;font-size:24px">${esc(name)}</h3><p>${s?s[2]:"Not part of the evidence yet. HousingCast needs this state's data and current rules before it estimates anything here."}</p>
      <p class="sub">${pk ? `State pack: ${req.filter(i=>DONE(i.status)).length} of ${req.length} required categories complete${pk.ready?" · predicts":" · no predictions yet"}.` : "No state pack yet."}</p>
      ${pk&&pk.ready ? `<button class="btn" data-scroll-xbar>See ${esc(name)} over time ↓</button>` : `<a class="btn ${pk?"":"ghost"}" href="#data/state/${fips}">${pk?"Update this state pack":"Start a state pack"}</a>`}`;
  }

  // --- Wiring ---
  // Connects the controls once, and the routes that decide which state's page to show.
  /** Build the Explore tab once: draw every part, connect the controls and start at the first baseline year. */
  function build(){
    shell(); buildUSMap(); buildMap(); buildTimeline(); buildChart();
    document.getElementById("ex-state").value="04";
    document.getElementById("ex-state").onchange=e=>{ collapsed=true; location.hash = "explore/"+e.target.value; };
    // Play or pause; playback starts again from the start year if it has reached the end or is before it.
    const togglePlay=()=>{
      if(raf){ stopPlay(); return; }
      if(year>=END() || year<2010.01 || year<playStart()) setYear(playStart());
      document.querySelectorAll(".playbtn").forEach(b=>b.textContent="❚❚ Pause"); let last=null;
      const step=ts=>{ if(last!==null) setYear(year+(ts-last)/1000*speed(year)); last=ts; if(year>=END()){ stopPlay(); return; } raf=requestAnimationFrame(step); };
      raf=requestAnimationFrame(step);
    };
    document.querySelectorAll(".playbtn").forEach(b=>b.onclick=togglePlay);
    document.getElementById("xb-prev").onclick=()=>{ stopPlay(); setYear(Math.ceil(year-0.001)-1); };
    document.getElementById("xb-next").onclick=()=>{ stopPlay(); setYear(Math.floor(year+0.001)+1); };
    document.getElementById("from2010").onchange=()=>{ stopPlay(); setYear(playStart()); };
    document.getElementById("jump").onclick=()=>{ stopPlay(); setYear(Math.min(2025,END())); };
    document.querySelectorAll("#tab-explore [data-metric]").forEach(b=>b.onclick=()=>{ metric=b.dataset.metric; document.querySelectorAll("#tab-explore [data-metric]").forEach(x=>x.setAttribute("aria-pressed",x===b)); scales(); drawMapLegend(); drawMap(); });
    document.querySelectorAll("#tab-explore [data-base]").forEach(b=>b.onclick=()=>{ M.S.baseMode=b.dataset.base; document.querySelectorAll("#tab-explore [data-base]").forEach(x=>x.setAttribute("aria-pressed",x===b)); M.recomputeAll(); refresh(true); });
    document.getElementById("bracket").onchange=e=>{ showBracket=e.target.checked; refresh(true); };
    document.getElementById("reset").onclick=()=>{ P[active].sliders.forEach(s=>M.params[active][s.k]=s.def); buildSliders(); M.recompute(active); refresh(true); };
    renderOrigin(); buildSliders(); refresh(false); setYear(O()-5);
    built=true;
  }
  /** Show state fips: the Arizona page for Arizona, otherwise the page for a state that cannot predict yet. */
  function show(fips){
    packId = fips;
    drawStateInfo(fips); drawStrip(fips); setCollapsed();
    const az = fips==="04";
    document.getElementById("ex-state").value = fips;
    document.getElementById("ex-az").classList.toggle("hidden", !az);
    document.getElementById("ex-origin-wrap").classList.toggle("hidden", !az);
    ["xb-reforms","xb-time"].forEach(id=>document.getElementById(id).classList.toggle("hidden", !az));
    document.getElementById("ex-other").classList.toggle("hidden", az);
    if(!az){ stopPlay(); renderOther(fips); }
  }
  // Routes: #explore builds the tab; #explore/<fips> shows a state (Arizona if the code is not a state's).
  RENDER.explore = build;
  RENDER.explore_sub = sub => { const f = sub && /^\d\d$/.test(sub) && +sub<60 ? sub : "04"; show(f); };
  // Used by other files: refresh after a change elsewhere, the selected and followed reforms, and stopPlay.
  return { onShow(){}, refresh: ()=>built && refresh(false), selected: ()=>selected, active: ()=>active, stopPlay };
})();
