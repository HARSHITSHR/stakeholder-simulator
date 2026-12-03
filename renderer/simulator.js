{
const { $, esc } = PMT;
const LIMITS = { Easy: 14, Medium: 12, Hard: 10 };
const INDUSTRIES = ["Any industry", "Fintech", "Quick commerce", "B2B SaaS", "Industrial IoT", "Healthcare", "EdTech", "Travel", "Media and streaming"];
const STEPS = { pick: [1, "Choose a scenario"], custom: [1, "Choose a scenario"], build: [1, "Choose a scenario"], brief: [2, "Read the brief"], chat: [3, "Talk to the stakeholders"], plan: [4, "Propose your plan"], thinking: [4, "Propose your plan"], done: [5, "Your debrief"] };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9%₹]+/g, " ").trim();

let S;
function reset(mode) { S = { mode, stage: "pick", track: "library", test: false, difficulty: "Medium", industry: "Any industry", pipe: [], meta: null, limit: 12, sc: null, people: {}, active: null, used: 0, plan: "", ai: null, err: null, retry: null, busy: false, thinkMsg: "", custom: "", toast: "" }; }

/* ---------- state helpers ---------- */
function load(sc, opts = {}) {
  S.sc = sc; S.used = 0; S.plan = ""; S.ai = null; S.test = !!opts.test; S.limit = opts.limit || 12; S.meta = opts.meta || null;
  S.people = {};
  sc.stakeholders.forEach(p => { S.people[p.id] = { trust: clamp(Number(p.start) || 5, 0, 10), revealed: false, history: [{ from: "them", text: p.opener, opener: true }] }; });
  S.active = sc.stakeholders[0].id;
}
const person = id => S.sc.stakeholders.find(p => p.id === id);
const pmMessages = () => Object.values(S.people).flatMap(p => p.history.filter(m => m.from === "pm").map(m => m.text));
const historyText = id => S.people[id].history.map(m => (m.from === "pm" ? "PM: " : person(id).name + ": ") + m.text).join("\n");
function transcript() { return S.sc.stakeholders.map(p => `--- With ${p.name} (${p.role}) ---\n` + historyText(p.id)).join("\n\n"); }

/* ---------- tone: checked in code, then combined with how the stakeholder felt it ---------- */
const TONES = ["respectful", "neutral", "pushy", "dismissive", "hurtful"];
const TONE_LABEL = { respectful: "Respectful", neutral: "Neutral", pushy: "Pushy", dismissive: "Dismissive", hurtful: "Hurtful" };
const TONE_POINTS = { respectful: 5, neutral: 4, pushy: 2.5, dismissive: 2, hurtful: 1 };
const HURT_RX = [/\b(stupid|idiot|useless|incompetent|lazy|pathetic|dumb|ridiculous|nonsense|rubbish|clueless|careless)\b/i, /\bshut up\b/i, /\bnot my problem\b/i, /\bdeal with it\b/i, /\bi don'?t care\b/i, /\byour fault\b/i, /\byou (always|never)\b/i, /\bwhy didn'?t you\b/i, /\byou should have\b/i, /\b(stop making|no more) excuses\b/i, /\bred tape\b/i, /\bvanity metrics\b/i];
const PUSH_RX = [/\bjust (do|ship|make|get|fix|build|squeeze|add|deliver)\b/i, /\bcan'?t you just\b/i, /\basap\b/i, /\bno matter what\b/i, /\bwhatever it takes\b/i, /\bfull stop\b/i, /\bnon ?negotiable\b/i, /\bi don'?t want to hear\b/i, /\bwhatever\b/i, /!{2,}/];
const POLITE_RX = [/\bplease\b/i, /\bthank(s| you)\b/i, /\bappreciate\b/i, /\bi (understand|hear you)\b/i, /\bhelp me understand\b/i, /\bwhat do you think\b/i, /\bcould we\b/i, /\bwould it\b/i, /\bfair point\b/i];
const REPAIR_RX = [/\bsorry\b/i, /\bapologi/i, /\bmy bad\b/i, /\bi was wrong\b/i, /\bcame out wrong\b/i, /\bfair point\b/i, /\byou'?re right\b/i, /\bi didn'?t mean\b/i];
function toneCheck(text) {
  const hits = rx => rx.map(r => (text.match(r) || [])[0]).filter(Boolean);
  const hurt = hits(HURT_RX), push = hits(PUSH_RX), caps = (text.match(/\b[A-Z]{3,}\b/g) || []).filter(w => !["PRD", "CEO", "CTO", "API", "UPI", "KPI", "MVP", "ETA", "CSV", "SLA", "OKR", "ROI", "B2B", "QA", "HR", "PAN"].includes(w));
  if (caps.length >= 2) push.push("shouting in capitals");
  const polite = hits(POLITE_RX).length > 0, repair = hits(REPAIR_RX).length > 0;
  const level = hurt.length ? "hurtful" : push.length ? "pushy" : polite ? "respectful" : "neutral";
  return { level, hits: [...hurt, ...push], polite, repair };
}
const worse = (a, b) => TONES[Math.max(TONES.indexOf(a), TONES.indexOf(b))] || "neutral";

