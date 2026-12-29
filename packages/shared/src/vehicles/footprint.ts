import { resistanceOf } from "../destruction/shatter.ts";
import { alongHull, type Hull } from "../movement/hulls.ts";
import { BLOCK_METRES } from "../world/dimensions.ts";
import { LOOSE, Material } from "../world/material.ts";
import type { Block, VoxelWorld } from "../world/voxel-world.ts";
import type { TankState } from "./tank.ts";
import { tankHull } from "./tank-hulls.ts";
import { TankKind, type TankType } from "./tank-kinds.ts";

type Placed = Pick<TankState, "kind" | "make" | "place" | "yaw" | "pitch" | "roll">;

/** What rises further than this above the tracks stops a tank: it climbs one block, but not two. */
const CLIMB_METRES = 0.9;
/** A wall is broken down to this far above the tracks. What is lower still holds the tank up. */
const SCRAPE_METRES = 0.3;
/** A tank breaks through brick and stone. */
const MOST_RESISTANCE = resistanceOf(Material.brick);

/** Sides may touch without being in each other's way. */
const CLEARANCE_METRES = 0.05;
/** How far below its tracks a tank looks for ground. */
const DEPTH_BLOCKS = 14;

/** Where tracks or wheels touch the ground, as shares of half the width and length. */
const ACROSS = [-0.8, 0.8] as const;
const ALONG = [-0.9, -0.45, 0, 0.45, 0.9] as const;
const CONTACTS = ACROSS.flatMap((across) => ALONG.map((along) => ({ across, along })));

/** `underside` is how high the tank is over it, in metres. */
type Column = { x: number; z: number; underside: number };

type Outline = Pick<Hull, "place" | "yaw" | "size">;

/** How a tank would come to rest where it is. */
export type Rest = { height: number; pitch: number; roll: number };

/** How many columns of blocks are in the way of a tank there that it cannot break. */
export function obstruction(world: VoxelWorld, tank: Placed): number {
  return columnsUnder(tank).filter((column) => {
    return blocksAhead(world, tank, column, CLIMB_METRES).some((block) => !isCrushable(world, tank, block));
  }).length;
}

/** Everything that a tank breaks where it is, just by driving there. */
export function crushedBy(world: VoxelWorld, tank: Placed): Block[] {
  return columnsUnder(tank).flatMap((column) => {
    // What it can climb, it leaves alone.
    const isInTheWay = blocksAhead(world, tank, column, CLIMB_METRES).length > 0;
    return isInTheWay
      ? blocksAhead(world, tank, column, SCRAPE_METRES).filter((block) => isCrushable(world, tank, block))
      : [];
  });
}

/** The same for a tank that was just played for a tick. One that stands still breaks nothing. */
export function crushedOnTheMove(world: VoxelWorld, tank: TankState): Block[] {
  return tank.speed === 0 && tank.turn === 0 && tank.fall === 0 ? [] : crushedBy(world, tank);
}

/** What a tank breaks that has just moved. Blocks that it was in already do not count, broken or not. */
export function crushedOnWay(world: VoxelWorld, from: Placed, to: Placed): Block[] {
  const isCovered = coverOf(from);
  return crushedBy(world, to).filter(({ place: [x, , z] }) => isCovered(x, z) === null);
}

function reachOf(tank: TankType): [halfWidth: number, halfLength: number] {
  const { size } = tankHull(tank);
  return [size.halfWidth - CLEARANCE_METRES, size.halfLength - CLEARANCE_METRES];
}

/** All columns of blocks that the hull of a tank reaches into. */
function columnsUnder(tank: Placed): Column[] {
  const { place, yaw } = tank;
  const [halfWidth, halfLength] = reachOf(tank);
  const [absSin, absCos] = [Math.abs(Math.sin(yaw)), Math.abs(Math.cos(yaw))];
  const reachX = halfWidth * absCos + halfLength * absSin;
  const reachZ = halfWidth * absSin + halfLength * absCos;
  const undersideAt = coverOf(tank);
  const columns: Column[] = [];
  for (let z = blockOf(place[2] - reachZ); z <= blockOf(place[2] + reachZ); z += 1) {
    for (let x = blockOf(place[0] - reachX); x <= blockOf(place[0] + reachX); x += 1) {
      const underside = undersideAt(x, z);
      if (underside !== null) {
        columns.push({ x, z, underside });
      }
    }
  }
  return columns;
}

