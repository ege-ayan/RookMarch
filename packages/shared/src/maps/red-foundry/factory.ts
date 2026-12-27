import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { buildChimney, buildSignalBox, buildSilo } from "../kit/industry.ts";
import { Front, type Lot, plotOf } from "../kit/plot.ts";
import { Prop, placeProp } from "../kit/props.ts";
import { buildAssemblyHall, buildWorkshop } from "../kit/works.ts";
import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";
import { TRACKS } from "./city.ts";

const { north, east } = Front;

const HALL: Lot = [214, 136, 84, 48];
const WORKSHOPS = { west: [176, 130, 24, 48], east: [312, 130, 24, 48] } as const satisfies Record<string, Lot>;
const SILO: Lot = [247, 220, 18, 14];
/** The middle of each, in metres. */
const CHIMNEYS = [
  [308.5, 144],
  [308.5, 157],
  [308.5, 170],
] as const;

export function buildFactory(world: VoxelWorld): void {
  const door = (along: number, width = 7, height = 7): { along: number; width: number; height: number } => ({
    along,
    width,
    height,
  });
  // The finished tank leaves through the wide door in the south. No other lets one in.
  buildAssemblyHall(plotOf(world, HALL, north), {
    panels: Material.sootyBrick,
    front: [door(28), door(133)],
    back: [door(28), door(74, 20, 10), door(133)],
    ends: [door(44, 8)],
  });
  for (const [lot, panels] of [
    [WORKSHOPS.west, Material.concrete],
    [WORKSHOPS.east, Material.brick],
  ] as const) {
    buildWorkshop(plotOf(world, lot, east), {
      panels,
      front: [door(27), door(64)],
      back: [door(27), door(64)],
      ends: [door(20)],
    });
  }
  for (const [x, z] of CHIMNEYS) {
    buildChimney(world, x * BLOCKS, z * BLOCKS, 46);
  }
  buildSilo(world, plotOf(world, SILO, north), [SILO[0] * BLOCKS, SILO[1] * BLOCKS]);
  buildSignalBox(plotOf(world, [231, 217, 6, 5], north));
  digSewer(world);
  furnishFactory(world);
  shuntWagons(world);
}

/** Along the line, in metres: a hatch in each workshop and one among the lathes. */
const SEWER = { from: 186, to: 326, z: 173, hatches: [187, 238, 325] } as const;

const KERB = 2;

/** It lies too deep for craters, below a lid that nothing breaks. Bots know nothing of it. */
function digSewer(world: VoxelWorld): void {
  const { from, to, z, hatches } = SEWER;
  const [start, end, middle] = [from * BLOCKS, to * BLOCKS, z * BLOCKS];
  const level = world.groundAt(start, middle);
  const [floor, lid] = [level - 7, level - 3];
  world.fill({ from: [start - 1, floor - 1, middle - 3], to: [end + 1, lid + 1, middle + 3] }, Material.core);
  world.fill({ from: [start, floor, middle - 2], to: [end, lid, middle + 2] }, Material.air);
  for (const hatch of hatches) {
    const x = hatch * BLOCKS;
    // A kerb around it, or bots would fall in while they look elsewhere.
    world.fill({ from: [x - 2, level, middle - 1], to: [x + 2, level + KERB, middle + 3] }, Material.concrete);
    world.fill({ from: [x - 1, lid, middle], to: [x + 1, level + KERB, middle + 2] }, Material.air);
    world.fill({ from: [x - 1, floor, middle + 2], to: [x + 1, level + KERB, middle + 3] }, Material.core);
    world.addLadder({ x, z: middle + 1, wall: [0, 1], bottom: floor, top: level + KERB });
  }
}

/** Lathes in rows, hulls along the line that ends at the wide door, and what lies about in between. */
function furnishFactory(world: VoxelWorld): void {
  for (const [row, z] of [142.5, 148.5, 154.5, 166.5, 172, 177.5].entries()) {
    for (const [column, x] of [224, 230.5, 243.5, 268.5, 281.5, 288].entries()) {
      const machine = MACHINES[scatter(row + 3, column + 11) % MACHINES.length];
      if (machine !== undefined && machine !== null) {
        place(world, machine, x, z);
      }
    }
  }
  for (const z of [142, 150, 158]) {
    place(world, Prop.tankHull, 256, z, east);
  }
  place(world, Prop.tankHull, 236, 159);
  place(world, Prop.tankHull, 276, 161);
  for (const x of [182, 194, 318, 330]) {
    for (const z of [146, 154, 160, 169]) {
      place(world, scatter(x, z) % 3 === 0 ? Prop.crates : Prop.lathe, x, z, east);
    }
  }
}

/** What stands in a place of the hall. Some places are empty. */
const MACHINES = [Prop.lathe, Prop.lathe, Prop.crates, Prop.lathe, null, Prop.girders, Prop.lathe, Prop.lathe] as const;

function place(world: VoxelWorld, prop: Prop, x: number, z: number, front: Front = north): void {
  placeProp(world, { prop, x: x * BLOCKS, z: z * BLOCKS, front });
}

/** Goods wagons in staggered rows, in metres. The way of the finished tank stays free, and so do the trenches. */
const WAGONS: readonly (readonly number[])[] = [
  [164, 172, 184, 219, 227, 240, 272, 285, 293, 328, 340, 348],
  [152, 168, 176, 218, 234, 242, 270, 278, 294, 336, 344, 360],
  [158, 172, 180, 210, 222, 230, 282, 290, 302, 332, 340, 354],
];

function shuntWagons(world: VoxelWorld): void {
  for (const [track, places] of WAGONS.entries()) {
    for (const x of places) {
      const prop = scatter(x, track) % 4 === 0 ? Prop.flatWagon : Prop.wagon;
      placeProp(world, { prop, x: x * BLOCKS, z: (TRACKS[track] ?? 0) * BLOCKS });
    }
  }
}
