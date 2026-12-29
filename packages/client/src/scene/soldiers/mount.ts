import type { Position } from "@rookmarch/shared/movement/collision";
import { type Object3D, Vector3 } from "three";

import type { Stance } from "./legs.ts";

/** Where both fists are, in the world. */
export type Hands = readonly [left: Position, right: Position];

/** How somebody sits. `yaw` is where the seat faces, whatever they look at, and `lean` how far they bend ahead. */
export type Seat = { yaw: number; lean: number; legs: Stance };

/** What somebody has hold of that is not theirs to carry. Without a seat they stand behind it. */
export type Mount = { hands: Hands; seat: Seat | null };

type Spot = readonly [x: number, y: number, z: number];
/** Where the hands of its crew belong on a part of a vehicle or a gun, in its own voxels. */
export type Grips = readonly [left: Spot, right: Spot];

export function handsOn(part: Object3D, [left, right]: Grips): Hands {
  return [part.localToWorld(new Vector3(...left)).toArray(), part.localToWorld(new Vector3(...right)).toArray()];
}
