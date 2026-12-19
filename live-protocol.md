---
title: "Live protocol reference"
description: "Every command and event that opens and closes a live stream, every message a view and the engine send on a stream's own channel, and every report a view makes, field by field, with the rules each is checked against."
lede: "Every message a live stream travels on, field by field. The wire opens and closes a stream; everything addressed to it travels on its own channel."
---

<!--
Checked against source, 2026-12-20 (hdk 0616622: binding 0.6.0, live 0.1.0):
  lloyal-sdk  packages/binding/src/live.ts          liveAddress, isLiveAddress, liveSocketPath, LiveHandOff, LiveCommand, LiveCapabilities,
                                                    LiveRetainedTrack, LiveEvent, LiveTrack, LiveAudio, LiveTrackEnd, LivePlayed, LiveWrite,
                                                    LiveStreamCommand and its verb rules, LiveHearing, LiveHeard, LiveStreamEvent
  lloyal-sdk  packages/binding/src/view.ts          LiveViewEvent, LiveViewReport, isLiveViewReport
  lloyal-sdk  packages/live/src/commands.ts         useLiveCommands: the host's handlers
  lloyal-sdk  packages/live/src/stream.ts           what the engine says and records
-->

The commands and events that open and close a stream travel on the harness's wire like any other. Everything addressed to an open stream travels on that stream's own channel: a port on desktop, a socket at `/live/<session>/<stream>` on the web. Serve them with `useLiveCommands` from `@lloyal-labs/live`; `useListening` from `@lloyal-labs/ui` sends them.

## Addresses {#addresses}

| Form | Is |
|---|---|
| `live://<id>` | A stream's address. The id is 1 to 128 of `A-Z a-z 0-9 _ -`, minted by the engine |
| `/live/<session>/<id>` | Where a stream's socket connects on a host that serves several sessions, after the host's own path |
| `{ t: 'live', stream }` | The frame a desktop shell posts to hand its engine one end of a stream's channel; the port travels with it |

## On the wire {#wire}

**Commands a view sends:**

| Command | Fields | Asks |
|---|---|---|
| `live:describe` | none | What this harness offers. Answered by `live:capabilities` |
| `live:open` | `requestId`, `retain?` | Open a stream. `retain` asks for its sound to be kept when it closes, and is refused unless the capabilities permit it. Answered by `live:opened` or `live:error` |
| `live:close` | `stream` | Close a stream. Answered by `live:closed` |

**Events the harness answers with:**

| Event | Fields | Says |
|---|---|---|
| `live:capabilities` | `capabilities` | What is offered, below |
| `live:opened` | `requestId`, `stream` | The stream is open at that address |
| `live:closed` | `stream`, `retained` | It closed, with each track kept, empty when none was. Why it closed, where someone gave a reason, is said on the stream itself |
| `live:error` | `requestId`, `message` | The open was refused |

**`capabilities`**, field by field:

| Field | Is |
|---|---|
| `enabled` | `false` where no stream can be carried; nothing else is said |
| `retain` | Whether a view may ask for a stream to be kept |
| `speech?` | Present when the harness can speak: `model`, `sampleRate`, and `voice`, whether a view may give `speak` a voice of its own |
| `transcription?` | Present when the harness can hear a view's track: `model`, `sampleRate`, the rate a view's track is sent at, and `bias`, how the reader's dictionary reaches it (`prompt`, `decode` or `none`) |

**A kept track** (`retained`): `track`, `participant`, `sampleRate`, `samples`, and `root`, the recording in the content store. A view's track is kept as the engine received it, a voice's as the engine sent it.

## On the stream: what a view sends {#view-sends}

Every message is checked against its verb before it is acted on; one that names no verb, or lacks what its verb needs, is refused and recorded as `stream:refused`.

| Message | Fields | Checked | Means |
|---|---|---|---|
| `track` | `track`, `participant`, `sampleRate` | names, a rate of at least 1 | A track of the view's, announced before its first samples |
| `audio` | `track`, `startSample`, `pcm` | a name, a count from 0, a `Float32Array` | Samples of a track, where they sit on it |
| `end` | `track` | a name | Nothing more is sent on that track |
| `write` | `track`, `text`, `attachments?` | a name, a string | Words typed on the call, heard on that track where it has got to, with roots handed over; the words may be empty when something was handed over |
| `played` | `track`, `sample` | a name, a count from 0 | How far the view has sounded one of the engine's tracks, said as it sounds and when a track is hushed |
| `speak` | `requestId`, `text`, `participant?`, `voice?`, `pauseAfterMs?` | a request id, words that are not blank, a pause from 0 to 60 000 ms | Speak as a participant, on its track. `voice` is refused unless the capabilities permit it |
| `cancel` | `requestId` | a request id | Stop an utterance the view asked for |
| `view` | `at`, `audioTime?`, `kind`, … | below | A report of the view's own side |

**`view` reports**, by `kind`, each with `at`, the view's wall clock, and `audioTime` where its audio device has a clock:

| Kind | Fields | Says |
|---|---|---|
| `phase` | `phase` (`starting`, `listening`, `idle`, `error`), `detail?` | Where the view's side stands |
| `microphone` | `state` (`opening`, `open`, `refused`, `lost`, `released`), `detail?` | The microphone's life |
| `mute` | `muted`, `by` | Muted or unmuted, and who did it |
| `output` | `state` (`opened`, `closed`), `sampleRate?`, `baseLatency?`, `outputLatency?` | The view's audio output |
| `scheduled` | `track`, `startSample`, `samples`, `startsIn`, `queuedAhead` | A piece of an engine track was scheduled to play |
| `dropped` | `track`, `playedTo`, `samples`, `queuedAhead` | What a hush dropped |
| `idle` | none | Nothing more is queued to play |

## On the stream: what the engine sends {#engine-sends}

| Message | Fields | Means |
|---|---|---|
| `track` | `track`, `participant`, `sampleRate` | A track of a participant the harness speaks as, announced before its first samples |
| `audio` | `track`, `startSample`, `pcm` | Samples of that track, sent as they are made |
| `spoken` | `requestId`, `track`, `startSample`, `endSample`, `text` | What was said and where it sat on its track |
| `cancelled` | `requestId` | An utterance was stopped before it was all said |
| `error` | `requestId`, `message` | An utterance failed |
| `hearing` | `id`, `track`, `startSample`, `endSample`, `text`, `language?` | What is being said on a track, as far as it has been heard. Each one under an `id` replaces the last |
| `heard` | as `hearing`, with `attachments?`, `refused?`, `ended?` | What was said, once it stopped, under the same `id`. `attachments` are the roots handed over with typed words that the host admitted, `refused` those it did not, and `ended` how likely the turn detector judged the turn to have ended, from 0 to 1, where one is bound |
| `end` | `track` | A view's track has ended and everything heard on it has been said |
| `hushed` | `track` | A participant the harness speaks as was hushed: the view drops what of the track it has not sounded |
| `closed` | `message` | Why the engine closed the stream, where it was given a reason: the last thing said on it |

## Related {#related}

- [Live](/live): what these messages are for.
- [Hearing](/live-hearing) and [Speaking](/live-speaking): what produces them.
- [Video protocol reference](/video-protocol): the same shape for composing a video.
