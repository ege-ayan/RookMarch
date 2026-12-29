import { StrongholdKind } from "#/strongholds.ts";
import type { Team } from "#/team.ts";
import { TankKind } from "#/vehicles/tank-kinds.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace, GameMap, Stronghold } from "../game-map.ts";
import { BLOCKS } from "../layout.ts";
import { pourBunker } from "./fieldworks.ts";
import { buildBarn } from "./landmarks.ts";
import { Front, plotOf } from "./plot.ts";
import { Prop } from "./props.ts";
import type { SitePlan } from "./site-plan.ts";
import { keepFree, type Placed, placeAll } from "./strew.ts";

/** What stands about a map besides the places that the armies fight for. */
export type Outskirts = Pick<GameMap, "strongholds" | "supplies" | "cars">;

/** So much room a stronghold takes, a box of ammunition and a car, in metres. */
const ROOM = { stronghold: 13, supply: 2, car: 4 } as const;
/** How high a radio mast is, in blocks, and how many blocks lie between its arms. */
const MAST = { height: 30, step: 6 } as const;

/** Light vehicles of a side, which look towards the other one. */
export function carsOf(make: Team, yaw: number, places: readonly FlatPlace[]): Outskirts["cars"] {
  return places.map((at) => ({ kind: TankKind.car, make, at, yaw }));
}

/** The places that are none of the others. */
export function apartFrom(others: readonly FlatPlace[], places: readonly FlatPlace[]): FlatPlace[] {
  return places.filter(([x, z]) => !others.some(([otherX, otherZ]) => otherX === x && otherZ === z));
}

/** Keeps free what people have to reach, before anything is built. */
export function takeOutskirts(plan: SitePlan, { strongholds, supplies, cars }: Outskirts): void {
  keepFree(
    plan,
    strongholds.map(({ at }) => at),
    ROOM.stronghold,
  );
  keepFree(plan, supplies, ROOM.supply);
  keepFree(
    plan,
    cars.map(({ at }) => at),
    ROOM.car,
  );
}

/** Everything around the middle, which stays open. */
export function buildStrongholds(world: VoxelWorld, plan: SitePlan, strongholds: readonly Stronghold[]): void {
  for (const { kind, at } of strongholds) {
    BUILDERS[kind](world, plan, at);
  }
}

const BUILDERS: Readonly<Record<StrongholdKind, (world: VoxelWorld, plan: SitePlan, at: FlatPlace) => void>> = {
  /** Rows of tents, and lamps for the nights. */
  [StrongholdKind.hospital]: (world, plan, at) => {
    placeAll(world, plan, [
      ...around(at, [
        [Prop.tent, -7, -8],
        [Prop.tent, 0, -9],
        [Prop.tent, 7, -8],
        [Prop.tent, -7, 8],
        [Prop.tent, 7, 8],
        [Prop.lorry, 0, 9],
        [Prop.bench, -4, -4],
        [Prop.bench, 4, 4],
        [Prop.crates, 10, 0],
      ]),
    ]);
    raiseLamps(world, at);
  },
  [StrongholdKind.armoury]: (world, plan, at) => {
    pourBunker(plotOf(world, [at[0] - 12, at[1] - 4, 7, 8], Front.east), Material.soil);
    placeAll(world, plan, [
      ...around(at, [
        [Prop.shells, -2, -7],
        [Prop.shells, 2, -7],
        [Prop.shells, -2, 7],
        [Prop.crates, 6, 6],
        [Prop.crates, 7, -6],
        [Prop.fieldGun, 9, 0],
        [Prop.sandbags, 3, 9],
        [Prop.sandbags, -4, -10],
      ]),
    ]);
  },
  /** Somebody who sells to both sides, out of a barn. */
  [StrongholdKind.armsDealer]: (world, plan, at) => {
    buildBarn(plotOf(world, [at[0] - 5, at[1] - 13, 10, 8], Front.south), {
      walls: Material.wood,
      roof: Material.hay,
    });
    placeAll(world, plan, [
      ...around(at, [
        [Prop.lorry, -9, 0, Front.east],
        [Prop.crates, 5, -3],
        [Prop.crates, 6, 3],
        [Prop.stall, 0, 7],
        [Prop.drums, -6, 7],
        [Prop.cart, 9, 7],
        [Prop.wreck, -7, -8],
      ]),
    ]);
  },
  [StrongholdKind.radioMast]: (world, plan, at) => {
    raiseMast(world, [at[0] - 5, at[1] - 5]);
    placeAll(world, plan, [
      ...around(at, [
        [Prop.lorry, 5, -8],
        [Prop.tent, 8, 3],
        [Prop.reel, -6, 3],
        [Prop.reel, -4, 6],
        [Prop.drums, 2, 8],
        [Prop.sandbags, -9, -1, Front.west],
        [Prop.sandbags, 1, -10],
      ]),
    ]);
  },
};

function around([x, z]: FlatPlace, placed: readonly Placed[]): Placed[] {
  return placed.map(([prop, east, south, front = Front.north]) => [prop, x + east, z + south, front]);
}

function raiseLamps(world: VoxelWorld, [x, z]: FlatPlace): void {
  for (const [east, south] of [
    [-4, 3],
    [4, -3],
  ] as const) {
    const [blockX, blockZ] = [Math.floor((x + east) * BLOCKS), Math.floor((z + south) * BLOCKS)];
    const ground = world.groundAt(blockX, blockZ);
    world.fill({ from: [blockX, ground, blockZ], to: [blockX + 1, ground + 5, blockZ + 1] }, Material.wood);
    world.fill({ from: [blockX, ground + 5, blockZ], to: [blockX + 1, ground + 6, blockZ + 1] }, Material.lamp);
  }
}

/** Four legs of steel that lean together, with arms all the way up and a lamp at the top. */
function raiseMast(world: VoxelWorld, [x, z]: FlatPlace): void {
  const [middleX, middleZ] = [Math.floor(x * BLOCKS), Math.floor(z * BLOCKS)];
  const ground = world.groundAt(middleX, middleZ);
  for (let up = 0; up < MAST.height; up += 1) {
    const reach = Math.max(0, 3 - Math.floor(up / 7));
    for (const [east, south] of [
      [-reach, -reach],
      [reach, -reach],
      [-reach, reach],
      [reach, reach],
    ] as const) {
      const [legX, legZ] = [middleX + east, middleZ + south];
      world.fill({ from: [legX, ground + up, legZ], to: [legX + 1, ground + up + 1, legZ + 1] }, Material.metal);
    }
    if (up % MAST.step === MAST.step - 1) {
      const [from, to] = [-reach, reach + 1];
      const y = ground + up;
      world.fill(
        { from: [middleX + from, y, middleZ + from], to: [middleX + to, y + 1, middleZ + from + 1] },
        Material.metal,
      );
      world.fill(
        { from: [middleX + from, y, middleZ + reach], to: [middleX + to, y + 1, middleZ + reach + 1] },
        Material.metal,
      );
    }
  }
  const top = ground + MAST.height;
  world.fill({ from: [middleX, top, middleZ], to: [middleX + 1, top + 1, middleZ + 1] }, Material.lamp);
}
