import type { Cue } from "./programme.ts";
import { MARGIN_SECONDS, type Track } from "./tracks.ts";

/** How quickly one piece makes room for the next, and how quickly a change of volume is heard. */
const FADE_SECONDS = { track: 0.9, volume: 0.05 } as const;
/** After so many times of that, nothing is left. */
const FADES_UNTIL_SILENCE = 5;
/** That of the files. With more, they would only take up more memory. */
const SAMPLE_RATE = 44_100;
/** A piece takes some 25 MB once it is unpacked, so only the last ones are kept. */
const MOST_KEPT = 2;

type Playing = { track: Track; source: AudioBufferSourceNode; gain: GainNode };

/** Plays one piece after the other, for as long as the page is seen. Silent until the player clicks or types. */
export class Music {
  /** Browsers allow sound only after a click or a key press. */
  #context: AudioContext | null = null;
  #volume: number;
  #playing: Playing | null = null;
  /** The piece that is on its way. */
  #coming: Track | null = null;
  #cue: Cue | null = null;
  /** The newest last. */
  readonly #kept = new Map<Track, Promise<AudioBuffer>>();
  readonly #end = new AbortController();

  constructor(volume: number) {
    this.#volume = volume;
    const { signal } = this.#end;
    for (const gesture of ["pointerdown", "pointerup", "keydown"] as const) {
      window.addEventListener(gesture, this.#wake, { signal });
    }
    document.addEventListener(
      "visibilitychange",
      () => {
        void (document.hidden ? this.#context?.suspend() : this.#context?.resume());
      },
      { signal },
    );
  }

  /** For music that is made after the click that asked for it. */
  start(): void {
    this.#wake();
  }

  /** From 0 to 1. Without any volume nothing is even loaded. */
  setVolume(share: number): void {
    this.#volume = share;
    this.#follow(FADE_SECONDS.volume);
  }

  /** Lets exactly this be heard from now on. May be called as often as one likes. */
  play(cue: Cue | null): void {
    const isLouder = cue?.loudness !== this.#cue?.loudness;
    this.#cue = cue;
    if (this.#context === null) {
      return;
    }
    const track = this.#volume > 0 ? (cue?.track ?? null) : null;
    if (this.#playing !== null && this.#playing.track !== track) {
      this.#fade(this.#playing, this.#context);
      this.#playing = null;
    }
    if (track !== null && this.#playing === null && this.#coming !== track) {
      void this.#begin(track, this.#context);
    } else if (isLouder) {
      this.#follow(FADE_SECONDS.track);
    }
  }

  async dispose(): Promise<void> {
    this.#end.abort();
    this.#cue = null;
    await this.#context?.close();
  }

  readonly #wake = (): void => {
    this.#context ??= new AudioContext({ sampleRate: SAMPLE_RATE });
    void this.#context.resume();
  };

  async #begin(track: Track, context: AudioContext): Promise<void> {
    this.#coming = track;
    const buffer = await this.#load(track, context);
    if (this.#coming !== track) {
      return;
    }
    if (buffer === null) {
      // It stays on its way, or it would be asked for with every frame.
      return;
    }
    this.#coming = null;
    if (this.#cue?.track !== track || this.#volume === 0) {
      return;
    }
    const [loopStart, loopEnd] = [MARGIN_SECONDS, MARGIN_SECONDS + track.seconds];
    const source = new AudioBufferSourceNode(context, { buffer, loop: true, loopStart, loopEnd });
    const gain = new GainNode(context, { gain: 0 });
    source.connect(gain).connect(context.destination);
    source.start(0, loopStart + this.#cue.from);
    this.#playing = { track, source, gain };
    this.#follow(FADE_SECONDS.volume);
  }

  /** Null if it cannot be had. */
  async #load(track: Track, context: AudioContext): Promise<AudioBuffer | null> {
    const loading = this.#kept.get(track) ?? unpacked(track.url, context);
    this.#kept.delete(track);
    this.#kept.set(track, loading);
    for (const old of Array.from(this.#kept.keys()).slice(0, -MOST_KEPT)) {
      this.#kept.delete(old);
    }
    try {
      return await loading;
    } catch (error) {
      console.warn(error);
      this.#kept.delete(track);
      return null;
    }
  }

  /** Brings what is played to the loudness that it should have. */
  #follow(seconds: number): void {
    if (this.#playing !== null && this.#context !== null) {
      // Ears hear loudness by its square, roughly.
      const loudness = this.#volume ** 2 * (this.#cue?.loudness ?? 0);
      this.#playing.gain.gain.setTargetAtTime(loudness, this.#context.currentTime, seconds);
    }
  }

  #fade({ source, gain }: Playing, { currentTime }: AudioContext): void {
    gain.gain.setTargetAtTime(0, currentTime, FADE_SECONDS.track);
    source.stop(currentTime + FADE_SECONDS.track * FADES_UNTIL_SILENCE);
    source.onended = (): void => {
      gain.disconnect();
    };
  }
}

async function unpacked(url: string, context: AudioContext): Promise<AudioBuffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`The music at ${url} could not be loaded: ${response.status}.`);
  }
  return context.decodeAudioData(await response.arrayBuffer());
}
