import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Fence, fenceAlong } from "../kit/along.ts";
import { buildBridge } from "../kit/bridges.ts";
import { buildHouse, State } from "../kit/house.ts";
import { buildChimney, buildSignalBox } from "../kit/industry.ts";
import { buildBarn, buildGreatChurch, buildWaterTower, buildWindmill } from "../kit/landmarks.ts";
import { raiseDome } from "../kit/medina.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import type { SitePlan } from "../kit/site-plan.ts";
import { type Placed, placeAll } from "../kit/strew.ts";
import { growBirch, growFruit } from "../kit/trees.ts";
import { buildHomestead, type Homestead, IZBA, landOf, WHITE_IZBA } from "../kit/village.ts";
import { buildPlatform } from "../kit/winter.ts";
import { buildWorkshop } from "../kit/works.ts";
import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";
import { BRICKWORKS, CHURCH, FARM, LEVEL, RAIL_LEVEL, STATION, UNDERPASSES, WINDMILLS } from "./plan.ts";

const { north, east, south, west } = Front;

/** Where each house stands and which way it looks: along the roads. */
const HOMES: readonly (readonly [x: number, z: number, front: Front])[] = [
  // The village with the church.
  [340, 338, north],
  [406, 344, north],
  [324, 366, east],
  [358, 370, west],
  [326, 390, east],
  [364, 392, west],
  [356, 418, south],
  [378, 422, south],
  [366, 298, south],
  [388, 298, south],
  // The one on the river.
  [456, 450, north],
  [478, 450, north],
  [524, 448, north],
  [546, 450, north],
  [568, 454, north],
  [590, 458, north],
  [484, 474, east],
  [518, 474, west],
  [434, 454, north],
  // The one in the east.
  [612, 330, north],
  [634, 328, north],
  [666, 328, east],
  [664, 350, east],
  [662, 372, east],
  [690, 344, west],
  [692, 366, west],
  [688, 388, west],
  [648, 394, east],
  // Hamlets that the front has not reached.
  [300, 86, north],
  [322, 94, north],
  [276, 84, north],
  [254, 88, north],
  [170, 507, north],
  [194, 505, north],
  [218, 500, north],
  [770, 106, north],
  [794, 103, north],
  [818, 101, north],
  [800, 506, north],
  [824, 511, north],
  [778, 502, north],
];

export function buildVillages(world: VoxelWorld, plan: SitePlan): void {
  const { nave, tower } = CHURCH;
  plan.take([nave[0] - 9, nave[1] - 3, 42, 18]);
  buildGreatChurch(world, plotOf(world, nave, north), { x: tower[0] * BLOCKS, z: tower[1] * BLOCKS });
  const level = world.groundAt(nave[0] * BLOCKS, nave[1] * BLOCKS);
  // Onions instead of a spire.
  const towerMiddle = [tower[0] * BLOCKS + 6, tower[1] * BLOCKS + 6] as const;
  raiseDome(world, towerMiddle, level + 36, 6);
  raiseDome(world, [nave[0] * BLOCKS + 30, nave[1] * BLOCKS + 12], level + 31, 5);
  for (const [x, z, front] of HOMES) {
    if (plan.isClear(landOf({ at: [x, z], front }))) {
      buildHomestead(world, plan, homeAt(x, z, front));
    }
  }
}

function homeAt(x: number, z: number, front: Front): Homestead {
  const luck = scatter(x, z);
  const logs = { ...IZBA, roof: luck % 4 === 0 ? Material.slate : Material.hay };
  return {
    at: [x, z],
    front,
    look: (luck >>> 4) % 3 === 0 ? WHITE_IZBA : logs,
    state: [State.whole, State.whole, State.holed, State.ruined, State.whole][luck % 5] ?? State.whole,
    fence: luck % 2 === 0 ? Fence.pickets : Fence.boards,
    fruit: luck % 3 === 0 ? growBirch : growFruit,
  };
}

