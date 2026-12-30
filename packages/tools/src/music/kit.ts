import type { Instrument } from "./instruments.ts";
import { blows, type Score, type Seat, swelling } from "./score.ts";
import { Fixed, hertzOf, RATE, type Random } from "./signal.ts";

/** Nobody hits a drum twice in the same way, so there are a few recordings of each. */
const TAKES = 4;

/** Hits a drum a few times, and then plays those recordings. A soft blow is also duller than a hard one. */
function recorded(hit: (hertz: number, random: Random) => Float64Array): Instrument {
  const takes = new Map<string, Float64Array>();
  let turn = 0;
  return ({ pitch, force }, random) => {
    turn = (turn + 1) % TAKES;
    const key = `${String(pitch)} ${String(turn)}`;
    const take = takes.get(key) ?? hit(hertzOf(pitch) * (0.99 + random() * 0.02), random);
    takes.set(key, take);
    const dull = new Fixed(2500 + 15_000 * force ** 1.5);
    const sound = force > 0.95 ? take.map((sample) => sample * force) : take.map((sample) => dull.low(sample) * force);
    return [{ sound, seat: 0 }];
  };
}

function sampled(seconds: number, sampleAt: (seconds: number) => number): Float64Array {
  return Float64Array.from({ length: Math.ceil(seconds * RATE) }, (_, index) => sampleAt(index / RATE));
}

/** A skin whose pitch falls after the blow. */
function skin(hertz: number, { fall, within }: { fall: number; within: number }): (seconds: number) => number {
  let phase = 0;
  return (seconds) => {
    phase += (hertz * (1 + fall * Math.exp(-seconds / within)) * Math.PI * 2) / RATE;
    return Math.sin(phase);
  };
}

/** A blow in the stomach, with the click of a hard beater in front. */
const kick = recorded((hertz, random) => {
  const [body, knock] = [skin(hertz, { fall: 3.4, within: 0.013 }), skin(hertz * 3.1, { fall: 1, within: 0.01 })];
  const [felt, click] = [new Fixed(3600, 1.4), new Fixed(1800)];
  return sampled(0.42, (seconds) => {
    const deep = body(seconds) * Math.exp(-((seconds / 0.15) ** 1.3)) * 1.25;
    const wood = knock(seconds) * Math.exp(-seconds / 0.02) * 0.35;
    const beater = click.high(felt.bell(random() * 2 - 1, 2)) * Math.exp(-seconds / 0.005) * 0.6;
    return Math.tanh((deep + wood + beater) * 1.5) * Math.min(1, seconds / 0.0006);
  });
});

/** Fat below and wide above. */
const snare = recorded((hertz, random) => {
  const [low, high] = [skin(hertz, { fall: 0.5, within: 0.012 }), skin(hertz * 1.72, { fall: 0.3, within: 0.01 })];
  const [crack, wires, air] = [new Fixed(1900, 0.9), new Fixed(1100), new Fixed(9500)];
  return sampled(0.5, (seconds) => {
    const body = low(seconds) * Math.exp(-seconds / 0.075) * 0.85 + high(seconds) * Math.exp(-seconds / 0.04) * 0.4;
    const noise = air.low(wires.high(crack.bell(random() * 2 - 1, 1.2)));
    const rattle = noise * (Math.exp(-seconds / 0.022) * 0.75 + Math.exp(-seconds / 0.11) * 0.3);
    return Math.tanh((body + rattle) * 1.7) * Math.min(1, seconds / 0.0005);
  });
});

const tom = recorded((hertz, random) => {
  const [body, upper] = [skin(hertz, { fall: 0.7, within: 0.035 }), skin(hertz * 1.6, { fall: 0.4, within: 0.02 })];
  const [stick, edge] = [new Fixed(4500), new Fixed(700)];
  return sampled(0.8, (seconds) => {
    const deep = body(seconds) * Math.exp(-seconds / 0.2) + upper(seconds) * Math.exp(-seconds / 0.07) * 0.4;
    const attack = edge.high(stick.low(random() * 2 - 1)) * Math.exp(-seconds / 0.012) * 0.7;
    return Math.tanh((deep + attack) * 1.6) * Math.min(1, seconds / 0.0007);
  });
});

type Bronze = {
  tones: number;
  from: number;
  to: number;
  /** How long the lowest tones ring. The highest are gone much sooner. */
  seconds: number;
  /** The rush of all the tones that nobody can tell apart. */
  rush: { share: number; above: number; seconds: number };
  /** The stick itself. */
  ping: number;
};

/** Bronze rings in so many tones, none of which fits another, that it nearly is noise. */
function bronze({ tones, from, to, seconds, rush, ping }: Bronze): Instrument {
  return recorded((_, random) => {
    const sound = new Float64Array(Math.ceil(seconds * RATE));
    for (let tone = 0; tone < tones; tone += 1) {
      const hertz = from * (to / from) ** ((tone + random()) / tones);
      const fading = 1 - 5 / (RATE * seconds * (from / hertz) ** 0.55);
      ring(sound, { hertz, fading, share: (0.5 + random()) / Math.sqrt(tones), phase: random() * 6 });
    }
    const [above, bright] = [new Fixed(rush.above), new Fixed(rush.above * 1.6, 0.8)];
    for (const [index, sample] of sound.entries()) {
      const time = index / RATE;
      const noise = above.high(random() * 2 - 1);
      const rushing = noise * rush.share * (Math.exp((-5 * time) / rush.seconds) + Math.exp(-time / 0.02) * 0.6);
      const stick = bright.high(noise) * ping * Math.exp(-time / 0.005);
      sound[index] = Math.tanh(sample * 0.9 + rushing + stick) * Math.min(1, time / 0.001);
    }
    return sound;
  });
}

