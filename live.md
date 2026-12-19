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

It's what supports [two-way audio with the model](/two-way-audio) today. Your app's window or web page opens a stream and sends the microphone on it. Your harness hears what is said while it is being said, and speaks back as it goes, every piece of sound sent the moment it is made. The research template's call runs on one, and so does its Listen button.

## What you get {#what-you-get}

- **It listens while it talks.** The person is heard the whole time, even mid-reply: words as they speak them, and the final words once they finish. [Hearing](/live-hearing)
- **It knows when you have finished.** A turn detector tells a pause for thought from the end of a sentence, so nobody gets cut off. [Hearing](/live-hearing#turns)
- **It stops when interrupted.** One call silences a voice and everything queued behind it. [Speaking](/live-speaking#hush)
- **You know what was actually played.** The view reports how far it got through each reply, to the sample. [Speaking](/live-speaking#played)
- **Several voices on one timeline.** Speak as any number of participants, each on its own track, all lined up with what the person said.
- **Typing counts as talking.** Words typed on the call are heard as if they had been said, with any files attached.
- **Keep a recording.** Every voice on the call is saved as a WAV when it ends, and every step is in the session trace.

## A stream and its address {#a-stream}

Every stream has an address, `live://` and an id. Your harness's command wire only opens and closes streams; once a stream is open, its sound and its messages travel on a channel of their own, so audio never waits behind a command.

| Command | Answered by |
|---|---|
| `live:describe` | `live:capabilities`: whether streams are offered, whether one may be kept, and the speech and transcription the harness has bound |
| `live:open` `{ requestId, retain? }` | `live:opened` with the stream's address, or `live:error` |
| `live:close` `{ stream }` | `live:closed` with the tracks kept, if any |

Where your app runs decides how that channel travels:

| Placement | The stream's channel |
|---|---|
| Desktop | The shell hands the engine a port for each stream, beside its own channel to the view |
| Web | The page opens a socket for each stream, at `/live/<session>/<stream>`, a path unique to that visitor's session, which is what keeps other visitors out |
| Terminal | Streams aren't carried: the terminal app has no channel to carry one |

A stream lives on its own, so stopping a research run never cuts a call. It ends when it is closed, when its window or page goes away, or with the session, and anything still being spoken stops first.

## What a harness needs {#what-a-harness-needs}

Three models in `harness.yml`, one for each part. Leave one out and that part is off:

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

`useLiveCommands` from `@lloyal-labs/live` adds live streams to your harness, served beside its other commands. Give it a `join` function: it runs for each stream that opens, with the stream in hand, and anything it starts is cleaned up when the stream ends.

```ts label="TypeScript"
import { each } from "effection";
import { useLiveCommands } from "@lloyal-labs/live";

const live = yield* useLiveCommands({
  wire,                      // your harness's command wire
  *join(stream) {
    // Everything that happens on the stream, in order. Nothing is lost if you read it late.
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
| `wire` | Your harness's command wire |
| `join(stream)` | What your harness does on each stream, for as long as it is open |
| `retain` | Keep recordings: `asked` when the view asks, `always` for every stream, or leave it out for none |
| `models` | The names the view shows for your voice and transcription models |
| `listeners` | Anything else that should hear the person, beside the transcriber: a sound detector, say |
| `bias`, `transcript` | The words that matter to your app, and how to correct what was heard. [Hearing](/live-hearing#steering) |

### The stream {#live-stream}

| Member | Is |
|---|---|
| `address` | Its `live://` address |
| `retained` | Whether it will be recorded |
| `tracks` | Every track so far: whose it is, its rate, and when it started |
| `facts` | Everything that happens on it, in order: what was heard, what was said, what was played |
| `speak(text, { participant?, voice?, pauseAfterMs? })` | Say something. Returns once the words are sent, with where they sit on the track. [Speaking](/live-speaking) |
| `hush(participant?)` | Stop a voice at once, along with anything queued behind it. [Speaking](/live-speaking#hush) |
| `close(reason?)` | End the stream, telling the view why if you give a reason |

## Tracks and facts {#tracks-and-facts}

The person's microphone is one track, and each voice your harness speaks in is another, `agent` unless you name more. Everything sent on a track names the track. Positions are counted in samples from the track's start, so the person's words and the agent's line up on one timeline.

`stream.facts` tells you everything that happens, in order:

| Fact | Says |
|---|---|
| `track` | A track started: whose it is, and its rate |
| `end` | A track ended, and everything heard on it has been reported |
| `hearing` | What the person is saying, so far. Each one replaces the last, until `heard`. [Hearing](/live-hearing) |
| `heard` | What the person said, once they finished, with how sure the turn detector was, and any files they shared |
| `spoken` | What your harness said, and where on its track |
| `hushed` | A voice was stopped |
| `played` | How far the view has played a voice |
| `view` | What happened on the view's side: the microphone, muting, audio output and playback |

Every message from the view is checked before anything acts on it; the [protocol reference](/live-protocol) lists every field.

**Typing on the call.** Words the person types arrive as a `heard`, as if they had said them. Files they share come with it, checked against the content store first; anything the store doesn't have is listed in `refused`, so your harness is never handed a file it can't open.

## The view's side {#the-view}

`useListening` from `@lloyal-labs/ui` gives your page the call: one microphone, one stream and one set of captions, shared by every control that uses it.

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
| `enabled`, `available` | Whether calls are possible here at all, and whether one can start right now |
| `phase`, `error` | Where the call is up to, and a sentence for the person if something failed |
| `start()`, `stop()` | Start and end the call. Captions stay after it ends |
| `captions` | Everything said on the call by everyone, in order: who said it, the words, and whether they are final |
| `level`, `voiceLevel(track)` | How loud the microphone is, and how loud each voice is playing, from 0 to 1: for meters and animations |
| `mute(muted, by?)`, `muted` | Mute the person. Muting happens before any sound leaves the device, so nothing said while muted is ever sent |
| `write(text, attachments?)` | Type on the call: heard as if it had been said |

Controls switch themselves on only where your harness has bound the models a call needs.

## Recordings and the trace {#the-record}

**Recordings.** With `retain`, every voice on a call is saved as a WAV in your app's content store when the call ends, the person's as it arrived and the agent's as it was sent, up to four hours a call. `live:closed` lists them.

**The trace.** Every step of a call goes into the session trace, beside everything your agents do, so you can replay a call and see exactly what was heard, said and decided:

| Event | Records |
|---|---|
| `stream:opened`, `stream:connected`, `stream:closed` | The call starting and ending |
| `stream:received`, `stream:sent`, `stream:refused` | Every message each way, and why any was refused |
| `stream:utterance`, `stream:hush` | Each line spoken: when it was asked for, when its first sound went out, how it ended; and each interruption |
| `stream:speech`, `stream:reading`, `stream:weighed` | When the person started and stopped talking, each transcription, and each turn-end decision |

Record your own events in the same trace: declare them by extending `TraceVocabulary` from `@lloyal-labs/lloyal-agents`, and write them with `writeTrace`. [Debug with traces](/traces) shows them like any other.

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
