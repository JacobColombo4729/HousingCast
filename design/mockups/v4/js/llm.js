"use strict";
/** @file Run AI models on this computer only (D-048).

   The dashboard's AI assistant (the Chat tab, the "✦ Ask AI" sidebar, the "✦ Explain" buttons and
   the suggested checks) needs a language model to answer. Questions about housing policy can
   involve confidential material, so no AI company's online service is used: the model runs on the
   reader's own computer. This file finds the models available, loads one, finds the passages of the
   project's documents that answer a question, and streams the answer back. Why it matters: it is
   the one place where data could leave the computer, so every rule that prevents that lives here
   and in scripts/serve_dashboard.py. There are two kinds:
     browser  a small open model running in this browser (WebLLM 0.2.86, vendored; WebGPU). Model files
              are downloaded once, from AI setup: the page asks scripts/serve_dashboard.py, which
              downloads a model on its fixed list (D-049). The page itself never reaches the internet.
     ollama   models served by Ollama on this computer (127.0.0.1:11434). AI setup can ask Ollama to
              pull one of a few suggested models. Ollama "cloud" models, which send prompts to
              ollama.com, are excluded.
   There are no third-party APIs and no web access. AI features run only when the page is served by
   scripts/serve_dashboard.py, whose Content-Security-Policy lets the page connect to nothing but that
   server and Ollama on this computer.
   What the model sees: the committed public project documents (the passages most relevant to the
   question) and the dashboard's public and illustrative figures. Never uploaded files, data-log
   entries, state-pack drafts or anything else a user enters as data. */
