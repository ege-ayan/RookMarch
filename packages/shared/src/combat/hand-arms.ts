import { TICKS_PER_SECOND } from "../rules.ts";
import type { Firearm } from "./firearm.ts";

/** What all weapons have in common that fire bullets from the shoulder or the hand. */
const SMALL_ARM = {
  isAutomatic: false,
  loadsItself: false,
  lifetimeTicks: TICKS_PER_SECOND,
  bounces: false,
  blast: null,
  fuseMetres: 0,
  spares: null,
  needsRest: false,
  hasScope: false,
  pellets: 1,
  isBlade: false,
} as const;

const SEMI_AUTOMATIC = {
  ...SMALL_ARM,
  muzzleSpeed: 850,
  spread: { aimed: 0.0005, hip: 0.022 },
  force: { damage: 50, from: 80, to: 200, leastShare: 0.7 },
  planeDamage: 12,
} as const;

/** A hit in the chest kills, but the next shot takes more than a second. */
const BOLT_ACTION = {
  ...SMALL_ARM,
  magazine: 5,
  /** 46 rounds a minute. */
  ticksPerShot: 78,
  reloadTicks: TICKS_PER_SECOND * 2.9,
  muzzleSpeed: 840,
  spread: { aimed: 0.0004, hip: 0.032 },
  force: { damage: 100, from: 90, to: 220, leastShare: 0.75 },
  planeDamage: 24,
} as const;

const SCOPED = {
  ...BOLT_ACTION,
  reloadTicks: TICKS_PER_SECOND * 3.4,
  spread: { aimed: 0.0001, hip: 0.07 },
  force: { damage: 100, from: 200, to: 360, leastShare: 0.8 },
  hasScope: true,
} as const;

const SUBMACHINE_GUN = {
  ...SMALL_ARM,
  isAutomatic: true,
  lifetimeTicks: TICKS_PER_SECOND * 1.5,
  planeDamage: 5,
} as const;

const MACHINE_GUN = { ...SMALL_ARM, isAutomatic: true, planeDamage: 12 } as const;

const PISTOL = {
  ...SMALL_ARM,
  /** 300 rounds a minute, for whoever has a quick finger. */
  ticksPerShot: 12,
  reloadTicks: TICKS_PER_SECOND * 1.6,
  lifetimeTicks: TICKS_PER_SECOND * 1.5,
  spread: { aimed: 0.004, hip: 0.018 },
  planeDamage: 4,
} as const;

/** Deadly across a room and harmless across a street. The damage is that of each pellet. */
const SHOTGUN = {
  ...SMALL_ARM,
  lifetimeTicks: TICKS_PER_SECOND / 2,
  muzzleSpeed: 380,
  spread: { aimed: 0.038, hip: 0.05 },
  force: { damage: 15, from: 7, to: 28, leastShare: 0.2 },
  planeDamage: 1,
  pellets: 9,
} as const;

const BLADE_REACH_METRES = 2.2;
const BLADE = {
  ...SMALL_ARM,
  magazine: 1,
  reloadTicks: 0,
  /** Is there within the tick, and gone after it. */
  muzzleSpeed: BLADE_REACH_METRES * TICKS_PER_SECOND,
  lifetimeTicks: 1,
  spread: { aimed: 0, hip: 0 },
  planeDamage: 0,
  isBlade: true,
} as const;

/** Any weapon that is no blade, turned around. How hard it strikes is up to the weapon. */
export const BUTT = {
  ...BLADE,
  ticksPerShot: 44,
  force: { damage: 55, from: 3, to: 4, leastShare: 1 },
} as const satisfies Firearm;

/** A tube that a rocket leaves by its own force. Its holder carries only a few of them. */
const LAUNCHER = {
  magazine: 1,
  ticksPerShot: TICKS_PER_SECOND / 2,
  isAutomatic: false,
  loadsItself: true,
  lifetimeTicks: TICKS_PER_SECOND * 5,
  bounces: false,
  force: null,
  blast: { damage: 120, metres: 4, armour: { front: 350, side: 500, rear: 700 }, nearArmour: 0, power: 4 },
  planeDamage: 400,
  fuseMetres: 0,
  spares: 4,
  needsRest: false,
  hasScope: false,
  pellets: 1,
  isBlade: false,
} as const;

