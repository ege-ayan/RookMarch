import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { scatter } from "./terrain.ts";

/** Two blocks square and as high as a soldier. Many in a row are a hedge. */
export function growBush(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  const height = 3 + (scatter(x, z) % 2);
  world.fill({ from: [x, ground, z], to: [x + 2, ground + height, z + 2] }, Material.foliage);
}

export function growTree(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  const crown = ground + 7 + (scatter(x, z) % 4);
  world.fill({ from: [x - 3, crown, z - 3], to: [x + 5, crown + 4, z + 5] }, Material.foliage);
  world.fill({ from: [x - 4, crown + 1, z - 2], to: [x + 6, crown + 3, z + 4] }, Material.foliage);
  world.fill({ from: [x - 2, crown + 1, z - 4], to: [x + 4, crown + 3, z + 6] }, Material.foliage);
  world.fill({ from: [x - 1, crown + 4, z - 1], to: [x + 3, crown + 6, z + 3] }, Material.foliage);
  world.fill({ from: [x, ground, z], to: [x + 2, crown + 2, z + 2] }, Material.wood);
}

/** A small tree of an orchard, low enough to hide what stands under it from above. */
export function growFruitTree(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  const crown = ground + 5;
  world.fill({ from: [x, ground, z], to: [x + 1, crown + 1, z + 1] }, Material.wood);
  world.fill({ from: [x - 2, crown, z - 2], to: [x + 3, crown + 3, z + 3] }, Material.foliage);
  world.fill({ from: [x - 1, crown + 3, z - 1], to: [x + 2, crown + 4, z + 2] }, Material.foliage);
}

/** A hedge on a bank of earth, too high to look or to jump over. Straight, from one place to another in blocks. */
export function growHedge(world: VoxelWorld, from: readonly [number, number], to: readonly [number, number]): void {
  const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  for (let step = 0; step < steps; step += 1) {
    const x = from[0] + Math.round(((to[0] - from[0]) * step) / steps);
    const z = from[1] + Math.round(((to[1] - from[1]) * step) / steps);
    const ground = world.groundAt(x, z);
    const height = 5 + (scatter(x >> 2, z >> 2) % 3);
    world.fill({ from: [x, ground, z], to: [x + 2, ground + 1, z + 2] }, Material.soil);
    world.fill({ from: [x, ground + 1, z], to: [x + 2, ground + height, z + 2] }, Material.foliage);
  }
}

const FRONDS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;

/** A date palm: a bare trunk, and leaves that hang down from its top. */
export function growPalm(world: VoxelWorld, x: number, z: number): void {
  const top = world.groundAt(x, z) + 10 + (scatter(x, z) % 5);
  world.fill({ from: [x, world.groundAt(x, z), z], to: [x + 1, top, z + 1] }, Material.wood);
  world.fill({ from: [x - 1, top, z - 1], to: [x + 2, top + 1, z + 2] }, Material.foliage);
  for (const [east, south] of FRONDS) {
    for (let out = 1; out <= 5; out += 1) {
      const from = [x + east * out, top - Math.floor((out * out) / 9), z + south * out] as const;
      world.fill({ from, to: [from[0] + 1, from[1] + 1, from[2] + 1] }, Material.foliage);
    }
  }
}

/** From the lowest branches up: how far they reach from the trunk, in blocks. */
const PINE_TIERS = [4, 3, 4, 3, 2, 3, 2, 1] as const;

/** A tall pine under snow. Its lowest branches hang over a man's head, so that a wood can be fought in. */
export function growPine(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  const crown = ground + 6 + (scatter(x, z) % 3);
  for (const [tier, reach] of PINE_TIERS.entries()) {
    layBranches(world, [x, crown + tier, z], reach);
  }
  const top = crown + PINE_TIERS.length;
  world.fill({ from: [x, top, z], to: [x + 2, top + 2, z + 2] }, Material.foliage);
  world.fill({ from: [x, ground, z], to: [x + 2, top, z + 2] }, Material.wood);
  world.fill({ from: [x, top + 2, z], to: [x + 1, top + 3, z + 1] }, Material.snow);
}

