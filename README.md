# Stakeholder Simulator

**A flight simulator for the hardest part of product management: getting people with conflicting goals to agree.**

Negotiate in chat with AI stakeholders who each have their own goals, a hidden constraint and real feelings. Ask good questions, keep their trust, watch your words, and find a plan that works for everyone. Then get an honest, scored debrief.

It runs free and offline on your own computer through [Ollama](https://ollama.com). No API key, no cost, and nothing you type leaves your machine.

Built by Harshit Shroff as a product management portfolio project. Read the case study and see my other work on [my portfolio](https://harshitshr.github.io/portfolio/).

## Three ways to play

| Mode | What happens | Best for |
| --- | --- | --- |
| **Practice library** | Six hand written scenarios with known answers. Trust meters and discoveries are visible as you play. | Learning how stakeholder conversations work |
| **AI test** | Pick a difficulty and an industry. A team of AI agents builds a fresh scenario nobody has seen. Trust and discoveries stay hidden, and you get a grade (A to E). | Testing yourself |
| **Your own situation** | Describe a real conflict. The agents turn it into a scenario you can rehearse. | Preparing for a real conversation |

## How a session works

1. Read the brief: your goal, the deadline, and each stakeholder's public position.
2. Talk to each stakeholder, one at a time. You have 12 messages (10 to 14 in tests, by difficulty).
3. Propose your plan.
4. Get a debrief with six scores: discovery, trust, efficiency, plan, communication and tone. It shows the hidden constraints you found and missed, the moments your words hurt someone, better ways to say them, and what a senior PM would have done. Export it as PDF or Word.

## What makes it realistic

**Hidden constraints.** Every stakeholder knows something they haven't said: a budget limit, a release freeze, a renewal at risk. They only reveal it if you ask about what's behind their position **and** they trust you enough (trust 5 or more out of 10). The app enforces this rule, not the AI.

**Tone and feelings.** Stakeholders react to how you talk, not just what you ask.
* The app checks every message in code for pressure ("just ship it", "ASAP", shouting), blame ("you should have") and dismissive words.
* Each stakeholder has a personal sensitivity, for example a tech lead who hates "can't you just", or a sales head who is hurt if her promise is called careless.
* A hurtful message costs extra trust and makes that person **hurt**. They turn cool and won't open up, at any trust level, until you acknowledge it or apologise.

**Honest scoring.** Discovery, trust, efficiency and tone are calculated by the app from the session record. The AI only judges your plan and communication, and every quote it uses from your messages is checked word for word.

## The agentic part: how AI tests are built

1. **Blueprint (app):** before any AI writes, the app randomly picks a conflict type (15), roles (24), personalities (12), the kind of hidden constraint each person has (10), a secret twist (9), the kind of answer that works (6), company stage, region and names. It skips anything from your recent tests.
2. **Designer agent** writes the scenario from that blueprint, avoiding your past tests.
3. **App checks** verify the structure in code and reject anything more than 45% similar to a past test or a library scenario.
4. **Reviewer agent**, which did not write it, checks it is fair, solvable, follows the blueprint and is not a reskin.
5. **Revision loop:** problems go back to the Designer, up to three rounds. You watch every step on screen.

Hard tests sometimes have four stakeholders, and the winning move is not always a compromise: it can be a phased plan, a respectful no, a reframe, getting data first or escalating. The twist is revealed in your debrief.

## Run it on Windows

### What you need

* Windows 10 or 11, ideally 16 GB of RAM (8 GB works with a smaller model)
* About 6 to 10 GB of free disk space for the model

### 1. Install the tools (one time)

1. **Node.js:** download the LTS version from nodejs.org and install it with the default options.
2. **Ollama:** download it from ollama.com/download and install it.
3. **A model:** open PowerShell and run one of these:

   ```
   ollama pull qwen2.5:14b
   ```

   `qwen2.5:14b` (about 9 GB) plays characters most convincingly and is recommended with 16 GB of RAM. Use `qwen2.5:7b` for a faster, lighter option, or `qwen2.5:3b` on 8 GB laptops.

### 2. Start the app

1. Get the code: on this GitHub page, click the green **Code** button, then **Download ZIP**. Unzip it, for example to `C:\Projects\stakeholder-simulator`.
2. Open PowerShell in that folder (in File Explorer, click the address bar, type `powershell` and press Enter).
3. Run:

   ```
   npm install
   npm start
   ```

4. Check the model button at the bottom of the sidebar shows a green dot. If not, open the Ollama app and click the button to check again.

### 3. Build an installer

```
npm run dist
```

This creates `dist\Stakeholder Simulator Setup 1.0.0.exe`. Windows may say **"Windows protected your PC"** because the app is not code signed. Click **More info**, then **Run anyway**.

## Push it to GitHub

1. Create a new repository on github.com named `stakeholder-simulator` (Public, no README, since this one is included).
2. In PowerShell, inside the project folder:

   ```
   git init
   git add .
   git commit -m "Stakeholder Simulator: practise stakeholder conversations with AI characters"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/stakeholder-simulator.git
   git push -u origin main
   ```

3. Optional: create a release on GitHub and attach the `.exe` from the `dist` folder.

`node_modules` and `dist` are in `.gitignore`, so they are never uploaded.

## Files

| File | What it does |
| --- | --- |
| `main.js` | Opens the window, remembers the chosen model, saves PDF and Word files |
| `agents.js` | The agent prompts (stakeholders, Designer, Reviewer, coach) and the call to Ollama |
| `exporter.js` | Creates PDF and Word files, with no extra libraries |
| `preload.js` | Gives the screen a few safe functions and nothing else |
| `renderer/index.html`, `simulator.js` | The app: modes, conversation, tone, scoring, debrief |
| `renderer/scenarios.js` | The six library scenarios |
| `renderer/blueprint.js` | Variety engine for AI tests: random blueprints, test history, novelty check |
| `renderer/common.js`, `styles.css` | Sidebar, model picker, helpers and design |
| `build/icon.png` | App icon |

## Troubleshooting

| You see | Do this |
| --- | --- |
| "Ollama isn't running" | Open the Ollama app from the Start menu, then check again |
| "The model is not installed" | Run `ollama pull qwen2.5:14b` (or the model named in the message) |
| Replies take a long time | Normal on the first message while the model loads. Use `qwen2.5:7b` for faster replies |
| An AI test takes several minutes | Normal: up to three rounds of design and review. Larger models need fewer rounds |
| A stakeholder breaks character | Small models sometimes do. Try again, or switch to a larger model |
| `npm` is not recognized | Install Node.js, then close and reopen PowerShell |

## License

Copyright (c) 2026 Harshit Shroff. All rights reserved.

The source code is public for viewing only. Using, copying, modifying or distributing this software requires written permission. See [LICENSE](LICENSE). To request a license, contact me on [LinkedIn](https://www.linkedin.com/in/harshit-shroff29/).
