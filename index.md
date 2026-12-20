---
title: "Get started"
description: "Write your app in TypeScript, compose local models, spawn agents that share model memory, and ship it as an on-device desktop app or a web app for many users. One command gives you a working app; your coding agent can take it from there."
lede: "Write your app in TypeScript. Have it compose local models, spawn agents that share attention state, and use turnkey abilities to perform real-world tasks. Ship it like a regular desktop app that works offline or a web app that serves multiple users."
---

<!--
Checked against source, 2026-12-20 (lloyal-ai 1.23.0 at 794c0e7; hdk rig 8.2.0):
  lloyal-ai  src/commands/new.ts            USAGE (--template, -y); npm install runs only when stdout is a terminal
  lloyal-ai  templates/*/package.json       start, dev:desktop and dev:web (both with LLOYAL_DEV=1), test
  lloyal-ai  templates/*/harness.yml        basic binds the reasoning model; research adds vision, a reranker and the call's three models
  lloyal-ai  templates/research/README.md   living briefs, the plan as the outline, the library, Call, the dev pane's contents
  lloyal-sdk packages/rig/src/boot.ts       --query: one question to a settled report, then exit, when no terminal is attached
  hdk-docs   ship.md#the-first-launch       models are not packed with the app: the installer reads harness.yml and fetches each, digest-verified
  The run shown: `npm start -- --query` on a fresh basic app from lloyal-ai@1.23.0, Qwen3.5-4B, M2 Pro, 2026-12-20, exit 0.
  Each use case states what its own page says the platform does.
-->

**Building with a coding agent?** Hand it [llms.txt](/llms.txt) and it has the whole platform: every page, in Markdown. Every app you create ships with an `AGENTS.md` that teaches your agent the codebase before it writes a line.

## Quickstart for agents {#quickstart-for-agents}

Five commands from nothing to agents answering with citations. Nothing asks for input, so your coding agent runs them as written:

```sh label="Terminal"
npx lloyal-ai new my-app -y       # the basic template, every surface, the default model
cd my-app
npm install                       # skipped by `new` when no terminal is attached
npm test                          # the harness's invariants, no model needed
npm start -- --query "Who designed the first programmable computer?"
```

The last line installs the model, boots the app headless, sends agents through Wikipedia and comes back with a cited answer:

```text label="Output"
## Charles Babbage designed the first programmable computer concept through his
Analytical Engine, though the machine was never fully constructed during his
lifetime.

## What the sources establish

The Wikipedia articles consistently credit Charles Babbage (1791–1871) with
originating the concept of a digital programmable computer. As stated in the
[Charles Babbage](https://en.wikipedia.org/wiki/Charles_Babbage) article: …
```

Now point your agent at `src/harness/` and build.

## Quickstart {#quickstart}

One command, and you have a working AI app on your desktop, in your browser and in your terminal:

```sh label="Terminal"
npx lloyal-ai new
```

Pick a name, the surfaces, a model and a template. Then:

```sh label="Terminal"
cd my-app
npm run dev:desktop    # or npm run dev:web, or npm start for the terminal
```

On first launch your app installs its own models: it reads `harness.yml`, downloads every model it names, verifies each against its digest and opens. No API key. No account. No server. Node.js 24 and 10 GB of memory is all it takes ([System requirements](/system-requirements)).

