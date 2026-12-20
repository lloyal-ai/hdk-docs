---
title: "Get started"
description: "An OS for Open Weight models where agents are processes over live attention state. Write your app in TypeScript, compose local models, spawn agents that share model memory, and ship it to desktop, web or terminal. One command gives you a working app; your coding agent can take it from there."
lede: "An OS for Open Weight models where agents are processes over live attention state."
---

<!--
Checked against source, 2026-12-20 (lloyal-ai 1.23.0 at 794c0e7; hdk rig 8.2.0):
  lloyal-ai  README.md                      the tagline; the agent economics figures; Fieldnote's description; what you get
  lloyal-ai  guides/benchmarks/agent-economics/README.md  128 agents, ~8.8k tokens, Qwen3.5-4B Q4_K_M, one L40S: GPU memory 10.42 vs 24.00 GiB (56.6%), attention KV 0.376 vs 10.125 GiB (96.3%), 256/256 both
  lloyal-sdk README.md                      zero-copy fork; one dispatch per tick; two vs ten agents at the same per-tick speed; the compute tiers; the content plane; scope-owned lifetimes; rig/testing
  lloyal-ai  src/commands/new.ts            USAGE (--template, -y); npm install runs only when stdout is a terminal
  lloyal-ai  templates/*/package.json       start, dev:desktop and dev:web (both with LLOYAL_DEV=1), test
  lloyal-ai  templates/research/README.md   living briefs, the plan as the outline, the library, Call, the dev pane's contents
  lloyal-sdk packages/rig/src/boot.ts       --query: one question to a settled report, then exit, when no terminal is attached
  hdk-docs   ship.md#the-first-launch       models are not packed with the app: the installer reads harness.yml and fetches each, digest-verified
  The run shown: `npm start -- --query` on a fresh basic app from lloyal-ai@1.23.0, Qwen3.5-4B, M2 Pro, 2026-12-20, exit 0.
  Each use case states what its own page, or the READMEs above, show the platform does.
-->

Write your app in TypeScript. Have it compose local models, spawn agents that share attention state, and use turnkey abilities to perform real-world tasks. Ship it like a regular desktop app that works offline or a web app that serves multiple users.

::: proof Measured
**128 agents on one shared 8.8k-token context: 56.6% less GPU memory.**
Against LangGraph on llama-server with prefix caching, on the same Qwen3.5-4B and the same NVIDIA L40S, Lloyal allocated 96.3% less attention KV, and both returned 256 of 256 correct answers. Forking is zero-copy, so shared context between agents is free. [The measurement record](https://github.com/lloyal-ai/lloyal-ai/blob/main/guides/benchmarks/agent-economics/README.md)
:::

**Building with a coding agent?** Hand it [llms.txt](/llms.txt) and it has the whole platform: every page, in Markdown. Every app you create ships with an `AGENTS.md` that teaches your agent the codebase before it writes a line.

## Quickstart for agents {#quickstart-for-agents}

Five commands from nothing to agents answering with citations. Nothing asks for input, so your coding agent runs them as written:

```sh label="Terminal"
npx lloyal-ai new my-app -y       # the basic template, every surface, the default model
cd my-app
npm install                       # skipped by `new` when no terminal is attached
npm test                          # the whole harness on a scripted model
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

Every development run comes with the [dev pane](/traces#dev-pane), for inspecting and controlling live inference: watch each agent think token by token on one shared context, read the exact prompt it saw, see what every retrieval let in and why, track context, CPU and memory, then cancel a lane, change a setting live or wrap the run up.

[Quickstart](/quickstart) goes step by step. [Build your first harness](/build-your-first-harness) takes you into the program and changes how it thinks.

## Ship it {#ship-it}

Write it once. Ship it three ways.

- **An on-device desktop app.** A signed, notarized macOS app that installs its own models on first launch and runs every one of them on your user's machine. [Ship your app](/ship)
- **A web app for many users.** Load the model once and every visitor gets their own session: their own context, agents and memory, over one copy of the weights. Run a 4B on a laptop or a frontier model sharded across your own GPUs, with the same harness. No per-token bill, ever. [Serve to many users](/serve)
- **Your terminal.** A full terminal UI, or one scripted question for CI. [Where a harness runs](/where-a-harness-runs)

## Templates {#templates}

| Template | Flag | What you get |
|---|---|---|
| Wiki | `--template basic` (the default) | The smallest complete app: two agents researching Wikipedia, an article view and typed decisions, on desktop, web and terminal. |
| Deep research | `--template research` | Deep research that writes living briefs. Ask a question and the outline drafts itself; edit the outline and you have edited the plan. Agents investigate in parallel from one shared memory, look at pages and diagrams when extracted text isn't enough, and fill each section in place. Pause the run, cancel an inquiry, or close early and keep what it found. Every brief joins a library the next one builds on. Press Call and talk it through while sub-agents do the reading. |

Each app ships with a README full of recipes for its template.

## What you can build {#what-you-can-build}

<details class="use-case">
<summary>Agents that share model memory, inherit what it has read, and think at once</summary>

Every agent is a process over the model's live attention state. Forking is zero-copy: spawn one and it already holds everything its parent read, images and all, without reading a single token again. The pool decodes every agent in one batch, so two agents and ten run at the same per-tick speed, and an agent waiting on a tool keeps its memory while its siblings think on. Your TypeScript holds each one like a git branch: fork it, prune it, fast-forward it, or blend several branches' next-token predictions without another decode. [Agents and orchestration](/agents) · [Continuous Context](/continuous-context) · [Expert-state synthesis](/advanced-patterns#expert-state-synthesis)

</details>

<details class="use-case">
<summary>On-device AI apps people download</summary>

Reasoning, vision, hearing and speech, all on your user's machine. A signed, notarized app that installs its own models on first launch, checks every byte against its digest, and needs nothing else installed. No API key, no account, no per-token bill, and nothing on the inference path ever leaves the device. [Ship your app](/ship)

</details>

<details class="use-case">
<summary>Voice agents that talk while they think</summary>

Free-flowing conversation through clause streaming. Your agent starts speaking a clause into its reply, stops the instant you cut in, and carries on from exactly what you heard without reading a word twice. Ask for something that needs research and sub-agents go and do it, in the same pool, while you keep talking. Ears, voice and turn-taking all run on-device. [Two-way audio with the model](/two-way-audio) · [Live](/live)

</details>

<details class="use-case">
<summary>Deep research that cites its sources</summary>

A fetched 40,000-token page never lands whole: the resident reranker scores every chunk in one batched pass and admits the source's own sentences within a budget, quotable and citable. As context fills, research gets more selective about evidence, agents report before their memory is released, and policy prunes whole lines of inquiry on judgement, handing their memory back to the rest mid-run. The same code that fits a dozen agents into 32k on a laptop hands one agent a 57,000-word budget on two B200s. Every brief cites as it writes, and becomes ground for the next. [Retrieval](/retrieval) · [Adaptive compute](/agent-policy-and-context-pressure) · [Focal lens](/focal-lens)

</details>

<details class="use-case">
<summary>Video your agents watch, hear and search in any language</summary>

Drop in a clip and your agents watch it frame by frame and hear every word at the moment it was spoken. Ten agents asking about one clip pay for it once. Frame fusion halves the tokens per second of video, and the cost is known before a single frame is read. Ask in English and find the moment someone said it in Hindi, from the sound alone. In half an hour of dash-cam footage, describe the scene, find the one frame where the number plate is legible, and read the plate. A citation names the second the model saw, and the player opens right there. The browser decodes the video, so there is no ffmpeg anywhere. [Video](/video)

</details>

<details class="use-case">
<summary>Photos, PDFs and video your agents can see</summary>

Your users drop them straight in. An image is projected once, before the agents fork, so ten agents cost one projection. A document waits on the shared memory at no cost, and a page becomes pixels in front of the model only when an agent decides it needs to look; the answer cites that page and the view opens it. Every run replays from the exact bytes the model saw, kept in a content-addressed store that is a valid OCI image layout: `oras` pushes it to any registry. [Attachments and documents](/attachments)

</details>

<details class="use-case">
<summary>Answers in exactly the shape you asked for</summary>

A zod schema becomes a grammar, so the model cannot produce anything but your shape: no JSON to repair, no answer that wandered off, just the typed value. Classify many items against one option list for the price of one. [Typed Decisions from LLMs](/typed-decisions)

</details>

<details class="use-case">
<summary>Specialist models in one line</summary>

Add a reranker, vision, embeddings, transcription, turn detection or a voice with one block of `harness.yml`, and call it with one line of code. Each runs in your process on the engine built for it: llama.cpp, sherpa-onnx or ONNX Runtime. No endpoint, no client, no API key, no sidecar. [Services](/services) · [Runtimes](/runtimes)

</details>

<details class="use-case">
<summary>Tools that reach into live inference</summary>

One tool call becomes a team that already knows what you know: the tool forks the caller's branch, and every agent it spawns inherits each source pulled and each dead end ruled out. Five agents read one corpus and never read the same page twice, because a tool can see what its caller has already read. Abilities load once onto the shared memory and every agent inherits them without encoding them again. Signed, Ed25519-verified abilities plug in Wikipedia, the open web, your documents and whatever your users attach, one install each. [Tools](/tools) · [Abilities](/abilities)

</details>

<details class="use-case">
<summary>Cancel anything, and everything it started stops</summary>

An agent's lifetime is a scope. Cancel it and everything inside it, its tool calls, the agents it spawned and its slice of the model's memory, is released by construction, after any decode in flight has settled. No orphaned work and no leaked memory. [Structured concurrency](/structured-concurrency) · [Thinking in Lloyal](/thinking-in-lloyal)

</details>

<details class="use-case">
<summary>A person in charge of consequential actions</summary>

Mark a tool protected and it runs only when the person using your app says so. The model can ask. It cannot authorise. [Human approval](/human-approval)

</details>

<details class="use-case">
<summary>Every decision on the record</summary>

Every prompt exactly as the model saw it, every token, tool call, nudge, refusal and recovery, every branch created and pruned. Watch it live in the dev pane, replay recorded branches with their visual context, and go straight from a symptom to the event that explains it. [Debug with traces](/traces)

</details>

<details class="use-case">
<summary>Your whole harness tested without a model</summary>

Run the real program, its command loop, its agents and what it keeps on disk, over a scripted model: no weights, no network, milliseconds per scenario. CI proves the wiring, the rules and the shape of every prompt on every push. [Testing](/testing)

</details>

Lloyal is the platform for [Vertical Inference](https://verticalinference.lloyal.ai/).
