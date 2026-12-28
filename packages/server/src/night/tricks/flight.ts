import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Zombie } from "../zombie.ts";
import type { Surroundings } from "./trick.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;
const FLIGHT = { metresPerSecond: 14, leastSeconds: 0.45, gravity: 14 } as const;

/** The speed with which to jump so as to come down there. */
export function leapTo(from: Position, to: Position): Position {
  const [x, y, z] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const seconds = Math.max(FLIGHT.leastSeconds, Math.hypot(x, z) / FLIGHT.metresPerSecond);
  return [x / seconds, y / seconds + (FLIGHT.gravity * seconds) / 2, z / seconds];
}

/** Lets one that has jumped fly on for a tick. True once it is down. */
export function fly(zombie: Zombie, { isClear, groundUnder }: Surroundings): boolean {
  const [x, y, z] = zombie.feet;
  const [byX, byY, byZ] = zombie.dash;
  const to: Position = [x + byX * TICK_SECONDS, y + byY * TICK_SECONDS, z + byZ * TICK_SECONDS];
  const isFree = isClear(zombie.feet, to) && groundUnder(to) !== null;
  const place: Position = isFree ? to : [x, to[1], z];
  zombie.dash = [isFree ? byX : 0, byY - FLIGHT.gravity * TICK_SECONDS, isFree ? byZ : 0];
  zombie.fellFrom = place[1];
  const floor = groundUnder(place) ?? y;
  zombie.feet = [place[0], Math.max(floor, place[1]), place[2]];
  return byY < 0 && place[1] <= floor;
}
