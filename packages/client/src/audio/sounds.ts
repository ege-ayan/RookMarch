import type { Position } from "@rookmarch/shared/movement/collision";

const METRES_PER_SECOND = 343;
/** Up to this distance a sound is as loud as it gets. */
const NEAR_METRES = 6;

/** A short burst of noise or a tone. Frequencies are in hertz and glide from the first to the second. */
type Voice = { from: number; to: number; seconds: number; volume: number; delay?: number };

/** The game's sounds, made by the browser itself until there are recordings. Silent until `start`. */
export class Sounds {
  readonly #context = new AudioContext();
  readonly #noise = whiteNoise(this.#context);

  /** Must follow a click or a key press, or the browser stays silent. */
  async start(): Promise<void> {
    await this.#context.resume();
  }

  /** Hears from there from now on. */
  listenFrom([x, y, z]: Position, yaw: number): void {
    const { listener } = this.#context;
    // Firefox knows only the older way to place a listener.
    if (typeof listener.positionX === "undefined") {
      return;
    }
    listener.positionX.value = x;
    listener.positionY.value = y;
    listener.positionZ.value = z;
    listener.forwardX.value = -Math.sin(yaw);
    listener.forwardZ.value = -Math.cos(yaw);
  }

  /** `place` is null for the player's own rifle. */
  shot(place: Position | null, metres: number): void {
    const output = this.#outputAt(place);
    const delay = metres / METRES_PER_SECOND;
    this.#hiss(output, { from: 5200, to: 260, seconds: 0.32, volume: 0.9, delay });
    this.#tone(output, { from: 150, to: 38, seconds: 0.16, volume: 0.8, delay });
  }

  impact(place: Position): void {
    this.#hiss(this.#outputAt(place), { from: 2600, to: 700, seconds: 0.07, volume: 0.35 });
  }

  hit(isHeadshot: boolean): void {
    const pitch = isHeadshot ? 2300 : 1500;
    this.#tone(this.#context.destination, { from: pitch, to: pitch * 0.8, seconds: 0.05, volume: 0.16 });
  }

  kill(): void {
    for (const [index, pitch] of [900, 620].entries()) {
      const voice = { from: pitch, to: pitch, seconds: 0.09, volume: 0.16, delay: index * 0.08 };
      this.#tone(this.#context.destination, voice);
    }
  }

  hurt(): void {
    this.#tone(this.#context.destination, { from: 190, to: 60, seconds: 0.14, volume: 0.5 });
  }

  reload(seconds: number): void {
    for (const delay of [0.1, seconds * 0.55, seconds - 0.18]) {
      this.#hiss(this.#context.destination, { from: 3400, to: 1500, seconds: 0.05, volume: 0.22, delay });
    }
  }

  async dispose(): Promise<void> {
    await this.#context.close();
  }

  #outputAt(place: Position | null): AudioNode {
    if (place === null) {
      return this.#context.destination;
    }
    const [positionX, positionY, positionZ] = place;
    const panner = new PannerNode(this.#context, { positionX, positionY, positionZ, refDistance: NEAR_METRES });
    panner.connect(this.#context.destination);
    return panner;
  }

  #hiss(output: AudioNode, voice: Voice): void {
    const source = new AudioBufferSourceNode(this.#context, { buffer: this.#noise });
    const filter = new BiquadFilterNode(this.#context, { type: "lowpass" });
    this.#glide(filter.frequency, voice);
    source.connect(filter);
    this.#play(source, filter, output, voice);
  }

  #tone(output: AudioNode, voice: Voice): void {
    const source = new OscillatorNode(this.#context);
    this.#glide(source.frequency, voice);
    this.#play(source, source, output, voice);
  }

  #glide(frequency: AudioParam, { from, to, seconds, delay = 0 }: Voice): void {
    const start = this.#context.currentTime + delay;
    frequency.setValueAtTime(from, start);
    frequency.exponentialRampToValueAtTime(to, start + seconds);
  }

  #play(source: AudioScheduledSourceNode, last: AudioNode, output: AudioNode, voice: Voice): void {
    const { seconds, volume, delay = 0 } = voice;
    const start = this.#context.currentTime + delay;
    const gain = new GainNode(this.#context, { gain: 0 });
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    last.connect(gain).connect(output);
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
