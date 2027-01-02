import { TICKS_PER_SECOND } from "../rules.ts";
import {
  BLADE,
  LAUNCHER,
  MACHINE_GUN,
  PISTOL,
  reaching,
  SEMI_AUTOMATIC,
  SHOTGUN,
  SMALL_ARM,
  SUBMACHINE_GUN,
} from "./arm-presets.ts";
import type { Firearm } from "./firearm.ts";

/** Weapons that no trade is given and anybody may choose. */

/** Cheap in every way, and it fires. */
export const STEN = {
  ...SUBMACHINE_GUN,
  magazine: 32,
  ticksPerShot: 6,
  reloadTicks: TICKS_PER_SECOND * 2.2,
  muzzleSpeed: 365,
  spread: { aimed: 0.007, hip: 0.019 },
  force: { damage: 30, from: 15, to: 75, leastShare: 0.5 },
} as const satisfies Firearm;

/** So slow that every round can be placed. */
export const GREASE_GUN = {
  ...SUBMACHINE_GUN,
  magazine: 30,
  ticksPerShot: 8,
  reloadTicks: TICKS_PER_SECOND * 2.3,
  muzzleSpeed: 280,
  spread: { aimed: 0.005, hip: 0.015 },
  force: { damage: 40, from: 14, to: 65, leastShare: 0.5 },
} as const satisfies Firearm;

export const M1_CARBINE = {
  ...SEMI_AUTOMATIC,
  magazine: 15,
  ticksPerShot: 10,
  reloadTicks: TICKS_PER_SECOND * 1.8,
  muzzleSpeed: 600,
  spread: { aimed: 0.0012, hip: 0.014 },
  force: { damage: 42, from: 50, to: 150, leastShare: 0.6 },
  spares: 4,
} as const satisfies Firearm;

/** Six arguments, and then a long silence. */
export const WEBLEY = {
  ...PISTOL,
  magazine: 6,
  ticksPerShot: 18,
  reloadTicks: TICKS_PER_SECOND * 2.4,
  muzzleSpeed: 190,
  spread: { aimed: 0.003, hip: 0.02 },
  force: { damage: 82, from: 15, to: 60, leastShare: 0.6 },
  pierces: 1,
} as const satisfies Firearm;

/** A pistol that does not know when to stop. */
export const MAUSER_C96 = {
  ...PISTOL,
  isAutomatic: true,
  magazine: 20,
  ticksPerShot: 4,
  reloadTicks: TICKS_PER_SECOND * 2,
  muzzleSpeed: 440,
  spread: { aimed: 0.009, hip: 0.026 },
  force: { damage: 24, from: 14, to: 60, leastShare: 0.5 },
} as const satisfies Firearm;

/** Two barrels and hardly any of either. Whatever stands within arm's reach is gone. */
export const SAWN_OFF = {
  ...SHOTGUN,
  magazine: 2,
  ticksPerShot: 12,
  reloadTicks: TICKS_PER_SECOND * 1.7,
  spread: { aimed: 0.1, hip: 0.12 },
  force: { damage: 34, from: 9, to: 30, leastShare: 0.2 },
  pellets: 28,
  spares: 5,
} as const satisfies Firearm;

export const AUTO_5 = {
  ...SHOTGUN,
  magazine: 5,
  ticksPerShot: 24,
  reloadTicks: TICKS_PER_SECOND * 3,
  pellets: 16,
  spares: 4,
} as const satisfies Firearm;

/** Half a rifle and half a submachine gun, and better than both. */
export const STG_44 = {
  ...SUBMACHINE_GUN,
  magazine: 30,
  ticksPerShot: 7,
  reloadTicks: TICKS_PER_SECOND * 2.4,
  muzzleSpeed: 685,
  spread: { aimed: 0.0018, hip: 0.018 },
  force: { damage: 42, from: 50, to: 160, leastShare: 0.65 },
  spares: 2,
} as const satisfies Firearm;

