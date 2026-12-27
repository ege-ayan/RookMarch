import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Team } from "@rookmarch/shared/team";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";

import { middleOf } from "./attention.ts";
import { chestOf, metresBetween, type Scene } from "./scene.ts";

/** Something that the crew of a vehicle shoots at. */
export type Prey = { id: string; place: Position; velocity: Position; isTank: boolean; isPlane: boolean };

/** The enemy's aircraft that still fly. */
export function planesAsPrey({ vehicles }: Scene, team: Team): Prey[] {
  return vehicles.planes
    .filter((plane) => plane.team !== team && plane.health > 0)
    .map((plane) => {
      const { id, place, yaw, pitch } = plane;
      const { cruise } = planeTraits(plane).speed;
      const [x, y, z] = directionOf(yaw, pitch);
      const velocity: Position = [x * cruise, y * cruise, z * cruise];
      return { id: `plane ${id}`, place, velocity, isTank: false, isPlane: true };
    });
}

/** The enemy's tanks with somebody in them. */
export function tanksAsPrey({ vehicles }: Scene, team: Team): Prey[] {
  return vehicles.tanks
    .filter((tank) => tank.team !== team && tank.health > 0 && (tank.driverId !== null || tank.gunnerId !== null))
    .map((tank) => {
      const [x, , z] = directionOf(tank.yaw, 0);
      const velocity: Position = [x * tank.speed, 0, z * tank.speed];
      return { id: `tank ${tank.id}`, place: middleOf(tank), velocity, isTank: true, isPlane: false };
    });
}

export function peopleAsPrey({ people }: Scene, team: Team): Prey[] {
  return people
    .filter((person) => person.team !== team)
    .map((person) => {
      const { id, velocity } = person;
      return { id: `person ${id}`, place: chestOf(person), velocity, isTank: false, isPlane: false };
    });
}

/** Those within `sight`, the nearest first. */
export function nearest(from: Position, sight: number, prey: readonly Prey[]): Prey[] {
  return prey
    .map((one) => ({ one, metres: metresBetween(from, one.place) }))
    .filter(({ metres }) => metres < sight)
    .toSorted((one, other) => one.metres - other.metres)
    .map(({ one }) => one);
}
