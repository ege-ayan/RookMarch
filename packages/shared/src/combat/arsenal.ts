import { TICKS_PER_SECOND } from "../rules.ts";

export const Weapon = {
  rifle: 0,
  launcher: 1,
  machineGun: 2,
  cannon: 3,
  wingGuns: 4,
  bomb: 5,
  flak: 6,
  grenade: 7,
  submachineGun: 8,
  lightMachineGun: 9,
} as const;
export type Weapon = (typeof Weapon)[keyof typeof Weapon];

/** What a weapon does to whom it hits. Damage sinks evenly between the two distances, to `leastShare` of it. */
export type BulletForce = { damage: number; from: number; to: number; leastShare: number };

/**
 * What a weapon does where it bursts: `damage` in the middle, sinking to nothing at `metres`. So does
 * `nearArmour`, for tanks that are not hit themselves. `power` is what it breaks blocks with.
 */
export type Blast = { damage: number; metres: number; armour: ArmourDamage; nearArmour: number; power: number };

/** What a direct hit takes from a tank, by the side that is hit. */
export type ArmourDamage = { front: number; side: number; rear: number };

export type Firearm = {
  magazine: number;
  ticksPerShot: number;
  reloadTicks: number;
  /** Goes on firing while the trigger is held. */
  isAutomatic: boolean;
  /** Is loaded again as soon as it is empty. */
  loadsItself: boolean;
  /** Metres per second. */
  muzzleSpeed: number;
  /** Long enough to leave the map, or the fuse of what bounces. */
  lifetimeTicks: number;
  /** Bounces off blocks and bursts at the end of its time, not where it hits. */
  bounces: boolean;
  /** How far a shot may stray, in radians. */
  spread: { aimed: number; hip: number };
  /** Null for what bursts. */
  force: BulletForce | null;
  /** Null for what does not burst. */
  blast: Blast | null;
  /** What a hit takes from an aircraft. */
  planeDamage: number;
  /** A shell with a fuse goes off this many metres from an aircraft. 0 for what must hit it. */
  fuseMetres: number;
};

/** A semi-automatic rifle for medium range, modelled on the M1 Garand. */
export const RIFLE = {
  magazine: 8,
  /** 240 rounds a minute. */
  ticksPerShot: TICKS_PER_SECOND / 4,
  reloadTicks: TICKS_PER_SECOND * 2.1,
  isAutomatic: false,
  loadsItself: false,
  muzzleSpeed: 850,
  lifetimeTicks: TICKS_PER_SECOND,
  bounces: false,
  spread: { aimed: 0.0005, hip: 0.022 },
  force: { damage: 50, from: 80, to: 200, leastShare: 0.7 },
  blast: null,
  planeDamage: 12,
  fuseMetres: 0,
} as const satisfies Firearm;

/** For close range and from the hip, modelled on the Thompson. */
export const SUBMACHINE_GUN = {
  magazine: 30,
  /** 720 rounds a minute. */
  ticksPerShot: 5,
  reloadTicks: TICKS_PER_SECOND * 2.3,
  isAutomatic: true,
  loadsItself: false,
  muzzleSpeed: 330,
  lifetimeTicks: TICKS_PER_SECOND * 1.5,
  bounces: false,
  spread: { aimed: 0.007, hip: 0.016 },
  force: { damage: 26, from: 15, to: 70, leastShare: 0.5 },
  blast: null,
  planeDamage: 5,
  fuseMetres: 0,
} as const satisfies Firearm;

/** Holds a street, but only through its sights. Modelled on the BAR. */
export const LIGHT_MACHINE_GUN = {
  magazine: 20,
  /** 514 rounds a minute. */
  ticksPerShot: 7,
  reloadTicks: TICKS_PER_SECOND * 2.8,
  isAutomatic: true,
  loadsItself: false,
  muzzleSpeed: 820,
  lifetimeTicks: TICKS_PER_SECOND,
  bounces: false,
  spread: { aimed: 0.0025, hip: 0.04 },
  force: { damage: 34, from: 60, to: 180, leastShare: 0.6 },
  blast: null,
  planeDamage: 12,
  fuseMetres: 0,
} as const satisfies Firearm;

/** The rocket launcher that everyone carries for now, modelled on the Bazooka. */
export const LAUNCHER = {
  magazine: 1,
  ticksPerShot: TICKS_PER_SECOND / 2,
  reloadTicks: TICKS_PER_SECOND * 5,
  isAutomatic: false,
  loadsItself: true,
  muzzleSpeed: 85,
  lifetimeTicks: TICKS_PER_SECOND * 5,
  bounces: false,
  spread: { aimed: 0.002, hip: 0.03 },
  force: null,
  blast: { damage: 120, metres: 4, armour: { front: 350, side: 500, rear: 700 }, nearArmour: 0, power: 4 },
  planeDamage: 400,
  fuseMetres: 0,
} as const satisfies Firearm;

