import { TICKS_PER_SECOND } from "../rules.ts";
import type { Firearm } from "./firearm.ts";

const PLAIN = { spares: null, needsRest: false, hasScope: false, pellets: 1, pierces: 0, isBlade: false } as const;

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
  spread: { aimed: 0.003, hip: 0.007 },
  force: { damage: 34, from: 90, to: 220, leastShare: 0.7 },
  blast: null,
  planeDamage: 16,
  fuseMetres: 0,
  ...PLAIN,
  pierces: 1,
} as const satisfies Firearm;

/** Four guns on one mount, which were made for aircraft and hit anything else as well, somewhere. */
export const QUAD_MAXIM = {
  ...MACHINE_GUN,
  magazine: 240,
  ticksPerShot: 3,
  reloadTicks: TICKS_PER_SECOND * 6,
  spread: { aimed: 0.007, hip: 0.012 },
  force: { damage: 27, from: 80, to: 200, leastShare: 0.6 },
  planeDamage: 13,
} as const satisfies Firearm;

/** An emplacement with a long gun against tanks. */
export const HEAVY_CANNON = {
  magazine: 1,
  ticksPerShot: TICKS_PER_SECOND / 2,
  reloadTicks: TICKS_PER_SECOND * 6.5,
  isAutomatic: false,
  loadsItself: true,
  muzzleSpeed: 480,
  lifetimeTicks: TICKS_PER_SECOND * 2,
  bounces: false,
  spread: { aimed: 0, hip: 0 },
  force: null,
  blast: { damage: 320, metres: 10, armour: { front: 500, side: 680, rear: 1000 }, nearArmour: 100, power: 7 },
  planeDamage: 400,
  fuseMetres: 0,
  ...PLAIN,
} as const satisfies Firearm;

/** What only falls has the speed of whoever drops it. */
export const CARGO = {
  magazine: 1,
  ticksPerShot: TICKS_PER_SECOND / 2,
  reloadTicks: TICKS_PER_SECOND * 20,
  isAutomatic: false,
  loadsItself: true,
  muzzleSpeed: 0,
  lifetimeTicks: TICKS_PER_SECOND * 10,
  bounces: false,
  spread: { aimed: 0, hip: 0 },
  force: null,
  planeDamage: 400,
  fuseMetres: 0,
  ...PLAIN,
} as const;

/** Goes off in a tank that nobody else is to have. */
export const CHARGE = {
  ...CARGO,
  blast: { damage: 300, metres: 12, armour: { front: 0, side: 0, rear: 0 }, nearArmour: 400, power: 7 },
} as const satisfies Firearm;

/** What is left in an aircraft goes off with it. */
export const RAM = {
  ...CARGO,
  /** Enough for anything but a heavy tank. */
  blast: { damage: 320, metres: 13, armour: { front: 700, side: 900, rear: 1100 }, nearArmour: 1900, power: 9 },
} as const satisfies Firearm;

/** What was a football. Every tank within eleven metres is gone, and those a little further away are not well. */
export const DUD = {
  ...CARGO,
  blast: { damage: 600, metres: 16, armour: { front: 0, side: 0, rear: 0 }, nearArmour: 2150, power: 11 },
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
  force: { damage: 60, from: 60, to: 200, leastShare: 0.5 },
  blast: null,
  planeDamage: 45,
  fuseMetres: 1.5,
  ...PLAIN,
  pierces: 2,
} as const satisfies Firearm;
