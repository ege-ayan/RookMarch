import { entryInto, grown, type HitBox } from "../combat/boxes.ts";
import type { Position } from "../movement/collision.ts";
import { turnedIn } from "./attitude.ts";
import type { PlaneState } from "./plane.ts";

export type Airborne = Pick<PlaneState, "place" | "yaw" | "pitch" | "roll">;

/** Metres from the middle. A little larger than what is seen, as aircraft are hard enough to hit. */
const BOXES: readonly HitBox[] = [
  { from: [-0.8, -0.9, -4.8], to: [0.8, 1.1, 5] },
  { from: [-5.8, -0.6, -1.7], to: [5.8, 0.4, 1.3] },
  { from: [-2.2, -0.2, 3.4], to: [2.2, 1.9, 5] },
];

/** Where the pilot sits in every type, from their lap to the top of their head. */
const PILOT: HitBox = { from: [-0.45, 0.15, -0.7], to: [0.45, 1.1, 0.7] };
/** Metres that a bullet goes on inside an aircraft. The engine, the floor and the whole tail stop it. */
const PIERCED_METRES = 1;

/** How much of the straight line between two places lies before an aircraft, or `fuse` metres from it. Null for a miss. */
export function firstAirframe(plane: Airborne, from: Position, to: Position, fuse = 0): number | null {
  const [start, end] = [seenFrom(plane, from), seenFrom(plane, to)];
  const shares = BOXES.flatMap((box) => entryInto(grown(box, fuse), start, end)?.share ?? []);
  return shares.length === 0 ? null : Math.min(...shares);
}

/** Whether a bullet that meets an aircraft there, flying that way, comes through to its pilot. */
export function reachesPilot(plane: Airborne, place: Position, velocity: Position): boolean {
  const start = seenFrom(plane, place);
  const [x, y, z] = turnedIn(plane, velocity);
  const share = PIERCED_METRES / Math.hypot(x, y, z);
  return entryInto(PILOT, start, [start[0] + x * share, start[1] + y * share, start[2] + z * share]) !== null;
}

/** A place as measured from the middle of an aircraft, the way that it is turned. */
export function seenFrom(plane: Airborne, [x, y, z]: Position): Position {
  return turnedIn(plane, [x - plane.place[0], y - plane.place[1], z - plane.place[2]]);
}
