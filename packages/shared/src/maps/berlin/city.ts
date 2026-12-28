import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Fence, fenceAlong } from "../kit/along.ts";
import { buildBridge } from "../kit/bridges.ts";
import { pourBunker } from "../kit/fieldworks.ts";
import { buildHall } from "../kit/halls.ts";
import { Front, plotOf } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { buildQuarter, stylesOf, worn } from "../kit/quarters.ts";
import { Roof } from "../kit/roofs.ts";
import type { SitePlan } from "../kit/site-plan.ts";
import { placeAll } from "../kit/strew.ts";
import { buildTownhouse } from "../kit/townhouse.ts";
import { leaveStump } from "../kit/trees.ts";
import { Wear } from "../kit/wear.ts";
import { buildFlakTower, buildGate, buildReichstag, buildVictoryColumn } from "./landmarks.ts";
import {
  CHANCELLERY,
  COLUMN,
  FLAK_TOWER,
  GATE,
  LEVEL,
  MINISTRY,
  OPERA,
  QUARTERS,
  REICHSTAG,
  TERMINUS,
} from "./plan.ts";

const { north, east, south } = Front;

const STYLES = stylesOf(
  [Material.ash, Material.plaster, Material.stone, Material.ochre, Material.concrete, Material.sootyBrick],
  { trim: Material.stone, roof: Roof.mansard, tiles: Material.slate },
);

export function buildCity(world: VoxelWorld, plan: SitePlan): void {
  for (const rect of QUARTERS) {
    buildQuarter(world, plan, {
      rect,
      styles: STYLES,
      storeys: [3, 5],
      wear: worn(12, 30, 24, 24),
      lot: 13,
      tree: leaveStump,
    });
  }
  plan.take(REICHSTAG, 6);
  buildReichstag(world, REICHSTAG);
  plan.take(GATE, 4);
  buildGate(world, GATE);
  plan.takeAround(COLUMN, 13);
  buildVictoryColumn(world, COLUMN);
  plan.take(FLAK_TOWER, 4);
  buildFlakTower(world, FLAK_TOWER);
  buildHalls(world, plan);
  // The lone house on the square, where an embassy stayed until the end.
  const embassy = [522, 214, 26, 14] as const;
  plan.take(embassy, 1);
  buildTownhouse(plotOf(world, embassy, south), {
    storeys: 4,
    walls: Material.whitewash,
    trim: Material.stone,
    roof: Roof.flat,
    tiles: Material.concrete,
    hasBalconies: true,
    wear: Wear.holed,
  });
}

function buildHalls(world: VoxelWorld, plan: SitePlan): void {
  for (const { lot, front, look } of [
    { lot: OPERA, front: east, look: { walls: Material.ochre, trim: Material.whitewash, height: 18, hits: 4 } },
    { lot: CHANCELLERY, front: north, look: { walls: Material.ash, trim: Material.stone, height: 16, hits: 3 } },
    { lot: TERMINUS, front: south, look: { walls: Material.brick, trim: Material.stone, height: 20, hits: 5 } },
  ] as const) {
    plan.take(lot, 1);
    buildHall(plotOf(world, lot, front), { ...look, floor: Material.concrete });
  }
  // The ministry by the bridge: four wings around a court.
  buildQuarter(world, plan, {
    rect: MINISTRY,
    styles: [{ walls: Material.stone, trim: Material.ash, roof: Roof.flat, tiles: Material.concrete }],
    storeys: [5, 5],
    wear: worn(20, 60, 20, 0),
    lot: 20,
    depth: 12,
    tree: leaveStump,
  });
  // In the garden of the chancellery, half in the ground.
  for (const lot of [
    [622, 473, 9, 7],
    [650, 473, 9, 7],
  ] as const) {
    plan.take(lot);
    pourBunker(plotOf(world, lot, north), Material.soil);
  }
}

export function buildRiver(world: VoxelWorld, plan: SitePlan): void {
  for (const lot of [
    [446, 142, 12, 60],
    [598, 182, 12, 60],
    [746, 172, 12, 54],
  ] as const) {
    buildBridge(world, lot, { road: Material.stone, walls: Material.stone, level: LEVEL, isLit: true });
    plan.take(lot, 1);
  }
  // Over the flooded ditch.
  const planks = [488, 315, 14, 9] as const;
  buildBridge(world, planks, { road: Material.wood, walls: Material.wood, level: LEVEL });
  plan.take(planks, 1);
  fenceAlong(
    world,
    [
      [460, 208],
      [520, 230],
    ],
    Fence.iron,
  );
  placeAll(world, plan, [
    [Prop.barricade, 446, 206],
    [Prop.barricade, 456, 140],
    [Prop.hedgehog, 449, 204],
    [Prop.wreck, 449, 176, east],
    [Prop.barricade, 601, 244],
    [Prop.hedgehog, 608, 184],
  ]);
}
