import { TICKS_PER_SECOND } from "../rules.ts";
import type { Firearm } from "./firearm.ts";
import { CARGO } from "./mounted-arms.ts";

const NO_ARMOUR = { front: 0, side: 0, rear: 0 } as const;

/** Breaks a hole into a wall that one can walk through. Whoever is hit is hurt by the body behind it. */
export const HORNS = {
  ...CARGO,
  blast: { damage: 0, metres: 1, armour: NO_ARMOUR, nearArmour: 0, power: 4.2 },
} as const satisfies Firearm;

/** Only splashes. What it does to whom is up to the night. */
export const BILE = {
  ...HORNS,
  blast: { damage: 0, metres: 1, armour: NO_ARMOUR, nearArmour: 0, power: 0 },
} as const satisfies Firearm;

/** Slow enough to be seen coming, and enough for a wall. */
export const IRON_GUN = {
  ...CARGO,
  muzzleSpeed: 48,
  lifetimeTicks: TICKS_PER_SECOND * 4,
  blast: { damage: 75, metres: 4.5, armour: { front: 200, side: 300, rear: 400 }, nearArmour: 0, power: 5 },
} as const satisfies Firearm;

/** What Big Bertha has for an arm. It takes a house to stop it, and then there is no house. */
export const BERTHA_GUN = {
  ...IRON_GUN,
  muzzleSpeed: 42,
  blast: { ...IRON_GUN.blast, damage: 95, metres: 6, power: 6 },
} as const satisfies Firearm;

/** Full of whatever its owner was meant to deliver. Thrown, or carried until it goes off. */
export const SATCHEL = {
  ...IRON_GUN,
  muzzleSpeed: 24,
  blast: { ...IRON_GUN.blast, damage: 80, metres: 5, power: 3.4 },
} as const satisfies Firearm;

/** A bullet that one can step out of the way of, as its rifle was never cleaned. */
export const MUSKET = {
  ...CARGO,
  muzzleSpeed: 75,
  lifetimeTicks: TICKS_PER_SECOND * 1.2,
  force: { damage: 13, from: 30, to: 80, leastShare: 0.6 },
  blast: null,
} as const satisfies Firearm;

/** Lightning from somebody who has touched the wrong wire. */
export const SPARK = {
  ...CARGO,
  muzzleSpeed: 420,
  lifetimeTicks: TICKS_PER_SECOND / 4,
  force: { damage: 17, from: 40, to: 80, leastShare: 0.8 },
  blast: null,
} as const satisfies Firearm;

/** Flies in a high arc, and leaves a puddle. */
export const GOB = {
  ...BILE,
  muzzleSpeed: 20,
  lifetimeTicks: TICKS_PER_SECOND * 4,
  blast: { ...BILE.blast, damage: 14, metres: 2.4 },
} as const satisfies Firearm;
