import { type ThrownWeapon, Weapon } from "./arsenal.ts";

/** What the G key is for. */
export type Utility = {
  /** How many of them somebody carries. */
  count: number;
  /** Whether a box of ammunition holds more of them. */
  isRefilled: boolean;
  /** Is done over and over while the key is held, and not once when it is let go. */
  isWork: boolean;
};

/** Whether something is done on the spot, and not thrown. */
export function isHandiwork(weapon: Weapon): weapon is typeof Weapon.sandbags | typeof Weapon.repairKit {
  return weapon === Weapon.sandbags || weapon === Weapon.repairKit;
}

export const UTILITIES: Readonly<Record<ThrownWeapon, Utility>> = {
  [Weapon.grenade]: { count: 2, isRefilled: true, isWork: false },
  [Weapon.smokeGrenade]: { count: 2, isRefilled: true, isWork: false },
  [Weapon.molotov]: { count: 2, isRefilled: true, isWork: false },
  [Weapon.bouncingMine]: { count: 2, isRefilled: true, isWork: false },
  [Weapon.sandbags]: { count: 3, isRefilled: true, isWork: false },
  /** So many turns of the spanner. */
  [Weapon.repairKit]: { count: 10, isRefilled: true, isWork: true },
  [Weapon.alarmClock]: { count: 3, isRefilled: true, isWork: false },
  [Weapon.snowGlobe]: { count: 2, isRefilled: true, isWork: false },
  // None of these comes out of a box, or there would be no end to them.
  [Weapon.ammoBox]: { count: 1, isRefilled: false, isWork: false },
  [Weapon.medicineBox]: { count: 1, isRefilled: false, isWork: false },
  [Weapon.signalSmoke]: { count: 1, isRefilled: false, isWork: false },
};