/** The only semi-automatic rifle that was every rifleman's own. Quicker than those of the others. */
export const GARAND = {
  ...SEMI_AUTOMATIC,
  magazine: 8,
  /** 240 rounds a minute. */
  ticksPerShot: 15,
  reloadTicks: TICKS_PER_SECOND * 2.1,
} as const satisfies Firearm;

export const GEWEHR_43 = {
  ...SEMI_AUTOMATIC,
  magazine: 10,
  /** 225 rounds a minute. */
  ticksPerShot: 16,
  reloadTicks: TICKS_PER_SECOND * 2.5,
  muzzleSpeed: 775,
} as const satisfies Firearm;

export const SPRINGFIELD = BOLT_ACTION satisfies Firearm;
export const KAR98K = { ...BOLT_ACTION, muzzleSpeed: 760 } as const satisfies Firearm;
export const SPRINGFIELD_SCOPED = SCOPED satisfies Firearm;
export const KAR98K_SCOPED = { ...SCOPED, muzzleSpeed: 760 } as const satisfies Firearm;

export const THOMPSON = {
  ...SUBMACHINE_GUN,
  magazine: 30,
  /** 720 rounds a minute. */
  ticksPerShot: 5,
  reloadTicks: TICKS_PER_SECOND * 2.3,
  muzzleSpeed: 330,
  spread: { aimed: 0.007, hip: 0.016 },
  force: { damage: 26, from: 15, to: 70, leastShare: 0.5 },
} as const satisfies Firearm;

/** Slower and steadier than the Thompson. */
export const MP40 = {
  ...SUBMACHINE_GUN,
  magazine: 32,
  /** 514 rounds a minute. */
  ticksPerShot: 7,
  reloadTicks: TICKS_PER_SECOND * 2.5,
  muzzleSpeed: 380,
  spread: { aimed: 0.005, hip: 0.018 },
  force: { damage: 34, from: 15, to: 80, leastShare: 0.5 },
} as const satisfies Firearm;

/** Light enough to fire standing, but its magazine is soon empty. */
export const BAR = {
  ...MACHINE_GUN,
  magazine: 20,
  /** 600 rounds a minute. */
  ticksPerShot: 6,
  reloadTicks: TICKS_PER_SECOND * 2.8,
  muzzleSpeed: 820,
  spread: { aimed: 0.0025, hip: 0.04 },
  force: { damage: 34, from: 60, to: 180, leastShare: 0.6 },
} as const satisfies Firearm;

/** Nothing fires faster, and nobody hits anything with it standing. */
export const MG42 = {
  ...MACHINE_GUN,
  magazine: 50,
  /** 1200 rounds a minute. */
  ticksPerShot: 3,
  reloadTicks: TICKS_PER_SECOND * 4.2,
  muzzleSpeed: 755,
  spread: { aimed: 0.004, hip: 0.05 },
  force: { damage: 20, from: 60, to: 180, leastShare: 0.6 },
  needsRest: true,
} as const satisfies Firearm;

/** Six shots, each of which takes a pull of the pump. */
export const TRENCH_GUN = {
  ...SHOTGUN,
  magazine: 6,
  /** 75 rounds a minute. */
  ticksPerShot: 48,
  reloadTicks: TICKS_PER_SECOND * 3.4,
} as const satisfies Firearm;

/** Two shots as quick as one likes, and then it is empty. */
export const DRILLING = {
  ...SHOTGUN,
  magazine: 2,
  ticksPerShot: 16,
  reloadTicks: TICKS_PER_SECOND * 1.9,
} as const satisfies Firearm;

/** Two blows kill. */
export const SPADE = {
  ...BLADE,
  ticksPerShot: 36,
  force: { damage: 60, from: 3, to: 4, leastShare: 1 },
} as const satisfies Firearm;

