---
title: "Two-way audio with the model"
description: "Talk with the main model while it is still writing: a reply spoken a clause at a time from a speculative agent, only what was heard kept in the conversation, the person free to cut in, thinking chosen per turn, and work handed to sub-agents in the same pool. The primitives, and the research template's call as one worked example."
lede: "The model answers out loud while it is still writing, stops the moment you cut in, and remembers only what you heard. One pool, one model, every agent in it."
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

Two-way audio is a live stream and a pool working together. The [stream](/live) hears the person and speaks for the harness. The pool runs the main model: each thing the person says is a turn, written by an agent, and the reply is spoken while it is still being written. hdk provides the parts; how they are put together is the harness's. A meeting that hands work to sub-agents is one shape. A voice assistant that only answers, or a voice in a terminal, are others built from the same parts.

## What becomes possible {#what-becomes-possible}

- **The first words before the last are written.** A reply is spoken a clause at a time, so the person hears it begin while the model writes the rest.
- **Cut in whenever you like.** The voice stops the moment the person is heard, and the conversation keeps only what they heard begin.
- **Nothing written twice.** What was kept becomes the conversation by fast-forward: the next turn forks from it, with nothing decoded again.
- **Work goes on while you talk.** Sub-agents research in the same pool, on the same model, while the agent you talk to keeps answering.
- **Thinking when it pays.** Each turn reasons first or answers at once, chosen per turn, beside sub-agents that always reason.

## The parts {#the-parts}

| Part | From | Does |
|---|---|---|
| A live stream | `@lloyal-labs/live` | Hears the person (`hearing`, `heard`), speaks (`speak`), stops (`hush`), and reports what was played |
| A spine | `withSpine` | The conversation's line: every turn forks from it and is kept into it |
| A speculative agent | `SpawnSpec.speculative` | Writes on a fork of its own branch, which takes the work only when it is kept |
| A stretch's end | `AgentPolicy.shouldWait(agent, text)` | Where a speculative agent stops and waits to be kept: a clause, for a voice |
| `keep(agent)` | `PoolContext` | Keeps what the agent wrote since it was last kept, and lets it write on |
| `fastForwardSpine(agent)` | `PoolContext` | The spine takes the agent's branch: the turn joins the conversation as it was kept |
| `prune(agent)` | `PoolContext` | The turn is let go: nothing it wrote is kept |
| `ending` | `SpawnSpec` | Text that closes the turn before, written by the next turn's spawn: how a cut reply is marked as cut |
| `enableThinking` | `SpawnSpec` | Whether this turn reasons before it answers |