/* scores the app computes itself, from the session record */
function codeScores() {
  const total = S.sc.stakeholders.length, found = Object.values(S.people).filter(p => p.revealed).length;
  const avgTrust = Object.values(S.people).reduce((a, p) => a + p.trust, 0) / total;
  return {
    found, total, avgTrust,
    discovery: found ? clamp(Math.round(1 + 4 * found / total), 1, 5) : 1,
    trust: clamp(Math.round(avgTrust / 2), 1, 5),
    efficiency: found ? clamp(Math.round(1 + 4 * (found / total) * (1 - 0.5 * S.used / S.limit)), 1, 5) : 1,
    ...toneStats()
  };
}
function toneStats() {
  // A hurtful message scores 0, and costs a further 1.5 points if never repaired, 0.5 if repaired later.
  let sum = 0, n = 0, hurtCount = 0, respectful = 0, penalty = 0;
  Object.values(S.people).forEach(p => {
    const h = p.history.filter(m => m.from === "pm");
    h.forEach((m, i) => {
      const t = m.tone || "neutral"; n++;
      sum += t === "hurtful" ? 0 : TONE_POINTS[t];
      if (t === "respectful") respectful++;
      if (t === "hurtful") { hurtCount++; penalty += h.slice(i + 1).some(x => x.repaired) ? 0.5 : 1.5; }
    });
  });
  const avg = n ? sum / n - penalty : 4;
  return { tone: clamp(Math.round(avg), 1, 5), hurtCount, respectful, msgCount: n };
}
function allScores(a) {
  const c = codeScores(), plan = clamp(Math.round(Number(a?.plan_score) || 1), 1, 5), comm = clamp(Math.round(Number(a?.communication_score) || 1), 1, 5);
  return { ...c, plan, comm, overall: ((c.discovery + c.trust + c.efficiency + plan + comm + c.tone) / 6).toFixed(1) };
}
const verifiedQuote = q => { const n = norm(q); return n.length > 3 && pmMessages().some(m => norm(m).includes(n)); };

