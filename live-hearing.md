---
title: "Hearing"
description: "Live transcription that shows words as they are spoken, knows the difference between someone pausing to think and someone who has finished, and gets your names and terms right."
lede: "Words on screen as they are spoken, a turn that ends when the person has finished rather than when they pause for breath, and your own names spelled right."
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

A stream transcribes the person as they speak. You get `hearing` while they are talking, updated as more comes in, so a caption can follow along, and `heard` once they have finished, with the final words. Both say where on the track they happened, so they line up with everything else on the stream. Anything else that should hear the person, a detector of sounds say, listens beside the transcriber.

## Live transcription {#live-transcription}

To listen live, a transcriber needs a detector that finds where speech starts and stops. On the sherpa runtime it comes with the model, Silero's by default, so naming the model is all it takes:

```yaml
model:
  transcription:
    runner: sherpa
    id: parakeet-tdt-0.6b-v2-int8
    # detector:
    #   id: silero-vad              # the default; or a local bundle with path:
```

The transcriber finds speech and transcribes what it is asked to; the stream decides when to ask. If you write a listener of your own, this is what it works with:

| Member | Is |
|---|---|
| `sampleRate` | The rate it hears at, known before it listens, so the view sends its track at that rate |
| `lead` | How far behind real time the transcriber notices that speech started, in samples |
| `listen(bias?)` | Listen to one track for as long as the caller's scope lives |
| `hear(samples)` | Take more of the track, and answer where speech started and stopped in what has now been heard |
| `read(start, end)` | The words between two positions, one reading at a time, on the same model every other transcription uses |
| `sound(start, end)` | A copy of the sound between two positions: what a turn detector is given to judge |

## When words appear, and when a turn ends {#reading}

While someone talks, what they have said so far is transcribed again every 0.4 s of speech, so the caption keeps up. Without a turn detector, 0.6 s of quiet means they have finished:

| Policy | Value | Means |
|---|---|---|
| Read every | 0.4 s of speech | A fresh `hearing` with everything said so far |
| Over after | 0.6 s of quiet | The quiet that ends what was being said, when no turn detector is bound; speech that resumes sooner carries on |

The final transcription starts the moment speech stops, so `heard` arrives as soon as the quiet has lasted, not after a further wait. If the person carries on talking instead, that transcription is thrown away and the longer stretch is transcribed at their next pause. When the person's track ends, whatever they were saying is finished at once.

A stretch that turns out to hold no words, a cough say, produces no `heard`.

## Turns {#turns}

A pause does not tell you whether someone has finished or is just thinking. A turn detector listens to how the turn sounded, its words and its intonation, and judges whether it is over:

| Policy | Value | Means |
|---|---|---|
| Ended from | 0.7 | How sure the detector must be that the person has finished |
| Unended after | 2 s of quiet | How long to wait for someone it thinks is still going |
| Heard before | 0.5 s | How much sound before the first word the detector also hears |

Each time the person pauses, the detector hears the whole turn so far, pauses and all. If it is sure they have finished, the turn ends right away, so a reply can start without a dead second of silence. If it is not, the turn stays open for up to 2 s, and if they start speaking again it simply continues. Someone who speaks in several sentences, or stops to find a word, is not cut off. `heard` carries the detector's answer as `ended`, from 0 to 1. If the detector fails, the stream ends with the reason.

The turn detection service answers one question, and leaves what to do about it to the stream:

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

## Getting names right {#steering}

Speech recognition gets names wrong. Tell your app once which words matter and how to correct what it hears, and the same rules apply everywhere it transcribes: a call, a dictated question, a video's soundtrack.

| Policy | Is |
|---|---|
| `bias()` | The words that matter, read when transcription starts: `{ terms, strength }`, with `strength` either `hint` (the default) or `prefer`. It reads your app's own word list on the host, so the list never has to come from the page |
| `transcript(heard)` | Your correction of what was heard, applied to captions and final words alike before anyone sees them |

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

How much a word list helps depends on the model, and the page is told which kind it has, so it can set expectations:

| How | Models | What it can't do |
|---|---|---|
| `decode`: the model leans towards your words as it decodes | Parakeet on sherpa, and Cactus | Produce a spelling it has never learned |
| `prompt`: your words are suggested in its prompt | Qwen3-ASR on llama.cpp | Override what the sound clearly says |
| `none`: word lists have no effect | Whisper on sherpa | Anything |

A word list makes the model more likely to choose your spelling when it is already close. **To guarantee a spelling, correct it afterwards with `transcript`.**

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
