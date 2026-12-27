import type { Position } from "@rookmarch/shared/movement/collision";

/** What goes on sounding for as long as it runs. The siren is that of a dive bomber. */
export const EngineKind = { tank: 0, plane: 1, siren: 2 } as const;
export type EngineKind = (typeof EngineKind)[keyof typeof EngineKind];

/**
 * An engine that runs. No two have the same `name`. `effort` is 0 when idling and 1 at full speed, and
 * `pitch` multiplies how high it sounds: less than 1 for a heavy one.
 */
export type RunningEngine = { name: string; kind: EngineKind; place: Position; effort: number; pitch: number };

/**
 * What an engine sounds like when idling and at full speed. `pitch` is in hertz. `rumble` is noise with
 * everything above so many hertz taken out: the exhaust, and tracks or the wind. Up to `nearMetres` it is
 * as loud as it gets.
 */
type EngineSound = Record<"pitch" | "volume" | "rumble", { idle: number; full: number }> & { nearMetres: number };

const SOUNDS: Readonly<Record<EngineKind, EngineSound>> = {
  [EngineKind.tank]: {
    pitch: { idle: 46, full: 92 },
    volume: { idle: 0.2, full: 0.38 },
    rumble: { idle: 130, full: 260 },
    nearMetres: 5,
  },
  [EngineKind.plane]: {
    pitch: { idle: 64, full: 132 },
    volume: { idle: 0.2, full: 0.34 },
    rumble: { idle: 220, full: 520 },
    nearMetres: 22,
  },
  [EngineKind.siren]: {
    pitch: { idle: 210, full: 560 },
    volume: { idle: 0, full: 0.26 },
    rumble: { idle: 200, full: 700 },
    nearMetres: 34,
  },
};
const RUMBLE_VOLUME = 0.9;
/** Seconds in which a sound follows a change. */
const SMOOTHNESS = 0.2;
const PLACE_SMOOTHNESS = 0.02;

type Voice = {
  tones: OscillatorNode[];
  noise: AudioBufferSourceNode;
  rumble: BiquadFilterNode;
  gain: GainNode;
  panner: PannerNode;
};

/** The engines of all vehicles that are in use. Each rumbles on until it is no longer named. */
export class Engines {
  readonly #context: AudioContext;
  readonly #noise: AudioBuffer;
  readonly #output: AudioNode;
  readonly #voices = new Map<string, Voice>();

  constructor(context: AudioContext, noise: AudioBuffer, output: AudioNode) {
    this.#context = context;
    this.#noise = noise;
    this.#output = output;
  }

  /** Lets exactly these engines run. */
  run(engines: readonly RunningEngine[]): void {
    for (const engine of engines) {
      this.#tune(this.#voices.get(engine.name) ?? this.#start(engine), engine);
    }
    for (const [name, voice] of this.#voices) {
      if (!engines.some((engine) => engine.name === name)) {
        this.#stop(voice);
        this.#voices.delete(name);
      }
    }
  }

  #tune({ tones, rumble, gain, panner }: Voice, { kind, place, effort, pitch }: RunningEngine): void {
    const now = this.#context.currentTime;
    const sound = SOUNDS[kind];
    const at = ({ idle, full }: { idle: number; full: number }): number => idle + (full - idle) * effort;
    for (const [index, { frequency }] of tones.entries()) {
      // Slightly apart, so that they beat against each other like cylinders.
      frequency.setTargetAtTime(at(sound.pitch) * pitch * (1 + index * 0.51), now, SMOOTHNESS);
    }
    rumble.frequency.setTargetAtTime(at(sound.rumble), now, SMOOTHNESS);
    gain.gain.setTargetAtTime(at(sound.volume), now, SMOOTHNESS);
    // Moved in jumps, a sound this near would crackle.
    panner.positionX.setTargetAtTime(place[0], now, PLACE_SMOOTHNESS);
    panner.positionY.setTargetAtTime(place[1], now, PLACE_SMOOTHNESS);
    panner.positionZ.setTargetAtTime(place[2], now, PLACE_SMOOTHNESS);
  }

  #start({ name, kind, place: [positionX, positionY, positionZ] }: RunningEngine): Voice {
    const { pitch, rumble: cutoff, nearMetres } = SOUNDS[kind];
    const gain = new GainNode(this.#context, { gain: 0 });
    const panner = new PannerNode(this.#context, { positionX, positionY, positionZ, refDistance: nearMetres });
    gain.connect(panner).connect(this.#output);
    // Triangles are soft. Anything with sharp edges would buzz on a small speaker.
    const tones = [0, 1].map(() => new OscillatorNode(this.#context, { type: "triangle", frequency: pitch.idle }));
    for (const tone of tones) {
      tone.connect(gain);
      tone.start();
    }
    const noise = new AudioBufferSourceNode(this.#context, { buffer: this.#noise, loop: true });
    const rumble = new BiquadFilterNode(this.#context, { type: "lowpass", frequency: cutoff.idle });
    noise
      .connect(rumble)
      .connect(new GainNode(this.#context, { gain: RUMBLE_VOLUME }))
      .connect(gain);
    noise.start();
    const voice = { tones, noise, rumble, gain, panner };
    this.#voices.set(name, voice);
    return voice;
  }

  #stop({ tones, noise, gain }: Voice): void {
    const now = this.#context.currentTime;
    gain.gain.setTargetAtTime(0, now, SMOOTHNESS);
    for (const source of [...tones, noise]) {
      source.stop(now + SMOOTHNESS * 6);
    }
  }
}
