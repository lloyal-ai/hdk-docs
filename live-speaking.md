---
title: "Speaking"
description: "How a live stream speaks: the speech service and the voice it speaks in, an utterance sent piece by piece as it is made, hushing a voice that is talked over, what the view reports it has played, and reading a document aloud."
lede: "Answer out loud as you go: each piece of sound sent the moment it is made, stopped the moment someone talks over it, and known to the sample how much of it was heard."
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

A stream speaks through the harness's speech service. Every participant the harness speaks as has a track of its own, and an utterance is sent on it piece by piece, as the model makes it, so the person hears the first words while the rest is still being made.

## The speech service {#speech}

| Member | Is |
|---|---|
| `sampleRate` | The rate of every chunk it hands over, read from the loaded model |
| `speak(text, voice?)` | Chunks of mono samples in the order they are made, closing with how many there were. Utterances are made one at a time, in the order they were asked for. A listener that leaves stops the engine at its next chunk, and its leaving ends only once the engine has let go |

The speech model the templates bind is a pocket model on sherpa-onnx. It has no voice of its own: it reads a recording and speaks as that recording sounds, on every utterance, so the voice is an input and changing it loads nothing. Its bundle carries one; a harness names its own in place of it, and a caller gives `speak` another for a single utterance.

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

`stream.speak(text, options)` speaks as a participant, on its track, after whatever it is already to say:

| Option | Is |
|---|---|
| `participant` | Who says it: the harness's own voice, `agent`, unless it names another |
| `voice` | A recording in the store to speak in, for this utterance alone |
| `pauseAfterMs` | Silence left on the track after the words, part of the utterance's place on it, up to 60 s |

It answers once all of the utterance has been sent, with what was said and where it sits on its track (`spoken`: `requestId`, `track`, `startSample`, `endSample`, `text`). Ending the operation before then stops the utterance. One participant's utterances come in the order they were asked for; two participants can talk at once, each on its own track.

```ts label="TypeScript"
const said = yield* stream.speak("Here is what I found.", { pauseAfterMs: 300 });
// said.startSample and said.endSample place it on the agent's track
```

## Hush {#hush}

`stream.hush(participant)` stops everything a participant was saying or was to say. Once nothing more of it will be sent, the view is told (`hushed`) to drop what of its track it has not sounded, and `hush` returns then. Nothing trails after. A participant that has never spoken has nothing to hush. The research template's call hushes its voice the moment the person is heard talking over it, from the first `hearing` rather than the `heard` that ends the turn. [Two-way audio](/two-way-audio#cut-in) shows what a harness then keeps of what was said.

## What the view played {#played}

The view plays each track it is sent and reports how far it has sounded it, as `played`, in that track's samples: as each piece ends, and when a track is hushed. So a reply the person talked over is known to the sample. Its reports on the stream add the detail of its own side:

| Report | Says |
|---|---|
| `scheduled` | A piece was scheduled: where it starts on the track, how many samples, how soon it starts, and how much is queued ahead |
| `dropped` | What a hush dropped: how far the track had played and how much was dropped |
| `idle` | Nothing more is queued to play |
| `output` | The view's audio output opened or closed, with its rate and latencies |

**One limit.** `played` arrives as each piece of sound ends, which is too late to ask a voice for its next utterance in time. A harness that needs the next words ready reckons when the current ones will end from when it asked for them and how long they are; [Two-way audio](/two-way-audio#timing) states the reckoning and what it cannot know.

## Reading aloud {#read-aloud}

A stream of its own reads a document aloud. `useReadAloud` from `@lloyal-labs/ui` is the control's side of it, and `spokenOf` from `@lloyal-labs/ui/prose` turns markdown into what is read:

| `useReadAloud()` | Is |
|---|---|
| `enabled`, `available` | Whether the harness reads aloud here (undefined until it has answered), and whether it can be asked right now |
| `read(id, passages)` | Read these passages, in order, each with the silence it asks for after it, as `id` |
| `stop()` | Stop reading |
| `reading`, `phase`, `error` | What is being read, by the id its caller gave; where it stands; one sentence for the person when it failed |

`spokenOf(markdown, { omitLink?, cues? })` follows the document's structure: a passage for each heading, paragraph and item, with the silence that sets it apart from the next, longer after a heading and longest where a section ends. Words are said without their markup. What has no reading, code, a table, a figure or an equation, is pointed to where it stands, in the view's own words (`cues`). A link the view shows as something other than words, a citation chip, say, is left out with `omitLink`.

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
