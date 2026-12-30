import { cents, Fixed, hertzOf, RATE, type Random } from "./signal.ts";

/** One stroke of the pick, in seconds from the start of its part. */
export type Stroke = {
  start: number;
  seconds: number;
  pitches: readonly number[];
  force: number;
  /** The hand lies on the strings, so that they thud instead of ringing. */
  isMuted?: boolean;
  /** So many half steps below its pitch the string is pulled up from. */
  bend?: number;
};

/** Plays a whole part in one go, as a new stroke cuts off what the strings and the amplifier still did. */
export type Player = (part: readonly Stroke[], random: Random) => Float64Array;

/** An amplifier makes tones that are too high for `RATE` and would come back as wrong ones, so it runs twice as fast. */
const FINE = RATE * 2;
const TAIL_SECONDS = 0.35;

type Strings = {
  /** How long an open string rings, in seconds. */
  ringing: number;
  /** From 0, which is a new string, to 1, which is wool. */
  dullness: number;
  /** Where the pick hits, as a share of the string. */
  pick: number;
  vibrato: { hertz: number; cents: number };
  /** Seconds from one string of a chord to the next. */
  strum: number;
  /** Whether a note goes on below the next one. */
  isLetRing: boolean;
};

/** A string as a loop: what was plucked runs around in it, and gets duller and softer with every round. */
class Wire {
  readonly #line = new Float64Array(8192);
  #place = 0;
  #before = 0;

  pluck(period: number, { pick, edge }: { pick: number; edge: number }, random: Random): void {
    const smooth = [new Fixed(edge, 0.7, FINE), new Fixed(edge * 1.3, 0.7, FINE)] as const;
    const length = Math.ceil(period) + 4;
    // It goes round twice, so that the loop begins without a jump.
    for (let index = 0; index < length * 2; index += 1) {
      const share = (index % period) / period;
      const pushed = (share < pick ? 1 - pick : -pick) + (random() - 0.5) * 0.5;
      this.#line[(this.#place + index) % this.#line.length] = smooth[1].low(smooth[0].low(pushed));
    }
    this.#place = (this.#place + length * 2) % this.#line.length;
    this.#before = 0;
  }

