import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { scatter } from "../terrain.ts";

/** Trees of all kinds. `x` and `z` are where their trunk stands, in blocks. */
export type Grow = (world: VoxelWorld, x: number, z: number) => void;

type Middle = readonly [x: number, y: number, z: number];
type Reach = readonly [across: number, up: number];

/** A round mass of leaves with a ragged edge, in rows from the west to the east. */
function leaf(world: VoxelWorld, [x, y, z]: Middle, [across, up]: Reach, material: Material = Material.foliage): void {
  for (let rise = -up; rise <= up; rise += 1) {
    for (let south = -across; south <= across; south += 1) {
      const rest = 1 - (rise / (up + 0.5)) ** 2 - (south / (across + 0.5)) ** 2;
      const luck = scatter(x + south, z * 3 + y + rise);
      const half = rest <= 0 ? 0 : Math.round(Math.sqrt(rest) * across + (luck % 3) * 0.5 - 0.6);
      if (half > 0) {
        const shift = (luck >>> 4) % 2;
        world.fill(
          { from: [x - half + shift, y + rise, z + south], to: [x + half + 1, y + rise + 1, z + south + 1] },
          material,
        );
      }
    }
  }
}

function trunk(world: VoxelWorld, [x, y, z]: Middle, [thick, height]: Reach, bark: Material = Material.wood): void {
  world.fill({ from: [x, y - 1, z], to: [x + thick, y + height, z + thick] }, bark);
}

/** Broad and low, in the open. Its roots spread at its foot. */
export const growOak: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  const height = 7 + (luck % 3);
  leaf(world, [x + 1, y + height + 3, z + 1], [6, 3]);
  leaf(world, [x + 4 - (luck % 7), y + height + 5, z + ((luck >>> 3) % 5) - 1], [4, 3]);
  leaf(world, [x + ((luck >>> 5) % 7) - 3, y + height + 2, z + 4 - ((luck >>> 7) % 7)], [4, 2]);
  trunk(world, [x, y, z], [2, height + 3]);
  world.fill({ from: [x - 1, y, z], to: [x + 3, y + 1, z + 1] }, Material.wood);
  world.fill({ from: [x + 1, y, z - 1], to: [x + 2, y + 1, z + 3] }, Material.wood);
};

/** Of a wood: a tall bare trunk, and leaves only where there is light. */
export const growBeech: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  const height = 12 + (luck % 6);
  leaf(world, [x + 1, y + height + 2, z + 1], [5, 4]);
  leaf(world, [x + ((luck >>> 3) % 5) - 2, y + height - 2, z + ((luck >>> 6) % 5) - 2], [3, 2]);
  trunk(world, [x, y, z], [2, height + 3]);
};

/** Along a road, as slim as a column. */
export const growPoplar: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  const height = 20 + (luck % 6);
  leaf(world, [x, y + 4 + Math.floor(height / 2), z], [2, Math.floor(height / 2)]);
  trunk(world, [x, y, z], [1, height]);
};

export const growBirch: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  const height = 10 + (luck % 5);
  leaf(world, [x, y + height, z], [3, 4]);
  leaf(world, [x + (luck % 3) - 1, y + height - 4, z + ((luck >>> 3) % 3) - 1], [2, 1]);
  trunk(world, [x, y, z], [1, height + 2], Material.birch);
};

/** A cone of dark needles, tier over tier. Under its lowest branches there is room to kneel. */
export const growSpruce: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  const tiers = 5 + (luck % 3);
  const foot = y + 3 + (luck % 2);
  for (let tier = 0; tier < tiers; tier += 1) {
    const reach = Math.max(1, Math.round((tiers - tier) * 0.8));
    leaf(world, [x, foot + tier * 3, z], [reach, 1], Material.needles);
    leaf(world, [x, foot + tier * 3 + 1, z], [Math.max(1, reach - 1), 1], Material.needles);
  }
  trunk(world, [x, y, z], [1, tiers * 3 + 3]);
  world.fill({ from: [x, foot + tiers * 3, z], to: [x + 1, foot + tiers * 3 + 2, z + 1] }, Material.needles);
};

