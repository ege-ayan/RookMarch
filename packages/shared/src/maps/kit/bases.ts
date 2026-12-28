import type { Team } from "#/team.ts";
import { PlaneKind } from "#/vehicles/plane-kinds.ts";
import { TankKind } from "#/vehicles/tank-kinds.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace, GameMap, VehicleStand } from "../game-map.ts";
import type { Cover } from "../groundwork.ts";
import { Heading, standsOf } from "../layout.ts";
import { stations } from "./along.ts";
import { buildHangar } from "./desert.ts";
import { buildBarn } from "./landmarks.ts";
import type { Rect } from "./lines.ts";
import { type Coat, field, way } from "./paint.ts";
import { Front, plotOf } from "./plot.ts";
import { Prop } from "./props.ts";
import { plain, type Shape } from "./sculpt.ts";
import type { SitePlan } from "./site-plan.ts";
import { type Placed, placeAll } from "./strew.ts";
import { buildLookout } from "./winter.ts";

/** What both armies have behind their lines on every map: a depot with four tanks, and an airfield. All in metres. */
export type Base = {
  /** Its middle. Tanks drive off to the other side of the map. */
  depot: FlatPlace;
  /** The middle of its runway, which runs from the north to the south. */
  field: FlatPlace;
  level: number;
};
export type Bases = readonly [west: Base, east: Base];

const DEPOT = { wide: 44, deep: 52 } as const;
const FIELD = { wide: 72, deep: 260 } as const;

function around([x, z]: FlatPlace, { wide, deep }: { wide: number; deep: number }): Rect {
  return [x - wide / 2, z - deep / 2, wide, deep];
}

/** Level ground for all of it. */
export function baseShapes(bases: Bases): Shape[] {
  return bases.flatMap(({ depot, field: middle, level }) => [
    plain(level, around(depot, DEPOT), 24),
    plain(level, around(middle, FIELD), 40),
  ]);
}

export type BaseLook = { yard: Cover; runway: Cover };

export function baseCoats(bases: Bases, { yard, runway }: BaseLook): Coat[] {
  return bases.flatMap(({ depot, field: [x, z] }, index) => {
    const inwards = index === 0 ? 1 : -1;
    return [
      field(around(depot, { wide: DEPOT.wide - 6, deep: DEPOT.deep - 6 }), yard),
      way(
        [
          [x, z - FIELD.deep / 2 + 8],
          [x, z + FIELD.deep / 2 - 8],
        ],
        22,
        runway,
      ),
      way(
        [
          [x, z],
          [x + inwards * 34, z],
          [depot[0] - inwards * 18, depot[1]],
        ],
        7,
        yard,
      ),
    ];
  });
}

export function takeBases(plan: SitePlan, bases: Bases): void {
  for (const { depot, field: middle } of bases) {
    plan.take(around(depot, DEPOT));
    plan.take(around(middle, FIELD));
  }
}

export function buildBases(world: VoxelWorld, plan: SitePlan, bases: Bases): void {
  for (const [index, base] of bases.entries()) {
    const inwards = index === 0 ? 1 : -1;
    buildField(world, plan, base.field, inwards);
    buildDepot(world, plan, base.depot, inwards);
  }
}

function buildField(world: VoxelWorld, plan: SitePlan, [x, z]: FlatPlace, inwards: 1 | -1): void {
  const front = inwards === 1 ? Front.west : Front.east;
  const row = x + inwards * 24;
  for (const at of [z - 74, z - 46, z + 46, z + 74]) {
    buildHangar(plotOf(world, [row - 9, at - 10, 18, 20], front));
  }
  buildLookout(plotOf(world, [row - 2, z - 20, 5, 5], Front.north));
  const placed: Placed[] = [
    [Prop.tent, row, z - 100],
    [Prop.tent, row, z - 108],
    [Prop.tent, row, z + 100],
    [Prop.tent, row, z + 108],
    [Prop.drums, row - 6, z - 28],
    [Prop.drums, row - 3, z - 29],
    [Prop.lorry, row + 3, z - 28, Front.east],
    [Prop.shells, row - 5, z + 26],
    [Prop.shells, row - 1, z + 26],
    [Prop.crates, row + 4, z + 27],
    [Prop.lorry, row, z + 18],
    [Prop.fallenPlane, x - inwards * 24, z + 60],
    [Prop.sandbags, x - inwards * 22, z - 40, front],
    [Prop.sandbags, x - inwards * 22, z + 20, front],
  ];
  placeAll(world, plan, placed);
  // Lamps low on the ground along both sides of the runway.
  for (const side of [-12, 12]) {
    for (const { x: atX, z: atZ } of stations(
      [
        [x + side, z - 116],
        [x + side, z + 116],
      ],
      12,
    )) {
      const [blockX, blockZ] = [Math.floor(atX * 2), Math.floor(atZ * 2)];
      const ground = world.groundAt(blockX, blockZ);
      world.fill({ from: [blockX, ground, blockZ], to: [blockX + 1, ground + 1, blockZ + 1] }, Material.lamp);
    }
  }
}

function buildDepot(world: VoxelWorld, plan: SitePlan, [x, z]: FlatPlace, inwards: 1 | -1): void {
  const [behind, before] = [x - inwards * 15, x + inwards * 10];
  buildBarn(plotOf(world, [behind - 5, z + 8, 10, 14], inwards === 1 ? Front.east : Front.west), {
    walls: Material.wood,
    roof: Material.slate,
  });
  placeAll(world, plan, [
    [Prop.lorry, behind, z - 20],
    [Prop.lorry, behind, z - 15],
    [Prop.drums, behind - 4, z - 9],
    [Prop.drums, behind, z - 9],
    [Prop.shells, behind + 4, z - 9],
    [Prop.crates, behind - 3, z + 3],
    [Prop.reel, behind + 2, z + 4],
    [Prop.tent, before - 14 * inwards, z + 21],
    [Prop.sandbags, before + 7 * inwards, z - 22, inwards === 1 ? Front.east : Front.west],
    [Prop.sandbags, before + 7 * inwards, z + 22, inwards === 1 ? Front.east : Front.west],
    [Prop.tankHull, before - 4 * inwards, z - 22],
    [Prop.brazier, before, z + 21],
  ]);
}

const TANKS = [
  [TankKind.medium, 6, -13],
  [TankKind.heavy, 6, -4],
  [TankKind.medium, 6, 5],
  [TankKind.flak, 6, 14],
] as const;

const PLANES = [
  [PlaneKind.fighter, 0, -40],
  [PlaneKind.interceptor, 0, -14],
  [PlaneKind.diveBomber, 0, 14],
  [PlaneKind.fighter, 0, 40],
] as const;

/** Every kind of tank and aircraft for both sides. */
export function vehiclesOf(bases: Bases, teams: readonly [west: Team, east: Team]): Pick<GameMap, "tanks" | "planes"> {
  const yaws = [Heading.east, Heading.west] as const;
  const standing = <Kind>(
    side: 0 | 1,
    [x, z]: FlatPlace,
    kinds: readonly (readonly [kind: Kind, ahead: number, aside: number])[],
  ): VehicleStand<Kind>[] =>
    standsOf(
      teams[side],
      yaws[side],
      kinds.map(([kind, ahead, aside]) => [kind, x + (side === 0 ? ahead : -ahead), z + aside]),
    );
  const [west, east] = bases;
  return {
    tanks: [...standing(0, west.depot, TANKS), ...standing(1, east.depot, TANKS)],
    planes: [...standing(0, west.field, PLANES), ...standing(1, east.field, PLANES)],
  };
}
