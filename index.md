---
title: "Get started"
description: "Build AI apps in TypeScript with agents, open-weight models and turnkey abilities running inside them, and ship to desktop, web or terminal with no API key and no per-token bill. One command gives you a working app; your coding agent can take it from there."
lede: "Write your app in TypeScript. Have it compose local models, spawn agents that share attention state, and use turnkey abilities to perform real-world tasks. Ship it like a regular desktop app that works offline or a web app that serves multiple users."
---

<!--
Checked against source, 2026-12-20 (lloyal-ai 1.23.0 at 794c0e7; hdk rig 8.2.0):
  lloyal-ai  README.md                      how to use it; the agent economics figures; Fieldnote's description; what you get
  lloyal-ai  guides/benchmarks/agent-economics/README.md  128 agents, ~8.8k tokens, Qwen3.5-4B Q4_K_M, one L40S: GPU memory 10.42 vs 24.00 GiB (56.6%), attention KV 0.376 vs 10.125 GiB (96.3%), 256/256 both
  lloyal-sdk README.md                      zero-copy fork; one dispatch per tick; two vs ten agents at the same per-tick speed; the compute tiers (GLM-5.2 across GPUs); the content plane; scope-owned lifetimes; rig/testing
  hdk-docs   models.md                      the catalog classes (qwen3.5-4b, qwen3.8-27b), any .gguf, Metal, CUDA and Vulkan
  lloyal-ai  src/commands/new.ts            USAGE (--template, -y); npm install runs only when stdout is a terminal
  lloyal-ai  templates/*/package.json       start, dev:desktop and dev:web (both with LLOYAL_DEV=1), test
  lloyal-ai  templates/research/README.md   living briefs, the plan as the outline, the library, Call, the dev pane's contents
  lloyal-sdk packages/rig/src/boot.ts       --query: one question to a settled report, then exit, when no terminal is attached
  hdk-docs   ship.md#the-first-launch       models are not packed with the app: the installer reads harness.yml and fetches each, digest-verified
  lloyal-ai  templates/research/AGENTS.md    the contract a coding agent reads first; what proves what
  hdk-docs   cli.md, traces.md              install, models:use, ability:new, ship --notarize; the trace in reports/ under LLOYAL_DEV=1
  Each entry states what its own page, or the READMEs above, show the platform does.
-->

Start with a working TypeScript AI app whose agents research the web, read local files, understand documents and compose specialist models. Inference runs on the device, with no API keys and no setup for your users. Make it yours, and ship it to desktop, web or terminal in minutes.

::: proof Measured
**Serving 128 agents on one GPU, with 56.6% less memory than LangGraph.**
Agents fork from what the model has already read, so the context they share is held once. Against LangGraph on llama-server with prefix caching, on the same Qwen3.5-4B and the same NVIDIA L40S, 128 agents working from one 8.8k-token context used 56.6% less GPU memory and 96.3% less attention memory, and both returned 256 of 256 correct answers. [The measurement record](https://github.com/lloyal-ai/lloyal-ai/blob/main/guides/benchmarks/agent-economics/README.md)
:::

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

Every development run comes with the [dev pane](/traces#dev-pane): watch each agent think token by token, read the exact prompt it saw, see what every search let in and why, track memory and CPU live, and stop an agent, change a setting or wrap the run up as it goes.

[Quickstart](/quickstart) goes step by step. [Build your first harness](/build-your-first-harness) takes you into the program and changes how it thinks.

## Quickstart for agents {#quickstart-for-agents}

For coding agents building a consumer app on Lloyal: agents, models and a real interface, shipped on-device or to many users. Follow it in order.

**1. Start from the full stack.** The `research` template has multi-agent research, attachments, video, a library and voice calls, on desktop, web and terminal. Start there, and remove what the product does not need.

```sh label="Terminal"
npx lloyal-ai new my-app --template research -y
cd my-app
npm install                  # skipped by `new` when no terminal is attached
```

**2. Read the contract before the first edit.** `AGENTS.md` is it: the six questions to ask of any change, the invariants, the existing construct to reach for, and what proves what. Re-read it after every context compaction. The README is the code map, and [llms.txt](/llms.txt) indexes every page of these docs, each one in Markdown.

**3. Know where each thing lives.**

| To change | Edit |
|---|---|
| The models and services | `harness.yml` |
| The sources, and how the app is wired | `src/app.ts` |
| The program: agents, orchestration, policy, calls | `src/harness/` |
| Every word the model is told | `src/harness/prompts/*.eta` |
| A setting users can change | `src/config.ts` |
| What the interface can ask and is told | `src/protocol.ts` |
| The interface, over one fold | `src/ui/` |
| The laws the app keeps | `test/invariants/` |

**4. Extend with what exists.** A second model is one block under `model:` in `harness.yml`, read in code with `yield* service(name)`.

```sh label="Terminal"
npx lloyal-ai install <publisher>/<name>    # a signed ability: a new source or skill
npx lloyal-ai models:use <id>               # another model from the catalog
npx lloyal-ai ability:new                   # an ability of your own
```

**5. Prove every change.** `npm test` runs the real harness on a scripted model and proves the wiring, the laws and the shape of every prompt; add the law you are promising. Only a real run proves what the model does, so read its trace in `reports/` before you explain a behaviour. The first real run downloads and verifies the models.

```sh label="Terminal"
npm run typecheck
npm test
LLOYAL_DEV=1 npm start -- --query "…"    # a real run on the real models, traced
```

**6. Ship it.**

```sh label="Terminal"
npx lloyal-ai ship --notarize    # a signed, notarized macOS app in release/
npm run serve                    # one model, a session for every visitor
```

## Models {#models}

Open-weight models, running inside your app. Pick them in `harness.yml`, swap one with a single command, or bring any GGUF you already have.

| For | Runs |
|---|---|
| Reasoning | Qwen3.5-4B on a laptop, Qwen3.8 27B on a workstation, or a frontier model such as GLM-5.2 across your own GPUs |
| Ranking evidence | Qwen3-Reranker 0.6B |
| Vision | The reasoning model's own vision projector |
| Search across text, images, video and sound | EmbeddingGemma 2 |
| Hearing | Parakeet, transcribing as you speak, or Qwen3-ASR |
| Knowing when someone has finished | Smart Turn v3.2 |
| A voice | Pocket TTS, in a voice you supply |

Metal on Apple silicon, CUDA and Vulkan on Linux and Windows. [Models](/models) · [Services](/services) · [Runtimes](/runtimes)

## Ship it {#ship-it}

Write it once. Ship it three ways.

- **An on-device desktop app.** A signed, notarized macOS app that installs its own models on first launch and runs every one of them on your user's machine. [Ship your app](/ship)
- **A web app for many users.** Load the model once and every visitor gets their own session, with their own context, agents and memory, over one copy of the weights. Run it on a laptop, an office appliance or your own GPU servers. No per-token bill, ever. [Serve to many users](/serve)
- **Your terminal.** A full terminal UI, or one scripted question for CI. [Where a harness runs](/where-a-harness-runs)

## Templates {#templates}

| Template | Flag | What you get |
|---|---|---|
| Wiki | `--template basic` (the default) | The smallest complete app: two agents researching Wikipedia, an article view and typed decisions, on desktop, web and terminal. |
| Deep research | `--template research` | Deep research that writes living briefs. Ask a question and the outline drafts itself; edit the outline and you have edited the plan. Agents investigate in parallel, look at pages and diagrams when extracted text isn't enough, and fill each section in place. Pause the run, cancel an inquiry, or close early and keep what it found. Every brief joins a library the next one builds on. Press Call and talk it through while sub-agents do the reading. |

Each app ships with a README full of recipes for its template.

## What you can build {#what-you-can-build}

<details class="use-case">
<summary>On-device AI apps people download</summary>

Reasoning, vision, hearing and speech, all on your user's machine. A signed, notarized app that installs its own models on first launch, checks every byte against its digest, and needs nothing else installed. No API key, no account, no per-token bill, and nothing on the inference path ever leaves the device. [Ship your app](/ship)

</details>

<details class="use-case">
<summary>AI inside your product, for every user</summary>

Put agents in front of every customer from a laptop, an office appliance or your own GPU servers. One copy of the weights serves everyone, each user gets a session with their own context, agents and memory, and there is no per-token bill however much they use it. [Serve to many users](/serve)

</details>

<details class="use-case">
<summary>Voice agents people talk to</summary>

Free-flowing conversation through clause streaming. Your agent starts speaking a clause into its reply, stops the instant you cut in, and carries on from exactly what you heard without reading a word twice. Ask for something that needs research and sub-agents go and do it while you keep talking. Ears, voice and turn-taking all run on-device. [Two-way audio with the model](/two-way-audio) · [Live](/live)

</details>

<details class="use-case">
<summary>Deep research that cites its sources</summary>

A fetched 40,000-token page never lands whole: a ranking model scores every chunk in one batched pass and admits the source's own sentences within a budget, quotable and citable. As memory fills, research gets more selective about evidence, agents report before their memory is released, and whole lines of inquiry that stopped paying off are dropped mid-run to make room for the rest. The same code that fits a dozen agents into 32k on a laptop hands one agent a 57,000-word budget on two B200s. Every brief cites as it writes, and becomes ground for the next. [Retrieval](/retrieval) · [Adaptive compute](/agent-policy-and-context-pressure) · [Focal lens](/focal-lens)

</details>

<details class="use-case">
<summary>Video search and analysis in any language</summary>

Drop in a clip and your agents watch it frame by frame and hear every word at the moment it was spoken. Ten agents asking about one clip pay for it once. Frame fusion halves the tokens per second of video, and the cost is known before a single frame is read. Ask in English and find the moment someone said it in Hindi, from the sound alone. In half an hour of dash-cam footage, describe the scene, find the one frame where the number plate is legible, and read the plate. A citation names the second the model saw, and the player opens right there. The browser decodes the video, so there is no ffmpeg anywhere. [Video](/video)

</details>

<details class="use-case">
<summary>Answers from photos, PDFs and video</summary>

Your users drop them straight in. An image is read by the model once and every agent sees it, so ten agents cost one. A document waits at no cost, and a page is shown to the model only when an agent decides it needs to look; the answer cites that page and your app opens it. Every run replays from the exact bytes the model saw, kept in a content-addressed store that any container registry can hold. [Attachments and documents](/attachments)

</details>

<details class="use-case">
<summary>Classification and extraction across a whole dataset</summary>

Label, score and extract with the model you already have. A zod schema becomes a grammar the model cannot step outside, so every answer is the typed value: no JSON to repair, no answer that wandered off. Classify many items against one option list for the price of one. [Typed Decisions from LLMs](/typed-decisions)

</details>

<details class="use-case">
<summary>Agents that take real actions, with a person's yes</summary>

Give agents tools that change things. Mark one protected and it runs only when the person using your app says so. The model can ask. It cannot authorise. [Human approval](/human-approval)

</details>

## What every app gets {#what-every-app-gets}

An embedded runtime that handles model provisioning, specialist model composition, in-app agents with managed lifecycles, adaptive tool use, typed decisions, inference-time policy enforcement, a content-addressed media plane, and DevTools for inspecting and controlling live inference.

<details class="use-case">
<summary>Agents that share what the model has read, and all run at once</summary>

Spawn as many agents as the task needs. Each one starts with everything its parent has already read, images included, so it never pays to read it again, and what they share is held in memory once. They all run together on one model, and two agents step as fast as ten. Your code holds every agent while it works: fork it, stop it, fold its work back into the conversation, or blend several agents' predictions without another pass. [Agents and orchestration](/agents) · [Continuous Context](/continuous-context) · [Expert-state synthesis](/advanced-patterns#expert-state-synthesis)

</details>

<details class="use-case">
<summary>Specialist models in one line</summary>

Add ranking, vision, embeddings, transcription, turn detection or a voice with one block of `harness.yml`, and call it with one line of code. Each runs inside your app on the engine built for it: llama.cpp, sherpa-onnx or ONNX Runtime. No endpoint, no client, no API key, no sidecar. [Services](/services) · [Runtimes](/runtimes)

</details>

<details class="use-case">
<summary>Tools that know what the agent has read</summary>

One tool call becomes a team that already knows what you know: the tool forks the calling agent, and every agent it spawns inherits each source pulled and each dead end ruled out. Five agents read one corpus and none of them reads the same page twice: a tool sees what its caller has already read, and a search a sibling already ran comes back as a note instead of a second bill. Abilities load once and every agent inherits them. Signed, verified abilities plug in Wikipedia, the open web, your documents and whatever your users attach, one install each. [Tools](/tools) · [Abilities](/abilities)

</details>

<details class="use-case">
<summary>Cancel anything, and everything it started stops</summary>

Cancel an agent and everything inside it, its tool calls, the agents it spawned and the memory it held, is released by construction, after any work in flight has settled. No orphaned work and no leaked memory. [Structured concurrency](/structured-concurrency) · [Thinking in Lloyal](/thinking-in-lloyal)

</details>

<details class="use-case">
<summary>Every decision on the record</summary>

Every prompt exactly as the model saw it, every token, tool call, nudge, refusal and recovery, every agent started and stopped. Watch it live in the dev pane, replay recorded agents with their visual context, and go straight from a symptom to the event that explains it. [Debug with traces](/traces)

</details>

<details class="use-case">
<summary>The whole harness tested without a model</summary>

Run the real program, its command loop, its agents and what it keeps on disk, over a scripted model: no weights, no network, milliseconds per scenario. CI proves the wiring, the rules and the shape of every prompt on every push. [Testing](/testing)

</details>

Lloyal is the platform for [Vertical Inference](https://verticalinference.lloyal.ai/).
