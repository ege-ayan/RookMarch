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
  pierces: 0,
  isBlade: false,
} as const;

const SEMI_AUTOMATIC = {
  ...SMALL_ARM,
  muzzleSpeed: 850,
  spread: { aimed: 0.0005, hip: 0.022 },
  force: { damage: 50, from: 80, to: 200, leastShare: 0.7 },
  planeDamage: 12,
} as const;

/** A hit in the body kills and goes on into whoever stands behind, but the next shot takes a second. */
const BOLT_ACTION = {
  ...SMALL_ARM,
  magazine: 5,
  /** 62 rounds a minute. */
  ticksPerShot: 58,
  reloadTicks: TICKS_PER_SECOND * 2.5,
  muzzleSpeed: 840,
  spread: { aimed: 0.0003, hip: 0.02 },
  force: { damage: 115, from: 140, to: 300, leastShare: 0.8 },
  planeDamage: 30,
  pierces: 1,
} as const;

const SCOPED = {
  ...BOLT_ACTION,
  /** 51 rounds a minute. */
  ticksPerShot: 70,
  reloadTicks: TICKS_PER_SECOND * 3.2,
  spread: { aimed: 0.0001, hip: 0.07 },
  force: { damage: 130, from: 220, to: 400, leastShare: 0.85 },
  pierces: 2,
  hasScope: true,
} as const;

const SUBMACHINE_GUN = {
  ...SMALL_ARM,
  isAutomatic: true,
  lifetimeTicks: TICKS_PER_SECOND * 1.5,
  planeDamage: 5,
} as const;

/** What a support soldier carries hits harder than any other automatic weapon, and through two people. */
const MACHINE_GUN = { ...SMALL_ARM, isAutomatic: true, planeDamage: 15, pierces: 1 } as const;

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
/** Clears a room at once: sure to kill within 15 metres, and it still hurts everyone in the way at 40. */
const SHOTGUN = {
  ...SMALL_ARM,
  lifetimeTicks: TICKS_PER_SECOND / 2,
  muzzleSpeed: 380,
  spread: { aimed: 0.055, hip: 0.08 },
  force: { damage: 28, from: 25, to: 80, leastShare: 0.4 },
  planeDamage: 1,
  pellets: 24,
} as const;

const BLADE = {
  ...SMALL_ARM,
  magazine: 1,
  reloadTicks: 0,
  /** Is there within the tick, and gone after it. */
  lifetimeTicks: 1,
  spread: { aimed: 0, hip: 0 },
  planeDamage: 0,
  isBlade: true,
} as const;

/** The speed of what must reach so many metres within its only tick. */
function reaching(metres: number): number {
  return metres * TICKS_PER_SECOND;
}

/** Any weapon that is no blade, turned around. How hard it strikes is up to the weapon. */
export const BUTT = {
  ...BLADE,
  muzzleSpeed: reaching(3.1),
  ticksPerShot: 44,
  force: { damage: 65, from: 4, to: 5, leastShare: 1 },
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
  blast: { damage: 240, metres: 7, armour: { front: 430, side: 620, rear: 880 }, nearArmour: 60, power: 5 },
  planeDamage: 400,
  fuseMetres: 0,
  spares: 4,
  needsRest: false,
  hasScope: false,
  pellets: 1,
  pierces: 0,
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
  spread: { aimed: 0.0013, hip: 0.022 },
  force: { damage: 44, from: 90, to: 220, leastShare: 0.7 },
} as const satisfies Firearm;

/** Nothing fires faster. It wants a knee on the ground, but whoever aims standing hits what is near. */
export const MG42 = {
  ...MACHINE_GUN,
  magazine: 50,
  /** 1200 rounds a minute. */
  ticksPerShot: 3,
  reloadTicks: TICKS_PER_SECOND * 4.2,
  muzzleSpeed: 755,
  spread: { aimed: 0.0022, hip: 0.028 },
  force: { damage: 28, from: 90, to: 220, leastShare: 0.7 },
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

/** One blow kills, wherever it lands, and sweeps on into whoever stands beside. It takes a while to swing it again. */
export const SPADE = {
  ...BLADE,
  muzzleSpeed: reaching(3.6),
  ticksPerShot: 46,
  force: { damage: 130, from: 4, to: 5, leastShare: 1 },
  pierces: 1,
} as const satisfies Firearm;

/** Leaves hardly anyone alive, and nobody who is stabbed in the back. Quicker than a spade. */
export const KNIFE = {
  ...BLADE,
  muzzleSpeed: reaching(3.1),
  ticksPerShot: 30,
  force: { damage: 80, from: 4, to: 5, leastShare: 1 },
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
  spread: { aimed: 0.0015, hip: 0.026 },
  force: { damage: 46, from: 90, to: 220, leastShare: 0.7 },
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

/**
 * An anti-tank rifle: each shot does little to a tank, but it hits at once, from afar, and the next one is ready.
 * It goes through a whole row of people.
 */
export const PTRS = {
  ...LAUNCHER,
  magazine: 5,
  ticksPerShot: TICKS_PER_SECOND * 0.65,
  reloadTicks: TICKS_PER_SECOND * 3.5,
  muzzleSpeed: 1000,
  lifetimeTicks: TICKS_PER_SECOND,
  spread: { aimed: 0.0006, hip: 0.06 },
  force: { damage: 170, from: 200, to: 500, leastShare: 0.8, armour: { front: 105, side: 180, rear: 260 } },
  blast: null,
  pierces: 4,
  planeDamage: 160,
  spares: 2,
  needsRest: true,
} as const satisfies Firearm;
