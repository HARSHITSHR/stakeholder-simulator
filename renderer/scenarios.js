// Stakeholder Simulator: built in scenarios. All companies and people are fictional.
window.SCENARIOS = [
{
  id: "promise", title: "The three week promise", setting: "QuickCart, a grocery delivery app", conflict: "A sales promise against engineering capacity",
  brief: "Sales promised Lotus Hotels, an enterprise client, a bulk ordering feature by the launch in three weeks. Engineering says it is a quarter of work. The CEO does not want to miss the launch date.",
  goal: "Agree a plan everyone can commit to before the end of the week.",
  stakeholders: [
    { id: "priya", sensitive: "Gets hurt if her promise to the client is called a mistake or careless, or if she is blamed in front of others.", name: "Priya", role: "Head of Sales", start: 5, personality: "Energetic, results driven, gets defensive if her promise is called a mistake.",
      opener: "Lotus Hotels is our biggest account this year. I told them bulk ordering ships at launch. We can't go back on that.",
      public: "Ship bulk ordering by launch or we lose the deal.",
      hidden: "Lotus Hotels' renewal is at risk, and for the first month they only need to upload one order file per week. They have not asked for the full feature yet.",
      satisfies: "Lotus Hotels sees real progress before their renewal and she does not look bad in front of them." },
    { id: "arjun", sensitive: "Hates \"can't you just\" or \"it's only a small change\" about engineering work; feels his expertise is dismissed.", name: "Arjun", role: "Tech Lead", start: 4, personality: "Calm, precise, sceptical of sales promises, opens up when his constraints are respected.",
      opener: "Bulk ordering touches cart, pricing and payments. Done properly it is a quarter. I'm not cutting corners on payments.",
      public: "It is a quarter of work.",
      hidden: "A payments migration freezes all releases for the next two weeks. A basic order file upload for one client would take about one week after the freeze.",
      satisfies: "No rushed changes during the payments freeze, and a scope he can stand behind." },
    { id: "meera", sensitive: "Loses patience when handed a problem with no recommendation, or with long excuses.", name: "Meera", role: "CEO", start: 6, personality: "Busy, decisive, wants options and a recommendation, not problems.",
      opener: "The launch date is public. I don't want to move it. Tell me what you recommend.",
      public: "Do not miss the launch date.",
      hidden: "A board review in four weeks will focus on client retention, and Lotus Hotels is the reference client. She cares more about keeping them than about the feature itself.",
      satisfies: "Lotus Hotels retained, the launch on time, and a clear plan she can present to the board." }
  ],
  strong: "Keep the launch date. Ship a simple order file upload for Lotus Hotels only, one week after the payments freeze ends (week four). Build the full bulk ordering feature next quarter. Priya tells Lotus Hotels this week, framed as an early access version built for them. Meera presents client retention to the board."
},
{
  id: "metric", title: "The metric that dropped", setting: "PaySetu, a fintech app", conflict: "Sign ups fell 12% and three teams blame each other",
  brief: "Weekly sign ups dropped 12% over the last two weeks. Marketing blames a new onboarding screen, the onboarding PM blames a cut in ad spend, and the data lead thinks tracking may be broken. The leadership review is on Monday.",
  goal: "Find the real cause and agree on next steps before Monday.",
  stakeholders: [
    { id: "kabir", sensitive: "Gets defensive if his team is blamed before the data is looked at.", name: "Kabir", role: "Marketing Lead", start: 5, personality: "Confident, protective of his team's budget decisions.",
      opener: "Our campaigns are fine. The drop started the same week the new onboarding screen went live. That's not a coincidence.",
      public: "The new onboarding screen caused the drop.",
      hidden: "He cut spend on one ad channel by 40% two weeks ago to save budget, and that channel brought mostly Android users.",
      satisfies: "His team is not blamed in front of leadership, and the budget decision is discussed fairly." },
    { id: "neha", sensitive: "Hurt if her launch is called a failure or careless.", name: "Neha", role: "Onboarding PM", start: 5, personality: "Data minded, anxious about her launch being blamed.",
      opener: "The new screen tested well. Completion went up in the test. Something else is going on.",
      public: "Onboarding is not the problem; ad spend must be.",
      hidden: "The new screen added a mandatory PAN card step on Android only, because of a last minute compliance request. It was never in the test.",
      satisfies: "A fair investigation, and a fix that keeps compliance happy." },
    { id: "rohit", sensitive: "Feels ignored if people talk over him or dismiss data as \"just numbers\".", name: "Rohit", role: "Data Lead", start: 6, personality: "Quiet, careful, only speaks when asked specific questions.",
      opener: "I'd be careful drawing conclusions. Our event tracking changed recently.",
      public: "Tracking might be broken.",
      hidden: "Tracking is fine on iOS. The drop is almost entirely Android, and it is split between paid traffic and the onboarding step.",
      satisfies: "Decisions based on the data, broken down by platform and channel." }
  ],
  strong: "Break the drop down by platform and channel before blaming anyone: it is mostly Android, caused by both the ad channel cut and the new Android only PAN step. Make the PAN step optional until first transaction (checked with compliance), restore part of the Android channel spend, and present one joint story on Monday."
},
{
  id: "pet", title: "The founder's pet feature", setting: "Ledgerly, an early stage invoicing SaaS", conflict: "The CEO wants a feature research does not support",
  brief: "The founder wants an AI chatbot in the product next month after seeing it at a conference. User research says customers struggle most with getting paid on time. The team can build one major thing this quarter.",
  goal: "Agree what the team builds this quarter.",
  stakeholders: [
    { id: "vikram", sensitive: "Hates a flat no or being told his idea is stupid; needs an alternative.", name: "Vikram", role: "Founder and CEO", start: 6, personality: "Visionary, impatient, dislikes being told no without an alternative.",
      opener: "Every competitor will have AI soon. I want a chatbot in the product next month. Investors keep asking about it.",
      public: "Build the AI chatbot next month.",
      hidden: "Investors asked about AI in the last call, but what they really want is a story about faster growth for the next funding round in three months.",
      satisfies: "A clear AI or growth story for investors that he can show in three months." },
    { id: "sana", sensitive: "Hurt when research is called \"just opinions\" or ignored.", name: "Sana", role: "UX Researcher", start: 5, personality: "Evidence driven, frustrated that research gets ignored.",
      opener: "In 14 interviews, nobody asked for a chatbot. Twelve talked about chasing late payments.",
      public: "Customers need help getting paid, not a chatbot.",
      hidden: "Five of the customers said they would pay more for automatic payment reminders. She has not shared that yet because nobody asked about pricing.",
      satisfies: "Research visibly shapes the roadmap." },
    { id: "dev", sensitive: "Bristles at \"just squeeze it in\" or being told the team is slow.", name: "Dev", role: "Engineering Manager", start: 5, personality: "Pragmatic, worried about a small team being spread thin.",
      opener: "We have four engineers. We can do one big thing well this quarter, not two.",
      public: "One major project this quarter, not two.",
      hidden: "The team already built a reminder email system for internal use. Turning it into smart payment reminders, with AI written messages, is about five weeks of work.",
      satisfies: "One focused project and no half finished features." }
  ],
  strong: "Build AI written smart payment reminders: it solves the top research problem, can be sold as a paid add on (Sana's pricing signal), reuses Dev's existing reminder system (about five weeks), and gives Vikram a real AI and revenue story for investors. Park the general chatbot."
},
{
  id: "outage", title: "The outage after launch", setting: "Plantwise, an industrial IoT platform", conflict: "Support, engineering and a major customer after a failed release",
  brief: "Yesterday's release broke energy alerts for a large cement plant customer for six hours. The customer is threatening to escalate. Engineering wants to roll back, support is overwhelmed, and the account manager wants a fix today.",
  goal: "Agree how to respond to the customer and what happens next, today.",
  stakeholders: [
    { id: "anil", sensitive: "Feels dismissed if the customer's anger is downplayed (\"they'll calm down\").", name: "Anil", role: "Account Manager", start: 4, personality: "Stressed, customer first, speaks in urgent terms.",
      opener: "Their plant head called me twice. If alerts fail again, they'll take this to their leadership and our renewal is gone.",
      public: "Fix it today, whatever it takes.",
      hidden: "The plant head is less angry about the outage than about learning of it from his own staff instead of from us.",
      satisfies: "The customer feels informed and respected, with a clear owner and timeline." },
    { id: "farah", sensitive: "Hurt if her team is blamed for the outage before a review.", name: "Farah", role: "Engineering Manager", start: 5, personality: "Methodical, defensive about her team under pressure.",
      opener: "We can roll back in an hour. A forward fix today is risky. I'd rather not ship another change under pressure.",
      public: "Roll back now; no rushed fixes.",
      hidden: "The rollback would also remove a data fix that two other customers depend on. A small config change could restore alerts without a rollback.",
      satisfies: "No rushed code changes, and a proper review of what went wrong." },
    { id: "joseph", sensitive: "Upset if support's workload is ignored or brushed off.", name: "Joseph", role: "Support Lead", start: 5, personality: "Tired, practical, wants clear messaging for his team.",
      opener: "We've had 40 tickets since yesterday and I still don't know what to tell people.",
      public: "Tell us what to say to customers.",
      hidden: "Six of the tickets are from other plants that saw delayed alerts too but did not complain loudly.",
      satisfies: "One clear message for all affected customers and a time for the next update." }
  ],
  strong: "Restore alerts with the small config change instead of a full rollback (protects the other customers), call the plant head proactively today with what happened and the timeline, send one message to all affected customers including the quieter six plants, and hold a blameless review this week."
},
{
  id: "sprint", title: "Two teams, one sprint", setting: "PeopleHub, an internal HR platform", conflict: "Two teams need the same engineers in the same sprint",
  brief: "The payroll team and the onboarding team both need the platform's two senior engineers next sprint. Each says their work is urgent. You run the platform and must decide.",
  goal: "Agree how the senior engineers' time is used next sprint.",
  stakeholders: [
    { id: "ritu", sensitive: "Feels insulted if compliance is called red tape or bureaucracy.", name: "Ritu", role: "Payroll Team Lead", start: 5, personality: "Direct, rule focused, worried about compliance.",
      opener: "Payroll changes are legally required. We need both senior engineers next sprint, full stop.",
      public: "Payroll is legally required, so it must come first.",
      hidden: "The legal deadline is in seven weeks, not next sprint. She wants buffer because the last payroll change slipped.",
      satisfies: "Confidence the legal deadline is safe, with buffer." },
    { id: "sameer", sensitive: "Hurt if the hiring push is called his team's planning failure.", name: "Sameer", role: "Onboarding Team Lead", start: 5, personality: "Friendly, persuasive, under pressure from a hiring push.",
      opener: "We're onboarding 120 people next month. If the new joiner flow isn't ready, it's chaos for HR.",
      public: "The hiring push means onboarding must come first.",
      hidden: "Only one part, document upload, is truly needed for the hiring push. The rest of the flow can wait.",
      satisfies: "The hiring push goes smoothly for new joiners." },
    { id: "lena", sensitive: "Upset when engineers are treated as interchangeable resources.", name: "Lena", role: "Senior Engineer", start: 6, personality: "Thoughtful, tired of being pulled in two directions.",
      opener: "Whatever you decide, please don't split us across both teams every day. Context switching kills us.",
      public: "Do not split us daily across teams.",
      hidden: "Document upload is about four days of work for one engineer. The payroll change needs both engineers for about three weeks, starting any time in the next four weeks.",
      satisfies: "Focused work, no daily context switching." }
  ],
  strong: "One senior engineer builds document upload for four days at the start of the sprint, then both engineers start payroll for three weeks, finishing well before the seven week legal deadline with buffer. No daily splitting. Communicate the plan and the buffer to both leads."
},
{
  id: "pricing", title: "The pricing change", setting: "StreamKart, a subscription video app", conflict: "Finance wants a price rise, growth fears churn",
  brief: "Finance wants to raise the monthly plan from 199 to 249 rupees next month to hit margin targets. The growth lead fears churn. Customer support is already seeing complaints about the app.",
  goal: "Agree what happens to pricing next month.",
  stakeholders: [
    { id: "anjali", sensitive: "Bristles at being called short sighted or \"just a numbers person\".", name: "Anjali", role: "Finance Head", start: 5, personality: "Numbers first, firm, respects data over opinions.",
      opener: "We need margin up by the end of the quarter. A 50 rupee increase gets us there. It's simple.",
      public: "Raise the price to 249 next month.",
      hidden: "The real target is about 8% more revenue per user by quarter end. She would accept other ways to reach it.",
      satisfies: "A credible plan to reach the revenue per user target." },
    { id: "karan", sensitive: "Hurt if growth work is called vanity metrics.", name: "Karan", role: "Growth Lead", start: 5, personality: "Optimistic, protective of subscriber numbers.",
      opener: "A price rise right now will spike cancellations. Our competitors just held their prices.",
      public: "Do not raise prices; churn will spike.",
      hidden: "His data shows yearly plan subscribers almost never cancel, but the yearly plan is hidden deep in settings.",
      satisfies: "Subscriber numbers protected." },
    { id: "pooja", sensitive: "Upset when customer complaints are dismissed as noise.", name: "Pooja", role: "Support Lead", start: 5, personality: "Empathetic, close to customers, frustrated by app quality.",
      opener: "People are already angry about buffering on Android TVs. Raising prices now would make it worse.",
      public: "Fix the app before asking people to pay more.",
      hidden: "Most buffering complaints come from one Android TV model, and engineering has a fix ready but unscheduled.",
      satisfies: "The quality issue fixed before customers are asked for more." }
  ],
  strong: "Do not raise the monthly price yet. Promote the yearly plan with a discount (raises revenue per user and cuts churn), ship the ready Android TV fix first, and revisit a monthly price change next quarter with churn data. Show Anjali the revenue per user projection."
}
];
