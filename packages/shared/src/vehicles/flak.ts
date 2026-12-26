import type { Position } from "../movement/collision.ts";
import { TEAMS, type Team } from "../team.ts";

export const FLAKS_PER_TEAM = 2;
export const FLAK_COUNT = FLAKS_PER_TEAM * TEAMS.length;

/** Metres above the ground that the gun turns and tilts about. */
export const FLAK_MOUNT = 1.35;
/** How far behind that its gunner stands. */
const BEHIND_METRES = 0.95;

/** Where the gunner of a flak gun stands, who walks around it as they turn it. */
export function flakGunnerFeet([x, y, z]: Position, yaw: number): Position {
  return [x + Math.sin(yaw) * BEHIND_METRES, y, z + Math.cos(yaw) * BEHIND_METRES];
}

/** The first guns are those of the first team. */
export function teamOfFlak(id: number): Team {
  const team = TEAMS[Math.floor(id / FLAKS_PER_TEAM)];
  if (team === undefined) {
    throw new RangeError(`There is no flak gun ${id}.`);
  }
  return team;
}
