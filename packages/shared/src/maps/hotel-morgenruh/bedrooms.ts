import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import { sconce, setSofa, setTable, stackTrunks } from "./furniture.ts";
import type { Hotel } from "./plan.ts";

/** Four rooms with somebody still in bed, more or less. */
export function furnishUpstairs(hotel: Hotel): void {
  const { upper } = hotel;
  for (const [room, wardrobe] of [
    [
      [57, 2],
      [50, 2],
    ],
    [
      [54, 22],
      [49, 27],
    ],
    [
      [55, 30],
      [49, 36],
    ],
    [
      [57, 38],
      [49, 43],
    ],
  ] as const) {
    makeBed(hotel, room);
    upper.fill([wardrobe[0], 0, wardrobe[1]], [wardrobe[0] + 2, 5, wardrobe[1] + 1], Material.panelling);
    upper.post([wardrobe[0] + 1, 2, wardrobe[1]], 1, Material.brass);
  }
  setTable(upper, [58, 34], Material.panelling);
  setSofa(upper, [52, 35], [54, 36], "south");
  setTable(upper, [51, 25]);
  setTable(upper, [52, 41]);
  // Laundry that was to be back by Tuesday.
  upper.fill([54, 0, 18], [57, 2, 20], Material.whitewash);
  upper.fill([50, 0, 9], [52, 3, 10], Material.canvas);
  furnishLinen(hotel);
  for (const south of [7.5, 19, 29.5, 38]) {
    sconce(upper, [43.5, south]);
  }
  for (const [east, south] of [
    [62, 23],
    [62, 35],
    [51, 21],
    [59, 37],
  ] as const) {
    sconce(upper, [east, south]);
  }
}

function makeBed({ upper }: Pick<Hotel, "upper">, [east, south]: FlatPlace): void {
  upper.fill([east, 0, south], [east + 2, 1, south + 3], Material.panelling);
  upper.fill([east, 1, south], [east + 2, 2, south + 3], Material.whitewash);
  upper.fill([east, 1, south + 1], [east + 2, 2, south + 3], Material.cloth);
  upper.fill([east, 0, south], [east + 2, 3, south + 0.5], Material.panelling);
}

function furnishLinen({ upper }: Pick<Hotel, "upper">): void {
  for (const [east, south] of [
    [7, 7],
    [14, 8],
  ] as const) {
    upper.fill([east, 0, south], [east + 3, 4, south + 1], Material.wood);
    upper.fill([east + 0.5, 1, south], [east + 2.5, 2, south + 1], Material.whitewash);
    upper.fill([east + 0.5, 3, south], [east + 2.5, 4, south + 1], Material.canvas);
  }
  stackTrunks(upper, [18, 10], 3);
  sconce(upper, [6, 12]);
}