/** Tells how high the underside of a tank is over a column, or null where the hull does not reach. */
function coverOf(tank: Placed): (x: number, z: number) => number | null {
  const { place, yaw } = tank;
  const [halfWidth, halfLength] = reachOf(tank);
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  // How far a block reaches from its own middle, along the sides of the hull.
  const blockReach = (BLOCK_METRES / 2) * (Math.abs(sin) + Math.abs(cos));
  return (x, z) => {
    const [awayX, awayZ] = [middleOf(x) - place[0], middleOf(z) - place[2]];
    const across = awayX * cos - awayZ * sin;
    const along = awayX * sin + awayZ * cos;
    const isUnder = Math.abs(across) < halfWidth + blockReach && Math.abs(along) < halfLength + blockReach;
    return isUnder ? heightAt(tank, across, along) : null;
  };
}

/** Whether a tank would be in the hull of something else. */
export function overlaps(tank: Pick<Hull, "place" | "yaw"> & TankType, other: Outline): boolean {
  const one = { place: tank.place, yaw: tank.yaw, size: tankHull(tank).size };
  if (Math.abs(one.place[1] - other.place[1]) >= Math.max(one.size.height, other.size.height)) {
    return false;
  }
  return !(isApart(one, other) || isApart(other, one));
}

/** Where the ground would hold a tank up, and how it would lean on it. */
export function restOf(world: VoxelWorld, tank: Placed): Rest {
  const [sin, cos] = [Math.sin(tank.yaw), Math.cos(tank.yaw)];
  const { size } = tankHull(tank);
  const contacts = CONTACTS.map(({ across, along }) => {
    return { across: across * size.halfWidth, along: along * size.halfLength };
  });
  const heights = contacts.map(({ across, along }) => {
    const x = tank.place[0] + across * cos + along * sin;
    const z = tank.place[2] + along * cos - across * sin;
    return groundAt(world, x, z, heightAt(tank, across, along));
  });
  const sumOf = (share: (contact: { across: number; along: number }) => number): number =>
    contacts.reduce((sum, contact, index) => sum + share(contact) * (heights[index] ?? 0), 0);
  const middle = sumOf(() => 1) / contacts.length;
  const slopeAcross = sumOf(({ across }) => across) / contacts.reduce((sum, { across }) => sum + across ** 2, 0);
  const slopeAlong = sumOf(({ along }) => along) / contacts.reduce((sum, { along }) => sum + along ** 2, 0);
  const sunk = contacts.map(({ across, along }, index) => {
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

/** The firm blocks of a column from so many metres above the underside of a tank up to its roof. */
function blocksAhead(world: VoxelWorld, tank: TankType, { x, z, underside }: Column, above: number): Block[] {
  const blocks: Block[] = [];
  const top = blockOf(underside + tankHull(tank).size.height);
  for (let y = blockOf(underside + above); y <= top; y += 1) {
    if (isFirm(world, x, y, z)) {
      blocks.push({ place: [x, y, z], material: world.materialAt(x, y, z) });
    }
  }
  return blocks;
}

/** Whether a tank breaks a block by driving into it: what people have built, but not of steel or concrete. No car does. */
function isCrushable(world: VoxelWorld, { kind }: TankType, { place: [x, y, z], material }: Block): boolean {
  if (kind === TankKind.car) {
    return false;
  }
  const isWeak = resistanceOf(material) <= MOST_RESISTANCE || material === Material.rust;
  return isWeak && y >= world.groundAt(x, z);
}

/** Whether a block holds or stops a tank. It drives through hedges and branches. */
function isFirm(world: VoxelWorld, x: number, y: number, z: number): boolean {
  const material = world.materialAt(x, y, z);
  return !(material === Material.air || LOOSE.has(material));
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
