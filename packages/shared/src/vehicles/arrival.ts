import type { GameMap } from "../maps/game-map.ts";
import type { VehiclePoses } from "../protocol/poses.ts";
import type { Team } from "../team.ts";
import { Seat, type TankBerth, VehicleKind } from "./seats.ts";

/** A vehicle at its base that a player wants to come back in. Null for coming back on foot. */
export type Arrival = { type: VehicleKind; id: number } | null;

/** The place in a vehicle that somebody takes who comes back in it. */
type FirstBerth = (TankBerth & { seat: typeof Seat.driver }) | { seat: typeof Seat.pilot; planeId: number };

/** Further from where it first stood than this, a tank is no longer at its base, in metres. */
const PARKED_METRES = 3;

/** The vehicles that wait at the base of a team for somebody to take them. */
export function waitingVehicles(map: GameMap, team: Team, { tanks, planes }: VehiclePoses): FirstBerth[] {
  const isHome = (id: number, [x, , z]: readonly [number, number, number]): boolean => {
    const [homeX, homeZ] = map.tanks[id]?.at ?? [Number.NaN, Number.NaN];
    return Math.hypot(x - homeX, z - homeZ) < PARKED_METRES;
  };
  return [
    ...tanks
      .filter((tank) => tank.team === team && tank.driverId === null && tank.gunnerId === null)
      .filter(({ id, place, health, isFused }) => health > 0 && !isFused && isHome(id, place))
      .map(({ id }) => ({ seat: Seat.driver, tankId: id })),
    ...planes
      .filter((plane) => plane.team === team && plane.isParked)
      .map(({ id }) => ({ seat: Seat.pilot, planeId: id })),
  ];
}

export function arrivalIn(berth: FirstBerth): NonNullable<Arrival> {
  return berth.seat === Seat.driver
    ? { type: VehicleKind.tank, id: berth.tankId }
    : { type: VehicleKind.plane, id: berth.planeId };
}

/** Where to sit in the vehicle that somebody wants, null when it is no longer to be had. */
export function berthFor(arrival: Arrival, waiting: readonly FirstBerth[]): FirstBerth | null {
  return (
    waiting.find((berth) => {
      const { type, id } = arrivalIn(berth);
      return type === arrival?.type && id === arrival.id;
    }) ?? null
  );
}
