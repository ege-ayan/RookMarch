import type { Position } from "../movement/collision.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import { Find, type Finds, hasFind } from "./finds.ts";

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

/** In parts. */
export const DEVICE_PRICES: Readonly<Record<DeviceKind, number>> = {
  [DeviceKind.wire]: 1,
  [DeviceKind.machineGun]: 3,
  [DeviceKind.barrel]: 2,
  [DeviceKind.bell]: 2,
};

/** A strip of wire across the way, in metres. */
export const WIRE = { width: 5.2, depth: 1.8 } as const;

/** In ticks. A bell rings, and has to be wound up again after that. */
export const BELL_TICKS = { rings: TICKS_PER_SECOND * 7, rests: TICKS_PER_SECOND * 30 } as const;

/** For how long somebody holds the key to take something down. */
export const TAKING_DOWN_TICKS = TICKS_PER_SECOND * 1.5;

/** Whoever is this near to a device can ring it or take it down, in metres. */
export const WORKING_METRES = 2.4;

export type StandDevice = {
  /** No other that stands has the same one. */
  id: number;
  kind: DeviceKind;
  /** Where it stands on the ground. */
  place: Position;
  /** Which way it looks. */
  yaw: number;
  /** What is left of it, from 0 to 1. */
  condition: number;
  /** The tick from which on a bell can be rung, 0 for anything else. */
  readyAt: number;
};

/** What somebody with these finds gets back who takes it down: half of it or all, and less for what is worn. */
export function partsBackFrom({ kind, condition }: Pick<StandDevice, "kind" | "condition">, finds: Finds): number {
  const share = hasFind(finds, Find.toolbox) ? 1 : 0.5;
  return Math.round(DEVICE_PRICES[kind] * share * condition);
}

/** The nearest device that somebody could work at, or null. */
export function deviceInReach<Device extends Pick<StandDevice, "place">>(
  devices: readonly Device[],
  [x, y, z]: Position,
): Device | null {
  const near = devices
    .map((device) => ({ device, metres: Math.hypot(device.place[0] - x, device.place[1] - y, device.place[2] - z) }))
    .filter(({ metres }) => metres < WORKING_METRES)
    .toSorted((one, other) => one.metres - other.metres);
  return near[0]?.device ?? null;
}
