---
title: "Hearing"
description: "How a live stream hears: the transcription service's live face and its speech detector, when a stretch of speech is read and when it is over, turn detection weighing a pause by what came before it, and the words a harness steers and corrects."
lede: "What is being said, as it is said; what was said, once it is over; and a pause weighed by what came before it, so someone who stops to think is not cut off."
---

<!--
Checked against source, 2026-12-20 (hdk 0616622: live 0.1.0, rig 8.2.0, binding 0.6.0):
  lloyal-sdk  packages/live/src/listening.ts        transcriptionListener; POLICY readEverySeconds 0.4, overAfterSeconds 0.6,
                                                    turns { endedFrom 0.7, unendedAfterSeconds 2, heardBeforeSeconds 0.5 }
  lloyal-sdk  packages/rig/src/transcription.ts     Transcriber.live (sampleRate, lead, listen), LiveTranscript (hear, read, sound),
                                                    SpeechEdge, LiveReading, TranscriptionPolicy (bias, transcript)
  lloyal-sdk  packages/rig/src/turn-detection.ts    TurnDetector (sampleRate, window, ended)
  lloyal-sdk  packages/rig/src/providers/index.ts   transcription runtimes; sherpa pairs a speech detector (silero-vad unless named)
  lloyal-sdk  packages/rig/src/providers/sherpa-transcription.ts   transducer bias 'decode', whisper 'none'
  lloyal-sdk  packages/rig/src/providers/onnx-turn-detection.ts    smart-turn on onnxruntime-node
  lloyal-sdk  packages/binding/src/voice.ts         BiasMechanism, TranscriptBias
  lloyal-sdk  packages/rig/src/config.ts            model.transcription.*, model.transcription-turn-detection.*
  lloyal-ai   templates/research/src/app.ts         one transcription policy for dictation, video and live streams
-->

A stream hears each track a view sends with every listener the harness has: the transcriber first, and any listener of its own beside it. What the transcriber finds is a fact about that track, placed on it as a count of its samples: `hearing` while words are being said, `heard` once they are over.

## The transcriber's live face {#live-transcription}

A transcriber can listen live when its runtime has a detector of speech bound beside its model. On the sherpa runtime the detector is paired by itself, Silero's unless the block names another, so a block that names a model listens live with nothing more said:

```yaml
model:
  transcription:
    runner: sherpa
    id: parakeet-tdt-0.6b-v2-int8
    # detector:
    #   id: silero-vad              # the default; or a local bundle with path:
```

What a live transcriber offers is small, and decides nothing about when to read:

| Member | Is |
|---|---|
| `sampleRate` | The rate it hears at, known before it listens, so the view sends its track at that rate |
| `lead` | How late a start is said, in samples: speech is noticed a little after it begins and its start is placed before that |
| `listen(bias?)` | Listen to one track for as long as the caller's scope lives |
| `hear(samples)` | Take more of the track, and answer where speech started and stopped in what has now been heard |
| `read(start, end)` | The words between two positions. Readings are made one at a time, in the order asked, on the same recogniser every other transcription uses |
| `sound(start, end)` | The sound between two positions, a copy, as it is held: what a turn detector is handed |

## When to read, and when it is over {#reading}

How often what is being said is read again, and how long a quiet ends it, are the listener's policy, counted in the track's own samples so nothing depends on a clock:

| Policy | Value | Means |
|---|---|---|
| Read every | 0.4 s of speech | What is being said is read again, and a `hearing` says it, each time this much more speech has passed |
| Over after | 0.6 s of quiet | Without a turn detector, the quiet that ends what was being said; speech that starts again within a shorter pause is part of it |

What was said is read where speech stops, so it is known by the time the quiet has lasted and said the moment it has. Speech that goes on makes that reading nobody's, and the stretch is read again where it next stops. When a track ends, so does what was being said on it: it is read and said at once, since no quiet will follow.

**A stretch with no words in it is not said at all.** Where `hearing` showed words that the reading at its stop no longer holds, no `heard` follows for it.

## Turns {#turns}

