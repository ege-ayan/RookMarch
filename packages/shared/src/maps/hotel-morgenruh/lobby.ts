import { Material } from "#/world/material.ts";

import { scatter } from "../terrain.ts";
import { sconce, setSofa, shelve, stackTrunks } from "./furniture.ts";
import { type Hotel, STOREY } from "./plan.ts";

const SLAB_AT = STOREY - 3;

/** Two floors high, with the great stairs in the middle and a gallery on three sides. */
export function furnishLobby({ ground, upper }: Hotel): void {
  buildGallery({ ground, upper });
  layRunner({ ground });
  setDesk({ ground });
  // By the fire.
  setSofa(ground, [37, 28], [38, 30], "west");
  setSofa(ground, [37, 31], [38, 33], "west");
  setSofa(ground, [26, 37], [28, 38], "north");
  ground.fill([39, 0, 30], [40, 1, 31], Material.panelling);
  stackTrunks(ground, [35.5, 26], 3);
  stackTrunks(ground, [28, 40], 2);
  raiseTree({ ground });
  // The clock over the way in has stopped at midnight.
  ground.fill([31, 10, 44], [33, 14, 44.5], Material.brass);
  ground.fill([31.5, 11, 44], [32.5, 13, 44.5], Material.whitewash);
  ground.post([32, 12, 44], 1, Material.slate);
  for (const [east, south] of [
    [24, 23.5],
    [34, 23.5],
    [21.5, 31],
    [42, 34.5],
    [28.5, 44],
    [35, 44],
  ] as const) {
    sconce(ground, [east, south]);
  }
  for (const [east, south] of [
    [27, 23.5],
    [36, 23.5],
    [21.5, 36],
    [42, 33],
  ] as const) {
    sconce(upper, [east, south]);
  }
}

function buildGallery({ ground, upper }: Pick<Hotel, "ground" | "upper">): void {
  const strips = [
    [22, 24, 42, 28],
    [22, 28, 25, 44],
    [39, 28, 42, 44],
  ] as const;
  for (const [west, north, east, south] of strips) {
    ground.fill([west, SLAB_AT, north], [east, STOREY, south], Material.panelling);
    ground.fill([west, STOREY - 1, north], [east, STOREY, south], Material.carpet);
  }
  // A rail along its edge, but where the stairs arrive.
  const rails = [
    [25, 27.5, 29, 28],
    [35, 27.5, 39, 28],
    [24.5, 28, 25, 44],
    [39, 28, 39.5, 44],
  ] as const;
  for (const [west, north, east, south] of rails) {
    upper.fill([west, 0, north], [east, 1, south], Material.panelling);
    upper.fill([west, 1, north], [east, 2, south], Material.brass);
  }
  for (const [east, south] of [
    [24.5, 28],
    [24.5, 38],
    [39, 28],
    [39, 36],
    [39, 42],
  ] as const) {
    ground.post([east, 0, south], SLAB_AT, Material.marble);
  }
}

/** From the front door to the stairs, and around them. */
function layRunner({ ground }: Pick<Hotel, "ground">): void {
  ground.fill([30, -1, 38], [34, 0, 44], Material.carpet);
  ground.fill([22, -1, 25], [42, 0, 27], Material.carpet);
}

/** Where one rings for a wake-up call. Behind it hang the keys, all but one. */
function setDesk({ ground }: Pick<Hotel, "ground">): void {
  ground.fill([25, 0, 39], [26, 2, 43], Material.panelling);
  ground.fill([25, 2, 39], [26, 3, 43], Material.marble);
  ground.fill([23, 0, 38], [26, 2, 39], Material.panelling);
  ground.fill([23, 2, 38], [26, 3, 39], Material.marble);
  shelve(ground, [21.5, 1, 39], [22, 6, 43], Material.panelling, [Material.brass, Material.brass, Material.slate]);
}

/** It is the last night of the year, and somebody had time to put up a tree. */
function raiseTree({ ground }: Pick<Hotel, "ground">): void {
  const [east, south] = [36, 41];
  ground.post([east, 0, south], 13, Material.wood);
  for (let tier = 0; tier < 6; tier += 1) {
    const reach = (6 - tier) * 0.25 + 0.25;
    const up = 2 + tier * 2;
    const round = Math.round(reach * 2) / 2;
    ground.fill([east - round, up, south - round], [east + 0.5 + round, up + 1, south + 0.5 + round], Material.needles);
    ground.fill([east - round / 2, up + 1, south], [east + 0.5 + round / 2, up + 2, south + 0.5], Material.needles);
    const side = scatter(tier, 9) % 2 === 0 ? east - round : east + round;
    ground.post([side, up, south + 0.5], 1, tier % 2 === 0 ? Material.lamp : Material.brass);
  }
  ground.lamp([east, 14, south]);
}
