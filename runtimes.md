---
title: "Runtimes"
description: "Which engine serves a service: how a provider row declares its runtimes as data, which runtimes each service has, the archives they open and the companions they pair, which engines the framework ships and which the developer brings, and why a model goes with its runtime."
lede: "One service, several engines. The engine is a row entry, not a branch in the framework."
---

<!--
Checked against source, 2026-12-20 (hdk 0616622: rig 8.2.0):
  lloyal-sdk  packages/rig/src/providers/index.ts   ProviderRow, Runtime (companion, bind, refuse, archive, derive, derivesFrom, needs), runtimeOf,
                                                    the rows: transcription (llamacpp, sherpa, cactus), transcription-turn-detection (onnx),
                                                    speech (sherpa), reranker, vision, embedding (llamacpp)
  lloyal-sdk  packages/rig/src/runtimes.ts          TRANSCRIPTION_RUNNERS
  lloyal-sdk  packages/rig/src/models.ts            ARCHIVES (gguf, cact, bundle), materialisedDir, archiveMismatch
  lloyal-sdk  packages/rig/src/model-files.ts       bundle manifest and families; partial, rename, sweep; .lloyal-rig-unpacked
  lloyal-sdk  packages/rig/src/providers/sherpa.ts, onnx.ts, cactus-transcription.ts   engines as peers; LLOYAL_SHERPA_MODULE,
                                                    LLOYAL_ONNX_MODULE, LLOYAL_CACTUS_BIN; needs
  lloyal-sdk  packages/rig/src/config.ts            model.transcription.runner, model.transcription.detector.*
-->

A service answers a question about one model: *which reranker*, *which transcription model*. A runtime answers a
different one: *which engine runs it*. They are separate because the same kind of model can be served by more than
one engine, and the same engine can serve more than one kind. A harness picks an engine with one key and a model with
another:

```yaml
model:
  transcription:
    runner: sherpa                    # which engine runs it
    id: parakeet-tdt-0.6b-v2-int8     # which model it runs
```

## The shape {#shape}

Each service has one row in the provider table, and the row holds one entry per engine that can serve it. A row has
exactly one shape: a single-engine row is a table with one entry, and needs no `runner` key. The framework reads a
binding through one function and never learns an engine's name:

```
runtimeOf(service, block) → the entry `model.<service>.runner` names, or the row's first
```

That is the whole seam. Adding an engine to a service is one table entry; adding a model is one catalog entry.

| Service | Runtimes, the default first | Archive | Pairs |
|---|---|---|---|
| `transcription` | `llamacpp` | GGUF | an audio projector (`transcription.projector`) |
| | `sherpa` | bundle | a speech detector (`transcription.detector`, `silero-vad` unless named), so it listens live |
| | `cactus` | `.cact` | nothing |
| `transcription-turn-detection` | `onnx` | bundle | nothing |
| `speech` | `sherpa` | bundle | nothing; the voice travels in the bundle |
| `reranker` | `llamacpp` | GGUF | nothing |
| `vision` | `llamacpp` | GGUF | none: it is a capability of the resident context, and takes the projector paired with the llm when the block names none |
| `embedding` | `llamacpp` | GGUF | an embedding projector; takes `embeddinggemma-2-q8` when the block names none |

`model.transcription.runner` is the one `runner` key today: `llamacpp`, `sherpa` or `cactus`, with `llamacpp` the
default.

## What a runtime declares {#declares}

| Field | Answers | Why it is per engine |
|---|---|---|
| `archive` | Which archive it opens: `gguf` unless it says `bundle` or `cact` | An engine reads one container, not all of them |
| `companion` | Which second file it pairs, if any, fetched and verified in its own slot | A decoder needs its projector; a live listener needs its speech detector; an engine that decodes its own archive needs neither |
| `bind` | How the artifact becomes the instance `service(name)` answers | It is the engine's own constructor |
| `refuse` | Why a block cannot bind it, said before anything runs | One engine reads a projector key, another would fetch a file nothing reads |
| `derive`, `derivesFrom` | Which model it takes when a block names none, and what that reads, in a reader's words | llama.cpp pairs a projector from the catalog; another engine has its own default, or none |
| `needs` | Why this machine cannot run it, asked at the install plan's machine step with the environment passed in | An engine the app did not install, or one the framework does not ship, is said missing before a byte is fetched |

`trunk` sits on the **row**, not on a runtime. What a service contributes to the resident context is the service's,
not something an engine does differently; a trunk row's runtimes therefore carry no `bind`.

A block that names a companion its engine never reads is refused, with the fix in the message: a projector under
`sherpa`, a detector under `llamacpp`, either under `cactus`. A key that would fetch a file nothing reads is the
mistake this prevents.

## Archives {#archives}

An engine opens one archive kind, and the format owns three facts in one table: the extension its slot carries, how a
file announces itself, and how to say a file is not one.

| Format | Extension | Announces itself |
|---|---|---|
| GGUF | `.gguf` | With its own name in its first four bytes |
| Cactus | `.cact` | With a tag in its first four bytes |
| bundle | `.tar.gz` | By being a gzip stream; the one kind whose `open` is *materialise* rather than *verify* |

