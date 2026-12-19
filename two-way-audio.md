---
title: "Two-way audio with the model"
description: "Talk with the main model the way you talk with a person: it starts answering while it is still thinking, stops the moment you interrupt, remembers only what you heard, and hands research to sub-agents while you keep talking. How clause streaming works, and the research template's call as a worked example."
lede: "Free-flowing conversation through clause streaming. The model starts talking while it is still writing, stops the moment you cut in, and remembers only what you actually heard."
---

<!--
Checked against source, 2026-12-20 (hdk 0616622: lloyal-agents 8.3.0, live 0.1.0; lloyal-ai 1.23.0):
  lloyal-sdk  packages/agents/src/orchestrators.ts  SpawnSpec (speculative, ending, enableThinking), PoolContext (keep, fastForwardSpine, prune)
  lloyal-sdk  packages/agents/src/AgentPolicy.ts    shouldWait(agent, text)
  lloyal-sdk  packages/agents/src/spine.ts          the shared header formatted per thinking setting
  lloyal-sdk  packages/abilities/conversation        ability.json, skill.eta, create_task, read_tasks, update_task, delete_task
  lloyal-ai   templates/research/src/harness/meeting.ts         the call: clauses, timing, cut-in, findings, thinking
  lloyal-ai   templates/research/src/harness/meeting-policy.ts  shouldWait at a clause; who may call which tool
  lloyal-ai   templates/research/src/harness/budgets.ts         meeting: softLimit 8192, hardLimit 6144, recovery parallel
  lloyal-ai   templates/research/harness.yml                    the three services; branches 10
-->

A voice assistant that waits for the whole answer before it speaks feels like talking to a fax machine. With hdk the main model talks the way a person does: it starts answering a clause into its reply, you can interrupt it mid-sentence, and it remembers the conversation as you actually heard it. While you talk, sub-agents can be off researching in the same pool, on the same model.

A [live stream](/live) carries the voices. The agent pool runs the model. hdk gives you the parts; how you put them together is yours. A meeting with sub-agents, as in the research template, is one shape. A voice assistant that only answers, or a voice in the terminal, are others.

## What you get {#what-you-get}

- **It speaks before it has finished thinking.** The reply is spoken a clause at a time, so you hear the first words while the model writes the rest.
- **Interrupt it like a person.** The voice stops the moment you start talking, and the model knows how far it got.
- **No repeats, no rewrites.** What you heard becomes the conversation directly, so the next turn carries on from it without the model reading anything twice.
- **Work keeps going while you talk.** Ask for something that needs looking up, and sub-agents research it while the conversation carries on.
- **Thinking when it is worth the wait.** Each turn can answer at once or think first, switched per turn.

## How clause streaming works {#clause-streaming}

Each thing you say starts a turn: an agent with your words, forked from the conversation so far. The agent is **speculative**: it writes on a scratch copy of its branch, and the branch only takes what is kept.

Its policy tells the pool where to pause. For a voice that is the end of each clause: a sentence, or a comma once the clause is long enough to say on its own. When the agent starts a new clause, the pool holds it there. The finished clause goes to the voice, and once it starts playing the harness keeps it, and the agent carries on with the next one. So the agent is never more than a clause ahead of what you hear, and the conversation only ever holds whole clauses.

```ts label="TypeScript"
class Clauses extends DefaultAgentPolicy {
  // Pause where the reply so far ends a clause and the next token starts another.
  shouldWait(agent: Agent, text: string): boolean {
    return endsAClause(agent.rawOutput) && /^\s/.test(text);   // endsAClause is your own rule
  }
}
```

```ts label="TypeScript"
const turn = yield* pool.spawn({ content: words, systemPrompt: "", speculative: true });
for (const clause of clausesOf(turn)) {        // your own: each clause the policy paused at
  const saying = yield* spawn(() => stream.speak(clause));
  yield* untilPlaying(clause);                 // your own: see "Timing" below
  yield* pool.keep(turn);                      // this clause is now part of the conversation
  yield* saying;
}
yield* pool.fastForwardSpine(turn);            // the next turn carries on from here
```

When the turn ends, `fastForwardSpine` makes it part of the conversation and the next turn forks from it, with nothing decoded twice. A paused agent costs nothing while it waits. It does hold two of the pool's sequences, its branch and its scratch copy, for as long as it lives.

### Timing {#timing}

Two things make it flow. Each clause is sent to the voice just before the previous one finishes, so there are no gaps between them. And a clause joins the conversation as it starts to play, so the model remembers what you heard rather than what it was about to say. The harness knows when a clause will finish from its length, and when the next will start from how quickly the voice gets going: 0.2 to 0.6 s for the voice the templates use.

On a slow machine the voice can fall behind, and the agent may show as speaking a moment before you hear it.

## Interrupting {#cut-in}

The moment you start talking over a reply, the voice stops and anything not yet played is dropped. What happens to the reply depends on whether you heard any of it:

