import { TICKS_PER_SECOND } from "../rules.ts";
import type { Firearm } from "./firearm.ts";

const PLAIN = { spares: null, needsRest: false, hasScope: false, pellets: 1, isBlade: false } as const;

/** On top of a tank, for its second seat. */
export const MACHINE_GUN = {
  magazine: 100,
  /** 514 rounds a minute. */
  ticksPerShot: 7,
  reloadTicks: TICKS_PER_SECOND * 4,
  isAutomatic: true,
  loadsItself: true,
  muzzleSpeed: 800,
  lifetimeTicks: TICKS_PER_SECOND,
  bounces: false,
  spread: { aimed: 0.004, hip: 0.009 },
  force: { damage: 30, from: 60, to: 180, leastShare: 0.6 },
  blast: null,
  planeDamage: 14,
  fuseMetres: 0,
  ...PLAIN,
} as const satisfies Firearm;

/** A tank's main gun. */
export const CANNON = {
  magazine: 1,
  ticksPerShot: TICKS_PER_SECOND / 2,
  reloadTicks: TICKS_PER_SECOND * 4,
  isAutomatic: false,
  loadsItself: true,
  muzzleSpeed: 420,
  lifetimeTicks: TICKS_PER_SECOND * 2,
  bounces: false,
  spread: { aimed: 0, hip: 0 },
  force: null,
  blast: { damage: 140, metres: 5, armour: { front: 250, side: 350, rear: 500 }, nearArmour: 0, power: 5 },
  planeDamage: 400,
  fuseMetres: 0,
  ...PLAIN,
} as const satisfies Firearm;

/** In the wings of a fighter. */
export const WING_GUNS = {
  magazine: 160,
  /** 900 rounds a minute. */
  ticksPerShot: 4,
  reloadTicks: TICKS_PER_SECOND * 5,
  isAutomatic: true,
  loadsItself: true,
  muzzleSpeed: 850,
  lifetimeTicks: TICKS_PER_SECOND,
  bounces: false,
  spread: { aimed: 0.004, hip: 0.004 },
  force: { damage: 34, from: 120, to: 400, leastShare: 0.6 },
  blast: null,
  planeDamage: 16,
  fuseMetres: 0,
  ...PLAIN,
} as const satisfies Firearm;

/** Two under a fighter. A bomb only falls, so that it has the speed of whoever drops it. */
export const BOMB = {
  magazine: 2,
  ticksPerShot: TICKS_PER_SECOND / 2,
  reloadTicks: TICKS_PER_SECOND * 20,
  isAutomatic: false,
  loadsItself: true,
  muzzleSpeed: 0,
  lifetimeTicks: TICKS_PER_SECOND * 10,
  bounces: false,
  spread: { aimed: 0, hip: 0 },
  force: null,
  blast: { damage: 170, metres: 9, armour: { front: 600, side: 700, rear: 800 }, nearArmour: 500, power: 8 },
  planeDamage: 400,
  fuseMetres: 0,
  ...PLAIN,
} as const satisfies Firearm;

/** A fixed gun against aircraft, for one. */
export const FLAK = {
  magazine: 40,
  /** 300 rounds a minute. */
  ticksPerShot: TICKS_PER_SECOND / 5,
  reloadTicks: TICKS_PER_SECOND * 3.5,
  isAutomatic: true,
  loadsItself: true,
  muzzleSpeed: 800,
  lifetimeTicks: TICKS_PER_SECOND * 1.1,
  bounces: false,
  spread: { aimed: 0.005, hip: 0.007 },
  force: { damage: 45, from: 60, to: 200, leastShare: 0.5 },
  blast: null,
  planeDamage: 45,
  fuseMetres: 1.5,
  ...PLAIN,
} as const satisfies Firearm;
