import { Fixed, RATE } from "./signal.ts";

/** Left and right. */
export type Stereo = readonly [Float64Array, Float64Array];

/** A place that gives sound back. */
type Walls = {
  /** Metres of air between them, as samples. No two have a common divisor, or it would ring. */
  paths: readonly number[];
  /** After so many seconds hardly anything is left of a sound. */
  fading: number;
  /** They swallow what is higher than this, in hertz. */
  damping: number;
};
const HALL: Walls = { paths: [1557, 1867, 2203, 2539, 2903, 3253, 3607, 3967], fading: 2.6, damping: 4200 };
/** Where a band plays: small and hard. */
const ROOM: Walls = { paths: [389, 467, 563, 661, 773, 887, 997, 1103], fading: 0.75, damping: 6500 };

/** By how much a full blow of the kick drum pushes others aside, and for how many seconds. */
const DUCKING = { share: 0.36, seconds: 0.085 } as const;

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
  /** What makes way for the kick drum. */
  readonly #ducked: Stereo;
  readonly #toHall: Stereo;
  readonly #toRoom: Stereo;
  readonly #ducking: Float64Array;

  constructor(seconds: number) {
    this.#length = Math.round(seconds * RATE);
    this.#dry = silence(this.#length);
    this.#ducked = silence(this.#length);
    this.#toHall = silence(this.#length);
    this.#toRoom = silence(this.#length);
    this.#ducking = new Float64Array(this.#length);
  }

  /** Puts a sound on the stage. `pan` goes from -1 to 1. `hall` and `room` tell how much of it they give back. */
  add(sound: Float64Array, at: number, { gain, pan, hall, room = 0, isDucked = false }: Placed): void {
    const start = Math.round(at * RATE) + this.#length;
    const angle = ((pan + 1) * Math.PI) / 4;
    const shares = [Math.cos(angle) * gain, Math.sin(angle) * gain] as const;
    for (const side of [0, 1] as const) {
      const dry = isDucked ? this.#ducked[side] : this.#dry[side];
      const [toHall, toRoom, share] = [this.#toHall[side], this.#toRoom[side], shares[side]];
      for (const [index, sample] of sound.entries()) {
        const place = (start + index) % this.#length;
        dry[place] = (dry[place] ?? 0) + sample * share;
        toHall[place] = (toHall[place] ?? 0) + sample * share * hall;
        toRoom[place] = (toRoom[place] ?? 0) + sample * share * room;
      }
    }
  }

  duck(at: number, force: number): void {
    const start = Math.round(at * RATE);
    for (let index = 0; index < DUCKING.seconds * 4 * RATE; index += 1) {
      const place = (start + index) % this.#length;
      const share = force * DUCKING.share * Math.exp(-index / RATE / DUCKING.seconds);
      this.#ducking[place] = Math.max(this.#ducking[place] ?? 0, share);
    }
  }

  /** The piece as it is heard from the best seat. */
  record(): Stereo {
    const echoes = [within(HALL, this.#toHall, this.#length), within(ROOM, this.#toRoom, this.#length)] as const;
    const mix = silence(this.#length);
    for (const side of [0, 1] as const) {
      const [out, dry, ducked, hall, room] = [
        mix[side],
        this.#dry[side],
        this.#ducked[side],
        echoes[0][side],
        echoes[1][side],
      ];
      for (let index = 0; index < this.#length; index += 1) {
        const steady = (dry[index] ?? 0) + (hall[index] ?? 0) + (room[index] ?? 0);
        out[index] = steady + (ducked[index] ?? 0) * (1 - (this.#ducking[index] ?? 0));
      }
    }
    return levelled(mix, this.#length);
  }
}

type Placed = { gain: number; pan: number; hall: number; room?: number; isDucked?: boolean };

function silence(length: number): Stereo {
  return [new Float64Array(length), new Float64Array(length)];
}

/** Eight echoes that feed each other. It is played twice, as the end of the piece still hangs in the air at its start. */
function within({ paths, fading, damping }: Walls, sent: Stereo, length: number): Stereo {
  const lines = paths.map((path) => ({
    line: new Float64Array(path),
    damper: new Fixed(damping, 0.6),
    keep: 10 ** ((-3 * path) / (RATE * fading)),
    heard: 0,
  }));
  const echo = silence(length);
  for (let time = 0; time < length * 2; time += 1) {
    const index = time % length;
    let spread = 0;
    for (const path of lines) {
      path.heard = path.damper.low(path.line[time % path.line.length] ?? 0) * path.keep;
      spread += path.heard / 4;
    }
    const sides = [0, 0] as [number, number];
    for (const [number, { line, heard }] of lines.entries()) {
      const side = number % 2 === 0 ? 0 : 1;
      line[time % line.length] = (sent[side][index] ?? 0) + heard - spread;
      sides[side] += heard;
    }
    echo[0][index] = sides[0] * 0.42;
    echo[1][index] = sides[1] * 0.42;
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
  const filter = new Fixed(28);
  // The first time only gets the filter going.
  for (const sample of side) {
    filter.high(sample);
  }
  for (const [index, sample] of side.entries()) {
    side[index] = filter.high(sample);
  }
}
