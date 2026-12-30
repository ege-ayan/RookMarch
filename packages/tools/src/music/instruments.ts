import { cents, Filter, hertzOf, loudnessAt, RATE, type Random, Saw, type Shape } from "./signal.ts";

/** One note for one instrument. `force` goes from 0 to 1. */
export type Tone = { pitch: number; seconds: number; force: number };

/** What one player of a group plays, and where they sit: -1 is at the left of the group. */
export type Played = { sound: Float64Array; seat: number };

export type Instrument = (tone: Tone, random: Random) => Played[];

type Group = {
  players: number;
  /** How far they are out of tune with each other, in cents. */
  spread: number;
  shape: Shape;
  vibrato: { hertz: number; cents: number };
  /** They come to their note from so many cents below. */
  scoop: number;
};

type Player = { sample: (hertz: number, loudness: number, seconds: number) => number };

/** Several players of the same instrument, each a little different. */
function group(
  { players, spread, shape, vibrato, scoop }: Group,
  playerFor: (tone: Tone, random: Random) => Player,
): Instrument {
  return (tone, random) =>
    Array.from({ length: players }, (_, index) => {
      const seat = players === 1 ? 0 : (index / (players - 1)) * 2 - 1;
      const player = playerFor(tone, random);
      const tuning = cents((random() * 2 - 1) * spread);
      const late = random() * 0.012;
      const [pulse, start] = [vibrato.hertz * (0.94 + random() * 0.12), random() * Math.PI * 2];
      const base = hertzOf(tone.pitch) * tuning;
      const sound = samples(tone.seconds + shape.release, (seconds) => {
        const since = Math.max(0, seconds - late);
        const swing = Math.min(1, since / 0.5) * vibrato.cents * Math.sin(start + since * pulse * Math.PI * 2);
        const hertz = base * cents(swing - scoop * Math.exp(-since / 0.03));
        const loudness = loudnessAt(since, tone.seconds, shape);
        return (player.sample(hertz, loudness, since) * tone.force) / Math.sqrt(players);
      });
      return { sound, seat };
    });
}

function samples(seconds: number, sampleAt: (seconds: number) => number): Float64Array {
  return Float64Array.from({ length: Math.ceil(seconds * RATE) }, (_, index) => sampleAt(index / RATE));
}

/** The harder brass is blown, the brighter it gets. */
function brass(brightness: number, softness: number): (tone: Tone, random: Random) => Player {
  return ({ force }, random) => {
    const [saw, first, second] = [new Saw(random()), new Filter(), new Filter()];
    return {
      sample: (hertz, loudness) => {
        const edge = Math.min(11_000, hertz * (1.1 + brightness * loudness ** 1.5 * (0.35 + force * 0.65)) + 180);
        const { low } = first.split(saw.next(hertz) + (random() - 0.5) * softness, edge, 0.85);
        return Math.tanh(second.split(low, edge * 1.4, 0.6).low * 1.5) * loudness;
      },
    };
  };
}

function bowed(edge: number): (tone: Tone, random: Random) => Player {
  return ({ force }, random) => {
    const [saw, top, body] = [new Saw(random()), new Filter(), new Filter()];
    return {
      sample: (hertz, loudness) => {
        const { low } = top.split(saw.next(hertz) + (random() - 0.5) * 0.05, edge * (0.6 + force * 0.5), 0.6);
        // A wooden body gives back more of what lies around this pitch.
        return (low * 0.75 + body.split(low, 480, 1.2).band * 0.5) * loudness;
      },
    };
  };
}

type Vowel = readonly (readonly [hertz: number, share: number])[];
const VOWELS = {
  ah: [
    [660, 1],
    [1080, 0.5],
    [2550, 0.22],
    [3300, 0.1],
  ],
  oh: [
    [430, 1],
    [800, 0.45],
    [2600, 0.1],
  ],
  ey: [
    [560, 1],
    [1750, 0.7],
    [2500, 0.4],
    [3400, 0.2],
  ],
} as const satisfies Record<string, Vowel>;

function sung(vowel: Vowel): (tone: Tone, random: Random) => Player {
  return (_, random) => {
    const [saw, chest] = [new Saw(random()), new Filter()];
    const throat = 0.95 + random() * 0.1;
    const mouth = vowel.map(([hertz, share]) => ({ filter: new Filter(), hertz: hertz * throat, share }));
    return {
      sample: (hertz, loudness) => {
        const voice = saw.next(hertz) + (random() - 0.5) * 0.12;
        const words = mouth.reduce((sum, { filter, hertz: at, share }) => {
          return sum + filter.split(voice, at, 6).band * share;
        }, 0);
        return (words * 1.5 + chest.split(voice, hertz * 1.2, 0.7).low * 0.35) * loudness;
      },
    };
  };
}

