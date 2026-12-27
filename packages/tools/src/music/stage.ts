import { Filter, RATE } from "./signal.ts";

/** Left and right. */
export type Stereo = readonly [Float64Array, Float64Array];

/** Metres of air between the walls of the hall, as samples. No two have a common divisor, or it would ring. */
const PATHS = [1557, 1867, 2203, 2539, 2903, 3253, 3607, 3967] as const;
/** After so many seconds hardly anything is left of a sound. */
const FADING_SECONDS = 2.6;
/** Walls swallow what is higher than this, in hertz. */
const DAMPING_HERTZ = 4200;

/** Everything is brought to this loudness, as the root of its mean square. */
const LOUDNESS = 0.135;
const PEAK = 0.84;

/**
 * Where a piece is played. It has no beginning and no end: what still sounds after the last bar is heard in the
 * first, so that the piece can be repeated without a gap.
 */
export class Stage {
  readonly #length: number;
  readonly #dry: Stereo;
  readonly #sent: Stereo;

  constructor(seconds: number) {
    this.#length = Math.round(seconds * RATE);
    this.#dry = silence(this.#length);
    this.#sent = silence(this.#length);
  }

  /** Puts a sound on the stage. `pan` goes from -1 to 1, and `hall` tells how much of it the hall gives back. */
  add(sound: Float64Array, at: number, { gain, pan, hall }: { gain: number; pan: number; hall: number }): void {
    const start = Math.round(at * RATE) + this.#length;
    const angle = ((pan + 1) * Math.PI) / 4;
    const shares = [Math.cos(angle) * gain, Math.sin(angle) * gain] as const;
    for (const side of [0, 1] as const) {
      const [dry, sent, share] = [this.#dry[side], this.#sent[side], shares[side]];
      for (const [index, sample] of sound.entries()) {
        const place = (start + index) % this.#length;
        dry[place] = (dry[place] ?? 0) + sample * share;
        sent[place] = (sent[place] ?? 0) + sample * share * hall;
      }
    }
  }

  /** The piece as it is heard from the best seat. */
  record(): Stereo {
    const echo = inHall(this.#sent, this.#length);
    const mix = silence(this.#length);
    for (const side of [0, 1] as const) {
      const [out, dry, wet] = [mix[side], this.#dry[side], echo[side]];
      for (let index = 0; index < this.#length; index += 1) {
        out[index] = (dry[index] ?? 0) + (wet[index] ?? 0);
      }
    }
    return levelled(mix, this.#length);
  }
}

function silence(length: number): Stereo {
  return [new Float64Array(length), new Float64Array(length)];
}

/** Eight echoes that feed each other. It is played twice, as the end of the piece still hangs in the air at its start. */
function inHall(sent: Stereo, length: number): Stereo {
  const lines = PATHS.map((path) => new Float64Array(path));
  const dampers = PATHS.map(() => new Filter());
  const keeps = PATHS.map((path) => 10 ** ((-3 * path) / (RATE * FADING_SECONDS)));
  const echo = silence(length);
  for (let time = 0; time < length * 2; time += 1) {
    const index = time % length;
    const heard = lines.map((line, number) => {
      const back = line[time % line.length] ?? 0;
      return (dampers[number]?.split(back, DAMPING_HERTZ, 0.6).low ?? 0) * (keeps[number] ?? 0);
    });
    const spread = heard.reduce((sum, sample) => sum + sample, 0) / 4;
    for (const [number, line] of lines.entries()) {
      const input = sent[number % 2 === 0 ? 0 : 1][index] ?? 0;
      line[time % line.length] = input + (heard[number] ?? 0) - spread;
    }
    for (const side of [0, 1] as const) {
      echo[side][index] = heard.reduce((sum, sample, number) => sum + (number % 2 === side ? sample : 0), 0) * 0.42;
    }
  }
  return echo;
}

/** Brings a mix to the loudness of all others, and rounds off what is too loud for a speaker. */
function levelled(mix: Stereo, length: number): Stereo {
  for (const side of mix) {
    dropRumble(side);
  }
  const power = mix.reduce((sum, side) => sum + side.reduce((total, sample) => total + sample ** 2, 0), 0);
  const gain = LOUDNESS / Math.sqrt(power / (2 * length));
  let loudness = 1;
  for (let time = 0; time < length * 2; time += 1) {
    const index = time % length;
    const [left, right] = [(mix[0][index] ?? 0) * gain, (mix[1][index] ?? 0) * gain];
    const peak = Math.max(Math.abs(left), Math.abs(right));
    const allowed = peak > 0.55 ? (0.55 / peak) ** 0.6 : 1;
    // It gives way quickly and comes back slowly.
    loudness += (allowed - loudness) * (allowed < loudness ? 0.012 : 0.00006);
    if (time >= length) {
      mix[0][index] = PEAK * Math.tanh((left * loudness) / PEAK);
      mix[1][index] = PEAK * Math.tanh((right * loudness) / PEAK);
    }
  }
  return mix;
}

/** Takes away what is too low to be heard and only moves the speaker. */
function dropRumble(side: Float64Array): void {
  const filter = new Filter();
  // The first time only gets the filter going.
  for (const sample of side) {
    filter.split(sample, 28, 0.7);
  }
  for (const [index, sample] of side.entries()) {
    side[index] = filter.split(sample, 28, 0.7).high;
  }
}