| You heard | The reply |
|---|---|
| None of it | Is discarded (`prune`), and what you said carries straight into the next turn |
| Some of it | Stays in the conversation as far as you heard it, marked as cut off with `…`, so the model knows it was interrupted and where |

That mark matters more than it looks. Without it the model sees its interrupted replies as finished ones and starts stopping mid-sentence on its own: replayed on Qwen3.5-4B from a call with eleven interrupted replies, the next reply stopped mid-sentence 8 times in 8 without the mark, and never with it. The next turn adds it for you with `ending: "…"`.

## Thinking per turn {#thinking}

Set `enableThinking` on each turn's spawn: the agent you talk to can answer at once while the sub-agents it starts always think, all in one pool. Check whether a model can think at all with `ctx.formatChatSync(messages, { enableThinking: true }).supportsThinking`: Qwen3.5-4B and Gemma 4 can, SmolLM2 cannot.

What thinking buys, measured on Qwen3.5-4B: asked for something that needs looking up, the agent handed it to a sub-agent 8 times in 10 when it thought first, against 3 in 10 when it answered at once. What it costs: a median of 55 to 147 tokens of thinking before the first word, 1.5 to 4 s. That is a trade worth giving the person, which is why the research template has a Think button.

Some models' templates change the shared prompt when thinking is on. With those, every turn has to use the same thinking setting as the conversation, and a turn that asks for the other fails.

## Handing work on {#handing-work-on}

The conversation ability gives the agent you talk to four tools for work it hands on:

| Tool | Does |
|---|---|
| `create_task` | Starts a sub-agent for each task, with the source it should use, and says when each has started or that there is no room |
| `read_tasks` | Says how each task is getting on |
| `update_task` | Changes a task under way; its sub-agent picks up the change at its next step |
| `delete_task` | Stops a task, either dropping its work or asking for what it has found so far |

Sub-agents run in the same pool, on the same model, alongside the conversation. When one finishes, the agent tells you what it found in a turn of its own, which you can interrupt like any other reply: what you heard stays, and the whole finding is still there for the agent to pick up from. Which agent may use which tool is your policy. In the research template the agent you talk to only manages tasks, and the sub-agents do the searching and reading.

## The building blocks {#building-blocks}

| Part | From | Does |
|---|---|---|
| A live stream | `@lloyal-labs/live` | Hears the person, speaks for the harness, stops on demand, and reports what was played |
| The conversation | `withSpine` | The line every turn forks from and is kept into |
| `speculative: true` | `SpawnSpec` | The agent writes on a scratch copy, and its branch takes only what is kept |
| `shouldWait(agent, text)` | `AgentPolicy` | Where a speculative agent pauses: the end of a clause, for a voice |
| `keep(agent)` | `PoolContext` | Keeps what the agent has written so far, and lets it carry on |
| `fastForwardSpine(agent)` | `PoolContext` | Makes a finished turn part of the conversation |
| `prune(agent)` | `PoolContext` | Discards a turn nobody heard |
| `ending` | `SpawnSpec` | Marks the previous reply as interrupted |
| `enableThinking` | `SpawnSpec` | Whether this turn thinks first |

[Adaptive compute](/agent-policy-and-context-pressure#fast-forward-in-a-pool) covers `keep`, `fastForwardSpine`, `prune` and speculative agents in full.

## A worked example: the research template's call {#the-research-call}

Scaffold a research app with `npx lloyal-ai new --template research` and it can hold a call. Press Call, the agent picks up and greets you, and everything on this page is running. Where to look:

| Where | What |
|---|---|
| `harness.yml` | The three models a call needs: transcription, turn detection and a voice. `branches: 10` leaves room for the conversation, a turn and the sub-agents it starts |
| `src/app.ts` | Connects the call to the live stream |
| `src/harness/meeting.ts` | The call itself: turns, clause streaming and timing, interruptions, findings, the Think switch, and what the call records in the trace |
| `src/harness/meeting-policy.ts` | Where a clause ends, and which agent may use which tool |
| `src/harness/budgets.ts` | How much context the call keeps free for the conversation to continue and for a sub-agent to report |
| `src/harness/prompts/meeting.*.eta` | Every word the call says to the model, from the greeting to a sub-agent's task |
| `src/ui/parts/Meeting.tsx` | The call's screen: the stage, the toolbar, the participants and the chat |
| `scripts/read-call.ts` | Replays a call from the session trace |

The agent is told the day and time the call began, so it knows what "this year" means. The call rings until the greeting starts playing. And anything you type in the call's chat is heard as if you had said it.

## Related {#related}

- [Live](/live): the stream a call runs on.
- [Adaptive compute](/agent-policy-and-context-pressure#fast-forward-in-a-pool): keep, fast-forward, prune and speculative agents, in full.
- [Agents and orchestration](/agents): the pool and its context.
- [The scheduler](/scheduler): how a paused agent sits in the loop.
