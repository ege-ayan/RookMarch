import { Material } from "#/world/material.ts";
import type { BlockBox } from "#/world/voxel-world.ts";

import type { DoorSite, FlatPlace } from "../game-map.ts";
import { scatter } from "../terrain.ts";
import { boxFrom, type Grounds, type Origin, type Spot } from "./grounds.ts";

/**
 * The walls of a place for the night. They keep people where they have paid to be, while the dead climb over them. Their
 * heart is of core, or the first rocket would open every door.
 */

/** Of what a wall is, and what its worn stones are made of. */
export type WallLook = {
  stone: Material;
  crown: Material;
  /** Has a battlement, and not only stones that stand higher here and there. */
  isEmbattled?: boolean;
  /** How far down it goes, in blocks. More where the ground on one side is lower. */
  footing?: number;
};

export type Run = {
  from: FlatPlace;
  to: FlatPlace;
  /** In blocks. */
  height: number;
  /** Whether something in it never breaks. */
  isFirm: boolean;
};

/** Metres. */
export const WALL_THICK = 1.5;
/** So many blocks of a wall are below the ground. */
const FOOTING = 4;
/** Metres of a wall that are worn as one. */
const WORN = 1.5;
const DOOR = { width: 4, height: 8 } as const;

export const Way = { east: 0, south: 1 } as const;
export type Way = (typeof Way)[keyof typeof Way];

/** `way` is the one that its wall runs, and `at` the corner where it begins, in metres. */
export function doorIn(
  origin: Origin,
  { name, price, at: [east, south], way }: { name: string; price: number; at: FlatPlace; way: Way },
): DoorSite {
  const [spanX, spanZ] = way === Way.east ? [DOOR.width, WALL_THICK] : [WALL_THICK, DOOR.width];
  return {
    name,
    price,
    at: [origin.x + east + spanX / 2, origin.z + south + spanZ / 2],
    box: boxFrom(origin, [east, 0, south], [east + spanX, DOOR.height, south + spanZ]),
  };
}

export function raiseRun(grounds: Grounds, { from, to, height, isFirm }: Run, look: WallLook): void {
  const [[fromX, fromZ], [toX, toZ]] = [from, to];
  const { stone, footing = FOOTING, isEmbattled = false } = look;
  const runsEast = toX - fromX > toZ - fromZ;
  grounds.fill([fromX, -footing, fromZ], [toX, height, toZ], stone);
  if (isFirm) {
    const [asideX, asideZ] = runsEast ? [0, 0.5] : [0.5, 0];
    grounds.fill([fromX + asideX, -footing, fromZ + asideZ], [toX - asideX, height - 1, toZ - asideZ], Material.core);
  }
  // Some stones of a firm wall stand higher than the rest, and a low wall has lost a few.
  const [bottom, crown] = isFirm ? [height, look.crown] : [height - 1, Material.air];
  const length = runsEast ? toX - fromX : toZ - fromZ;
  for (let along = 0; along < length; along += WORN) {
    const lot = scatter(Math.round((fromX + along) * 2), Math.round((fromZ + along) * 2));
    if (isEmbattled && isFirm ? (along / WORN) % 2 === 0 : lot % 3 === 0) {
      const end = Math.min(length, along + WORN);
      const [start, stop]: [Spot, Spot] = runsEast
        ? [
            [fromX + along, bottom, fromZ],
            [fromX + end, bottom + 1, toZ],
          ]
        : [
            [fromX, bottom, fromZ + along],
            [toX, bottom + 1, fromZ + end],
          ];
      grounds.fill(start, stop, crown);
    }
  }
}

/**
 * Posts of iron along z that nothing breaks, so close that nobody gets through between them. They can be shot through, and
 * the dead climb over them.
 */
export function setGrate(
  grounds: Grounds,
  [east, south]: FlatPlace,
  { length, bottom = 0, top }: { length: number; bottom?: number; top: number },
): void {
  grounds.fill([east, -FOOTING, south], [east + 1, bottom, south + length], Material.stone);
  for (let along = 0; along < length; along += 1) {
    grounds.post([east + 0.5, bottom, south + along], top - bottom, Material.core);
  }
  grounds.fill([east + 0.5, top - 1, south], [east + 1, top, south + length], Material.rust);
}

/** Planks on both sides of a heart of iron, under a beam. */
export function hangDoor({ world }: Grounds, { from, to }: BlockBox): void {
  const [spanX, spanZ] = [to[0] - from[0], to[2] - from[2]];
  const [inX, inZ] = spanX > spanZ ? [0, 1] : [1, 0];
  world.fill(
    { from: [from[0] - 1 + inX, to[1], from[2] - 1 + inZ], to: [to[0] + 1 - inX, to[1] + 1, to[2] + 1 - inZ] },
    Material.wood,
  );
  world.fill({ from, to }, Material.wood);
  world.fill({ from: [from[0] + inX, from[1], from[2] + inZ], to: [to[0] - inX, to[1], to[2] - inZ] }, Material.core);
  for (const up of [1, 5]) {
    world.fill({ from: [from[0], from[1] + up, from[2]], to: [to[0], from[1] + up + 1, to[2]] }, Material.rust);
  }
}