/** On top of a tank, for its second seat. */
export const MACHINE_GUN = {
  magazine: 100,
  /** 514 rounds a minute. */
  ticksPerShot: 7,
  reloadTicks: TICKS_PER_SECOND * 4,
  isAutomatic: true,
  loadsItself: true,
  muzzleSpeed: 800,
  lifetimeTicks: TICKS_PER_SECOND,
  bounces: false,
  spread: { aimed: 0.004, hip: 0.009 },
  force: { damage: 30, from: 60, to: 180, leastShare: 0.6 },
  blast: null,
  planeDamage: 14,
  fuseMetres: 0,
} as const satisfies Firearm;

/** A tank's main gun. */
export const CANNON = {
  magazine: 1,
  ticksPerShot: TICKS_PER_SECOND / 2,
  reloadTicks: TICKS_PER_SECOND * 4,
  isAutomatic: false,
  loadsItself: true,
  muzzleSpeed: 420,
  lifetimeTicks: TICKS_PER_SECOND * 2,
  bounces: false,
  spread: { aimed: 0, hip: 0 },
  force: null,
  blast: { damage: 140, metres: 5, armour: { front: 250, side: 350, rear: 500 }, nearArmour: 0, power: 5 },
  planeDamage: 400,
  fuseMetres: 0,
} as const satisfies Firearm;

/** In the wings of a fighter. */
export const WING_GUNS = {
  magazine: 160,
  /** 900 rounds a minute. */
  ticksPerShot: 4,
  reloadTicks: TICKS_PER_SECOND * 5,
  isAutomatic: true,
  loadsItself: true,
  muzzleSpeed: 850,
  lifetimeTicks: TICKS_PER_SECOND,
  bounces: false,
  spread: { aimed: 0.004, hip: 0.004 },
  force: { damage: 34, from: 120, to: 400, leastShare: 0.6 },
  blast: null,
  planeDamage: 16,
  fuseMetres: 0,
} as const satisfies Firearm;

/** Two under a fighter. A bomb only falls, so that it has the speed of whoever drops it. */
export const BOMB = {
  magazine: 2,
  ticksPerShot: TICKS_PER_SECOND / 2,
  reloadTicks: TICKS_PER_SECOND * 20,
  isAutomatic: false,
  loadsItself: true,
  muzzleSpeed: 0,
  lifetimeTicks: TICKS_PER_SECOND * 10,
  bounces: false,
  spread: { aimed: 0, hip: 0 },
  force: null,
  blast: { damage: 170, metres: 9, armour: { front: 600, side: 700, rear: 800 }, nearArmour: 500, power: 8 },
  planeDamage: 400,
  fuseMetres: 0,
} as const satisfies Firearm;

/** A fixed gun against aircraft, for one. */
export const FLAK = {
  magazine: 40,
  /** 300 rounds a minute. */
  ticksPerShot: TICKS_PER_SECOND / 5,
  reloadTicks: TICKS_PER_SECOND * 3.5,
  isAutomatic: true,
  loadsItself: true,
  muzzleSpeed: 800,
  lifetimeTicks: TICKS_PER_SECOND * 1.1,
  bounces: false,
  spread: { aimed: 0.005, hip: 0.007 },
  force: { damage: 45, from: 60, to: 200, leastShare: 0.5 },
  blast: null,
  planeDamage: 45,
  fuseMetres: 1.5,
} as const satisfies Firearm;

/** What everyone carries for now, thrown by hand. */
export const GRENADE = {
  magazine: 2,
  ticksPerShot: 0,
  reloadTicks: 0,
  isAutomatic: false,
  loadsItself: false,
  muzzleSpeed: 17,
  lifetimeTicks: TICKS_PER_SECOND * 3.5,
  bounces: true,
  spread: { aimed: 0, hip: 0 },
  force: null,
  blast: { damage: 150, metres: 7, armour: { front: 0, side: 0, rear: 0 }, nearArmour: 60, power: 2 },
  planeDamage: 80,
  fuseMetres: 0,
} as const satisfies Firearm;

export const ARSENAL: Readonly<Record<Weapon, Firearm>> = {
  [Weapon.rifle]: RIFLE,
  [Weapon.launcher]: LAUNCHER,
  [Weapon.machineGun]: MACHINE_GUN,
  [Weapon.cannon]: CANNON,
  [Weapon.wingGuns]: WING_GUNS,
  [Weapon.bomb]: BOMB,
  [Weapon.flak]: FLAK,
  [Weapon.grenade]: GRENADE,
  [Weapon.submachineGun]: SUBMACHINE_GUN,
  [Weapon.lightMachineGun]: LIGHT_MACHINE_GUN,
};
