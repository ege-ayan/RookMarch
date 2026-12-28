import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { stations } from "../kit/along.ts";
import { buildBridge } from "../kit/bridges.ts";
import { buildHall } from "../kit/halls.ts";
import { State } from "../kit/house.ts";
import { buildChimney, buildSignalBox, buildSilo } from "../kit/industry.ts";
import { buildBarn, buildWaterTower, disc } from "../kit/landmarks.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { buildQuarter, stylesOf, worn } from "../kit/quarters.ts";
import { Roof } from "../kit/roofs.ts";
import type { SitePlan } from "../kit/site-plan.ts";
import { type Placed, placeAll } from "../kit/strew.ts";
import { buildTownhouse } from "../kit/townhouse.ts";
import { buildHomestead, IZBA, WHITE_IZBA } from "../kit/village.ts";
import { Wear } from "../kit/wear.ts";
import { buildBarge, buildPlatform, raiseIceRidge } from "../kit/winter.ts";
import { buildAssemblyHall, buildWorkshop } from "../kit/works.ts";
import { BLOCKS, inBlocks } from "../layout.ts";
import { growBareTree } from "../plants.ts";
import { scatter } from "../terrain.ts";
import {
  CITY_LEVEL,
  ELEVATOR,
  FACTORY,
  FOUNTAIN,
  ICE_LEVEL,
  KURGAN,
  MILL,
  PAVLOV,
  QUARTERS,
  STATION,
  STORE,
} from "./plan.ts";

const { north, east, south, west } = Front;

const CENTRE = stylesOf([Material.plaster, Material.ochre, Material.stone, Material.whitewash, Material.brick], {
  trim: Material.whitewash,
  roof: Roof.low,
  tiles: Material.slate,
});
const WORKERS = stylesOf([Material.brick, Material.concrete, Material.plaster], {
  trim: Material.concrete,
  roof: Roof.flat,
  tiles: Material.concrete,
});
const OLD = stylesOf([Material.brick, Material.ochre, Material.whitewash, Material.ash], {
  trim: Material.stone,
  roof: Roof.gable,
  tiles: Material.rust,
});

export function buildCity(world: VoxelWorld, plan: SitePlan): void {
  for (const rect of QUARTERS.workers) {
    buildQuarter(world, plan, {
      rect,
      styles: WORKERS,
      storeys: [3, 5],
      wear: worn(14, 36, 24, 20),
      lot: 14,
      tree: growBareTree,
    });
  }
  for (const rect of QUARTERS.centre) {
    buildQuarter(world, plan, {
      rect,
      styles: CENTRE,
      storeys: [2, 4],
      wear: worn(18, 34, 20, 20),
      lot: 12,
      tree: growBareTree,
    });
  }
  for (const rect of QUARTERS.south) {
    buildQuarter(world, plan, {
      rect,
      styles: OLD,
      storeys: [1, 3],
      wear: worn(22, 34, 16, 16),
      lot: 10,
      tree: growBareTree,
    });
  }
  buildFactory(world, plan);
  buildSquare(world, plan);
  buildSuburb(world, plan);
}

function buildSquare(world: VoxelWorld, plan: SitePlan): void {
  plan.take(STATION, 1);
  buildHall(plotOf(world, STATION, east), {
    walls: Material.whitewash,
    trim: Material.stone,
    floor: Material.stone,
    height: 18,
    hits: 3,
  });
  buildPlatform(plotOf(world, [421.5, 296, 4, 48], west));
  // The department store, in whose cellar the battle ended.
  plan.take(STORE, 1);
  buildTownhouse(plotOf(world, STORE, west), {
    storeys: 5,
    walls: Material.concrete,
    trim: Material.stone,
    roof: Roof.flat,
    tiles: Material.concrete,
    isShop: true,
    wear: Wear.holed,
  });
  plan.take(PAVLOV, 1);
  buildTownhouse(plotOf(world, PAVLOV, south), {
    storeys: 4,
    walls: Material.brick,
    trim: Material.plaster,
    roof: Roof.flat,
    tiles: Material.concrete,
    hasBalconies: true,
    wear: Wear.holed,
  });
  plan.take(MILL, 1);
  buildTownhouse(plotOf(world, MILL, west), {
    storeys: 5,
    walls: Material.sootyBrick,
    trim: Material.brick,
    roof: Roof.flat,
    tiles: Material.slate,
    wear: Wear.split,
  });
  buildFountain(world, FOUNTAIN);
  plan.takeAround(FOUNTAIN, 9);
}

