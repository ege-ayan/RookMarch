import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";
import type { Rect } from "./lines.ts";
import { Front, plotOf } from "./plot.ts";
import { Prop, placeProp } from "./props.ts";
import type { SitePlan } from "./site-plan.ts";
import { buildTownhouse, type TownhouseLook } from "./townhouse.ts";
import { type Grow, growOak } from "./trees.ts";
import { Wear } from "./wear.ts";

/** Streets full of houses. All sizes are in metres. */

export type Style = Omit<TownhouseLook, "storeys" | "wear">;

export type Quarter = {
  rect: Rect;
  styles: readonly Style[];
  storeys: readonly [least: number, most: number];
  /** How bad it looks, from house to house. */
  wear: (x: number, z: number, luck: number) => Wear;
  /** How deep its houses are. */
  depth?: number;
  /** How wide they are at least. */
  lot?: number;
  /** What grows in its yard. */
  tree?: Grow;
};

/** Of a hundred houses, how many are whole, holed, split and gutted. The others are ruins. */
export function worn(whole: number, holed: number, split: number, gutted: number): Quarter["wear"] {
  const steps = [
    [whole, Wear.whole],
    [whole + holed, Wear.holed],
    [whole + holed + split, Wear.split],
    [whole + holed + split + gutted, Wear.gutted],
  ] as const;
  return (_x, _z, luck) => steps.find(([below]) => luck % 100 < below)?.[1] ?? Wear.ruined;
}

type Row = { from: number; to: number; at: number; front: Front };

/** Houses around a yard, wall to wall, with a passage here and there. Those in the yard hear the street and do not see it. */
export function buildQuarter(world: VoxelWorld, plan: SitePlan, quarter: Quarter): void {
  const { rect, depth = 11, tree = growOak } = quarter;
  const [x, z, east, south] = rect;
  plan.take(rect);
  const hasTwoRows = south >= depth * 2;
  const rows: Row[] = [{ from: x, to: x + east, at: z, front: Front.north }];
  if (hasTwoRows) {
    rows.push({ from: x, to: x + east, at: z + south - depth, front: Front.south });
  }
  const inner = south - depth * 2;
  if (inner >= 10 && east >= depth * 2) {
    rows.push(
      { from: z + depth, to: z + south - depth, at: x, front: Front.west },
      { from: z + depth, to: z + south - depth, at: x + east - depth, front: Front.east },
    );
  }
  for (const row of rows) {
    buildRow(world, quarter, row, depth);
  }
  if (inner >= 14 && east >= depth * 2 + 14) {
    fillYard(world, [x + depth + 1, z + depth + 1, east - depth * 2 - 2, inner - 2], tree);
  }
}

function buildRow(world: VoxelWorld, quarter: Quarter, { from, to, at, front }: Row, depth: number): void {
  const { styles, storeys, wear, lot = 10 } = quarter;
  const isAlongX = front === Front.north || front === Front.south;
  let start = from;
  while (to - start >= lot - 2) {
    const luck = scatter(start * 5 + at, at * 3 + front);
    const wanted = lot + (luck % 5);
    // What is left would be too narrow for another house.
    const wide = to - start - wanted < lot ? to - start : wanted;
    const width = wide >= lot * 2 ? Math.floor(wide / 2) : wide;
    const style = styles[(luck >>> 5) % styles.length];
    const rect = isAlongX ? ([start, at, width, depth] as const) : ([at, start, depth, width] as const);
    if (style !== undefined) {
      const height = storeys[0] + ((luck >>> 9) % (storeys[1] - storeys[0] + 1));
      const look = { ...style, storeys: height, wear: wear(rect[0], rect[1], luck >>> 12) };
      buildTownhouse(plotOf(world, rect, front), look);
    }
    // A passage as wide as a man with a gun needs it.
    start += width + ((luck >>> 16) % 3 === 0 ? 3 : 0);
  }
}

const YARD_PROPS = [Prop.crates, Prop.woodpile, Prop.drums, Prop.rubble, Prop.cart, Prop.car, Prop.beams] as const;

function fillYard(world: VoxelWorld, [x, z, east, south]: Rect, grow: Grow): void {
  for (let atZ = z + 3; atZ < z + south - 3; atZ += 8) {
    for (let atX = x + 3; atX < x + east - 3; atX += 8) {
      const luck = scatter(atX, atZ);
      const [blockX, blockZ] = [atX * BLOCKS + (luck % 5), atZ * BLOCKS + ((luck >>> 3) % 5)];
      const prop = YARD_PROPS[(luck >>> 6) % YARD_PROPS.length];
      if (luck % 4 === 0) {
        grow(world, Math.floor(blockX), Math.floor(blockZ));
      } else if (luck % 4 < 3 && prop !== undefined) {
        placeProp(world, { prop, x: blockX, z: blockZ, front: (luck >>> 12) % 2 === 0 ? Front.north : Front.east });
      }
    }
  }
}

/** Colours for a street that do not repeat too soon. */
export function stylesOf(
  walls: readonly Material[],
  rest: Omit<Style, "walls" | "isShop" | "hasBalconies">,
): readonly Style[] {
  return walls.flatMap((material, index): Style[] => [
    { ...rest, walls: material, hasBalconies: index % 2 === 0 },
    { ...rest, walls: material, trim: material === rest.trim ? Material.concrete : rest.trim, isShop: true },
  ]);
}