  next(period: number, dullness: number, keep: number): number {
    // The filter takes a while itself, which would make the string too low.
    const back = this.#place - (period - dullness / (1 - dullness)) + this.#line.length;
    const first = Math.floor(back);
    const heard = between(this.#line, first, back - first);
    this.#before = heard * (1 - dullness) + this.#before * dullness;
    this.#line[this.#place] = this.#before * keep;
    this.#place = (this.#place + 1) % this.#line.length;
    return heard;
  }
}

/** What lies between four samples of a loop. */
function between(line: Float64Array, first: number, share: number): number {
  const { length } = line;
  const [a, b] = [line[(first - 1 + length) % length] ?? 0, line[first % length] ?? 0];
  const [c, d] = [line[(first + 1) % length] ?? 0, line[(first + 2) % length] ?? 0];
  const [slope, turn] = [(c - a) / 2, a - 2.5 * b + 2 * c - d / 2];
  return b + share * (slope + share * (turn + share * ((d - a) / 2 + 1.5 * (b - c))));
}

/** The bare strings, and how loud they are meant to be at every moment. */
function strung(
  part: readonly Stroke[],
  strings: Strings,
  random: Random,
): { bare: Float64Array; force: Float64Array } {
  const end = Math.max(...part.map(({ start, seconds }) => start + seconds));
  const bare = new Float64Array(Math.ceil((end + TAIL_SECONDS) * FINE));
  const force = new Float64Array(bare.length);
  const tuning = cents((random() - 0.5) * 7);
  for (const [index, stroke] of part.entries()) {
    const next = strings.isLetRing ? undefined : part[index + 1]?.start;
    for (const [place, pitch] of stroke.pitches.entries()) {
      const late = stroke.isMuted === true ? 0 : place * strings.strum * (0.7 + random() * 0.6);
      sound(bare, { stroke, hertz: hertzOf(pitch) * tuning, late, next }, strings, random);
    }
    force.fill(stroke.force, Math.round(stroke.start * FINE));
  }
  return { bare, force };
}

type Sounding = { stroke: Stroke; hertz: number; late: number; next: number | undefined };

function sound(bare: Float64Array, { stroke, hertz, late, next }: Sounding, strings: Strings, random: Random): void {
  const { start, seconds, force, isMuted = false, bend = 0 } = stroke;
  const wire = new Wire();
  const dullness = isMuted ? 0.8 : Math.min(0.6, strings.dullness * (110 / hertz) ** 0.4);
  const ringing = isMuted ? 0.32 : strings.ringing;
  const pick = strings.pick * (0.85 + random() * 0.3);
  wire.pluck(FINE / (hertz * 2 ** (-bend / 12)), { pick, edge: isMuted ? 2600 : 2800 + force * 5200 }, random);
  const keep = 10 ** (-3 / (hertz * ringing));
  const from = Math.round((start + late) * FINE);
  // The next stroke takes the strings over within a few milliseconds.
  const until = Math.min(bare.length, next === undefined ? bare.length : Math.round((next + 0.003) * FINE));
  const pulse = strings.vibrato.hertz * (0.93 + random() * 0.14) * Math.PI * 2;
  for (let index = from; index < until; index += 1) {
    const since = (index - from) / FINE;
    const over = since + late - seconds;
    const fading = over > 0 ? Math.exp(-over / 0.018) : 1;
    if (fading < 0.0001) {
      break;
    }
    const swing = Math.min(1, Math.max(0, since - 0.18) / 0.35) * strings.vibrato.cents * Math.sin(since * pulse);
    const pulled = bend === 0 ? 0 : -100 * bend * (1 - Math.min(1, since / 0.13) ** 1.4);
    const period = FINE / (swing + pulled === 0 ? hertz : hertz * cents(swing + pulled));
    bare[index] = (bare[index] ?? 0) + wire.next(period, dullness, keep) * fading;
  }
}

type Voicing = {
  /** What is lower than this does not reach the amplifier, or it would only rumble. */
  tight: number;
  drive: readonly [first: number, second: number];
  /** How much of the middle is taken away, and how much bite is given. */
  scoop: number;
  bite: number;
  /** Above this the speaker is silent. */
  dark: number;
  loudness: number;
};

/** Two valves in a row, and a speaker in a wooden box. */
function amplified({ bare, force }: ReturnType<typeof strung>, voicing: Voicing, random: Random): Float64Array {
  const box = 0.95 + random() * 0.1;
  const made = (hertz: number, sharpness = 0.7): Fixed => new Fixed(hertz * box, sharpness, FINE);
  const [tight, nose, still, warm] = [made(voicing.tight), made(780, 0.6), made(35), made(7200)];
  const [floor, thump, middle, bite] = [made(78, 0.9), made(118, 1.1), made(480, 0.7), made(2500, 0.8)];
  const [first, second, third] = [made(voicing.dark, 0.95), made(voicing.dark * 1.1, 0.8), made(voicing.dark * 1.5)];
  const [drive, more] = voicing.drive;
  const out = new Float64Array(Math.floor(bare.length / 2));
  let loudness = 0;
  for (const [index, string] of bare.entries()) {
    const pushed = nose.bell(tight.high(string), 1.3);
    // It bends one way more than the other, as valves do.
    const warmed = warm.low(still.high(Math.tanh(pushed * drive + 0.22)));
    const torn = Math.tanh(warmed * more);
    const boxed = middle.bell(thump.bell(floor.high(torn), 0.5), -voicing.scoop);
    const heard = third.low(second.low(first.low(bite.bell(boxed, voicing.bite))));
    loudness += ((force[index] ?? 0) - loudness) * 0.004;
    if (index % 2 === 0) {
      out[index / 2] = heard * loudness * voicing.loudness;
    }
  }
  return out;
}

function electric(strings: Strings, voicing: Voicing): Player {
  return (part, random) => amplified(strung(part, strings, random), voicing, random);
}

const RHYTHM: Strings = {
  ringing: 5,
  dullness: 0.3,
  pick: 0.12,
  vibrato: { hertz: 5, cents: 0 },
  strum: 0.004,
  isLetRing: false,
};

/** For riffs: tight, and with teeth. */
export const metal = electric(RHYTHM, { tight: 130, drive: [16, 4], scoop: 0.4, bite: 0.8, dark: 5700, loudness: 0.6 });
/** For open chords: an older amplifier, which leaves more of the strings. */
export const crunch = electric(RHYTHM, {
  tight: 95,
  drive: [6, 2.2],
  scoop: 0.2,
  bite: 0.9,
  dark: 5900,
  loudness: 0.75,
});
/** Sings, as it is so loud that a string hardly fades. */
export const lead = electric(
  { ringing: 9, dullness: 0.26, pick: 0.2, vibrato: { hertz: 5.6, cents: 24 }, strum: 0, isLetRing: false },
  { tight: 180, drive: [14, 3], scoop: -0.35, bite: 0.8, dark: 4900, loudness: 0.5 },
);
/** No distortion at all, and every note rings into the next. */
export const clean = electric(
  { ringing: 6, dullness: 0.24, pick: 0.16, vibrato: { hertz: 4, cents: 3 }, strum: 0.012, isLetRing: true },
  { tight: 90, drive: [0.7, 1], scoop: 0.35, bite: 0.9, dark: 7000, loudness: 2.4 },
);

/** Its deep tones stay clean, and only what lies above them growls. */
export const bass: Player = (part, random) => {
  const strings: Strings = { ...RHYTHM, ringing: 4, dullness: 0.36, pick: 0.15, strum: 0 };
  const { bare, force } = strung(part, strings, random);
  const [deep, upper, grit, top] = [
    new Fixed(210, 0.7, FINE),
    new Fixed(380, 0.7, FINE),
    new Fixed(4200, 0.9, FINE),
    new Fixed(5500, 0.7, FINE),
  ];
  const out = new Float64Array(Math.floor(bare.length / 2));
  let loudness = 0;
  for (const [index, string] of bare.entries()) {
    const growl = top.low(grit.low(Math.tanh(upper.high(string) * 12)));
    const ground = Math.tanh(deep.low(string) * 5);
    loudness += ((force[index] ?? 0) - loudness) * 0.004;
    if (index % 2 === 0) {
      out[index / 2] = (ground * 0.62 + growl * 0.42) * loudness;
    }
  }
  return out;
};