/** Stables, a barn as long as a street, workshops for tractors and the house of the committee. */
export function buildFarm(world: VoxelWorld, plan: SitePlan): void {
  const [x, z] = FARM;
  for (const [lot, front] of [
    [[x + 2, z + 2, 28, 12], north],
    [[x + 2, z + 18, 28, 12], north],
    [[x + 44, z + 4, 12, 26], west],
  ] as const) {
    plan.take(lot, 1);
    buildBarn(plotOf(world, lot, front), { walls: Material.wood, roof: Material.hay });
  }
  const workshop = [x + 4, z + 64, 24, 24] as const;
  plan.take(workshop, 1);
  buildWorkshop(plotOf(world, workshop, north), {
    panels: Material.brick,
    front: [{ along: 27, width: 8, height: 8 }],
    back: [{ along: 27, width: 8, height: 8 }],
    ends: [{ along: 20, width: 7, height: 7 }],
  });
  const office = [x + 46, z + 66, 18, 10] as const;
  plan.take(office, 1);
  buildHouse(plotOf(world, office, north), {
    storeys: 2,
    walls: Material.whitewash,
    trim: Material.brick,
    roof: Material.roofTile,
    state: State.holed,
  });
  buildWaterTower(world, (x + 66) * BLOCKS, (z + 40) * BLOCKS);
  plan.takeAround([x + 66, z + 40], 7);
  placeAll(world, plan, [
    [Prop.wreck, x + 26, z + 44],
    [Prop.wreck, x + 58, z + 56, east],
    [Prop.statue, x + 45, z + 48],
    [Prop.haystack, x + 8, z + 38],
    [Prop.haystack, x + 14, z + 40],
    [Prop.haystack, x + 64, z + 14],
    [Prop.haystack, x + 64, z + 22],
    [Prop.cart, x + 22, z + 36],
    [Prop.lorry, x + 50, z + 38],
    [Prop.trough, x + 34, z + 16, east],
    [Prop.well, x + 42, z + 58],
    [Prop.drums, x + 32, z + 74],
    [Prop.tankHull, x + 34, z + 82, east],
    [Prop.crates, x + 56, z + 82],
    [Prop.sandbags, x + 20, z + 60],
    [Prop.sandbags, x + 52, z + 62],
    [Prop.fieldGun, x + 66, z + 62],
  ]);
}

export function buildRailway(world: VoxelWorld, plan: SitePlan): void {
  for (const x of UNDERPASSES) {
    // Arches of brick through the bank, high enough for any tank.
    const [from, to] = [(x - 5) * BLOCKS, (x + 5) * BLOCKS];
    const [start, end] = [144 * BLOCKS, 182 * BLOCKS];
    for (let z = start; z < end; z += 1) {
      const level = world.groundAt(x * BLOCKS, z);
      if (level > LEVEL) {
        world.fill({ from: [from, LEVEL - 2, z], to: [to, LEVEL, z + 1] }, Material.gravel);
        world.fill({ from: [from, LEVEL, z], to: [to, Math.max(level, LEVEL + 7), z + 1] }, Material.air);
      }
    }
    buildBridge(world, [x - 7, 152, 14, 13.5], {
      road: Material.gravel,
      walls: Material.brick,
      level: RAIL_LEVEL,
      every: 40,
    });
  }
  plan.take(STATION, 2);
  buildHouse(plotOf(world, STATION, south), {
    storeys: 2,
    walls: Material.brick,
    trim: Material.whitewash,
    roof: Material.roofTile,
    state: State.holed,
  });
  buildPlatform(plotOf(world, [598, 190, 3, 12], west));
  plan.take(BRICKWORKS, 2);
  buildWorkshop(plotOf(world, BRICKWORKS, south), {
    panels: Material.brick,
    front: [
      { along: 27, width: 8, height: 8 },
      { along: 64, width: 8, height: 8 },
    ],
    back: [{ along: 40, width: 8, height: 8 }],
    ends: [{ along: 20, width: 7, height: 7 }],
  });
  buildChimney(world, 667 * BLOCKS, 196 * BLOCKS, 52);
  plan.takeAround([667, 196], 5);
  const box = [544, 178, 6, 5] as const;
  plan.take(box, 2);
  buildSignalBox(plotOf(world, box, north));
  for (const [x, z] of WINDMILLS) {
    buildWindmill(world, x * BLOCKS, z * BLOCKS);
    plan.takeAround([x, z], 8);
  }
}

/** Fords and two bridges of logs. */
export function buildCrossings(world: VoxelWorld, plan: SitePlan): void {
  const bridge = [506, 484, 9, 36] as const;
  buildBridge(world, bridge, { road: Material.wood, walls: Material.wood, level: LEVEL, every: 10 });
  plan.take(bridge, 1);
  const boats: Placed[] = [
    [Prop.boat, 470, 488],
    [Prop.boat, 548, 494],
  ];
  placeAll(world, plan, boats);
  fenceAlong(
    world,
    [
      [470, 366],
      [470, 300],
    ],
    Fence.rails,
    [
      [470, 330],
      [470, 318],
      [470, 322],
    ],
  );
}
