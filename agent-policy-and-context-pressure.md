---
title: "Adaptive compute through semantic pruning"
description: "Adaptive compute in a running AgentPool: how policy, context pressure, effort, recovery and wind-down decide what continues. Semantic pruning removes whole branches on judgement rather than compacting the context window on arithmetic."
lede: "Whole lines of work are pruned on judgement, not windows compacted on arithmetic"
---


**Compaction is positional: hit a token count, summarise the window. Pruning here is semantic: AgentPolicy decides a line of work is finished, drifted or no longer owned, and that whole branch returns its KV to its siblings mid-run.** Headroom becomes something the pool recovers rather than something it runs out of — which is what makes effort a dial instead of a budget you spend once.

This guide is how you drive that: what the pool watches, where the limits sit, what an Agent should do next, and how work is saved before its memory is reclaimed.

It assumes the ownership model from [Thinking in Lloyal](/thinking-in-lloyal) — scopes, Agents, and what ends together:

-   Effection owns the lifetime of the harness and pool;
-   the AgentPool owns Agent execution and branch lifecycle;
-   an Agent is not an Effection Task;
-   stopping one Agent is not the same as halting its parent scope.

---

::: pull
BranchStore accounts. ContextPressure observes. AgentPolicy decides. AgentPool enforces.
:::

Policy interprets live execution at explicit lifecycle boundaries. The pool remains responsible for decode, settlement, recovery, and pruning.

The quickest way into the model is to separate ownership, policy, and mechanical safety.

## Start here {#start-here}

### The decision hierarchy {#the-decision-hierarchy}

A policy decision sits inside a larger execution stack:

```text label="Structure"
Effection scope
└── AgentPool                              owns the live execution
    ├── BranchStore                        accounts for inference state
    ├── ContextPressure                    freezes the current resource facts
    ├── AgentPolicy                        chooses the next behavioural action
    └── Pool mechanics                     safely apply that action
        ├── decode and commit
        ├── Tool dispatch and settlement
        ├── recovery
        └── branch pruning
```

Read it from the outside in:

1.  **Effection decides whether the pool still has an owner.**
2.  **BranchStore records what live inference state exists.**
3.  **ContextPressure presents a stable snapshot of what remains.**
4.  **AgentPolicy interprets the situation.**
5.  **AgentPool performs the decision without violating runtime safety.**

Policy never owns the Session, schedules native decode, or prunes branches directly.

### The three questions {#the-three-questions}

#### 1\. Does this work still have an owner? {#1-does-this-work-still-have-an-owner}

That is a **structured-concurrency** question.

```text label="Structure"
Session released
    ↓
harness scope halts
    ↓
pool and all child work unwind
```

AgentPolicy is not consulted to preserve work whose owner has disappeared.

#### 2\. Should this Agent continue? {#2-should-this-agent-continue}

That is a **policy** question.

```text label="Structure"
pool remains alive
    ↓
Agent reaches a decision boundary
    ↓
policy chooses continue, nudge, retry, return, stop, or recover
```

The Agent may stop while its siblings and parent pool continue.

#### 3\. Can the requested action be performed safely? {#3-can-the-requested-action-be-performed-safely}

That is an **AgentPool** question.

Policy can request recovery or provide a preferred report budget. The pool computes what fits, enforces grammar and token limits, and protects the native context.

### The five rules {#the-five-rules}

1.  **Policy is a rulebook, not a scheduler.**
2.  **Pressure is a snapshot, not a mutable global gauge.**
3.  **The soft limit closes new work.**
4.  **The hard limit ends working turns; the floor bounds what a report may write.**
5.  **Policy requests recovery; the pool makes it mechanically safe.**

### The two axes {#the-two-axes}

Pressure affects both strategy and lifecycle, but these are not the same decision.

```text label="Structure"
strategy:
explore ───────────────────────────────→ exploit

lifecycle:
work ─────────────→ report ────────────→ recover or prune
```

An Agent can exploit while still healthy.

`shouldExplore() === false` does not mean the Agent should stop.


