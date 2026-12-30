import type { Voice } from "../audio/shot-voices.ts";
import type { DeadVoice } from "../night/dead-voices.ts";

/** How rare a deed is. */
export const Tier = { bronze: 0, silver: 1, gold: 2, legend: 3 } as const;
export type Tier = (typeof Tier)[keyof typeof Tier];

/** What a medal has to say besides its fanfare. */
export const Flourish = {
  none: 0,
  /** Something hits steel. */
  clang: 1,
  /** Something falls out of the sky. */
  whistle: 2,
  bell: 3,
  quack: 4,
  /** A spade. */
  thud: 5,
  drums: 6,
  /** A blade is drawn. */
  steel: 7,
  boom: 8,
} as const;
export type Flourish = (typeof Flourish)[keyof typeof Flourish];

export type Fanfare = { hisses: readonly Voice[]; tones: readonly Voice[]; throats: readonly DeadVoice[] };

/** The notes of each fanfare in hertz: the rarer the deed, the higher it climbs. */
const NOTES: Readonly<Record<Tier, readonly number[]>> = {
  [Tier.bronze]: [523, 784],
  [Tier.silver]: [523, 659, 784],
  [Tier.gold]: [523, 659, 784, 1047],
  [Tier.legend]: [392, 523, 659, 784, 1047, 1319],
};
const NOTE_SECONDS = { apart: 0.085, short: 0.16, last: 0.6 } as const;
/** What rings along with a note of brass: how much higher it is, and how loud. */
const BRASS = [
  [1, 0.17],
  [2, 0.09],
  [3, 0.05],
  [4, 0.02],
] as const;

const QUACK: DeadVoice = { pitches: [310, 250, 190], vowels: [900, 1250, 700], seconds: 0.2, volume: 0.5, rasp: 0.1 };

const FLOURISHES: Readonly<Record<Flourish, Fanfare>> = {
  [Flourish.none]: { hisses: [], tones: [], throats: [] },
  [Flourish.clang]: {
    hisses: [{ from: 5200, to: 900, seconds: 0.07, volume: 0.4 }],
    tones: [
      { from: 233, to: 228, seconds: 0.7, volume: 0.22 },
      { from: 617, to: 611, seconds: 0.5, volume: 0.14 },
      { from: 1290, to: 1281, seconds: 0.35, volume: 0.08 },
    ],
    throats: [],
  },
  [Flourish.whistle]: {
    hisses: [{ from: 1400, to: 90, seconds: 0.5, volume: 0.6, delay: 0.55 }],
    tones: [
      { from: 1700, to: 420, seconds: 0.55, volume: 0.1 },
      { from: 90, to: 32, seconds: 0.35, volume: 0.5, delay: 0.55 },
    ],
    throats: [],
  },
  [Flourish.bell]: {
    hisses: [],
    tones: [
      { from: 196, to: 195, seconds: 1.8, volume: 0.2 },
      { from: 233, to: 232, seconds: 1.4, volume: 0.13 },
      { from: 392, to: 391, seconds: 1, volume: 0.1 },
    ],
    throats: [],
  },
  [Flourish.quack]: { hisses: [], tones: [], throats: [QUACK] },
  [Flourish.thud]: {
    hisses: [
      { from: 2800, to: 500, seconds: 0.16, volume: 0.4 },
      { from: 500, to: 120, seconds: 0.2, volume: 0.6, delay: 0.24 },
    ],
    tones: [{ from: 1250, to: 1230, seconds: 0.4, volume: 0.1 }],
    throats: [],
  },
  [Flourish.drums]: {
    hisses: [0, 0.09, 0.18, 0.36].map((delay) => ({ from: 1300, to: 260, seconds: 0.09, volume: 0.42, delay })),
    tones: [0, 0.18, 0.36].map((delay) => ({ from: 120, to: 48, seconds: 0.2, volume: 0.5, delay })),
    throats: [],
  },
  [Flourish.steel]: {
    hisses: [{ from: 2400, to: 9000, seconds: 0.22, volume: 0.3 }],
    tones: [{ from: 2700, to: 3300, seconds: 0.4, volume: 0.05, delay: 0.1 }],
    throats: [],
  },
  [Flourish.boom]: {
    hisses: [{ from: 1500, to: 70, seconds: 0.6, volume: 0.7 }],
    tones: [{ from: 88, to: 26, seconds: 0.5, volume: 0.7 }],
    throats: [],
  },
};

/** A roll of drums, and then brass that opens up into a wide chord over a bell. */
export const CONQUEST: Fanfare = {
  hisses: [
    ...[0, 0.07, 0.14, 0.21, 0.28, 0.35].map((delay, index) => {
      return { from: 1500, to: 300, seconds: 0.08, volume: 0.18 + index * 0.05, delay };
    }),
    { from: 7600, to: 2600, seconds: 1.3, volume: 0.24, delay: 0.72 },
  ],
  tones: [
    ...brass(392, { delay: 0.42, seconds: 0.14 }),
    ...brass(523, { delay: 0.57, seconds: 0.14 }),
    ...[392, 523, 659, 1047].flatMap((pitch) => brass(pitch, { delay: 0.72, seconds: 1.5, volume: 0.6 })),
    { from: 98, to: 49, seconds: 0.5, volume: 0.6, delay: 0.72 },
    { from: 1568, to: 1566, seconds: 1.9, volume: 0.07, delay: 0.74 },
    { from: 2093, to: 2090, seconds: 1.5, volume: 0.05, delay: 0.74 },
  ],
  throats: [],
};

/** Low brass that sinks, over one blow of a drum. */
export const DEFEAT: Fanfare = {
  hisses: [{ from: 700, to: 90, seconds: 0.5, volume: 0.4 }],
  tones: [
    ...brass(294, { delay: 0, seconds: 0.26 }),
    ...brass(277, { delay: 0.24, seconds: 0.26 }),
    ...[110, 220, 262].flatMap((pitch) => brass(pitch, { delay: 0.48, seconds: 0.9, volume: 0.7 })),
    { from: 82, to: 34, seconds: 0.6, volume: 0.5 },
  ],
  throats: [],
};

/** One note with everything that rings along. */
function brass(
  pitch: number,
  { delay, seconds, volume: loudness = 1 }: { delay: number; seconds: number; volume?: number },
): Voice[] {
  return BRASS.map(([height, volume]) => {
    return { from: pitch * height, to: pitch * height, seconds, volume: volume * loudness, delay };
  });
}

/** What is heard with a medal. */
export function fanfare(tier: Tier, flourish: Flourish): Fanfare {
  const notes = NOTES[tier];
  const melody = notes.flatMap((pitch, index) => {
    const seconds = index === notes.length - 1 ? NOTE_SECONDS.last : NOTE_SECONDS.short;
    return brass(pitch, { delay: index * NOTE_SECONDS.apart, seconds });
  });
  const { hisses, tones, throats } = FLOURISHES[flourish];
  return { hisses, tones: [...melody, ...tones], throats };
}