### A bundle: several files as one artifact {#bundle}

A transducer is an encoder, a decoder, a joiner, its tokens and the vocabulary it biases through; a pocket voice is
nine files, its voice and its licence among them. A slot holds one artifact, so the artifact is one `.tar.gz` with one
digest, whose first entry is a `manifest.json` that describes it: its `family` and the file for each role.

| Family | Serves |
|---|---|
| `transducer`, `whisper` | `transcription` |
| `silero` | the speech detector a live transcriber pairs |
| `smart-turn` | `transcription-turn-detection` |
| `pocket` | `speech` |

Only the named files are extracted: no directory walking, no symlinks, no `..`, and the `._` sidecars macOS writes are
ignored. A family the build does not know is refused rather than configured as something else. The resolver
materialises a bundle as part of resolving its slot, with the same primitive as a download: a partial named for the
writing process, published by rename, discarded on failure, swept when its writer dies. `<name>.tar.gz` unpacks into
`models/<role>/<name>/`, which carries a `.lloyal-rig-unpacked` marker, so a directory says what it is without being
unpacked again, and only a directory with that marker is ever replaced.

### A model goes with its runtime {#model-and-runtime}

A catalog entry carries its format, and the plan, the presence check and the resolver all read the same derivation.
**A mismatch is refused before anything is fetched**, in the install plan:

```text
Model "qwen3-asr-0.6b-q8" (role "transcription") is a GGUF archive, but this runtime opens bundle: set model.transcription.runner to the runtime that reads it, or name an id of the right format.
```

So changing a transcription model is two keys when the engine changes too. `models:use` and `models:add`, like a hand
edit, change only the model: delete the `runner` line, or set it, when moving between Parakeet's bundle and a GGUF
model.

## Which engines the framework ships {#engines}

The rule is licensing, and it is not negotiable per engine:

- **Redistributable engines arrive as dependencies**, because the developer should not have to find them. llama.cpp
  comes with lloyal.node. `sherpa-onnx-node` (Apache-2.0) and `onnxruntime-node` (MIT) are optional peers of
  `@lloyal-labs/rig`: a harness that names no runtime of theirs installs nothing, and the research template installs
  both. Their projects publish their own platform packages, a prebuilt addon behind `optionalDependencies`, so the
  framework publishes no binary of its own. `LLOYAL_SHERPA_MODULE` and `LLOYAL_ONNX_MODULE` point at an addon
  installed elsewhere, for development.
- **An engine the project may not redistribute does not ship.** Cactus is one: the developer obtains it themselves
  and points `LLOYAL_CACTUS_BIN` at it. Choosing it means accepting its terms.

An engine that is missing says so through `needs`, so the **install plan** shows a refused step rather than a
successful-looking install followed by a transcription that fails: before a 473 MB bundle is fetched for an engine
that cannot load it.

## Bias follows the engine {#bias}

A transcriber declares the mechanism it honours, and they are not interchangeable: a transducer on sherpa and Cactus
reweight the decoder (`decode`), a decoder with a projector on llama.cpp is asked in its prompt (`prompt`), and a
whisper on sherpa takes no bias (`none`). The bias follows the family as much as the row, which is why a bundle must say
which family it is. What each can and cannot do is on [Hearing](/live-hearing#steering); a dictionary's guarantee is
the correction after transcription, never the bias.

## How engines run {#how-engines-run}

llama.cpp, sherpa-onnx and the ONNX runtime bind in-process, which is also how a live listener stays resident across
its readings. Cactus runs as a child process for each transcription, whose lifetime is the caller's and whose
failures are codes rather than its own output. It is the only engine that needs this, so there is no shared runner for
process engines yet: one client is not a shared abstraction. It arrives with the second.

## Still undecided {#undecided}

- **Residency for a process engine.** A one-shot child is right for a short clip. A service read every 400 ms needs
  its model held across calls, which is a different shape: a resident child answering requests. It does not arise
  for an in-process engine, which stays loaded by nature.
- **Free-disk precheck.** An install step knows its size only once its fetch begins; a set that cannot fit should
  refuse before downloading rather than part of the way through.
- **A default model for every service.** `derive` exists for it. Vision and embedding declare one; transcription,
  turn detection and speech do not, so a block for one of them names its model.

## Rejected, and why {#rejected}

- **Bundling a capped-licence engine.** The terms cap at a funding and revenue threshold and terminate when either is
  crossed, which cannot be passed on to a user. Shipping it would make a promise the framework cannot keep.
- **One package per engine.** Three engines would be three copies of the same plumbing, differing in an argument list
  and a parser.
- **An engine branch inside the row.** The first version branched inside the row's hooks, which put the engine's name
  in the provisioning walk. The table is the same idea, made data.
- **Treating the reasoning model as a service.** It is the resident context; services are the models beside it.

## Related {#related}

- [Services](/services): the lifecycle every model goes through.
- [Models](/models): which model, and how it is fetched and verified.
- [Hearing](/live-hearing) and [Speaking](/live-speaking): the services a live stream carries.
- [Adding a service kind](/service-kinds): for contributors.
