import type { Position } from "../movement/collision.ts";
import { alongHull } from "../movement/hulls.ts";
import type { GunPose, TankPose, VehiclePoses } from "../protocol/poses.ts";
import type { Team } from "../team.ts";
import { GUN_TRAITS } from "./fixed-gun.ts";
import { type Berth, Seat, type TankSeat } from "./seats.ts";
import { tankHull } from "./tank-hulls.ts";
import { tankTraits } from "./tank-traits.ts";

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

/** Something that somebody with a repair kit can mend: a tank or car, or a fixed gun. */
export type Patient = { type: typeof PatientType.tank | typeof PatientType.gun; id: number };
export const PatientType = { tank: 0, gun: 1 } as const;

/** The nearest damaged thing within reach that does not belong to the enemy, or null. */
export function patientInReach(team: Team, feet: Position, { tanks, guns }: VehiclePoses): Patient | null {
  const patients = [
    ...tanks
      .filter((tank) => isOpenTo(team, tank) && !tank.isFused && tank.health > 0 && isDamaged(tank))
      .map((tank) => ({ type: PatientType.tank, id: tank.id, metres: metresTo(tank, feet) })),
    ...guns
      .filter(({ kind, health }) => health < GUN_TRAITS[kind].health)
      .map(({ id, place }) => ({ type: PatientType.gun, id, metres: metresToGun(place, feet) })),
  ];
  const [nearest] = patients
    .filter(({ metres }) => metres < REACH_METRES)
    .toSorted((one, other) => one.metres - other.metres);
  return nearest === undefined ? null : { type: nearest.type, id: nearest.id };
}

function isDamaged(tank: TankPose): boolean {
  return tank.health < tankTraits(tank).health;
}

function isOpenTo(team: Team, vehicle: Pick<TankPose, "team">): boolean {
  return vehicle.team === null || vehicle.team === team;
}

function tankOffer(tank: TankPose, feet: Position): Offer | null {
  const seat = freeSeat(tank);
  const isUsable = tank.health > 0 && !tank.isFused && seat !== null;
  return isUsable ? { berth: { seat, tankId: tank.id }, metres: metresTo(tank, feet) } : null;
}

function gunOffer({ id, place, gunnerId, health }: GunPose, feet: Position): Offer | null {
  const metres = metresToGun(place, feet);
  return gunnerId === null && health > 0 ? { berth: { seat: Seat.gun, gunId: id }, metres } : null;
}

function metresToGun(place: Position, feet: Position): number {
  return Math.hypot(feet[0] - place[0], feet[1] - place[1], feet[2] - place[2]) - PIT_METRES;
}

function freeSeat({ driverId, gunnerId }: TankPose): TankSeat | null {
  if (driverId === null) {
    return Seat.driver;
  }
  return gunnerId === null ? Seat.gunner : null;
}

function metresTo(vehicle: Pick<TankPose, "kind" | "make" | "place" | "yaw">, [x, y, z]: Position): number {
  const { size } = tankHull(vehicle);
  const [across, along] = alongHull(vehicle, x, z);
  const aside = Math.max(0, Math.abs(across) - size.halfWidth);
  const ahead = Math.max(0, Math.abs(along) - size.halfLength);
  return Math.hypot(aside, ahead, Math.max(0, Math.abs(y - vehicle.place[1]) - size.height / 2));
}