/** One stab in the chest kills, but it must get there. */
export const KNIFE = {
  ...BLADE,
  ticksPerShot: 40,
  force: { damage: 100, from: 3, to: 4, leastShare: 1 },
} as const satisfies Firearm;

export const COLT = {
  ...PISTOL,
  magazine: 7,
  muzzleSpeed: 255,
  force: { damage: 40, from: 12, to: 50, leastShare: 0.5 },
} as const satisfies Firearm;

export const LUGER = {
  ...PISTOL,
  magazine: 8,
  muzzleSpeed: 350,
  force: { damage: 36, from: 15, to: 60, leastShare: 0.5 },
} as const satisfies Firearm;

export const BAZOOKA = {
  ...LAUNCHER,
  reloadTicks: TICKS_PER_SECOND * 5,
  muzzleSpeed: 85,
  spread: { aimed: 0.002, hip: 0.03 },
} as const satisfies Firearm;

/** Its rocket is faster, but heavier to load. */
export const PANZERSCHRECK = {
  ...LAUNCHER,
  reloadTicks: TICKS_PER_SECOND * 5.8,
  muzzleSpeed: 105,
  spread: { aimed: 0.0025, hip: 0.034 },
} as const satisfies Firearm;

export const SVT_40 = {
  ...SEMI_AUTOMATIC,
  magazine: 10,
  /** 225 rounds a minute. */
  ticksPerShot: 16,
  reloadTicks: TICKS_PER_SECOND * 2.5,
  muzzleSpeed: 830,
} as const satisfies Firearm;

export const MOSIN = { ...BOLT_ACTION, muzzleSpeed: 865 } as const satisfies Firearm;
export const MOSIN_SCOPED = { ...SCOPED, muzzleSpeed: 865 } as const satisfies Firearm;

/** Its drum holds more than twice what others have, but takes long to change. */
export const PPSH = {
  ...SUBMACHINE_GUN,
  magazine: 71,
  /** 900 rounds a minute. */
  ticksPerShot: 4,
  reloadTicks: TICKS_PER_SECOND * 3.6,
  muzzleSpeed: 490,
  spread: { aimed: 0.007, hip: 0.018 },
  force: { damage: 22, from: 15, to: 65, leastShare: 0.5 },
} as const satisfies Firearm;

/** As slow as it is steady. */
export const DP_27 = {
  ...MACHINE_GUN,
  magazine: 47,
  /** 514 rounds a minute. */
  ticksPerShot: 7,
  reloadTicks: TICKS_PER_SECOND * 3.8,
  muzzleSpeed: 840,
  spread: { aimed: 0.003, hip: 0.046 },
  force: { damage: 34, from: 60, to: 180, leastShare: 0.6 },
  needsRest: true,
} as const satisfies Firearm;

export const TOZ_B = {
  ...SHOTGUN,
  magazine: 2,
  ticksPerShot: 16,
  reloadTicks: TICKS_PER_SECOND * 1.9,
} as const satisfies Firearm;

export const TOKAREV = {
  ...PISTOL,
  magazine: 8,
  muzzleSpeed: 420,
  force: { damage: 34, from: 18, to: 65, leastShare: 0.5 },
} as const satisfies Firearm;

/** An anti-tank rifle: each shot does little, but it hits at once, from afar, and the next one is ready. */
export const PTRS = {
  ...LAUNCHER,
  magazine: 5,
  ticksPerShot: TICKS_PER_SECOND * 0.65,
  reloadTicks: TICKS_PER_SECOND * 3.5,
  muzzleSpeed: 1000,
  lifetimeTicks: TICKS_PER_SECOND,
  spread: { aimed: 0.0006, hip: 0.06 },
  blast: { damage: 110, metres: 0.7, armour: { front: 80, side: 140, rear: 200 }, nearArmour: 0, power: 1 },
  planeDamage: 160,
  spares: 2,
  needsRest: true,
} as const satisfies Firearm;
