import { TICKS_PER_SECOND } from "../rules.ts";
import type { Firearm } from "./firearm.ts";
import { BOMB } from "./mounted-arms.ts";

const NO_ARMOUR = { front: 0, side: 0, rear: 0 } as const;

/** Breaks a hole into a wall that one can walk through. Whoever is hit is hurt by the body behind it. */
export const HORNS = {
  ...BOMB,
  magazine: 1,
  blast: { damage: 0, metres: 1, armour: NO_ARMOUR, nearArmour: 0, power: 4.2 },
} as const satisfies Firearm;

/** Only splashes. What it does to whom is up to the night. */
export const BILE = {
  ...HORNS,
  blast: { damage: 0, metres: 1, armour: NO_ARMOUR, nearArmour: 0, power: 0 },
} as const satisfies Firearm;

/** Slow enough to be seen coming, and enough for a wall. */
export const IRON_GUN = {
  ...BOMB,
  magazine: 1,
  muzzleSpeed: 48,
  lifetimeTicks: TICKS_PER_SECOND * 4,
  blast: { damage: 75, metres: 4.5, armour: { front: 200, side: 300, rear: 400 }, nearArmour: 0, power: 5 },
} as const satisfies Firearm;
