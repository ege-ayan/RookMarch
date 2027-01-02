import type { Firearm } from "./firearm.ts";
import { CARGO } from "./mounted-arms.ts";

/** Breaks a hole into a wall that one can walk through. Whoever is hit is hurt by the body behind it. */
export const HORNS = {
  ...CARGO,
  blast: { damage: 0, metres: 1, armour: { front: 0, side: 0, rear: 0 }, nearArmour: 0, power: 4.2 },
} as const satisfies Firearm;
