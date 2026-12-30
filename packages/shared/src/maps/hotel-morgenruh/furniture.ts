import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Grounds, Spot } from "../kit/grounds.ts";
import { scatter } from "../terrain.ts";

/** What stands in more than one room. Places are north-western corners, and tables stand on whole metres. */

/** A cloth to the floor, with what was on it when everybody left. */
export function setTable(grounds: Grounds, [east, south]: FlatPlace, cover: Material = Material.whitewash): void {
  grounds.fill([east, 0, south], [east + 1, 2, south + 1], cover);
  if (scatter(east, south) % 3 === 0) {
    grounds.post([east, 2, south], 1, Material.brass);
  }
}

/** The side that the back of something is on. */
export const Back = { north: "north", south: "south", east: "east", west: "west" } as const;
export type Back = (typeof Back)[keyof typeof Back];

/** One in three has fallen over. */
export function setChair(grounds: Grounds, [east, south]: FlatPlace, back: Back): void {
  if (scatter(east * 3, south * 5) % 3 === 0) {
    grounds.fill([east, 0, south], [east + 1, 1, south + 0.5], Material.panelling);
    return;
  }
  const [atX, atZ] = [back === Back.east ? 0.5 : 0, back === Back.south ? 0.5 : 0];
  grounds.post([east, 0, south], 1, Material.panelling);
  grounds.post([east + atX, 0, south + atZ], 3, Material.panelling);
}

export function setSofa(grounds: Grounds, from: FlatPlace, to: FlatPlace, back: Back): void {
  const [[west, north], [east, south]] = [from, to];
  grounds.fill([west, 0, north], [east, 1, south], Material.cloth);
  const backs: Readonly<Record<Back, readonly [from: FlatPlace, to: FlatPlace]>> = {
    north: [from, [east, north + 0.5]],
    south: [[west, south - 0.5], to],
    west: [from, [west + 0.5, south]],
    east: [[east - 0.5, north], to],
  };
  const [backFrom, backTo] = backs[back];
  grounds.fill([backFrom[0], 0, backFrom[1]], [backTo[0], 2, backTo[1]], Material.cloth);
}

/** In the paper of a wall, at the height of a head: `spot` is a block of its lining. */
export function sconce(grounds: Grounds, [east, south]: FlatPlace, up = 5): void {
  grounds.fill([east, up - 1, south], [east + 0.5, up, south + 0.5], Material.brass);
  grounds.lamp([east, up, south]);
}

/** Hangs from the ceiling on a chain. */
export function pendant(grounds: Grounds, [east, south]: FlatPlace, up: number, ceiling: number): void {
  grounds.lamp([east, up, south]);
  grounds.post([east, up + 1, south], ceiling - up - 1, Material.brass);
}

export function stackTrunks(grounds: Grounds, [east, south]: FlatPlace, high: number): void {
  const hides = [Material.wood, Material.cloth, Material.rust, Material.panelling, Material.canvas];
  for (let up = 0; up < high; up += 1) {
    const hide = hides[scatter(east + up, south) % hides.length] ?? Material.wood;
    const inset = up % 2 === 0 ? 0 : 0.5;
    grounds.fill([east, up, south], [east + 1.5 - inset, up + 1, south + 1], hide);
  }
}

/** Wall to wall and up to the ceiling: books, bottles or files. */
export function shelve(grounds: Grounds, from: Spot, to: Spot, frame: Material, goods: readonly Material[]): void {
  grounds.fill(from, to, frame);
  const runsEast = to[0] - from[0] > to[2] - from[2];
  const length = runsEast ? to[0] - from[0] : to[2] - from[2];
  for (let up = from[1] + 1; up < to[1]; up += 2) {
    for (let along = 0.5; along < length - 0.5; along += 0.5) {
      const good = goods[scatter(along * 2 + up * 7, from[0] + from[2]) % (goods.length + 1)];
      if (good !== undefined) {
        const [x, z] = runsEast ? [from[0] + along, from[2]] : [from[0], from[2] + along];
        const [spanX, spanZ] = runsEast ? [0.5, to[2] - from[2]] : [to[0] - from[0], 0.5];
        grounds.fill([x, up, z], [x + spanX, up + 1, z + spanZ], good);
      }
    }
  }
}

const DOT = "#";
const GLYPHS: Readonly<Record<string, readonly string[]>> = {
  "1": [".#", "##", ".#", ".#", ".#"],
  "4": ["#.#", "#.#", "###", "..#", "..#"],
  "5": ["###", "#..", "###", "..#", "###"],
  "9": ["###", "#.#", "###", "..#", "###"],
};

/** Figures of blocks on a wall that runs east, read by whoever looks north. `top` is where they begin. */
export function letter(grounds: Grounds, text: string, [east, top, south]: Spot, material: Material): void {
  let at = east;
  for (const sign of text) {
    const rows = GLYPHS[sign] ?? [];
    for (const [down, row] of rows.entries()) {
      for (const [along, dot] of Array.from(row).entries()) {
        if (dot === DOT) {
          grounds.post([at + along / 2, top - down - 1, south], 1, material);
        }
      }
    }
    at += (rows[0]?.length ?? 0) / 2 + 0.5;
  }
}
