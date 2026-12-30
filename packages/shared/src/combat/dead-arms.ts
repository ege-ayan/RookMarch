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

/** Full of whatever its owner was meant to deliver. Thrown, or carried until it goes off. */
export const SATCHEL = {
  ...CARGO,
  muzzleSpeed: 24,
  lifetimeTicks: TICKS_PER_SECOND * 4,
  blast: { damage: 70, metres: 5, armour: { front: 200, side: 300, rear: 400 }, nearArmour: 0, power: 2.4 },
} as const satisfies Firearm;

/** Dealt from a hand that is as large as a door. Slow enough to step aside. */
export const CARD = {
  ...CARGO,
  muzzleSpeed: 26,
  lifetimeTicks: TICKS_PER_SECOND * 1.6,
  force: { damage: 15, from: 40, to: 60, leastShare: 0.8 },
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