The pool primitives are described in full on [Adaptive compute](/agent-policy-and-context-pressure#fast-forward-in-a-pool); this page puts them to work.

## Turns that speak as they write {#speaking-turns}

Each thing the person is heard to have said is one turn: a speculative agent spawned on the spine with those words. Its policy says where a stretch ends. For a voice that is where a clause ends: a sentence, or a comma once the clause is long enough to be spoken as one. When the token the agent has just sampled begins a new clause, `shouldWait` answers true, that token is left unwritten, and the agent is not stepped again.

```ts label="TypeScript"
class Clauses extends DefaultAgentPolicy {
  // A stretch ends where the reply so far closes a clause and the next token starts another.
  shouldWait(agent: Agent, text: string): boolean {
    return endsAClause(agent.rawOutput) && /^\s/.test(text);   // endsAClause is the harness's own rule
  }
}
```

The orchestrator then speaks the clause and keeps it when its turn to sound comes. `keep` fast-forwards the agent's branch to its fork, a new fork is made at once, and the agent goes on from the token it stopped before. So the agent is never more than a clause ahead of the voice, and its branch only ever holds whole clauses. When the turn is over, `fastForwardSpine` makes the agent's branch the conversation, and the clause written ahead, if any, is discarded with its fork.

```ts label="TypeScript"
const turn = yield* pool.spawn({ content: words, systemPrompt: "", speculative: true });
for (const clause of clausesOf(turn)) {        // the harness's own: each stretch the policy ended
  const saying = yield* spawn(() => stream.speak(clause));
  yield* untilDue(clause);                     // the harness's own: see "Keeping only what was heard"
  yield* pool.keep(turn);
  yield* saying;
}
yield* pool.fastForwardSpine(turn);            // the next turn forks from here
```

A waiting agent costs nothing: it is out of the decode set and the pool rests until something wakes it. It still holds two sequences, its branch and its fork, for as long as it lives, and it is seated only when two are vacant.

## Keeping only what was heard {#timing}

The conversation should hold what the person heard and nothing more, so a clause is asked of the voice ahead of time and kept only when it is due to begin sounding:

1. **Ask early.** The next clause is asked for before the one before it is due to end, by the time the voice takes to make its first sound, so it is ready when the last one finishes.
2. **Keep on time.** It is kept once its first sound can have reached the view, or all of it has, and the clause before it has ended.
3. **Reckon the end.** A clause starts once the one before it has ended, and no sooner than its first sound can reach the view. It ends its length later, which the voice says when it has sent it all.

The view's `played` reports say exactly how far a track has sounded, but only as each piece ends, which is too late to ask for the next clause in time. So the reckoning is made from when each clause was asked for and how long it is, and `played` is the record of what was in fact heard.

**What this guarantees, and where it stops.** A clause is kept only once, by that reckoning, it is due to have begun sounding, so the conversation holds what the person was due to hear begin. The reckoning is the engine's estimate, and three limits come with it:

- A clause that has begun is kept whole: the next turn's ending says the reply was cut, not where in its last clause.
- The first sound is estimated, from how soon this voice starts: 0.2 to 0.6 s for the clauses cut here, measured. A voice slower than real time, on a machine that is throttled say, begins later than reckoned, so a clause can be kept before it sounds and the view told the agent is speaking before it is heard.
- When the sound plays is the engine's reckoning, not the page's: sound held up between the engine and the speaker, by the stream's transport or the view's audio output, is not seen, so a clause can be kept that the person had not yet heard. `played` records what in fact sounded.

## Cutting in {#cut-in}

The person is heard talking over a reply at their first `hearing`, not the `heard` that ends their turn. The voice is hushed at once, and the view drops what it had not played. Then the turn is either dropped or kept:

| What the person heard | What the turn becomes |
|---|---|
| None of it was due to sound | **Dropped.** `prune` lets it go, and what the person said in it is carried into the next turn, so the conversation never holds a turn nobody heard answered |
| Some of it was due to sound | **Kept**, with what was heard. `fastForwardSpine` takes the branch: every clause kept is in it, the clause written ahead goes with its fork. The next turn's spawn writes an `ending`, `…`, ahead of the separator that closes this one |

The ending matters. Without it the conversation shows a cut reply as a finished one, and the model imitates it: replayed on Qwen3.5-4B from a call with eleven cut replies, the next reply stopped mid-sentence 8 times in 8 without the ending, and 0 in 8 with it.

## Thinking per turn {#thinking}

Whether a turn reasons before it answers is its spawn's to say: `enableThinking` on the `SpawnSpec`, the pool's setting when it says nothing. One pool holds turns that answer at once beside sub-agents that reason. Under a shared header each agent's reply is read with the header's format for its own setting, since a model's parser for a reply that reasons differs from one for a reply that does not.

Whether the model can reason at all is the template's to say: `ctx.formatChatSync(messages, { enableThinking: true }).supportsThinking`. Qwen3.5-4B and Gemma 4 do; SmolLM2 does not. A template that writes the shared header itself differently with reasoning admits only the spine's setting, and a spawn with the other fails as the caller's error.

What it costs, measured on Qwen3.5-4B on Metal: before its first word a turn thinks for a median of 55 to 147 tokens, about 1.5 to 4 s at 28 ms a token, and a direct ask that needs looking up was handed on in 8 replays of 10 thinking against 3 of 10 answering at once. A harness can offer the choice to the person, as the research template does, on a model whose template reasons.

## Handing work on {#handing-work-on}

Work the agent you talk to hands on runs in the same pool: sub-agents spawned from a spine that holds only the tools, on the same model, stepped in the same batches as the turns. The conversation ability gives the agent that talks four tools, one noun and four verbs:

| Tool | Does |
|---|---|
| `create_task` | Starts a sub-agent for each task, each with the source it is for, and returns once each is seated or says there is no room |
| `read_tasks` | Says how each task is getting on |
| `update_task` | Changes a task under way; its sub-agent reads the change at its next step |
| `delete_task` | Ends a task, dropping its work or, kept, asking its sub-agent to hand in what it has |

What a sub-agent finds is said in a turn of its own, spawned with the findings in its prompt. That turn is cut in on like any other: kept with what was heard, all the findings still in its prompt for the agent to go on from, or said again later if none of it had sounded. Which agent may call which tool is the harness's policy: the agent that talks calls the four task tools, and a sub-agent calls the sources' tools and hands in with the pool's terminal tool.

## A worked example: the research template's call {#the-research-call}

A research app scaffolded by `npx lloyal-ai new --template research` holds a call. Press Call, the agent picks up and greets you, and the call goes as this page describes.

| Where | What |
|---|---|
| `harness.yml` | The three services a call runs on: transcription on sherpa, turn detection, speech. `branches: 10`, room for the call's spine and its line, a turn, and the sub-agents it starts |
| `src/app.ts` | `meetings()` joined to `useLiveCommands`: a stream the person is heard on becomes a meeting |
| `src/harness/meeting.ts` | The orchestrator: turns, clauses and their timing, cutting in, findings, the thinking switch, and the call's trace events (`meeting:*`) |
| `src/harness/meeting-policy.ts` | `shouldWait` at a clause, and which agent may call which tool |
| `src/harness/budgets.ts` | `meeting`: context lines at 8,192 and 6,144 cells, room kept for the conversation to go on in and for a sub-agent that must give way to hand in what it found |
| `src/harness/prompts/meeting.*.eta` | Every word the call says to the model: who the agent is, the greeting, a turn's note of the work under way, what was found, the cut ending, the sub-agent's task, and the nudges |
| `src/ui/parts/Meeting.tsx` | The call's view: the stage, the toolbar, Think where the model reasons, the participants and the chat |
| `scripts/read-call.ts` | Reads a call back from the session trace |

The agent is told who it is, through the conversation ability, and the day and time the call began. A call rings until the greeting's first words sound. What the person types in the call's chat is heard as if they had said it.

## Related {#related}

- [Live](/live): the stream a call runs on.
- [Adaptive compute](/agent-policy-and-context-pressure#fast-forward-in-a-pool): keep, fast-forward, prune and speculative agents, in full.
- [Agents and orchestration](/agents): the pool and its context.
- [The scheduler](/scheduler): how a waiting agent sits in the loop.
