import { TICKS_PER_SECOND } from "../rules.ts";
import type { Firearm } from "./firearm.ts";
import { CARGO } from "./mounted-arms.ts";

/** What all things have in common that are thrown by hand. How many of them a soldier has is in `utilities.ts`. */
const THROWN = {
  magazine: 1,
  ticksPerShot: 0,
  reloadTicks: 0,
  isAutomatic: false,
  loadsItself: false,
  bounces: true,
  spread: { aimed: 0, hip: 0 },
  force: null,
  blast: null,
  planeDamage: 0,
  fuseMetres: 0,
  spares: null,
  needsRest: false,
  hasScope: false,
  pellets: 1,
  pierces: 0,
  isBlade: false,
} as const;

/** Bursts into splinters. */
export const GRENADE = {
  ...THROWN,
  muzzleSpeed: 17,
  lifetimeTicks: TICKS_PER_SECOND * 3.5,
  blast: { damage: 220, metres: 9, armour: { front: 0, side: 0, rear: 0 }, nearArmour: 100, power: 2.5 },
  planeDamage: 80,
} as const satisfies Firearm;

/** Burns where it breaks. */
export const MOLOTOV = {
  ...THROWN,
  bounces: false,
  muzzleSpeed: 16,
  lifetimeTicks: TICKS_PER_SECOND * 5,
  blast: { damage: 40, metres: 3, armour: { front: 20, side: 40, rear: 80 }, nearArmour: 20, power: 0 },
  planeDamage: 10,
} as const satisfies Firearm;

/** Hides whoever is behind its cloud. */
export const SMOKE_GRENADE = {
  ...THROWN,
  muzzleSpeed: 17,
  lifetimeTicks: TICKS_PER_SECOND * 1.8,
} as const satisfies Firearm;

/** Is set down rather than thrown, and stands open where it comes to rest. */
export const AMMO_BOX = {
  ...THROWN,
  muzzleSpeed: 4,
  lifetimeTicks: TICKS_PER_SECOND,
} as const satisfies Firearm;

export const MEDICINE_BOX = AMMO_BOX;

/** Neither of these flies anywhere: what they do happens right in front of their owner. */
export const REPAIR_KIT = { ...THROWN, muzzleSpeed: 1, lifetimeTicks: 1 } as const satisfies Firearm;
export const SANDBAGS = REPAIR_KIT;

/** Whoever sees its colour from above knows what is wanted. */
export const SIGNAL_SMOKE = SMOKE_GRENADE;

/** Is laid, and waits there for somebody. */
export const BOUNCING_MINE = { ...AMMO_BOX, muzzleSpeed: 3 } as const satisfies Firearm;

/** One of the bombs that follow a signal. */
export const AIR_STRIKE = {
  ...CARGO,
  blast: { damage: 420, metres: 10, armour: { front: 300, side: 420, rear: 560 }, nearArmour: 260, power: 3.5 },
} as const satisfies Firearm;

/** Jumps up to the chest before it bursts. */
export const MINE_BURST = {
  ...CARGO,
  blast: { damage: 190, metres: 7, armour: { front: 0, side: 0, rear: 0 }, nearArmour: 20, power: 0.6 },
} as const satisfies Firearm;
