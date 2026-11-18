"use strict";
/** @file Run the chats (D-045, D-047, D-048) shown in the Chat tab and in the "✦ Ask AI" sidebar.

   A reader (a legislator, a reviewer, a judge) can ask questions about HousingCast in plain words:
   what a hypothesis means, how the data were cleaned, what a Monte Carlo simulation is. The answer
   comes from an AI model running on this computer, given the project's documents and the
   dashboard's current figures. Why it matters: it lets non-specialists question the work, while
   the rules here keep the AI from producing estimates or seeing private data.
   The sidebar is opened by the "✦ Ask AI" button on any tab. Models run on this computer only (llm.js). Nothing is saved: chats end when the
   page reloads. AI explains and never produces an estimate (D-040).
   Actions: "/check …" asks the model to draft a check, which you approve before it's added and run;
   "/data" opens an intake card for a file on this computer: the checks run in the page and the model
   never sees the file, its rows or the data log. */
const CHAT = (function(){
  // --- State and the instructions every model gets ---
  // SYSTEM sets the assistant's rules for every answer: use the documents, label illustrative
  // figures, and never produce an estimate (D-040).
  const S = { chats:[], cur:null, ref:"", busy:null, notice:"", draft:"", setup:false, drawerSetup:false };
  let seq=0, tid=0;

  const SYSTEM = `You are the HousingCast assistant, inside the HousingCast dashboard. HousingCast is an open-source research tool and dashboard that estimates how state housing reforms (an ADU extension, parking reform, a development fee cut) would change the number of homes permitted over five years, starting with Arizona. It is an entry in the Housing Data and Technology Innovation Challenge. The people asking are legislators, judges, reviewers, researchers and the project team.

Answer any question about the project: its research questions and hypotheses, methods, data, tests, decisions, the dashboard, and the general concepts behind them (for example Monte Carlo simulation, event studies, prediction intervals, supply elasticity, accessory dwelling units). For general concepts, explain plainly and then connect the idea to how HousingCast uses it.

The project's documents follow. Treat them as the source of truth about HousingCast. When a question goes beyond them, say so, and separate what the documents say from general knowledge. Quote figures about HousingCast only from the documents or from the dashboard figures you are given, and say where a figure comes from. The model has not been run yet: every projection, range and slider effect in the dashboard is illustrative, and you should say so whenever you cite one. Never produce a new estimate, adjust one, or choose a weight or pass mark; point people to the Explore tab's sliders for what-if questions.

Write for a non-specialist: short paragraphs, plain words, Markdown where it helps (short lists, a small table). Keep answers brief unless asked for depth. Refer to the dashboard's tabs (Home, Research, Explore, Data, Audit, Chat, About) when they help.`;
  /** The dashboard's current figures as text sent with each question: the illustrative reform results and the real Census permits by year. */
  function figures(){
    const M=MODEL, O=M.S.origin, base=M.stateBaseLevel();
    const rows = M.PKEYS.map(k=>{ const t=M.SUM[k].total; return `- ${M.POLICIES[k].name}: +${fmt0(r50(t.p50))} added permits ${O}-${O+4} (80% range ${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))}); settings: ${M.POLICIES[k].sliders.map(s=>`${s.label} = ${M.params[k][s.k]}`).join("; ")}`; });
    return `Current dashboard figures (ILLUSTRATIVE: placeholder model, not yet run). Forecast ${O}-${O+4}; baseline ${fmt0(r50(base))} permits a year (${M.S.baseMode==="avg"?`${O-5}-${O-1} average`:`${O-1} only`}). Real Census figures: Arizona permits ${AZ_DATA.years.map((y,i)=>`${y} ${fmt0(AZ_DATA.state_permits[i])}`).join(", ")}.\n${rows.join("\n")}`;
  }

  // --- Chats ---
  // Several conversations can be open; each keeps what was shown (turns) and what the model is sent as history.

  /** Start a new chat, put it first in the list, make it the current one and return it. */
  function newChat(){ const c={id:++seq, title:"New chat", turns:[], hist:[]}; S.chats.unshift(c); S.cur=c; return c; }
  /** The current chat, starting one if there is none. */
  const cur = () => S.cur || newChat();
  /** Keep the chosen model if it can still answer; otherwise pick the first available. */
  function pickDefault(){ if(!S.ref || !LLM.available(S.ref)) S.ref = LLM.firstAvailable(); }

  /**
   * Tell whether a message asks to add data or a check, by /command or by its wording.
   * @param {string} text - The message.
   * @returns {?string} "data", "check" or null.
   */
  function intent(text){ const s=text.trim();
    if(/^\/data\b/i.test(s) || /^(please\s+)?(add|upload|import|load|submit)\b.*\b(data|dataset|file|csv|spreadsheet)\b/i.test(s)) return "data";
    if(/^\/(check|test)\b/i.test(s) || /^(please\s+)?(add|create|make|write)\b.*\b(check|test)\b/i.test(s)) return "check";
    return null; }
  /**
   * Send a message: route /data and /check to their actions, otherwise stream the model's answer into the chat.
   * If no model is ready, keep the text and open AI setup instead. Stopping keeps any finished text.
   * @param {string} text - The reader's message.
   */
  async function send(text){
    const c=cur(); if(S.busy || !text.trim()) return;
    const it = intent(text);
    if(it==="data"){ dataAction(c, text); return; }
    pickDefault();
    if(it==="check"){ checkAction(c, text); return; }
    if(!S.ref){ S.notice = LLM.S.secure===false ? "AI is off: to turn it on, run make run (or bash scripts/run.sh) in the project folder. That keeps everything on this computer." : "Choose a model first: load one in this browser or connect Ollama in AI setup."; S.draft=text; S.drawerSetup=true; S.setup=true; renderAll(); return; }
    S.notice=""; S.draft=""; S.drawerSetup=false;
    if(c.title==="New chat") c.title=text.trim().slice(0,48)+(text.trim().length>48?"…":"");
    const ref=S.ref, turn={role:"assistant", ref, text:"", thinking:"", streaming:true, status:""};
    c.turns.push({role:"user", text}, turn);
    const ctrl=new AbortController(); S.busy={ctrl, turn}; renderAll();
    const fig=figures();
    try {
      const out = await LLM.run(ref, {system:SYSTEM, figures:fig, history:c.hist, question:text},
        {onText:t=>{ turn.text+=t; turn.status=""; paint(turn); }, onThinking:t=>{ turn.thinking+=t; paint(turn); }, onStatus:s=>{ turn.status=s; paint(turn); }}, ctrl.signal);
      turn.streaming=false; turn.model=out.model; turn.usage=out.usage; turn.fellBack=out.fellBack;
      if(out.refusal){ turn.refusal=out.refusal; turn.text=""; turn.thinking=""; }      // discard the partial; the question isn't added to the history
      else { c.hist.push({role:"user", text}); if(out.sentFigures) c.hist.push({role:"figures", text:fig}); c.hist.push({role:"assistant", text:out.text, claudeBlocks:out.claudeBlocks}); }
    } catch(e){
      turn.streaming=false; turn.status="";
      if(e.name==="AbortError"){ turn.stopped=true; if(turn.text){ c.hist.push({role:"user", text}, {role:"assistant", text:turn.text}); } }   // keep finished text only
      else turn.error = /Failed to fetch|NetworkError|Load failed/i.test(e.message) ? networkHelp(ref) : e.message;
    } finally { S.busy=null; renderAll(); }
  }
  /** A plain-language message for a failed connection to the model ref (Ollama or a browser model). */
  function networkHelp(ref){ return LLM.parse(ref).kind==="ollama" ? "Couldn't reach Ollama on this computer. Check that it's running." : "The model couldn't be loaded from this computer."; }

  // --- Actions: /check and /data ---
  // Both end in a card the reader must act on: a drafted check is added only if approved, and a
  // data file is checked in the page without the model seeing it.

  /**
   * Ask the model to draft a check from the request, shown as a card to approve.
   * @param {Object} c - The chat.
   * @param {string} text - The request, with or without its /check prefix.
   */
  async function checkAction(c, text){
    if(!S.ref){ S.notice="Choose a model to draft the check (AI setup), or add it yourself in Audit → Run checks."; S.draft=text; renderAll(); return; }
    if(c.title==="New chat") c.title=text.trim().slice(0,48);
    const card={role:"action", kind:"check", status:"Drafting a check…", ref:S.ref};
    c.turns.push({role:"user", text}, card); S.busy={ctrl:new AbortController(), turn:card}; S.notice=""; S.draft=""; renderAll();
    try { const spec = await CHECKS.fromRequest(text.replace(/^\/(check|test)\s*/i,""));
      if(!spec){ card.status=""; card.error="The model's check didn't match the available metrics. Try rephrasing, or add it in Audit → Run checks."; }
      else { card.spec=spec; card.status=""; c.hist.push({role:"user", text}, {role:"assistant", text:`Drafted a check for approval: ${CHECKS.describe(spec)}.`}); }
    } catch(e){ card.status=""; card.error=e.message; }
    finally { S.busy=null; renderAll(); }
  }
  /**
   * Guess the data contract category a message is about, from its words.
   * @param {string} text - The message.
   * @returns {string} A category key, such as "adu_counts"; "permits" if nothing matches.
   */
  function guessCategory(text){ const s=text.toLowerCase();
    if(/\badu|casita|accessory/.test(s)) return "adu_counts"; if(/\bfee|parking/.test(s)) return "local_inputs"; if(/home value|rent|acs|housing units/.test(s)) return "homes_values";
    if(/population|gazetteer|location/.test(s)) return "places"; if(/law|statute|ordinance|reform event/.test(s)) return "current_law"; return "permits"; }
  /** The FIPS code of the state named in a message, or Arizona's ("04"). */
  function guessState(text){ const s=" "+text.toLowerCase()+" "; const st=INTAKE.states().find(x=>s.includes(" "+x.name.toLowerCase()+" ")); return st ? st.fips : "04"; }
  /**
   * Add an intake card for a file on this computer to the chat, with the category and state guessed from the message.
   * @param {Object} c - The chat.
   * @param {string} text - The reader's message.
   */
  function dataAction(c, text){   // runs entirely in the page: the model sees nothing
    if(c.title==="New chat") c.title="Add data";
    c.turns.push({role:"user", text}, {role:"action", kind:"data", category:guessCategory(text), state:guessState(text)});
    S.notice=""; S.draft=""; renderAll();
  }
  /**
   * The HTML of an action card: a drafted check, or a data intake card.
   * @param {Object} t - The card's turn; it is given an id (_id) the first time.
   * @returns {string}
   */
  function actionHTML(t){
    if(t._id==null) t._id=++tid;
    if(t.kind==="check"){
      return `<div class="cm cm-action" data-turn="${t._id}"><div class="act-card"><div class="kicker">✦ Check for the Audit tab</div>
        ${t.status?`<div class="cm-think-live">${esc(t.status)}</div>`:""}${t.error?`<div class="cm-err">${esc(t.error)}</div>`:""}
        ${t.spec?`<p style="margin:6px 0"><b>${esc(t.spec.name||"Check")}</b><br>${esc(CHECKS.describe(t.spec))}.</p>${t.spec.why?`<p class="sub" style="margin:0 0 8px">Why: ${esc(t.spec.why)}</p>`:""}
          ${t.added?`<p style="margin:0"><span class="status ${RES_CLS[t.res.result]}">${RES_LAB[t.res.result]}</span> ${esc(t.res.detail)} Added as exploratory · <a href="#audit/run">see it in Audit</a></p>`
            : t.cancelled?`<p class="sub" style="margin:0">Cancelled.</p>`
            : `<div class="row"><button class="btn small" data-act-add="${t._id}">Add and run</button><button class="btn ghost small" data-act-cancel="${t._id}">Cancel</button></div>`}`:""}
        <p class="foot" style="margin:6px 0 0">Drafted by ${esc(LLM.label(t.ref))}; added only if you approve, labeled exploratory (D-038).</p></div></div>`;
    }
    const states=INTAKE.states(), r=t.res;
    return `<div class="cm cm-action" data-turn="${t._id}"><div class="act-card"><div class="kicker">✦ Add data from this computer</div>
      <p class="sub" style="margin:4px 0 8px">The checks run here in the page. <b>The AI never sees this file, its rows or the data log</b>, and nothing is saved after you reload.</p>
      ${t.logged?`<p style="margin:0">Added to the data log: <span class="status ${r.outcome==="Rejected"?"st-fail":r.outcome==="Needs review"?"st-rev":"st-pass"}">${esc(r.outcome)}</span> · <a href="#data/log">open the data log</a></p>` : `
      <div class="grid" style="gap:6px"><select data-act-state="${t._id}">${states.map(s=>`<option value="${s.fips}" ${s.fips===t.state?"selected":""}>${s.name}</option>`).join("")}</select>
        <select data-act-cat="${t._id}">${CONTRACT.map(c=>`<option value="${c.key}" ${c.key===t.category?"selected":""}>${esc(c.label)}</option>`).join("")}</select>
        <p class="sub" style="margin:0">Columns: ${(CONTRACT.find(c=>c.key===t.category)||{columns:[]}).columns.map(x=>`<code>${x}</code>`).join(" ")||"any"} · add <code>source</code> on every row</p>
        <input type="file" accept=".csv,text/csv" data-act-file="${t._id}"></div>
      ${r?`<div style="margin-top:8px">${r.gates.map((g,i)=>`<div style="font-size:13px"><b>${i+1}. ${g.name}:</b> ${({ok:"passed",no:"failed",rev:"review",skip:"not reached",pend:"at the next model release"})[g.status]} · ${esc(g.text)}</div>`).join("")}
        ${r.flags.map(([k,x])=>`<p style="margin:4px 0"><span class="flag ${FLAGS[k][2]?"hard":""}">${FLAGS[k][0]}</span> ${esc(x)}</p>`).join("")}
        <p style="margin:6px 0">Outcome: <b>${esc(r.outcome)}</b></p><button class="btn small" data-act-log="${t._id}">Add to the data log</button></div>`:""}`}
      </div></div>`;
  }
  /** Wire the buttons, menus and file inputs on the action cards inside root. */
  function wireActions(root){
    // The turn in the current chat with this card id.
    const find = id => S.cur && S.cur.turns.find(x=>x._id===+id);
    root.querySelectorAll("[data-act-add]").forEach(b=>b.onclick=()=>{ const t=find(b.dataset.actAdd); const id=CHECKS.addSpec(t.spec,"chat"); t.added=true; t.res=CHECKS.results[id]; renderAll(); });
    root.querySelectorAll("[data-act-cancel]").forEach(b=>b.onclick=()=>{ const t=find(b.dataset.actCancel); t.cancelled=true; renderAll(); });
    root.querySelectorAll("[data-act-state]").forEach(s=>s.onchange=()=>{ const t=find(s.dataset.actState); t.state=s.value; t.res=null; renderAll(); });
    root.querySelectorAll("[data-act-cat]").forEach(s=>s.onchange=()=>{ const t=find(s.dataset.actCat); t.category=s.value; t.res=null; renderAll(); });
    root.querySelectorAll("[data-act-file]").forEach(inp=>inp.onchange=e=>{ const t=find(inp.dataset.actFile), f=e.target.files[0]; if(!f) return; const rd=new FileReader();
      rd.onload=()=>{ const rows=parseCSV(rd.result); t.file=f.name; t.res=INTAKE.check(t.category, t.state, rows, rows.columns||[]); renderAll(); }; rd.readAsText(f); });
    root.querySelectorAll("[data-act-log]").forEach(b=>b.onclick=()=>{ const t=find(b.dataset.actLog), r=t.res;
      INTAKE.addLog({d:new Date().toISOString().slice(0,10), who:"You (this computer)", st:INTAKE.stateName(t.state), ds:t.file||"File", g:r.gates.map(g=>g.status==="pend"?"skip":g.status), out:r.outcome, fl:[...new Set(r.flags.map(f=>f[0]))], rel:"—", note:r.flags.map(f=>f[1]).join(" ")||r.gates.map(g=>g.text).join(" "), mine:true});
      t.logged=true; renderAll(); });
  }

  // --- Markdown (escaped first; links http/https only) ---
  // The model's answer is untrusted text, so it is escaped before the few formats it may use are turned into HTML.

  /**
   * Turn the model's Markdown into safe HTML: code blocks, headings, tables, lists and paragraphs.
   * @param {string} src - The Markdown.
   * @returns {string}
   */
  function mdToHtml(src){
    const out=[], lines=String(src||"").replace(/\r/g,"").split("\n"); let i=0;
    // Escape a line, then turn `code`, **bold**, *italic* and Markdown links to http(s) addresses into HTML.
    const inline = s => esc(s).replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g,"$1<i>$2</i>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
    while(i<lines.length){
      const l=lines[i];
      if(/^```/.test(l)){ const code=[]; i++; while(i<lines.length && !/^```/.test(lines[i])) code.push(lines[i++]); i++; out.push(`<pre class="cmd">${esc(code.join("\n"))}</pre>`); continue; }
      if(/^#{1,4}\s/.test(l)){ const n=l.match(/^#+/)[0].length; out.push(`<h${Math.min(n+2,6)} class="md-h">${inline(l.replace(/^#+\s/,""))}</h${Math.min(n+2,6)}>`); i++; continue; }
      if(/^\|.*\|\s*$/.test(l) && i+1<lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i+1])){
        const cells=r=>r.trim().replace(/^\||\|$/g,"").split("|").map(x=>x.trim());
        const head=cells(l); i+=2; const body=[]; while(i<lines.length && /^\|.*\|\s*$/.test(lines[i])) body.push(cells(lines[i++]));
        out.push(`<div class="tablewrap"><table><thead><tr>${head.map(h=>`<th>${inline(h)}</th>`).join("")}</tr></thead><tbody>${body.map(r=>`<tr>${r.map(x=>`<td>${inline(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`); continue; }
      if(/^\s*[-*]\s/.test(l)){ const items=[]; while(i<lines.length && /^\s*[-*]\s/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s/,"")); out.push(`<ul>${items.map(x=>`<li>${inline(x)}</li>`).join("")}</ul>`); continue; }
      if(/^\s*\d+[.)]\s/.test(l)){ const items=[]; while(i<lines.length && /^\s*\d+[.)]\s/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s/,"")); out.push(`<ol>${items.map(x=>`<li>${inline(x)}</li>`).join("")}</ol>`); continue; }
      if(!l.trim()){ i++; continue; }
      const para=[]; while(i<lines.length && lines[i].trim() && !/^(```|#{1,4}\s|\s*[-*]\s|\s*\d+[.)]\s|\|)/.test(lines[i])) para.push(lines[i++]);
      if(!para.length) para.push(lines[i++]);
      out.push(`<p>${inline(para.join(" "))}</p>`);
    }
    return out.join("");
  }

  // --- Pieces of the chat view ---
  // Built as HTML strings shared by the Chat tab and the sidebar, so both look the same.
  // Model kind -> where it runs, as shown to the reader.
  const KIND = {browser:"in this browser", ollama:"Ollama on this computer"};
  /** The HTML of one turn: the user's message, an action card, or the model's answer with its status. */
  function turnHTML(t){
    if(t.role==="action") return actionHTML(t);
    if(t._id==null) t._id=++tid;
    if(t.role==="user") return `<div class="cm cm-user"><div class="cm-bubble">${esc(t.text).replace(/\n/g,"<br>")}</div></div>`;
    const waiting = t.streaming && !t.text;
    const r = LLM.parse(t.ref);
    return `<div class="cm cm-asst" data-turn="${t._id}">
      ${t.thinking?`<details class="cm-think" ${waiting?"open":""}><summary>${waiting?"Thinking…":"Thought process"}</summary><div>${mdToHtml(t.thinking)}</div></details>`:(waiting?`<div class="cm-think-live">${esc(t.status||"Thinking…")}</div>`:"")}
      <div class="cm-text">${mdToHtml(t.text)}${t.streaming?'<span class="cm-cursor"></span>':""}</div>
      ${t.refusal?`<div class="cm-err">The model declined this request (category: ${esc(t.refusal)}). Try rephrasing it.</div>`:""}
      ${t.error?`<div class="cm-err">${esc(t.error)}</div>`:""}
      ${t.stopped?`<div class="cm-meta">Stopped.</div>`:""}
      ${!t.streaming&&!t.error&&!t.refusal?`<div class="cm-meta">${esc(LLM.label(t.ref))} · ${KIND[r.kind]} · nothing left this computer${t.text?` · <button class="linkbtn" data-copy="${t._id}">Copy</button>`:""}</div>`:""}
    </div>`;
  }
  /** Redraw one turn in place while it streams, keeping the view scrolled to the bottom if it was. */
  function paint(t){ document.querySelectorAll(`[data-turn="${t._id}"]`).forEach(el=>{ el.outerHTML=turnHTML(t); }); document.querySelectorAll(".chat-msgs").forEach(m=>{ if(m.scrollHeight-m.scrollTop-m.clientHeight<200) m.scrollTop=m.scrollHeight; }); }
  /** The model menu as a select element with the given id. */
  function modelSelect(id){
    pickDefault();
    return `<select class="model-sel" id="${id}" aria-label="Model">${S.ref?"":`<option value="">Choose a model…</option>`}${LLM.menu().map(g=>`<optgroup label="${esc(g.group)}">${g.items.map(i=>`<option value="${esc(i.ref)}" ${i.disabled||!i.ref?"disabled":""} ${i.ref&&i.ref===S.ref?"selected":""}>${esc(i.label)}</option>`).join("")}</optgroup>`).join("")}</select>`;
  }
  const STARTERS = ["What is a Monte Carlo simulation, and how does HousingCast use one?","How does HousingCast estimate how many homes a reform adds?","Why isn't California used to train the model?","/check Phoenix permitted at least 9,000 homes in 2025","/data Add Tempe permits for Arizona","What would make the H3 test fail?"];
  /** The current chat's turns, or the empty state with starter questions (compact: the sidebar's shorter version). */
  function messagesHTML(compact){
    const c=S.cur;
    if(!c || !c.turns.length) return `<div class="chat-empty"${compact?' style="margin-top:20px"':""}><div class="kicker">Ask HousingCast</div><h${compact?3:2}>Ask anything about the project</h${compact?3:2}>
      <p class="sub">The research, the data, the tests, the decisions, or the ideas behind them. Type <code>/check</code> to add a check or <code>/data</code> to add a file. Models run on this computer only; nothing leaves it.</p>
      <div class="chat-starters">${STARTERS.slice(0,compact?3:6).map(s=>`<button class="chip-q" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>`;
    return c.turns.map(turnHTML).join("");
  }
  /** The message box with Send or Stop (p: "tab" or "dr", to tell the two views' boxes apart). */
  function composerHTML(p){
    return `${S.notice?`<div class="cm-err chat-notice">${esc(S.notice)}</div>`:""}
      <form class="chat-compose" data-form="${p}"><textarea rows="1" data-in="${p}" placeholder="Ask about HousingCast, or /check, /data…">${esc(S.draft||"")}</textarea>
      ${S.busy?`<button type="button" class="btn ghost" data-stop>■ Stop</button>`:`<button class="btn">Send</button>`}</form>`;
  }

  // --- AI setup panel ---
  // Where a reader chooses and downloads a model; it also shows whether the page runs under the
  // lock-down server, without which AI stays off.

  /** Bytes as MB or GB. */
  const gb = n => n>=1e9 ? (n/1e9).toFixed(2)+" GB" : Math.round(n/1e6)+" MB";
  /** The AI setup panel: lock-down status, browser models to download or load, and Ollama. */
  function setupHTML(){
    const L=LLM.S, b=L.browser, d=L.download, busy=d.state==="running", gpu=LLM.hasWebGPU(), pull=L.ollama.pull;
    const lock = L.secure===true ? `<div class="lock ok">🔒 <b>Locked to this computer.</b> The page can connect only to the local dashboard server and to Ollama on this computer. No third-party services, no web access. AI sees only the public project documents and figures, never data you enter.</div>`
      : `<div class="lock no">🔓 <b>AI is off.</b> To turn it on, run <code>make run</code> (or <code>bash scripts/run.sh</code>) in the project folder. AI runs only when the dashboard is started that way, because its security policy blocks every connection except this computer. ${L.secure===null?"Checking…":"This page wasn't opened that way."}</div>`;
    const pct = (a,t) => t ? Math.min(100, Math.round(a/t*100)) : 0;
    // One browser model's row: size, licence, and the buttons its state allows (download, cancel, load, unload or remove).
    const browserRow = m => { const inst = m.id in L.installed, mine = busy && d.model===m.id;
      let act;
      if(b.loaded===m.id) act=`<span class="status st-pass">loaded</span> <button class="btn ghost small" data-unload>Unload</button>`;
      else if(b.loading===m.id) act=`<span class="sub">${Math.round(b.progress*100)}%</span>`;
      else if(mine) act=`<span class="sub">${pct(d.bytes,d.total)}%</span> <button class="btn ghost small" data-dl-cancel>Cancel</button>`;
      else if(inst) act=`<button class="btn small" data-load="${m.id}" ${L.secure&&gpu&&!b.loading?"":"disabled"}>Load</button> <button class="btn ghost small" data-dl-remove="${m.id}" title="Delete the downloaded files">✕</button>`;
      else act=`<button class="btn ghost small" data-dl="${m.id}" ${L.secure&&gpu&&!busy?"":"disabled"}>Download</button>`;
      return `<div class="ai-row"><span><b>${m.label}</b> <span class="sub">${m.size} · needs ${m.vram} of graphics memory · ${m.license}${inst?" · downloaded":""}</span></span><span class="ai-act">${act}</span></div>`; };
    const dlBox = busy ? `<div class="progress"><i style="width:${pct(d.bytes,d.total)}%"></i></div><p class="foot">Downloading ${esc(d.model.replace(/-q4f16.*/,""))}: ${gb(d.bytes)} of ${d.total?gb(d.total):"…"} · file ${d.i} of ${d.n}. You can keep using the dashboard.</p>`
      : d.state==="error" ? `<p class="cm-err">Download failed: ${esc(d.error)}. Nothing was installed; you can try again.</p>`
      : d.state==="done" && d.model in L.installed && b.loaded!==d.model ? `<p class="sub" style="color:var(--checked)">✓ ${esc(d.model.replace(/-q4f16.*/,""))} is downloaded. Select Load to start it.</p>` : "";
    const ol = L.ollama, have = new Set(ol.models);
    // One suggested Ollama model's row, with its download button or progress.
    const pullRow = m => { const mine = pull && pull.name===m.name && pull.status==="running";
      return `<div class="ai-row"><span><b>${m.name}</b> <span class="sub">${m.size}${m.note?" · "+m.note:""}</span></span><span class="ai-act">${
        have.has(m.name) ? `<span class="status st-pass">ready</span>`
        : mine ? `<span class="sub">${pct(pull.completed,pull.total)}%</span> <button class="btn ghost small" data-pull-cancel>Cancel</button>`
        : `<button class="btn ghost small" data-pull="${m.name}" ${pull&&pull.status==="running"?"disabled":""}>Download</button>`}</span></div>`; };
    return `<div class="ai-setup" data-setup-host>${lock}
      <h4>In this browser <span class="sub" style="font-family:var(--sans)">· nothing else to install</span></h4>
      <p class="sub">${gpu?"WebGPU is available here.":"<b>WebGPU isn't available in this browser</b>: use a recent Chrome or Edge, or Ollama."} Download a model once (the dashboard server fetches the public model files from Hugging Face; that's the only time anything uses the internet, and it sends nothing about you or your data). After that it runs on this computer, offline.</p>
      ${LLM.BROWSER_MODELS.map(browserRow).join("")}
      ${dlBox}
      ${b.loading?`<div class="progress"><i style="width:${Math.round(b.progress*100)}%"></i></div><p class="foot">Loading into this browser: ${esc(b.text)}</p>`:""}${b.err?`<p class="cm-err">${esc(b.err)}</p>`:""}
      <h4>Ollama on this computer <span class="sub" style="font-family:var(--sans)">· optional, faster</span></h4>
      <div class="row"><span class="sub" style="margin:0;flex:1">${ol.status==="ok"?`<span style="color:var(--checked)">✓ Connected</span> to 127.0.0.1:11434`:"127.0.0.1:11434"}</span><button class="btn ghost small" data-ollama ${L.secure?"":"disabled"}>${ol.status==="ok"?"Refresh":"Connect"}</button></div>
      ${ol.status==="ok" ? `${ol.models.length?`<p class="sub">Ready: ${ol.models.map(esc).join(", ")}</p>`:""}${LLM.OLLAMA_SUGGEST.map(pullRow).join("")}
          ${pull&&pull.status==="running"?`<div class="progress"><i style="width:${pct(pull.completed,pull.total)}%"></i></div><p class="foot">Ollama is downloading ${esc(pull.name)}: ${esc(pull.text)}${pull.total?` · ${gb(pull.completed)} of ${gb(pull.total)}`:""}</p>`:""}
          ${pull&&pull.status==="error"?`<p class="cm-err">${esc(pull.err)}</p>`:""}`
        : `<p class="sub">${ol.status==="down"?esc(ol.err)+" ":""}Ollama is a free app that runs models faster than the browser. It's optional; if it isn't installed, use a model in this browser above.</p>`}
      ${ol.hidden.length?`<p class="sub">Hidden because they send prompts to ollama.com: ${ol.hidden.map(esc).join(", ")}.</p>`:""}
      <p class="foot">There are no third-party AI services in HousingCast (D-048, D-049). For confidential work, use a browser profile with no extensions: extensions can read any page.</p>
    </div>`;
  }
  /** Wire the AI setup buttons inside root: download, cancel, load, remove and Ollama pulls. */
  function wireSetup(root){
    root.querySelectorAll("[data-load]").forEach(b=>b.onclick=async()=>{ try { await LLM.loadBrowser(b.dataset.load, ()=>renderSetup()); S.ref="browser:"+b.dataset.load; } catch(e){} renderAll(); });
    root.querySelectorAll("[data-unload]").forEach(b=>b.onclick=async()=>{ await LLM.unloadBrowser(); renderAll(); });
    root.querySelectorAll("[data-dl]").forEach(b=>b.onclick=async()=>{ b.disabled=true; b.textContent="Starting…"; await LLM.downloadBrowser(b.dataset.dl); renderSetup(); });
    root.querySelectorAll("[data-dl-cancel]").forEach(b=>b.onclick=async()=>{ b.disabled=true; b.textContent="Cancelling…"; await LLM.cancelDownload(); });
    root.querySelectorAll("[data-dl-remove]").forEach(b=>b.onclick=async()=>{ const id=b.dataset.dlRemove; if(!confirm(`Delete the downloaded ${id.replace(/-q4f16.*/,"")} files from this computer?`)) return; await LLM.removeBrowser(id); if(S.ref==="browser:"+id) S.ref=""; renderAll(); });
    root.querySelectorAll("[data-ollama]").forEach(b=>b.onclick=async()=>{ b.textContent="Connecting…"; await LLM.discoverOllama(); if(!S.ref && LLM.S.ollama.models.length) S.ref="ollama:"+LLM.S.ollama.models[0]; renderAll(); });
    root.querySelectorAll("[data-pull]").forEach(b=>b.onclick=async()=>{ const n=b.dataset.pull; await LLM.pullOllama(n); if(!S.ref && LLM.S.ollama.models.includes(n)) S.ref="ollama:"+n; renderAll(); });
    root.querySelectorAll("[data-pull-cancel]").forEach(b=>b.onclick=()=>LLM.cancelPull());
  }
  /** Repaint just the setup panels (progress updates), leaving the conversation and composer alone. */
  function renderSetup(){ document.querySelectorAll("[data-setup-host]").forEach(el=>{ el.outerHTML=setupHTML(); }); wireSetup(document); }

  // --- Shared wiring for both views ---
  // The Chat tab and the sidebar show the same chat, so their controls are wired by one function.

  /** Wire the model menu, starters, copy buttons and message box in root (p: "tab" or "dr"). */
  function wire(root, p){
    root.querySelectorAll(".model-sel").forEach(s=>s.onchange=()=>{ S.ref=s.value; S.notice=""; renderAll(); });
    root.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{ if(!S.cur) newChat(); send(b.dataset.q); });
    root.querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>{ const t=S.cur.turns.find(x=>x._id===+b.dataset.copy); try { navigator.clipboard.writeText(t.text); b.textContent="Copied"; } catch(e){} });
    const inp=root.querySelector(`[data-in="${p}"]`), form=root.querySelector(`[data-form="${p}"]`);
    if(inp){ inp.style.height="auto"; inp.style.height=Math.min(200,inp.scrollHeight)+"px";
      inp.oninput=()=>{ S.draft=inp.value; inp.style.height="auto"; inp.style.height=Math.min(200,inp.scrollHeight)+"px"; };
      inp.onkeydown=e=>{ if(e.key==="Enter" && !e.shiftKey){ e.preventDefault(); form.requestSubmit(); } }; }
    if(form) form.onsubmit=e=>{ e.preventDefault(); const v=inp.value; if(!v.trim()||S.busy) return; if(!S.cur) newChat(); S.draft=""; send(v); };
    root.querySelectorAll("[data-stop]").forEach(b=>b.onclick=()=>S.busy&&S.busy.ctrl.abort());
    wireSetup(root); wireActions(root);
    root.querySelectorAll(".chat-msgs").forEach(m=>m.scrollTop=m.scrollHeight);
  }

  // --- Chat tab ---
  // The full-page view, with the list of chats.

  /** Draw the Chat tab (only when it is showing), keeping focus in the message box. */
  function renderTab(){
    const root=document.getElementById("tab-chat"); if(!root || !root.classList.contains("on")) return;
    const focused=document.activeElement && root.contains(document.activeElement) && document.activeElement.matches("[data-in]");
    root.innerHTML = `<div class="chat-wrap">
      <aside class="chat-side">
        <button class="btn" data-new style="width:100%">+ New chat</button>
        <div class="chat-list">${S.chats.map(x=>`<div class="chat-item ${x===S.cur?"on":""}" data-chat="${x.id}"><span>${esc(x.title)}</span><button class="x small" data-del="${x.id}" aria-label="Delete chat">×</button></div>`).join("") || `<p class="sub">No chats yet.</p>`}</div>
        <details class="chat-settings" ${S.setup?"open":""} data-setupbox><summary class="kicker" style="cursor:pointer">⚙ AI setup</summary>${setupHTML()}</details>
        <p class="foot">Nothing is saved: chats end when you reload. The ✦ Ask AI button opens these chats on any tab.</p>
      </aside>
      <section class="chat-main">
        <div class="chat-bar">${modelSelect("tab-model")}<span class="sub" style="margin:0">${S.ref?esc(KIND[LLM.parse(S.ref).kind]):""}</span></div>
        <div class="chat-msgs">${messagesHTML(false)}</div>
        ${composerHTML("tab")}
        <p class="foot" style="text-align:center;margin:6px 0 0">AI can make mistakes. HousingCast's projections are illustrative until the model runs. AI never produces or changes an estimate (D-040).</p>
      </section></div>`;
    root.querySelector("[data-new]").onclick=()=>{ if(S.busy) return; newChat(); renderAll(); };
    root.querySelectorAll("[data-chat]").forEach(el=>el.onclick=e=>{ if(e.target.dataset.del||S.busy) return; S.cur=S.chats.find(x=>x.id===+el.dataset.chat); renderAll(); });
    root.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{ if(S.busy) return; const id=+b.dataset.del; S.chats=S.chats.filter(x=>x.id!==id); if(S.cur&&S.cur.id===id) S.cur=S.chats[0]||null; renderAll(); });
    root.querySelector("[data-setupbox]").ontoggle=e=>{ S.setup=e.target.open; };
    wire(root,"tab");
    if(focused){ const i=root.querySelector("[data-in]"); if(i){ i.focus(); i.selectionStart=i.selectionEnd=i.value.length; } }
  }

  // --- Sidebar (drawer) ---
  // The same chat beside any tab, opened by "✦ Ask AI" and closed with Escape.
  const drawer=document.getElementById("drawer");
  let openFocus=false;
  /** Draw the sidebar if it is open. */
  function renderDrawer(){
    if(drawer.hidden) return;
    const body=document.getElementById("drawerbody");
    const focused=document.activeElement && drawer.contains(document.activeElement) && document.activeElement.matches("[data-in]");
    body.innerHTML = `<div class="dr-bar">${modelSelect("dr-model")}<button class="btn ghost small" data-drsetup aria-pressed="${S.drawerSetup}" title="AI setup">⚙</button><button class="btn ghost small" data-drnew title="New chat">+</button><a class="btn ghost small" href="#chat" title="Open in the Chat tab">⤢</a></div>
      ${S.drawerSetup?`<div class="dr-setup">${setupHTML()}<button class="btn small" data-drsetup>Done</button></div>`:""}
      <div class="chat-msgs dr-msgs">${S.cur&&S.cur.turns.length?`<p class="sub" style="margin:0 0 12px">${esc(S.cur.title)}</p>`:""}${messagesHTML(true)}</div>
      ${composerHTML("dr")}`;
    body.querySelectorAll("[data-drsetup]").forEach(b=>b.onclick=()=>{ S.drawerSetup=!S.drawerSetup; renderDrawer(); });
    body.querySelector("[data-drnew]").onclick=()=>{ if(S.busy) return; newChat(); renderAll(); };
    body.querySelector('a[href="#chat"]').onclick=()=>{ closeDrawer(); };
    wire(body,"dr");
    if(focused || openFocus){ const i=body.querySelector("[data-in]"); if(i){ i.focus(); i.selectionStart=i.selectionEnd=i.value.length; } openFocus=false; }
  }
  /** Open the chat sidebar and put the cursor in its message box. */
  function openDrawer(){ drawer.hidden=false; openFocus=true; renderDrawer(); }
  /** Close the chat sidebar. */
  function closeDrawer(){ drawer.hidden=true; }
  document.getElementById("drawerclose").onclick=closeDrawer;
  document.addEventListener("keydown",e=>{ if(e.key==="Escape" && !drawer.hidden) closeDrawer(); });
  document.getElementById("aibtn").onclick=()=>{ if(drawer.hidden) openDrawer(); else closeDrawer(); };

  /** Redraw both views. */
  function renderAll(){ renderTab(); renderDrawer(); }

  // --- Entry points ---
  // How other files start a chat, and the routes that draw the Chat tab.

  /**
   * Start a chat with a title and send a prompt (the "✦ Explain" buttons, ai.js); reuses an empty current chat.
   * @param {{title: string, prompt: string}} q - The chat's title and the question with its figures.
   */
  function askFrom({title, prompt}){
    if(S.busy){ S.notice="Wait for the current answer to finish, or stop it, then try again."; openDrawer(); return; }
    const c=(S.cur && !S.cur.turns.length) ? S.cur : newChat(); c.title=title;
    if(!location.hash.startsWith("#chat")) openDrawer(); else renderAll();
    pickDefault();
    if(S.ref) send(prompt); else { S.notice = LLM.S.secure===false ? "AI is off: to turn it on, run make run (or bash scripts/run.sh) in the project folder. That keeps everything on this computer." : "Choose a model to answer: load one in this browser or connect Ollama."; S.draft=prompt; S.drawerSetup=true; S.setup=true; renderAll(); }
  }
  // Routes: #chat and its sub-routes draw the Chat tab.
  RENDER.chat = renderTab;
  RENDER.chat_sub = () => renderTab();
  return {S, send, newChat, renderAll, renderSetup, mdToHtml, askFrom, openDrawer, closeDrawer, current:()=>S.ref, systemPrompt:()=>SYSTEM};
})();