/** Six children dance around a crocodile, and go on dancing while the city burns. */
function buildFountain(world: VoxelWorld, [x, z]: FlatPlace): void {
  const [middleX, middleZ] = [x * BLOCKS, z * BLOCKS];
  const ground = world.groundAt(middleX, middleZ);
  disc(world, [middleX, middleZ], 12, [ground, ground + 1], Material.stone);
  disc(world, [middleX, middleZ], 9, [ground, ground + 2], Material.whitewash);
  disc(world, [middleX, middleZ], 8, [ground + 1, ground + 2], Material.air);
  disc(world, [middleX, middleZ], 8, [ground, ground + 1], Material.ice);
  // The crocodile, with its snout in the air.
  const place = (
    from: readonly [number, number, number],
    to: readonly [number, number, number],
    material: Material,
  ) => {
    world.fill(
      {
        from: [middleX + from[0], ground + from[1], middleZ + from[2]],
        to: [middleX + to[0], ground + to[1], middleZ + to[2]],
      },
      material,
    );
  };
  place([-2, 1, -2], [2, 3, 2], Material.stone);
  place([-3, 3, -1], [3, 4, 1], Material.copper);
  place([2, 4, -1], [4, 6, 1], Material.copper);
  for (let child = 0; child < 6; child += 1) {
    const angle = (child / 6) * Math.PI * 2 + 0.3;
    const [atX, atZ] = [Math.round(Math.cos(angle) * 5.5), Math.round(Math.sin(angle) * 5.5)];
    place([atX, 1, atZ], [atX + 1, 4, atZ + 1], Material.whitewash);
    place([atX - 1, 3, atZ], [atX + 2, 4, atZ + 1], Material.whitewash);
    place([atX, 4, atZ], [atX + 1, 5, atZ + 1], Material.plaster);
  }
}

function buildFactory(world: VoxelWorld, plan: SitePlan): void {
  const door = (along: number, width = 7, height = 7): { along: number; width: number; height: number } => ({
    along,
    width,
    height,
  });
  const { hall, forge, store, chimneys } = FACTORY;
  for (const rect of [hall, forge, store]) {
    plan.take(rect, 2);
  }
  buildAssemblyHall(plotOf(world, hall, north), {
    panels: Material.sootyBrick,
    front: [door(28), door(133)],
    back: [door(28), door(74, 20, 10), door(133)],
    ends: [door(44, 8)],
  });
  buildWorkshop(plotOf(world, forge, north), {
    panels: Material.brick,
    front: [door(27), door(64)],
    back: [door(27), door(64)],
    ends: [door(20)],
  });
  buildWorkshop(plotOf(world, store, west), {
    panels: Material.concrete,
    front: [door(27), door(64)],
    back: [door(27), door(64)],
    ends: [door(20)],
  });
  for (const [x, z] of chimneys) {
    buildChimney(world, x * BLOCKS, z * BLOCKS, 50);
    plan.takeAround([x, z], 5);
  }
  furnishHall(world);
  for (const [x, z] of [
    [656, 96],
    [656, 116],
    [656, 136],
  ] as const) {
    buildOilTank(world, [x, z]);
    plan.takeAround([x, z], 9);
  }
  plan.take(ELEVATOR, 3);
  buildSilo(world, plotOf(world, ELEVATOR, north), [ELEVATOR[0] * BLOCKS, ELEVATOR[1] * BLOCKS]);
  for (const lot of [
    [516, 502, 14, 10],
    [552, 474, 10, 14],
  ] as const) {
    plan.take(lot, 1);
    buildBarn(plotOf(world, lot, lot[2] > lot[3] ? north : west), { walls: Material.wood, roof: Material.rust });
  }
}

/** Hulls on the line in the middle, lathes on both sides of it. */
function furnishHall(world: VoxelWorld): void {
  const [x, z] = FACTORY.hall;
  const machines = [Prop.lathe, Prop.lathe, Prop.crates, Prop.girders, Prop.drums, Prop.shells] as const;
  const placed: Placed[] = [];
  for (const [row, aside] of [9, 14, 32, 37].entries()) {
    for (let along = 8; along < 78; along += 9) {
      const machine = machines[scatter(row + 3, along) % machines.length];
      if (machine !== undefined && Math.abs(along - 42) > 7) {
        placed.push([machine, x + along, z + aside]);
      }
    }
  }
  for (const along of [12, 24, 60, 72]) {
    placed.push([Prop.tankHull, x + along, z + 24]);
  }
  for (const [prop, atX, atZ] of placed) {
    placeAll(world, NOWHERE, [[prop, atX, atZ]]);
  }
}
/** What stands inside of a hall takes no ground from anybody. */
const NOWHERE: Pick<SitePlan, "takeAround"> = { takeAround: () => undefined };

/** Burnt out, with one side torn open. */
function buildOilTank(world: VoxelWorld, [x, z]: FlatPlace): void {
  const [middleX, middleZ] = [x * BLOCKS, z * BLOCKS];
  const ground = world.groundAt(middleX, middleZ);
  disc(world, [middleX, middleZ], 13, [ground - 1, ground], Material.ash);
  disc(world, [middleX, middleZ], 12, [ground, ground + 12], Material.rust);
  disc(world, [middleX, middleZ], 11, [ground, ground + 14], Material.air);
  disc(world, [middleX, middleZ], 12, [ground + 12, ground + 13], Material.metal);
  const isWest = scatter(x, z) % 2 === 0;
  for (const side of isWest ? [-13, 8] : [8, -13]) {
    world.fill(
      { from: [middleX + side, ground, middleZ - 3], to: [middleX + side + 5, ground + 7, middleZ + 4] },
      Material.air,
    );
  }
  world.fill(
    { from: [middleX - 6, ground + 10, middleZ - 8], to: [middleX + 7, ground + 14, middleZ + 2] },
    Material.air,
  );
}

