import { Material } from "#/world/material.ts";

import { letter, sconce, setChair, setTable } from "./furniture.ts";
import { type Hotel, STOREY } from "./plan.ts";

/** High in the middle of its ceiling. The machine that lets it fall is by the wall. */
export const CHANDELIER = { from: [6, 28], to: [13, 35] } as const;

/** Twenty tables, a stage without its band, and a floor for whoever still wants to dance. */
export function furnishBallroom({ ground, upper }: Hotel): void {
  buildBox({ ground, upper });
  ground.fill([2, 0, 14], [12, 2, 20], Material.panelling);
  ground.fill([2, 1, 14], [12, 2, 20], Material.parquet);
  ground.fill([12, 0, 16], [13, 1, 19], Material.panelling);
  // Red curtains at both sides of the stage.
  ground.fill([2, 2, 14], [2.5, 7, 20], Material.cloth);
  ground.fill([11.5, 2, 14], [12, 7, 15], Material.cloth);
  // What everybody was here to drink to.
  letter(upper, "1945", [6, 6, 13.5], Material.brass);
  ground.fill([5, -1, 26], [14, 0, 37], Material.marble);
  for (const [east, south] of [
    [3, 23],
    [3, 30],
    [3, 36],
    [6, 41],
    [16, 22],
    [16, 28],
    [14, 41],
  ] as const) {
    setTable(ground, [east, south]);
    setChair(ground, [east, south - 1], "north");
    setChair(ground, [east + 1, south], "east");
  }
  for (const south of [19.5, 25, 31, 37]) {
    sconce(ground, [1.5, south], 6);
  }
  for (const south of [22, 31, 39]) {
    sconce(ground, [20, south], 6);
  }
  sconce(upper, [4, 13.5]);
  sconce(upper, [15, 13.5]);
}

/** Where people of rank looked down on the others. */
function buildBox({ ground, upper }: Pick<Hotel, "ground" | "upper">): void {
  for (const [west, north, east, south] of [
    [2, 14, 20, 18],
    [16, 18, 20, 30],
  ] as const) {
    ground.fill([west, STOREY - 3, north], [east, STOREY, south], Material.panelling);
    ground.fill([west, STOREY - 1, north], [east, STOREY, south], Material.carpet);
  }
  for (const [west, north, east, south] of [
    [2, 17.5, 16.5, 18],
    [16, 18, 16.5, 30],
    [16, 29.5, 20, 30],
  ] as const) {
    upper.fill([west, 0, north], [east, 1, south], Material.panelling);
    upper.fill([west, 1, north], [east, 2, south], Material.brass);
  }
  ground.post([16, 0, 23], STOREY - 3, Material.marble);
  ground.post([16, 0, 29.5], STOREY - 3, Material.marble);
}