type Ringing = { hertz: number; fading: number; share: number; phase: number };

function ring(sound: Float64Array, { hertz, fading, share, phase }: Ringing): void {
  const step = (hertz * Math.PI * 2) / RATE;
  let loudness = share;
  for (let index = 0; index < sound.length && loudness > 0.0002; index += 1) {
    sound[index] = (sound[index] ?? 0) + Math.sin(phase + index * step) * loudness;
    loudness *= fading;
  }
}

const closed = { tones: 24, from: 3200, to: 14_000, rush: { share: 0.5, above: 7000, seconds: 0.16 }, ping: 0.4 };
const hat = bronze({ ...closed, seconds: 0.22 });
const openHat = bronze({ ...closed, seconds: 0.9, rush: { share: 0.42, above: 5600, seconds: 0.9 } });
const ride = bronze({
  tones: 36,
  from: 620,
  to: 11_000,
  seconds: 1.6,
  rush: { share: 0.16, above: 5000, seconds: 1.2 },
  ping: 0.7,
});
const crash = bronze({
  tones: 90,
  from: 420,
  to: 13_000,
  seconds: 3.4,
  rush: { share: 0.62, above: 3000, seconds: 2.3 },
  ping: 0.5,
});
/** Its edge is bent up, so it sounds like a broken door. */
const china = bronze({
  tones: 60,
  from: 330,
  to: 9000,
  seconds: 1.3,
  rush: { share: 0.75, above: 1700, seconds: 0.9 },
  ping: 0.5,
});

type Drum = {
  instrument: Instrument;
  pitch: number;
  seat: Seat;
  /** Whether the guitars make way for it. */
  isDucking: boolean;
};

/** The kit as the drummer's audience sees it. */
const KIT = {
  kick: { instrument: kick, pitch: 32, seat: { gain: 0.52, pan: 0, width: 0, hall: 0, room: 0.1 }, isDucking: true },
  snare: {
    instrument: snare,
    pitch: 55,
    seat: { gain: 0.72, pan: 0.04, width: 0, hall: 0.03, room: 0.42 },
    isDucking: false,
  },
  hat: { instrument: hat, pitch: 60, seat: { gain: 0.28, pan: 0.42, width: 0, hall: 0, room: 0.1 }, isDucking: false },
  open: {
    instrument: openHat,
    pitch: 60,
    seat: { gain: 0.28, pan: 0.42, width: 0, hall: 0, room: 0.15 },
    isDucking: false,
  },
  ride: {
    instrument: ride,
    pitch: 60,
    seat: { gain: 0.32, pan: -0.45, width: 0, hall: 0, room: 0.15 },
    isDucking: false,
  },
  crash: {
    instrument: crash,
    pitch: 60,
    seat: { gain: 0.37, pan: -0.55, width: 0, hall: 0.05, room: 0.2 },
    isDucking: false,
  },
  splash: {
    instrument: crash,
    pitch: 61,
    seat: { gain: 0.37, pan: 0.58, width: 0, hall: 0.05, room: 0.2 },
    isDucking: false,
  },
  china: {
    instrument: china,
    pitch: 60,
    seat: { gain: 0.34, pan: 0.7, width: 0, hall: 0.04, room: 0.2 },
    isDucking: false,
  },
  high: {
    instrument: tom,
    pitch: 50,
    seat: { gain: 0.44, pan: 0.4, width: 0, hall: 0.03, room: 0.35 },
    isDucking: false,
  },
  middle: {
    instrument: tom,
    pitch: 45,
    seat: { gain: 0.46, pan: 0.02, width: 0, hall: 0.03, room: 0.35 },
    isDucking: false,
  },
  floor: {
    instrument: tom,
    pitch: 39,
    seat: { gain: 0.5, pan: -0.42, width: 0, hall: 0.03, room: 0.35 },
    isDucking: false,
  },
} as const satisfies Record<string, Drum>;

/** What each drum plays, as `blows` reads it. */
export type Beat = Partial<Record<keyof typeof KIT, string>>;

type Playing = { times?: number; from?: number; to?: number };

/** Plays a beat so many times from a bar on, and grows from one share of its force to another. */
export function beat(score: Score, bar: number, lines: Beat, { times = 1, from = 1, to = 1 }: Playing = {}): void {
  for (const name of Object.keys(KIT).filter((key): key is keyof typeof KIT => key in KIT)) {
    const line = lines[name];
    if (line === undefined) {
      continue;
    }
    const { instrument, pitch, seat, isDucking } = KIT[name];
    const notes = swelling(blows(line, pitch, times), from, to);
    score.play(instrument, seat, bar, notes);
    if (isDucking) {
      score.duck(bar, notes);
    }
  }
}
