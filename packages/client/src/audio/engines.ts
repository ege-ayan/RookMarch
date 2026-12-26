import type { Position } from "@rookmarch/shared/movement/collision";

/** An engine that runs. `effort` is 0 when idling and 1 at full speed. */
export type RunningEngine = { id: number; place: Position; effort: number };

/** Hertz, idling and at full speed. */
const PITCH = { idle: 46, full: 92 } as const;
const VOLUME = { idle: 0.2, full: 0.38 } as const;
/** The rumble of the exhaust and the tracks: noise with everything above this taken out, in hertz. */
const RUMBLE = { idle: 130, full: 260, volume: 0.9 } as const;
/** Up to this distance an engine is as loud as it gets. */
const NEAR_METRES = 5;
/** Seconds in which a sound follows a change. */
const SMOOTHNESS = 0.2;

type Voice = {
  tones: OscillatorNode[];
  noise: AudioBufferSourceNode;
  rumble: BiquadFilterNode;
  gain: GainNode;
  panner: PannerNode;
};

/** The engines of all tanks with a driver. Each rumbles on until it is no longer named. */
export class Engines {
  readonly #context: AudioContext;
  readonly #noise: AudioBuffer;
  readonly #output: AudioNode;
  readonly #voices = new Map<number, Voice>();

  constructor(context: AudioContext, noise: AudioBuffer, output: AudioNode) {
    this.#context = context;
    this.#noise = noise;
    this.#output = output;
  }

  /** Lets exactly these engines run. */
  run(engines: readonly RunningEngine[]): void {
    for (const engine of engines) {
      this.#tune(this.#voices.get(engine.id) ?? this.#start(engine.id), engine);
    }
    for (const [id, voice] of this.#voices) {
      if (!engines.some((engine) => engine.id === id)) {
        this.#stop(voice);
        this.#voices.delete(id);
      }
    }
  }

  #tune({ tones, rumble, gain, panner }: Voice, { place, effort }: RunningEngine): void {
    const now = this.#context.currentTime;
    const pitch = PITCH.idle + (PITCH.full - PITCH.idle) * effort;
    for (const [index, { frequency }] of tones.entries()) {
      // Slightly apart, so that they beat against each other like cylinders.
      frequency.setTargetAtTime(pitch * (1 + index * 0.51), now, SMOOTHNESS);
    }
    rumble.frequency.setTargetAtTime(RUMBLE.idle + (RUMBLE.full - RUMBLE.idle) * effort, now, SMOOTHNESS);
    gain.gain.setTargetAtTime(VOLUME.idle + (VOLUME.full - VOLUME.idle) * effort, now, SMOOTHNESS);
    panner.positionX.value = place[0];
    panner.positionY.value = place[1];
    panner.positionZ.value = place[2];
  }

  #start(id: number): Voice {
    const gain = new GainNode(this.#context, { gain: 0 });
    const panner = new PannerNode(this.#context, { refDistance: NEAR_METRES });
    gain.connect(panner).connect(this.#output);
    // Triangles are soft. Anything with sharp edges would buzz on a small speaker.
    const tones = [0, 1].map(() => new OscillatorNode(this.#context, { type: "triangle", frequency: PITCH.idle }));
    for (const tone of tones) {
      tone.connect(gain);
      tone.start();
    }
    const noise = new AudioBufferSourceNode(this.#context, { buffer: this.#noise, loop: true });
    const rumble = new BiquadFilterNode(this.#context, { type: "lowpass", frequency: RUMBLE.idle });
    noise
      .connect(rumble)
      .connect(new GainNode(this.#context, { gain: RUMBLE.volume }))
      .connect(gain);
    noise.start();
    const voice = { tones, noise, rumble, gain, panner };
    this.#voices.set(id, voice);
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
