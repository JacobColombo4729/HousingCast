"use strict";
/* Chat tab (D-045, D-046): a Claude chat about the project, through the Claude API only. Every AI feature
   in the dashboard goes through here: Explain buttons open a chat, and the Audit tab's suggested checks
   use callJSON below.
   - Bring your own API key. The key is held in this page's memory only: never stored, never logged,
     sent only to api.anthropic.com, and gone when the page reloads.
   - No persistence: several chats can be open in this session; all are gone on reload.
   - Context: the committed project documents (window.CHAT_DOCS, built from the repository) are sent
     as a cached system prompt; the dashboard's current figures are added as a system message when
     they change, so the cached prefix stays valid.
   - Raw HTTP (fetch) rather than the TypeScript SDK: this page is opened straight from disk with no
     build step, and browsers block ES module imports on file:// pages, so the SDK can't be loaded.
   - Model: Claude Opus 5.5 by default, with server-side refusal fallbacks ("default") enabled. */
const CHAT = (function(){
  const API = "https://api.anthropic.com/v1/messages";
  const MODELS = [["claude-opus-5-5","Claude Opus 5.5"],["claude-sonnet-5-5","Claude Sonnet 5.5"],["claude-haiku-5-5","Claude Haiku 5.5"]];
  const FALLBACK_OK = new Set(["claude-opus-5-5","claude-sonnet-5-5"]);   // Haiku 5.5 has no server-side fallback
  const S = { key:"", model:"claude-opus-5-5", effort:"medium", chats:[], cur:null, busy:null, notice:"", draft:"" };
  let seq = 0;

  /* ---------------------------------------------------------------- prompt */
  const SYSTEM = `You are the HousingCast assistant, inside the HousingCast dashboard. HousingCast is an open-source research tool and dashboard that estimates how state housing reforms (an ADU extension, parking reform, a development fee cut) would change the number of homes permitted over five years, starting with Arizona. It is an entry in the Housing Data and Technology Innovation Challenge. The people asking are legislators, judges, reviewers, researchers and the project team.

Answer any question about the project: its research questions and hypotheses, methods, data, tests, decisions, the dashboard, and the general concepts behind them (for example Monte Carlo simulation, event studies, prediction intervals, supply elasticity, accessory dwelling units). For general concepts, explain plainly and then connect the idea to how HousingCast uses it.

The project's documents follow. Treat them as the source of truth about HousingCast. When a question goes beyond them, say so, and separate what the documents say from general knowledge. Quote figures about HousingCast only from the documents or from the dashboard figures you are given, and say where a figure comes from. The model has not been run yet: every projection, range and slider effect in the dashboard is illustrative, and you should say so whenever you cite one. Never produce a new estimate, adjust one, or choose a weight or pass mark; point people to the Explore tab's sliders for what-if questions.

Write for a non-specialist: short paragraphs, plain words, Markdown where it helps (short lists, a small table). Keep answers brief unless asked for depth. Refer to the dashboard's tabs (Home, Research, Explore, Data, Audit, About) when they help.`;
  function docsBlock(){
    const D = window.CHAT_DOCS;
    return `<project_documents built="${D.built}" commit="${D.commit}">\n` + D.docs.map(d=>`<document path="${d.path}">\n${d.text}\n</document>`).join("\n") + "\n</project_documents>";
  }
  function snapshot(){
    const M=MODEL, O=M.S.origin, base=M.stateBaseLevel();
    const rows = M.PKEYS.map(k=>{ const t=M.SUM[k].total; return `- ${M.POLICIES[k].name}: +${fmt0(r50(t.p50))} added permits ${O}-${O+4} (80% range ${fmt0(r50(t.p10))} to ${fmt0(r50(t.p90))}); settings: ${M.POLICIES[k].sliders.map(s=>`${s.label} = ${M.params[k][s.k]}`).join("; ")}`; });
    return `Current dashboard figures (ILLUSTRATIVE: placeholder model, not yet run). Forecast ${O}-${O+4}; baseline ${fmt0(r50(base))} permits a year (${M.S.baseMode==="avg"?`${O-5}-${O-1} average`:`${O-1} only`}). Real Census figures: Arizona permits ${AZ_DATA.years.map((y,i)=>`${y} ${fmt0(AZ_DATA.state_permits[i])}`).join(", ")}.\n${rows.join("\n")}`;
  }

  /* ---------------------------------------------------------------- chats */
  function newChat(){ const c={id:++seq, title:"New chat", turns:[], api:[], sentSnapshot:null, usage:null}; S.chats.unshift(c); S.cur=c; return c; }
  const cur = () => S.cur || newChat();

  /* Rebuild the request messages: append-only history, with the fallback echo rule applied
     (after a fallback, drop thinking and tool-use blocks before the last fallback block). */
  function echo(api){
    return api.map(m=>{
      if(m.role!=="assistant" || !Array.isArray(m.content)) return m;
      const lastFb = m.content.map(b=>b.type).lastIndexOf("fallback");
      const content = m.content.filter((b,i)=> b.type!=="fallback" && !(i<lastFb && ["thinking","redacted_thinking","tool_use"].includes(b.type)));
      return {role:"assistant", content};
    });
  }

  function headersFor(model){ const h={"content-type":"application/json","x-api-key":S.key,"anthropic-version":"2026-10-21","anthropic-dangerous-direct-browser-access":"true"};
    if(FALLBACK_OK.has(model)) h["anthropic-beta"]="server-side-fallback-2026-07-01"; return h; }
  const systemBlocks = () => [{type:"text", text:SYSTEM},{type:"text", text:docsBlock(), cache_control:{type:"ephemeral"}}];   // same prefix for chat and callJSON, so they share the cache

  /* One non-streaming request with a JSON-schema answer (structured outputs). Used by the Audit tab. */
  async function callJSON(prompt, schema){
    if(!S.key) throw new Error("Add your Claude API key in the Chat tab first.");
    const body = {model:S.model, max_tokens:16000, thinking:{type:"adaptive"}, output_config:{effort:S.effort, format:{type:"json_schema", schema}},
      system:systemBlocks(), messages:[{role:"user", content:prompt}]};
    if(FALLBACK_OK.has(S.model)) body.fallbacks="default";
    const res = await fetch(API, {method:"POST", headers:headersFor(S.model), body:JSON.stringify(body)});
    const j = await res.json().catch(()=>({}));
    if(!res.ok) throw new Error(res.status===401?"The API key was not accepted (401).":`HTTP ${res.status}: ${j.error?.message||""}`);
    if(j.stop_reason==="refusal") throw new Error(`Claude declined (category: ${j.stop_details?.category||"unspecified"}).`);
    const text = (j.content||[]).filter(b=>b.type==="text").map(b=>b.text).join("");
    return {data:JSON.parse(text), usage:j.usage, model:j.model};
  }

  async function send(text){
    const c = cur(); if(S.busy || !text.trim()) return;
    if(!S.key){ S.notice="Add your Claude API key in the panel on the left to send this."; S.draft=text; render(); const k=document.getElementById("cn-key"); if(k) k.focus(); return; }
    S.notice=""; S.draft="";
    if(c.title==="New chat") c.title = text.trim().slice(0,48)+(text.trim().length>48?"…":"");
    c.turns.push({role:"user", text});
    const pending = [{role:"user", content:text}];
    const snap = snapshot(); if(snap!==c.sentSnapshot) pending.push({role:"system", content:snap});
    const turn = {role:"assistant", blocks:[], model:S.model, streaming:true}; c.turns.push(turn);
    const ctrl = new AbortController(); S.busy = {chat:c, ctrl, turn};
    render();
    const fb = FALLBACK_OK.has(S.model);
    const body = { model:S.model, max_tokens:64000, stream:true,
      thinking:{type:"adaptive", display:"summarized"}, output_config:{effort:S.effort},
      cache_control:{type:"ephemeral"},
      system:systemBlocks(),
      messages: echo(c.api.concat(pending)) };
    if(fb) body.fallbacks = "default";
    const headers = headersFor(S.model);
    let stop=null, stopDetails=null, usage={};
    try {
      const res = await fetch(API, {method:"POST", headers, body:JSON.stringify(body), signal:ctrl.signal});
      if(!res.ok){ let msg=`HTTP ${res.status}`; try { const j=await res.json(); msg += `: ${j.error?.message||JSON.stringify(j)}`; } catch(e){}
        throw new Error(res.status===401?"The API key was not accepted (401). Check it and try again.":res.status===429?"Rate limited (429). Wait a moment and try again.":res.status===529?"The API is overloaded (529). Try again shortly.":msg); }
      const reader = res.body.getReader(), dec = new TextDecoder(); let buf="";
      for(;;){
        const {value, done} = await reader.read(); if(done) break;
        buf += dec.decode(value, {stream:true});
        let i; while((i=buf.indexOf("\n\n"))>=0){
          const raw=buf.slice(0,i); buf=buf.slice(i+2);
          const data = raw.split("\n").filter(l=>l.startsWith("data:")).map(l=>l.slice(5).trim()).join("");
          if(!data) continue;
          const ev = JSON.parse(data);
          if(ev.type==="message_start"){ turn.model = ev.message.model; Object.assign(usage, ev.message.usage||{}); }
          else if(ev.type==="content_block_start"){ turn.blocks[ev.index] = {...ev.content_block}; if(turn.blocks[ev.index].type==="thinking") turn.blocks[ev.index].thinking = turn.blocks[ev.index].thinking||""; }
          else if(ev.type==="content_block_delta"){ const b=turn.blocks[ev.index], d=ev.delta;
            if(d.type==="text_delta") b.text=(b.text||"")+d.text; else if(d.type==="thinking_delta") b.thinking=(b.thinking||"")+d.thinking; else if(d.type==="signature_delta") b.signature=(b.signature||"")+d.signature; }
          else if(ev.type==="message_delta"){ stop=ev.delta.stop_reason; stopDetails=ev.delta.stop_details||null; Object.assign(usage, ev.usage||{}); }
          else if(ev.type==="error"){ throw new Error(ev.error?.message || "The stream returned an error."); }
          if(ev.type==="content_block_delta"||ev.type==="content_block_start") renderTurn(turn);
        }
      }
      turn.streaming=false; turn.stop=stop; turn.usage=usage;
      if(stop==="refusal"){
        turn.refusal = stopDetails?.category || "unspecified";   // discard the partial; the question is not added to the history
        turn.blocks = [];
      } else {
        c.api.push(...pending, {role:"assistant", content: turn.blocks.filter(Boolean)});
        if(pending.length>1) c.sentSnapshot = snap;
      }
    } catch(e){
      turn.streaming=false;
      if(e.name==="AbortError"){
        turn.stopped=true;
        const kept = turn.blocks.filter(b=>b && b.type==="text" && b.text);   // keep only finished text; unsigned thinking can't be sent back
        if(kept.length){ c.api.push(...pending, {role:"assistant", content:kept}); if(pending.length>1) c.sentSnapshot=snap; }
      } else {
        turn.error = /Failed to fetch|NetworkError|Load failed/i.test(e.message) ? "Couldn't reach the Claude API. Check your connection; some browsers block requests from pages opened straight from disk, so try serving the folder (for example python3 -m http.server)." : e.message;
      }
    } finally { S.busy=null; render(); }
  }

  /* ---------------------------------------------------------------- markdown (escaped first; links http/https only) */
  function mdToHtml(src){
    const out=[], lines=src.replace(/\r/g,"").split("\n"); let i=0;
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

  /* ---------------------------------------------------------------- view */
  const STARTERS = ["What is a Monte Carlo simulation, and how does HousingCast use one?","How does HousingCast estimate how many homes a reform adds?","Why isn't California used to train the model?","What does the ADU extension change compared with HB 2720?","How do I add a new state?","What would make the H3 test fail?"];
  function turnHTML(t){
    if(t.role==="user") return `<div class="cm cm-user"><div class="cm-bubble">${esc(t.text).replace(/\n/g,"<br>")}</div></div>`;
    if(t.role==="error") return `<div class="cm"><div class="cm-err">${esc(t.text)}</div></div>`;
    const blocks=t.blocks.filter(Boolean);
    const thinking=blocks.filter(b=>b.type==="thinking" && b.thinking).map(b=>b.thinking).join("\n\n");
    const text=blocks.filter(b=>b.type==="text").map(b=>b.text||"").join("\n\n");
    const fell=blocks.some(b=>b.type==="fallback");
    const u=t.usage;
    return `<div class="cm cm-asst" data-turn="${t._id}">
      ${thinking?`<details class="cm-think" ${t.streaming&&!text?"open":""}><summary>${t.streaming&&!text?"Thinking…":"Thought process"}</summary><div>${mdToHtml(thinking)}</div></details>`:(t.streaming&&!text?`<div class="cm-think-live">Thinking…</div>`:"")}
      <div class="cm-text">${mdToHtml(text)}${t.streaming?'<span class="cm-cursor"></span>':""}</div>
      ${t.refusal?`<div class="cm-err">Claude declined this request (category: ${esc(t.refusal)}). Try rephrasing it.</div>`:""}
      ${t.error?`<div class="cm-err">${esc(t.error)}</div>`:""}
      ${t.stopped?`<div class="cm-meta">Stopped.</div>`:""}
      ${!t.streaming&&!t.error&&!t.refusal?`<div class="cm-meta">${esc((MODELS.find(m=>m[0]===t.model)||[t.model,t.model])[1])}${fell?" · answered by a fallback model":""}${u?` · ${fmt(u.input_tokens||0)} in${u.cache_read_input_tokens?` (+${fmt(u.cache_read_input_tokens)} cached)`:u.cache_creation_input_tokens?` (+${fmt(u.cache_creation_input_tokens)} written to cache)`:""} · ${fmt(u.output_tokens||0)} out`:""}${text?` · <button class="linkbtn" data-copy="${t._id}">Copy</button>`:""}</div>`:""}
    </div>`;
  }
  let tid=0;
  function renderTurn(t){ const el=document.querySelector(`[data-turn="${t._id}"]`); if(!el){ render(); return; } el.outerHTML=turnHTML(t); scrollDown(); }
  function scrollDown(){ const m=document.getElementById("cm-list"); if(m && m.scrollHeight-m.scrollTop-m.clientHeight<160) m.scrollTop=m.scrollHeight; }
  function render(){
    const root=document.getElementById("tab-chat"); if(!root) return;
    const c=S.cur; (c?c.turns:[]).forEach(t=>{ if(t._id==null) t._id=++tid; });
    const ctx=window.CHAT_DOCS, chars=ctx.docs.reduce((a,d)=>a+d.text.length,0);
    root.innerHTML = `<div class="chat-wrap">
      <aside class="chat-side">
        <button class="btn" id="cn-new" style="width:100%">+ New chat</button>
        <div class="chat-list">${S.chats.map(x=>`<div class="chat-item ${x===c?"on":""}" data-chat="${x.id}"><span>${esc(x.title)}</span><button class="x small" data-del="${x.id}" aria-label="Delete chat">×</button></div>`).join("") || `<p class="sub">No chats yet.</p>`}</div>
        <div class="chat-settings">
          <label class="sub" style="margin:0">Claude API key<input type="password" id="cn-key" placeholder="sk-ant-…" value="${S.key?"••••••••":""}" autocomplete="off" style="width:100%;margin-top:4px"></label>
          <p class="foot" style="margin:4px 0 10px">${S.key?'<span style="color:var(--checked)">✓ Key set for this session.</span> <button class="linkbtn" id="cn-clear">Forget it</button>':"Held in this page's memory only: never saved, sent only to Anthropic, gone when you reload."}</p>
          <label class="sub" style="margin:0">Model<select id="cn-model" style="width:100%;margin-top:4px">${MODELS.map(([id,n])=>`<option value="${id}" ${id===S.model?"selected":""}>${n}</option>`).join("")}</select></label>
          <label class="sub" style="margin:8px 0 0;display:block">Effort<select id="cn-effort" style="width:100%;margin-top:4px">${["low","medium","high"].map(e=>`<option ${e===S.effort?"selected":""}>${e}</option>`).join("")}</select></label>
          <p class="foot">Context: ${ctx.docs.length} project documents (${Math.round(chars/4/1000)}k tokens, cached after the first message) and the dashboard's current figures. Nothing is saved: chats end when you reload.</p>
        </div>
      </aside>
      <section class="chat-main">
        <div class="chat-msgs" id="cm-list">${!c||!c.turns.length ? `<div class="chat-empty"><div class="kicker">Ask HousingCast</div><h2>Ask anything about the project</h2>
            <p class="sub">The research, the data, the tests, the decisions, or the ideas behind them. Answers come from Claude through the Claude API, using the project's own documents. ${S.key?"":"Add your API key on the left to start."}</p>
            <div class="chat-starters">${STARTERS.map(s=>`<button class="chip-q" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>` : c.turns.map(turnHTML).join("")}</div>
        ${S.notice?`<div class="cm-err" style="margin:0 max(16px,calc((100% - 760px)/2)) 8px">${esc(S.notice)}</div>`:""}
        <form class="chat-compose" id="cn-form"><textarea id="cn-in" rows="1" placeholder="Ask about HousingCast…  (Enter to send, Shift+Enter for a new line)">${esc(S.draft||"")}</textarea>
          ${S.busy?`<button type="button" class="btn ghost" id="cn-stop">■ Stop</button>`:`<button class="btn" id="cn-send">Send</button>`}</form>
        <p class="foot" style="text-align:center;margin:6px 0 0">Claude can make mistakes. HousingCast's projections are illustrative until the model runs. Claude never produces or changes an estimate (D-040). ✦ Explain buttons across the dashboard open a chat here.</p>
      </section></div>`;
    const list=document.getElementById("cm-list"); list.scrollTop=list.scrollHeight;
    document.getElementById("cn-new").onclick=()=>{ if(S.busy) return; newChat(); render(); document.getElementById("cn-in").focus(); };
    root.querySelectorAll("[data-chat]").forEach(el=>el.onclick=e=>{ if(e.target.dataset.del||S.busy) return; S.cur=S.chats.find(x=>x.id===+el.dataset.chat); render(); });
    root.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{ if(S.busy) return; const id=+b.dataset.del; S.chats=S.chats.filter(x=>x.id!==id); if(S.cur&&S.cur.id===id) S.cur=S.chats[0]||null; render(); });
    const key=document.getElementById("cn-key");
    key.onfocus=()=>{ if(S.key) key.value=""; };
    key.onchange=()=>{ const v=key.value.trim(); if(v && v!=="••••••••"){ S.key=v; S.notice=""; } render(); };
    const cl=document.getElementById("cn-clear"); if(cl) cl.onclick=()=>{ S.key=""; render(); };
    document.getElementById("cn-model").onchange=e=>{ S.model=e.target.value; };
    document.getElementById("cn-effort").onchange=e=>{ S.effort=e.target.value; };
    root.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{ if(!S.cur) newChat(); send(b.dataset.q); });
    root.querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>{ const t=S.cur.turns.find(x=>x._id===+b.dataset.copy); try { navigator.clipboard.writeText(t.blocks.filter(x=>x&&x.type==="text").map(x=>x.text).join("\n\n")); b.textContent="Copied"; } catch(e){} });
    const inp=document.getElementById("cn-in");
    if(S.draft){ inp.style.height=Math.min(200,inp.scrollHeight)+"px"; }
    inp.oninput=()=>{ inp.style.height="auto"; inp.style.height=Math.min(200,inp.scrollHeight)+"px"; };
    inp.onkeydown=e=>{ if(e.key==="Enter" && !e.shiftKey){ e.preventDefault(); document.getElementById("cn-form").requestSubmit(); } };
    document.getElementById("cn-form").onsubmit=e=>{ e.preventDefault(); const v=inp.value; if(!v.trim()||S.busy) return; if(!S.cur) newChat(); send(v); };
    const st=document.getElementById("cn-stop"); if(st) st.onclick=()=>S.busy&&S.busy.ctrl.abort();
  }
  /* Entry points from the rest of the dashboard. */
  function startNew(){ if(!S.busy){ const c=S.cur; if(!(c && !c.turns.length)) newChat(); } go(); }
  function askFrom({title, prompt}){
    if(S.busy){ S.notice="Wait for the current answer to finish, or stop it, then try again."; go(); return; }
    const c = (S.cur && !S.cur.turns.length) ? S.cur : newChat(); c.title=title;
    if(S.key){ go(); send(prompt); } else { S.notice="Add your Claude API key on the left to send this question."; S.draft=prompt; go(); }
  }
  function go(){ if(location.hash!=="#chat") location.hash="chat"; render(); const i=document.getElementById("cn-in"); if(i && !S.busy) setTimeout(()=>i.focus(),30); }
  RENDER.chat = render;
  return {S, send, newChat, render, mdToHtml, echo, callJSON, askFrom, startNew, hasKey:()=>!!S.key, _snapshot:snapshot};
})();