export const FG_42 = {
  ...MACHINE_GUN,
  magazine: 20,
  ticksPerShot: 5,
  reloadTicks: TICKS_PER_SECOND * 2.3,
  muzzleSpeed: 740,
  spread: { aimed: 0.0024, hip: 0.024 },
  force: { damage: 40, from: 80, to: 200, leastShare: 0.7 },
  spares: 5,
} as const satisfies Firearm;

/** Its magazine sits on top, and hardly a round of it goes astray. */
export const BREN = {
  ...MACHINE_GUN,
  magazine: 30,
  ticksPerShot: 7,
  reloadTicks: TICKS_PER_SECOND * 2.7,
  muzzleSpeed: 745,
  spread: { aimed: 0.001, hip: 0.022 },
  force: { damage: 58, from: 100, to: 240, leastShare: 0.75 },
  needsRest: true,
  spares: 4,
} as const satisfies Firearm;

/** Meant for a tripod. */
export const BROWNING = {
  ...MACHINE_GUN,
  magazine: 150,
  ticksPerShot: 6,
  reloadTicks: TICKS_PER_SECOND * 5.5,
  muzzleSpeed: 850,
  spread: { aimed: 0.004, hip: 0.022 },
  force: { damage: 48, from: 100, to: 240, leastShare: 0.75 },
  pierces: 2,
  spares: 1,
  needsRest: true,
} as const satisfies Firearm;

export const PANZERFAUST = {
  ...LAUNCHER,
  reloadTicks: TICKS_PER_SECOND * 3.4,
  muzzleSpeed: 60,
  spread: { aimed: 0.004, hip: 0.03 },
  blast: { damage: 420, metres: 8, armour: { front: 520, side: 700, rear: 900 }, nearArmour: 80, power: 5 },
  spares: 1,
} as const satisfies Firearm;

/** Small grenades, one after the other. */
export const GRENADE_PISTOL = {
  ...LAUNCHER,
  reloadTicks: TICKS_PER_SECOND * 1.5,
  muzzleSpeed: 45,
  spread: { aimed: 0.004, hip: 0.02 },
  blast: { damage: 210, metres: 6, armour: { front: 40, side: 80, rear: 120 }, nearArmour: 20, power: 1.6 },
  planeDamage: 80,
  spares: 4,
} as const satisfies Firearm;

/** Bites into two at a time. */
export const AXE = {
  ...BLADE,
  muzzleSpeed: reaching(3.4),
  ticksPerShot: 48,
  force: { damage: 200, from: 4, to: 5, leastShare: 1 },
  pierces: 2,
} as const satisfies Firearm;

export const SABRE = {
  ...BLADE,
  muzzleSpeed: reaching(3.9),
  ticksPerShot: 24,
  force: { damage: 95, from: 4, to: 5, leastShare: 1 },
  pierces: 2,
} as const satisfies Firearm;

/** Whoever is still on their feet after it stands somewhere else. */
export const SLEDGEHAMMER = {
  ...BLADE,
  muzzleSpeed: reaching(3.4),
  ticksPerShot: 66,
  force: { damage: 430, from: 4, to: 5, leastShare: 1 },
  pierces: 3,
} as const satisfies Firearm;

/** A stream that goes through everybody and lets them burn. */
export const FLAMETHROWER = {
  ...SMALL_ARM,
  isAutomatic: true,
  magazine: 120,
  ticksPerShot: 3,
  reloadTicks: TICKS_PER_SECOND * 4,
  muzzleSpeed: 27,
  lifetimeTicks: TICKS_PER_SECOND * 0.65,
  spread: { aimed: 0.05, hip: 0.07 },
  force: { damage: 12, from: 10, to: 18, leastShare: 0.5 },
  planeDamage: 1,
  pellets: 3,
  pierces: 8,
} as const satisfies Firearm;
