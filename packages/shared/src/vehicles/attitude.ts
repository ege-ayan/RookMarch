import type { Position } from "../movement/collision.ts";

/**
 * How something is turned, in radians. `yaw` turns left from facing -z, then `pitch` lifts the front
 * and `roll` the right side.
 */
export type Attitude = { yaw: number; pitch: number; roll: number };

/** Turns a direction as measured in the vehicle into one in the world. */
export function turnedOut({ yaw, pitch, roll }: Attitude, [x, y, z]: Position): Position {
  const rolledX = x * Math.cos(roll) - y * Math.sin(roll);
  const rolledY = x * Math.sin(roll) + y * Math.cos(roll);
  const pitchedY = rolledY * Math.cos(pitch) - z * Math.sin(pitch);
  const pitchedZ = rolledY * Math.sin(pitch) + z * Math.cos(pitch);
  return [
    rolledX * Math.cos(yaw) + pitchedZ * Math.sin(yaw),
    pitchedY,
    pitchedZ * Math.cos(yaw) - rolledX * Math.sin(yaw),
  ];
}

/** Turns a direction in the world into one as measured in the vehicle. */
export function turnedIn({ yaw, pitch, roll }: Attitude, [x, y, z]: Position): Position {
  const levelX = x * Math.cos(yaw) - z * Math.sin(yaw);
  const levelZ = x * Math.sin(yaw) + z * Math.cos(yaw);
  const pitchedY = y * Math.cos(pitch) + levelZ * Math.sin(pitch);
  const pitchedZ = levelZ * Math.cos(pitch) - y * Math.sin(pitch);
  return [
    levelX * Math.cos(roll) + pitchedY * Math.sin(roll),
    pitchedY * Math.cos(roll) - levelX * Math.sin(roll),
    pitchedZ,
  ];
}

export function plus(one: Position, other: Position): Position {
  return [one[0] + other[0], one[1] + other[1], one[2] + other[2]];
}
