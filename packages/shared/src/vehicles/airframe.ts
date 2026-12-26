import { entryInto, type HitBox } from "../combat/boxes.ts";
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

/** How much of the straight line between two places lies before an aircraft, or `fuse` metres from it. Null for a miss. */
export function firstAirframe(plane: Airborne, from: Position, to: Position, fuse = 0): number | null {
  const [start, end] = [seenFrom(plane, from), seenFrom(plane, to)];
  const shares = BOXES.flatMap((box) => entryInto(grown(box, fuse), start, end)?.share ?? []);
  return shares.length === 0 ? null : Math.min(...shares);
}

function grown({ from, to }: HitBox, metres: number): HitBox {
  return {
    from: [from[0] - metres, from[1] - metres, from[2] - metres],
    to: [to[0] + metres, to[1] + metres, to[2] + metres],
  };
}

function seenFrom(plane: Airborne, [x, y, z]: Position): Position {
  return turnedIn(plane, [x - plane.place[0], y - plane.place[1], z - plane.place[2]]);
}