### Configure it {#configure-it}

This page is how the pool decides. To **set** its numbers and hooks — the budget row, a custom policy, wrap-up and cancel — see [Agent policy](/agent-policy); for the five moments of a tool call, [Tool hooks and guards](/tool-hooks).

## 1\. Know what you own {#1-ownership-boundary}

### Scope termination and Agent termination {#scope-termination-and-agent-termination}

These events can look similar in a UI but have different meanings.

#### The owner disappears {#the-owner-disappears}

```text label="Structure"
browser disconnects
        ↓
Session is released
        ↓
harness scope halts
        ↓
pool, Tools, subscriptions, and child Operations unwind
```

Effection owns this behaviour.

There is no longer a live parent waiting for the result.

#### One Agent stops inside a live pool {#one-agent-stops-inside-a-live-pool}

```text label="Structure"
pool remains alive
        ↓
policy decides this Agent should stop
        ↓
its branch remains temporarily available
        ↓
recovery may extract useful findings
        ↓
branch is pruned
        ↓
siblings continue
```

AgentPolicy and AgentPool own this behaviour.

The result may still be valuable to the active query.

> **Effection halt ends an ownership scope. Policy termination changes an Agent’s lifecycle inside a scope that still exists.**

Do not use policy hooks to imitate scope cancellation. Do not treat Session cancellation as an ordinary policy stop.

## 2\. See what the pool sees {#2-the-decision-stack}

### The four-layer decision path {#the-four-layer-decision-path}

```text label="Structure"
BranchStore
    owns branches and accounts for live KV cells
        ↓
ContextPressure
    freezes a consistent view of what remains
        ↓
AgentPolicy
    maps Agent state and pressure to an action
        ↓
AgentPool
    executes the action, batches native work, and preserves safety
```

#### BranchStore accounts {#branchstore-accounts}

BranchStore tracks:

-   shared prefixes;
-   private branch suffixes;
-   branch positions;
-   cells consumed by generation and prefill;
-   cells reclaimed by pruning.

It does not decide whether the work is useful.

#### ContextPressure observes {#contextpressure-observes}

`ContextPressure` derives stable facts for one decision boundary:

```ts label="TypeScript"
remaining = nCtx - cellsUsed;
headroom = remaining - softLimit;
critical = remaining < hardLimit;
percentAvailable = round(remaining / nCtx * 100);
```

It does not nudge, kill, retry, or recover an Agent.

#### AgentPolicy decides {#agentpolicy-decides}

Policy receives some combination of:

-   the Agent;
-   parsed model output;
-   a pending Tool result;
-   a pressure snapshot;
-   pool configuration;
-   policy state such as elapsed time.

It returns a declarative action.

#### AgentPool enforces {#agentpool-enforces}

The pool:

-   advances branches;
-   commits sampled tokens;
-   dispatches Tools;
-   admits or defers prefill;
-   forces terminal grammar during recovery;
-   clamps report budgets to what fits;
-   salvages partial reports;
-   prunes branches;
-   emits lifecycle events.

Policy never bypasses those mechanics.

### Pressure is a photograph, not a live gauge {#pressure-is-a-photograph-not-a-live-gauge}

The pool freezes `ContextPressure` at phase boundaries.

Every policy decision in that phase sees the same baseline.

Without a snapshot:

```text label="Structure"
Agent A evaluated first
    sees more space

Agent B evaluated later
    sees less space
```

The same cohort could behave differently merely because an array was iterated in another order.

Instead:

```text label="Structure"
phase begins
    ↓
freeze one pressure snapshot
    ↓
all policy decisions use that snapshot
    ↓
batch native mutations
    ↓
next phase receives a new snapshot
```

SETTLE maintains local admission accounting while building its batch because native `cellsUsed` updates only when the prefill is committed.

> **Reason from the supplied snapshot. Do not poll native pressure inside a hook and do not mutate it.**

### Every Agent spends live-attention budget {#every-agent-spends-live-attention-budget}

Each Agent spends from the Session’s finite live-attention budget through:

-   generated tokens;
-   Tool-result prefill;
-   recovery prompts and reports;
-   nested Agent work;
-   private suffixes across sibling branches.

Shared prefixes are amortised, but new private tokens still occupy live cells.

Pressure is not a static prompt-length limit. It changes as the cohort works.

## 3\. Set the limits {#3-pressure-boundaries}

### The two limits are not symmetric {#the-two-limits-are-not-symmetric}

The most common mistake is treating `softLimit` and `hardLimit` as stronger and weaker forms of the same cutoff.

They have different jobs.

### Soft limit: the new-work boundary {#soft-limit-the-new-work-boundary}

```ts label="TypeScript"
headroom = remaining - softLimit;
```

When `headroom > 0`, ordinary new work may be admitted.

When `headroom <= 0`, the system should contract:

-   do not spawn new research Agents;
-   defer oversized ordinary Tool results;
-   nudge non-terminal calls towards reporting;
-   narrow from exploration towards exploitation;
-   preserve capacity for downstream work and recovery.

The soft limit is advisory.

Crossing it does not automatically make decode unsafe.

### Hard limit: where working turns end {#hard-limit-the-safety-and-recovery-boundary}

```ts label="TypeScript"
critical = remaining < hardLimit;
```

The hard limit is mechanical:

-   an ordinary Agent must not continue into another working decode below it;
-   the pool stops the working turn and turns it into a report;
-   a report is budgeted from the room above the **floor**, the decode workspace the next batch needs, so the reserve between the hard line and the floor is the report’s to write into;
-   the configured value must sit at or above the floor, the context’s batch size.

```text label="Structure"
used KV       ordinary headroom       soft-to-hard reserve      hard reserve     floor
█████████████████████████████████████░░░░░░░░░░░░░░░░░░░░░░░░░│▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒│
                                      ↑                         ↑                ↑
                                  soft limit                hard limit    batch workspace
```

> **Soft says “finish the work”. Hard says “you may not continue the work; write what you found into the space below”.**

### Raising `softLimit` does not reduce recovery to zero {#raising-softlimit-does-not-reduce-recovery-to-zero}

A report uses:

```text label="Structure"
room = remaining - floor
```

not:

```text label="Structure"
headroom = remaining - softLimit
```

