import type { Position } from "../movement/collision.ts";
import { alongHull, HULL } from "../movement/hulls.ts";
import type { GunPose, TankPose, VehiclePoses } from "../protocol/poses.ts";
import type { Team } from "../team.ts";
import { type Berth, Seat, type TankSeat } from "./seats.ts";

/** Metres from its hull. */
const REACH_METRES = 2;
/** From the middle of a fixed gun, so that it can be reached over its sandbags. */
const PIT_METRES = 1.2;

type Offer = { berth: Berth; metres: number };

/**
 * The nearest free seat within reach of someone on foot, or null. In a tank the driver's comes first.
 * Nobody gets into anything of the enemy, but what they have left behind belongs to whoever comes first.
 */
export function seatInReach(team: Team, feet: Position, { tanks, guns }: VehiclePoses): Berth | null {
  const offers: (Offer | null)[] = [
    ...tanks.map((tank) => (isOpenTo(team, tank) ? tankOffer(tank, feet) : null)),
    ...guns.map((gun) => gunOffer(gun, feet)),
  ];
  const [nearest] = offers
    .filter((offer) => offer !== null)
    .filter(({ metres }) => metres < REACH_METRES)
    .toSorted((one, other) => one.metres - other.metres);
  return nearest?.berth ?? null;
}

function isOpenTo(team: Team, vehicle: Pick<TankPose, "team">): boolean {
  return vehicle.team === null || vehicle.team === team;
}

function tankOffer(tank: TankPose, feet: Position): Offer | null {
  const seat = freeSeat(tank);
  const isUsable = tank.health > 0 && !tank.isFused && seat !== null;
  return isUsable ? { berth: { seat, tankId: tank.id }, metres: metresTo(tank, feet) } : null;
}

function gunOffer({ id, place, gunnerId }: GunPose, feet: Position): Offer | null {
  const metres = Math.hypot(feet[0] - place[0], feet[1] - place[1], feet[2] - place[2]) - PIT_METRES;
  return gunnerId === null ? { berth: { seat: Seat.gun, gunId: id }, metres } : null;
}

function freeSeat({ driverId, gunnerId }: TankPose): TankSeat | null {
  if (driverId === null) {
    return Seat.driver;
  }
  return gunnerId === null ? Seat.gunner : null;
}

function metresTo(vehicle: Pick<TankPose, "place" | "yaw">, [x, y, z]: Position): number {
  const [across, along] = alongHull(vehicle, x, z);
  const aside = Math.max(0, Math.abs(across) - HULL.halfWidth);
  const ahead = Math.max(0, Math.abs(along) - HULL.halfLength);
  return Math.hypot(aside, ahead, Math.max(0, Math.abs(y - vehicle.place[1]) - HULL.height / 2));
}
