import { Recorded } from "../audio/recorded.ts";
import type { DeadVoice } from "../night/dead-voices.ts";

/** How rare a deed is. */
export const Tier = { bronze: 0, silver: 1, gold: 2, legend: 3 } as const;
export type Tier = (typeof Tier)[keyof typeof Tier];

/** What a medal sounds like besides how rare it is. */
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
  /** A salute. */
  drums: 6,
  /** A blade is drawn. */
  steel: 7,
  boom: 8,
} as const;
export type Flourish = (typeof Flourish)[keyof typeof Flourish];

/** A recorded sound, `delay` seconds from now. */
export type Cue = { sound: Recorded; volume: number; delay?: number; rate?: number };

/** `throats` are for whoever has earned a joke. */
export type Praising = { cues: readonly Cue[]; throats: readonly DeadVoice[] };

/** The rarer the deed, the heavier what answers it. */
const ANSWERS: Readonly<Record<Tier, readonly Cue[]>> = {
  [Tier.bronze]: [{ sound: Recorded.cock, volume: 0.5 }],
  [Tier.silver]: [{ sound: Recorded.bolt, volume: 0.55 }],
  [Tier.gold]: [
    { sound: Recorded.bolt, volume: 0.6 },
    { sound: Recorded.farGun, volume: 0.45, delay: 0.3 },
  ],
  [Tier.legend]: [
    { sound: Recorded.bolt, volume: 0.6 },
    { sound: Recorded.farGun, volume: 0.5, delay: 0.3 },
    { sound: Recorded.farGun, volume: 0.6, delay: 0.75, rate: 0.85 },
  ],
};

const QUACK: DeadVoice = { pitches: [310, 250, 190], vowels: [900, 1250, 700], seconds: 0.2, volume: 0.5, rasp: 0.1 };

const FLOURISHES: Readonly<Record<Flourish, readonly Cue[]>> = {
  [Flourish.none]: [],
  [Flourish.clang]: [{ sound: Recorded.hitArmour, volume: 0.45 }],
  [Flourish.whistle]: [{ sound: Recorded.shellFalls, volume: 0.35 }],
  [Flourish.bell]: [{ sound: Recorded.hitArmour, volume: 0.35, rate: 0.5 }],
  [Flourish.quack]: [],
  [Flourish.thud]: [
    { sound: Recorded.helmet, volume: 0.45 },
    { sound: Recorded.sandbag, volume: 0.5, delay: 0.22 },
  ],
  [Flourish.drums]: [0, 0.14, 0.28].map((delay) => ({ sound: Recorded.farShot, volume: 0.4, delay })),
  [Flourish.steel]: [{ sound: Recorded.slide, volume: 0.5 }],
  [Flourish.boom]: [{ sound: Recorded.blastSmall, volume: 0.45 }],
};

/** What is heard with a medal. */
export function praising(tier: Tier, flourish: Flourish): Praising {
  return {
    cues: [...ANSWERS[tier], ...FLOURISHES[flourish]],
    throats: flourish === Flourish.quack ? [QUACK] : [],
  };
}
