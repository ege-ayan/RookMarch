import type { Position } from "@rookmarch/shared/movement/collision";
import { MathUtils } from "three";

import { Recorded } from "./recorded.ts";
import type { Recordings } from "./recordings.ts";
import type { Space } from "./space.ts";

/** What goes on sounding for as long as it runs. The siren is that of a dive bomber, and a blaze an aircraft on fire. */
export const EngineKind = { tank: 0, car: 1, fighter: 2, twin: 3, stuka: 4, siren: 5, fire: 6, blaze: 7 } as const;
export type EngineKind = (typeof EngineKind)[keyof typeof EngineKind];

/**
 * An engine that runs. No two have the same `name`. `effort` is 0 when idling and 1 at full speed, and
 * `pitch` multiplies how high it sounds: less than 1 for a heavy one. `loudness` is less than 1 for one that fails.
 */
export type RunningEngine = {
  name: string;
  kind: EngineKind;
  place: Position;
  effort: number;
  pitch: number;
  loudness?: number;
};

type Range = { idle: number; full: number };
/** One recording that goes round, and what becomes of it between idling and full speed. */
type Part = { sound: Recorded; volume: Range; rate: Range };
/** Up to `reach` metres it is as loud as it gets. */
type EngineSound = { parts: readonly Part[]; reach: number };

const SOUNDS: Readonly<Record<EngineKind, EngineSound>> = {
  [EngineKind.tank]: {
    parts: [
      { sound: Recorded.engineTank, volume: { idle: 0.5, full: 0.95 }, rate: { idle: 0.66, full: 1.05 } },
      { sound: Recorded.engineTracks, volume: { idle: 0, full: 0.75 }, rate: { idle: 0.7, full: 1.05 } },
    ],
    reach: 9,
  },
  [EngineKind.car]: {
    parts: [{ sound: Recorded.engineCar, volume: { idle: 0.4, full: 0.85 }, rate: { idle: 0.72, full: 1.3 } }],
    reach: 6,
  },
  [EngineKind.fighter]: plane(Recorded.engineFighter),
  [EngineKind.twin]: plane(Recorded.engineTwin),
  [EngineKind.stuka]: plane(Recorded.engineStuka),
  [EngineKind.siren]: {
    parts: [{ sound: Recorded.engineSiren, volume: { idle: 0, full: 0.7 }, rate: { idle: 0.55, full: 1.35 } }],
    reach: 40,
  },
  [EngineKind.fire]: {
    parts: [{ sound: Recorded.fire, volume: { idle: 0.4, full: 0.9 }, rate: { idle: 0.9, full: 1 } }],
    reach: 4,
  },
  [EngineKind.blaze]: {
    parts: [{ sound: Recorded.fire, volume: { idle: 0.8, full: 1.2 }, rate: { idle: 1, full: 1.25 } }],
    reach: 18,
  },
};

function plane(sound: Recorded): EngineSound {
  return {
    parts: [{ sound, volume: { idle: 0.6, full: 1.1 }, rate: { idle: 0.78, full: 1.2 } }],
    reach: 26,
  };
}

/** Seconds in which a sound follows a change. */
const SMOOTHNESS = 0.2;
/** The same for how loud an engine is that fails, or its coughing would be smoothed away. */
const COUGH_SMOOTHNESS = 0.03;
const PLACE_SMOOTHNESS = 0.02;
const METRES_PER_SECOND = 343;
/** What comes nearer sounds higher. Nothing moves faster than this, in metres per second. */
const FASTEST = 110;
/** Seconds between two looks at whether something stands in front of an engine. */
const LOOKS_SECONDS = 0.25;

type Voice = {
  parts: { part: Part; source: AudioBufferSourceNode; gain: GainNode }[];
  filter: BiquadFilterNode;
  strength: GainNode;
  panner: PannerNode;
  /** What both ears hear of it. */
  around: GainNode;
  /** How far it was, and when. */
  metres: number;
  heardAt: number;
  lookedAt: number;
};

/** The engines of all vehicles that are in use. Each goes on until it is no longer named. */
export class Engines {
  readonly #context: AudioContext;
  readonly #recordings: Recordings;
  readonly #space: Space;
  readonly #output: AudioNode;
  readonly #voices = new Map<string, Voice>();

  constructor(context: AudioContext, recordings: Recordings, { space, output }: { space: Space; output: AudioNode }) {
    this.#context = context;
    this.#recordings = recordings;
    this.#space = space;
    this.#output = output;
  }

