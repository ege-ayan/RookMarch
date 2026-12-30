import { Material } from "#/world/material.ts";

import { pendant, sconce, setChair, setSofa, setTable, shelve } from "./furniture.ts";
import type { Hotel } from "./plan.ts";

/** Around which the war is being played for. The film looks at it from its northern side. */
export const CARD_TABLE = { from: [52, 26], to: [55, 29] } as const;

/** Four chairs, one lamp and a map of Europe. */
export function furnishCardRoom({ ground }: Hotel): void {
  const { from, to } = CARD_TABLE;
  ground.fill([from[0], 0, from[1]], [to[0], 1, to[1]], Material.panelling);
  ground.fill([from[0], 1, from[1]], [to[0], 2, to[1]], Material.wallpaper);
  setChair(ground, [53, 25], "north");
  setChair(ground, [53, 29], "south");
  setChair(ground, [51, 27], "west");
  setChair(ground, [55, 27], "east");
  pendant(ground, [53, 27], 5, 7);
  hangMap({ ground });
  shelve(ground, [47, 0, 31.5], [50, 6, 32], Material.panelling, [Material.cloth, Material.wallpaper, Material.brass]);
  shelve(ground, [57, 0, 31.5], [61, 6, 32], Material.panelling, [Material.cloth, Material.ochre, Material.slate]);
  setSofa(ground, [57, 25], [59, 26], "north");
  sconce(ground, [56.5, 23.5]);
  sconce(ground, [43.5, 30]);
}

/** On the western wall, with a sea and a few countries. It has been played for more than once. */
function hangMap({ ground }: Pick<Hotel, "ground">): void {
  ground.fill([43.5, 2, 25.5], [44, 7, 29.5], Material.brass);
  ground.fill([43.5, 3, 26], [44, 6, 29], Material.ice);
  for (const [south, up, material] of [
    [26.5, 4, Material.grass],
    [27, 3, Material.cloth],
    [27, 4, Material.cloth],
    [27.5, 4, Material.ochre],
    [27.5, 5, Material.grass],
    [28, 3, Material.wheat],
    [28, 4, Material.ochre],
    [28.5, 5, Material.wheat],
  ] as const) {
    ground.post([43.5, up, south], 1, material);
  }
}

/** Every bottle that the bar still has is in its machine. */
export function furnishBar({ ground }: Hotel): void {
  ground.fill([58, 0, 35], [59, 2, 42], Material.panelling);
  ground.fill([58, 2, 35], [59, 3, 42], Material.marble);
  for (const [from, to] of [
    [34, 36.5],
    [39.5, 43],
  ] as const) {
    shelve(ground, [61.5, 1, from], [62, 7, to], Material.panelling, [Material.copper, Material.lamp, Material.ochre]);
  }
  for (const south of [36, 40]) {
    ground.fill([56.5, 0, south], [57, 2, south + 0.5], Material.brass);
  }
  for (const [east, south] of [
    [46, 34],
    [51, 40],
    [46, 41],
  ] as const) {
    setTable(ground, [east, south], Material.panelling);
    setChair(ground, [east, south + 1], "south");
    setChair(ground, [east + 1, south], "east");
  }
  pendant(ground, [58, 37], 5, 7);
  pendant(ground, [58, 40.5], 5, 7);
  sconce(ground, [43.5, 35]);
  sconce(ground, [51, 44]);
}
