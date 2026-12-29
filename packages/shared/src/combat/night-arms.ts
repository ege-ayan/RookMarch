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

/** What the stores of the night have. Some of it can be had by day as well. */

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

/** Meant for a tripod. At night nobody minds. */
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
  nightSpares: 6,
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
  nightSpares: 14,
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

/** The longest reach that a farm has. */
export const PITCHFORK = {
  ...BLADE,
  muzzleSpeed: reaching(4.7),
  ticksPerShot: 38,
  force: { damage: 150, from: 5, to: 6, leastShare: 1 },
  pierces: 2,
} as const satisfies Firearm;

/** Below are the things that somebody has built at night, out of what lay about. */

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

/** Lightning that jumps from one of them to the next. */
export const ARC_LAMP = {
  ...SMALL_ARM,
  magazine: 12,
  ticksPerShot: 22,
  reloadTicks: TICKS_PER_SECOND * 3,
  muzzleSpeed: 900,
  spread: { aimed: 0.002, hip: 0.012 },
  force: { damage: 170, from: 60, to: 120, leastShare: 0.8 },
  planeDamage: 40,
} as const satisfies Firearm;

/** A gale from a cold store. Whoever stands in it for long stands still. */
export const ICEBOX = {
  ...SMALL_ARM,
  isAutomatic: true,
  magazine: 90,
  ticksPerShot: 4,
  reloadTicks: TICKS_PER_SECOND * 3.4,
  muzzleSpeed: 32,
  lifetimeTicks: TICKS_PER_SECOND * 0.5,
  spread: { aimed: 0.07, hip: 0.09 },
  force: { damage: 7, from: 10, to: 16, leastShare: 0.6 },
  planeDamage: 1,
  pellets: 4,
  pierces: 8,
} as const satisfies Firearm;

/** A church bell with a trigger. What stands before it does not stand there any more. */
export const THUNDER_BELL = {
  ...SMALL_ARM,
  magazine: 4,
  ticksPerShot: 50,
  reloadTicks: TICKS_PER_SECOND * 4.4,
  muzzleSpeed: 70,
  lifetimeTicks: TICKS_PER_SECOND * 0.25,
  spread: { aimed: 0.3, hip: 0.34 },
  force: { damage: 70, from: 9, to: 18, leastShare: 0.4 },
  planeDamage: 4,
  pellets: 30,
  pierces: 10,
} as const satisfies Firearm;

/** Carpenters built it. It fastens feet to the floor. */
export const NAILER = {
  ...SUBMACHINE_GUN,
  magazine: 60,
  ticksPerShot: 4,
  reloadTicks: TICKS_PER_SECOND * 2.6,
  muzzleSpeed: 170,
  spread: { aimed: 0.006, hip: 0.018 },
  force: { damage: 38, from: 20, to: 60, leastShare: 0.6 },
  pierces: 1,
} as const satisfies Firearm;

/** Last year's harvest, filled with this year's powder. */
export const TURNIP_GUN = {
  ...LAUNCHER,
  magazine: 6,
  ticksPerShot: 24,
  reloadTicks: TICKS_PER_SECOND * 3.6,
  muzzleSpeed: 25,
  lifetimeTicks: TICKS_PER_SECOND * 1.5,
  bounces: true,
  spread: { aimed: 0.008, hip: 0.03 },
  blast: { damage: 280, metres: 6.5, armour: { front: 60, side: 100, rear: 160 }, nearArmour: 40, power: 0.6 },
  spares: 8,
} as const satisfies Firearm;

/** Blades of the mill, sent through everybody in the room. */
export const SAWMILL = {
  ...SMALL_ARM,
  magazine: 8,
  ticksPerShot: 30,
  reloadTicks: TICKS_PER_SECOND * 3.4,
  muzzleSpeed: 55,
  lifetimeTicks: TICKS_PER_SECOND * 2.5,
  spread: { aimed: 0.002, hip: 0.012 },
  force: { damage: 230, from: 40, to: 90, leastShare: 0.8 },
  planeDamage: 60,
  pierces: 12,
} as const satisfies Firearm;

/** The gun that everybody was afraid of, sawn down until one person could lift it. */
export const POCKET_88 = {
  ...LAUNCHER,
  magazine: 3,
  ticksPerShot: 55,
  reloadTicks: TICKS_PER_SECOND * 4.8,
  muzzleSpeed: 320,
  spread: { aimed: 0.001, hip: 0.02 },
  blast: { damage: 760, metres: 7.5, armour: { front: 700, side: 900, rear: 1100 }, nearArmour: 120, power: 3 },
  spares: 6,
} as const satisfies Firearm;

/** It was somebody's before. They will want it back. */
export const SCYTHE = {
  ...BLADE,
  muzzleSpeed: reaching(4.5),
  ticksPerShot: 34,
  force: { damage: 420, from: 5, to: 6, leastShare: 1 },
  pierces: 8,
} as const satisfies Firearm;

/** A searchlight that has been told what it is looking for. */
export const MOONBEAM = {
  ...SMALL_ARM,
  isAutomatic: true,
  magazine: 200,
  ticksPerShot: 2,
  reloadTicks: TICKS_PER_SECOND * 3.6,
  muzzleSpeed: 1200,
  spread: { aimed: 0, hip: 0.002 },
  force: { damage: 20, from: 100, to: 200, leastShare: 0.9 },
  planeDamage: 10,
  pierces: 20,
} as const satisfies Firearm;

/** Twelve small rockets, which nobody has ever fired singly. */
export const POCKET_ORGAN = {
  ...LAUNCHER,
  isAutomatic: true,
  magazine: 12,
  ticksPerShot: 7,
  reloadTicks: TICKS_PER_SECOND * 5.6,
  muzzleSpeed: 48,
  spread: { aimed: 0.045, hip: 0.07 },
  blast: { damage: 200, metres: 5.5, armour: { front: 100, side: 160, rear: 240 }, nearArmour: 30, power: 1.4 },
  planeDamage: 120,
  spares: 5,
} as const satisfies Firearm;

/** Nobody has ever looked inside for long. */
export const BEEHIVE = {
  ...SMALL_ARM,
  magazine: 6,
  ticksPerShot: 36,
  reloadTicks: TICKS_PER_SECOND * 3,
  muzzleSpeed: 32,
  lifetimeTicks: TICKS_PER_SECOND * 1.3,
  spread: { aimed: 0.14, hip: 0.17 },
  force: { damage: 32, from: 30, to: 60, leastShare: 0.7 },
  planeDamage: 1,
  pellets: 14,
  pierces: 3,
} as const satisfies Firearm;
