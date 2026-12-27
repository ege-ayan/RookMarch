import { firstBodyPart, type Target } from "@rookmarch/shared/combat/hit-boxes";
import { firstObstacle } from "@rookmarch/shared/maps/landscape";
import type { Position } from "@rookmarch/shared/movement/collision";
import { extrasOf, ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-kinds";
import type { ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import { firstAirframe } from "@rookmarch/shared/vehicles/airframe";
import { firstArmour } from "@rookmarch/shared/vehicles/armour";
import type { Material } from "@rookmarch/shared/world/material";
import { type BlockHit, placeBetween } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { planeOf, type Scenery } from "./scenery.ts";

/** `air` is where a shell bursts that has met nothing. */
export const Surface = { block: 0, body: 1, armour: 2, air: 3, dead: 4 } as const;
export type Surface = (typeof Surface)[keyof typeof Surface];

/** What a line meets first. `material` is null for what is not a block. */
export type Met = { place: Position; normal: Position; surface: Surface; material: Material | null };

/** A straight way between two places. `fuse` is how near to an aircraft it already ends, in metres. */
export type Way = { from: Position; to: Position; fuse?: number };

type Meeting = { share: number; surface: Surface };

/** The first thing on a way, as it is shown. The viewer meets neither themselves nor what they sit in. */
export function firstMet(world: VoxelWorld, scenery: Scenery, viewerId: number, way: Way): Met | null {
  const block = firstObstacle(world, way.from, way.to);
  const meetings = metAmong(scenery, viewerId, way);
  if (block !== null) {
    meetings.push({ share: block.share, surface: Surface.block });
  }
  const [first] = meetings.toSorted((one, other) => one.share - other.share);
  return first === undefined ? null : metAt(first, block, way);
}

function metAmong({ poses, tanks, planes, zombies }: Scenery, viewerId: number, { from, to, fuse }: Way): Meeting[] {
  const bodies = poses
    .filter(({ isAlive, id }) => isAlive && id !== viewerId && planeOf(id, planes) === null)
    .map((pose) => ({ share: firstBodyPart(pose, from, to)?.share, surface: Surface.body }));
  const dead = zombies.map((zombie) => {
    return { share: firstBodyPart(targetOf(zombie), from, to)?.share, surface: Surface.dead };
  });
  const hulls = tanks
    .filter(({ driverId, gunnerId }) => driverId !== viewerId && gunnerId !== viewerId)
    .map((tank) => ({ share: firstArmour(tank, from, to)?.share, surface: Surface.armour }));
  const airframes = planes
    .filter(({ pilotId }) => pilotId !== viewerId)
    .map((plane) => ({ share: firstAirframe(plane, from, to, fuse) ?? undefined, surface: Surface.armour }));
  return [...bodies, ...dead, ...hulls, ...airframes].flatMap(({ share, surface }) =>
    share === undefined ? [] : [{ share, surface }],
  );
}

function targetOf({ kind, feet, yaw, hasLegs, hasHelmet }: ZombiePose): Target {
  const { size } = ZOMBIE_TRAITS[kind];
  return { feet, yaw, isCrouched: !hasLegs, size, extras: extrasOf(kind, hasHelmet) };
}

function metAt({ share, surface }: Meeting, block: BlockHit | null, { from, to }: Way): Met {
  const place = placeBetween(from, to, share);
  if (surface === Surface.block && block !== null) {
    return { place, normal: block.normal, surface, material: block.material };
  }
  const [x, z] = [from[0] - to[0], from[2] - to[2]];
  const length = Math.max(Number.EPSILON, Math.hypot(x, z));
  return { place, normal: [x / length, 0, z / length], surface, material: null };
}
