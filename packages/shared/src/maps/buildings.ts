import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";

export const Side = { north: 0, south: 1, west: 2 } as const;
export type Side = (typeof Side)[keyof typeof Side];

/** A corner on the ground, in blocks. */
type Site = { x: number; z: number };

export type HousePlan = Site & {
  width: number;
  depth: number;
  storeys: 1 | 2;
  walls: Material;
  door: Side;
};

/** From one floor to the next, the floor itself included. */
const STOREY = 6;
const DOOR_WIDTH = 3;
const DOOR_HEIGHT = 5;

export function buildHouse(world: VoxelWorld, plan: HousePlan, ground: number): void {
  const { x, z, width, depth, storeys, walls } = plan;
  const top = ground + storeys * STOREY;
  buildShell(world, plan, ground, top, walls);
  world.fill({ from: [x, ground - 1, z], to: [x + width, ground, z + depth] }, Material.wood);
  for (let floor = ground; floor < top; floor += STOREY) {
    cutWindows(world, plan, floor + 2);
  }
  if (storeys === 2) {
    layUpperFloor(world, plan, ground);
    hangLoftLadder(world, plan, ground);
  }
  cutDoor(world, plan, ground);
  raiseRoof(world, plan, top);
  hangLamps(world, plan, ground);
}

export function buildChurch(world: VoxelWorld, { x, z }: Site, ground: number): void {
  const nave = { x: x + 10, z, width: 24, depth: 14 };
  const tower = { x, z: z + 2, width: 10, depth: 10 };
  const towerTop = ground + 34;
  buildShell(world, nave, ground, ground + 12, Material.stone);
  buildShell(world, tower, ground, towerTop, Material.stone);
  raiseRoof(world, nave, ground + 12);
  for (let along = nave.x + 4; along < nave.x + nave.width - 3; along += 5) {
    world.fill({ from: [along, ground + 4, z], to: [along + 2, ground + 9, z + nave.depth] }, Material.air);
  }
  // From the square into the tower, and from the tower into the nave.
  world.fill({ from: [x + 3, ground, z + 2], to: [x + 7, ground + 6, z + 3] }, Material.air);
  world.fill({ from: [x + 9, ground, z + 5], to: [x + 11, ground + 6, z + 9] }, Material.air);
  climbTower(world, tower, ground, towerTop - 8);
  hangLamp(world, [nave.x + 12, ground + 11, z + 7]);
  // The belfry is open on every side.
  world.fill({ from: [x + 2, towerTop - 6, z + 2], to: [x + 8, towerTop - 2, z + 12] }, Material.air);
  world.fill({ from: [x, towerTop - 6, z + 4], to: [x + 10, towerTop - 2, z + 10] }, Material.air);
  for (let layer = 0; layer < 5; layer += 1) {
    const from = [x + layer, towerTop + layer, z + 2 + layer] as const;
    world.fill({ from, to: [x + 10 - layer, towerTop + layer + 1, z + 12 - layer] }, Material.roofTile);
  }
  // The quick way up to the belfry, in full view of everyone west of it.
  world.addLadder({ x: x - 1, z: z + 7, wall: [1, 0], bottom: ground, top: towerTop - 6 });
}

export function buildBunker(world: VoxelWorld, { x, z }: Site, ground: number): void {
  world.fill({ from: [x, ground - 1, z], to: [x + 18, ground + 7, z + 16] }, Material.concrete);
  world.fill({ from: [x + 2, ground, z + 2], to: [x + 16, ground + 5, z + 14] }, Material.air);
  world.fill({ from: [x, ground + 2, z + 3], to: [x + 2, ground + 4, z + 13] }, Material.air);
  world.fill({ from: [x + 16, ground, z + 6], to: [x + 18, ground + 5, z + 10] }, Material.air);
  world.addLadder({ x: x + 9, z: z + 16, wall: [0, -1], bottom: ground, top: ground + 7 });
}

/** One under the ceiling, and one outside over the door. */
function hangLamps(world: VoxelWorld, { x, z, width, depth, storeys, door }: HousePlan, ground: number): void {
  const [middleX, middleZ] = [x + Math.floor(width / 2), z + Math.floor(depth / 2)];
  const outside = {
    [Side.north]: [middleX, z - 1],
    [Side.south]: [middleX, z + depth],
    [Side.west]: [x - 1, middleZ],
  } as const;
  const [doorX, doorZ] = outside[door];
  hangLamp(world, [middleX, ground + STOREY - (storeys === 2 ? 2 : 1), middleZ]);
  hangLamp(world, [doorX, ground + DOOR_HEIGHT, doorZ]);
}

export function hangLamp(world: VoxelWorld, [x, y, z]: readonly [number, number, number]): void {
  world.fill({ from: [x, y, z], to: [x + 1, y + 1, z + 1] }, Material.lamp);
}

/** A lamp on a post beside a road. */
export function raiseLampPost(world: VoxelWorld, { x, z }: Site, ground: number): void {
  world.fill({ from: [x, ground, z], to: [x + 1, ground + 6, z + 1] }, Material.wood);
  hangLamp(world, [x, ground + 6, z]);
}

type Footprint = Site & { width: number; depth: number };

function buildShell(
  world: VoxelWorld,
  { x, z, width, depth }: Footprint,
  bottom: number,
  top: number,
  walls: Material,
): void {
  world.fill({ from: [x, bottom, z], to: [x + width, top, z + depth] }, walls);
  world.fill({ from: [x + 1, bottom, z + 1], to: [x + width - 1, top, z + depth - 1] }, Material.air);
}

