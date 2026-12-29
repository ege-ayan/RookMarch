import type { Position } from "../movement/collision.ts";
import type { HandWeapon } from "./arsenal.ts";

/** A weapon on the ground that anybody may take. `yaw` is where its muzzle points. */
export type DroppedWeapon = { weapon: HandWeapon; place: Position; yaw: number };

/** So long they lie there. */
export const DROPPED_SECONDS = 30;
/** So many of them lie about at once at most. */
export const MOST_DROPPED = 32;
/** So near to one somebody has to stand, in metres. */
const REACH = { aside: 1.8, up: 1.5 } as const;

/** The nearest one that somebody can take from where they stand. */
export function droppedInReach<Dropped extends DroppedWeapon>(
  [x, y, z]: Position,
  weapons: readonly Dropped[],
): Dropped | undefined {
  const asideOf = ({ place }: Dropped): number => Math.hypot(place[0] - x, place[2] - z);
  return weapons
    .filter((one) => asideOf(one) < REACH.aside && Math.abs(one.place[1] - y) < REACH.up)
    .toSorted((one, other) => asideOf(one) - asideOf(other))[0];
}
