import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";

import { Engines, type RunningEngine } from "./engines.ts";
import { mixer } from "./mixer.ts";

const METRES_PER_SECOND = 343;
/** Up to this distance a sound is as loud as it gets. */
const NEAR_METRES = 6;

/** A short burst of noise or a tone. Frequencies are in hertz and glide from the first to the second. */
type Voice = { from: number; to: number; seconds: number; volume: number; delay?: number };

/** What a shot sounds like: the crack and hiss of it, and the thump beneath. */
const SHOTS: Readonly<Record<Weapon, { hiss: Voice; tone: Voice }>> = {
  [Weapon.rifle]: {
    hiss: { from: 5200, to: 260, seconds: 0.32, volume: 0.9 },
    tone: { from: 150, to: 38, seconds: 0.16, volume: 0.8 },
  },
  [Weapon.submachineGun]: {
    hiss: { from: 2900, to: 420, seconds: 0.12, volume: 0.55 },
    tone: { from: 175, to: 70, seconds: 0.08, volume: 0.6 },
  },
  [Weapon.lightMachineGun]: {
    hiss: { from: 4400, to: 240, seconds: 0.22, volume: 0.75 },
    tone: { from: 128, to: 40, seconds: 0.13, volume: 0.8 },
  },
  [Weapon.launcher]: {
    hiss: { from: 1800, to: 420, seconds: 0.7, volume: 0.9 },
    tone: { from: 95, to: 45, seconds: 0.3, volume: 0.6 },
  },
  [Weapon.machineGun]: {
    hiss: { from: 3900, to: 300, seconds: 0.16, volume: 0.65 },
    tone: { from: 130, to: 48, seconds: 0.1, volume: 0.7 },
  },
  [Weapon.cannon]: {
    hiss: { from: 2600, to: 90, seconds: 1, volume: 1.2 },
    tone: { from: 88, to: 24, seconds: 0.6, volume: 1.4 },
  },
  [Weapon.wingGuns]: {
    hiss: { from: 3600, to: 420, seconds: 0.1, volume: 0.45 },
    tone: { from: 118, to: 52, seconds: 0.08, volume: 0.5 },
  },
  /** Only the clank of letting go. */
  [Weapon.bomb]: {
    hiss: { from: 1300, to: 380, seconds: 0.12, volume: 0.4 },
    tone: { from: 210, to: 85, seconds: 0.14, volume: 0.35 },
  },
  [Weapon.flak]: {
    hiss: { from: 3300, to: 180, seconds: 0.24, volume: 0.8 },
    tone: { from: 135, to: 36, seconds: 0.17, volume: 0.9 },
  },
  /** Only the sleeve. */
  [Weapon.grenade]: {
    hiss: { from: 900, to: 2200, seconds: 0.16, volume: 0.22 },
    tone: { from: 120, to: 80, seconds: 0.05, volume: 0.06 },
  },
};

/** The game's sounds, made by the browser itself until there are recordings. Silent until `start`. */
export class Sounds {
  readonly #context = new AudioContext();
  readonly #noise = whiteNoise(this.#context);
  readonly #output = mixer(this.#context);
  readonly #engines = new Engines(this.#context, this.#noise, this.#output);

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

  /** `place` is null for what the player fires themselves. */
  shot(weapon: Weapon, place: Position | null, metres: number): void {
    const output = this.#outputAt(place);
    const delay = metres / METRES_PER_SECOND;
    const { hiss, tone } = SHOTS[weapon];
    this.#hiss(output, { ...hiss, delay });
    this.#tone(output, { ...tone, delay });
  }

  explosion(place: Position, metres: number): void {
    const output = this.#outputAt(place, NEAR_METRES * 3);
    const delay = metres / METRES_PER_SECOND;
    this.#hiss(output, { from: 1900, to: 60, seconds: 1.3, volume: 1.4, delay });
    this.#tone(output, { from: 70, to: 22, seconds: 0.8, volume: 1.4, delay });
  }

  /** Walls come down. */
  collapse(place: Position, metres: number): void {
    const output = this.#outputAt(place, NEAR_METRES * 3);
    const delay = metres / METRES_PER_SECOND + 0.25;
    this.#hiss(output, { from: 700, to: 90, seconds: 2.2, volume: 0.9, delay });
    this.#tone(output, { from: 52, to: 24, seconds: 1.6, volume: 0.8, delay });
  }

  /** A shell bursts in the air. */
  airBurst(place: Position, metres: number): void {
    const voice = { from: 1500, to: 110, seconds: 0.4, volume: 0.6, delay: metres / METRES_PER_SECOND };
    this.#hiss(this.#outputAt(place, NEAR_METRES * 4), voice);
  }

  /** Something bounces off armour. */
  ricochet(place: Position): void {
    this.#tone(this.#outputAt(place), { from: 2900, to: 1300, seconds: 0.16, volume: 0.22 });
  }

  /** Lets exactly these engines run. */
  engines(engines: readonly RunningEngine[]): void {
    this.#engines.run(engines);
  }

  impact(place: Position): void {
    this.#hiss(this.#outputAt(place), { from: 2600, to: 700, seconds: 0.07, volume: 0.35 });
  }

  hit(isHeadshot: boolean): void {
    const pitch = isHeadshot ? 2300 : 1500;
    this.#tone(this.#output, { from: pitch, to: pitch * 0.8, seconds: 0.05, volume: 0.16 });
  }

  kill(): void {
    for (const [index, pitch] of [900, 620].entries()) {
      const voice = { from: pitch, to: pitch, seconds: 0.09, volume: 0.16, delay: index * 0.08 };
      this.#tone(this.#output, voice);
    }
  }

  hurt(): void {
    this.#tone(this.#output, { from: 190, to: 60, seconds: 0.14, volume: 0.5 });
  }

  reload(seconds: number): void {
    for (const delay of [0.1, seconds * 0.55, seconds - 0.18]) {
      this.#hiss(this.#output, { from: 3400, to: 1500, seconds: 0.05, volume: 0.22, delay });
    }
  }

  async dispose(): Promise<void> {
    await this.#context.close();
  }

  #outputAt(place: Position | null, refDistance = NEAR_METRES): AudioNode {
    if (place === null) {
      return this.#output;
    }
    const [positionX, positionY, positionZ] = place;
    const panner = new PannerNode(this.#context, { positionX, positionY, positionZ, refDistance });
    panner.connect(this.#output);
    return panner;
  }

  #hiss(output: AudioNode, voice: Voice): void {
    const source = new AudioBufferSourceNode(this.#context, { buffer: this.#noise, loop: true });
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