function cutWindows(world: VoxelWorld, { x, z, width, depth }: Footprint, sill: number): void {
  for (let along = 3; along < width - 4; along += 5) {
    world.fill({ from: [x + along, sill, z], to: [x + along + 2, sill + 3, z + depth] }, Material.air);
  }
  for (let along = 3; along < depth - 4; along += 5) {
    world.fill({ from: [x, sill, z + along], to: [x + 1, sill + 3, z + along + 2] }, Material.air);
    world.fill({ from: [x + width - 1, sill, z + along], to: [x + width, sill + 3, z + along + 2] }, Material.air);
  }
}

/** The ceiling of the ground floor, with stairs through it along the east wall. */
function layUpperFloor(world: VoxelWorld, { x, z, width, depth }: Footprint, ground: number): void {
  const level = ground + STOREY - 1;
  const stairs = x + width - 4;
  world.fill({ from: [x + 1, level, z + 1], to: [x + width - 1, level + 1, z + depth - 1] }, Material.wood);
  // Open from one block before the stairs, as whoever climbs still has their back over the floor.
  world.fill({ from: [stairs, level, z + 2], to: [stairs + 3, level + 1, z + 3 + STOREY] }, Material.air);
  for (let step = 0; step < STOREY; step += 1) {
    const from = [stairs, ground, z + 3 + step] as const;
    world.fill({ from, to: [stairs + 3, ground + step + 1, z + 4 + step] }, Material.wood);
  }
}

/** A second way to the upper floor: outside on the west wall, through a door of its own. */
function hangLoftLadder(world: VoxelWorld, { x, z, depth }: Footprint, ground: number): void {
  const middle = z + Math.floor(depth / 2);
  const floor = ground + STOREY;
  world.fill({ from: [x, floor, middle - 1], to: [x + 1, floor + DOOR_HEIGHT - 1, middle + 2] }, Material.air);
  world.addLadder({ x: x - 1, z: middle, wall: [1, 0], bottom: ground, top: floor });
}

function cutDoor(world: VoxelWorld, { x, z, width, depth, door }: HousePlan, ground: number): void {
  const middleX = x + Math.floor((width - DOOR_WIDTH) / 2);
  const middleZ = z + Math.floor((depth - DOOR_WIDTH) / 2);
  const corners = {
    [Side.north]: [middleX, z, DOOR_WIDTH, 1],
    [Side.south]: [middleX, z + depth - 1, DOOR_WIDTH, 1],
    [Side.west]: [x, middleZ, 1, DOOR_WIDTH],
  } as const;
  const [doorX, doorZ, sizeX, sizeZ] = corners[door];
  world.fill({ from: [doorX, ground, doorZ], to: [doorX + sizeX, ground + DOOR_HEIGHT, doorZ + sizeZ] }, Material.air);
}

/** A gabled roof along x that hangs one block over the walls. */
function raiseRoof(world: VoxelWorld, { x, z, width, depth }: Footprint, bottom: number): void {
  world.fill({ from: [x, bottom, z], to: [x + width, bottom + 1, z + depth] }, Material.wood);
  for (let layer = 0; layer * 2 < depth + 2; layer += 1) {
    const from = [x - 1, bottom + layer, z - 1 + layer] as const;
    world.fill({ from, to: [x + width + 1, bottom + layer + 1, z + depth + 1 - layer] }, Material.roofTile);
  }
}

/** Stairs that wind up inside a tower to a floor at `top`. They start south of its north-east corner. */
export function climbTower(world: VoxelWorld, { x, z, width, depth }: Footprint, ground: number, top: number): void {
  const inside = { x: x + 1, z: z + 1, width: width - 2, depth: depth - 2 };
  const steps = stepsAround(inside);
  const first = inside.width - STAIR_WIDTH * 2 + 2;
  world.fill({ from: [x + 1, top - 1, z + 1], to: [x + width - 1, top, z + depth - 1] }, Material.wood);
  for (let rise = 0; ground + rise < top; rise += 1) {
    const step = steps[(first + rise) % steps.length];
    if (step !== undefined) {
      const level = ground + rise;
      const endX = step.x + step.width;
      const endZ = step.z + step.depth;
      world.fill({ from: [step.x, level, step.z], to: [endX, level + 1, endZ] }, Material.wood);
      world.fill({ from: [step.x, level + 1, step.z], to: [endX, level + 1 + STAIR_HEADROOM, endZ] }, Material.air);
    }
  }
}

const STAIR_WIDTH = 2;
/** A player of nearly four blocks, whose back is still over a step when they are two steps higher. */
const STAIR_HEADROOM = 6;

/** One turn of steps clockwise from the north-west: a landing in each corner, single blocks between. */
function stepsAround({ x, z, width, depth }: Footprint): Footprint[] {
  const right = x + width - STAIR_WIDTH;
  const bottom = z + depth - STAIR_WIDTH;
  const landing = { width: STAIR_WIDTH, depth: STAIR_WIDTH };
  const alongX = { width: 1, depth: STAIR_WIDTH };
  const alongZ = { width: STAIR_WIDTH, depth: 1 };
  const acrossSteps = Array.from({ length: width - STAIR_WIDTH * 2 }, (_, step) => step);
  const downSteps = Array.from({ length: depth - STAIR_WIDTH * 2 }, (_, step) => step);
  return [
    { x, z, ...landing },
    ...acrossSteps.map((step) => ({ x: x + STAIR_WIDTH + step, z, ...alongX })),
    { x: right, z, ...landing },
    ...downSteps.map((step) => ({ x: right, z: z + STAIR_WIDTH + step, ...alongZ })),
    { x: right, z: bottom, ...landing },
    ...acrossSteps.map((step) => ({ x: right - 1 - step, z: bottom, ...alongX })),
    { x, z: bottom, ...landing },
    ...downSteps.map((step) => ({ x, z: bottom - 1 - step, ...alongZ })),
  ];
}