const STILL = { hertz: 5, cents: 0 } as const;

export const trumpets = group(
  { players: 3, spread: 5, shape: swell(0.022, 0.16, 0.78, 0.13), vibrato: { hertz: 5.4, cents: 7 }, scoop: 45 },
  brass(9, 0.05),
);
export const horns = group(
  { players: 4, spread: 6, shape: swell(0.05, 0.3, 0.82, 0.2), vibrato: { hertz: 4.8, cents: 5 }, scoop: 30 },
  brass(4.2, 0.04),
);
export const trombones = group(
  { players: 3, spread: 5, shape: swell(0.032, 0.2, 0.8, 0.15), vibrato: { hertz: 4.9, cents: 4 }, scoop: 35 },
  brass(8, 0.05),
);
export const tuba = group(
  { players: 2, spread: 4, shape: swell(0.03, 0.18, 0.7, 0.12), vibrato: STILL, scoop: 20 },
  brass(4.5, 0.03),
);
export const strings = group(
  { players: 7, spread: 9, shape: swell(0.13, 0.4, 0.88, 0.35), vibrato: { hertz: 5.3, cents: 11 }, scoop: 0 },
  bowed(3600),
);
export const choir = group(
  { players: 7, spread: 13, shape: swell(0.14, 0.4, 0.86, 0.4), vibrato: { hertz: 5, cents: 19 }, scoop: 25 },
  sung(VOWELS.ah),
);
/** One woman who has been trained to be heard in the last row. */
export const soprano = group(
  { players: 1, spread: 0, shape: swell(0.09, 0.5, 0.92, 0.3), vibrato: { hertz: 5.9, cents: 62 }, scoop: 70 },
  sung(VOWELS.ah),
);
export const hum = group(
  { players: 6, spread: 12, shape: swell(0.3, 0.6, 0.9, 0.8), vibrato: { hertz: 4.7, cents: 14 }, scoop: 10 },
  sung(VOWELS.oh),
);
/** Many people who shout a word at once, and hardly agree on a pitch. */
export const shout = group(
  { players: 9, spread: 140, shape: swell(0.018, 0.16, 0.25, 0.12), vibrato: STILL, scoop: 260 },
  sung(VOWELS.ey),
);
/** A machine that hums and grinds: two saws through a valve. */
export const engine = group(
  { players: 2, spread: 7, shape: swell(0.002, 0.07, 0.3, 0.03), vibrato: STILL, scoop: 0 },
  (_, random) => {
    const [saw, mouth] = [new Saw(random()), new Filter()];
    return {
      sample: (hertz, loudness) => {
        return Math.tanh(mouth.split(saw.next(hertz), 180 + 3400 * loudness ** 2, 2.6).low * 2.4) * loudness;
      },
    };
  },
);

function swell(attack: number, decay: number, level: number, release: number): Shape {
  return { attack, decay, level, release };
}

/** What rings on by itself after it was struck: how high above the note, how loud, and for how many seconds. */
type Partial = readonly [height: number, share: number, seconds: number];

function struck(partials: readonly Partial[], { knock }: { knock: number }): Instrument {
  return ({ pitch, force }, random) => {
    const longest = Math.max(...partials.map(([, , seconds]) => seconds));
    const wood = new Filter();
    const base = hertzOf(pitch);
    const parts = partials
      .filter(([height]) => base * height < RATE * 0.4)
      .map(([height, share, seconds]) => ({
        step: base * height * Math.PI * 2 * cents((random() - 0.5) * 3),
        share: share * (height > 2 ? 0.4 + force * 0.6 : 1),
        seconds: seconds / (1 + Math.max(0, pitch - 60) * 0.02),
      }));
    const sound = samples(longest, (seconds) => {
      const ringing = parts.reduce((sum, part) => {
        return sum + Math.sin(seconds * part.step) * part.share * Math.exp((-5 * seconds) / part.seconds);
      }, 0);
      const noise = wood.split(random() * 2 - 1, base * 3, 0.8).low * knock * Math.exp(-seconds / 0.008);
      return (ringing + noise) * force * Math.min(1, seconds / 0.0015);
    });
    return [{ sound, seat: 0 }];
  };
}

