import { Material } from "#/world/material.ts";

import { Front } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { scatter } from "../terrain.ts";
import { sconce } from "./furniture.ts";
import type { Hotel } from "./plan.ts";

/** Palms that froze, a fountain that stopped in the middle of a sentence, and the sky where the roof was. */
export function furnishWinterGarden({ ground }: Hotel): void {
  // Paths between the drifts.
  ground.fill([31, -1, 2], [33, 0, 22], Material.stone);
  ground.fill([22, -1, 11], [42, 0, 13], Material.stone);
  ground.fill([29, 0, 9], [35, 1, 15], Material.marble);
  ground.fill([30, 0, 10], [34, 1, 14], Material.ice);
  ground.fill([31.5, 0, 11.5], [32.5, 3, 12.5], Material.marble);
  ground.fill([31.5, 3, 11.5], [32.5, 4, 12.5], Material.ice);
  ground.post([32, 4, 12], 3, Material.ice);
  for (const [east, south] of [
    [24, 9],
    [26, 19],
    [39, 14],
    [36, 9],
    [28, 4],
    [40, 4],
  ] as const) {
    freezePalm({ ground }, east, south);
  }
  ground.prop(Prop.bench, [28, 14], Front.east);
  ground.prop(Prop.bench, [36.5, 11], Front.west);
  // The ribs of the roof still hold a pane here and there.
  for (const south of [2, 7, 12, 17, 21.5]) {
    ground.fill([22, 14, south], [42, 15, south + 0.5], Material.rust);
  }
  for (const east of [22, 27, 32, 37, 41.5]) {
    ground.fill([east, 14, 2], [east + 0.5, 15, 22], Material.rust);
  }
  for (let east = 22.5; east < 42; east += 0.5) {
    for (let south = 2.5; south < 22; south += 0.5) {
      if (scatter(Math.floor(east / 1.5), Math.floor(south / 1.5)) % 6 === 0) {
        ground.fill([east, 15, south], [east + 0.5, 16, south + 0.5], Material.ice);
      }
    }
  }
  sconce(ground, [34.5, 22]);
  sconce(ground, [21.5, 14]);
}

function freezePalm({ ground }: Pick<Hotel, "ground">, east: number, south: number): void {
  ground.fill([east, 0, south], [east + 1, 1, south + 1], Material.clay);
  const height = 6 + (scatter(east, south) % 3);
  ground.post([east, 1, south], height, Material.birch);
  for (const [byX, byZ] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const) {
    for (const out of [0.5, 1, 1.5]) {
      ground.post([east + byX * out, height + (out > 1 ? -1 : 0), south + byZ * out], 1, Material.needles);
    }
  }
}
