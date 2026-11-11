"use strict";
/* AI providers (D-047): three kinds, one interface.
     browser  a small open model running in this browser (WebLLM 0.2.86, WebGPU); downloads once, then offline
     ollama   models served by Ollama on this computer (http://localhost:11434 by default)
     api      third-party APIs: Claude (Anthropic Messages API), and OpenAI-compatible chat completions
              (OpenAI, Google Gemini, Mistral, OpenRouter, or any custom endpoint)
   Keys are held in this page's memory only: never saved, sent only to the provider they belong to.
   Context: cloud APIs get the full project documents; local models, whose context windows are small,
   get the passages most relevant to the question (simple keyword retrieval below).
   Raw HTTP (fetch) throughout: the page opens from disk with no build step, so SDKs can't be bundled. */
const LLM = (function(){
  const WEBLLM_URL = "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.86/+esm";
  /* Small prebuilt WebLLM models with permissive licenses (Llama and Gemma licenses avoided). */
  const BROWSER_MODELS = [
    {id:"Qwen3-1.7B-q4f16_1-MLC", label:"Qwen3 1.7B", size:"about 1 GB", vram:"2 GB", license:"Apache 2.0", qwen3:true},
    {id:"Qwen3-4B-q4f16_1-MLC", label:"Qwen3 4B", size:"about 2.3 GB", vram:"3.4 GB", license:"Apache 2.0", qwen3:true},
    {id:"Phi-4-mini-instruct-q4f16_1-MLC", label:"Phi-4 mini", size:"about 2.2 GB", vram:"3.4 GB", license:"MIT"},
    {id:"SmolLM2-1.7B-Instruct-q4f16_1-MLC", label:"SmolLM2 1.7B", size:"about 1 GB", vram:"1.8 GB", license:"Apache 2.0"},
    {id:"Qwen3-0.6B-q4f16_1-MLC", label:"Qwen3 0.6B (fastest)", size:"about 0.4 GB", vram:"1.4 GB", license:"Apache 2.0", qwen3:true}];
  const CLAUDE_MODELS = [["claude-opus-5-5","Claude Opus 5.5"],["claude-sonnet-5-5","Claude Sonnet 5.5"],["claude-haiku-5-5","Claude Haiku 5.5"]];
  const CLAUDE_FALLBACK = new Set(["claude-opus-5-5","claude-sonnet-5-5"]);   // Haiku 5.5 has no server-side fallback
  const API = {
    anthropic:{label:"Claude (Anthropic)", keyHint:"sk-ant-…"},
    openai:{label:"OpenAI", base:"https://api.openai.com/v1", keyHint:"sk-…"},
    gemini:{label:"Google Gemini", base:"https://generativelanguage.googleapis.com/v1beta/openai", keyHint:"AIza…"},
    mistral:{label:"Mistral", base:"https://api.mistral.ai/v1", keyHint:""},
    openrouter:{label:"OpenRouter (many providers)", base:"https://openrouter.ai/api/v1", keyHint:"sk-or-…"},
    custom:{label:"Other OpenAI-compatible", base:"", keyHint:"optional"}};
  const S = {
    keys:{}, models:{}, modelErr:{},              // per API provider: key, discovered model ids, last error
    custom:{base:"", model:""},
    ollama:{url:"http://localhost:11434", models:[], status:"unknown", err:""},
    browser:{engine:null, loaded:null, loading:null, progress:0, text:"", err:""},
    effort:"medium"};
  const hasWebGPU = () => typeof navigator!=="undefined" && !!navigator.gpu;

  /* ---------------------------------------------------------------- model menu */
  function menu(){
    const g = [];
    g.push({group:"In this browser", items: BROWSER_MODELS.map(m=>({ref:"browser:"+m.id, label:`${m.label}${S.browser.loaded===m.id?" · loaded":` · ${m.size} download`}`, disabled:!hasWebGPU()}))});
    g.push({group:"Ollama on this computer", items: S.ollama.models.length ? S.ollama.models.map(n=>({ref:"ollama:"+n, label:n})) :
      [{ref:"", label: S.ollama.status==="ok" ? "No models pulled yet: see AI setup" : "Not connected: see AI setup", disabled:true}]});
    const api = [];
    Object.keys(API).forEach(p=>{
      if(p==="custom"){ if(S.custom.base && S.custom.model) api.push({ref:`api:custom:${S.custom.model}`, label:`${S.custom.model} · custom`}); return; }
      if(!S.keys[p]) return;
      const list = p==="anthropic" ? CLAUDE_MODELS.map(([id,n])=>[id,n]) : (S.models[p]||[]).map(id=>[id,id]);
      list.forEach(([id,n])=>api.push({ref:`api:${p}:${id}`, label:`${n} · ${API[p].label.replace(/ \(.*/,"")}`}));
      if(p!=="anthropic" && !(S.models[p]||[]).length) api.push({ref:"", label:`${API[p].label}: load its models in AI setup`, disabled:true});
    });
    g.push({group:"Third-party API", items: api.length ? api : [{ref:"", label:"Add an API key in AI setup", disabled:true}]});
    return g;
  }
  function parse(ref){ const [kind, a, ...rest] = ref.split(":"); return kind==="api" ? {kind, provider:a, model:rest.join(":")} : {kind, model:[a,...rest].join(":")}; }
  function label(ref){ for(const g of menu()) for(const i of g.items) if(i.ref===ref) return i.label.replace(/ · (.*download|loaded)$/,""); return ref; }
  function available(ref){ if(!ref) return false; const r=parse(ref);
    if(r.kind==="browser") return hasWebGPU() && BROWSER_MODELS.some(m=>m.id===r.model);
    if(r.kind==="ollama") return S.ollama.models.includes(r.model);
    if(r.provider==="custom") return !!S.custom.base;
    return !!S.keys[r.provider]; }
  function firstAvailable(){ for(const g of menu().slice().reverse()) for(const i of g.items) if(i.ref && !i.disabled && available(i.ref) && (parse(i.ref).kind!=="browser" || S.browser.loaded)) return i.ref; return ""; }

  /* ---------------------------------------------------------------- discovery */
  async function discoverOllama(){
    try { const r = await fetch(S.ollama.url.replace(/\/$/,"")+"/api/tags"); if(!r.ok) throw new Error("HTTP "+r.status);
      const j = await r.json(); S.ollama.models = (j.models||[]).map(m=>m.name).sort(); S.ollama.status="ok"; S.ollama.err=""; }
    catch(e){ S.ollama.models=[]; S.ollama.status="down"; S.ollama.err = "Couldn't reach Ollama at "+S.ollama.url+". Is it running? If it is, the browser may be blocked: start it with OLLAMA_ORIGINS=* (see AI setup)."; }
    return S.ollama;
  }
  async function listModels(p){
    const base = p==="custom" ? S.custom.base : API[p].base;
    try { const r = await fetch(base.replace(/\/$/,"")+"/models", {headers: S.keys[p] ? {"Authorization":"Bearer "+S.keys[p]} : {}});
      const j = await r.json().catch(()=>({})); if(!r.ok) throw new Error(r.status===401?"The key was not accepted (401).":`HTTP ${r.status}: ${j.error?.message||""}`);
      let ids = (j.data||j.models||[]).map(m=>(m.id||m.name||"").replace(/^models\//,"")).filter(Boolean);
      if(p==="openai") ids = ids.filter(id=>/^(gpt|o\d|chatgpt)/.test(id) && !/(audio|realtime|transcribe|tts|image|embedding|search)/.test(id));
      if(p==="gemini") ids = ids.filter(id=>/gemini/.test(id) && !/(embedding|image|tts|audio)/.test(id));
      S.models[p] = ids.sort().reverse().slice(0,60); S.modelErr[p]="";
    } catch(e){ S.modelErr[p] = /Failed to fetch/.test(e.message) ? "Couldn't reach the provider from this page." : e.message; }
    return S.models[p]||[];
  }

  /* ---------------------------------------------------------------- in-browser engine */
  async function loadBrowser(id, onProgress){
    if(S.browser.loaded===id && S.browser.engine) return S.browser.engine;
    if(!hasWebGPU()) throw new Error("This browser doesn't support WebGPU. Use a recent Chrome or Edge, or choose Ollama or an API.");
    S.browser.loading=id; S.browser.progress=0; S.browser.err="";
    try {
      const webllm = await import(WEBLLM_URL);
      if(S.browser.engine){ try { await S.browser.engine.unload(); } catch(e){} }
      const engine = await webllm.CreateMLCEngine(id, {initProgressCallback: r=>{ S.browser.progress=r.progress||0; S.browser.text=r.text||""; onProgress && onProgress(S.browser); }});
      S.browser.engine=engine; S.browser.loaded=id; return engine;
    } catch(e){ S.browser.err = /Failed to fetch|import/i.test(e.message) ? "Couldn't download the browser AI engine. The first load needs an internet connection; after that the model is cached." : e.message; throw new Error(S.browser.err); }
    finally { S.browser.loading=null; onProgress && onProgress(S.browser); }
  }
  async function unloadBrowser(){ if(S.browser.engine){ try { await S.browser.engine.unload(); } catch(e){} } S.browser.engine=null; S.browser.loaded=null; }

  /* ---------------------------------------------------------------- retrieval for local models */
  const STOP = new Set("the and for are but not you all any can had her was one our out has have this that with from they will would there their what about which when your into than then them these some what how does why who where its also more most such only other just over under".split(" "));
  const words = s => (s.toLowerCase().match(/[a-z0-9][a-z0-9-]{2,}/g)||[]).filter(w=>!STOP.has(w));
  let CHUNKS=null, DF=null, AVG=0;
  function buildChunks(){
    CHUNKS=[];
    window.CHAT_DOCS.docs.forEach(d=>{
      let head="", buf=[];
      const flush=()=>{ const text=buf.join("\n").trim(); if(text.length>80){ for(let i=0;i<text.length;i+=1400) CHUNKS.push({path:d.path, head, text:text.slice(i,i+1600)}); } buf=[]; };
      d.text.split("\n").forEach(l=>{ if(/^#{1,4}\s/.test(l)){ flush(); head=l.replace(/^#+\s/,""); } buf.push(l); });
      flush();
    });
    DF={}; CHUNKS.forEach(c=>{ c.tf={}; const w=words(c.head+" "+c.text); c.len=w.length; w.forEach(x=>c.tf[x]=(c.tf[x]||0)+1); Object.keys(c.tf).forEach(x=>DF[x]=(DF[x]||0)+1); });
    AVG=d3.mean(CHUNKS,c=>c.len);
  }
  function retrieve(query, budget){
    if(!CHUNKS) buildChunks();
    const q=[...new Set(words(query))], N=CHUNKS.length;
    const scored=CHUNKS.map(c=>({c, s:d3.sum(q,w=>{ const f=c.tf[w]||0; if(!f) return 0; const idf=Math.log(1+(N-DF[w]+0.5)/(DF[w]+0.5)); return idf*f*2.2/(f+1.2*(0.25+0.75*c.len/AVG)); })})).sort((a,b)=>b.s-a.s);
    const out=[]; let used=0;
    for(const {c,s} of scored){ if(s<=0) break; if(used+c.text.length>budget) continue; out.push(c); used+=c.text.length; if(used>budget*0.9) break; }
    return out;
  }
  function localContext(query, budget){
    const hits = retrieve(query, budget);
    return `<project_passages note="the passages from HousingCast's documents most relevant to the question">\n` + hits.map(c=>`<passage source="${c.path}${c.head?" · "+c.head:""}">\n${c.text}\n</passage>`).join("\n") + "\n</project_passages>";
  }
  function fullContext(){ const D=window.CHAT_DOCS; return `<project_documents built="${D.built}" commit="${D.commit}">\n` + D.docs.map(d=>`<document path="${d.path}">\n${d.text}\n</document>`).join("\n") + "\n</project_documents>"; }

  /* ---------------------------------------------------------------- streaming helpers */
  async function* sseLines(res){ const reader=res.body.getReader(), dec=new TextDecoder(); let buf="";
    for(;;){ const {value,done}=await reader.read(); if(done) break; buf+=dec.decode(value,{stream:true});
      let i; while((i=buf.indexOf("\n\n"))>=0){ const raw=buf.slice(0,i); buf=buf.slice(i+2); const data=raw.split("\n").filter(l=>l.startsWith("data:")).map(l=>l.slice(5).trim()).join(""); if(data) yield data; } } }
  async function* ndjson(res){ const reader=res.body.getReader(), dec=new TextDecoder(); let buf="";
    for(;;){ const {value,done}=await reader.read(); if(done) break; buf+=dec.decode(value,{stream:true});
      let i; while((i=buf.indexOf("\n"))>=0){ const line=buf.slice(0,i).trim(); buf=buf.slice(i+1); if(line) yield JSON.parse(line); } }
    if(buf.trim()) yield JSON.parse(buf); }
  /* Splits <think>…</think> (Qwen3 and similar) out of a text stream. */
  function thinkSplitter(h){ let inThink=false, pend="";
    return t=>{ pend+=t; for(;;){
      if(inThink){ const e=pend.indexOf("</think>"); if(e<0){ const keep=Math.max(0,pend.length-8); if(keep){ h.onThinking(pend.slice(0,keep)); pend=pend.slice(keep); } return; } h.onThinking(pend.slice(0,e)); pend=pend.slice(e+8); inThink=false; }
      else { const s=pend.indexOf("<think>"); if(s<0){ const keep=Math.max(0,pend.length-7); if(keep){ h.onText(pend.slice(0,keep)); pend=pend.slice(keep); } return; } if(s) h.onText(pend.slice(0,s)); pend=pend.slice(s+7); inThink=true; } } }; }
  const httpErr = async (res, who) => { let m=`HTTP ${res.status}`; try { const j=await res.json(); m+=": "+(j.error?.message||j.error||JSON.stringify(j)); } catch(e){}
    return new Error(res.status===401||res.status===403?`${who} didn't accept the key (${res.status}). Check it in AI setup.`:res.status===429?`${who} rate-limited the request (429). Wait a moment and try again.`:m); };

  /* ---------------------------------------------------------------- run
     req = {system, figures, history:[{role:"user"|"assistant"|"figures", text, claudeBlocks?}], question, json?:schema}
     h   = {onText, onThinking, onStatus}
     returns {text, thinking, claudeBlocks?, usage?, model, refusal?, sentFigures} */
  async function run(ref, req, h, signal){
    const r=parse(ref); h = Object.assign({onText(){}, onThinking(){}, onStatus(){}}, h);
    if(r.kind==="api" && r.provider==="anthropic") return runClaude(r.model, req, h, signal);
    const local = r.kind!=="api";
    const ctx = local ? localContext(req.question+" "+(req.history.filter(t=>t.role==="user").slice(-1)[0]||{text:""}).text, r.kind==="browser"?5200:11000) : fullContext();
    const sys = `${req.system}\n\n${ctx}\n\n${req.figures}` + (local ? "\n\nYou are a small model running on the reader's own computer and see only the passages above. If they don't cover the question, say so plainly." : "");
    let hist = req.history.filter(t=>t.role!=="figures");
    if(local) hist = hist.slice(-(r.kind==="browser"?4:8));   // small context windows: keep the last few turns only
    const msgs = [{role:"system", content:sys}].concat(hist.map(t=>({role:t.role, content:t.text})));
    const isQwen3 = r.kind==="browser" ? (BROWSER_MODELS.find(m=>m.id===r.model)||{}).qwen3 : /qwen3/i.test(r.model);
    msgs.push({role:"user", content: req.question + (isQwen3 && local && !req.json ? " /no_think" : "")});
    if(req.json) msgs[msgs.length-1].content += `\n\nReply with JSON only, no other text, matching this JSON schema:\n${JSON.stringify(req.json)}`;
    let text="", thinking="";
    const split = thinkSplitter({onText:t=>{ text+=t; h.onText(t); }, onThinking:t=>{ thinking+=t; h.onThinking(t); }});
    if(r.kind==="browser"){
      const engine = await loadBrowser(r.model, s=>h.onStatus(s.loading?`Loading ${r.model.replace(/-q4f16.*/,"")}: ${Math.round(s.progress*100)}%`:""));
      h.onStatus("");
      const stream = await engine.chat.completions.create({messages:msgs, stream:true});
      for await (const ch of stream){ if(signal && signal.aborted){ try { engine.interruptGenerate(); } catch(e){} throw new DOMException("Aborted","AbortError"); } const d=ch.choices?.[0]?.delta?.content; if(d) split(d); }
      split("<think>"); // flush (an unmatched opener is ignored)
      return {text, thinking, model:r.model};
    }
    if(r.kind==="ollama"){
      const res = await fetch(S.ollama.url.replace(/\/$/,"")+"/api/chat", {method:"POST", signal, headers:{"content-type":"application/json"},
        body:JSON.stringify({model:r.model, messages:msgs, stream:true, options:{num_ctx:8192}})});
      if(!res.ok) throw await httpErr(res,"Ollama");
      for await (const j of ndjson(res)){ if(j.error) throw new Error(j.error); if(j.message?.thinking){ thinking+=j.message.thinking; h.onThinking(j.message.thinking); } if(j.message?.content) split(j.message.content); }
      split("<think>");
      return {text, thinking, model:r.model};
    }
    const base = r.provider==="custom" ? S.custom.base : API[r.provider].base;
    const headers = {"content-type":"application/json"}; if(S.keys[r.provider]) headers["Authorization"]="Bearer "+S.keys[r.provider];
    const res = await fetch(base.replace(/\/$/,"")+"/chat/completions", {method:"POST", signal, headers, body:JSON.stringify({model:r.model, messages:msgs, stream:true})});
    if(!res.ok) throw await httpErr(res, API[r.provider].label);
    for await (const data of sseLines(res)){ if(data==="[DONE]") break; const j=JSON.parse(data); if(j.error) throw new Error(j.error.message||"The stream returned an error.");
      const d=j.choices?.[0]?.delta||{}; const rt=d.reasoning_content||d.reasoning; if(rt){ thinking+=rt; h.onThinking(rt); } if(d.content) split(d.content); }
    split("<think>");
    return {text, thinking, model:r.model};
  }

  /* Claude: Messages API, streamed; full documents as a cached system prompt; figures as a mid-conversation
     system message when they change; thinking blocks kept and passed back unchanged; refusal fallbacks on. */
  async function runClaude(model, req, h, signal){
    const fb = CLAUDE_FALLBACK.has(model);
    const headers = {"content-type":"application/json","x-api-key":S.keys.anthropic,"anthropic-version":"2026-10-21","anthropic-dangerous-direct-browser-access":"true"};
    if(fb) headers["anthropic-beta"]="server-side-fallback-2026-07-01";
    const system = [{type:"text", text:req.system},{type:"text", text:fullContext(), cache_control:{type:"ephemeral"}}];
    const msgs=[]; req.history.forEach(t=>{
      if(t.role==="figures") msgs.push({role:"system", content:t.text});
      else if(t.role==="assistant") msgs.push({role:"assistant", content: t.claudeBlocks ? echo(t.claudeBlocks) : [{type:"text", text:t.text||"(no answer)"}]});
      else msgs.push({role:"user", content:t.text}); });
    msgs.push({role:"user", content:req.question});
    const lastFig = [...req.history].reverse().find(t=>t.role==="figures");
    const sendFigures = !req.json && (!lastFig || lastFig.text!==req.figures);
    if(sendFigures) msgs.push({role:"system", content:req.figures});
    const body = {model, max_tokens: req.json?16000:64000, stream:!req.json, thinking:{type:"adaptive", ...(req.json?{}:{display:"summarized"})},
      output_config:{effort:S.effort, ...(req.json?{format:{type:"json_schema", schema:req.json}}:{})}, system, messages:msgs};
    if(!req.json) body.cache_control={type:"ephemeral"};
    if(fb) body.fallbacks="default";
    const res = await fetch("https://api.anthropic.com/v1/messages", {method:"POST", headers, body:JSON.stringify(body), signal});
    if(!res.ok) throw await httpErr(res, "Claude");
    if(req.json){ const j=await res.json(); if(j.stop_reason==="refusal") return {refusal:j.stop_details?.category||"unspecified", text:"", model:j.model};
      return {text:(j.content||[]).filter(b=>b.type==="text").map(b=>b.text).join(""), model:j.model, usage:j.usage}; }
    const blocks=[]; let stop=null, details=null, usage={}, served=model;
    for await (const data of sseLines(res)){ const ev=JSON.parse(data);
      if(ev.type==="message_start"){ served=ev.message.model; Object.assign(usage, ev.message.usage||{}); }
      else if(ev.type==="content_block_start"){ blocks[ev.index]={...ev.content_block}; }
      else if(ev.type==="content_block_delta"){ const b=blocks[ev.index], d=ev.delta;
        if(d.type==="text_delta"){ b.text=(b.text||"")+d.text; h.onText(d.text); }
        else if(d.type==="thinking_delta"){ b.thinking=(b.thinking||"")+d.thinking; h.onThinking(d.thinking); }
        else if(d.type==="signature_delta") b.signature=(b.signature||"")+d.signature; }
      else if(ev.type==="message_delta"){ stop=ev.delta.stop_reason; details=ev.delta.stop_details||null; Object.assign(usage, ev.usage||{}); }
      else if(ev.type==="error") throw new Error(ev.error?.message||"The stream returned an error."); }
    const bl=blocks.filter(Boolean);
    if(stop==="refusal") return {refusal:details?.category||"unspecified", text:"", model:served};
    return {text:bl.filter(b=>b.type==="text").map(b=>b.text).join("\n\n"), thinking:bl.filter(b=>b.type==="thinking").map(b=>b.thinking||"").join("\n\n"),
      claudeBlocks:bl, usage, model:served, fellBack:bl.some(b=>b.type==="fallback"), sentFigures:sendFigures};
  }
  /* After a fallback, drop thinking and tool-use blocks before the last fallback block (and the marker itself). */
  function echo(blocks){ const last=blocks.map(b=>b.type).lastIndexOf("fallback");
    return blocks.filter((b,i)=>b.type!=="fallback" && !(i<last && ["thinking","redacted_thinking","tool_use"].includes(b.type))); }

  /* One answer as JSON (Audit's suggested checks). Claude uses structured outputs; others are asked for JSON. */
  async function json(ref, system, question, schema){
    const out = await run(ref, {system, figures:"", history:[], question, json:schema}, {});
    if(out.refusal) throw new Error(`The model declined (category: ${out.refusal}).`);
    const t=out.text, a=t.indexOf("{"), b=t.lastIndexOf("}");
    if(a<0||b<a) throw new Error("The model didn't return JSON. Try a larger model.");
    return JSON.parse(t.slice(a,b+1));
  }

  return {S, API, BROWSER_MODELS, CLAUDE_MODELS, menu, parse, label, available, firstAvailable, discoverOllama, listModels, loadBrowser, unloadBrowser, run, json, retrieve, echo, hasWebGPU};
})();
