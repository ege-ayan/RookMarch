import { firstBodyPart } from "@rookmarch/shared/combat/hit-boxes";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose, TankPose } from "@rookmarch/shared/protocol/poses";
import { firstArmour } from "@rookmarch/shared/vehicles/armour";
import type { Material } from "@rookmarch/shared/world/material";
import { type BlockHit, firstBlock, placeBetween } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

export const Surface = { block: 0, body: 1, armour: 2 } as const;
export type Surface = (typeof Surface)[keyof typeof Surface];

/** What a line meets first. `material` is null for what is not a block. */
export type Met = { place: Position; normal: Position; surface: Surface; material: Material | null };

/** Everyone and everything that is shown. */
export type Scenery = { poses: readonly PlayerPose[]; tanks: readonly TankPose[] };

/** The tank that a player sits in, or null. */
export function tankOf(playerId: number, tanks: readonly TankPose[]): TankPose | null {
  return tanks.find(({ driverId, gunnerId }) => driverId === playerId || gunnerId === playerId) ?? null;
}

/** The first thing on the way between two places, as it is shown. The viewer meets neither themselves nor their tank. */
export function firstMet(
  world: VoxelWorld,
  { poses, tanks }: Scenery,
  viewerId: number,
  [from, to]: readonly [Position, Position],
): Met | null {
  const block = firstBlock(world, from, to);
  let first: { share: number; surface: Surface } | null =
    block === null ? null : { share: block.share, surface: Surface.block };
  const isFirst = (share: number): boolean => first === null || share < first.share;
  for (const pose of poses) {
    const hit = pose.isAlive && pose.id !== viewerId ? firstBodyPart(pose, from, to) : null;
    if (hit !== null && isFirst(hit.share)) {
      first = { share: hit.share, surface: Surface.body };
    }
  }
  const own = tankOf(viewerId, tanks);
  for (const tank of tanks) {
    const hit = tank.id === own?.id ? null : firstArmour(tank, from, to);
    if (hit !== null && isFirst(hit.share)) {
      first = { share: hit.share, surface: Surface.armour };
    }
  }
  return first === null ? null : metAt(first, block, from, to);
}

function metAt(
  { share, surface }: { share: number; surface: Surface },
  block: BlockHit | null,
  from: Position,
  to: Position,
): Met {
  const place = placeBetween(from, to, share);
  if (surface === Surface.block && block !== null) {
    return { place, normal: block.normal, surface, material: block.material };
  }
  const [x, z] = [from[0] - to[0], from[2] - to[2]];
  const length = Math.max(Number.EPSILON, Math.hypot(x, z));
  return { place, normal: [x / length, 0, z / length], surface, material: null };
}