  /** Lets exactly these engines run. */
  run(engines: readonly RunningEngine[]): void {
    for (const engine of engines) {
      const voice = this.#voices.get(engine.name) ?? this.#start(engine);
      if (voice !== null) {
        this.#tune(voice, engine);
      }
    }
    const names = new Set(engines.map(({ name }) => name));
    for (const [name, voice] of this.#voices) {
      if (!names.has(name)) {
        this.#stop(voice);
        this.#voices.delete(name);
      }
    }
  }

  #tune(voice: Voice, { kind, place, effort, pitch, loudness = 1 }: RunningEngine): void {
    const now = this.#context.currentTime;
    const metres = this.#space.metresTo(place);
    const seconds = now - voice.heardAt;
    const leaves = seconds > 0 ? MathUtils.clamp((metres - voice.metres) / seconds, -FASTEST, FASTEST) : 0;
    const shift = METRES_PER_SECOND / (METRES_PER_SECOND + leaves);
    if (seconds > 0) {
      Object.assign(voice, { metres, heardAt: now });
    }
    for (const { part, source, gain } of voice.parts) {
      const { idle, full } = part.rate;
      source.playbackRate.setTargetAtTime(MathUtils.lerp(idle, full, effort) * pitch * shift, now, SMOOTHNESS);
      const volume = MathUtils.lerp(part.volume.idle, part.volume.full, effort) * loudness;
      gain.gain.setTargetAtTime(volume, now, loudness < 1 ? COUGH_SMOOTHNESS : SMOOTHNESS);
    }
    if (now - voice.lookedAt > LOOKS_SECONDS) {
      voice.lookedAt = now;
      const { hertz, share } = this.#space.muffling(place);
      voice.filter.frequency.setTargetAtTime(hertz, now, SMOOTHNESS);
      voice.strength.gain.setTargetAtTime(share, now, SMOOTHNESS);
    }
    voice.around.gain.setTargetAtTime(this.#space.aroundHead(place, SOUNDS[kind].reach), now, PLACE_SMOOTHNESS);
    // Moved in jumps, a sound this near would crackle.
    voice.panner.positionX.setTargetAtTime(place[0], now, PLACE_SMOOTHNESS);
    voice.panner.positionY.setTargetAtTime(place[1], now, PLACE_SMOOTHNESS);
    voice.panner.positionZ.setTargetAtTime(place[2], now, PLACE_SMOOTHNESS);
  }

  /** Null until its recordings have come. */
  #start({ name, kind, place }: RunningEngine): Voice | null {
    const { parts, reach } = SOUNDS[kind];
    const [positionX, positionY, positionZ] = place;
    const takes = parts.flatMap((part) => {
      const take = this.#recordings.take(part.sound);
      return take === null ? [] : [{ part, buffer: take.buffer }];
    });
    if (takes.length < parts.length) {
      return null;
    }
    const filter = new BiquadFilterNode(this.#context, { type: "lowpass" });
    const strength = new GainNode(this.#context);
    const panner = new PannerNode(this.#context, { positionX, positionY, positionZ, refDistance: reach });
    const around = new GainNode(this.#context, { gain: 0 });
    filter.connect(strength).connect(panner).connect(this.#output);
    strength.connect(around).connect(this.#output);
    const voice: Voice = {
      parts: takes.map(({ part, buffer }) => {
        const gain = new GainNode(this.#context, { gain: 0 });
        const source = ringOf(this.#context, buffer);
        source.connect(gain).connect(filter);
        // No two vehicles of a kind may be at the same place of the recording.
        source.start(0, Math.random() * source.loopEnd);
        return { part, source, gain };
      }),
      ...{ filter, strength, panner, around },
      ...{ metres: this.#space.metresTo(place), heardAt: this.#context.currentTime, lookedAt: 0 },
    };
    this.#voices.set(name, voice);
    return voice;
  }

  #stop({ parts, panner, around }: Voice): void {
    const now = this.#context.currentTime;
    for (const { source, gain } of parts) {
      gain.gain.setTargetAtTime(0, now, SMOOTHNESS);
      source.stop(now + SMOOTHNESS * 6);
    }
    parts[0]?.source.addEventListener("ended", () => {
      panner.disconnect();
      around.disconnect();
    });
  }
}

/**
 * Lets a recording go round. Its beginning is there once more at its end, for `spare` seconds, so that the
 * silence that an MP3 file may begin with is never heard.
 */
export function ringOf(context: BaseAudioContext, buffer: AudioBuffer): AudioBufferSourceNode {
  const spare = 0.3;
  const loopStart = spare / 2;
  const loopEnd = loopStart + ringSeconds(buffer.duration, spare);
  return new AudioBufferSourceNode(context, { buffer, loop: true, loopStart, loopEnd });
}

/** Every ring was cut to whole seconds. */
function ringSeconds(duration: number, spare: number): number {
  return Math.floor(duration - spare + 0.1);
}
