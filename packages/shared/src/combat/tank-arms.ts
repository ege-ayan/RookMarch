import { TICKS_PER_SECOND } from "../rules.ts";
import type { Firearm } from "./firearm.ts";

/**
 * The guns of tanks. The Americans load quickly, the Germans hit hardest from afar, and the Soviets throw the largest
 * shells and wait the longest for the next one.
 */

const PLAIN = { spares: null, needsRest: false, hasScope: false, pellets: 1, isBlade: false } as const;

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
  blast: { damage: 140, metres: 5, armour: { front: 240, side: 340, rear: 480 }, nearArmour: 0, power: 5 },
} as const satisfies Firearm;

export const PANZER4_GUN = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 4.2,
  muzzleSpeed: 500,
  blast: { damage: 130, metres: 4.5, armour: { front: 295, side: 400, rear: 560 }, nearArmour: 0, power: 5 },
} as const satisfies Firearm;

export const T34_GUN = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 4.7,
  muzzleSpeed: 440,
  blast: { damage: 155, metres: 5.5, armour: { front: 285, side: 385, rear: 545 }, nearArmour: 0, power: 5.5 },
} as const satisfies Firearm;

export const PERSHING_GUN = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 5,
  muzzleSpeed: 480,
  blast: { damage: 165, metres: 6, armour: { front: 380, side: 520, rear: 760 }, nearArmour: 0, power: 6 },
} as const satisfies Firearm;

/** The best of all against armour, and so fast that hardly anything has to be led. */
export const TIGER_GUN = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 6,
  muzzleSpeed: 580,
  blast: { damage: 165, metres: 5.5, armour: { front: 430, side: 590, rear: 860 }, nearArmour: 0, power: 6 },
} as const satisfies Firearm;

/** Its shell and its charge are loaded one after the other. What it hits is gone. */
export const IS2_GUN = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 9.5,
  muzzleSpeed: 440,
  blast: { damage: 220, metres: 8, armour: { front: 560, side: 760, rear: 1000 }, nearArmour: 120, power: 8 },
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
  force: { damage: 70, from: 70, to: 220, leastShare: 0.6 },
  planeDamage: 80,
  fuseMetres: 2,
} as const satisfies Firearm;
