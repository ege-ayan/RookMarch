import { Recorded } from "./recorded.ts";

/** Where each file is. Never written into the code itself, as the page may only fetch what the server sends. */
const FILES = import.meta.glob<string>("./recordings/*.mp3", {
  query: "?url&no-inline",
  import: "default",
  eager: true,
});

/** What goes round without an end is long and has no high tones, so half of the samples will do. */
const LOOPS: ReadonlySet<Recorded> = new Set([
  Recorded.battleAfar,
  Recorded.engineCar,
  Recorded.engineFighter,
  Recorded.engineSiren,
  Recorded.engineStuka,
  Recorded.engineTank,
  Recorded.engineTracks,
  Recorded.engineTwin,
  Recorded.fire,
  Recorded.wind,
  Recorded.windCold,
]);
const LOOP_SAMPLE_RATE = 24_000;
/** An MP3 file begins with a moment of silence, which some browsers leave in. It ends with the first sample over this. */
const SILENT = 0.004;

/** One recording of a sound, and the second at which it sets in. */
export type Take = { buffer: AudioBuffer; from: number };

/** The files of every sound. Each has a few takes, or one. */
export function filesOf(sound: Recorded): string[] {
  return Object.entries(FILES)
    .filter(([path]) => path.split("/").at(-1)?.split(".")[0] === sound)
    .map(([, url]) => url);
}

/** All recordings. Until they have come, everything that needs one is silent. */
export class Recordings {
  readonly #context: BaseAudioContext;
  readonly #takes = new Map<Recorded, Take[]>();
  /** Which take of a sound was heard last. */
  readonly #last = new Map<Recorded, number>();
  #isAsked = false;

  constructor(context: BaseAudioContext) {
    this.#context = context;
  }

  /** Fetches them, once. One that does not come is missed, and nothing else. */
  async load(): Promise<void> {
    if (this.#isAsked) {
      return;
    }
    this.#isAsked = true;
    await Promise.allSettled(
      Object.values(Recorded).flatMap((sound) => {
        const takes: Take[] = [];
        this.#takes.set(sound, takes);
        return filesOf(sound).map(async (url) => {
          takes.push(await this.#fetch(url, LOOPS.has(sound)));
        });
      }),
    );
  }

  /** One of the takes, and not the one that was heard last. Null while there is none. */
  take(sound: Recorded): Take | null {
    const takes = this.#takes.get(sound) ?? [];
    const last = this.#last.get(sound) ?? 0;
    const next = (last + 1 + Math.floor(Math.random() * Math.max(1, takes.length - 1))) % Math.max(1, takes.length);
    this.#last.set(sound, next);
    return takes[next] ?? null;
  }

  async #fetch(url: string, isLoop: boolean): Promise<Take> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`No sound at ${url}`);
    }
    const bytes = await response.arrayBuffer();
    const context = isLoop ? new OfflineAudioContext(1, 1, LOOP_SAMPLE_RATE) : this.#context;
    const buffer = await context.decodeAudioData(bytes);
    return { buffer, from: isLoop ? 0 : silenceBefore(buffer) };
  }
}

function silenceBefore(buffer: AudioBuffer): number {
  const index = buffer.getChannelData(0).findIndex((sample) => Math.abs(sample) > SILENT);
  return Math.max(0, index) / buffer.sampleRate;
}
