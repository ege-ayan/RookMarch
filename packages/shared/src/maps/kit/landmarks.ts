import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { climbTower } from "../buildings.ts";
import { type HouseLook, layFoundation, raiseGable, STOREY } from "./house.ts";
import type { Plot } from "./plot.ts";

/** Buildings to find one's way by. What nothing breaks keeps them standing until the end of a match. */

const TOWER = { size: 12, height: 36, coreHeight: 12, belfry: 8 } as const;

/**
 * A church with its tower at the western end and doors to the south, west and north, in blocks: 58 long
 * and 24 deep. `x` and `z` are its north-western corner.
 */
export function buildGreatChurch(world: VoxelWorld, nave: Plot, tower: { x: number; z: number }): void {
  const { width, depth } = nave;
  const top = 18;
  layFoundation(nave, Material.stone);
  nave.fill([0, 0, 0], [width, top, depth], Material.stone);
  nave.fill([1, 0, 1], [width - 1, top, depth - 1], Material.air);
  for (let along = 5; along < width - 4; along += 7) {
    for (const back of [0, depth - 1]) {
      nave.fill([along, 4, back], [along + 2, 13, back + 1], Material.air);
    }
  }
  // Pillars stand clear of the way from door to door.
  for (let along = 8; along < width - 8; along += 7) {
    nave.fill([along, 0, 5], [along + 2, top, 7], Material.stone);
    nave.fill([along, 0, depth - 7], [along + 2, top, depth - 5], Material.stone);
    nave.fill([along + 3, 0, 8], [along + 4, 2, 11], Material.wood);
    nave.fill([along + 3, 0, depth - 11], [along + 4, 2, depth - 8], Material.wood);
  }
  const door = Math.floor(width / 2) - 2;
  for (const back of [0, depth - 1]) {
    nave.fill([door, 0, back], [door + 5, 7, back + 1], Material.air);
  }
  nave.fill([1, top - 1, 1], [width - 1, top, depth - 1], Material.wood);
  raiseGable(nave, { walls: Material.stone, roof: Material.slate }, top);
  // The altar lies under a hole in the roof.
  nave.fill([width - 4, 0, 9], [width - 1, 1, depth - 9], Material.stone);
  nave.fill([width - 12, top - 1, 7], [width - 5, top + 16, 15], Material.air);
  buildBelfry(world, tower, nave.ground);
}

function buildBelfry(world: VoxelWorld, { x, z }: { x: number; z: number }, ground: number): void {
  const { size, height, coreHeight, belfry } = TOWER;
  const top = ground + height;
  world.fill({ from: [x, ground - 5, z], to: [x + size, top, z + size] }, Material.stone);
  world.fill(
    { from: [x + 1, ground - 5, z + 1], to: [x + size - 1, ground + coreHeight, z + size - 1] },
    Material.core,
  );
  world.fill({ from: [x + 2, ground, z + 2], to: [x + size - 2, top, z + size - 2] }, Material.air);
  climbTower(world, { x: x + 1, z: z + 1, width: size - 2, depth: size - 2 }, ground, top - belfry);
  // In from the west, and through to the nave.
  world.fill({ from: [x, ground, z + 4], to: [x + 2, ground + 6, z + 8] }, Material.air);
  world.fill({ from: [x + size - 2, ground, z + 4], to: [x + size + 1, ground + 6, z + 8] }, Material.air);
  const [low, high] = [top - belfry + 2, top - 2];
  world.fill({ from: [x + 3, low, z], to: [x + size - 3, high, z + size] }, Material.air);
  world.fill({ from: [x, low, z + 3], to: [x + size, high, z + size - 3] }, Material.air);
  for (let layer = 0; layer * 2 < size; layer += 1) {
    const [from, to] = [layer, size - layer];
    const up = top + layer * 2;
    world.fill({ from: [x + from, up, z + from], to: [x + to, up + 2, z + to] }, Material.slate);
  }
  // The quick way up, in full view of the north.
  world.fill({ from: [x + 5, top - belfry, z], to: [x + 8, top - belfry + 5, z + 2] }, Material.air);
  world.addLadder({ x: x + 6, z: z - 1, wall: [0, 1], bottom: ground, top: top - belfry });
}

/** A round white tower with sails to the west and a gallery half way up. `x` and `z` are its middle. */
export function buildWindmill(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  const [floor, top] = [ground + 13, ground + 24];
  disc(world, [x, z], 9, [ground - 5, ground], Material.stone);
  for (let up = ground; up < top; up += 1) {
    const reach = 7 - Math.floor((up - ground) / 9);
    disc(world, [x, z], reach, [up, up + 1], up < ground + 4 ? Material.stone : Material.plaster);
    disc(world, [x, z], reach - 1, [up, up + 1], Material.air);
  }
  disc(world, [x, z], 9, [floor - 1, floor], Material.wood);
  for (const [fromX, toX] of [
    [x - 8, x - 4],
    [x + 4, x + 8],
  ] as const) {
    world.fill({ from: [fromX, ground, z - 2], to: [toX, ground + 5, z + 2] }, Material.air);
  }
  world.fill({ from: [x, ground, z + 6], to: [x + 1, floor, z + 7] }, Material.stone);
  world.addLadder({ x, z: z + 7, wall: [0, -1], bottom: ground, top: floor });
  world.fill({ from: [x - 1, floor - 1, z + 7], to: [x + 2, floor, z + 9] }, Material.air);
  world.fill({ from: [x - 2, floor, z + 3], to: [x + 2, floor + 5, z + 7] }, Material.air);
  world.fill({ from: [x - 8, floor, z - 2], to: [x - 4, floor + 5, z + 2] }, Material.air);
  for (let layer = 0; layer < 5; layer += 1) {
    disc(world, [x, z], 6 - layer, [top + layer, top + layer + 1], Material.slate);
  }
  turnSails(world, [x - 8, top - 2, z]);
}