/** Like a balalaika. */
export const plucked = struck(
  [
    [1, 0.6, 0.7],
    [2, 0.5, 0.5],
    [3, 0.35, 0.35],
    [4, 0.24, 0.25],
    [5, 0.15, 0.2],
    [7, 0.08, 0.12],
  ],
  { knock: 0.7 },
);
export const musicBox = struck(
  [
    [1, 0.7, 2.6],
    [2.98, 0.24, 1.2],
    [5.9, 0.12, 0.5],
    [9.1, 0.06, 0.2],
  ],
  { knock: 0.2 },
);
/** Two small bells and a clapper that cannot decide between them. */
export const telephone = struck(
  [
    [1, 0.5, 0.35],
    [2.76, 0.35, 0.25],
    [5.4, 0.2, 0.14],
  ],
  { knock: 0.5 },
);
export const bell = struck(
  [
    [0.5, 0.4, 7],
    [1, 0.6, 5.5],
    [1.19, 0.4, 4.5],
    [1.5, 0.25, 3.5],
    [2, 0.35, 3],
    [2.74, 0.16, 1.8],
    [3.76, 0.1, 1],
  ],
  { knock: 0.25 },
);
export const anvil = struck(
  [
    [1, 0.4, 0.9],
    [1.47, 0.4, 0.7],
    [2.09, 0.35, 0.6],
    [2.83, 0.3, 0.4],
    [4.16, 0.2, 0.25],
  ],
  { knock: 1 },
);

type Skin = {
  partials: readonly Partial[];
  /** How far the pitch falls after the blow, as a share of it, and how quickly. */
  fall: { share: number; seconds: number };
  /** The stick, and what rattles along: how loud, above and below which pitch, and for how long. */
  rattle: { share: number; from: number; to: number; seconds: number };
};

/** A drum with a skin, which is higher right after the blow. */
function drum({ partials, fall, rattle }: Skin): Instrument {
  return ({ pitch, force }, random) => {
    const [above, below] = [new Filter(), new Filter()];
    const base = hertzOf(pitch) * cents((random() - 0.5) * 12);
    const longest = Math.max(rattle.seconds * 5, ...partials.map(([, , seconds]) => seconds));
    let phase = 0;
    const sound = samples(longest, (seconds) => {
      phase += (base * (1 + fall.share * force * Math.exp(-seconds / fall.seconds)) * Math.PI * 2) / RATE;
      const skin = partials.reduce((sum, [height, share, time]) => {
        return sum + Math.sin(phase * height) * share * Math.exp((-5 * seconds) / time);
      }, 0);
      const { high } = above.split(random() * 2 - 1, rattle.from, 0.7);
      const noise = below.split(high, rattle.to, 0.7).low * rattle.share * Math.exp(-seconds / rattle.seconds);
      return Math.tanh((skin + noise) * 1.2) * force * Math.min(1, seconds / 0.001);
    });
    return [{ sound, seat: 0 }];
  };
}

export const bigDrum = drum({
  partials: [
    [1, 1, 0.9],
    [1.6, 0.35, 0.4],
  ],
  fall: { share: 0.9, seconds: 0.028 },
  rattle: { share: 0.7, from: 90, to: 1700, seconds: 0.016 },
});
/** A heart, heard from inside. */
export const heart = drum({
  partials: [[1, 1, 0.4]],
  fall: { share: 0.5, seconds: 0.03 },
  rattle: { share: 0.15, from: 40, to: 200, seconds: 0.03 },
});

/** Wind that swells and dies away again within its note. Its pitch is where it howls. */
export const wind: Instrument = ({ pitch, seconds, force }, random) => {
  return [-1, 1].map((seat) => {
    const filter = new Filter();
    const start = random() * 9;
    const base = hertzOf(pitch);
    const sound = samples(seconds, (time) => {
      const gust = Math.sin((Math.PI * time) / seconds) ** 1.5;
      const howl = base * (1 + 0.35 * Math.sin(start + time * 0.9) + 0.6 * gust);
      return filter.split(random() * 2 - 1, howl, 5).band * gust * force;
    });
    return { sound, seat };
  });
};

/** Air that is sucked in for as long as its note lasts, until something hits. */
export const rise: Instrument = ({ seconds, force }, random) => {
  return [-1, 1].map((seat) => {
    const filter = new Filter();
    const sound = samples(seconds, (time) => {
      const share = time / seconds;
      return filter.split(random() * 2 - 1, 300 + 7000 * share ** 2, 1.2).band * share ** 2.5 * force;
    });
    return { sound, seat };
  });
};