The floor is the context’s batch size, the one physical line. Raising `softLimit` nudges earlier, and raising `hardLimit` stops working turns earlier; neither shortens a report, which is sized, admitted and finished against the room. [The scheduler](/scheduler#the-cache-fills) walks the three lines in order.

## 4\. Decide in the loop {#4-the-pool-decision-cycle}

### The pool’s decision cycle {#the-pools-decision-cycle}

```text label="Structure"
SPAWN + EXTEND
      ↓
PRODUCE
      ↓
COMMIT
      ↓
DRAIN
      ↓
SETTLE
      ↓
DISPATCH
```

#### SPAWN + EXTEND {#spawn-extend}

-   admit queued Agents if they fit;
-   extend a shared spine for sequential workflows;
-   apply pending per-Agent cancellation.

#### PRODUCE {#produce}

-   freeze a pressure snapshot;
-   ask policy whether an Agent must exit before generation;
-   sample one token for every active branch;
-   parse stop boundaries and Tool calls;
-   run the gates on the emitted call — the framework’s authorization, the tool’s own, the harness’s — before the policy is asked;
-   ask `onProduced()` what the output means.
-   for a call of the terminal tool, ask `onReturn` whether the turn may end, and what the result becomes.

#### COMMIT {#commit}

-   commit the sampled cohort through BranchStore.

#### DRAIN {#drain}

-   receive completed off-loop Tool executions;
-   return their post-processing to the single native loop;
-   ask `afterExecute` what each completion was — an attempt, a retry, a failure.

#### SETTLE {#settle}

-   decide whether Tool results and recovery turns fit;
-   defer oversized ordinary work;
-   ask `beforeAdmit` when waiting cannot resolve the deferral — the tool’s hook, the harness’s, else drop;
-   batch prefill, book each admitted item and ask `afterAdmit` for a follow-up, then reactivate the admitted Agents.

#### DISPATCH {#dispatch}

-   ask `shouldExplore()` how content-boundary Tools should score;
-   execute Tool calls;
-   ask `afterExecute` what an inline completion was; park a retry, settle a failure.

Policy is consulted at specific decision boundaries. It does not control the loop.

## 5\. Save the work before you reclaim it {#6-recovery}

### Recovery: save useful work before pruning {#recovery-save-useful-work-before-pruning}

An Agent may stop without a voluntary terminal result because of:

-   context pressure;
-   elapsed time;
-   maximum turns;
-   graceful wind-down;
-   a policy hard exit.

Its branch may still contain useful evidence.

`onRecovery()` chooses:

```ts label="TypeScript"
type RecoveryAction =
  | { type: "extract"; prompt: PromptText }   // { systemPrompt, content } — your words, given the report's word budget
  | { type: "skip" };
```

#### Policy owns the meaning {#policy-owns-the-meaning}

Policy decides:

-   whether the work is worth extracting;
-   how to instruct the Agent to compress it;
-   whether recovery should be staggered or parallel;
-   an optional preferred report budget.

#### AgentPool owns the mechanics {#agentpool-owns-the-mechanics}

The pool:

-   computes what safely fits;
-   forces the terminal Tool grammar;
-   prefills the recovery turn;
-   applies a token stop where bounded;
-   parses the terminal result;
-   salvages truncated output where possible;
-   emits recovery events;
-   prunes the branch.

> **Policy asks for the report. The pool guarantees that asking is mechanically safe.**

#### Recovery is a real turn {#recovery-is-a-real-turn}

Recovery is not string extraction from hidden state.

The pool injects a final instruction into the Agent’s live branch and constrains generation to the terminal result contract.

### Why a report may write below the hard line {#why-recovery-uses-the-hard-limit-reserve}

Near the soft boundary:

```text label="Structure"
remaining ≈ softLimit
```

there may be almost no ordinary headroom:

```text label="Structure"
headroom = remaining - softLimit ≈ 0
```

If recovery were budgeted only from `headroom`, the system would be unable to report exactly when reporting is required.

Instead:

```text label="Structure"
recovery capacity = remaining - floor
```

Everything above the floor is available for converting unfinished work into a result: the soft-to-hard band and the hard reserve alike. The hard line is a working-turn line and plays no part in sizing a report.

The soft boundary means:

> Stop opening ordinary work.

It does not mean:

> No more recovery tokens may be decoded.

### Choose what recovery costs {#staggered-and-parallel-recovery}

**You set how much effort the pool spends saving work.** `recoveryShape` picks between lossless and fast.

#### Staggered {#staggered}

```text label="Structure"
recover A
    ↓
prune A
    ↓
recover B
    ↓
prune B
```

Properties:

-   one Agent at a time;
-   each report benefits from earlier pruning;
-   larger or uncapped reports;
-   maximum individual finding preservation;
-   blocks pool progress;
-   suited to high-effort, quality-first workflows.

#### Parallel {#parallel}

```text label="Structure"
budget the cohort
        ↓
admit recovery turns
        ↓
decode them in the pool loop
        ↓
prune each as it finishes
```

Properties:

-   reports share recovery capacity;
-   report sizes are mechanically bounded;
-   better batching and latency;
-   suited to low/medium effort and graceful wind-down.

An explicit `recoveryBudget` caps a parallel recovery report and a voluntary report in flight; the pool clamps it to what safely fits. A staggered recovery has no cap: it ends at its stop token or when the room reaches the floor.

### In-flight terminal-report salvage {#in-flight-terminal-report-salvage}

If an Agent is force-stopped while already emitting its terminal Tool call, restarting recovery would:

1.  discard the partial report;
2.  inject another turn;
3.  consume additional KV;
4.  risk failing again in the same exhausted context.

The pool instead parses and salvages the existing partial terminal output without further decode.

This is a pool mechanic, not a policy hook.

Policy decides that the Agent should stop. The pool chooses the least-destructive safe route.

### Three ways to end work {#wind-down-per-agent-cancellation-and-scope-halt}

Wrap-up reaps every agent to recovery; cancelling one agent discards it with no recovery; a halt unwinds the scope with everything in it. How a harness sends each is on [Agent policy](/agent-policy#end-work-early).

## 6\. Keep work in place: fast-forward {#fast-forward}

### The problem it solves {#fast-forward-the-problem}

Some work is worth keeping only if it succeeds: a user turn carrying a long video, a large tool result, a trial continuation. Writing it straight onto the branch that needs it is a gamble near a full context.

-   **A failed prefill leaves a branch damaged.** A long multimodal prefill is decoded in chunks. If one fails partway, the earlier chunks are already in the KV while the branch's position says they are not. On recurrent layers (Qwen3.5) the state cannot be rolled back by position at all. The only safe move is to prune the branch, and with it everything forked from it.
-   **Keeping a child used to mean deleting everything else.** `prune` refuses a parent with live children. `promote` and `retainOnly` keep one branch by releasing every other one. So a child's work could take its parent's place only when nothing else was running.

On a session's trunk, the first point means a failed media turn used to cost the whole conversation. Inside a pool, the second means one Agent could not keep a checkpoint without ending its siblings.

### How it works {#fast-forward-how-it-works}

A fork is a checkpoint any branch can keep or discard while the rest of the tree runs on:

```text label="Structure"
parent ──fork──→ child          the child shares the parent's cells; no copy
                   │
              work on the child
                   │
        ┌──────────┴──────────┐
        ↓                     ↓
parent.fastForward(child)   child.prune()
the parent takes the        the work is discarded;
child's state and keeps     the parent never saw it
its handle
```

`parent.fastForward(child)` is git's `merge --ff-only`. The parent takes everything that follows the child's tokens: its KV and position, its logits, its sampler and grammar, its metrics and logit bias. The parent keeps its handle, its place in the tree, its own children and its steer. The child is disposed.

Every reference to the parent stays valid: an SDK `Branch`, a session's trunk, a trace record. The parent's other children keep their cells.

```ts label="TypeScript"
const trial = parent.forkSync();
try {
  await trial.prefillMultimodal(prompt, inputs);
  parent.fastForwardSync(trial);   // keep it
} catch (e) {
  trial.pruneSync();               // discard it; the parent is as it was
  throw e;
}
```

`Session.prefillUserMultimodal` writes a warm turn this way whenever a sequence slot is free. A failed image or video turn then prunes the fork, and the conversation carries on. With no slot free, the turn is written in place, and a failure there still releases the trunk (see [What it costs](#fast-forward-cost)).

### What it costs {#fast-forward-cost}

-   **No cells move.** The child's new tokens were counted when they were decoded, and are not counted again when they are kept. The parent's own cells were shared with the child, so letting the parent's old sequence go frees nothing.
-   **Recurrent state survives**, because nothing is copied: the parent takes over a sequence whose state is already right.
-   **One sequence slot per fork in flight.** When no slot is free, `Session.prefillUserMultimodal` writes the turn in place instead, and a failure there still releases the trunk.

### When it is refused {#fast-forward-refusals}

A fast-forward is refused, with nothing changed, unless all of these hold:

| Condition | Why |
| --- | --- |
| The child was forked from this parent | Unrelated branches, siblings, grandchildren and the parent itself have no fast-forward |
| The parent has not decoded since the fork | The child would overwrite tokens the parent wrote after it |
| The parent has not changed since the fork | Accepting a token, setting logits, a grammar, sampler or bias, or reseeding changes state without moving position; each one bumps the branch's revision, and the child remembers the revision it was forked at |
| The child has no children of its own | Its children would lose their parent |
| The child is not poisoned | A prefill that failed partway marks its branch, and every fork of it, as poisoned; prune it instead |

No native work may be in flight on either branch: await the child's work before keeping it, as before `prune`.

### In a pool {#fast-forward-in-a-pool}

A pool's loop is the only writer of its branches, and a decode runs on a worker thread while your orchestrator's code keeps running. So an orchestrator never calls `fastForward` on a pool's branches itself. It asks the pool, and the loop carries the request out between decodes, where nothing is in flight.

Every Agent is already work on a fork of the spine. A drop, a cancel, a recovery, and a return through the terminal tool where the pool prunes on return discard that fork themselves. Otherwise the fork is left to the orchestrator: `fastForwardSpine` keeps it, and `prune` lets it go.

```ts label="TypeScript"
const turn = yield* ctx.waitFor(yield* ctx.spawn({ content: question, systemPrompt: "" }));
yield* ctx.fastForwardSpine(turn);   // the spine now ends with this turn, exactly as it was written
const next = yield* ctx.spawn({ content: followUp, systemPrompt: "" });   // forks from it
```

A pool opened with `pruneOnReturn: true`, as the scaffolds open theirs, prunes an Agent's branch as it returns through the terminal tool, and `fastForwardSpine` is then refused as `pruned`. So a turn to be kept either ends without the terminal tool, as a conversation's turns do, or runs in a pool that leaves its returns to the orchestrator: `pruneOnReturn: false`, the framework's default.

The spine takes everything the Agent's branch holds: its prompt, its turns, its tool calls and their results. Nothing is decoded again and the branch's sequence comes back. An Agent that is still running ends where it stands: its turn so far is its result, and a tool call it was waiting on is halted. One branch can be kept for each place the spine has stood, so of several Agents forked from the same spine, the first one kept moves the spine and the rest can no longer be.

`prune` is the other fate: the Agent is over and nothing it wrote is kept. One still running ends where it stands, as it does under `fastForwardSpine`. Its branch is pruned at once, or once the work that forks from it has gone, and the cells it gives back are reported as the pool reports any reclamation. An Agent the pool is recovering writes its report first, and is pruned as its recovery ends. `prune` is never refused: an Agent whose branch is gone, or owed a prune already, needs nothing more.

```ts label="TypeScript"
const draft = yield* ctx.waitFor(yield* ctx.spawn({ content: question, systemPrompt: "" }));
if (!acceptable(draft.result)) yield* ctx.prune(draft);   // its sequence comes back; the spine never saw it
```

A **speculative Agent** keeps its work a stretch at a time. Spawn it with `speculative: true` and it works on a fork of its own branch. Everything the pool writes for it lands on that fork, in the same batched calls as every other Agent's writes, and its branch takes the work only when the orchestrator calls `keep`:

| Step | What happens |
| --- | --- |
| The Agent writes | Tokens, tool calls and results land on its fork. Its branch does not move. |
| A stretch ends | The policy's `shouldWait(agent, text)` is asked about each token the Agent samples. When it answers true, that token is left unwritten and the Agent is not stepped again. |
| `ctx.keep(agent)` | The Agent's branch takes the fork, a new fork is made at once, and the Agent goes on from the token it had stopped before. |
| The work is not wanted | Call `ctx.prune(agent)`: the Agent is over, and its branch and fork are pruned. Left alone, the stretch stays on the fork until `fastForwardSpine` discards it with the fork. |

```ts label="TypeScript"
class BySentence extends DefaultAgentPolicy {
  // A stretch ends when the turn so far closes a sentence and the next token starts another.
  shouldWait(agent: Agent, text: string): boolean {
    return /[.!?]$/.test(agent.rawOutput) && text.startsWith(" ");
  }
}
```

So the Agent's branch never holds more than was accepted, and `fastForwardSpine` on a speculative Agent puts exactly that on the spine: the stretch it was still working on is discarded with its fork. One never kept has nothing on its branch to give, so the spine is left as it was and the Agent is pruned. Where a stretch ends is the harness's to say: a sentence about to be spoken, a step awaiting approval, an edit awaiting review. A policy with no `shouldWait` never waits, and the orchestrator keeps whatever the Agent has written whenever it chooses.

What it costs, and what a pool does about it:

-   **Two sequences for as long as the Agent lives**, its branch and its fork. A speculative spawn is seated only when two are vacant, and a keep leaves the count at two.
-   **A wait costs nothing.** A waiting Agent is not in the decode set, and the pool rests until something wakes it. It is still active: it can be cancelled, pruned, dropped at the hard line, or reaped by a wrap-up.
-   **A wait is not progress.** Work that can only move if the waiting Agent moves is not carried on its account; the stall-break decides it.
-   **Nobody waits once the orchestrator is done.** With nobody left to keep its work, a speculative Agent writes on to its own end.
-   **A speculative Agent is not healed.** If a prefill poisons its fork, the Agent fails and both branches are freed.

`keep` and `fastForwardSpine` are refused, with nothing changed, by name:

| `FastForwardRefused.reason` | Means |
| --- | --- |
| `pruned` | The branch is gone, or a prune has been asked for: a return where the pool prunes on return, a drop, a failure, a cancel, the orchestrator's own `prune`, or a branch already kept |
| `recovering` | The Agent was dropped and is writing its recovery report |
| `retained` | Other work still forks from the branch or, for a speculative Agent, its fork: a live child, or a spawn waiting for a seat |
| `spine_moved` | The spine has decoded since the Agent forked from it |

`spine_moved` applies to `fastForwardSpine` alone, and so does `retained` for what forks from the Agent's branch: a `keep` takes the fork into the branch, so only what forks from the fork holds it. The trace records what the spine took as `spine:fastForward`, with the Agent's prompt and every delta its branch held, so a spine that was fast-forwarded can be rebuilt from its trace like one that was extended.

### Fast-forward and pressure {#fast-forward-and-pressure}

A fast-forward changes no pressure fact: `cellsUsed`, `remaining` and `headroom` are the same before and after it. What it changes is what a failure near the limit costs. A prefill that overflows the context fails on the fork, and pruning the fork returns its cells; the parent, and every sibling, keeps working.

It does not make room. An Agent is spawned only when its task prompt fits above `softLimit`, so a turn that leaves the pool `softLimit` or less still starts a run that cannot spawn one. Refuse such a turn before it is written; for attachments, `admitted` does this with a reserve (see [Attachments](/attachments#attachment-budget)).

## 7\. A worked pressure example {#7-configuration-and-extension}


Assume:

```text label="Structure"
nCtx      = 32,768
softLimit = 2,048
hardLimit =   512
cellsUsed = 29,500
```

Then:

```text label="Structure"
remaining = 3,268
headroom  = 1,220
critical  = false
```

Ordinary work still has approximately 1,220 cells above the soft reserve.

Later:

```text label="Structure"
cellsUsed = 30,900
remaining = 1,868
headroom  =  -180
critical  = false
```

The soft boundary is crossed:

-   stop opening research;
-   defer oversized ordinary results;
-   nudge towards reporting;
-   a report still has up to `1,868 - 512 = 1,356` cells of room above the floor (here the hard line sits on the floor, at the batch size).

Later:

```text label="Structure"
cellsUsed = 32,300
remaining = 468
critical  = true
```

An ordinary Agent must not produce another token.

The pool stops it before decode and applies salvage or recovery.

> `headroom <= 0` and `critical === true` are not the same state.

## Relationship to the programming model {#relationship-to-the-programming-model}

Structured concurrency answers:

> Who owns this work, and what happens when its owner ends?

AgentPolicy answers:

> While the owner and AgentPool remain alive, what should this Agent do next?

```text label="Structure"
Effection scope
    owns the pool
        ↓
AgentPool
    owns Agent execution and BranchStore mechanics
        ↓
ContextPressure
    presents stable resource facts
        ↓
AgentPolicy
    returns behavioural decisions
        ↓
AgentPool
    safely applies them
```

That separation allows harness developers to customise judgement under scarcity without rewriting lifecycle management or inference scheduling.

Return to [Thinking in Lloyal](/thinking-in-lloyal).
