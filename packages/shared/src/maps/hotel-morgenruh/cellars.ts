import { Material } from "#/world/material.ts";

import { pendant, shelve } from "./furniture.ts";
import type { Hotel } from "./plan.ts";

/** Two boilers that somebody still feeds, and the generator. */
export function furnishBoilerRoom({ cellar }: Hotel): void {
  for (const south of [28, 34]) {
    // The furnace itself is a hole in the wall. These are its shoulders.
    cellar.fill([23, 0, south], [24, 6, south + 1], Material.rust);
    cellar.fill([23, 0, south + 3], [24, 6, south + 4], Material.rust);
    cellar.fill([23, 5, south], [24, 7, south + 4], Material.metal);
  }
  // Pipes under the ceiling.
  cellar.fill([23, 6, 32.5], [30, 7, 33], Material.copper);
  cellar.fill([35, 6, 30], [41, 7, 30.5], Material.copper);
  cellar.fill([36, 6, 27], [36.5, 7, 42], Material.rust);
  // Coal below its chute.
  cellar.fill([37, 0, 40], [40, 1, 42], Material.slate);
  cellar.fill([38, 1, 41], [40, 2, 42], Material.slate);
  cellar.fill([26, 0, 41], [28, 2, 42], Material.slate);
  pendant(cellar, [27, 38], 5, 7);
  pendant(cellar, [38, 33], 5, 7);
}

/** The Office of Night Work: the only one in the house that is never behind with its files. */
export function furnishOffice({ cellar }: Hotel): void {
  for (const [east, south] of [
    [25, 6],
    [25, 10],
    [37, 6],
    [37, 10],
  ] as const) {
    cellar.fill([east, 0, south], [east + 2, 1, south + 1], Material.panelling);
    cellar.fill([east, 1, south], [east + 2, 2, south + 1], Material.wallpaper);
    cellar.post([east + 0.5, 2, south], 1, Material.metal);
    cellar.post([east + 1.5, 2, south + 0.5], 1, Material.whitewash);
  }
  // Where one waits to be called.
  for (const south of [7, 9.5, 12]) {
    for (const east of [30, 33.5]) {
      cellar.post([east, 0, south], 2, Material.brass);
    }
  }
  cellar.fill([31, -1, 4], [33, 0, 20], Material.carpet);
  const files = [Material.whitewash, Material.ochre, Material.canvas];
  shelve(cellar, [23, 0, 19.5], [29, 7, 20], Material.metal, files);
  shelve(cellar, [35, 0, 19.5], [41, 7, 20], Material.metal, files);
  pendant(cellar, [32, 8], 5, 7);
  pendant(cellar, [26, 15], 5, 7);
}

/** Nobody in here has called in sick for years. */
export function furnishMorgue({ cellar }: Hotel): void {
  for (const [east, south] of [
    [6, 7],
    [10, 9],
  ] as const) {
    cellar.fill([east, 1, south], [east + 2, 2, south + 1], Material.metal);
    cellar.post([east, 0, south], 1, Material.metal);
    cellar.post([east + 1.5, 0, south + 0.5], 1, Material.metal);
    cellar.fill([east + 0.5, 2, south], [east + 2, 3, south + 1], Material.whitewash);
  }
  pendant(cellar, [9, 7], 6, 7);
}

export function furnishWineCellar({ cellar }: Hotel): void {
  const bottles = [Material.copper, Material.slate, Material.cloth];
  for (const [east, from, to] of [
    [47, 11, 18],
    [50, 11, 18],
    [54, 11, 18],
  ] as const) {
    shelve(cellar, [east, 0, from], [east + 1, 5, to], Material.wood, bottles);
  }
  for (const south of [9, 19]) {
    cellar.fill([56.5, 0, south], [58.5, 3, south + 1], Material.wood);
    cellar.fill([57, 0, south], [57.5, 3, south + 1], Material.rust);
  }
  pendant(cellar, [52.5, 19.5], 5, 7);
}
