import type { Crowd } from "./crowd.ts";
import type { Voice } from "./shot-voices.ts";
import type { Outlet } from "./space.ts";

/** A sound sets in this quickly. Anything sudden would click. */
const ATTACK_SECONDS = 0.003;
/** How long it takes until a cry is at its loudest, as a share of it. */
const CRY_SWELLS = 0.18;
/** How often a hoarse throat rattles, in hertz, and by how much of its pitch. */
const RATTLE = { hertz: 23, depth: 0.09 } as const;
/** The whistle of an officer: its pitch, and how the pea in it makes that waver, in hertz. */
const WHISTLE = { pitches: [2180, 2560], wavers: 31, depth: 95, volume: 0.09, breath: 0.1 } as const;

/** What a throat does: its pitches and the vowels that its mouth makes of them, in hertz, and how hoarse it is. */
export type Throat = {
  pitches: readonly number[];
  vowels: readonly number[];
  seconds: number;
  volume: number;
  rasp: number;
};

type Heard = Pick<Outlet, "node" | "loudness">;

/** Makes the sounds of which there is no recording: noise, tones, and throats. */
export class Synthesizer {
  readonly noise: AudioBuffer;
  readonly #context: AudioContext;
  readonly #crowd: Crowd;

  constructor(context: AudioContext, crowd: Crowd) {
    this.#context = context;
    this.#crowd = crowd;
    this.noise = whiteNoise(context);
  }

  hiss(outlet: Heard, voice: Voice): void {
    if (this.#crowd.hides(outlet.loudness * voice.volume)) {
      return;
    }
    const source = this.#breath();
    const filter = new BiquadFilterNode(this.#context, { type: "lowpass" });
    this.#glide(filter.frequency, voice);
    source.connect(filter);
    this.#play(source, filter, outlet, voice);
  }

  tone(outlet: Heard, voice: Voice): void {
    if (this.#crowd.hides(outlet.loudness * voice.volume)) {
      return;
    }
    const source = new OscillatorNode(this.#context);
    this.#glide(source.frequency, voice);
    this.#play(source, source, outlet, voice);
  }

  /** An officer blows a whistle. */
  whistle(outlet: Heard, seconds: number, delay = 0): void {
    const start = this.#context.currentTime + delay;
    const waver = new OscillatorNode(this.#context, { frequency: WHISTLE.wavers });
    const depth = new GainNode(this.#context, { gain: WHISTLE.depth });
    waver.connect(depth);
    for (const pitch of WHISTLE.pitches) {
      const source = new OscillatorNode(this.#context, { type: "triangle", frequency: pitch });
      depth.connect(source.frequency);
      this.#hold(source, source, outlet, { start, seconds, volume: WHISTLE.volume });
    }
    const band = new BiquadFilterNode(this.#context, { type: "bandpass", frequency: WHISTLE.pitches[1], Q: 1.5 });
    const breath = this.#breath();
    breath.connect(band);
    this.#hold(breath, band, outlet, { start, seconds, volume: WHISTLE.breath });
    waver.start(start);
    waver.stop(start + seconds);
  }

  /** A buzz and some breath, shaped by a mouth. */
  throat(outlet: Heard, { pitches, vowels, seconds, volume, rasp }: Throat, delay = 0): void {
    if (this.#crowd.hides(outlet.loudness * volume)) {
      return;
    }
    const start = this.#context.currentTime + delay;
    const end = start + seconds;
    const through = (parameter: AudioParam, values: readonly number[], factor = 1): void => {
      for (const [index, value] of values.entries()) {
        const at = start + (seconds * index) / Math.max(1, values.length - 1);
        parameter.linearRampToValueAtTime(value * factor, at);
      }
    };
    const buzz = new OscillatorNode(this.#context, { type: "sawtooth", frequency: pitches[0] ?? 80 });
    through(buzz.frequency, pitches);
    const rattle = new OscillatorNode(this.#context, { frequency: RATTLE.hertz });
    const depth = new GainNode(this.#context, { gain: (pitches[0] ?? 80) * RATTLE.depth });
    rattle.connect(depth).connect(buzz.frequency);
    const breath = this.#breath();
    const breathing = new GainNode(this.#context, { gain: rasp });
    breath.connect(breathing);
    const mouth = new GainNode(this.#context, { gain: 0 });
    // The two bands that make a vowel.
    for (const [factor, share] of [
      [1, 2.2],
      [2.7, 0.9],
    ] as const) {
      const band = new BiquadFilterNode(this.#context, { type: "bandpass", Q: 3.5, frequency: 400 * factor });
      through(band.frequency, vowels, factor);
      const loudness = new GainNode(this.#context, { gain: share });
      buzz.connect(band);
      breathing.connect(band);
      band.connect(loudness).connect(mouth);
    }
    mouth.gain.setValueAtTime(0, start);
    mouth.gain.linearRampToValueAtTime(volume, start + seconds * CRY_SWELLS);
    mouth.gain.linearRampToValueAtTime(volume * 0.7, start + seconds * 0.7);
    mouth.gain.linearRampToValueAtTime(0, end);
    mouth.connect(outlet.node);
    this.#crowd.add(buzz, mouth);
    for (const source of [buzz, rattle, breath]) {
      source.start(start);
      source.stop(end);
    }
  }

  #breath(): AudioBufferSourceNode {
    return new AudioBufferSourceNode(this.#context, { buffer: this.noise, loop: true });
  }

  #glide(frequency: AudioParam, { from, to, seconds, delay = 0 }: Voice): void {
    const start = this.#context.currentTime + delay;
    frequency.setValueAtTime(from, start);
    frequency.exponentialRampToValueAtTime(to, start + seconds);
  }

  /** Plays something that dies away. */
  #play(source: AudioScheduledSourceNode, last: AudioNode, { node }: Heard, voice: Voice): void {
    const { seconds, volume, delay = 0 } = voice;
    const start = this.#context.currentTime + delay;
    const gain = new GainNode(this.#context, { gain: 0 });
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + ATTACK_SECONDS);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    last.connect(gain).connect(node);
    this.#crowd.add(source, gain);
    source.start(start);
    source.stop(start + seconds);
  }

  /** Plays something that is as loud at its end as at its beginning. */
  #hold(
    source: AudioScheduledSourceNode,
    last: AudioNode,
    { node }: Heard,
    { start, seconds, volume }: Readonly<Record<"start" | "seconds" | "volume", number>>,
  ): void {
    const gain = new GainNode(this.#context, { gain: 0 });
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.03);
    gain.gain.setValueAtTime(volume, start + seconds - 0.06);
    gain.gain.linearRampToValueAtTime(0, start + seconds);
    last.connect(gain).connect(node);
    this.#crowd.add(source, gain);
    source.start(start);
    source.stop(start + seconds);
  }
}

function whiteNoise(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  buffer.copyToChannel(
    Float32Array.from({ length: context.sampleRate }, () => Math.random() * 2 - 1),
    0,
  );
  return buffer;
}
