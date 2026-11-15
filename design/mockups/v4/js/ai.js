"use strict";
/** @file Add "✦ Explain" buttons (D-047) that open a chat explaining a result from the figures the page shows.
   Each button gathers the figures for that result and opens a new chat in the sidebar with them, so the
   model explains from the same numbers the reader sees. Any model
   on this computer (in this browser or on Ollama) can answer. Only public and illustrative figures are
   sent; never data a user enters (D-048). AI never produces or changes an estimate (D-040). */
const AI = (function(){
  /** A policy name as it reads mid-sentence: lowercase first letter, except "ADU ...". */
  const nm = s => s.startsWith("ADU") ? s : s.charAt(0).toLowerCase()+s.slice(1);

  // --- The figures for each kind of result: label/value rows, as the page shows them ---

  /** Statewide figures for reform k: totals, range, baseline, largest counties, settings and top sensitivities. */
  function figuresReform(k){
    const M=MODEL, t=M.SUM[k].total, O=M.S.origin, base=M.stateBaseLevel(), per=t.p50/5, P=M.params[k];
    const top=M.COUNTY_IDS.map(c=>[c,M.SUM[k].county[c].mid]).sort((a,b)=>b[1]-a[1]);
    const rows=[["Forecast years",`${O} to ${O+4}`],["Added permits, middle estimate (illustrative)",fmt0(r50(t.p50))],["80% range (illustrative)",`${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))}`],
      ["Baseline permits a year (Census, plus HB 2720's remaining ramp-up)",fmt0(r50(base))],["Added per year",fmt0(r50(per))],["Share of baseline",`${(per/base*100).toFixed(1)}%`],
      ["Largest counties",top.slice(0,3).map(([c,v])=>`${M.D.counties[c].name} ${fmt0(r50(v))}`).join(", ")]];
    M.POLICIES[k].sliders.forEach(s=>rows.push([`Setting: ${s.label}`, String(P[s.k])]));
    M.sensitivity(k).slice(0,3).forEach(s=>rows.push([`Sensitivity: ${s.label}, low to high end`,`${fmt0(r50(s.lo))} to ${fmt0(r50(s.hi))}`]));
    return {title:`${M.POLICIES[k].name}, Arizona`, ask:`Explain the ${nm(M.POLICIES[k].name)} result for Arizona in plain words: what the number means, what drives it, which assumptions matter most, and what it can't tell us.`, rows};
  }
  /** Figures for county c under reform k. */
  function figuresCounty(c,k){
    const M=MODEL, s=M.SUM[k].county[c], C=M.D.counties[c], O=M.S.origin;
    return {title:`${C.name} County · ${M.POLICIES[k].name}`, ask:`Explain what the ${nm(M.POLICIES[k].name)} would mean for ${C.name} County, in plain words.`,
      rows:[["County",C.name],["Forecast years",`${O} to ${O+4}`],["Added permits, middle estimate (illustrative)",fmt0(r50(s.mid))],["80% range (illustrative)",`${fmt0(r50(s.lo))} to ${fmt0(r50(s.hi))}`],
        ["Single-family homes (ACS)",fmt0(C.sf_homes)],["Median home value (ACS)",`$${fmt0(C.median_value)}`],["Baseline permits a year",fmt0(M.baseLevel(c))]]};
  }
  /** Figures for check c and its result res (Audit tab). */
  function figuresCheck(c,res){
    return {title:`Check ${c.id}: ${c.name}`, ask:"Explain this check result in plain words: what it tests, what the result means, and what to look at next.",
      rows:[["Check",`${c.id}: ${c.name}`],["What it tests",c.what],["Result",RES_LAB[res.result]],["Detail",res.detail],["Type",c.source?"exploratory (added after the pre-registration)":"preset"]]};
  }
  // --- Open the chat ---

  /** Open a new chat with the figures for ctx (reform, county or check); with no ctx, just open the sidebar. */
  function open(ctx){
    if(!ctx){ CHAT.openDrawer(); return; }
    const f = ctx.type==="reform" ? figuresReform(ctx.policy) : ctx.type==="county" ? figuresCounty(ctx.county,ctx.policy) : figuresCheck(ctx.check,ctx.res);
    const prompt = `${f.ask}\n\nFigures shown in the dashboard:\n${f.rows.map(([a,b])=>`- ${a}: ${b}`).join("\n")}`;
    CHAT.askFrom({title:f.title, prompt});
  }
  return {open};
})();
