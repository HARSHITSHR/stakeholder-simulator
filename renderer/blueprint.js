// Stakeholder Simulator: variety engine for AI tests.
// The app, not the model, decides the shape of each new scenario, and avoids what this user saw recently.
window.BLUEPRINT = (() => {
  const CONFLICTS = [
    "A sales commitment that engineering cannot meet on time",
    "Three teams blaming each other for a drop in a key metric",
    "A leader's favourite feature that research does not support",
    "Recovering trust with a key customer after a failed release",
    "Two teams competing for the same scarce people",
    "A price change that finance wants and growth fears",
    "Compliance or legal requirements slowing a growth launch",
    "Paying down technical debt against shipping new features",
    "Removing a feature that a vocal group of users loves",
    "Build in house or buy from a vendor",
    "A partner company asking for an exclusive change",
    "Launching in a new city or country with local constraints",
    "A data privacy concern raised just before launch",
    "An investor or board promise that the roadmap cannot support",
    "A burnt out team being asked for one more push"
  ];
  const ROLES = ["Head of Sales", "Tech Lead", "CEO", "Founder", "Head of Design", "Data Analyst", "Head of Marketing", "Customer Success Manager", "Finance Head", "Legal Counsel", "Compliance Officer", "Engineering Manager", "Head of Operations", "Support Lead", "Key Account Manager", "Partner Manager", "Head of Growth", "Security Lead", "HR Business Partner", "Regional Manager", "QA Lead", "Procurement Head", "Product Marketing Manager", "Investor Relations Lead"];
  const PERSONALITIES = ["avoids conflict and says yes too easily", "blunt and impatient", "analytical, trusts only data", "warm but anxious about blame", "political, protects their reputation", "sceptical of product managers", "visionary and talks in big ideas", "quiet, shares only when asked directly", "competitive with another stakeholder", "exhausted and overloaded", "rule follower, worried about risk", "charming negotiator who trades favours"];
  const HIDDEN = ["a budget limit they are embarrassed to admit", "a legal or contractual clause only they know about", "a personal goal tied to their bonus or promotion", "a dependency on another project that changes the timeline", "a misunderstanding of what the customer actually asked for", "data they have seen that contradicts their own public position", "pressure from their own boss that they cannot say openly", "their team is burnt out or about to lose people", "a side promise they already made to someone else", "a cheaper or faster option they know about but have not mentioned"];
  const TWISTS = ["The deadline everyone is fighting about is softer than it looks", "Two stakeholders secretly want the same thing", "The person asking loudest misunderstood the customer", "The best answer is to say no, kindly, and offer something else", "One stakeholder is quietly on your side if you ask", "The real problem is different from the one being argued about", "A small first step solves most of the problem", "Someone is holding information because they were blamed last time", "No twist: a straightforward negotiation done well"];
  const OUTCOMES = ["a phased plan with a small first release", "a respectful no with a clear alternative", "reframing the problem so a different solution fits", "getting one piece of data before deciding", "a trade where each stakeholder gives something up", "escalating a decision to the right person with a recommendation"];
  const STAGES = ["a 15 person startup", "a 120 person scale up", "a 2,000 person enterprise", "a government backed programme", "a family run business going digital", "a recently acquired company"];
  const REGIONS = ["Mumbai", "Bengaluru", "Delhi NCR", "Pune", "Hyderabad", "Chennai", "Kolkata", "Ahmedabad", "Jaipur", "Kochi", "Singapore", "Dubai", "London", "Jakarta"];
  const NAMES = ["Aditi", "Rahul", "Fatima", "Joseph", "Ishaan", "Kavya", "Tenzin", "Gurpreet", "Ananya", "Vivek", "Zara", "Siddharth", "Meenakshi", "Arif", "Nikhil", "Shruti", "Rohan", "Leela", "Imran", "Tanvi", "Karthik", "Sneha", "Daniel", "Nisha", "Varun", "Pallavi", "Omar", "Deepa", "Abhay", "Ritika", "Mohan", "Esha", "Farhan", "Lakshmi", "Yash", "Mira", "Sunil", "Ayesha", "Chirag", "Neeraj"];

  const KEY = "pmt_sim_history";
  const history = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } };
  const remember = entry => { try { localStorage.setItem(KEY, JSON.stringify([entry, ...history()].slice(0, 30))); } catch (e) { /* storage unavailable */ } };

  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  // pick n items, preferring ones not used in the recent history
  function fresh(pool, used, n = 1) {
    const recent = new Set(used);
    const unused = shuffle(pool.filter(x => !recent.has(x)));
    return unused.concat(shuffle(pool.filter(x => recent.has(x)))).slice(0, n);
  }

  function make(difficulty, industry) {
    const h = history().slice(0, 12);
    const used = k => h.flatMap(e => [].concat(e[k] || []));
    const count = difficulty === "Hard" && Math.random() < 0.5 ? 4 : 3;
    const roles = fresh(ROLES, used("roles"), count), names = fresh(NAMES, used("names"), count), pers = shuffle(PERSONALITIES), hid = shuffle(HIDDEN);
    return {
      count, difficulty, industry,
      conflict: fresh(CONFLICTS, used("conflict"))[0],
      twist: fresh(TWISTS, used("twist"))[0],
      outcome: fresh(OUTCOMES, used("outcome"))[0],
      stage: fresh(STAGES, used("stage"))[0],
      region: fresh(REGIONS, used("region"))[0],
      people: roles.map((role, i) => ({ role, name: names[i], personality: pers[i], hidden: hid[i] }))
    };
  }

  // a short description of past scenarios, for the agents to avoid
  const pastSummary = () => history().slice(0, 12).map(e => `"${e.title}" (${e.conflict}; roles: ${[].concat(e.roles).join(", ")})`).join("\n") || "(none yet)";

  // word overlap between a new scenario and past ones, checked in code
  const words = t => new Set(String(t || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(" ").filter(w => w.length > 3 && !["that", "this", "with", "they", "their", "from", "have", "will", "only", "about", "would", "wants", "says"].includes(w)));
  function similarity(a, b) { const A = words(a), B = words(b); if (!A.size || !B.size) return 0; let n = 0; A.forEach(w => { if (B.has(w)) n++; }); return n / Math.min(A.size, B.size); }
  const fingerprint = sc => [sc.title, sc.conflict, sc.brief, ...(sc.stakeholders || []).map(p => p.hidden)].join(" ");
  function tooSimilar(sc, library) {
    const fp = fingerprint(sc);
    const past = history().map(e => ({ title: e.title, fp: e.fp })).concat(library.map(s => ({ title: s.title, fp: fingerprint(s) })));
    let worst = null;
    past.forEach(p => { const s = similarity(fp, p.fp); if (s > 0.45 && (!worst || s > worst.s)) worst = { title: p.title, s }; });
    return worst;
  }

  function save(sc, bp) {
    remember({ title: sc.title, conflict: bp.conflict, twist: bp.twist, outcome: bp.outcome, stage: bp.stage, region: bp.region, roles: bp.people.map(p => p.role), names: (sc.stakeholders || []).map(p => p.name), fp: fingerprint(sc), at: Date.now() });
  }

  return { make, history, pastSummary, tooSimilar, save };
})();
