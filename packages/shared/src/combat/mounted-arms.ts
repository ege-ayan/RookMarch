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

/** Of a heavy tank. */
export const HEAVY_CANNON = {
  ...CANNON,
  reloadTicks: TICKS_PER_SECOND * 6.5,
  muzzleSpeed: 480,
  blast: { damage: 170, metres: 6, armour: { front: 400, side: 540, rear: 800 }, nearArmour: 0, power: 6 },
} as const satisfies Firearm;

/** Four barrels on an anti-aircraft tank. Its shells burst beside aircraft. */
export const AUTOCANNON = {
  magazine: 96,
  /** 600 rounds a minute. */
  ticksPerShot: TICKS_PER_SECOND / 10,
  reloadTicks: TICKS_PER_SECOND * 4,
  isAutomatic: true,
  loadsItself: true,
  muzzleSpeed: 820,
  lifetimeTicks: TICKS_PER_SECOND,
  bounces: false,
  spread: { aimed: 0.007, hip: 0.007 },
  force: { damage: 32, from: 50, to: 160, leastShare: 0.5 },
  blast: null,
  planeDamage: 26,
  fuseMetres: 1.2,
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

/** In the wings of an interceptor: made for aircraft, too slow for people. */
export const WING_CANNON = {
  ...WING_GUNS,
  magazine: 100,
  /** 450 rounds a minute. */
  ticksPerShot: 8,
  muzzleSpeed: 780,
  force: { damage: 48, from: 120, to: 400, leastShare: 0.6 },
  planeDamage: 44,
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

/** The one under a dive bomber. */
export const HEAVY_BOMB = {
  ...BOMB,
  magazine: 1,
  reloadTicks: TICKS_PER_SECOND * 16,
  blast: { damage: 240, metres: 13, armour: { front: 1100, side: 1300, rear: 1600 }, nearArmour: 900, power: 10 },
} as const satisfies Firearm;

/** Goes off in a tank that nobody else is to have. */
export const CHARGE = {
  ...BOMB,
  magazine: 1,
  blast: { damage: 140, metres: 7, armour: { front: 0, side: 0, rear: 0 }, nearArmour: 250, power: 4 },
} as const satisfies Firearm;

/** What is left in an aircraft goes off with it. */
export const RAM = {
  ...BOMB,
  magazine: 1,
  /** Enough for anything but a heavy tank. */
  blast: { damage: 190, metres: 8, armour: { front: 700, side: 900, rear: 1100 }, nearArmour: 1900, power: 7 },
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
