"use strict";
/* Chat (D-045, D-047): one set of chats, shown in the Chat tab and in the sidebar that the "✦ Ask AI"
   button opens on any tab. Any model from the three kinds in llm.js can answer. Nothing is saved:
   chats and keys end when the page reloads. AI explains and never produces an estimate (D-040). */
const CHAT = (function(){
  const S = { chats:[], cur:null, ref:"", busy:null, notice:"", draft:"", setup:false, drawerSetup:false };
  let seq=0, tid=0;

  const SYSTEM = `You are the HousingCast assistant, inside the HousingCast dashboard. HousingCast is an open-source research tool and dashboard that estimates how state housing reforms (an ADU extension, parking reform, a development fee cut) would change the number of homes permitted over five years, starting with Arizona. It is an entry in the Housing Data and Technology Innovation Challenge. The people asking are legislators, judges, reviewers, researchers and the project team.

Answer any question about the project: its research questions and hypotheses, methods, data, tests, decisions, the dashboard, and the general concepts behind them (for example Monte Carlo simulation, event studies, prediction intervals, supply elasticity, accessory dwelling units). For general concepts, explain plainly and then connect the idea to how HousingCast uses it.

The project's documents follow. Treat them as the source of truth about HousingCast. When a question goes beyond them, say so, and separate what the documents say from general knowledge. Quote figures about HousingCast only from the documents or from the dashboard figures you are given, and say where a figure comes from. The model has not been run yet: every projection, range and slider effect in the dashboard is illustrative, and you should say so whenever you cite one. Never produce a new estimate, adjust one, or choose a weight or pass mark; point people to the Explore tab's sliders for what-if questions.

Write for a non-specialist: short paragraphs, plain words, Markdown where it helps (short lists, a small table). Keep answers brief unless asked for depth. Refer to the dashboard's tabs (Home, Research, Explore, Data, Audit, Chat, About) when they help.`;
  function figures(){
    const M=MODEL, O=M.S.origin, base=M.stateBaseLevel();
    const rows = M.PKEYS.map(k=>{ const t=M.SUM[k].total; return `- ${M.POLICIES[k].name}: +${fmt0(r50(t.p50))} added permits ${O}-${O+4} (80% range ${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))}); settings: ${M.POLICIES[k].sliders.map(s=>`${s.label} = ${M.params[k][s.k]}`).join("; ")}`; });
    return `Current dashboard figures (ILLUSTRATIVE: placeholder model, not yet run). Forecast ${O}-${O+4}; baseline ${fmt0(r50(base))} permits a year (${M.S.baseMode==="avg"?`${O-5}-${O-1} average`:`${O-1} only`}). Real Census figures: Arizona permits ${AZ_DATA.years.map((y,i)=>`${y} ${fmt0(AZ_DATA.state_permits[i])}`).join(", ")}.\n${rows.join("\n")}`;
  }

  /* ---------------------------------------------------------------- chats */
  function newChat(){ const c={id:++seq, title:"New chat", turns:[], hist:[]}; S.chats.unshift(c); S.cur=c; return c; }
  const cur = () => S.cur || newChat();
  function pickDefault(){ if(!S.ref || !LLM.available(S.ref)) S.ref = LLM.firstAvailable(); }

  async function send(text){
    const c=cur(); if(S.busy || !text.trim()) return;
    pickDefault();
    if(!S.ref){ S.notice="Choose a model first: open AI setup to load a browser model, connect Ollama, or add an API key."; S.draft=text; S.drawerSetup=true; S.setup=true; renderAll(); return; }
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
  function networkHelp(ref){ const r=LLM.parse(ref);
    if(r.kind==="ollama") return "Couldn't reach Ollama. Check that it's running; if it is, the browser is being blocked: quit Ollama and start it with OLLAMA_ORIGINS=* ollama serve.";
    return "Couldn't reach the provider. Check your connection. Some providers block requests from pages opened straight from disk: serve the folder (python3 -m http.server in design/mockups/) and open v4/index.html from http://localhost:8000."; }

  /* ---------------------------------------------------------------- markdown (escaped first; links http/https only) */
  function mdToHtml(src){
    const out=[], lines=String(src||"").replace(/\r/g,"").split("\n"); let i=0;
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

  /* ---------------------------------------------------------------- pieces */
  const KIND = {browser:"in this browser", ollama:"Ollama on this computer", api:"API"};
  function turnHTML(t){
    if(t._id==null) t._id=++tid;
    if(t.role==="user") return `<div class="cm cm-user"><div class="cm-bubble">${esc(t.text).replace(/\n/g,"<br>")}</div></div>`;
    const waiting = t.streaming && !t.text;
    const r = LLM.parse(t.ref), u=t.usage;
    return `<div class="cm cm-asst" data-turn="${t._id}">
      ${t.thinking?`<details class="cm-think" ${waiting?"open":""}><summary>${waiting?"Thinking…":"Thought process"}</summary><div>${mdToHtml(t.thinking)}</div></details>`:(waiting?`<div class="cm-think-live">${esc(t.status||"Thinking…")}</div>`:"")}
      <div class="cm-text">${mdToHtml(t.text)}${t.streaming?'<span class="cm-cursor"></span>':""}</div>
      ${t.refusal?`<div class="cm-err">The model declined this request (category: ${esc(t.refusal)}). Try rephrasing it.</div>`:""}
      ${t.error?`<div class="cm-err">${esc(t.error)}</div>`:""}
      ${t.stopped?`<div class="cm-meta">Stopped.</div>`:""}
      ${!t.streaming&&!t.error&&!t.refusal?`<div class="cm-meta">${esc(LLM.label(t.ref))} · ${KIND[r.kind]}${t.fellBack?" · answered by a fallback model":""}${u&&u.input_tokens!=null?` · ${fmt(u.input_tokens)} in${u.cache_read_input_tokens?` (+${fmt(u.cache_read_input_tokens)} cached)`:u.cache_creation_input_tokens?` (+${fmt(u.cache_creation_input_tokens)} written to cache)`:""} · ${fmt(u.output_tokens||0)} out`:""}${t.text?` · <button class="linkbtn" data-copy="${t._id}">Copy</button>`:""}</div>`:""}
    </div>`;
  }
  function paint(t){ document.querySelectorAll(`[data-turn="${t._id}"]`).forEach(el=>{ el.outerHTML=turnHTML(t); }); document.querySelectorAll(".chat-msgs").forEach(m=>{ if(m.scrollHeight-m.scrollTop-m.clientHeight<200) m.scrollTop=m.scrollHeight; }); }
  function modelSelect(id){
    pickDefault();
    return `<select class="model-sel" id="${id}" aria-label="Model">${S.ref?"":`<option value="">Choose a model…</option>`}${LLM.menu().map(g=>`<optgroup label="${esc(g.group)}">${g.items.map(i=>`<option value="${esc(i.ref)}" ${i.disabled||!i.ref?"disabled":""} ${i.ref&&i.ref===S.ref?"selected":""}>${esc(i.label)}</option>`).join("")}</optgroup>`).join("")}</select>`;
  }
  const STARTERS = ["What is a Monte Carlo simulation, and how does HousingCast use one?","How does HousingCast estimate how many homes a reform adds?","Why isn't California used to train the model?","What does the ADU extension change compared with HB 2720?","How do I add a new state?","What would make the H3 test fail?"];
  function messagesHTML(compact){
    const c=S.cur;
    if(!c || !c.turns.length) return `<div class="chat-empty"${compact?' style="margin-top:20px"':""}><div class="kicker">Ask HousingCast</div><h${compact?3:2}>Ask anything about the project</h${compact?3:2}>
      <p class="sub">The research, the data, the tests, the decisions, or the ideas behind them. Choose a model above: one in this browser, on Ollama, or through an API.</p>
      <div class="chat-starters">${STARTERS.slice(0,compact?3:6).map(s=>`<button class="chip-q" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>`;
    return c.turns.map(turnHTML).join("");
  }
  function composerHTML(p){
    return `${S.notice?`<div class="cm-err chat-notice">${esc(S.notice)}</div>`:""}
      <form class="chat-compose" data-form="${p}"><textarea rows="1" data-in="${p}" placeholder="Ask about HousingCast…  (Enter to send)">${esc(S.draft||"")}</textarea>
      ${S.busy?`<button type="button" class="btn ghost" data-stop>■ Stop</button>`:`<button class="btn">Send</button>`}</form>`;
  }

  /* ---------------------------------------------------------------- AI setup panel */
  function setupHTML(){
    const L=LLM.S, b=L.browser;
    return `<div class="ai-setup">
      <h4>In this browser</h4>
      <p class="sub">${LLM.hasWebGPU()?"WebGPU is available here.":"<b>WebGPU isn't available in this browser</b>: use a recent Chrome or Edge, or choose Ollama or an API."} The first load downloads the model (needs internet); after that it's cached and runs offline. Nothing you type leaves this computer.</p>
      ${LLM.BROWSER_MODELS.map(m=>`<div class="ai-row"><span><b>${m.label}</b> <span class="sub">${m.size} · needs ${m.vram} of graphics memory · ${m.license}</span></span>
        ${b.loaded===m.id?`<span class="status st-pass">loaded</span> <button class="btn ghost small" data-unload>Unload</button>`:b.loading===m.id?`<span class="sub">${Math.round(b.progress*100)}%</span>`:`<button class="btn ghost small" data-load="${m.id}" ${LLM.hasWebGPU()&&!b.loading?"":"disabled"}>Load</button>`}</div>`).join("")}
      ${b.loading?`<div class="progress"><i style="width:${Math.round(b.progress*100)}%"></i></div><p class="foot">${esc(b.text)}</p>`:""}${b.err?`<p class="cm-err">${esc(b.err)}</p>`:""}
      <h4>Ollama on this computer</h4>
      <div class="row"><input type="text" data-ollama-url value="${esc(L.ollama.url)}" style="flex:1"><button class="btn ghost small" data-ollama>Connect</button></div>
      <p class="sub">${L.ollama.status==="ok"?`<span style="color:var(--checked)">✓ Connected</span>: ${L.ollama.models.length?L.ollama.models.map(esc).join(", "):"no models yet. Pull one, for example <code>ollama pull qwen3:4b</code>"}`:L.ollama.status==="down"?esc(L.ollama.err):"Install Ollama, pull a model (for example <code>ollama pull qwen3:4b</code>), then Connect. If the browser is blocked, start it with <code>OLLAMA_ORIGINS=* ollama serve</code>."}</p>
      <h4>Third-party APIs</h4>
      <p class="sub">Keys stay in this page's memory only: never saved, sent only to that provider, gone when you reload. Cloud models get the full project documents with each question.</p>
      ${Object.entries(LLM.API).map(([p,a])=>`<div class="ai-api">
        <div class="row between"><b>${a.label}</b><span class="sub" style="margin:0">${L.keys[p]?'<span style="color:var(--checked)">✓ key set</span> <button class="linkbtn" data-forget="'+p+'">forget</button>':""}</span></div>
        ${p==="custom"?`<input type="text" data-custom-base placeholder="Base URL, e.g. https://api.groq.com/openai/v1" value="${esc(L.custom.base)}"><input type="text" data-custom-model placeholder="Model name" value="${esc(L.custom.model)}">`:""}
        <div class="row"><input type="password" data-key="${p}" placeholder="${L.keys[p]?"••••••••":esc(a.keyHint||"API key")}" autocomplete="off" style="flex:1">${p!=="anthropic"&&p!=="custom"?`<button class="btn ghost small" data-list="${p}" ${L.keys[p]?"":"disabled"}>Load models</button>`:""}</div>
        ${p!=="anthropic"&&p!=="custom"&&(L.models[p]||[]).length?`<p class="foot">${L.models[p].length} models available.</p>`:""}${L.modelErr[p]?`<p class="cm-err">${esc(L.modelErr[p])}</p>`:""}
        ${p==="anthropic"&&L.keys[p]?`<label class="sub" style="margin:4px 0 0">Effort <select data-effort>${["low","medium","high"].map(e=>`<option ${e===L.effort?"selected":""}>${e}</option>`).join("")}</select></label>`:""}
      </div>`).join("")}
    </div>`;
  }
  function wireSetup(root){
    root.querySelectorAll("[data-load]").forEach(b=>b.onclick=async()=>{ try { await LLM.loadBrowser(b.dataset.load, ()=>renderAll()); S.ref="browser:"+b.dataset.load; } catch(e){} renderAll(); });
    root.querySelectorAll("[data-unload]").forEach(b=>b.onclick=async()=>{ await LLM.unloadBrowser(); renderAll(); });
    root.querySelectorAll("[data-ollama]").forEach(b=>b.onclick=async()=>{ const u=root.querySelector("[data-ollama-url]"); LLM.S.ollama.url=u.value.trim()||"http://localhost:11434"; b.textContent="Connecting…"; await LLM.discoverOllama(); if(!S.ref && LLM.S.ollama.models.length) S.ref="ollama:"+LLM.S.ollama.models[0]; renderAll(); });
    root.querySelectorAll("[data-key]").forEach(i=>i.onchange=async()=>{ const p=i.dataset.key, v=i.value.trim(); if(!v) return; LLM.S.keys[p]=v; S.notice="";
      if(p==="anthropic"){ S.ref="api:anthropic:claude-opus-5-5"; } else if(p!=="custom"){ renderAll(); await LLM.listModels(p); }
      renderAll(); });
    root.querySelectorAll("[data-list]").forEach(b=>b.onclick=async()=>{ b.textContent="Loading…"; await LLM.listModels(b.dataset.list); renderAll(); });
    root.querySelectorAll("[data-forget]").forEach(b=>b.onclick=()=>{ delete LLM.S.keys[b.dataset.forget]; if(S.ref.startsWith("api:"+b.dataset.forget+":")) S.ref=""; renderAll(); });
    root.querySelectorAll("[data-custom-base]").forEach(i=>i.onchange=()=>{ LLM.S.custom.base=i.value.trim(); renderAll(); });
    root.querySelectorAll("[data-custom-model]").forEach(i=>i.onchange=()=>{ LLM.S.custom.model=i.value.trim(); if(LLM.S.custom.base&&LLM.S.custom.model) S.ref="api:custom:"+LLM.S.custom.model; renderAll(); });
    root.querySelectorAll("[data-effort]").forEach(s=>s.onchange=()=>{ LLM.S.effort=s.value; });
  }

  /* ---------------------------------------------------------------- shared wiring for both views */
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
    wireSetup(root);
    root.querySelectorAll(".chat-msgs").forEach(m=>m.scrollTop=m.scrollHeight);
  }

  /* ---------------------------------------------------------------- Chat tab */
  function renderTab(){
    const root=document.getElementById("tab-chat"); if(!root || !root.classList.contains("on")) return;
    const focused=document.activeElement && root.contains(document.activeElement) && document.activeElement.matches("[data-in]");
    root.innerHTML = `<div class="chat-wrap">
      <aside class="chat-side">
        <button class="btn" data-new style="width:100%">+ New chat</button>
        <div class="chat-list">${S.chats.map(x=>`<div class="chat-item ${x===S.cur?"on":""}" data-chat="${x.id}"><span>${esc(x.title)}</span><button class="x small" data-del="${x.id}" aria-label="Delete chat">×</button></div>`).join("") || `<p class="sub">No chats yet.</p>`}</div>
        <details class="chat-settings" ${S.setup?"open":""} data-setupbox><summary class="kicker" style="cursor:pointer">⚙ AI setup</summary>${setupHTML()}</details>
        <p class="foot">Nothing is saved: chats and keys end when you reload. The ✦ Ask AI button opens these chats on any tab.</p>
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

  /* ---------------------------------------------------------------- sidebar (drawer) */
  const drawer=document.getElementById("drawer");
  let openFocus=false;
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
  function openDrawer(){ drawer.hidden=false; openFocus=true; renderDrawer(); }
  function closeDrawer(){ drawer.hidden=true; }
  document.getElementById("drawerclose").onclick=closeDrawer;
  document.addEventListener("keydown",e=>{ if(e.key==="Escape" && !drawer.hidden) closeDrawer(); });
  document.getElementById("aibtn").onclick=()=>{ if(drawer.hidden) openDrawer(); else closeDrawer(); };

  function renderAll(){ renderTab(); renderDrawer(); }

  /* ---------------------------------------------------------------- entry points */
  function askFrom({title, prompt}){
    if(S.busy){ S.notice="Wait for the current answer to finish, or stop it, then try again."; openDrawer(); return; }
    const c=(S.cur && !S.cur.turns.length) ? S.cur : newChat(); c.title=title;
    if(!location.hash.startsWith("#chat")) openDrawer(); else renderAll();
    pickDefault();
    if(S.ref) send(prompt); else { S.notice="Choose a model to answer: load one in this browser, connect Ollama, or add an API key."; S.draft=prompt; S.drawerSetup=true; S.setup=true; renderAll(); }
  }
  RENDER.chat = renderTab;
  RENDER.chat_sub = () => renderTab();
  return {S, send, newChat, renderAll, mdToHtml, askFrom, openDrawer, closeDrawer, current:()=>S.ref, systemPrompt:()=>SYSTEM};
})();
