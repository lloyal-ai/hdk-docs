---
title: "Live"
description: "A live stream carries tracks, participants, positions on each track, a shared clock and one record of facts, for audio, screen, camera and future sensors alike. How a harness and a view meet one, and what it leaves behind."
lede: "`live://` carries tracks, participants, positions on each track, a shared clock and one record of facts. Audio, screen, camera and future sensors travel on the same stream."
---

<!--
Checked against source, 2026-12-20 (hdk 0616622: live 0.1.0, binding 0.6.0, ui 0.5.0, rig 8.2.0):
  lloyal-sdk  packages/live/README.md               the stream as a harness and a view meet it
  lloyal-sdk  packages/live/src/commands.ts         useLiveCommands, LiveCommandsOptions (wire, retain, models, listeners, join, bias, transcript)
  lloyal-sdk  packages/live/src/stream.ts           LiveStream (address, retained, tracks, facts, speak, hush, close), LiveFact
  lloyal-sdk  packages/live/src/listening.ts        Listener
  lloyal-sdk  packages/live/src/recording.ts        retained tracks stored as WAVs; four hours a stream
  lloyal-sdk  packages/live/src/trace-types.ts      stream:* trace events
  lloyal-sdk  packages/binding/src/live.ts          liveAddress, liveSocketPath, LiveCommand, LiveEvent, LiveCapabilities, tracks and their facts
  lloyal-sdk  packages/ui/src/listening.tsx         useListening, Listening, Caption
  lloyal-sdk  packages/agents/src/trace-types.ts    TraceVocabulary; emit.ts writeTrace, TraceBody
-->

It's what supports [two-way audio with the model](/two-way-audio) today. A view, the app's window on desktop or a page on the web, opens a stream and sends the person's microphone on it. The harness hears what is said while it is being said, transcribed by the models it has bound, and speaks back through its speech model, each piece of sound sent the moment it is made. The research template's call is built on one; so is reading a brief aloud.

## What becomes possible {#what-becomes-possible}

