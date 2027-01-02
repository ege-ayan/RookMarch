import type { Position } from "../movement/collision.ts";
import { TICKS_PER_SECOND } from "../rules.ts";

/** What people can set up against the dead, out of the parts that they find. */
export const DeviceKind = {
  /** Holds up whoever walks through it, and hurts them, until it is worn out. */
  wire: 0,
  machineGun: 1,
  /** Fuel. It goes off when somebody shoots it. */
  barrel: 2,
  /** All of the dead go for it while it rings. */
  bell: 3,
} as const;
export type DeviceKind = (typeof DeviceKind)[keyof typeof DeviceKind];
export const DEVICE_KINDS: readonly DeviceKind[] = Object.values(DeviceKind);

export type DeviceTraits = {
  /** In parts. */
  price: number;
  /** How far ahead of its spot it stands where there is room, in metres. */
  ahead: number;
};

export const DEVICE_TRAITS: Readonly<Record<DeviceKind, DeviceTraits>> = {
  [DeviceKind.wire]: { price: 1, ahead: 3 },
  [DeviceKind.machineGun]: { price: 3, ahead: 0 },
  [DeviceKind.barrel]: { price: 2, ahead: 6 },
  [DeviceKind.bell]: { price: 2, ahead: 8 },
};

/** A strip of wire across the way, in metres. */
export const WIRE = { width: 5.2, depth: 1.8 } as const;

/** In ticks. A bell rings, and has to be wound up again after that. */
export const BELL_TICKS = { rings: TICKS_PER_SECOND * 7, rests: TICKS_PER_SECOND * 30 } as const;

/** For how long somebody holds the key to take something down. */
export const TAKING_DOWN_TICKS = TICKS_PER_SECOND * 1.5;

/** Whoever is this near to a spot can work there, in metres. */
export const WORKING_METRES = 2.4;

export type StandDevice = {
  /** The number of its spot among all of the map. */
  spot: number;
  kind: DeviceKind;
  /** Where it stands on the ground. */
  place: Position;
  /** What is left of it, from 0 to 1. */
  condition: number;
  /** The tick from which on a bell can be rung, 0 for anything else. */
  readyAt: number;
};

/** What somebody gets back who takes it down: half of it, and less for what is worn. */
export function partsBackFrom({ kind, condition }: Pick<StandDevice, "kind" | "condition">): number {
  return Math.round((DEVICE_TRAITS[kind].price / 2) * condition);
}

/** The nearest of these places that somebody could work at, or null. */
export function spotInReach(spots: readonly { at: readonly [number, number] }[], [x, , z]: Position): number | null {
  const near = spots
    .map(({ at }, spot) => ({ spot, metres: Math.hypot(at[0] - x, at[1] - z) }))
    .filter(({ metres }) => metres < WORKING_METRES)
    .toSorted((one, other) => one.metres - other.metres);
  return near[0]?.spot ?? null;
}