/** A layer of a pine around its trunk of two blocks, without corners. What lies open to the sky is white. */
function layBranches(world: VoxelWorld, [x, y, z]: readonly [number, number, number], reach: number): void {
  for (let south = -reach; south < reach + 2; south += 1) {
    for (let east = -reach; east < reach + 2; east += 1) {
      const [alongX, alongZ] = [Math.abs(east - 0.5) - 0.5, Math.abs(south - 0.5) - 0.5];
      if (alongX + alongZ <= reach * 1.4 && scatter(x + east + y, z + south) % 11 !== 0) {
        const isWhite = Math.max(alongX, alongZ) >= reach - 1 && scatter(x + east, z + south + y) % 5 < 2;
        const from = [x + east, y, z + south] as const;
        const material = isWhite ? Material.snow : Material.foliage;
        world.fill({ from, to: [from[0] + 1, y + 1, from[2] + 1] }, material);
      }
    }
  }
}

/** A young pine, dense down to the ground. It hides whoever kneels behind it, and stops nothing. */
export function growSapling(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  for (const [up, reach] of [2, 1, 1, 0].entries()) {
    const from = [x - reach, ground + up, z - reach] as const;
    world.fill({ from, to: [x + reach + 1, ground + up + 1, z + reach + 1] }, Material.foliage);
  }
  world.fill({ from: [x, ground + 4, z], to: [x + 1, ground + 5, z + 1] }, Material.snow);
}

/** Where the boughs of a bare tree go, and how high above its fork they end. */
const BOUGHS = [
  [1, 0, 3],
  [-1, 0, 4],
  [0, 1, 4],
  [0, -1, 2],
  [1, 1, 5],
  [-1, -1, 5],
] as const;

/** A tree without its leaves, with snow along its boughs. */
export function growBareTree(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  const fork = ground + 6 + (scatter(x, z) % 2);
  world.fill({ from: [x, ground, z], to: [x + 2, fork + 1, z + 2] }, Material.wood);
  world.fill({ from: [x, fork, z], to: [x + 1, fork + 6, z + 1] }, Material.wood);
  for (const [east, south, rise] of BOUGHS) {
    for (let out = 1; out <= 4; out += 1) {
      const from = [x + east * out, fork + Math.floor((rise * out) / 4), z + south * out] as const;
      const isWhite = scatter(from[0], from[2]) % 3 === 0;
      world.fill({ from, to: [from[0] + 1, from[1] + 1, from[2] + 1] }, Material.wood);
      if (isWhite) {
        world.fill(
          { from: [from[0], from[1] + 1, from[2]], to: [from[0] + 1, from[1] + 2, from[2] + 1] },
          Material.snow,
        );
      }
    }
  }
}

/** The great fir of a market, hung with lamps. */
export function growFestiveFir(world: VoxelWorld, x: number, z: number): void {
  const ground = world.groundAt(x, z);
  world.fill({ from: [x - 3, ground, z - 3], to: [x + 5, ground + 1, z + 5] }, Material.stone);
  world.fill({ from: [x, ground, z], to: [x + 2, ground + 6, z + 2] }, Material.wood);
  for (let up = 0; up < 20; up += 1) {
    const reach = Math.max(0, Math.round((20 - up) * 0.36) - (up % 4 === 3 ? 0 : 1) + (up % 4 === 0 ? 1 : 0));
    layBranches(world, [x, ground + 5 + up, z], Math.min(7, reach));
  }
  for (let lamp = 0; lamp < 34; lamp += 1) {
    const up = 5 + Math.floor(lamp * 0.55);
    const reach = Math.min(7, Math.max(1, Math.round((25 - up) * 0.36)));
    const [east, south] = [Math.cos(lamp * 2.4) * reach, Math.sin(lamp * 2.4) * reach].map(Math.round);
    const from = [x + (east ?? 0), ground + up, z + (south ?? 0)] as const;
    world.fill({ from, to: [from[0] + 1, from[1] + 1, from[2] + 1] }, Material.lamp);
  }
  world.fill({ from: [x, ground + 25, z], to: [x + 2, ground + 27, z + 2] }, Material.lamp);
}
