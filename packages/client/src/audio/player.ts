import type { Crowd } from "./crowd.ts";
import type { Recorded } from "./recorded.ts";
import type { Recordings } from "./recordings.ts";
import type { Outlet } from "./space.ts";

/** No two shots and no two steps are quite the same: they differ in pitch by this share. */
const VARIED = 0.035;
/** An echo that another shot cuts short is gone within this time, in seconds. */
const CUT_SECONDS = 0.05;

export type Playing = { volume: number; rate?: number; delay?: number };

/** Plays what was recorded. */
export class Player {
  readonly #context: AudioContext;
  readonly #crowd: Crowd;
  readonly #recordings: Recordings;

  constructor(context: AudioContext, crowd: Crowd, recordings: Recordings) {
    this.#context = context;
    this.#crowd = crowd;
    this.#recordings = recordings;
  }

  /** Returns how to break it off, or null for what nobody would hear. */
  play(
    sound: Recorded,
    { node, loudness }: Pick<Outlet, "node" | "loudness">,
    { volume, rate = 1, delay = 0 }: Playing,
  ): (() => void) | null {
    const take = this.#crowd.hides(loudness * volume) ? null : this.#recordings.take(sound);
    if (take === null) {
      return null;
    }
    const playbackRate = rate * (1 + (Math.random() * 2 - 1) * VARIED);
    const source = new AudioBufferSourceNode(this.#context, { buffer: take.buffer, playbackRate });
    const gain = new GainNode(this.#context, { gain: volume });
    source.connect(gain).connect(node);
    this.#crowd.add(source, gain);
    source.start(this.#context.currentTime + delay, take.from);
    return () => {
      const { currentTime } = this.#context;
      gain.gain.setTargetAtTime(0, currentTime, CUT_SECONDS / 3);
      source.stop(currentTime + CUT_SECONDS);
    };
  }
}
