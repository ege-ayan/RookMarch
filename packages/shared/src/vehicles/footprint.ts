import { alongHull, HULL, type Hull } from "../movement/hulls.ts";
import { BLOCK_METRES } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { TankState } from "./tank.ts";

type Placed = Pick<TankState, "place" | "yaw" | "pitch" | "roll">;

/** What rises further than this above the tracks stops a tank: it climbs one block, but not two. */
const CLIMB_METRES = 0.9;

/** Sides may touch without being in each other's way. */
const CLEARANCE_METRES = 0.05;

/** How far below its tracks a tank looks for ground. */
const DEPTH_BLOCKS = 14;

/** Where the tracks touch the ground, in metres from the middle. */
const TRACK_ACROSS = [-1.1, 1.1] as const;
const TRACK_ALONG = [-2.6, -1.3, 0, 1.3, 2.6] as const;
const CONTACTS = TRACK_ACROSS.flatMap((across) => TRACK_ALONG.map((along) => ({ across, along })));
const SPREAD_ACROSS = CONTACTS.reduce((sum, { across }) => sum + across ** 2, 0);
const SPREAD_ALONG = CONTACTS.reduce((sum, { along }) => sum + along ** 2, 0);

type Outline = Pick<Hull, "place" | "yaw" | "size">;

/** How a tank would come to rest where it is. */
export type Rest = { height: number; pitch: number; roll: number };

/** How many columns of blocks are in the way of a tank there. */
export function obstruction(world: VoxelWorld, tank: Placed): number {
  const { place, yaw } = tank;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const [absSin, absCos] = [Math.abs(sin), Math.abs(cos)];
  const halfWidth = HULL.halfWidth - CLEARANCE_METRES;
  const halfLength = HULL.halfLength - CLEARANCE_METRES;
  const reachX = halfWidth * absCos + halfLength * absSin;
  const reachZ = halfWidth * absSin + halfLength * absCos;
  // How far a block reaches from its own middle, along the sides of the hull.
  const blockReach = (BLOCK_METRES / 2) * (absSin + absCos);
  let columns = 0;
  for (let z = blockOf(place[2] - reachZ); z <= blockOf(place[2] + reachZ); z += 1) {
    const awayZ = middleOf(z) - place[2];
    for (let x = blockOf(place[0] - reachX); x <= blockOf(place[0] + reachX); x += 1) {
      const awayX = middleOf(x) - place[0];
      const across = awayX * cos - awayZ * sin;
      const along = awayX * sin + awayZ * cos;
      const isUnder = Math.abs(across) < halfWidth + blockReach && Math.abs(along) < halfLength + blockReach;
      if (isUnder && isBlocked(world, x, z, heightAt(tank, across, along))) {
        columns += 1;
      }
    }
  }
  return columns;
}

/** Whether a tank would be in the hull of something else. */
export function overlaps(tank: Pick<Hull, "place" | "yaw">, other: Outline): boolean {
  const one = { ...tank, size: HULL };
  if (Math.abs(one.place[1] - other.place[1]) >= HULL.height) {
    return false;
  }
  return !(isApart(one, other) || isApart(other, one));
}

/** Where the ground would hold a tank up, and how it would lean on it. */
export function restOf(world: VoxelWorld, tank: Placed): Rest {
  const [sin, cos] = [Math.sin(tank.yaw), Math.cos(tank.yaw)];
  const heights = CONTACTS.map(({ across, along }) => {
    const x = tank.place[0] + across * cos + along * sin;
    const z = tank.place[2] + along * cos - across * sin;
    return groundAt(world, x, z, heightAt(tank, across, along));
  });
  const sumOf = (share: (contact: { across: number; along: number }) => number): number =>
    CONTACTS.reduce((sum, contact, index) => sum + share(contact) * (heights[index] ?? 0), 0);
  const middle = sumOf(() => 1) / CONTACTS.length;
  const slopeAcross = sumOf(({ across }) => across) / SPREAD_ACROSS;
  const slopeAlong = sumOf(({ along }) => along) / SPREAD_ALONG;
  const sunk = CONTACTS.map(({ across, along }, index) => {
    return (heights[index] ?? 0) - (middle + across * slopeAcross + along * slopeAlong);
  });
  // Between resting on the highest point and cutting evenly through all of them.
  const height = middle + Math.max(0, ...sunk) / 2;
  return { height, pitch: Math.atan(-slopeAlong), roll: Math.atan(slopeAcross) };
}

/**
 * What a tank climbs from there: its underside as it leans, but never lower than its middle. Otherwise
 * the side that hangs into a trench could not come out of it again.
 */
function heightAt({ place, pitch, roll }: Placed, across: number, along: number): number {
  return place[1] + Math.max(0, across * Math.tan(roll) - along * Math.tan(pitch));
}

function isBlocked(world: VoxelWorld, x: number, z: number, underside: number): boolean {
  const top = blockOf(underside + HULL.height);
  for (let y = blockOf(underside + CLIMB_METRES); y <= top; y += 1) {
    if (isFirm(world, x, y, z)) {
      return true;
    }
  }
  return false;
}

/** Whether a block holds or stops a tank. It drives through hedges and branches. */
function isFirm(world: VoxelWorld, x: number, y: number, z: number): boolean {
  const material = world.materialAt(x, y, z);
  return material !== Material.air && material !== Material.foliage;
}

/** The height of the ground, smoothed so that a step of one block becomes a ramp. */
function groundAt(world: VoxelWorld, x: number, z: number, underside: number): number {
  const [shareX, shareZ] = [x / BLOCK_METRES - 0.5, z / BLOCK_METRES - 0.5];
  const [blockX, blockZ] = [Math.floor(shareX), Math.floor(shareZ)];
  const [toEast, toSouth] = [shareX - blockX, shareZ - blockZ];
  let [height, weight] = [0, 0];
  for (const [east, south] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    const top = columnTop(world, blockX + east, blockZ + south, underside);
    if (top !== null) {
      const share = (east === 1 ? toEast : 1 - toEast) * (south === 1 ? toSouth : 1 - toSouth);
      height += top * share;
      weight += share;
    }
  }
  return weight > 0 ? height / weight : underside;
}

/** The top of the ground in a column, or null for a wall that no tank climbs. */
function columnTop(world: VoxelWorld, x: number, z: number, underside: number): number | null {
  const wall = blockOf(underside + CLIMB_METRES);
  if (isFirm(world, x, wall, z)) {
    return null;
  }
  let y = wall - 1;
  while (y > wall - DEPTH_BLOCKS && !isFirm(world, x, y, z)) {
    y -= 1;
  }
  return (y + 1) * BLOCK_METRES;
}

/** Whether a side of the first hull lies between the two. */
function isApart(one: Outline, other: Outline): boolean {
  const [across, along] = alongHull(one, other.place[0], other.place[2]);
  const turned = other.yaw - one.yaw;
  const [sin, cos] = [Math.abs(Math.sin(turned)), Math.abs(Math.cos(turned))];
  const reachAcross = other.size.halfWidth * cos + other.size.halfLength * sin;
  const reachAlong = other.size.halfWidth * sin + other.size.halfLength * cos;
  return Math.abs(across) >= one.size.halfWidth + reachAcross || Math.abs(along) >= one.size.halfLength + reachAlong;
}

function blockOf(metres: number): number {
  return Math.floor(metres / BLOCK_METRES);
}

function middleOf(block: number): number {
  return (block + 0.5) * BLOCK_METRES;
}