/** Wooden houses between the railway and the steppe. */
function buildSuburb(world: VoxelWorld, plan: SitePlan): void {
  const states = [State.whole, State.holed, State.whole, State.ruined, State.holed];
  for (const [index, z] of [262, 344, 366, 388, 410, 472, 494, 516, 538].entries()) {
    const look = index % 3 === 1 ? WHITE_IZBA : { ...IZBA, roof: index % 2 === 0 ? Material.slate : Material.hay };
    const [state, other] = [states[index % 5], states[(index + 2) % 5]];
    if (index > 0) {
      buildHomestead(world, plan, {
        at: [346, z],
        front: east,
        look,
        fruit: growBareTree,
        state: state ?? State.whole,
      });
    }
    if (z > 364 && z !== 410) {
      buildHomestead(world, plan, {
        at: [376, z],
        front: west,
        look: IZBA,
        fruit: growBareTree,
        state: other ?? State.whole,
      });
    }
  }
  for (const lot of [
    [398, 226, 6, 5],
    [398, 520, 6, 5],
  ] as const) {
    plan.take(lot, 2);
    buildSignalBox(plotOf(world, lot, north));
  }
  buildWaterTower(world, 392 * BLOCKS, 250 * BLOCKS);
  plan.takeAround([392, 250], 8);
  // On top of the Kurgan stand two tanks of concrete for the water of the city.
  for (const [x, z] of [
    [KURGAN[0] - 9, KURGAN[1] + 4],
    [KURGAN[0] + 10, KURGAN[1] - 4],
  ] as const) {
    const [middleX, middleZ] = [Math.round(x * BLOCKS), Math.round(z * BLOCKS)];
    const level = world.groundAt(middleX, middleZ);
    disc(world, [middleX, middleZ], 8, [level - 4, level + 5], Material.concrete);
    disc(world, [middleX, middleZ], 7, [level, level + 4], Material.air);
    disc(world, [middleX, middleZ], 6, [level + 5, level + 6], Material.snow);
    world.fill({ from: [middleX - 9, level, middleZ - 2], to: [middleX + 9, level + 4, middleZ + 2] }, Material.air);
    plan.takeAround([x, z], 6);
  }
}

/** Bridges over the ravine, and all that is caught in the ice. */
export function buildRiver(world: VoxelWorld, plan: SitePlan): void {
  buildBridge(world, [568, 416, 12, 40], {
    road: Material.stone,
    walls: Material.stone,
    level: CITY_LEVEL,
    isLit: true,
  });
  plan.take([568, 414, 12, 44], 1);
  for (const [x, z] of [
    [712, 236],
    [728, 262],
    [706, 398],
    [740, 430],
    [722, 150],
  ] as const) {
    buildBarge(plotOf(world, [x, z, 7, 24], north));
    plan.take([x, z, 7, 24], 1);
  }
  for (const z of [212, 296, 352, 420, 510]) {
    buildPier(world, z);
    plan.take([678, z - 1, 34, 6], 1);
  }
  for (let ridge = 0; ridge < 46; ridge += 1) {
    const luck = scatter(ridge, 77);
    const [x, z] = [708 + (luck % 62), 90 + ((luck >>> 8) % 460)];
    if (plan.isFree(x, z, 7) && Math.abs(z - 320) > 9) {
      raiseIceRidge(world, inBlocks([x, z]), inBlocks([x + ((luck >>> 16) % 7) - 3, z + 5 + ((luck >>> 20) % 5)]));
    }
  }
}

/** Planks on posts, from the bank out over the ice, with a lamp at the end. */
function buildPier(world: VoxelWorld, z: number): void {
  const top = ICE_LEVEL + 3;
  for (const { x } of stations(
    [
      [676, z],
      [710, z],
    ],
    0.5,
  )) {
    const [blockX, blockZ] = [Math.floor(x * BLOCKS), z * BLOCKS];
    if (world.groundAt(blockX, blockZ) <= top) {
      world.fill({ from: [blockX, top - 1, blockZ], to: [blockX + 1, top, blockZ + 7] }, Material.wood);
      if (blockX % 8 === 0) {
        for (const side of [blockZ, blockZ + 6]) {
          world.fill({ from: [blockX, ICE_LEVEL, side], to: [blockX + 1, top + 1, side + 1] }, Material.wood);
        }
      }
    }
  }
  world.fill({ from: [1418, top, z * BLOCKS], to: [1419, top + 7, z * BLOCKS + 1] }, Material.wood);
  world.fill({ from: [1418, top + 7, z * BLOCKS], to: [1419, top + 8, z * BLOCKS + 1] }, Material.lamp);
}