Every development run comes with the [dev pane](/traces#dev-pane): watch each agent think token by token on one shared context, read the exact prompt it saw, see what every retrieval let in and why, and track context, CPU and memory live.

[Quickstart](/quickstart) goes step by step. [Build your first harness](/build-your-first-harness) takes you into the program and changes how it thinks.

## Ship it {#ship-it}

Write it once. Ship it three ways.

- **An on-device desktop app.** A signed, notarized macOS app that installs its own models on first launch and runs every one of them on your user's machine. [Ship your app](/ship)
- **A web app for many users.** Load the model once on a laptop, an office appliance or a GPU box, and every visitor gets a session of their own. No per-token bill, ever. [Serve to many users](/serve)
- **Your terminal.** A full terminal UI, or one scripted question for CI. [Where a harness runs](/where-a-harness-runs)

## Templates {#templates}

| Template | Flag | What you get |
|---|---|---|
| Wiki | `--template basic` (the default) | The smallest complete app: two agents researching Wikipedia, an article view, desktop, web and terminal. |
| Deep research | `--template research` | Deep research that writes living briefs. Ask a question and the outline drafts itself; edit the outline and you have edited the plan. Agents investigate in parallel from one shared memory, sections fill in place, and every brief joins a library the next one builds on. Drop in a photo, a PDF or a video. Press Call and talk it through while sub-agents do the reading. |

Each app ships with a README full of recipes for its template.

## What you can build {#what-you-can-build}

<details class="use-case">
<summary>Agents that share model memory, inherit what it has read, and think at once</summary>

Every agent is a process running on the model's live memory. Spawn one and it already holds everything its parent read, images and all, without reading a single token again. Fork ten and all ten think at once, in one batch, on the memory they share. And your TypeScript holds every one of them while it reasons: fork it, prune it, fast-forward its work into the conversation, or let policy cut dead lines of inquiry the moment context runs tight. [Agents and orchestration](/agents) · [Continuous Context](/continuous-context)

</details>

<details class="use-case">
<summary>On-device AI apps people download</summary>

Reasoning, vision, hearing and speech, all running on your user's machine. No API key, no account, no per-token bill, and nothing on the inference path ever leaves the device. [Ship your app](/ship)

</details>

<details class="use-case">
<summary>Voice agents that talk while they think</summary>

Free-flowing conversation through clause streaming. Your agent starts speaking while it is still writing, stops the instant you cut in, and remembers what you actually heard. Ask for something that needs research and sub-agents go and do it while you keep talking. Ears, voice and turn-taking all run on-device. [Two-way audio with the model](/two-way-audio) · [Live](/live)

</details>

<details class="use-case">
<summary>Deep research that cites its sources</summary>

Agents fan out in parallel, a judge lets in only the passages that answer the question, and dead ends are pruned on judgement as the context fills. Every brief cites as it writes, and every brief becomes ground for the next. [Retrieval](/retrieval) · [Adaptive compute](/agent-policy-and-context-pressure)

</details>

<details class="use-case">
<summary>Video your agents watch, hear and search in any language</summary>

Drop in a clip and your agents watch it frame by frame and hear every word at the moment it was spoken. Ten agents asking about one clip pay for it once. Frame fusion halves the tokens per second of video, and the cost is known before a single frame is read. Ask in English and find the moment someone said it in Hindi, from the sound alone. In half an hour of dash-cam footage, describe the scene, find the one frame where the number plate is legible, and read the plate. A citation names the second the model saw, and the player opens right there. The browser decodes the video, so there is no ffmpeg anywhere. [Video](/video)

</details>

<details class="use-case">
<summary>A model that sees what your users attach</summary>

Photos, PDFs and video, dropped straight in. Each image is projected once and every agent sees it. Documents are searched and read, and a page goes in front of the model's eyes only when an agent asks to look, so you pay only for what your agents need to see. [Attachments and documents](/attachments)

</details>

<details class="use-case">
<summary>Answers in exactly the shape you asked for</summary>

A number in range, one of a list, a whole object. The grammar makes anything else impossible to say, so there is nothing to parse. Classify many items against one option list for the price of one. [Typed Decisions from LLMs](/typed-decisions)

</details>

<details class="use-case">
<summary>Specialist models in one line</summary>

Add a reranker, vision, embeddings, transcription, turn detection or a voice with one block of `harness.yml`, and call it with one line of code. No endpoint, no client, no API key. [Services](/services) · [Runtimes](/runtimes)

</details>

<details class="use-case">
<summary>Tools that reach into live inference</summary>

Your tools see what the calling agent has read, fork its live state, and spawn agents that inherit all of it. Signed abilities plug in Wikipedia, the open web, your documents and whatever your users attach, one install each. [Tools](/tools) · [Abilities](/abilities)

</details>

<details class="use-case">
<summary>A person in charge of consequential actions</summary>

Mark a tool protected and it runs only when the person using your app says so. The model can ask. It cannot authorise. [Human approval](/human-approval)

</details>

<details class="use-case">
<summary>Every decision on the record</summary>

Every prompt, token, tool call, refusal and recovery, recorded. Watch it live in the dev pane, or replay it from the trace afterwards. [Debug with traces](/traces)

</details>

Lloyal is the platform for [Vertical Inference](https://verticalinference.lloyal.ai/).
