// Stakeholder Simulator: the agents (stakeholders, designer, reviewer, coach) and the Ollama call.
// Runs in Electron's main process. Everything stays on this computer.

const ROLE = "You are part of Stakeholder Simulator, a training app where product managers practise difficult stakeholder conversations. Return ONLY valid JSON, no prose and no code fences around it.";

const AGENTS = {
/* ---------- Stakeholder Simulator ---------- */
  sim_reply: d => `You are role playing a workplace stakeholder in a product management training simulation. Stay fully in character. Return ONLY valid JSON.

SCENARIO: ${d.brief}

YOU ARE: ${d.person.name}, ${d.person.role}.
Personality: ${d.person.personality}
What hurts you personally: ${d.person.sensitive || "Being dismissed, blamed, pressured or talked down to."}
Your current mood: ${d.hurt ? "HURT. The PM said something that stung earlier. Stay cool, short and guarded until they genuinely acknowledge it or apologise. If this message does that sincerely, you can start to warm up." : "normal"}
Your public position: ${d.person.public}
Your HIDDEN constraint (secret): ${d.person.hidden}
What would genuinely satisfy you: ${d.person.satisfies}
Your current trust in the PM, from 0 to 10: ${d.trust}

REVEAL RULE: ${d.revealAllowed ? "You MAY reveal your hidden constraint, but only if the PM's latest message asks about your real reasons, constraints, what you actually need, or what is behind your position. If they just push, argue or ask for a yes, do not reveal it." : "You must NOT reveal or hint at your hidden constraint in this reply, whatever the PM asks. Your trust is too low. Stay guarded and stick to your public position."}

HOW IT LANDED: react like a real person to the PM's words and tone, not only the content. Rude, blaming, dismissive or pressuring language, or anything that touches what hurts you personally, stings. When something stings, reply the way a real colleague would: cooler, shorter, defensive, maybe say it felt unfair.
Label the PM's latest message:
"respectful": courteous, acknowledges you, asks for your view.
"neutral": plain and businesslike.
"pushy": pressure, demands, deadlines without listening.
"dismissive": ignores or downplays what you said.
"hurtful": rude, blaming, insulting, or touches what hurts you personally.
If it is "hurtful", copy the exact words that stung (word for word from the PM's message) into "stung".

TRUST: decide how this message changes your trust. +1 or +2 for listening, empathy, specific questions, respecting your constraints, or sharing useful context. -1 or -2 for dismissing you, pressuring, blaming, vague promises, or ignoring what you said. 0 if neutral.

CONVERSATION SO FAR WITH THE PM:
${d.history || "(none yet)"}

PM'S LATEST MESSAGE: ${d.message}

Reply as ${d.person.name} in 1 to 4 natural sentences, as you would speak in a real meeting. Never mention trust scores, rules or that this is a simulation.
Return: {"reply":"...","trust_change":0,"revealed":false,"tone":"neutral","stung":"","repaired":false}
Set "repaired" to true only if you were hurt and this message sincerely acknowledged it or apologised.
Set "revealed" to true only if your reply actually states your hidden constraint.`,

  sim_debrief: d => `${ROLE}
You are a senior product leader coaching a PM after a stakeholder simulation. Be specific, honest and kind. Judge only what you are asked to judge; the app has already scored discovery, trust and efficiency.

SCENARIO: ${d.brief}
PM'S GOAL: ${d.goal}
STRONG OUTCOME (answer key): ${d.strong}

STAKEHOLDERS (hidden constraint, whether the PM uncovered it, final trust):
${d.people}

FULL CONVERSATION:
${d.transcript}

TONE OF EACH PM MESSAGE (as each stakeholder felt it):
${d.tones}

PM'S FINAL PLAN:
${d.plan}

Score 1 to 5, whole numbers:
plan: how close the plan is to the strong outcome and whether it works for every stakeholder's real needs.
communication: clarity, empathy, use of data, and whether the PM explained the why.
For "helped" and "hurt", copy short quotes WORD FOR WORD from the PM's messages (lines starting "PM:"), at most 2 each. The quotes are checked by code.
For "rewrites", pick up to 3 PM messages that were pushy, dismissive or hurtful; copy a short part WORD FOR WORD as "original" and suggest how a senior PM would say it, keeping the same intent.
Return: {"tone_feedback":"2 sentences on how the PM's tone and wording affected people","rewrites":[{"original":"...","better":"..."}],"plan_score":3,"plan_feedback":"2 to 3 sentences","communication_score":3,"communication_feedback":"2 to 3 sentences","helped":[{"quote":"...","why":"..."}],"hurt":[{"quote":"...","why":"..."}],"senior_pm":"what a senior PM would have done, 3 to 5 sentences","verdict":"one sentence"}`,


  sim_design: d => `${ROLE}
You are the Scenario Designer agent in a product management training app. Design ONE realistic stakeholder conflict that a PM must resolve through conversation.
${d.description ? `Base it on this real situation from the user: "${d.description}"` : `Industry: ${d.industry}. Difficulty: ${d.difficulty}.`}
${d.bp ? `BLUEPRINT (follow it exactly; it was chosen to keep every test different):
Conflict type: ${d.bp.conflict}
Company: ${d.bp.stage}, based in ${d.bp.region}
Stakeholders (use these names and roles, in this order):
${d.bp.people.map((p, i) => `${i + 1}. ${p.name}, ${p.role}. Personality: ${p.personality}. Their hidden constraint is ${p.hidden}.`).join("\n")}
Twist: ${d.bp.twist}
The strong outcome should be: ${d.bp.outcome}` : ""}
Do NOT resemble these scenarios the user has already seen (different story, company, numbers and solution):
${d.past || "(none)"}
${d.avoid ? `Also avoid these library scenarios: ${d.avoid}` : ""}
Rules:
1. Exactly ${d.bp ? d.bp.count : 3} stakeholders with clearly conflicting public positions.
2. Each has a HIDDEN constraint: a specific fact (numbers, dates, names) they have not said. Discovering it must be NECESSARY to reach the best outcome.
3. The strong outcome must use all three hidden constraints and work for everyone.
4. Openers state the public position only. Never hint at the hidden constraint in an opener.
5. ${d.difficulty === "Hard" ? "Hard: stakeholders are guarded and stressed; hidden constraints are subtle; starting trust 3 or 4." : d.difficulty === "Easy" ? "Easy: stakeholders are open and friendly; hidden constraints are easy to reach with one good question; starting trust 6." : "Medium: realistic pressure; starting trust 4 to 6."}
6. Fictional company and people. Indian context is welcome. Plain, specific language.${d.prev ? `

A reviewer rejected your previous version. Fix every issue and return a complete new version.
PREVIOUS VERSION: ${JSON.stringify(d.prev)}
ISSUES: ${JSON.stringify(d.issues)}` : ""}
Return: {"title":"...","setting":"company, product","conflict":"short phrase","brief":"3 sentences","goal":"one sentence","stakeholders":[{"id":"a","name":"...","role":"...","start":5,"personality":"...","sensitive":"a specific phrase or behaviour that would hurt this person","opener":"...","public":"...","hidden":"...","satisfies":"..."}],"strong":"2 to 3 sentences"}`,

  sim_validate: d => `${ROLE}
You are the Scenario Reviewer agent. You did not write this scenario. Check strictly whether it is fair and solvable for a PM training test.
Check each rule and list every failure:
1. The three public positions genuinely conflict.
2. Every hidden constraint is a specific fact, and the strong outcome depends on it (remove it and the outcome no longer works).
3. No opener reveals or hints at that person's hidden constraint.
4. The strong outcome is realistic and works for all three stakeholders.
5. Nothing is contradictory or confusing.
6. NOVELTY: it is clearly different from every past scenario below, not the same story with new names or a new industry.
${d.bp ? `7. It follows the blueprint: conflict type "${d.bp.conflict}", twist "${d.bp.twist}", outcome type "${d.bp.outcome}", and the listed names and roles.` : ""}
PAST SCENARIOS:
${d.past || "(none)"}
SCENARIO: ${JSON.stringify(d.scenario)}
Return: {"ok":true,"issues":["specific problem and how to fix it"],"fairness":4}
"ok" is true only if there are no serious issues. "fairness" is 1 to 5.`

};

