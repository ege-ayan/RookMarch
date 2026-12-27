import { Material } from "#/world/material.ts";

import { CELLAR, CELLARS, cellarAt, streamDepth } from "./lie-of-the-land.ts";
import type { Village } from "./village.ts";

/** Only a rocket or a shell opens the way under the walls. Places are along the passage, in metres. */
const WALLED_UP = [72, 30] as const;

/** From the crypt to the farm, one between any two frames. */
const STASHES = [
  ...[null, Material.wood, Material.rust, null, Material.hay, Material.wood, null, Material.rust],
  ...[Material.wood, null, Material.hay, Material.rust, Material.wood, null, Material.hay],
];

/** Call it once the ground is laid: the passages are open to the sky until then. */
export function buildCellars(village: Village): void {
  for (const { from, to } of CELLARS) {
    for (let east = from[0]; east < to[0]; east += 0.5) {
      for (let south = from[1]; south < to[1]; south += 0.5) {
        buildColumn(village, east, south);
      }
    }
  }
  for (const south of WALLED_UP) {
    village.fill([3, -CELLAR.depth, south], [5, CELLAR.height - CELLAR.depth, south + 1], Material.brick);
  }
  shoreUp(village);
  for (const south of [28, 45, 63, 75]) {
    village.lamp([4, CELLAR.height - CELLAR.depth, south]);
  }
  // Walls keep people from walking into the stairs.
  curb(village, [2.5, 77], [3, 85]);
  curb(village, [5, 77], [5.5, 84.5]);
  curb(village, [5, 19], [5.5, 27.5]);
  curb(village, [2.5, 27], [5.5, 27.5]);
  curb(village, [5, 65.5], [12.5, 66]);
}

/** Frames of timber, and what the smugglers left in the walls between them. Nothing stands in anybody's way. */
function shoreUp(village: Village): void {
  const [floor, vault] = [-CELLAR.depth, CELLAR.height - CELLAR.depth];
  for (let south = 28; south < 77; south += 3) {
    village.fill([2.5, floor, south], [3, vault, south + 0.5], Material.wood);
    village.fill([2.5, vault, south], [5.5, vault + 1, south + 0.5], Material.wood);
    if (cellarAt(5, south) === null) {
      village.fill([5, floor, south], [5.5, vault, south + 0.5], Material.wood);
    }
    const stash = STASHES[(south - 28) / 3];
    if (stash !== undefined && stash !== null) {
      village.fill([2.5, floor, south + 1], [3, floor + 2, south + 2], stash);
    }
  }
}

function buildColumn(village: Village, east: number, south: number): void {
  const cellar = cellarAt(east, south);
  if (cellar === null) {
    return;
  }
  const { depth, isOpen } = cellar;
  village.fill([east, -depth - 1, south], [east + 0.5, -depth, south + 0.5], Material.stone);
  for (const [asideX, asideZ] of [
    [0.5, 0],
    [-0.5, 0],
    [0, 0.5],
    [0, -0.5],
  ] as const) {
    if (cellarAt(east + asideX, south + asideZ) === null) {
      const top = isOpen ? 0 : CELLAR.height - depth;
      village.fill(
        [east + asideX, -depth, south + asideZ],
        [east + asideX + 0.5, top, south + asideZ + 0.5],
        Material.brick,
      );
    }
  }
  if (!isOpen) {
    cover(village, east, south, CELLAR.height - depth);
  }
}

/** What lies over a passage: a vault, the soil on it, and the bed of the stream where that crosses. */
function cover(village: Village, east: number, south: number, bottom: number): void {
  const wet = streamDepth(east + 0.25, south + 0.25);
  const column = (from: number, to: number, material: Material): void => {
    village.fill([east, from, south], [east + 0.5, to, south + 0.5], material);
  };
  column(bottom, bottom + 1, Material.brick);
  column(bottom + 1, -wet, Material.soil);
  column(-wet - 1, -wet, wet > 1 ? Material.water : Material.soil);
}

function curb(
  village: Village,
  [fromX, fromZ]: readonly [number, number],
  [toX, toZ]: readonly [number, number],
): void {
  village.fill([fromX, 0, fromZ], [toX, 2, toZ], Material.stone);
}