const LLM = (function(){
  // --- Models and state ---
  // The models a reader may choose from, and what this page currently knows about each.
  // Must match MODELS in scripts/get_ai_model.py.
  const BROWSER_MODELS = [
    {id:"Qwen3-1.7B-q4f16_1-MLC", label:"Qwen3 1.7B", size:"about 1 GB", vram:"2 GB", license:"Apache 2.0", qwen3:true},
    {id:"Qwen3-4B-q4f16_1-MLC", label:"Qwen3 4B", size:"about 2.3 GB", vram:"3.4 GB", license:"Apache 2.0", qwen3:true},
    {id:"Phi-4-mini-instruct-q4f16_1-MLC", label:"Phi-4 mini", size:"about 2.2 GB", vram:"3.4 GB", license:"MIT"},
    {id:"SmolLM2-1.7B-Instruct-q4f16_1-MLC", label:"SmolLM2 1.7B", size:"about 1 GB", vram:"1.8 GB", license:"Apache 2.0"},
    {id:"Qwen3-0.6B-q4f16_1-MLC", label:"Qwen3 0.6B (fastest)", size:"about 0.4 GB", vram:"1.4 GB", license:"Apache 2.0", qwen3:true}];
  const OLLAMA = "http://127.0.0.1:11434";
  const OLLAMA_SUGGEST = [{name:"qwen3:4b", size:"2.5 GB", note:"recommended"}, {name:"qwen3:1.7b", size:"1.4 GB", note:"faster"}, {name:"phi4-mini", size:"2.5 GB", note:""}];
  const S = {
    secure:null,                    // null: not checked yet; true: served by serve_dashboard.py; false: not
    installed:{},                   // model id -> WebGPU library file, from /api/health
    ollama:{models:[], status:"unknown", err:"", hidden:[], pull:null},   // pull: {name, status, completed, total, err, ctl}
    download:{state:"idle", model:null, file:"", i:0, n:0, bytes:0, total:0, error:""},   // the server's model download
    browser:{engine:null, loaded:null, loading:null, progress:0, text:"", err:""}};
  /** The chat module, once it has loaded. */
  const ui = () => typeof CHAT!=="undefined" ? CHAT : null;   // chat.js loads after this file; top-level const isn't on window
  /** True if this browser offers WebGPU, which in-browser models need. */
  const hasWebGPU = () => typeof navigator!=="undefined" && !!navigator.gpu;

  // --- Lock-down check ---
  // AI stays off unless the page is served by our own server with its security policy, because
  // only that policy stops the page from sending data elsewhere.

  /**
   * Check that the page is served by scripts/serve_dashboard.py with its security policy; also reads the installed models.
   * @returns {Promise<boolean>} True if it is; false for a page opened from disk or any other server.
   */
  async function checkSecure(){
    if(location.protocol!=="http:" || !/^(127\.0\.0\.1|localhost)$/.test(location.hostname)){ S.secure=false; return false; }
    try { const r=await fetch("/api/health", {cache:"no-store"}); const j=await r.json(); S.secure = j.server==="housingcast-local" && j.csp===true; S.installed=j.models||{}; }
    catch(e){ S.secure=false; }
    if(S.secure) pollDownload();
    return S.secure;
  }

  // --- Downloads (D-049): the server downloads, the page only asks ---
  // The page may not reach the internet itself, so it asks the local server to fetch a model and follows the progress.

  /** POST a JSON body to the dashboard server at path; returns the fetch promise. */
  const post = (path, body) => fetch(path, {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(body||{})});
  let polling=false;
  /** Poll the server's download progress every 0.6 seconds until it stops running, redrawing AI setup each time. */
  async function pollDownload(){
    if(polling) return; polling=true;
    try { for(;;){
      const j = await (await fetch("/api/models/progress", {cache:"no-store"})).json();
      Object.assign(S.download, j); delete S.download.models; S.installed = j.models||{};
      ui()?.renderSetup();
      if(j.state!=="running") break;
      await new Promise(r=>setTimeout(r, 600)); } }
    catch(e){ S.download.state="error"; S.download.error="Lost contact with the dashboard server. Is it still running?"; }
    finally { polling=false; ui()?.renderAll(); }
  }
  /**
   * Ask the server to download a browser model, then follow its progress (a refusal is shown as a download error).
   * @param {string} id - One of BROWSER_MODELS.
   */
  async function downloadBrowser(id){
    if(!S.secure) throw new Error("AI is off: run make run (or bash scripts/run.sh) in the project folder.");
    const r = await post("/api/models/install", {model:id});
    if(!r.ok){ let m="HTTP "+r.status; try { m=(await r.json()).error||m; } catch(e){} S.download.state="error"; S.download.model=id; S.download.error=m; return; }
    S.download.state="running"; S.download.model=id; S.download.bytes=0; S.download.total=0; S.download.error="";
    pollDownload();
  }
  /** Ask the server to cancel the model download. */
  async function cancelDownload(){ await post("/api/models/cancel"); }
  /**
   * Remove a browser model: unload it, delete its files on the server and its copy in the browser cache.
   * @param {string} id - One of BROWSER_MODELS.
   */
  async function removeBrowser(id){
    if(S.browser.loaded===id) await unloadBrowser();
    const r = await post("/api/models/remove", {model:id});
    try { const webllm = await import(new URL("../vendor/web-llm-0.2.86.js", location.href).href);   // also free the browser's copy
      await webllm.deleteModelAllInfoInCache(id, appConfigFor(id)); } catch(e){}
    if(r.ok) delete S.installed[id];
    await checkSecure();
  }
  /**
   * Ask Ollama to download (pull) one of the suggested models from its own library, showing its progress.
   * Does nothing without the lock-down or while another pull runs.
   * @param {string} name - One of OLLAMA_SUGGEST, such as "qwen3:4b".
   */
  async function pullOllama(name){
    if(!S.secure || S.ollama.pull?.status==="running") return;
    if(!OLLAMA_SUGGEST.some(m=>m.name===name)) throw new Error("Not a suggested model.");
    const ctl=new AbortController(); S.ollama.pull={name, status:"running", text:"Starting", completed:0, total:0, err:"", ctl};
    const show=()=>ui()?.renderSetup();
    try {
      const res = await fetch(OLLAMA+"/api/pull", {method:"POST", signal:ctl.signal, headers:{"content-type":"application/json"}, body:JSON.stringify({model:name, stream:true})});
      if(!res.ok) throw new Error("Ollama: HTTP "+res.status);
      for await (const j of ndjson(res)){ if(j.error) throw new Error(j.error); S.ollama.pull.text=j.status||""; if(j.total){ S.ollama.pull.total=j.total; S.ollama.pull.completed=j.completed||0; } show(); }
      S.ollama.pull.status="done";
    } catch(e){ S.ollama.pull.status = e.name==="AbortError" ? "cancelled" : "error"; S.ollama.pull.err = e.name==="AbortError" ? "" : e.message; }
    await discoverOllama(); ui()?.renderAll();
  }
  /** Cancel the running Ollama model download. */
  function cancelPull(){ S.ollama.pull?.ctl?.abort(); }

  // --- Model menu ---
  // Every model is named by a "ref" such as "browser:Qwen3-1.7B-q4f16_1-MLC" or "ollama:qwen3:4b".

  /**
   * Build the model menu: browser models and Ollama models, each marked disabled when it cannot run now.
   * @returns {Array<{group: string, items: Array<{ref: string, label: string, disabled: boolean}>}>}
   */
  function menu(){
    return [
      {group:"In this browser", items: BROWSER_MODELS.map(m=>{ const inst=m.id in S.installed;
        return {ref:"browser:"+m.id, label:`${m.label}${S.browser.loaded===m.id?" · loaded":inst?"":" · not downloaded"}`, disabled:!S.secure||!hasWebGPU()||!inst}; })},
      {group:"Ollama on this computer", items: S.ollama.models.length ? S.ollama.models.map(n=>({ref:"ollama:"+n, label:n, disabled:!S.secure})) :
        [{ref:"", label: S.ollama.status==="ok" ? "No models yet: download one in AI setup" : "Not connected: see AI setup", disabled:true}]}];
  }
  /** Split a model ref such as "ollama:qwen3:4b" into {kind, model}. */
  function parse(ref){ const i=ref.indexOf(":"); return {kind:ref.slice(0,i), model:ref.slice(i+1)}; }
  /** The menu label for a ref, without its status suffix. */
  function label(ref){ for(const g of menu()) for(const i of g.items) if(i.ref===ref) return i.label.replace(/ · (loaded|not downloaded)$/,""); return ref; }
  /** True if the model can answer now (lock-down on, and downloaded or offered by Ollama). */
  function available(ref){ if(!ref || !S.secure) return false; const r=parse(ref);
    if(r.kind==="browser") return hasWebGPU() && (r.model in S.installed);
    if(r.kind==="ollama") return S.ollama.models.includes(r.model);
    return false; }
  /** The loaded browser model if any, else the first available model in the menu, else "". */
  function firstAvailable(){ if(S.browser.loaded && available("browser:"+S.browser.loaded)) return "browser:"+S.browser.loaded;
    for(const g of menu()) for(const i of g.items) if(i.ref && !i.disabled && available(i.ref)) return i.ref; return ""; }

  // --- Ollama (this computer only) ---
  // Ollama can also run "cloud" models that send prompts to ollama.com; those are hidden.

  /** List the Ollama models on this computer, hiding "cloud" models; returns S.ollama with the status. */
  async function discoverOllama(){
    if(!S.secure){ S.ollama.status="down"; S.ollama.err="AI is off: run make run (or bash scripts/run.sh) in the project folder."; return S.ollama; }
    try { const r = await fetch(OLLAMA+"/api/tags"); if(!r.ok) throw new Error("HTTP "+r.status);
      const j = await r.json(), all=j.models||[];
      const cloud = m => /(^|[-:])cloud($|[-:])/i.test(m.name) || m.remote_host || m.remote_model;   // these send prompts to ollama.com
      S.ollama.models = all.filter(m=>!cloud(m)).map(m=>m.name).sort(); S.ollama.hidden = all.filter(cloud).map(m=>m.name);
      S.ollama.status="ok"; S.ollama.err=""; }
    catch(e){ S.ollama.models=[]; S.ollama.status="down"; S.ollama.err="Couldn't reach Ollama on this computer (127.0.0.1:11434). Is it running?"; }
    return S.ollama;
  }

  // --- In-browser engine (vendored; model files from this computer) ---
  // WebLLM runs the model on the computer's graphics chip (WebGPU), reading the files the server saved.

  /**
   * Load a browser model into WebLLM (replacing any loaded model) and return the engine.
   * @param {string} id - One of BROWSER_MODELS, already downloaded.
   * @param {function(Object)} [onProgress] - Called with S.browser as loading progresses.
   * @returns {Promise<Object>} The WebLLM engine.
   */
  async function loadBrowser(id, onProgress){
    if(S.browser.loaded===id && S.browser.engine) return S.browser.engine;
    if(!S.secure) throw new Error("AI is off: run make run (or bash scripts/run.sh) in the project folder.");
    if(!hasWebGPU()) throw new Error("This browser doesn't support WebGPU. Use a recent Chrome or Edge, or Ollama.");
    if(!(id in S.installed)) throw new Error("This model isn't downloaded yet: use Download in AI setup.");
    S.browser.loading=id; S.browser.progress=0; S.browser.err="";
    try {
      const webllm = await import(new URL("../vendor/web-llm-0.2.86.js", location.href).href);
      if(S.browser.engine){ try { await S.browser.engine.unload(); } catch(e){} }
      const engine = await webllm.CreateMLCEngine(id, {appConfig:appConfigFor(id), initProgressCallback: r=>{ S.browser.progress=r.progress||0; S.browser.text=r.text||""; onProgress && onProgress(S.browser); }});
      S.browser.engine=engine; S.browser.loaded=id; return engine;
    } catch(e){ S.browser.err = e.message; throw e; }
    finally { S.browser.loading=null; onProgress && onProgress(S.browser); }
  }
  /** WebLLM settings for model id that point at the model files served by the dashboard server (4,096-token context). */
  function appConfigFor(id){ const origin=location.origin;
    return {useIndexedDBCache:true, model_list:[{model:`${origin}/models/${id}/resolve/main/`, model_id:id,
      model_lib:`${origin}/models/libs/${S.installed[id]}`, overrides:{context_window_size:4096}}]}; }
  /** Unload the in-browser model, freeing its memory. */
  async function unloadBrowser(){ if(S.browser.engine){ try { await S.browser.engine.unload(); } catch(e){} } S.browser.engine=null; S.browser.loaded=null; }

  // --- Retrieval over the committed public documents ---
  // A small model cannot read every document at once, so only the passages that best match the
  // question are sent with it. STOP lists common words that carry no meaning for the search.
  const STOP = new Set("the and for are but not you all any can had her was one our out has have this that with from they will would there their what about which when your into than then them these some how does why who where its also more most such only other just over under".split(" "));
  /** The searchable words in s: lowercase, three letters or more, common words dropped. */
  const words = s => (s.toLowerCase().match(/[a-z0-9][a-z0-9-]{2,}/g)||[]).filter(w=>!STOP.has(w));
  let CHUNKS=null, DF=null, AVG=0;
  /** Split each document into overlapping passages (1,600 characters every 1,400) under their headings, and count words. */
  function buildChunks(){
    CHUNKS=[];
    window.CHAT_DOCS.docs.forEach(d=>{
      let head="", buf=[];
      // Cut the text gathered under the current heading into passages, skipping very short ones.
      const flush=()=>{ const text=buf.join("\n").trim(); if(text.length>80){ for(let i=0;i<text.length;i+=1400) CHUNKS.push({path:d.path, head, text:text.slice(i,i+1600)}); } buf=[]; };
      d.text.split("\n").forEach(l=>{ if(/^#{1,4}\s/.test(l)){ flush(); head=l.replace(/^#+\s/,""); } buf.push(l); });
      flush();
    });
    DF={}; CHUNKS.forEach(c=>{ c.tf={}; const w=words(c.head+" "+c.text); c.len=w.length; w.forEach(x=>c.tf[x]=(c.tf[x]||0)+1); Object.keys(c.tf).forEach(x=>DF[x]=(DF[x]||0)+1); });
    AVG=d3.mean(CHUNKS,c=>c.len);
  }
  /**
   * Find the passages most relevant to a question, scored with BM25 (a standard search-engine formula).
   * @param {string} query - The question and recent context.
   * @param {number} budget - About how many characters of passages to return.
   * @returns {Object[]} Passages ({path, head, text}), best first.
   */
  function retrieve(query, budget){
    if(!CHUNKS) buildChunks();
    const q=[...new Set(words(query))], N=CHUNKS.length;
    const scored=CHUNKS.map(c=>({c, s:d3.sum(q,w=>{ const f=c.tf[w]||0; if(!f) return 0; const idf=Math.log(1+(N-DF[w]+0.5)/(DF[w]+0.5)); return idf*f*2.2/(f+1.2*(0.25+0.75*c.len/AVG)); })})).sort((a,b)=>b.s-a.s);
    const out=[]; let used=0;
    for(const {c,s} of scored){ if(s<=0) break; if(used+c.text.length>budget) continue; out.push(c); used+=c.text.length; if(used>budget*0.9) break; }
    return out;
  }
  /** The passages retrieved for query, up to budget characters, wrapped in tags for the model's prompt. */
  const context = (query, budget) => `<project_passages note="the passages from HousingCast's public documents most relevant to the question">\n` +
    retrieve(query, budget).map(c=>`<passage source="${c.path}${c.head?" · "+c.head:""}">\n${c.text}\n</passage>`).join("\n") + "\n</project_passages>";

  // --- Streaming helpers ---
  // Answers arrive a few words at a time, so they can be shown as they are written.

  /** Read a streamed response one JSON object per line, yielding each object. */
  async function* ndjson(res){ const reader=res.body.getReader(), dec=new TextDecoder(); let buf="";
    for(;;){ const {value,done}=await reader.read(); if(done) break; buf+=dec.decode(value,{stream:true});
      let i; while((i=buf.indexOf("\n"))>=0){ const line=buf.slice(0,i).trim(); buf=buf.slice(i+1); if(line) yield JSON.parse(line); } }
    if(buf.trim()) yield JSON.parse(buf); }
  /**
   * Split the model's thinking, written between <think> and </think> (Qwen3 and similar), from its answer as the text streams in.
   * @param {{onText: function(string), onThinking: function(string)}} h - Receive the answer and the thinking.
   * @returns {function(string)} Call with each new piece of text.
   */
  function thinkSplitter(h){ let inThink=false, pend="";
    return t=>{ pend+=t; for(;;){
      if(inThink){ const e=pend.indexOf("</think>"); if(e<0){ const keep=Math.max(0,pend.length-8); if(keep){ h.onThinking(pend.slice(0,keep)); pend=pend.slice(keep); } return; } h.onThinking(pend.slice(0,e)); pend=pend.slice(e+8); inThink=false; }
      else { const s=pend.indexOf("<think>"); if(s<0){ const keep=Math.max(0,pend.length-7); if(keep){ h.onText(pend.slice(0,keep)); pend=pend.slice(keep); } return; } if(s) h.onText(pend.slice(0,s)); pend=pend.slice(s+7); inThink=true; } } }; }

  // --- Ask a model ---
  // Builds the prompt (rules, passages, figures, recent history) and streams the answer from either kind of model.

  /**
   * Ask a model one question with the project passages and figures, streaming the answer.
   * @param {string} ref - The model, such as "ollama:qwen3:4b".
   * @param {{system: string, figures: string, history: Array<{role: string, text: string}>, question: string, json: ?Object}} req
   *   The rules, the dashboard figures, earlier turns, the question, and optionally a JSON schema the answer must follow.
   * @param {{onText: function, onThinking: function, onStatus: function}} h - Receive the answer, thinking and loading status.
   * @param {AbortSignal} [signal] - Stops the answer when the reader presses Stop.
   * @returns {Promise<{text: string, thinking: string, model: string}>}
   */
  async function run(ref, req, h, signal){
    if(!S.secure) throw new Error("AI is off: run make run (or bash scripts/run.sh) in the project folder.");
    const r=parse(ref); h = Object.assign({onText(){}, onThinking(){}, onStatus(){}}, h);
    const lastUser = (req.history.filter(t=>t.role==="user").slice(-1)[0]||{text:""}).text;
    const sys = `${req.system}\n\n${context(req.question+" "+lastUser, r.kind==="browser"?5200:11000)}\n\n${req.figures}\n\nYou run on the reader's own computer and see only the passages above. If they don't cover the question, say so plainly.`;
    const hist = req.history.filter(t=>t.role==="user"||t.role==="assistant").slice(-(r.kind==="browser"?4:8));
    const msgs = [{role:"system", content:sys}].concat(hist.map(t=>({role:t.role, content:t.text})));
    const isQwen3 = r.kind==="browser" ? (BROWSER_MODELS.find(m=>m.id===r.model)||{}).qwen3 : /qwen3/i.test(r.model);
    msgs.push({role:"user", content: req.question + (req.json ? `\n\nReply with JSON only, no other text, matching this JSON schema:\n${JSON.stringify(req.json)}` : "") + (isQwen3 ? " /no_think" : "")});
    let text="", thinking="";
    const split = thinkSplitter({onText:t=>{ text+=t; h.onText(t); }, onThinking:t=>{ thinking+=t; h.onThinking(t); }});
    if(r.kind==="browser"){
      const engine = await loadBrowser(r.model, s=>h.onStatus(s.loading?`Loading ${r.model.replace(/-q4f16.*/,"")}: ${Math.round(s.progress*100)}%`:""));
      h.onStatus("");
      const stream = await engine.chat.completions.create({messages:msgs, stream:true});
      for await (const ch of stream){ if(signal && signal.aborted){ try { engine.interruptGenerate(); } catch(e){} throw new DOMException("Aborted","AbortError"); } const d=ch.choices?.[0]?.delta?.content; if(d) split(d); }
    } else if(r.kind==="ollama"){
      const res = await fetch(OLLAMA+"/api/chat", {method:"POST", signal, headers:{"content-type":"application/json"},
        body:JSON.stringify({model:r.model, messages:msgs, stream:true, options:{num_ctx:8192}})});
      if(!res.ok){ let m=`Ollama: HTTP ${res.status}`; try { m+=": "+(await res.json()).error; } catch(e){} throw new Error(m); }
      for await (const j of ndjson(res)){ if(j.error) throw new Error(j.error); if(j.message?.thinking){ thinking+=j.message.thinking; h.onThinking(j.message.thinking); } if(j.message?.content) split(j.message.content); }
    } else throw new Error("Unknown model.");
    split("<think>");   // flush (an unmatched opener is ignored)
    return {text, thinking, model:r.model};
  }
  /**
   * Ask for one answer as JSON (checks from the chat and the Audit tab); the caller validates it.
   * @param {string} ref - The model.
   * @param {string} system - The rules.
   * @param {string} question - The request.
   * @param {Object} schema - The JSON schema the answer must follow.
   * @returns {Promise<Object>} The answer from its first "{" to its last "}", parsed; throws if there is none.
   */
  async function json(ref, system, question, schema){
    const out = await run(ref, {system, figures:"", history:[], question, json:schema}, {});
    const t=out.text, a=t.indexOf("{"), b=t.lastIndexOf("}");
    if(a<0||b<a) throw new Error("The model didn't return JSON. Try a larger model.");
    return JSON.parse(t.slice(a,b+1));
  }

  // On load: check the lock-down, then look for Ollama, then redraw the chat.
  checkSecure().then(ok=>{ if(ok) discoverOllama().then(()=>ui()?.renderAll()); else ui()?.renderAll(); });
  return {S, BROWSER_MODELS, OLLAMA_SUGGEST, downloadBrowser, cancelDownload, removeBrowser, pullOllama, cancelPull, menu, parse, label, available, firstAvailable, checkSecure, discoverOllama, loadBrowser, unloadBrowser, run, json, retrieve, hasWebGPU};
})();