A pause does not say whether someone has finished or stopped to think. With a turn detector bound, a quiet is weighed by what came before it:

| Policy | Value | Means |
|---|---|---|
| Ended from | 0.7 | How likely a turn must be to have ended for it to be over at once |
| Unended after | 2 s of quiet | The quiet that ends a turn the detector was not sure of |
| Heard before | 0.5 s | How much of the track before the turn's first word the detector is handed with it |

When speech stops, the detector is asked about the turn so far: everything said since it began, whatever pauses are in it, from a little before its first word to the quiet it has fallen into. A turn it is sure has ended is over at once. One it is not sure of stays open through the longer quiet, and speech that starts again inside it goes on with the same turn, which is asked about again, whole, when it stops. How patient that is with someone who speaks in several sentences is how sure the detector must be, not a second wait. `heard` carries the answer as `ended`, from 0 to 1, given where the turn last stopped. A detector that fails ends the stream with its reason, as a transcriber that fails does.

The turn detection service answers one question:

| Member | Is |
|---|---|
| `sampleRate` | The rate of the sound it judges |
| `window` | The most sound it judges, in samples; of a longer turn it hears the end |
| `ended(sound)` | How likely it is that the turn has ended, from 0 to 1 |

```yaml
model:
  transcription-turn-detection:
    id: smart-turn-v3.2              # on onnxruntime-node; or a local bundle with path:
```

## Steering and correcting the words {#steering}

A harness states once how what is transcribed for it is shaped, and the same policy reaches every transcription: a stream's tracks, a dictated question, a video's soundtrack.

| Policy | Is |
|---|---|
| `bias()` | The words that matter, read when a transcription starts: `{ terms, strength }`, where `strength` is `hint` (the default) or `prefer`. It reads the app's own lexicon, so the words never cross the wire. Absent, the sound is transcribed unbiased |
| `transcript(heard)` | The app's correction of what was heard, applied to `hearing` and `heard` alike before either is recorded or said. Absent, the transcriber's word is kept |

```ts label="TypeScript"
const words = {
  bias: () => {
    const terms = lexicon.terms();
    return terms.length > 0 ? { terms, strength: "hint" } : undefined;
  },
  transcript: function* (heard) {
    const shaped = yield* formatTranscript(heard.text);
    return { ...heard, text: replace(lexicon.entries(), shaped).text };
  },
} satisfies TranscriptionPolicy;

const live = yield* useLiveCommands({ wire, ...words, join });
const video = yield* useVideoCommands({ wire, config: runner.config, ...words });
```

A transcriber declares the bias it can honour, and a view is told which, so it can say what a dictionary will and will not affect:

| Mechanism | Who honours it | What it cannot do |
|---|---|---|
| `decode` | A transducer on sherpa (Parakeet), and Cactus: a word list the decoder reweights while decoding | Produce a spelling the decoder cannot emit |
| `prompt` | A decoder with a projector on llama.cpp (Qwen3-ASR): the words asked for in the system turn | Change the decoder's mind when the sound is against it |
| `none` | A whisper on sherpa | Anything |

A bias lifts a candidate the decoder is already weighing; it does not rescue a name the decoder cannot spell. **A dictionary's guarantee is the correction after transcription, never the bias.**

## harness.yml {#harness-yml}

| Key | Is |
|---|---|
| `model.transcription.runner` | Which engine transcribes: `llamacpp` (the default), `sherpa` or `cactus`. Only `sherpa` listens live. [Runtimes](/runtimes) |
| `model.transcription.id`, `.path` | The model, by catalog id or a local file or bundle |
| `model.transcription.detector.id`, `.path` | The detector that finds speech in live sound; unset, the one the runtime pairs by itself |
| `model.transcription-turn-detection.id`, `.path` | The turn detection model; absent, a pause of `0.6 s` ends what was being said |

## Related {#related}

- [Live](/live): the stream, its tracks and its facts.
- [Speaking](/live-speaking): the other direction.
- [Runtimes](/runtimes): which engine runs each model, and the archives they open.
- [Services](/services): the lifecycle every model beside the reasoning model goes through.
