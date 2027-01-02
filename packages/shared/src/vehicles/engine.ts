import type { TankTraits } from "./tank-traits.ts";

/** What all tanks of a match have in place of their own traits. */
export type Engine = Partial<
  Pick<TankTraits, "speed" | "reverseSpeed" | "acceleration" | "agility" | "turretRate" | "gunRate">
>;

export const STOCK_ENGINE: Engine = {};
/** No tank is fast enough for football as it was built, and on a pitch nobody should win by what they drive. */
export const FOOTBALL_ENGINE = {
  speed: 12,
  reverseSpeed: 7,
  acceleration: 7,
  agility: 1.35,
  turretRate: 1.8,
  gunRate: 0.9,
} as const satisfies Engine;
