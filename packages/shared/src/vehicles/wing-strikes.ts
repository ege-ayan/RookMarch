import { firstObstacle } from "../maps/landscape.ts";
import type { Position } from "../movement/collision.ts";
import { type Hull, isInHull } from "../movement/hulls.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { plus, turnedOut } from "./attitude.ts";
import type { PlaneState } from "./plane.ts";
import { type PlaneFault, PlanePart, STUB_METRES } from "./plane-faults.ts";
import { planeTraits } from "./plane-traits.ts";

/** What of the body hits something first: the nose, or the belly. Metres from the middle. */
const BODY: readonly Position[] = [
  [0, 0, -4.4],
  [0, -0.9, 0],
];
const WINGS = [
  { wing: PlanePart.leftWing, side: -1 },
  { wing: PlanePart.rightWing, side: 1 },
] as const;
/** Where a wing is looked along. From the last of them to the first a tick later even the fastest miss no block. */
const CHORDS = [-0.9, -0.4, 0.1] as const;
/** So thin is the edge of an aircraft that runs into a vehicle, in metres. */
const EDGE_BODY = { halfWidth: 0, height: 0.1 } as const;
/** A wing is held against vehicles at places no further apart than this, in metres. None is as narrow. */
const HULL_STEP = 0.8;
/** No part of an aircraft reaches a vehicle whose middle is further away than this, in metres. */
const NEAR_METRES = 14;

/** What of an aircraft runs into something: all of it, or only the outer part of a wing. */
export type Strike = { isFatal: boolean; wings: readonly PlaneFault[] };

/** What an aircraft hits on its way from one place to the next. */
export function strikeOf(
  { world, hulls }: { world: VoxelWorld; hulls: readonly Hull[] },
  before: PlaneState,
  after: PlaneState,
): Strike {
  const near = hulls.filter(({ place: [x, , z] }) => Math.hypot(x - after.place[0], z - after.place[2]) < NEAR_METRES);
  const isInVehicle = (edge: Position): boolean => isInHull(near, { feet: placeOn(after, edge), ...EDGE_BODY });
  const flies = (edge: Position): boolean => {
    return firstObstacle(world, placeOn(before, edge), placeOn(after, edge)) !== null || isInVehicle(edge);
  };
  const reaches = (from: number, to: number): boolean => {
    const places = near.length === 0 ? [] : placesBetween(from, to);
    return CHORDS.some((z) => {
      const isBlocked = firstObstacle(world, placeOn(after, [from, 0, z]), placeOn(after, [to, 0, z])) !== null;
      return isBlocked || places.some((x) => isInVehicle([x, 0, z]));
    });
  };
  if (BODY.some(flies) || WINGS.some(({ side }) => reaches(0, side * STUB_METRES))) {
    return { isFatal: true, wings: [] };
  }
  const { wingMetres } = planeTraits(after);
  const struck = WINGS.filter(({ wing, side }) => {
    const tip = side * wingMetres;
    return !after.faults[wing] && (flies([tip, 0, CHORDS[0]]) || reaches(side * STUB_METRES, tip));
  });
  return { isFatal: false, wings: struck.map(({ wing }) => wing) };
}

/** So far out a wing is held against vehicles, from one place on it to another, which is the last of them. */
function placesBetween(from: number, to: number): number[] {
  const steps = Math.ceil(Math.abs(to - from) / HULL_STEP);
  return Array.from({ length: steps }, (_, step) => from + ((to - from) * (step + 1)) / steps);
}

function placeOn(plane: PlaneState, edge: Position): Position {
  return plus(plane.place, turnedOut(plane, edge));
}
