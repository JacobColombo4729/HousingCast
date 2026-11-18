"use strict";
/* Mockup v6 sketch: one Explore page built around a legislator's question. Reuses v5's data and model.js. */
(function(){
const M = MODEL, SITE = window.SITE;
const fmt = d3.format(","), r50 = v => Math.round(v/50)*50, f0 = v => fmt(r50(v));
const pct = d3.format(".1%"), money = d3.format("$,.0f");

// One set of assumptions, D-119 ranges for supply response (v4 had 0.5 to 3).
["parking","fees"].forEach(k=>M.POLICIES[k].adj.forEach(s=>{ if(s.k==="eps"){ Object.assign(s,{min:0.3,max:1.6,def:1.0,step:0.01,label:"Supply response to cost",note:["0.3 Baum-Snow & Han","1.6 Saiz (metros)"]}); } }));
const lawKeys = k => new Set(M.POLICIES[k].law.map(s=>s.k));
/** Every uncertain assumption for reform k, once each (no setting shown twice). */
function assumptions(k){ const seen=new Set(), L=lawKeys(k);
  return [...M.POLICIES[k].est, ...M.POLICIES[k].adj].filter(s=>s.badge!=="obs" && !L.has(s.k) && !seen.has(s.k) && seen.add(s.k)); }

let fips = SITE.states[0], active = "adu", openRow = null, TORN = {};
const st = () => M.st, O = 2026, END = 2030;
M.PKEYS.forEach(k=>M.resetPolicy(k)); M.recomputeAll();

// ---------- formatting a setting ----------
function show(s, v){
  if(s.unit==="pct") return Math.round(v*100)+"%";
  if(s.unit==="usd") return money(v);
  if(s.unit==="pop") return v<=0 ? "every city" : fmt(Math.round(v));
  if(s.unit==="yrs") return v.toFixed(1)+" yrs";
  if(s.unit==="x1") return v.toFixed(1);
  if(s.unit==="x") return v.toFixed(2);
  return String(Math.round(v));
}
const badge = b => `<span class="badge ${b}">${({obs:"Observed",est:"Estimated",ass:"Assumed"})[b]}</span>`;
function slider(k, s){ const v=M.params[k][s.k];
  return `<div class="sl"><div class="slh"><label for="i-${s.k}">${s.label}</label>${s.badge!=="obs"?badge(s.badge):""}<b class="val" id="v-${s.k}">${show(s,v)}</b></div>
  <input type="range" id="i-${s.k}" data-k="${s.k}" min="${s.min}" max="${s.max}" step="${s.step}" value="${v}" style="--pc:var(${M.POLICIES[k].color})">
  <div class="ends"><span>${s.note[0]}</span><span>${s.note[1]}</span></div>${s.warn?`<p class="warnnote">${s.warn}</p>`:""}</div>`; }
function wire(root, k, onInput, onChange){
  root.querySelectorAll("input[type=range]").forEach(inp=>{
    const s=[...M.POLICIES[k].law, ...assumptions(k)].find(x=>x.k===inp.dataset.k);
    inp.oninput=()=>{ M.params[k][s.k]=+inp.value; document.getElementById("v-"+s.k).textContent=show(s,+inp.value); onInput(); };
    inp.onchange=onChange; });
}

// ---------- the bill, in plain words ----------
function billText(k){ const P=M.params[k], law=st().current_law||{}, nm=st().name;
  if(k==="adu") return `Every city and town in ${nm}${P.threshold>0?` with more than ${fmt(P.threshold)} people`:""} must allow one accessory dwelling unit on each single-family lot, with no added parking.`+
    (law.adu_cities_over!=null?` <span class="cur">Current law already requires this in cities over ${fmt(law.adu_cities_over)}${law.adu_unincorporated?" and on unincorporated land":""}; the bill adds the rest.</span>`:"");
  if(k==="mmh") return `${Math.round(P.eligible*100)}% of single-family lots may hold 2 to ${P.perlot} homes, up to ${P.stories} stories.`;
  if(k==="parking") return `Cities may require ${Math.round((1-P.removed)*100)}% of the parking they require today for new homes${P.removed>=1?" (minimums removed)":""}.`;
  return `Development fees fall by ${Math.round(P.cut*100)}%, from ${money(P.fee)} to ${money(P.fee*(1-P.cut))} a home.`;
}

// ---------- tornado: what drives the answer ----------
function tornado(k){
  const base=M.SUM[k].total.p50, out=[];
  assumptions(k).forEach(s=>{ const keep=M.params[k][s.k], ends=[];
    [s.min,s.max].forEach(v=>{ M.params[k][s.k]=v; M.recompute(k); ends.push(M.SUM[k].total.p50); });
    M.params[k][s.k]=keep; out.push({s, lo:Math.min(...ends), hi:Math.max(...ends), atMin:ends[0], atMax:ends[1]}); });
  M.recompute(k); out.sort((a,b)=>(b.hi-b.lo)-(a.hi-a.lo)); TORN[k]={base,rows:out}; return TORN[k];
}

// ---------- page ----------
const $ = id => document.getElementById(id);
function render(){
  const P=M.POLICIES[active]; $("drawer").classList.add("hidden");
  document.documentElement.style.setProperty("--pc", `var(${P.color})`);
  $("reforms").innerHTML = M.PKEYS.map(k=>`<button class="rf ${k===active?"on":""}" data-k="${k}" style="--c:var(${M.POLICIES[k].color})">${M.POLICIES[k].long}</button>`).join("");
  $("reforms").querySelectorAll("button").forEach(b=>b.onclick=()=>{ active=b.dataset.k; openRow=null; render(); });
  $("billdials").innerHTML = P.law.filter(s=>!s.inert).map(s=>slider(active,s)).join("") + (P.law.some(s=>s.inert)?`<p class="sub">Homes per lot and stories describe the bill; the illustrative model doesn't use them yet.</p>`:"");
  wire($("billdials"), active, ()=>{ M.recompute(active); $("billtext").innerHTML=billText(active); drawAnswer(); drawMap(); drawTime(); }, ()=>{ tornado(active); drawAnswer(); drawTornado(); drawCompare(); });
  $("billtext").innerHTML = billText(active);
  tornado(active); drawAll();
}
function drawAll(){ drawAnswer(); drawMap(); drawTime(); drawTornado(); drawCompare(); }

function drawAnswer(){
  const k=active, t=M.SUM[k].total, base5=M.stateBaseLevel()*5, share=t.p50/base5;
  const top=TORN[k].rows[0], th=st().typical_homes||{}, cs=Object.values(th), pen=cs.filter(c=>c.lines&&c.lines.pencils).length;
  const prec = (k==="adu"||k==="mmh") ? (k==="adu"?"California, Portland, Seattle":"Minneapolis, Portland") : "Saiz (2010), Baum-Snow & Han (2024)";
  $("answer").innerHTML = `<div class="ans-num">+${f0(t.p50)}</div>
   <div class="ans-txt"><div class="ans-line"><b>more homes permitted, ${O}–${END}</b> · <b>+${pct(share)}</b> on current law · likely ${f0(t.p10)} to ${f0(t.p90)} <span class="ill">Illustrative</span></div>
   <p class="ans-read">${readSentence(k,t,share)}</p></div>`;
  $("drills").innerHTML = `
   <button class="drill" data-d="prec"><span class="dk">Based on</span><span class="dv">${prec}</span><span class="go">See the evidence →</span></button>
   <button class="drill" data-d="proj"><span class="dk">Typical new home</span><span class="dv">pencils in ${pen} of ${cs.length} counties</span><span class="go">See the project →</span></button>
   <button class="drill" data-d="sens"><span class="dk">Most sensitive to</span><span class="dv">${top?top.s.label.replace(/^./,c=>c.toLowerCase()):"—"}</span><span class="go">See what drives it →</span></button>`;
  $("drills").querySelectorAll(".drill").forEach(b=>b.onclick=()=>openDrawer(b.dataset.d));
}
function readSentence(k,t,share){ const nm=st().name;
  const lvl = share<0.005?"a small addition":share<0.02?"a modest addition":share<0.05?"a noticeable addition":"a large addition";
  return `In plain words: ${lvl} to the roughly ${f0(M.stateBaseLevel())} homes ${nm} permits a year. The range is wide because ${k==="adu"||k==="mmh"?"few places have tried this, and uptake varied threefold between them":"no study measures how building responds to a cost cut directly"}; a wide range is a finding, not a flaw.`; }

function openDrawer(d){
  if(d==="sens"){ $("drives").scrollIntoView({behavior:"smooth",block:"start"}); return; }
  const el=$("drawer"); el.classList.remove("hidden");
  if(d==="prec"){ const R=SITE.evidence.reports||[];
    el.innerHTML = `<button class="x" aria-label="Close">×</button><h3>The evidence behind this number</h3>
     ${(active==="adu"||active==="mmh")?`<table class="tbl"><tr><th>Place</th><th>Reform</th><th>Homes a year per 1,000 single-family homes</th><th>Source</th></tr>
       ${R.map(r=>`<tr><td>${r.place}</td><td>${r.reform}</td><td><b>${(r.homes/(r.months/12)/r.sf_homes*1000).toFixed(1)}</b></td><td>${r.source}</td></tr>`).join("")}
       <tr><td>California</td><td>ADU laws (2017–2020)</td><td><b>2.6</b></td><td>State progress reports</td></tr></table>
       <p class="sub">The model uses 2.6 (range 0.8 to 2.7). In the full tool this panel is the Evidence view: each precedent's before-and-after chart, and why it was chosen.</p>`
     :`<p>Two published studies of how housing supply responds to price: <b>0.3</b> for homes within neighbourhoods (Baum-Snow &amp; Han 2024) to <b>1.4–2.1</b> for Arizona and New Mexico metros (Saiz 2010). We carry 0.3 to 1.6. Treating a cost cut like an equal price rise is our weakest assumption, and it's named in the results.</p><p class="sub">Both studies still need a person's check before they're cited (D-112).</p>`}`; }
  if(d==="proj"){ const th=st().typical_homes||{}, ids=Object.keys(th).sort((a,b)=>(st().counties[b]||{}).homes-(st().counties[a]||{}).homes), c=ids[0], L=th[c].lines, I=th[c].inputs, nm=(st().counties[c]||{}).name||c;
    const rows=[["Land",L.land],["Construction ("+fmt(I.home_square_feet)+" sq ft at "+money(I.construction_cost_per_square_foot)+")",L.construction],["Parking",L.parking],["Fees",L.fees],["Soft costs",L.soft_costs]];
    el.innerHTML = `<button class="x" aria-label="Close">×</button><h3>The typical new single-family home in ${nm} County</h3>
     <div class="proj">${rows.map(([a,v])=>`<div class="pr"><span>${a}</span><span class="bar"><i style="width:${v/L.total_cost*100}%"></i></span><b>${money(v)}</b></div>`).join("")}
     <div class="pr tot"><span>Total cost</span><span></span><b>${money(L.total_cost)}</b></div><div class="pr tot"><span>What it sells for</span><span></span><b>${money(L.total_value)}</b></div>
     <div class="pr tot"><span>Margin</span><span></span><b class="${L.pencils?"ok":"no"}">${pct(L.margin)} · ${L.pencils?"pencils":"doesn't pencil"} at 15%</b></div></div>
     <p class="sub">Who it serves: the full tool shows the price or rent this home needs as a share of area median income (HUD income limits, to add). In the full tool this is the Project view, for any county and building type.</p>`; }
  el.querySelector(".x").onclick=()=>el.classList.add("hidden");
  el.scrollIntoView({behavior:"smooth",block:"nearest"});
}

// ---------- map: added homes per 1,000 existing ----------
function drawMap(){
  const D=st(), geo=topojson.feature(D.topology, D.topology.objects.counties), svg=d3.select("#map");
  const proj=d3.geoMercator().fitSize([440,440],geo), path=d3.geoPath(proj);
  const val = f => { const c=f.id.slice(2), C=D.counties[c], s=M.SUM[active].county[c]; return C&&s ? s.mid/C.homes*1000 : 0; };
  const mx=d3.max(geo.features,val)||1, col=d3.scaleSequential([0,mx],t=>d3.interpolateRgb("#f4efe6",getComputedStyle(document.documentElement).getPropertyValue(M.POLICIES[active].color.replace("var(","").replace(")","")).trim()||"#c2410c")(t));
  svg.selectAll("path").data(geo.features,f=>f.id).join("path").attr("d",path).attr("fill",f=>col(val(f))).attr("stroke","#fff").attr("stroke-width",1)
    .on("mousemove",(e,f)=>{ const c=f.id.slice(2), s=M.SUM[active].county[c]; tip(e, `<b>${f.properties.name}</b><br>+${f0(s?s.mid:0)} homes · ${val(f).toFixed(1)} per 1,000 existing`); }).on("mouseleave",hideTip);
  const top=geo.features.slice().sort((a,b)=>val(b)-val(a)).slice(0,3).map(f=>f.properties.name);
  $("maplegend").innerHTML = `<span>0</span><span class="ramp" style="background:linear-gradient(90deg,${col(0)},${col(mx)})"></span><span>${mx.toFixed(1)} per 1,000 homes</span>`;
  $("mapnote").textContent = `Highest relative effect: ${top.join(", ")}.`;
}
function tip(e,h){ const t=$("tip"); t.innerHTML=h; t.style.opacity=1; t.style.left=(e.pageX+12)+"px"; t.style.top=(e.pageY-10)+"px"; }
function hideTip(){ $("tip").style.opacity=0; }

// ---------- over time (v4's chart) ----------
function drawTime(){
  const svg=d3.select("#time"), W=440,H=300,m={t:12,r:22,b:26,l:48}; svg.selectAll("*").remove();
  const Y=M.SUM[active].years, pts=[[O-1,{p10:0,p50:0,p90:0}],...Y.map((d,i)=>[O+i,d])];
  const x=d3.scaleLinear([O-1.15,END+0.05],[m.l,W-m.r]), y=d3.scaleLinear([0,d3.max(Y,d=>d.p90)*1.15||1],[H-m.b,m.t]).nice();
  svg.append("g").selectAll("line").data(y.ticks(4)).join("line").attr("x1",m.l).attr("x2",W-m.r).attr("y1",y).attr("y2",y).attr("class","grid");
  svg.append("g").attr("class","axis").attr("transform",`translate(0,${H-m.b})`).call(d3.axisBottom(x).ticks(6).tickFormat(d3.format("d")).tickSize(0)).call(g=>g.select(".domain").remove());
  svg.append("g").attr("class","axis").attr("transform",`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickFormat(fmt).tickSize(0)).call(g=>g.select(".domain").remove());
  const c=`var(${M.POLICIES[active].color})`;
  svg.append("path").attr("fill",c).attr("opacity",.18).attr("d",d3.area().curve(d3.curveMonotoneX).x(d=>x(d[0])).y0(d=>y(d[1].p10)).y1(d=>y(d[1].p90))(pts));
  svg.append("path").attr("fill","none").attr("stroke",c).attr("stroke-width",2.6).attr("d",d3.line().curve(d3.curveMonotoneX).x(d=>x(d[0])).y(d=>y(d[1].p50))(pts));
  svg.append("line").attr("x1",x(O-1)).attr("x2",x(END)).attr("y1",y(0)).attr("y2",y(0)).attr("stroke","var(--ink-2)").attr("stroke-dasharray","3 3");
}

// ---------- what drives it ----------
function drawTornado(){
  const T=TORN[active], rows=T.rows, lo=d3.min(rows,r=>r.lo), hi=d3.max(rows,r=>r.hi);
  const x=d3.scaleLinear([Math.min(lo,T.base)*0.95, Math.max(hi,T.base)*1.03],[0,100]);
  $("tornado").innerHTML = rows.map(r=>{ const lowSide = r.atMin<r.atMax ? r.s.note[0] : r.s.note[1], highSide = r.atMin<r.atMax ? r.s.note[1] : r.s.note[0];
    return `<div class="tr ${openRow===r.s.k?"open":""}" data-k="${r.s.k}">
      <button class="trh" aria-expanded="${openRow===r.s.k}"><span class="tl">${r.s.label} ${badge(r.s.badge)}</span>
       <span class="tb"><span class="lo">${f0(r.lo)}</span><span class="track"><i style="left:${x(r.lo)}%;width:${Math.max(.5,x(r.hi)-x(r.lo))}%"></i><b style="left:${x(T.base)}%"></b></span><span class="hi">${f0(r.hi)}</span></span>
       <span class="adj">${openRow===r.s.k?"Close":"Adjust"}</span></button>
      ${openRow===r.s.k?`<div class="trs">${slider(active,r.s)}<p class="sub">Low end (${lowSide}) gives ${f0(r.lo)}; high end (${highSide}) gives ${f0(r.hi)}.</p></div>`:""}</div>`; }).join("");
  $("tornado").querySelectorAll(".trh").forEach(b=>b.onclick=()=>{ const k=b.parentNode.dataset.k; openRow = openRow===k?null:k; drawTornado(); });
  const o=$("tornado").querySelector(".trs"); if(o) wire(o, active, ()=>{ M.recompute(active); drawAnswer(); drawMap(); drawTime(); }, ()=>{ tornado(active); drawAnswer(); drawTornado(); drawCompare(); });
  $("tornkey").innerHTML = `Each bar: five-year homes added with that one assumption at the low and high end of its range, the others where they are. The dark tick is the current answer, ${f0(T.base)}.`;
}

// ---------- compare all four ----------
function drawCompare(){
  M.PKEYS.forEach(k=>{ if(k!==active) M.recompute(k); });
  const all=M.PKEYS.map(k=>({k, t:M.SUM[k].total})), mx=d3.max(all,a=>a.t.p90), lo=d3.max(all,a=>a.t.p50), hi=d3.sum(all,a=>a.t.p50), top=Math.max(mx,hi)*1.05;
  const x=v=>v/top*100, base5=M.stateBaseLevel()*5;
  $("compare").innerHTML = all.map(({k,t})=>`<button class="cr ${k===active?"on":""}" data-k="${k}" style="--c:var(${M.POLICIES[k].color})"><span class="cn">${M.POLICIES[k].long}</span>
    <span class="ctrack"><i style="left:${x(t.p10)}%;width:${x(t.p90)-x(t.p10)}%"></i><b style="left:${x(t.p50)}%"></b></span><span class="cv">+${f0(t.p50)} <small>${pct(t.p50/base5)}</small></span></button>`).join("")+
    `<div class="cr pkg"><span class="cn">All four together <small>rough</small></span><span class="ctrack"><i class="hatch" style="left:${x(lo)}%;width:${x(hi)-x(lo)}%"></i></span><span class="cv">${f0(lo)}–${f0(hi)}</span></div>
     <p class="sub">The package isn't the sum: the reforms compete for the same lots and builders. Between the largest single reform and the sum.</p>`;
  $("compare").querySelectorAll("button.cr").forEach(b=>b.onclick=()=>{ active=b.dataset.k; openRow=null; render(); window.scrollTo({top:0,behavior:"smooth"}); });
}

// ---------- state, share, print ----------
$("state").innerHTML = SITE.states.map(f=>`<option value="${f}">${window.STATE_DATA[f].name}</option>`).join("");
$("state").onchange = e=>{ fips=e.target.value; M.setState(fips); M.PKEYS.forEach(k=>M.resetPolicy(k)); M.recomputeAll(); openRow=null; render(); };
$("reset").onclick = ()=>{ M.resetPolicy(active); M.recompute(active); openRow=null; render(); };
$("share").onclick = ()=>{ const q=new URLSearchParams({state:st().abbr, reform:active, ...Object.fromEntries(Object.entries(M.params[active]).map(([a,b])=>[a,+(+b).toFixed(3)]))}); $("sharebox").textContent = "…/explore?"+q.toString(); $("sharebox").classList.remove("hidden"); };
$("print").onclick = ()=>window.print();
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{ document.querySelectorAll(".tabs button").forEach(x=>x.setAttribute("aria-pressed",x===b)); document.querySelectorAll(".page").forEach(p=>p.classList.toggle("hidden",p.id!==b.dataset.p)); });
render();
})();
