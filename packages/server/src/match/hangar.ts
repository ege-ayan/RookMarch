import { villagePlanes } from "@rookmarch/shared/maps/village";
import { type PlayerState, standingAt } from "@rookmarch/shared/movement/player";
import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { TEAMS } from "@rookmarch/shared/team";
import { NO_PILOT, straightOn } from "@rookmarch/shared/vehicles/plane";
import { stepPlane } from "@rookmarch/shared/vehicles/step-plane";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { Plane } from "./plane.ts";
import type { Spawn } from "./spawns.ts";

/** Whoever bails out begins this far below the aircraft, in metres, and with this share of its speed. */
const BAIL_OUT = { below: 2.5, speedShare: 0.35 } as const;

/** All aircraft of a match. */
export class Hangar {
  readonly #world: VoxelWorld;
  readonly #planes: readonly Plane[];

  constructor(world: VoxelWorld) {
    this.#world = world;
    this.#planes = homesIn(world).map((home, id) => new Plane(id, home));
  }

  get poses(): PlanePose[] {
    return this.#planes.filter(({ isThere }) => isThere).map(({ pose }) => pose);
  }

  /** Puts what is parked on the ground as it is now. */
  settle(): void {
    for (const [id, home] of homesIn(this.#world).entries()) {
      this.planeOf(id).moveHome(home);
    }
  }

  planeOf(planeId: number): Plane {
    const plane = this.#planes[planeId];
    if (plane === undefined) {
      throw new RangeError(`There is no aircraft ${planeId}.`);
    }
    return plane;
  }

  /**
   * Lets one tick pass for every aircraft. Those that `isFlown` have already moved by their pilot's
   * commands. Returns those that hit the ground.
   */
  step(isFlown: (pilotId: number) => boolean): Plane[] {
    return this.#planes.filter((plane) => {
      plane.age();
      const { pilotId } = plane;
      if (!plane.isAirborne || (pilotId !== null && isFlown(pilotId))) {
        return false;
      }
      // While nothing is heard from a pilot, their aircraft flies on.
      const orders = pilotId === null ? NO_PILOT : straightOn(plane.state);
      const { plane: next, hasCrashed } = stepPlane(this.#world, plane.state, orders);
      plane.become(next);
      return hasCrashed;
    });
  }
}

function homesIn(world: VoxelWorld): Spawn[] {
  return TEAMS.flatMap((team) => {
    const { places, yaw } = villagePlanes(world, team);
    return places.map((feet) => ({ feet, yaw }));
  });
}

/** Someone who has just left an aircraft in the air. */
export function bailedOut({ state }: Plane): PlayerState {
  const { place, yaw, pitch, speed } = state;
  const [x, y, z] = place;
  const pace = Math.fround(speed * Math.cos(pitch) * BAIL_OUT.speedShare);
  return {
    ...standingAt([x, Math.fround(y - BAIL_OUT.below), z]),
    velocity: [Math.fround(-Math.sin(yaw) * pace), 0, Math.fround(-Math.cos(yaw) * pace)],
    isParachuting: true,
  };
}
