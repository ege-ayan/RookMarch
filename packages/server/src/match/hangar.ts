import { planeSites, type Stage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Hull } from "@rookmarch/shared/movement/hulls";
import { type PlayerState, standingAt } from "@rookmarch/shared/movement/player";
import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import type { Team } from "@rookmarch/shared/team";
import { firstAirframe, partAt } from "@rookmarch/shared/vehicles/airframe";
import { type Arrival, isArrivalIn } from "@rookmarch/shared/vehicles/arrival";
import { NO_PILOT, straightOn } from "@rookmarch/shared/vehicles/plane";
import { type PlaneFault, PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
import { type PlaneBerth, Seat } from "@rookmarch/shared/vehicles/seats";
import { stepPlane } from "@rookmarch/shared/vehicles/step-plane";
import { planeModel } from "@rookmarch/shared/vehicles/vehicle-model";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Kept } from "./depot.ts";
import { Plane } from "./plane.ts";

/** Whoever bails out begins this far below the aircraft, in metres, and with this share of its speed. */
const BAIL_OUT = { below: 2.5, speedShare: 0.35 } as const;

/** Two aircraft whose middles are further apart than this cannot touch, in metres. */
const TOUCHING_METRES = 13;
/** The wing tips of one reach into the other when their middles pass this near to its frame. */
const WING_ROOM = 1.6;

/** All aircraft of a match. */
export class Hangar {
  readonly #world: VoxelWorld;
  readonly #planes: readonly Plane[];

  constructor(stage: Stage) {
    this.#world = stage.world;
    this.#planes = planeSites(stage).map((site, id) => new Plane(id, site));
  }

  get poses(): PlanePose[] {
    return this.#planes.filter(({ isThere }) => isThere).map(({ pose }) => pose);
  }

  /** What a team has in all, in the air or not. */
  keptBy(team: Team): Kept[] {
    return this.#planes.filter((plane) => plane.team === team).map(({ kept }) => kept);
  }

  /** Brings an aircraft with a player in it, in the air. Null when none is ready. */
  deploy(arrival: Arrival, { id, team }: { id: number; team: Team }): PlaneBerth | null {
    const plane = this.#planes.find(({ isReady, site }) => {
      return isReady && site.make === team && isArrivalIn(planeModel(site), arrival);
    });
    plane?.launch(id);
    return plane === undefined ? null : { planeId: plane.id, seat: Seat.pilot };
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
   * commands. Where only wings touch, they come off. Tells which aircraft lost their last wing by that, and which
   * have crashed into the ground, a vehicle, or each other.
   */
  step(isFlown: (pilotId: number) => boolean, hulls: readonly Hull[]): { downed: Plane[]; crashed: Plane[] } {
    const whole = this.#planes.filter(({ isWhole }) => isWhole);
    const before = new Map(this.#planes.map(({ id, state }) => [id, state.place]));
    const fallen = this.#planes.filter((plane) => this.#stepOne(plane, isFlown, hulls));
    const flying = this.#planes.filter((plane) => plane.isThere && !fallen.includes(plane));
    const reaches = (one: Plane, other: Plane): boolean => {
      return areTouching(one, other, before.get(other.id) ?? other.state.place);
    };
    const meetings = flying.flatMap((one, index) =>
      flying
        .slice(index + 1)
        .filter((other) => reaches(one, other) || reaches(other, one))
        .map((other) => [
          { plane: one, wing: wingTowards(one, other) },
          { plane: other, wing: wingTowards(other, one) },
        ]),
    );
    // Once the body of one is hit, both are in pieces.
    const isFatal = (meeting: (typeof meetings)[number]): boolean => meeting.some(({ wing }) => wing === null);
    for (const { plane, wing } of meetings.filter((meeting) => !isFatal(meeting)).flat()) {
      if (wing !== null) {
        plane.tearOff(wing);
      }
    }
    return {
      downed: whole.filter(({ isWhole }) => !isWhole),
      crashed: [...fallen, ...meetings.filter(isFatal).flatMap((meeting) => meeting.map(({ plane }) => plane))],
    };
  }

  /** True when that aircraft hits something. */
  #stepOne(plane: Plane, isFlown: (pilotId: number) => boolean, hulls: readonly Hull[]): boolean {
    const { pilotId } = plane;
    plane.age();
    if (!plane.isThere || (pilotId !== null && isFlown(pilotId))) {
      return false;
    }
    // While nothing is heard from a pilot, their aircraft flies on.
    const orders = pilotId === null ? NO_PILOT : straightOn(plane.state);
    const { plane: next, hasCrashed } = stepPlane(this.#world, plane.state, orders, hulls);
    plane.become(next);
    return hasCrashed;
  }
}

/** Whether one aircraft is where another flies through, which was at `before` a tick ago. */
function areTouching({ state }: Plane, { state: other }: Plane, before: Position): boolean {
  const [[x, y, z], [otherX, otherY, otherZ]] = [state.place, other.place];
  const isNear = Math.hypot(x - otherX, y - otherY, z - otherZ) < TOUCHING_METRES;
  return (
    isNear &&
    (firstAirframe(state, before, other.place, WING_ROOM) !== null ||
      firstAirframe(other, state.place, state.place, WING_ROOM) !== null)
  );
}

/** The wing with which one aircraft touches another, or null if more than that hits it. */
function wingTowards({ state }: Plane, { state: other }: Plane): PlaneFault | null {
  const part = partAt(state, other.place);
  return (part === PlanePart.leftWing || part === PlanePart.rightWing) && !state.faults[part] ? part : null;
}

/** Someone who has just left an aircraft in the air. Their parachute is still closed. */
export function bailedOut({ state }: Plane): PlayerState {
  const { place, yaw, pitch, speed } = state;
  const [x, y, z] = place;
  const pace = Math.fround(speed * Math.cos(pitch) * BAIL_OUT.speedShare);
  return {
    ...standingAt([x, Math.fround(y - BAIL_OUT.below), z]),
    velocity: [Math.fround(-Math.sin(yaw) * pace), 0, Math.fround(-Math.cos(yaw) * pace)],
    hasParachute: true,
  };
}
