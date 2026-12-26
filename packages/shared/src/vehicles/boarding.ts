import type { Position } from "../movement/collision.ts";
import { alongHull, HULL } from "../movement/hulls.ts";
import type { TankPose } from "../protocol/poses.ts";
import type { Team } from "../team.ts";
import { Seat, teamOfTank } from "./tank.ts";

/** Metres from its hull. */
const REACH_METRES = 2;

/** A place in a tank. */
export type Berth = { tankId: number; seat: Seat };

/** The best free seat within reach of someone on foot, or null. Nobody gets into a tank of the enemy. */
export function seatInReach(team: Team, feet: Position, tanks: readonly TankPose[]): Berth | null {
  const [nearest] = tanks
    .map((tank) => ({ tank, metres: metresTo(tank, feet), seat: freeSeat(tank) }))
    .filter(({ tank, metres }) => tank.health > 0 && teamOfTank(tank.id) === team && metres < REACH_METRES)
    .toSorted((one, other) => one.metres - other.metres)
    .flatMap(({ tank, seat }) => (seat === null ? [] : [{ tankId: tank.id, seat }]));
  return nearest ?? null;
}

function freeSeat({ driverId, gunnerId }: TankPose): Seat | null {
  if (driverId === null) {
    return Seat.driver;
  }
  return gunnerId === null ? Seat.gunner : null;
}

function metresTo(tank: TankPose, [x, y, z]: Position): number {
  const [across, along] = alongHull(tank, x, z);
  const aside = Math.max(0, Math.abs(across) - HULL.halfWidth);
  const ahead = Math.max(0, Math.abs(along) - HULL.halfLength);
  return Math.hypot(aside, ahead, Math.max(0, Math.abs(y - tank.place[1]) - HULL.height / 2));
}
