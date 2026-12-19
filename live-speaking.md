---
title: "Speaking"
description: "A voice that starts speaking before the whole sentence is made, stops the instant someone talks over it, can speak in any voice you give it, and reads documents aloud."
lede: "Your app answers out loud as it goes: sound starts playing while the rest is still being made, stops the instant someone talks over it, and you know exactly how much was played."
---

<!--
Checked against source, 2026-12-20 (hdk 0616622: live 0.1.0, rig 8.2.0, binding 0.6.0, ui 0.5.0):
  lloyal-sdk  packages/rig/src/speech.ts             Speech (sampleRate, speak(text, voice?))
  lloyal-sdk  packages/rig/src/providers/sherpa-speech.ts   a pocket model on sherpa-onnx; the voice is a recording; one utterance at a time
  lloyal-sdk  packages/rig/src/config.ts             model.speech.id, .path, .voice.path
  lloyal-sdk  packages/live/src/stream.ts            LiveStream.speak, hush; utterances per participant
  lloyal-sdk  packages/binding/src/live.ts           speak, cancel, spoken, hushed, played; LONGEST_PAUSE_MS 60 000
  lloyal-sdk  packages/binding/src/view.ts           the view's scheduled, dropped and idle reports
  lloyal-sdk  packages/ui/src/read-aloud.tsx         useReadAloud, ReadAloud
  lloyal-sdk  packages/ui/src/prose.ts               spokenOf, SpokenOptions, SpokenPassage, SpokenCue
  lloyal-ai   templates/research/src/ui/moments/Settle.tsx   Listen beside Copy and Download
-->

Your harness speaks through its speech model. Sound is sent to the view piece by piece as it is made, so the person hears the first words while the rest is still being generated. Each voice your harness speaks as gets its own track, so two can talk at once.

## The speech service {#speech}

| Member | Is |
|---|---|
| `sampleRate` | The rate of the sound it makes, read from the model |
| `speak(text, voice?)` | The sound for `text`, in chunks as it is made. Requests are spoken one at a time, in order. Stop listening and the engine stops making sound at its next chunk |

The templates use Pocket TTS on sherpa-onnx, which copies a voice from a short recording. It ships with one; give it a recording of your own and every reply speaks in that voice, or pass a different recording for a single line. Changing voices is instant, since nothing is reloaded.

```yaml
model:
  speech:
    id: pocket-tts-2026-10-int8
    # voice:
    #   path: voices/narrator.wav     # a recording of the voice to speak in; the speaker must have agreed to it
```

| Key | Is |
|---|---|
| `model.speech.id`, `.path` | The speech model, by catalog id or a local bundle |
| `model.speech.voice.path` | A recording of the voice to speak in, in place of the one the model ships with |

## Speaking on a stream {#speak}

`stream.speak(text, options)` says something on the stream, after anything that voice is already saying:

| Option | Is |
|---|---|
| `participant` | Who says it: your harness's own voice, `agent`, unless you name another |
| `voice` | A recording to speak this line in |
| `pauseAfterMs` | A pause after the words, up to 60 s |

It returns once the words are sent, with where they sit on the track (`spoken`: `startSample`, `endSample`, `text`), so you can line them up with what the person said. Cancel it before then and the line stops.

```ts label="TypeScript"
const said = yield* stream.speak("Here is what I found.", { pauseAfterMs: 300 });
// said.startSample and said.endSample place it on the agent's track
```

## Hush {#hush}

`stream.hush(participant)` stops a voice dead: whatever it was saying, and anything queued after it. The view drops the sound it had not played yet, so nothing trails on after the interruption. Call it the moment the person starts talking over the reply, from their first `hearing` rather than waiting for them to finish, and the voice gets out of the way the way a person would. [Two-way audio](/two-way-audio#cut-in) covers what to keep of an interrupted reply.

## What the view played {#played}

The view tells the harness how far it has actually played each voice, as `played`: after each piece of sound and when a voice is hushed. So when someone interrupts, you know to the sample how much of the reply they heard. It also reports the detail of its own playback:

| Report | Says |
|---|---|
| `scheduled` | A piece was scheduled: where it starts on the track, how many samples, how soon it starts, and how much is queued ahead |
| `dropped` | What a hush dropped: how far the track had played and how much was dropped |
| `idle` | Nothing more is queued to play |
| `output` | The view's audio output opened or closed, with its rate and latencies |

`played` arrives after each piece of sound, which is too late to queue the next words in time. To keep speech flowing, estimate when the current words will finish from their length, as [Two-way audio](/two-way-audio#timing) does.

## Reading aloud {#read-aloud}

Put a Listen button on any document. `useReadAloud` from `@lloyal-labs/ui` reads it on a stream of its own, and `spokenOf` from `@lloyal-labs/ui/prose` turns markdown into something pleasant to listen to:

| `useReadAloud()` | Is |
|---|---|
| `enabled`, `available` | Whether your app can read aloud here, and whether it can right now |
| `read(id, passages)` | Start reading, under an id of your choosing |
| `stop()` | Stop reading |
| `reading`, `phase`, `error` | What is being read, by its id; where it is up to; and a sentence for the person if it failed |

`spokenOf(markdown, { omitLink?, cues? })` reads a document the way a person would: headings, paragraphs and list items in order, with a pause between them, a longer one after a heading and the longest at the end of a section. Markup is never read out. Code, tables, figures and equations are mentioned rather than read, in your own words (`cues`), and links you show as something other than words, citation chips say, are skipped (`omitLink`).

```tsx label="TypeScript"
const aloud = useReadAloud();
const mine = aloud.reading === docId;
return aloud.enabled ? (
  <button disabled={!aloud.available} onClick={() => (mine ? aloud.stop() : aloud.read(docId, spokenOf(body, { omitLink: isCitation })))}>
    {mine ? "Stop" : "Listen"}
  </button>
) : null;
```

## Related {#related}

- [Live](/live): the stream, its tracks and its facts.
- [Hearing](/live-hearing): the other direction.
- [Two-way audio with the model](/two-way-audio): speaking a reply while the model is still writing it.
- [Live protocol reference](/live-protocol): `speak`, `cancel`, `spoken`, `hushed` and `played`, field by field.