/** Of the south: a bare trunk that leans a little, and a flat crown like an umbrella. */
export const growStonePine: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  const height = 12 + (luck % 5);
  const lean = (luck >>> 3) % 2 === 0 ? 1 : -1;
  const bend = Math.floor(height / 2);
  trunk(world, [x, y, z], [1, bend + 1]);
  trunk(world, [x + lean, y + bend, z], [1, height - bend + 1]);
  leaf(world, [x + lean, y + height + 1, z], [6, 1], Material.needles);
  leaf(world, [x + lean, y + height + 2, z], [4, 1], Material.needles);
};

export const growCypress: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  const half = 6 + (luck % 3);
  leaf(world, [x, y + half + 1, z], [1, half], Material.needles);
  leaf(world, [x, y + half - 1, z], [2, half - 3], Material.needles);
  trunk(world, [x, y, z], [1, half]);
};

export const growOlive: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  leaf(world, [x + (luck % 2), y + 6, z], [3, 2]);
  trunk(world, [x, y, z], [1, 5]);
  world.fill({ from: [x + 1, y + 2, z], to: [x + 2, y + 5, z + 1] }, Material.wood);
};

/** Two sorts of a low bush, and what is left of a tree after a shell. */
export const growThicket: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  leaf(world, [x, y + 1, z], [2 + (luck % 2), 1 + ((luck >>> 3) % 2)]);
};

export const growSprout: Grow = (world, x, z) => {
  const y = world.groundAt(x, z);
  world.fill({ from: [x, y, z], to: [x + 1, y + 1 + (scatter(x, z) % 2), z + 1] }, Material.foliage);
};

/** A trunk that a shell has broken off, with its splinters standing. */
export const leaveStump: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  const height = 2 + (luck % 6);
  trunk(world, [x, y, z], [2, height]);
  trunk(world, [x, y, z], [1, height + 2]);
};

/** What fell when the stump beside it was made. It lies across, a block thick. */
export const fellTrunk: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  const length = 7 + (luck % 7);
  const [east, south] = luck % 2 === 0 ? [length, 1] : [1, length];
  world.fill({ from: [x, y, z], to: [x + east, y + 1, z + south] }, Material.wood);
};

/** Dead since a fire: bare boughs and no leaves. */
export const growDeadTree: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  const height = 9 + (luck % 5);
  trunk(world, [x, y, z], [1, height]);
  for (let bough = 0; bough < 4; bough += 1) {
    const [east, south] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ][(bough + luck) % 4] ?? [1, 0];
    const fork = y + height - 2 - bough * 1.5;
    for (let out = 1; out <= 2 + ((luck >>> bough) % 3); out += 1) {
      const from = [x + (east ?? 0) * out, Math.floor(fork + out * 0.7), z + (south ?? 0) * out] as const;
      world.fill({ from, to: [from[0] + 1, from[1] + 1, from[2] + 1] }, Material.wood);
    }
  }
};

/** High on one leg, with a dark face. Many of them hide a man. */
export const growSunflower: Grow = (world, x, z) => {
  const y = world.groundAt(x, z);
  const height = 2 + (scatter(x, z) % 2);
  world.fill({ from: [x, y, z], to: [x + 1, y + height, z + 1] }, Material.foliage);
  world.fill({ from: [x, y + height, z], to: [x + 1, y + height + 1, z + 1] }, Material.wheat);
};

/** Of an orchard: low enough to look over from a window, with red fruit. */
export const growFruit: Grow = (world, x, z) => {
  const [y, luck] = [world.groundAt(x, z), scatter(x, z)];
  leaf(world, [x, y + 5, z], [3, 2]);
  trunk(world, [x, y, z], [1, 5]);
  for (const [east, south] of [
    [2, -1],
    [-2, 1],
    [1, 2],
  ] as const) {
    const up = y + 4 + ((luck >>> (east + 3)) % 3);
    world.fill({ from: [x + east, up, z + south], to: [x + east + 1, up + 1, z + south + 1] }, Material.roofTile);
  }
};
