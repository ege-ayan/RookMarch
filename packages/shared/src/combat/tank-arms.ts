import { TICKS_PER_SECOND } from "../rules.ts";
import type { Firearm } from "./firearm.ts";

/**
 * The guns of tanks. The Americans load quickly, the Germans hit hardest from afar, and the Soviets throw the largest
 * shells and wait the longest for the next one.
 */

const PLAIN = { spares: null, needsRest: false, hasScope: false, pellets: 1, pierces: 0, isBlade: false } as const;

const CANNON = {
  magazine: 1,
  ticksPerShot: TICKS_PER_SECOND / 2,
  isAutomatic: false,
  loadsItself: true,
  lifetimeTicks: TICKS_PER_SECOND * 2,
  bounces: false,
  spread: { aimed: 0, hip: 0 },
  force: null,
  planeDamage: 400,
  fuseMetres: 0,
  ...PLAIN,
} as const;

export const SHERMAN_GUN = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 3.2,
  muzzleSpeed: 430,
  blast: { damage: 240, metres: 8, armour: { front: 290, side: 410, rear: 580 }, nearArmour: 60, power: 6 },
} as const satisfies Firearm;

export const PANZER4_GUN = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 4.2,
  muzzleSpeed: 500,
  blast: { damage: 230, metres: 7.5, armour: { front: 350, side: 480, rear: 670 }, nearArmour: 60, power: 6 },
} as const satisfies Firearm;

export const T34_GUN = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 4.7,
  muzzleSpeed: 440,
  blast: { damage: 265, metres: 8.5, armour: { front: 340, side: 460, rear: 650 }, nearArmour: 70, power: 6.5 },
} as const satisfies Firearm;

export const PERSHING_GUN = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 5,
  muzzleSpeed: 480,
  blast: { damage: 285, metres: 9, armour: { front: 450, side: 620, rear: 900 }, nearArmour: 80, power: 7 },
} as const satisfies Firearm;

/** The best of all against armour, and so fast that hardly anything has to be led. */
export const TIGER_GUN = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 6,
  muzzleSpeed: 580,
  blast: { damage: 285, metres: 9, armour: { front: 510, side: 700, rear: 1030 }, nearArmour: 80, power: 7 },
} as const satisfies Firearm;

/** Its shell and its charge are loaded one after the other. What it hits is gone. */
export const IS2_GUN = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 9.5,
  muzzleSpeed: 440,
  blast: { damage: 400, metres: 13, armour: { front: 660, side: 900, rear: 1200 }, nearArmour: 200, power: 9 },
} as const satisfies Firearm;

/** Shells against aircraft burst beside them. */
const AUTOCANNON = {
  reloadTicks: TICKS_PER_SECOND * 4,
  isAutomatic: true,
  loadsItself: true,
  lifetimeTicks: TICKS_PER_SECOND,
  bounces: false,
  blast: null,
  ...PLAIN,
  pierces: 1,
} as const;

/** Four Polsten guns. */
export const SKINK_GUNS = {
  ...AUTOCANNON,
  magazine: 120,
  /** 600 rounds a minute. */
  ticksPerShot: 6,
  muzzleSpeed: 830,
  spread: { aimed: 0.007, hip: 0.007 },
  force: { damage: 30, from: 50, to: 160, leastShare: 0.5 },
  planeDamage: 25,
  fuseMetres: 1.2,
} as const satisfies Firearm;

/** Four Flak 38: the densest fire of all, for as long as the magazines last. */
export const WIRBELWIND_GUNS = {
  ...AUTOCANNON,
  magazine: 80,
  /** 900 rounds a minute. */
  ticksPerShot: 4,
  reloadTicks: TICKS_PER_SECOND * 4.5,
  muzzleSpeed: 860,
  spread: { aimed: 0.009, hip: 0.009 },
  force: { damage: 27, from: 50, to: 160, leastShare: 0.5 },
  planeDamage: 22,
  fuseMetres: 1.2,
} as const satisfies Firearm;

/** One barrel of 37 mm: few shells, each of which counts. */
export const ZSU37_GUN = {
  ...AUTOCANNON,
  magazine: 30,
  /** 200 rounds a minute. */
  ticksPerShot: 18,
  reloadTicks: TICKS_PER_SECOND * 3,
  muzzleSpeed: 880,
  spread: { aimed: 0.004, hip: 0.004 },
  force: { damage: 80, from: 70, to: 220, leastShare: 0.6, armour: { front: 5, side: 12, rear: 22 } },
  planeDamage: 80,
  fuseMetres: 2,
} as const satisfies Firearm;
