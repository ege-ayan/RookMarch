/** Samples per second of everything here. */
export const RATE = 44_100;

export type Random = () => number;

/** The same numbers from 0 to 1 every time, so that a piece always comes out the same. */
export function seeded(seed: number): Random {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

/** A saw wave without the harsh tones that a plain one gets at high pitches. */
export class Saw {
  #phase: number;

  constructor(phase: number) {
    this.#phase = phase;
  }

  next(hertz: number): number {
    const step = hertz / RATE;
    this.#phase = (this.#phase + step) % 1;
    return 2 * this.#phase - 1 - rounding(this.#phase, step);
  }
}

/** Takes the edge off where a saw wave jumps. */
function rounding(phase: number, step: number): number {
  if (phase < step) {
    const share = phase / step;
    return 2 * share - share ** 2 - 1;
  }
  if (phase > 1 - step) {
    const share = (phase - 1) / step;
    return share ** 2 + 2 * share + 1;
  }
  return 0;
}

type Bands = { low: number; band: number; high: number };

/** Splits a sound at a pitch, which may change with every sample. */
export class Filter {
  #first = 0;
  #second = 0;

  /** The higher `sharpness`, the more the pitch itself rings. */
  split(sample: number, hertz: number, sharpness: number): Bands {
    const slope = Math.tan((Math.PI * Math.min(hertz, RATE * 0.45)) / RATE);
    const damping = 1 / sharpness;
    const high = (sample - (damping + slope) * this.#first - this.#second) / (1 + slope * (slope + damping));
    const band = slope * high + this.#first;
    const low = slope * band + this.#second;
    this.#first = slope * high + band;
    this.#second = slope * band + low;
    return { low, band: band * damping, high };
  }
}

/** How a note swells and dies away, in seconds. It holds at `level` until `held` is over. */
export type Shape = { attack: number; decay: number; level: number; release: number };

export function loudnessAt(seconds: number, held: number, { attack, decay, level, release }: Shape): number {
  const until = Math.min(seconds, held);
  const reached = until < attack ? until / attack : level + (1 - level) * Math.exp(-(until - attack) / decay);
  return seconds <= held ? reached : reached * Math.exp((-4 * (seconds - held)) / release);
}

export function hertzOf(pitch: number): number {
  return 440 * 2 ** ((pitch - 69) / 12);
}

export function cents(amount: number): number {
  return 2 ** (amount / 1200);
}

/** A filter for one pitch, which is quicker than one that can be moved. */
export class Fixed {
  readonly #slope: number;
  readonly #damping: number;
  #first = 0;
  #second = 0;
  #low = 0;
  #band = 0;
  #high = 0;

  constructor(hertz: number, sharpness = 0.7, rate = RATE) {
    this.#slope = Math.tan((Math.PI * Math.min(hertz, rate * 0.45)) / rate);
    this.#damping = 1 / sharpness;
  }

  low(sample: number): number {
    this.#split(sample);
    return this.#low;
  }

  high(sample: number): number {
    this.#split(sample);
    return this.#high;
  }

  /** Makes what lies around the pitch louder by a share of itself, or softer by a negative one. */
  bell(sample: number, share: number): number {
    this.#split(sample);
    return sample + this.#band * this.#damping * share;
  }

  #split(sample: number): void {
    const slope = this.#slope;
    const drag = this.#damping + slope;
    this.#high = (sample - drag * this.#first - this.#second) / (1 + slope * drag);
    this.#band = slope * this.#high + this.#first;
    this.#low = slope * this.#band + this.#second;
    this.#first = slope * this.#high + this.#band;
    this.#second = slope * this.#band + this.#low;
  }
}
