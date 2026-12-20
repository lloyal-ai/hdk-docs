---
title: "Get started"
description: "Lloyal is a TypeScript platform for AI apps with the model inside them: no API key, no Docker, no vector database. Create one with a single command, run it on a laptop, an office appliance or a GPU box, and ship it as an app people download or a web app for many users."
lede: "Lloyal is a TypeScript platform for building AI apps with the model inside them. Create your first app with one command and start building."
---

<!--
Checked against source, 2026-12-20 (lloyal-ai 1.23.0 at 794c0e7; hdk rig 8.2.0):
  lloyal-ai  src/commands/new.ts            USAGE (--template, -y); npm install runs only when stdout is a terminal
  lloyal-ai  templates/*/package.json       start, dev:desktop and dev:web (both with LLOYAL_DEV=1), test
  lloyal-ai  templates/*/harness.yml        basic binds the reasoning model; research adds vision, a reranker and the call's three models
  lloyal-sdk packages/rig/src/boot.ts       --query: one question to a settled report, then exit, when no terminal is attached
  hdk-docs   ship.md#the-first-launch       models are not packed with the app: the installer reads harness.yml and fetches each, digest-verified
-->

**Using a coding agent?** Point it at [llms.txt](/llms.txt): every page here is listed in it, and each is also published as Markdown. Every app you create carries an `AGENTS.md` with the rules a coding agent needs before it edits your code.

## Quickstart for agents {#quickstart-for-agents}

Each step runs without a terminal attached, so an agent can follow it as written:

```sh label="Terminal"
npx lloyal-ai new my-app -y       # the basic template, every surface, the default model
cd my-app
npm install                       # skipped by `new` when no terminal is attached
npm test                          # the harness's invariants, no model needed
npm start -- --query "Who designed the first programmable computer?"
```

The last line runs one question to a finished, cited report, then exits with the run's outcome. On the first run the app fetches the model `harness.yml` names and verifies it before it answers. Then read `AGENTS.md`, and change the program in `src/harness/`.

## Quickstart {#quickstart}

```sh label="Terminal"
npx lloyal-ai new
```

It asks for a name, the surfaces you want, a model and a template, then creates the app and installs it. Run it:

```sh label="Terminal"
cd my-app
npm run dev:desktop    # or npm run dev:web, or npm start for the terminal
```

You need Node.js 24 or newer and about 10 GB of memory ([System requirements](/system-requirements)). No API key: on first launch the installer reads `harness.yml`, fetches each model it names and verifies it, showing each download's progress. Every launch after that opens at once.

In development the desktop and web apps open with the [dev pane](/traces#dev-pane) beside them: every agent's timeline on the shared context, what each retrieval admitted and why, and every setting with where it came from.

[Quickstart](/quickstart) has each step in detail, and [Build your first harness](/build-your-first-harness) finds the program inside the project and changes how it thinks.

## Ship it {#ship-it}

The app you just made runs in three places, unchanged:

- **An on-device AI desktop app people download.** Its installer fetches the models on first launch; after that it works offline, with no account. [Ship a desktop app](/ship)
- **A web app for many users**, on one model on your own machine or GPU box, a session per visitor, no per-token bill. [Serve to many users](/serve)
- **Your terminal**, for scripts and CI: `npm start -- --query "…"` answers one question and exits. [Where a harness runs](/where-a-harness-runs)

## Templates {#templates}

| Template | Flag | What you get |
|---|---|---|
| Wiki | `--template basic` (the default) | A small Wikipedia research app: two agents and an article view. The smallest program to read and change. |
| Deep research | `--template research` | Grounded multi-agent research: a plan, parallel inquiries, a cited brief, and a library later briefs build on. Press Call to talk with the agent while sub-agents research for you. |

Each app carries its own README with recipes for its template.

## Use cases {#use-cases}

<details class="use-case">
<summary>An on-device AI app people download</summary>

Its installer fetches the models on first launch; after that it works offline and needs no account. [Ship a desktop app](/ship)

</details>

<details class="use-case">
<summary>AI inside your product for many users</summary>

One model on your own machine or GPU box, a session per user, no per-token bill. [Serve to many users](/serve)

</details>

<details class="use-case">
<summary>Talk with the model</summary>

Free-flowing conversation through clause streaming: it starts answering while it is still writing, stops the moment you cut in, and hands research to sub-agents while you keep talking. [Two-way audio with the model](/two-way-audio) · [Live](/live)

</details>

<details class="use-case">
<summary>Research you can hand someone</summary>

Agents that read in parallel from one shared context and settle on a cited answer. The `research` template · [Agents and orchestration](/agents)

</details>

<details class="use-case">
<summary>Find a moment in a video</summary>

Find a moment by what was seen, said or heard, and hand the model that moment. [Video](/video)

</details>

<details class="use-case">
<summary>Answers from your documents</summary>

PDFs and images attached by a reader, searched and shown to the model only where it needs them. [Attachments and documents](/attachments)

</details>

<details class="use-case">
<summary>Classification and extraction</summary>

A label, a number or a choice from a list, from the model you already have, with nothing to parse. [Typed Decisions from LLMs](/typed-decisions)

</details>

<details class="use-case">
<summary>Reasoning with specialists beside it</summary>

A judge that ranks what agents read, vision, embeddings, transcription and a voice, each named in one line. [Services](/services) · [Retrieval](/retrieval)

</details>

<details class="use-case">
<summary>Tools that work inside live inference</summary>

Tools that know what the calling agent has read, and can start agents that inherit it. [Tools](/tools)

</details>

Lloyal is the platform for [Vertical Inference](https://verticalinference.lloyal.ai/).
