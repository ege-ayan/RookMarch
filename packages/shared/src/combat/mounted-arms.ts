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
  blast: { damage: 170, metres: 6, armour: { front: 400, side: 540, rear: 800 }, nearArmour: 0, power: 6 },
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
  blast: { damage: 140, metres: 7, armour: { front: 0, side: 0, rear: 0 }, nearArmour: 250, power: 4 },
} as const satisfies Firearm;

/** What is left in an aircraft goes off with it. */
export const RAM = {
  ...CARGO,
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
