---
title: "Get started"
description: "Write your app in TypeScript, compose local models, spawn agents that share attention state, and ship it as a desktop app or a web app for many users. One command creates a working app, and a coding agent can follow the quickstart as written."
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
  Each use case states its page's own lede or description.
-->

**Building with a coding agent?** Hand it [llms.txt](/llms.txt). Every page here is in it, and every page is also Markdown: add `.md` to its URL. Every app you create carries an `AGENTS.md`, the rules your agent reads before it touches the code.

## Quickstart for agents {#quickstart-for-agents}

Five commands, none of which needs a terminal attached, so your agent can run them as written:

```sh label="Terminal"
npx lloyal-ai new my-app -y       # the basic template, every surface, the default model
cd my-app
npm install                       # skipped by `new` when no terminal is attached
npm test                          # the harness's invariants, no model needed
npm start -- --query "Who designed the first programmable computer?"
```

The last one boots the app with no window, fetches and verifies its model, sends agents through Wikipedia and exits with a cited answer. One run printed:

```text label="Output"
## Charles Babbage designed the first programmable computer concept through his
Analytical Engine, though the machine was never fully constructed during his
lifetime.

## What the sources establish

The Wikipedia articles consistently credit Charles Babbage (1791–1871) with
originating the concept of a digital programmable computer. As stated in the
[Charles Babbage](https://en.wikipedia.org/wiki/Charles_Babbage) article: …
```

From there your agent opens `AGENTS.md` and changes the program in `src/harness/`.

## Quickstart {#quickstart}

```sh label="Terminal"
npx lloyal-ai new
```

Pick a name, the surfaces you want, a model and a template. Then run it:

```sh label="Terminal"
cd my-app
npm run dev:desktop    # or npm run dev:web, or npm start for the terminal
```

The first launch is the installer your users will meet: it reads `harness.yml`, fetches every model it names, checks each against its digest and opens the app. No API key, no account, no server to stand up. You need Node.js 24 and about 10 GB of memory ([System requirements](/system-requirements)).

Development runs open with the [dev pane](/traces#dev-pane) docked: every agent's lane on one shared context, token by token, the exact prompt each was shown, what every retrieval admitted and why, and live context, CPU and memory.

[Quickstart](/quickstart) goes step by step, and [Build your first harness](/build-your-first-harness) takes you into the program and changes how it thinks.

## Ship it {#ship-it}

One program, three ways to ship it, with no line changed:

- **A desktop app people download.** A macOS app, signed and notarized from your laptop or CI. Its installer fetches the models on first launch, and from then on every model runs on the user's own machine. [Ship your app](/ship)
- **A web app for many users.** Load the model once on a laptop, an office appliance or a GPU box, and give every reader a session of their own, with no per-token bill. [Serve to many users](/serve)
- **Your terminal.** The same app as a terminal UI, or one question scripted for CI. [Where a harness runs](/where-a-harness-runs)

## Templates {#templates}

| Template | Flag | What you get |
|---|---|---|
| Wiki | `--template basic` (the default) | A Wikipedia research app in the smallest program worth reading: two agents, an article view, every surface. |
| Deep research | `--template research` | Living briefs. Ask a question and the outline drafts itself from the planner's stream; edit the outline and you have edited the plan. Agents investigate in parallel from one shared context, each section fills in place, and every settled brief joins a library the next one can cite. Attach a photo, a PDF or a video. Press Call and talk it through with the agent while sub-agents do the reading. |

Each app carries a README with recipes for its template.

## What you can build {#what-you-can-build}

<details class="use-case">
<summary>Agents that share model memory, inherit what it has read, and think at once</summary>

Every agent is a process over the model's live attention state. Spawn one and it starts holding everything its parent has read, images included, without reading a token of it again. Fork ten and they think at once, in one batch, sharing the memory they came from. Your TypeScript holds each one while it reasons: fork it, prune it, fast-forward its work into the conversation, or let policy cut whole lines of inquiry as the context fills. [Agents and orchestration](/agents) · [Continuous Context](/continuous-context)

</details>

<details class="use-case">
<summary>On-device AI apps people download</summary>

The reasoning model, its vision, its ears and its voice all run on the user's machine: no API key, no account, no per-token bill, and nothing on the inference path leaves the device. [Ship your app](/ship)

</details>

<details class="use-case">
<summary>Talk to your agents</summary>

Free-flowing conversation through clause streaming. The agent starts speaking while it is still writing, stops the instant you cut in, remembers only what you heard, and sends sub-agents off to research while you keep talking. Its ears, its voice and its sense of when you have finished all run locally. [Two-way audio with the model](/two-way-audio) · [Live](/live)

</details>

<details class="use-case">
<summary>Deep research that cites its sources</summary>

Agents investigate in parallel, a judge admits only the passages that answer the question, and whole lines of work are pruned on judgement as the context fills. The brief cites its sources as it is written, and the next brief searches, cites and builds on it. The `research` template · [Retrieval](/retrieval) · [Adaptive compute](/agent-policy-and-context-pressure)

</details>

<details class="use-case">
<summary>A model that watches video</summary>

Frame fusion: half the tokens per second of video. Attach a clip and the model watches its frames on a timeline with the soundtrack beside them, and cites the moment it means. One embedding model places its frames, its sound and its words in one space with text and images, so your app can find a moment by what was seen, said or heard, in any language. [Video](/video)

</details>

<details class="use-case">
<summary>A model that sees what readers attach</summary>

Readers drop in a photo, a PDF or a clip. An image is projected once for every agent; a document is searched and read, and a page is put in front of the model's eyes only when an agent asks to see it. You pay for only the parts the agents need. [Attachments and documents](/attachments)

</details>

<details class="use-case">
<summary>Answers in exactly the shape you asked for</summary>

A number in range, one of a list, an object: the grammar leaves the model nothing else it can say, and nothing for you to parse. Classify many items against one option list at the cost of one. [Typed Decisions from LLMs](/typed-decisions)

</details>

<details class="use-case">
<summary>Specialist models in one line</summary>

Name a reranker, vision, embeddings, transcription, turn detection or a voice in `harness.yml` and read it with one call: no endpoint, no client, no API key. [Services](/services) · [Runtimes](/runtimes)

</details>

<details class="use-case">
<summary>Tools that reach into live inference</summary>

A tool or an ability can read the calling agent's live state, fork it, and spawn agents that inherit everything it has read. Signed abilities bring Wikipedia, the open web, a folder of your documents and whatever a reader attaches, each in one install. [Tools](/tools) · [Abilities](/abilities)

</details>

<details class="use-case">
<summary>A person in charge of consequential actions</summary>

Mark a tool protected and it runs only with the grant of the person using the app. The model can ask; it cannot authorise. [Human approval](/human-approval)

</details>

<details class="use-case">
<summary>Every decision on the record</summary>

The trace holds the exact prompt each agent was shown, every token, tool call, refusal and recovery: live in the dev pane, and in a file you can replay afterwards. [Debug with traces](/traces)

</details>

Lloyal is the platform for [Vertical Inference](https://verticalinference.lloyal.ai/).