function turnSails(world: VoxelWorld, [x, y, z]: readonly [number, number, number]): void {
  world.fill({ from: [x, y - 1, z - 1], to: [x + 4, y + 1, z + 1] }, Material.wood);
  for (let out = 2; out < 13; out += 1) {
    for (const [up, aside] of [
      [out, out],
      [-out, out],
      [out, -out],
      [-out, -out],
    ] as const) {
      const from = [x, y + Math.round(up * 0.75), z + Math.round(aside * 0.75)] as const;
      world.fill({ from, to: [x + 1, from[1] + 2, from[2] + 2] }, out > 3 ? Material.cloth : Material.wood);
    }
  }
}

/** A tank of brick on six pillars, with a gallery around it. `x` and `z` are its middle. */
export function buildWaterTower(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  const [gallery, top] = [ground + 16, ground + 27];
  for (const [alongX, alongZ] of [
    [-6, -6],
    [4, -6],
    [-6, 4],
    [4, 4],
  ] as const) {
    const from = [x + alongX, ground - 4, z + alongZ] as const;
    world.fill({ from, to: [from[0] + 2, gallery, from[2] + 2] }, Material.core);
  }
  disc(world, [x, z], 11, [gallery - 1, gallery], Material.concrete);
  disc(world, [x, z], 7, [gallery, top], Material.brick);
  disc(world, [x, z], 6, [gallery + 1, top - 1], Material.air);
  disc(world, [x, z], 8, [top, top + 1], Material.slate);
  disc(world, [x, z], 5, [top + 1, top + 3], Material.slate);
  world.fill({ from: [x - 1, ground, z - 1], to: [x + 1, gallery - 1, z + 1] }, Material.brick);
  // A single column of concrete carries the ladder.
  world.fill({ from: [x + 10, ground - 4, z], to: [x + 11, gallery, z + 1] }, Material.concrete);
  world.addLadder({ x: x + 11, z, wall: [-1, 0], bottom: ground, top: gallery });
  for (let around = 0; around < 80; around += 1) {
    const angle = (around / 80) * Math.PI * 2;
    const [railX, railZ] = [x + Math.round(Math.cos(angle) * 10 - 0.5), z + Math.round(Math.sin(angle) * 10 - 0.5)];
    if (Math.abs(railZ - z) > 2 || railX < x) {
      world.fill({ from: [railX, gallery, railZ], to: [railX + 1, gallery + 2, railZ + 1] }, Material.metal);
    }
  }
}

/** Everything within so many blocks of an axis, between two heights. */
export function disc(
  world: VoxelWorld,
  [x, z]: readonly [number, number],
  reach: number,
  [bottom, top]: readonly [number, number],
  material: Material,
): void {
  for (let row = -reach; row < reach; row += 1) {
    const half = Math.round(Math.sqrt(reach ** 2 - (row + 0.5) ** 2));
    world.fill({ from: [x - half, bottom, z + row], to: [x + half, top, z + row + 1] }, material);
  }
}

/** A barn with wide doors at both ends and a loft that a ladder leads to. */
export function buildBarn(plot: Plot, { walls, roof }: Pick<HouseLook, "walls" | "roof">): void {
  const { width, depth } = plot;
  const top = STOREY + 4;
  layFoundation(plot, Material.soil);
  plot.fill([0, 0, 0], [width, top, depth], walls);
  plot.fill([0, 0, 0], [width, 2, depth], Material.stone);
  plot.fill([1, 0, 1], [width - 1, top, depth - 1], Material.air);
  const middle = Math.floor(depth / 2);
  for (const along of [0, width - 1]) {
    plot.fill([along, 0, middle - 4], [along + 1, 7, middle + 4], Material.air);
  }
  const door = Math.floor(width / 2) - 2;
  plot.fill([door, 0, 0], [door + 4, 6, 1], Material.air);
  plot.fill([1, STOREY, 1], [width - 1, STOREY + 1, middle - 3], Material.wood);
  plot.fill([3, STOREY + 1, 0], [6, STOREY + 4, 1], Material.air);
  plot.ladder(width - 8, middle - 3, [0, -1], [0, STOREY + 1]);
  plot.column(width - 8, middle - 4, [0, STOREY], Material.wood);
  plot.fill([2, 0, depth - 4], [6, 2, depth - 1], Material.hay);
  plot.fill([6, 0, depth - 4], [10, 4, depth - 1], Material.hay);
  raiseGable(plot, { walls, roof }, top);
}