- **Listen while it speaks.** The person's track is heard the whole time the harness talks: `hearing` says what is being said as it is said, `heard` says it once it is over. [Hearing](/live-hearing)
- **Know when someone has finished.** With a turn detector bound, a pause is weighed by what came before it, so someone who stops to think is not cut off. [Hearing](/live-hearing#turns)
- **Stop when interrupted.** `hush` stops everything a voice was saying or about to say, and the view drops what it had not yet played. [Speaking](/live-speaking#hush)
- **Know what the person actually heard.** The view reports how far it has played each of the harness's tracks, to the sample. [Speaking](/live-speaking#played)
- **Several voices, one clock.** The harness speaks as any participant it names, each on a track of its own, and every track says when it started on the engine's clock, so what was said and what was heard line up.
- **Words typed on the call.** What the person types is heard on their track as if they had said it, with what they attached that the host admits.
- **Keep a call.** Each track is stored as a WAV in the run's content store when the stream closes, and the stream's every step is in the session trace.

## A stream and its address {#a-stream}

A stream has one address, `live://` and an id the engine mints. The command wire only describes, opens and closes streams; everything addressed to an open stream, samples and control alike, travels on that stream's own channel, so sound never waits behind a command.

| Command | Answered by |
|---|---|
| `live:describe` | `live:capabilities`: whether streams are offered, whether one may be kept, and the speech and transcription the harness has bound |
| `live:open` `{ requestId, retain? }` | `live:opened` with the stream's address, or `live:error` |
| `live:close` `{ stream }` | `live:closed` with the tracks kept, if any |

How the channel travels is the placement's:

| Placement | The stream's channel |
|---|---|
| Desktop | The shell hands the engine a port for each stream, beside its own channel to the view |
| Web | The view opens a socket for each stream, at `/live/<session>/<stream>` on the host; the two ids are ones only that view was told, so the path is what admits it |
| Terminal | There is no channel to carry, and a view asking what is live is told nothing is |

A stream runs in a task of its own, so a run being stopped never reaches it. It ends when it is closed, when its view goes away, or with the session; whatever it was speaking is let go and its channel closed before it is said to be closed.

## What a harness needs {#what-a-harness-needs}

The models a stream carries, bound in `harness.yml`. Each block's presence turns its part on:

```yaml
model:
  transcription:
    runner: sherpa
    id: parakeet-tdt-0.6b-v2-int8     # listens live; its speech detector is paired by itself
  transcription-turn-detection:
    id: smart-turn-v3.2               # when someone has finished, not only paused
  speech:
    id: pocket-tts-2026-10-int8       # the voice it answers with
```

The speech and live transcription engines run on `sherpa-onnx-node`, and turn detection on `onnxruntime-node`: optional peers of `@lloyal-labs/rig`, installed beside it. Which engine serves which model is on [Runtimes](/runtimes).

## In the harness {#in-the-harness}

`useLiveCommands` from `@lloyal-labs/live` is a command group: it describes, opens and closes streams, and is served beside the harness's own groups. `join` is what the harness does on each stream. It runs once for every stream that opens, is handed the stream, and ends with it, so whatever it started on a stream goes when the stream does.

```ts label="TypeScript"
import { each } from "effection";
import { useLiveCommands } from "@lloyal-labs/live";

const live = yield* useLiveCommands({
  wire,                      // what describes, opens and closes a stream is answered on it
  *join(stream) {
    // The record is held until it is read: reading it late loses nothing and holds up nothing.
    for (const fact of yield* each(stream.facts)) {
      if (fact.type === "heard") yield* stream.speak(`You said: ${fact.text}`);
      yield* each.next();
    }
  },
});
yield* serveCommands(commands, [brief, live /* , … */], serveDefaults({ wire, run }));
```

| Option | Is |
|---|---|
| `wire` | The harness's wire, where `live:*` events are answered |
| `join(stream)` | What the harness does on each stream, for as long as it is open |
| `retain` | `asked` keeps a stream whose view asks; `always` keeps every stream; absent keeps none |
| `models` | What the view calls each bound model: `{ speech?, transcription? }` |
| `listeners` | Listeners of the harness's own beside the transcriber; each hears every track the view sends at its rate, from its first sample |
| `bias`, `transcript` | The transcription policy: the words that matter, read when a track starts, and the app's correction of what was heard, applied before it is recorded or said. [Hearing](/live-hearing#steering) |

### The stream, as the harness holds it {#live-stream}

| Member | Is |
|---|---|
| `address` | Its `live://` address |
| `retained` | Whether it was opened to be kept when it closes |
| `tracks` | The tracks on it so far, by name, in the order they were announced: whose each is, its rate, and when it started by the engine's clock in milliseconds |
| `facts` | Its record as it happens, a subscription held for the harness until it takes it |
| `speak(text, { participant?, voice?, pauseAfterMs? })` | Speak as a participant, on its track, after whatever it is already to say. Answers what was said and where once it is said; ending the operation before then stops the utterance. [Speaking](/live-speaking) |
| `hush(participant?)` | Stop everything a participant was saying or was to say, and have the view drop what it has not sounded. [Speaking](/live-speaking#hush) |
| `close(reason?)` | End the stream; with a reason, the view is told it |

## Tracks and facts {#tracks-and-facts}

A stream carries tracks. A track is announced, with whose it is and its rate, before its first samples, and every frame and every fact about a track names it; the view's reports about its own side name none. A position on a track is a count of its samples from the moment it started, so two tracks are placed beside each other by their start times and nothing depends on a second clock. The view's microphone is one track; every participant the harness speaks as has a track of its own, named for it, `agent` for its own voice unless it names another.

The record is the stream's facts, in order:

| Fact | Says |
|---|---|
| `track` | A track joined: its name, whose it is, its rate |
| `end` | A track ended. A view ends a track of its own; the engine says so back once everything heard on it has been said |
| `hearing` | What is being said on a track, as far as it has been heard. Each one under an id replaces the last, until `heard` says the same stretch for good. [Hearing](/live-hearing) |
| `heard` | What was said on a track once it stopped, with how sure the turn detector was that the turn had ended, and, for words typed, what was handed over with them and what was refused |
| `spoken` | What a participant the harness speaks as said, and where on its track it sat |
| `hushed` | A participant the harness speaks as was hushed: nothing of what it was saying follows |
| `played` | How far the view has sounded one of the harness's tracks, in its samples |
| `view` | What the view reported about its own side: its phase, its microphone, a mute and who muted, its audio output, what it scheduled and dropped, and when it fell idle |

Every message is checked before it is acted on: a view's word that names an unknown verb or lacks what the verb needs is refused, and the [protocol reference](/live-protocol) lists each field.

**Words typed on the call.** A view's `write` puts words on its participant's own track, where the track has got to, and the stream hears them as if they had been said there: a `heard` on no stretch of sound. What was handed over with them reaches the harness as roots in the content store, each checked against the store first. A root the host does not hold is named in `refused`, so nothing downstream is handed something it cannot read.

## The view's side {#the-view}

`useListening` from `@lloyal-labs/ui` is the stream as a control sees it: one microphone, one stream and one set of captions, shared by every control on the page.

```tsx label="TypeScript"
import { useListening } from "@lloyal-labs/ui";
import workletUrl from "@lloyal-labs/ui/pcm-worklet?url&no-inline";

function CallButton() {
  const call = useListening({ workletUrl });
  const on = call.phase === "starting" || call.phase === "listening";
  return (
    <button disabled={!call.available} onClick={() => (on ? call.stop() : call.start())}>
      {on ? "End call" : "Call"}
    </button>
  );
}
```

| Member | Is |
|---|---|
| `enabled`, `available` | Whether the harness hears here at all (undefined until it has answered, so a control keeps its place), and whether it can be asked right now |
| `phase`, `error` | Where the stream stands, and one sentence for the person when something failed |
| `start()`, `stop()` | Open the microphone and listen; let it go. What was said stays, and what was being said is still finished |
| `captions` | What has been said on the call since it started, by everyone on it, in the order it began: who said it, the words, whether they are final, and what was handed over with them |
| `level`, `voiceLevel(track)` | How loud the microphone is, and how loud a voice the harness speaks as is sounding here, from 0 to 1 |
| `mute(muted, by?)`, `muted` | Mute where the sound is recorded: the microphone stays open and the track goes on as silence, so the harness hears that nothing was said and nothing said while muted is sent |
| `write(text, attachments?)` | Words typed on the call, heard on the person's track as if they had been said |

A view knows a live feature is there by asking: `live:describe` answers with the speech and transcription the harness bound, and a control is enabled only where they are.

## What a stream leaves behind {#the-record}

**Recordings.** With `retain`, each track of a kept stream is recorded as it passes and stored as a WAV in the run's content store when the stream closes: a view's track as the engine received it, a voice's as the engine sent it. `live:closed` names each kept track with its root. A stream records for at most four hours.

**The record.** A stream's messages, utterances, hushes and listening steps are written to the session trace under the stream's own scope, beside everything the harness's agents do:

| Event | Records |
|---|---|
| `stream:opened`, `stream:connected`, `stream:closed` | Its life |
| `stream:received`, `stream:sent`, `stream:refused` | Every message each way, and every one refused with why |
| `stream:utterance`, `stream:hush` | Each utterance asked for, its first sound sent and how it ended; each hush |
| `stream:speech`, `stream:reading`, `stream:weighed` | Where speech started and stopped, each reading of a stretch, and each turn the detector weighed |

A harness that does something of its own on a stream records it in the same trace. It declares its events into the one vocabulary, by extending `TraceVocabulary` from `@lloyal-labs/lloyal-agents`, and writes them with `writeTrace`; [Debug with traces](/traces) reads them like any other.

```ts label="TypeScript"
declare module "@lloyal-labs/lloyal-agents" {
  interface TraceVocabulary {
    "call:answered": { stream: string; ms: number };
  }
}
writeTrace(writer, parent, { type: "call:answered", stream: stream.address, ms });
```

## Related {#related}

- [Hearing](/live-hearing): live transcription, turns, and the words that matter.
- [Speaking](/live-speaking): the voice, interruption, and reading aloud.
- [Live protocol reference](/live-protocol): every message on a stream, field by field.
- [Two-way audio with the model](/two-way-audio): talking with the main model while it is still writing.
- [Runtimes](/runtimes): which engine runs each model a stream carries.
