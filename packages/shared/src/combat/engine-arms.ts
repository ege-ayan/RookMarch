import { TICKS_PER_SECOND } from "../rules.ts";
import type { Firearm } from "./firearm.ts";
import { CARGO } from "./mounted-arms.ts";
import { THROWN } from "./thrown-arms.ts";

const LITTLE_ARMOUR = { front: 100, side: 160, rear: 240 } as const;

/** Burns where it breaks. */
export const MOLOTOV = {
  ...THROWN,
  bounces: false,
  muzzleSpeed: 16,
  lifetimeTicks: TICKS_PER_SECOND * 5,
  blast: { damage: 40, metres: 3, armour: { front: 20, side: 40, rear: 80 }, nearArmour: 20, power: 0 },
  planeDamage: 10,
} as const satisfies Firearm;

/** Rings where it comes to rest. None of the dead has ever got over having to get up. */
export const ALARM_CLOCK = {
  ...THROWN,
  muzzleSpeed: 17,
  lifetimeTicks: TICKS_PER_SECOND * 1.2,
} as const satisfies Firearm;

/** How the alarm clock ends. */
export const CLOCKWORK = {
  ...CARGO,
  blast: { damage: 700, metres: 8, armour: LITTLE_ARMOUR, nearArmour: 40, power: 0 },
} as const satisfies Firearm;

/** A shell of the mortars that somebody has called for. */
export const BARRAGE = {
  ...CARGO,
  blast: { damage: 420, metres: 8, armour: LITTLE_ARMOUR, nearArmour: 60, power: 2.2 },
} as const satisfies Firearm;

/** One bomb, and nothing else for a while. */
export const BLOCKBUSTER = {
  ...CARGO,
  blast: { damage: 2600, metres: 20, armour: { front: 700, side: 900, rear: 1100 }, nearArmour: 900, power: 6 },
} as const satisfies Firearm;

/** Of an old cannon that somebody has filled with nails. */
export const GRAPESHOT = {
  ...CARGO,
  muzzleSpeed: 220,
  lifetimeTicks: TICKS_PER_SECOND / 3,
  force: { damage: 130, from: 25, to: 60, leastShare: 0.5 },
  blast: null,
  pierces: 6,
} as const satisfies Firearm;

/** Of the Clockwork Gunner, who never misses for long. */
export const CLOCK_GUN = {
  ...CARGO,
  muzzleSpeed: 700,
  lifetimeTicks: TICKS_PER_SECOND / 3,
  force: { damage: 42, from: 60, to: 120, leastShare: 0.7 },
  blast: null,
  pierces: 1,
} as const satisfies Firearm;