/* ---------- views ---------- */
function syncNav() { document.querySelectorAll(".nav a[data-track]").forEach(a => { if (a.dataset.track === S.track) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); }
const BUSY_STAGES = ["build", "chat", "plan", "thinking"];
function fromHash() { const k = (location.hash || "").slice(1); if (!["library", "test", "own"].includes(k) || S.mode === "demo") return; if (BUSY_STAGES.includes(S.stage) && S.stage !== "pick") { if (S.track !== k) history.replaceState(null, "", "#" + S.track); return; } S.track = k; S.err = null; if (S.stage !== "pick" && S.stage !== "custom") S.stage = "pick"; render(); }
window.addEventListener("hashchange", fromHash);
function render() {
  syncNav();
  const st = STEPS[S.stage], labels = ["Scenario", "Brief", "Conversation", "Plan", "Debrief"];
  $("app").innerHTML = (S.mode === "demo" ? `<div class="notice info">You're watching a recorded example session. <button class="link" data-act="exitDemo">Exit example</button></div>` : "") +
    `<ol class="stepper" aria-label="Progress">${labels.map((l, i) => `<li class="${i + 1 < st[0] ? "done" : i + 1 === st[0] ? "now" : ""}" ${i + 1 === st[0] ? 'aria-current="step"' : ""}><span class="n">${i + 1 < st[0] ? "✓" : i + 1}</span><span class="l">${l}</span></li>`).join("")}</ol>` +
    `<div class="panel ${S.stage === "chat" ? "bare" : ""}">${({ pick, custom: pick, build, brief, chat, plan, thinking, done })[S.stage]()}</div>`;
  if (S.stage === "chat") { const c = $("chatBox"); if (c) c.scrollTop = c.scrollHeight; }
}

function pick() {
  const tracks = [["library", "Practice library", "Six hand written scenarios with known answers. Best for learning."], ["test", "AI test", "A team of AI agents builds a fresh scenario you've never seen. Graded like a test."], ["own", "Your own situation", "Describe a real conflict. The agents turn it into a scenario you can rehearse."]];
  let body = "";
  if (S.track === "library") body = `<div class="scen">${SCENARIOS.map(s => `<button data-act="choose" data-id="${s.id}"><span class="tag">${esc(s.setting.split(",")[0])}</span><b>${esc(s.title)}</b><span>${esc(s.conflict)}</span></button>`).join("")}</div>`;
  if (S.track === "test") body = `<div class="testset"><div class="field"><span class="field-label">Difficulty</span><div class="seg" role="radiogroup" aria-label="Difficulty">${["Easy", "Medium", "Hard"].map(d => `<button role="radio" aria-checked="${S.difficulty === d}" data-act="diff" data-v="${d}"><b>${d}</b><span>${LIMITS[d]} messages${d === "Hard" ? ", guarded people" : d === "Easy" ? ", open people" : ""}</span></button>`).join("")}</div></div>
    <div class="field"><label class="field-label" for="ind">Industry</label><select id="ind" data-f="industry">${INDUSTRIES.map(i => `<option ${i === S.industry ? "selected" : ""}>${i}</option>`).join("")}</select></div>
    <div class="notice info"><b>Test rules.</b> Trust meters and discoveries stay hidden until the end, as in a real meeting. You get a grade and a pass or fail at the end.</div>
    <div class="row actions"><button class="btn" data-act="genTest">Generate my test</button></div></div>`;
  if (S.track === "own") body = `<p class="muted small">Describe a real conflict in a few sentences: who disagrees, about what, and the deadline. The Designer agent builds three stakeholders and the Reviewer agent checks the scenario is fair before you play.</p>
    <textarea id="customText" class="short" data-f="custom" placeholder="For example: Our design lead wants to rebuild the checkout, but sales wants three new payment options before Diwali.">${esc(S.custom)}</textarea>
    ${S.err && S.stage === "custom" ? `<div class="notice bad" style="margin-top:12px">${esc(S.err)}</div>` : ""}
    <div class="row actions"><button class="btn" data-act="genOwn">Build my scenario</button></div>`;
  return `${PMT.banner()}<h1>Rehearse the hard conversation</h1>
  <p class="lead">Negotiate with three stakeholders. Each has a public position and a hidden constraint. Ask good questions, keep their trust, and find a plan that works for everyone.</p>
  <div class="modes" role="tablist">${tracks.map(([k, t, d]) => `<button role="tab" aria-selected="${S.track === k}" data-act="track" data-k="${k}"><b>${t}</b><span>${d}</span>${k === "test" ? `<em>Agentic</em>` : ""}</button>`).join("")}</div>
  ${body}
  <p class="small muted" style="margin-top:20px">Want to see a full session first? <button class="link small" data-act="demo">Watch a recorded example</button></p>`;
}

/* the agent pipeline: Designer, app checks, Reviewer, revision loop */
function build() {
  return `<h1>${S.track === "own" ? "Building your scenario" : "Generating your test"}</h1><p class="lead">A small team of AI agents is designing a scenario and checking it's fair before you play.</p>
  <ul class="checks">${S.pipe.map(p => `<li><span class="ic ${S.err && p.state === "work" ? "" : p.state}"></span><div><div class="${p.state ? "" : "pending"}"><b>${esc(p.agent)}</b> · ${esc(p.label)}</div>${p.note ? `<div class="sub">${esc(p.note)}</div>` : ""}</div></li>`).join("")}</ul>
  ${S.err ? `<div class="notice bad">${esc(S.err)}<div class="row"><button class="btn quiet" data-act="retry">Try again</button><button class="link" data-act="restart">Back to scenarios</button></div></div>` : ""}`;
}
function structureIssues(sc, want = 3) {
  const out = [];
  if (!sc || typeof sc !== "object") return ["The scenario was empty."];
  ["title", "brief", "goal", "strong"].forEach(k => { if (!String(sc[k] || "").trim()) out.push(`Missing ${k}.`); });
  const ps = Array.isArray(sc.stakeholders) ? sc.stakeholders : [];
  if (ps.length !== want) out.push(`Needs exactly ${want} stakeholders, got ${ps.length}.`);
  ps.forEach((p, i) => { ["name", "role", "public", "hidden", "opener", "satisfies"].forEach(k => { if (!String(p?.[k] || "").trim()) out.push(`Stakeholder ${i + 1} is missing "${k}".`); });
    if (p?.hidden && p?.opener && norm(p.opener).includes(norm(p.hidden).slice(0, 40))) out.push(`${p.name}'s opener gives away the hidden constraint.`); });
  if (new Set(ps.map(p => norm(p?.name))).size !== ps.length) out.push("Two stakeholders share a name.");
  return out;
}
async function runPipeline() {
  const own = S.track === "own", diff = own ? "Medium" : S.difficulty;
  S.stage = "build"; S.err = null; S.busy = true; S.pipe = [];
  const step = (agent, label) => { const p = { agent, label, state: "work", note: "" }; S.pipe.push(p); render(); return p; };
  const bp = own ? null : BLUEPRINT.make(diff, S.industry);
  const want = bp ? bp.count : 3, past = BLUEPRINT.pastSummary();
  const base = own ? { description: S.custom.trim(), past } : { industry: S.industry === "Any industry" ? "any industry you choose" : S.industry, difficulty: diff, avoid: SCENARIOS.map(x => x.title).join("; "), bp, past };
  try {
    if (bp) { const b = step("App", "Choosing a fresh blueprint"); b.state = "done"; b.note = `New conflict type, ${bp.count} roles, personalities and a hidden twist, avoiding your last ${Math.min(BLUEPRINT.history().length, 12)} tests.`; render(); }
    let d = step("Designer agent", own ? "Turning your situation into a scenario" : `Designing a ${diff.toLowerCase()} ${S.industry === "Any industry" ? "" : S.industry + " "}scenario`);
    let sc = await PMT.ask("sim_design", base), rounds = 1, review = null;
    while (true) {
      d.state = "done"; d.note = `Drafted “${sc?.title || "a scenario"}”.`;
      const c = step("App checks", rounds > 1 ? "Checking the revision in code" : "Checking the structure in code");
      const issues = structureIssues(sc, want);
      const twin = issues.length ? null : BLUEPRINT.tooSimilar(sc, SCENARIOS);
      if (twin) issues.push(`Too similar to “${twin.title}” (${Math.round(twin.s * 100)}% overlap). Write a clearly different story, company, numbers and solution.`);
      c.state = "done"; c.note = issues.length ? `${issues.length} problem(s): ${issues[0]}` : "Structure and novelty look right."; render();
      if (!issues.length) {
        const r = step("Reviewer agent", rounds > 1 ? "Reviewing the revision" : "Checking it is fair and solvable");
        review = await PMT.ask("sim_validate", { scenario: sc, bp, past });
        const ri = (review?.issues || []).map(String).filter(x => x.trim());
        if (review?.ok === true || !ri.length) { r.state = "done"; r.note = `Approved${review?.fairness ? `, fairness ${review.fairness} of 5` : ""}.`; break; }
        issues.push(...ri); r.state = "done"; r.note = `Sent back with ${ri.length} issue(s): ${ri[0]}`; render();
      }
      if (rounds >= 3) {
        if (structureIssues(sc, want).length) throw new Error("The agents couldn't build a complete scenario after 3 rounds. Try again, or switch to a larger model.");
        step("App", "Using the latest version after 3 rounds").state = "done"; break;
      }
      rounds++;
      d = step("Designer agent", `Revising to fix ${issues.length} issue(s)`);
      sc = await PMT.ask("sim_design", { ...base, prev: sc, issues: issues.slice(0, 8) });
    }
    sc.id = own ? "own" : "test";
    sc.stakeholders = sc.stakeholders.slice(0, want).map((p, i) => ({ ...p, id: "p" + i, start: clamp(Math.round(Number(p.start) || 5), 2, 8) }));
    if (bp) BLUEPRINT.save(sc, bp);
    S.busy = false;
    load(sc, { test: !own, limit: own ? 12 : LIMITS[diff], meta: { rounds, fairness: review?.fairness, difficulty: diff, industry: own ? "Your situation" : S.industry, twist: bp?.twist, outcome: bp?.outcome, conflict: bp?.conflict } });
    S.stage = "brief"; render(); window.scrollTo(0, 0);
  } catch (e) { S.busy = false; S.err = e.message || "Something went wrong."; S.retry = runPipeline; render(); }
}

function brief() {
  const sc = S.sc;
  return `${S.test ? `<span class="tag must" style="margin-bottom:8px;display:inline-block">AI test · ${esc(S.meta?.difficulty || "")}</span>` : ""}<h1>${esc(sc.title)}</h1><p class="muted">${esc(sc.setting)}</p>${S.meta ? `<p class="small muted">Built by the Designer and Reviewer agents in ${S.meta.rounds} round${S.meta.rounds > 1 ? "s" : ""}${S.meta.fairness ? `, fairness ${S.meta.fairness} of 5` : ""}.</p>` : ""}
  <div class="notice">${esc(sc.brief)}</div>
  <h2>Your goal</h2><p>${esc(sc.goal)}</p>
  <h2>Who's involved</h2>
  <ul class="cons">${sc.stakeholders.map(p => `<li><b>${esc(p.name)}</b>, ${esc(p.role)}<br><span class="muted">Says: “${esc(p.public)}”</span></li>`).join("")}</ul>
  <div class="notice info"><b>How it works.</b> Talk to one person at a time. You have ${S.limit} messages in total. Each person has something they haven't said yet. People open up when they trust you, so listen and ask about what's behind their position. When you're ready, propose a plan.${S.test ? " <b>Test mode:</b> trust and discoveries stay hidden until your debrief." : ""}</div>
  <div class="row actions"><button class="btn" data-act="startChat">Start the conversation</button><button class="btn quiet" data-act="back">Back</button></div>`;
}

const COLORS = ["#ea580c", "#4f46e5", "#059669", "#db2777"];
const initials = n => String(n || "?").trim().slice(0, 1).toUpperCase();
function avatar(id) { const i = S.sc.stakeholders.findIndex(p => p.id === id); return `<span class="avatar" style="background:${COLORS[i % 4]}">${esc(initials(person(id).name))}</span>`; }
function chat() {
  const left = S.limit - S.used, act = person(S.active), ps = S.people[S.active], demo = S.mode === "demo";
  const found = Object.values(S.people).filter(p => p.revealed).length;
  return `<div class="simgrid">
  <div class="people">${S.sc.stakeholders.map(p => { const s = S.people[p.id]; return `<button class="person" data-act="pickPerson" data-id="${p.id}" aria-pressed="${p.id === S.active}"><span class="phead">${avatar(p.id)}<span><b>${esc(p.name)}</b><span class="role">${esc(p.role)}</span></span></span>${s.hurt ? `<span class="hurt">Feeling hurt</span>` : ""}
    ${S.test ? `<div class="meter"><span>Trust hidden in test mode</span></div>` : `<div class="meter" title="Trust ${s.trust} of 10"><span>Trust</span><span class="m"><span class="${s.trust < 5 ? "low" : ""}" style="width:${s.trust * 10}%"></span></span><b>${s.trust}</b></div>${s.revealed ? `<span class="found">✓ Constraint found</span>` : ""}`}</button>`; }).join("")}</div>
  <div class="chatcol">
    <div class="chathead">${avatar(S.active)}<span><b>${esc(act.name)}</b><br><span class="role">${esc(act.role)} · says “${esc(act.public)}”</span></span></div>
    <div class="chat" id="chatBox" aria-live="polite">${ps.history.map(m => `<div class="msg ${m.from}"><span class="who">${m.from === "pm" ? "You" : esc(act.name)}</span>${esc(m.text)}${m.from === "pm" && m.tone && !S.test ? `<br><span class="tone t-${m.tone}">${TONE_LABEL[m.tone]}${m.repaired ? " · repaired" : ""}</span>${m.stung ? `<span class="stung">Stung: “${esc(m.stung)}”</span>` : ""}` : ""}${m.tc && !S.test ? `<br><span class="tc ${m.tc > 0 ? "up" : "down"}">Trust ${m.tc > 0 ? "+" : ""}${m.tc}</span>` : ""}</div>`).join("")}${S.busy ? `<div class="msg them typing">${esc(act.name)} is typing...</div>` : ""}</div>
    ${S.err ? `<div class="notice bad" style="margin:12px">${esc(S.err)}<div class="row"><button class="btn quiet" data-act="retry">Try again</button></div></div>` : ""}
    ${left > 0 ? `<div class="compose"><textarea id="msgText" placeholder="Write to ${esc(act.name)}... (Ctrl + Enter to send)" aria-label="Your message to ${esc(act.name)}" ${S.busy || demo ? "disabled" : ""}></textarea><button class="btn" data-act="send" ${S.busy || demo ? "disabled" : ""}>Send</button></div>`
      : `<div class="notice warn" style="margin:12px">You've used all ${S.limit} messages. Time to propose your plan.</div>`}
  </div>
  <div class="infocol">
    <div class="card"><div class="left-n">${left}<small> of ${S.limit}</small></div><p class="muted small" style="margin:4px 0 10px">messages left</p><div class="bar-t"><span class="${left <= 3 ? "low" : ""}" style="width:${left / S.limit * 100}%"></span></div>
      ${S.test ? `<p class="small muted" style="margin:12px 0 0">Test mode: discoveries are revealed in your debrief.</p>` : `<p class="small" style="margin:12px 0 0"><b>${found} of ${S.sc.stakeholders.length}</b> hidden constraints found</p>`}</div>
    ${ps.hurt ? `<div class="notice warn" style="margin:0"><b>${esc(act.name)} is hurt.</b> They won't open up until you acknowledge what landed badly.</div>` : ""}
    <div class="card"><h2>Your goal</h2><p class="small" style="margin:0">${esc(S.sc.goal)}</p></div>
    <div class="card"><h2>The situation</h2><p class="small muted" style="margin:0">${esc(S.sc.brief)}</p></div>
    <button class="btn ${left > 0 ? "quiet" : ""}" data-act="toPlan" ${S.busy || demo ? "disabled" : ""}>I'm ready to propose a plan</button>
  </div></div>`;
}

function plan() {
  const demo = S.mode === "demo";
  return `<h1>Propose your plan</h1><p class="lead">Write your decision as you'd post it to the team: what happens, who owns what, and when.</p>
  <textarea id="planText" data-f="plan" style="min-height:180px" placeholder="Decision: ..." ${demo ? "readonly" : ""}>${esc(S.plan)}</textarea>
  <div class="row actions"><button class="btn" data-act="submitPlan" ${demo ? "disabled" : ""}>Submit and get my debrief</button>${demo ? "" : `<button class="btn quiet" data-act="backToChat">Back to the conversation</button>`}</div>`;
}

function thinking() {
  return `<h1>${esc(S.thinkMsg || "Preparing your debrief")}</h1><p class="lead">${S.mode === "demo" ? "Recorded example, so this is quick." : "A senior PM is reviewing your conversation. This can take a minute."}</p>
  ${S.err ? `<div class="notice bad">${esc(S.err)}<div class="row"><button class="btn quiet" data-act="retry">Try again</button></div></div>` : `<ul class="checks"><li><span class="ic work"></span><div>Reviewing your messages and plan</div></li></ul>`}`;
}

const grade = o => { const n = Number(o); return n >= 4.5 ? "A" : n >= 4 ? "B" : n >= 3.5 ? "C" : n >= 2.5 ? "D" : "E"; };
function hurtMoments() { return S.sc.stakeholders.flatMap(p => { const h = S.people[p.id].history.filter(m => m.from === "pm"); const later = i => h.slice(i + 1).some(m => m.repaired); return h.map((m, i) => m.tone === "hurtful" ? { name: p.name, text: m.text, stung: m.stung, repaired: later(i) } : null).filter(Boolean); }); }
function rewrites() { return (S.ai?.rewrites || []).filter(r => r && r.better && verifiedQuote(r.original)).slice(0, 3); }
function done() {
  const a = S.ai, sc = S.sc, c = allScores(a), planS = c.plan, commS = c.comm, overall = c.overall;
  const helped = (a.helped || []).filter(h => verifiedQuote(h.quote)), hurt = (a.hurt || []).filter(h => verifiedQuote(h.quote));
  const cards = [["Discovery", c.discovery, `${c.found} of ${c.total} found`], ["Trust", c.trust, `average ${c.avgTrust.toFixed(1)} of 10`], ["Efficiency", c.efficiency, `${S.used} messages used`], ["Plan", planS, "judged by AI"], ["Communication", commS, "judged by AI"], ["Tone", c.tone, c.hurtCount ? `${c.hurtCount} hurtful moment${c.hurtCount > 1 ? "s" : ""}` : `${c.respectful} of ${c.msgCount} respectful`]];
  const band = Number(overall) >= 4 ? "hi" : Number(overall) >= 3 ? "mid" : "lo";
  return `<div class="hero"><div class="hero-score ${band}"><div>${overall}<span>of 5</span></div></div><div><h1 style="margin:0 0 4px">${S.test ? `Test result: ${grade(overall)} · ${Number(overall) >= 3.5 ? "Pass" : "Not yet"}` : "Your debrief"}</h1><p class="muted" style="margin:0">${esc(sc.title)} · ${S.used} of ${S.limit} messages used</p><p style="margin:8px 0 0">${esc(a.verdict || "")}</p></div></div>
  <div class="scores">${cards.map(([n, v, sub]) => `<div class="score"><strong>${v}<span style="display:inline;font-size:13px;color:var(--muted)"> / 5</span></strong><span>${n}</span><small>${esc(sub)}</small><div class="bar-t"><span class="${v < 3 ? "low" : ""}" style="width:${v * 20}%"></span></div></div>`).join("")}</div>
  ${S.meta ? `<div class="notice">This scenario was ${S.test ? "generated" : "built from your description"} by the Designer agent and approved by the Reviewer agent in ${S.meta.rounds} round${S.meta.rounds > 1 ? "s" : ""}${S.meta.fairness ? ` (fairness ${S.meta.fairness} of 5)` : ""}.${S.meta.twist ? `<br><b>The hidden twist:</b> ${esc(S.meta.twist)}. <b>The kind of answer that worked best:</b> ${esc(S.meta.outcome)}.` : ""}</div>` : ""}
  <h2>Hidden constraints</h2>
  <ul class="cons">${sc.stakeholders.map(p => { const s = S.people[p.id]; return `<li><b>${esc(p.name)}</b> <span class="${s.revealed ? "ok" : "miss"}">${s.revealed ? "✓ You found it" : "Missed"}</span> · trust ended at ${s.trust}<br>${esc(p.hidden)}</li>`; }).join("")}</ul>
  <h2>How your words landed</h2>
  <div class="timeline">${sc.stakeholders.flatMap(p => S.people[p.id].history.filter(m => m.from === "pm").map(m => `<span class="tdot t-${m.tone || "neutral"}" title="To ${esc(p.name)}: ${TONE_LABEL[m.tone || "neutral"]}"></span>`)).join("")}</div>
  <p class="small muted">Each dot is one of your messages, by stakeholder: <span class="tone t-respectful">Respectful</span> <span class="tone t-neutral">Neutral</span> <span class="tone t-pushy">Pushy</span> <span class="tone t-dismissive">Dismissive</span> <span class="tone t-hurtful">Hurtful</span></p>
  ${a.tone_feedback ? `<p>${esc(a.tone_feedback)}</p>` : ""}
  ${hurtMoments().length ? `<h3>Moments that hurt</h3>${hurtMoments().map(h => `<blockquote class="q bad">To ${esc(h.name)}: “${esc(h.text)}”<span>${h.stung ? `Stung: “${esc(h.stung)}”. ` : ""}${h.repaired ? "You repaired it later." : "Never repaired."}</span></blockquote>`).join("")}` : ""}
  ${rewrites().length ? `<h3 style="margin-top:14px">Better ways to say it</h3>${rewrites().map(r => `<blockquote class="q">You said: “${esc(r.original)}”<span>Try: “${esc(r.better)}”</span></blockquote>`).join("")}` : ""}
  <h2>Your plan</h2><p class="muted">${esc(a.plan_feedback || "")}</p>
  <h2>How you communicated</h2><p class="muted">${esc(a.communication_feedback || "")}</p>
  ${helped.length ? `<h3>What helped</h3>${helped.map(h => `<blockquote class="q good">“${esc(h.quote)}”<span>${esc(h.why)}</span></blockquote>`).join("")}` : ""}
  ${hurt.length ? `<h3 style="margin-top:14px">What hurt</h3>${hurt.map(h => `<blockquote class="q bad">“${esc(h.quote)}”<span>${esc(h.why)}</span></blockquote>`).join("")}` : ""}
  <h2>What a senior PM would have done</h2><p>${esc(a.senior_pm || "")}</p>
  <h2>The strong outcome</h2><div class="notice info">${esc(sc.strong)}</div>
  <details class="log"><summary>Full conversation</summary><ol>${sc.stakeholders.map(p => S.people[p.id].history.map(m => `<li><b>${m.from === "pm" ? "You to " + esc(p.name) : esc(p.name)}:</b> ${esc(m.text)}</li>`).join("")).join("")}</ol></details>
  <div class="export"><div class="row"><button class="btn" data-act="dlPdf">Download PDF</button><button class="btn quiet" data-act="dlDocx">Download Word</button></div><p class="toast" id="toast" style="margin:10px 0 0">${esc(S.toast)}</p>
  <p style="margin-top:16px"><button class="link" data-act="again">Try this scenario again</button> · <button class="link" data-act="restart">Choose another scenario</button></p></div>`;
}

/* ---------- actions ---------- */
async function send() {
  const t = $("msgText"), text = (t?.value || "").trim();
  if (!text || S.busy || S.used >= S.limit) return;
  const p = person(S.active), ps = S.people[S.active];
  const history = historyText(S.active);
  ps.history.push({ from: "pm", text }); S.used++;
  await reply(p, ps, history, text);
}
async function reply(p, ps, history, text) {
  S.busy = true; S.err = null; render();
  const wasHurt = !!ps.hurt, allowed = !wasHurt && (ps.revealed || ps.trust >= 5);
  const code = toneCheck(text), pmMsg = ps.history.filter(m => m.from === "pm").at(-1);
  try {
    const r = await PMT.ask("sim_reply", { brief: S.sc.brief, person: p, trust: ps.trust, hurt: wasHurt, revealAllowed: allowed, history, message: text });
    const aiTone = TONES.includes(r.tone) ? r.tone : "neutral";
    const tone = (code.level === "pushy" || code.level === "hurtful") ? worse(aiTone, code.level) : aiTone; // code can only add warnings, never overrule how it landed
    let tc = clamp(Math.round(Number(r.trust_change) || 0), -2, 2);
    if (tone === "pushy" || tone === "dismissive") tc = Math.min(tc, 0);
    if (tone === "hurtful") tc = (aiTone === "hurtful" && code.level === "hurtful") ? -3 : Math.min(tc, -2);
    const stung = String(r.stung || "").trim();
    if (pmMsg) { pmMsg.tone = tone; pmMsg.stung = stung && norm(text).includes(norm(stung)) ? stung : (tone === "hurtful" ? code.hits[0] || "" : ""); pmMsg.flags = code.hits; }
    if (tone === "hurtful") ps.hurt = true;
    else if (wasHurt && (r.repaired === true || code.repair) && (tone === "respectful" || tone === "neutral")) { ps.hurt = false; tc = Math.max(tc, 1); if (pmMsg) pmMsg.repaired = true; }
    ps.trust = clamp(ps.trust + tc, 0, 10);
    if (r.revealed === true && allowed) ps.revealed = true;
    ps.history.push({ from: "them", text: String(r.reply || "...").trim(), tc });
    S.busy = false; render();
    const box = $("msgText"); if (box) box.focus();
  } catch (e) {
    S.busy = false; S.err = e.message || "Something went wrong.";
    S.retry = () => reply(p, ps, history, text); render();
  }
}
async function debrief() {
  S.stage = "thinking"; S.thinkMsg = "Preparing your debrief"; S.err = null; render();
  const people = S.sc.stakeholders.map(p => `${p.name} (${p.role}): hidden: ${p.hidden} | uncovered: ${S.people[p.id].revealed ? "yes" : "no"} | final trust: ${S.people[p.id].trust}/10`).join("\n");
  try {
    const tones = S.sc.stakeholders.flatMap(p => S.people[p.id].history.filter(m => m.from === "pm").map(m => `To ${p.name}: "${m.text}" | felt: ${m.tone || "neutral"}${m.stung ? ` | stung by: "${m.stung}"` : ""}`)).join("\n");
    S.ai = await PMT.ask("sim_debrief", { brief: S.sc.brief, goal: S.sc.goal, strong: S.sc.strong, people, transcript: transcript(), tones, plan: S.plan });
    try { const sc6 = allScores(S.ai); PMT.addRecent({ tool: "sim", title: S.sc.title + (S.test ? " (AI test)" : S.sc.id === "own" ? " (your situation)" : ""), score: Number(sc6.overall) }); } catch (e) {}
    S.stage = "done"; render(); window.scrollTo(0, 0);
  } catch (e) { S.err = e.message || "Something went wrong."; S.retry = debrief; render(); }
}

/* ---------- export ---------- */
function blocks() {
  const a = S.ai, sc = S.sc, c = allScores(a), planS = c.plan, commS = c.comm, overall = c.overall;
  const today = new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  const B = [{ t: "title", text: `Debrief: ${sc.title}` }, { t: "sub", text: a.verdict || "" }, { t: "meta", text: `Stakeholder Simulator, PM Toolkit · ${today} · ${S.test ? `AI test (${S.meta?.difficulty}), grade ${grade(overall)} · ` : ""}Overall ${overall} of 5 · ${S.used} of ${S.limit} messages used` },
    { t: "h", text: "Scores" }, { t: "table", head: ["Area", "Score", "Basis"], widths: [2600, 1400, 5000], rows: [["Discovery", String(c.discovery), `${c.found} of ${c.total} hidden constraints found`], ["Trust", String(c.trust), `Average final trust ${c.avgTrust.toFixed(1)} of 10`], ["Efficiency", String(c.efficiency), `${S.used} messages used`], ["Plan", String(planS), "Judged by AI against the strong outcome"], ["Communication", String(commS), "Judged by AI"], ["Tone", String(c.tone), `${c.respectful} of ${c.msgCount} messages respectful, ${c.hurtCount} hurtful`]] },
    { t: "h", text: "Hidden constraints" }, { t: "table", head: ["Stakeholder", "Found", "Constraint"], widths: [2400, 1200, 5400], rows: sc.stakeholders.map(p => [`${p.name}, ${p.role}`, S.people[p.id].revealed ? "Yes" : "No", p.hidden]) },
    { t: "h", text: "How your words landed" }, ...(a.tone_feedback ? [{ t: "p", text: a.tone_feedback }] : []),
    ...(hurtMoments().length ? [{ t: "bullets", items: hurtMoments().map(h => `To ${h.name}: “${h.text}”${h.stung ? ` (stung: “${h.stung}”)` : ""}${h.repaired ? ", repaired later" : ", never repaired"}`) }] : [{ t: "p", text: "No message hurt anyone." }]),
    ...(rewrites().length ? [{ t: "h3", text: "Better ways to say it" }, { t: "bullets", items: rewrites().map(r => `You said “${r.original}”. Try: “${r.better}”`) }] : []),
    { t: "h", text: "Your plan" }, { t: "p", text: S.plan }, { t: "p", lead: "Feedback:", text: a.plan_feedback || "" },
    { t: "h", text: "How you communicated" }, { t: "p", text: a.communication_feedback || "" }];
  const helped = (a.helped || []).filter(h => verifiedQuote(h.quote)), hurt = (a.hurt || []).filter(h => verifiedQuote(h.quote));
  if (helped.length) B.push({ t: "h3", text: "What helped" }, { t: "bullets", items: helped.map(h => `“${h.quote}”: ${h.why}`) });
  if (hurt.length) B.push({ t: "h3", text: "What hurt" }, { t: "bullets", items: hurt.map(h => `“${h.quote}”: ${h.why}`) });
  B.push({ t: "h", text: "What a senior PM would have done" }, { t: "p", text: a.senior_pm || "" }, { t: "h", text: "The strong outcome" }, { t: "p", text: sc.strong }, { t: "h", text: "Full conversation" });
  sc.stakeholders.forEach(p => { B.push({ t: "h3", text: `${p.name}, ${p.role}` }); S.people[p.id].history.forEach(m => B.push({ t: "p", lead: (m.from === "pm" ? `You (${TONE_LABEL[m.tone || "neutral"]}):` : p.name + ":"), text: m.text })); });
  return B;
}
async function exportFile(kind) {
  S.toast = kind === "pdf" ? "Creating the PDF..." : "Creating the Word file..."; render();
  const r = await PMT.exportFile(kind, blocks(), `Debrief ${S.sc.title}`);
  S.toast = r?.canceled ? "" : r?.error ? r.error : r?.file ? `Saved ${r.file.split(/[\\/]/).pop()}` : ""; render();
}

/* ---------- recorded demo ---------- */
const DEMO = {
  turns: [
    ["arjun", "Before we talk timelines, help me understand what makes this a quarter. What's behind that estimate?", "Cart, pricing and payments all change, and payments is sensitive right now. I just don't want to promise dates I can't keep.", 2, false],
    ["arjun", "That makes sense, and I don't want you rushing payments either. Is something specific happening with payments that limits what we can ship?", "Yes. We're in a payments migration, so all releases are frozen for two weeks. Honestly, a basic order file upload for one client would take about a week once the freeze ends.", 1, true],
    ["priya", "Priya, I want to protect this deal as much as you do. What does Lotus Hotels actually need in the first month?", "Their renewal is up soon and it's shaky. If I'm honest, for the first month they just need to upload one order file a week. They haven't asked for the full feature yet.", 1, true],
    ["priya", "If we gave them a simple order file upload in week four, built just for them, would that keep the renewal safe?", "Honestly, yes, if I can tell them this week and call it early access built for them.", 1, false],
    ["meera", "Meera, beyond the launch date, what matters most to you about Lotus Hotels right now?", "The board review is in four weeks and retention is the headline. Lotus Hotels is our reference client, so keeping them matters more to me than the feature itself.", 1, true],
    ["meera", "My recommendation: keep the launch date, ship a simple upload for Lotus Hotels in week four after the payments freeze, and build the full feature next quarter. Priya tells them this week.", "That's a plan I can take to the board. Make sure Arjun is comfortable with week four.", 1, false]
  ],
  plan: "Decision: the launch stays on its date. Lotus Hotels gets an early access order file upload in week four, one week after the payments freeze ends. The full bulk ordering feature moves to next quarter. Priya tells Lotus Hotels this week, Arjun owns the upload scope, and I'll share a one page plan with Meera for the board review.",
  ai: { tone_feedback: "Every message acknowledged the other person before asking for something, so nobody got defensive. Saying “I want to protect this deal as much as you do” told Priya you were on her side.", rewrites: [], plan_score: 5, plan_feedback: "Your plan matches the strong outcome: it keeps the launch date, respects the payments freeze, and gives the client exactly what they need before renewal. Naming an owner for each part makes it easy to act on.", communication_score: 4, communication_feedback: "You opened every conversation by asking about the reason behind a position, which is why all three constraints came out. You could have confirmed week four with Arjun before recommending it to Meera.", helped: [{ quote: "help me understand what makes this a quarter", why: "Asking about the estimate instead of challenging it built trust with a sceptical tech lead." }, { quote: "What does Lotus Hotels actually need in the first month?", why: "This question uncovered that the client needed far less than the full feature." }], hurt: [], senior_pm: "A senior PM would do almost exactly this, plus one step: check the week four date with Arjun before taking it to the CEO, so the recommendation is already agreed by engineering. They would also suggest Priya and Arjun join the call with Lotus Hotels, so the client hears the plan from both sales and engineering.", verdict: "A strong session: you found every hidden constraint by asking why, and your plan works for all three stakeholders." }
};
async function runDemo() {
  reset("demo"); S.busy = true;
  load(SCENARIOS[0]); S.stage = "brief"; render(); await sleep(2500); if (S.mode !== "demo") return;
  S.stage = "chat"; S.busy = false; render(); await sleep(1200);
  for (const [id, pm, them, tc, rev] of DEMO.turns) {
    if (S.mode !== "demo") return;
    S.active = id; const ps = S.people[id];
    ps.history.push({ from: "pm", text: pm, tone: "respectful" }); S.used++; S.busy = true; render(); await sleep(1300); if (S.mode !== "demo") return;
    ps.trust = clamp(ps.trust + tc, 0, 10); if (rev) ps.revealed = true;
    ps.history.push({ from: "them", text: them, tc }); S.busy = false; render(); await sleep(1500);
  }
  if (S.mode !== "demo") return;
  S.plan = DEMO.plan; S.stage = "plan"; render(); await sleep(2500); if (S.mode !== "demo") return;
  S.stage = "thinking"; render(); await sleep(1200); if (S.mode !== "demo") return;
  S.ai = DEMO.ai; S.stage = "done"; render(); window.scrollTo(0, 0);
}

/* ---------- events ---------- */
$("app").addEventListener("input", e => { const f = e.target.dataset.f; if (f === "custom") S.custom = e.target.value; if (f === "plan") S.plan = e.target.value; });
$("app").addEventListener("change", e => { if (e.target.dataset.f === "industry") S.industry = e.target.value; });
$("app").addEventListener("keydown", e => { if (e.target.id === "msgText" && e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } });
$("app").addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
  const act = b.dataset.act;
  ({
    choose: () => { load(SCENARIOS.find(s => s.id === b.dataset.id)); S.stage = "brief"; render(); window.scrollTo(0, 0); },
    track: () => { S.track = b.dataset.k; S.err = null; S.stage = "pick"; history.replaceState(null, "", "#" + S.track); render(); },
    diff: () => { S.difficulty = b.dataset.v; render(); },
    genTest: () => { if (!S.busy) runPipeline(); },
    genOwn: () => { if ((S.custom || "").trim().length < 30) { S.stage = "custom"; S.err = "Describe the situation in a few sentences first: who disagrees, about what, and the deadline."; render(); return; } if (!S.busy) runPipeline(); },
    demo: () => { if (!S.busy) runDemo(); },
    exitDemo: () => { reset("live"); render(); },
    back: () => { S.stage = "pick"; render(); },
    startChat: () => { S.stage = "chat"; render(); const t = $("msgText"); if (t) t.focus(); },
    pickPerson: () => { if (S.busy) return; S.active = b.dataset.id; S.err = null; render(); const t = $("msgText"); if (t) t.focus(); },
    send, retry: () => { if (S.retry) { const r = S.retry; S.retry = null; S.err = null; r(); } },
    toPlan: () => { S.stage = "plan"; render(); },
    backToChat: () => { S.stage = "chat"; render(); },
    submitPlan: () => { S.plan = ($("planText")?.value || "").trim(); if (S.plan.length < 20) { const t = $("planText"); if (t) { t.focus(); t.placeholder = "Write at least a sentence or two about your decision."; } return; } debrief(); },
    dlPdf: () => exportFile("pdf"), dlDocx: () => exportFile("docx"),
    again: () => { const sc = S.sc, o = { test: S.test, limit: S.limit, meta: S.meta }, tr = S.track; reset("live"); S.track = tr; load(sc, o); S.stage = "brief"; render(); },
    restart: () => { const tr = S.track; reset("live"); S.track = tr === "own" || tr === "test" ? tr : "library"; render(); },
    checkModel: () => PMT.check()
  }[act] || (() => {}))();
});

reset("live");
PMT.onModel(() => { if (S.stage === "pick" && !S.busy) render(); });
const startTrack = (location.hash || "").slice(1); if (["library", "test", "own"].includes(startTrack)) S.track = startTrack;
render(); PMT.check();
}
