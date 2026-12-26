import { TICKS_PER_SECOND } from "../rules.ts";

export const Weapon = { rifle: 0, launcher: 1, machineGun: 2, cannon: 3 } as const;
export type Weapon = (typeof Weapon)[keyof typeof Weapon];

/** What a weapon does to whom it hits. Damage sinks evenly between the two distances, to `leastShare` of it. */
export type BulletForce = { damage: number; from: number; to: number; leastShare: number };

/** What a weapon does where it bursts: `damage` in the middle, sinking to nothing at `metres`. */
export type Blast = { damage: number; metres: number; armour: ArmourDamage };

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
  /** Long enough to leave the map. */
  lifetimeTicks: number;
  /** How far a shot may stray, in radians. */
  spread: { aimed: number; hip: number };
  /** Null for what bursts. */
  force: BulletForce | null;
  /** Null for what does not burst. */
  blast: Blast | null;
};

/** The semi-automatic rifle that everyone carries for now, modelled on the M1 Garand. */
export const RIFLE = {
  magazine: 8,
  /** 240 rounds a minute. */
  ticksPerShot: TICKS_PER_SECOND / 4,
  reloadTicks: TICKS_PER_SECOND * 2.1,
  isAutomatic: false,
  loadsItself: false,
  muzzleSpeed: 850,
  lifetimeTicks: TICKS_PER_SECOND,
  spread: { aimed: 0.0005, hip: 0.022 },
  force: { damage: 50, from: 80, to: 200, leastShare: 0.7 },
  blast: null,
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
  spread: { aimed: 0.002, hip: 0.03 },
  force: null,
  blast: { damage: 120, metres: 4, armour: { front: 350, side: 500, rear: 700 } },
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
  spread: { aimed: 0.004, hip: 0.009 },
  force: { damage: 30, from: 60, to: 180, leastShare: 0.6 },
  blast: null,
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
  spread: { aimed: 0, hip: 0 },
  force: null,
  blast: { damage: 140, metres: 5, armour: { front: 250, side: 350, rear: 500 } },
} as const satisfies Firearm;

export const ARSENAL: Readonly<Record<Weapon, Firearm>> = {
  [Weapon.rifle]: RIFLE,
  [Weapon.launcher]: LAUNCHER,
  [Weapon.machineGun]: MACHINE_GUN,
  [Weapon.cannon]: CANNON,
};