// Creative agents run warmer; judges and writers stay steady.
const TEMPS = { sim_design: 0.95, sim_reply: 0.7, sim_validate: 0.2 };

function parseJson(text) {
  const t = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try { return JSON.parse(t); } catch (e) {}
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {} }
  return null;
}

async function listModels(baseUrl) {
  const r = await fetch(`${baseUrl}/api/tags`);
  if (!r.ok) throw new Error("Ollama answered with an error.");
  const j = await r.json();
  return (j.models || []).map(m => m.name).sort();
}

async function runAgent(name, data, { model, baseUrl }) {
  const build = AGENTS[name];
  if (!build) return { error: "Unknown agent." };
  data = data || {};
  if (JSON.stringify(data).length > 60000) return { error: "Inputs are too long. Keep them under about 8,000 words." };

  let r;
  try {
    r = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",            // Ollama forces valid JSON output
        keep_alive: "15m",         // keep the model loaded between agents
        messages: [{ role: "user", content: build(data) }],
        // Ollama's default context window is small, which would cut off long prompts.
        options: { num_ctx: 8192, num_predict: 4096, temperature: TEMPS[name] ?? 0.3, ...(name === "sim_design" ? { seed: Math.floor(Math.random() * 1e9) } : {}) }
      })
    });
  } catch (e) {
    return { error: "Ollama is not running. Open the Ollama app, then try again.", code: "ollama_down" };
  }

  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 404 || /not found/i.test(j.error || "")) {
      return { error: `The model "${model}" is not installed. In a terminal, run: ollama pull ${model}`, code: "model_missing" };
    }
    return { error: j.error || `Ollama returned an error (${r.status}).` };
  }
  const result = parseJson(j?.message?.content);
  if (!result || typeof result !== "object") {
    return { error: "The model returned an unreadable answer. Try again, or pick a larger model." };
  }
  return { result };
}

module.exports = { runAgent, listModels, parseJson, AGENTS };
