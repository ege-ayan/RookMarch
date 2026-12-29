import { TICKS_PER_SECOND } from "../rules.ts";

/** What all weapons have in common that fire bullets from the shoulder or the hand. */
export const SMALL_ARM = {
  isAutomatic: false,
  loadsItself: false,
  lifetimeTicks: TICKS_PER_SECOND,
  bounces: false,
  blast: null,
  fuseMetres: 0,
  /** A box of ammunition is never far. */
  spares: 3,
  needsRest: false,
  hasScope: false,
  pellets: 1,
  pierces: 0,
  isBlade: false,
} as const;

export const SEMI_AUTOMATIC = {
  ...SMALL_ARM,
  muzzleSpeed: 850,
  spread: { aimed: 0.0005, hip: 0.022 },
  force: { damage: 50, from: 80, to: 200, leastShare: 0.7 },
  planeDamage: 12,
  spares: 5,
} as const;

/** A hit in the body kills and goes on into whoever stands behind, but the next shot takes a second. */
export const SCOPED = {
  ...SMALL_ARM,
  magazine: 5,
  /** 51 rounds a minute. */
  ticksPerShot: 70,
  reloadTicks: TICKS_PER_SECOND * 3.2,
  muzzleSpeed: 840,
  spread: { aimed: 0.0001, hip: 0.07 },
  force: { damage: 130, from: 220, to: 400, leastShare: 0.85 },
  planeDamage: 30,
  pierces: 2,
  hasScope: true,
} as const;

export const SUBMACHINE_GUN = {
  ...SMALL_ARM,
  isAutomatic: true,
  lifetimeTicks: TICKS_PER_SECOND * 1.5,
  planeDamage: 5,
} as const;

/** What a support soldier carries hits harder than any other automatic weapon, and through two people. */
export const MACHINE_GUN = { ...SMALL_ARM, isAutomatic: true, planeDamage: 15, pierces: 1 } as const;

export const PISTOL = {
  ...SMALL_ARM,
  /** 300 rounds a minute, for whoever has a quick finger. */
  ticksPerShot: 12,
  reloadTicks: TICKS_PER_SECOND * 1.6,
  lifetimeTicks: TICKS_PER_SECOND * 1.5,
  spread: { aimed: 0.004, hip: 0.018 },
  planeDamage: 4,
} as const;

/** Clears a room at once: sure to kill within 15 metres, and it still hurts everyone in the way at 40. */
export const SHOTGUN = {
  ...SMALL_ARM,
  lifetimeTicks: TICKS_PER_SECOND / 2,
  muzzleSpeed: 380,
  spread: { aimed: 0.055, hip: 0.08 },
  force: { damage: 28, from: 25, to: 80, leastShare: 0.4 },
  planeDamage: 1,
  pellets: 24,
} as const;

export const BLADE = {
  ...SMALL_ARM,
  magazine: 1,
  reloadTicks: 0,
  /** Is there within the tick, and gone after it. */
  lifetimeTicks: 1,
  spread: { aimed: 0, hip: 0 },
  planeDamage: 0,
  spares: null,
  isBlade: true,
} as const;

/** The speed of what must reach so many metres within its only tick. */
export function reaching(metres: number): number {
  return metres * TICKS_PER_SECOND;
}

/** A tube that a rocket leaves by its own force. Its holder carries only a few of them. */
export const LAUNCHER = {
  magazine: 1,
  ticksPerShot: TICKS_PER_SECOND / 2,
  isAutomatic: false,
  loadsItself: true,
  lifetimeTicks: TICKS_PER_SECOND * 5,
  bounces: false,
  force: null,
  blast: { damage: 240, metres: 7, armour: { front: 430, side: 620, rear: 880 }, nearArmour: 60, power: 5 },
  planeDamage: 400,
  fuseMetres: 0,
  spares: 3,
  needsRest: false,
  hasScope: false,
  pellets: 1,
  pierces: 0,
  isBlade: false,
} as const;
