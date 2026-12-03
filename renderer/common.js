// Shared helpers for PM Toolkit pages: model picker, escaping, saving files.
window.PMT = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* ---------- sidebar, shared by every page ---------- */
  const ICONS = {
    home: '<path d="M3 11l9-7 9 7v8.5a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H4.5A1.5 1.5 0 0 1 3 19.5z"/>',
    spec: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h3.5"/>',
    sim: '<circle cx="8.5" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 19c.8-3 2.9-4.5 5.5-4.5S13.2 16 14 19M13 15.2c.9-.5 1.9-.7 3-.7 2.6 0 4.7 1.5 5 4.5"/>',
    pre: '<path d="M12 3l8 3.5V12c0 4.4-3.3 8-8 9-4.7-1-8-4.6-8-9V6.5z"/><path d="M12 8v5M12 16.2v.3"/>',
    dec: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'
  };
  const icon = (k, tint = "") => `<span class="ti ${tint || k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg></span>`;
  ICONS.library = '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14z"/>';
  ICONS.test = '<path d="M12 3l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 8.7l5.4-.8z"/>';
  ICONS.own = '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>';
  const nav = [["library", "index.html#library", "Practice library", "sim"], ["test", "index.html#test", "AI test", "spec"], ["own", "index.html#own", "Your own situation", "dec"]];
  const soon = [];
  const side = $("side");
  if (side) side.innerHTML = `
    <a class="brand" href="index.html"><span class="brand-mark" style="background:#ea580c"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="8.5" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 19c.8-3 2.9-4.5 5.5-4.5S13.2 16 14 19M13 15.2c.9-.5 1.9-.7 3-.7 2.6 0 4.7 1.5 5 4.5"/></svg></span><span><b>Stakeholder Simulator</b><span>by Harshit Shroff</span></span></a>
    <div class="nav-label">MODES</div>
    <nav class="nav">${nav.map(([k, href, label, tint]) => `<a href="${href}" data-track="${k}">${icon(k, tint)}<span class="l">${label}</span></a>`).join("")}
    ${soon.map(([k, label]) => `<span class="soon">${icon(k)}<span class="l">${label}</span><em>Soon</em></span>`).join("")}</nav>
    <div class="side-foot"><button class="model-btn" id="modelBtn" aria-haspopup="dialog" aria-expanded="false"><span class="dot" id="mdot"></span><span style="min-width:0"><small>Local model</small><span id="mlabel">Checking</span></span></button></div>`;
  if (!$("modelPop")) document.body.insertAdjacentHTML("beforeend", `<div class="pop" id="modelPop" role="dialog" aria-label="Local model" hidden>
    <p class="pop-title">Local model</p><p class="muted small" id="mstatus">Checking Ollama</p>
    <label class="field-label" for="msel">Model</label><select id="msel"></select>
    <p class="muted small">Bigger models give better answers but take longer.</p>
    <div class="row"><button class="btn quiet" id="mrefresh">Check again</button><button class="btn" id="mclose">Done</button></div></div>`);

  /* ---------- recent work, kept on this computer ---------- */
  const RKEY = "pmt_recent";
  const recent = () => { try { return JSON.parse(localStorage.getItem(RKEY) || "[]"); } catch (e) { return []; } };
  const addRecent = item => { try { const list = [{ ...item, at: Date.now() }, ...recent()].slice(0, 8); localStorage.setItem(RKEY, JSON.stringify(list)); } catch (e) { /* storage unavailable */ } };
  const state = { ok: null, models: [], current: "" };
  const listeners = [];

  async function check() {
    if (!window.specAgent) {
      Object.assign(state, { ok: false, models: [] });
      if ($("mlabel")) $("mlabel").textContent = "Open in the PM Toolkit app";
      if ($("mdot")) $("mdot").className = "dot off";
      listeners.forEach(f => f(state));
      return state;
    }
    const st = await window.specAgent.status();
    Object.assign(state, { ok: st.ok, models: st.models || [], current: st.current });
    if (st.ok && state.models.length && !state.models.includes(state.current)) state.current = await window.specAgent.setModel(state.models[0]);
    const ready = st.ok && state.models.length;
    if ($("mdot")) $("mdot").className = "dot " + (ready ? "on" : "off");
    if ($("mlabel")) $("mlabel").textContent = !st.ok ? "Ollama not running" : !state.models.length ? "No model installed" : state.current;
    if ($("mstatus")) $("mstatus").textContent = !st.ok ? "Ollama isn't running. Open the Ollama app, then check again." : !state.models.length ? "No models yet. In PowerShell run: ollama pull qwen2.5:7b" : "Connected to Ollama on this computer.";
    if ($("msel")) { $("msel").innerHTML = state.models.map(m => `<option ${m === state.current ? "selected" : ""}>${esc(m)}</option>`).join(""); $("msel").disabled = !state.models.length; }
    listeners.forEach(f => f(state));
    return state;
  }

  function initPicker() {
    const pop = $("modelPop"), btn = $("modelBtn");
    if (!pop || !btn) return;
    const close = () => { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); };
    btn.onclick = () => { pop.hidden = !pop.hidden; btn.setAttribute("aria-expanded", String(!pop.hidden)); if (!pop.hidden) check(); };
    $("mclose").onclick = close;
    $("mrefresh").onclick = check;
    $("msel").onchange = async e => { state.current = await window.specAgent.setModel(e.target.value); $("mlabel").textContent = state.current; };
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) close(); });
  }

  function banner() {
    if (state.ok === false) return `<div class="notice bad">Ollama isn't running, so the tools can't think yet. Open the Ollama app from the Start menu, then check again.<div class="row"><button class="btn quiet" data-act="checkModel">Check again</button></div></div>`;
    if (state.ok && !state.models.length) return `<div class="notice warn">Ollama is running but no model is installed yet. Open PowerShell and run <b>ollama pull qwen2.5:7b</b>, then check again.<div class="row"><button class="btn quiet" data-act="checkModel">Check again</button></div></div>`;
    return "";
  }

  async function ask(agent, data) {
    if (!window.specAgent) throw new Error("Open this inside the PM Toolkit app.");
    const r = await window.specAgent.run(agent, data);
    if (!r || r.error) { const err = new Error(r?.error || "No answer from the model."); err.code = r?.code; throw err; }
    return r.result;
  }

  async function exportFile(kind, blocks, name) {
    if (!window.specAgent) return { error: "Open this inside the PM Toolkit app to save files." };
    return kind === "pdf" ? window.specAgent.exportPdf(blocks, name) : window.specAgent.exportDocx(blocks, name);
  }

  initPicker();
  return { $, esc, icon, state, check, banner, ask, exportFile, recent, addRecent, onModel: f => listeners.push(f) };
})();
