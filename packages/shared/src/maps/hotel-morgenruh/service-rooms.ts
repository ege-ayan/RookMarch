import { Material } from "#/world/material.ts";

import { pendant, sconce, stackTrunks } from "./furniture.ts";
import type { Hotel } from "./plan.ts";

/** Dinner for four was ordered, and somebody else is served. */
export function furnishKitchen({ ground }: Hotel): void {
  for (const west of [47, 53]) {
    ground.fill([west, 0, 6], [west + 2, 1, 14], Material.wood);
    ground.fill([west, 1, 6], [west + 2, 2, 14], Material.metal);
    ground.fill([west + 0.5, 2, 8], [west + 1, 3, 8.5], Material.copper);
    ground.fill([west + 1, 2, 11], [west + 1.5, 3, 12], Material.rust);
    // Pots over each table.
    ground.fill([west + 0.5, 6, 6], [west + 1, 7, 14], Material.rust);
    for (const south of [7, 9.5, 12.5]) {
      ground.post([west + 0.5, 5, south], 1, Material.copper);
    }
  }
  // Stoves, one of which still burns.
  ground.fill([44, 0, 12], [45, 3, 20], Material.slate);
  ground.fill([45, 0, 13], [45.5, 1, 14], Material.lamp);
  ground.fill([44, 3, 14], [44.5, 7, 15], Material.rust);
  ground.fill([56, 0, 18], [58, 2, 20], Material.metal);
  for (const [east, south] of [
    [57, 9],
    [57, 12],
    [57, 15],
  ] as const) {
    // What hangs there was meant for the guests.
    ground.post([east, 3, south], 3, Material.cloth);
    ground.post([east, 6, south], 1, Material.metal);
  }
  pendant(ground, [51, 10], 6, 7);
  sconce(ground, [48, 22]);
  sconce(ground, [57, 22]);
}

/** The luggage of people who have not asked for it. */
export function furnishLuggageRoom({ ground }: Hotel): void {
  for (const [east, south, high] of [
    [6, 6, 4],
    [6, 8, 2],
    [10, 10.5, 5],
    [12, 10.5, 3],
    [11, 7, 3],
    [16.5, 6, 4],
    [3, 10.5, 4],
  ] as const) {
    stackTrunks(ground, [east, south], high);
  }
  pendant(ground, [9, 7], 6, 7);
  sconce(ground, [19, 1.5]);
}
