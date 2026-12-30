import { Material } from "#/world/material.ts";

import { Front } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { scatter } from "../terrain.ts";
import { FORECOURT, type Hotel } from "./plan.ts";

/** Higher than somebody can climb, as the plough has left them. */
const BANK = 7;

/** Four staff cars that will not start, a snowman of high rank, and banks of snow all around. */
export function buildForecourt({ ground }: Hotel): void {
  const { from, to } = FORECOURT;
  const [[west], [east, south]] = [from, to];
  for (const [bankFrom, bankTo] of [
    [
      [west - 3, 46],
      [west, south + 3],
    ],
    [
      [east, 46],
      [east + 3, south + 3],
    ],
    [
      [west - 3, south],
      [east + 3, south + 3],
    ],
  ] as const) {
    ground.fill([bankFrom[0], 0, bankFrom[1]], [bankTo[0], BANK, bankTo[1]], Material.core);
    for (let x = bankFrom[0] - 0.5; x < bankTo[0] + 0.5; x += 0.5) {
      for (let z = Math.max(46, bankFrom[1] - 0.5); z < bankTo[1] + 0.5; z += 0.5) {
        const isEdge = x < bankFrom[0] || x >= bankTo[0] || z < bankFrom[1] || z >= bankTo[1];
        const lot = scatter(Math.floor(x), Math.floor(z)) % 3;
        ground.post([x, 0, z], isEdge ? BANK - 2 + lot : BANK + 1 + lot, Material.snow);
      }
    }
  }
  // Four invitations, four cars.
  ground.prop(Prop.car, [20, 55], Front.west);
  ground.prop(Prop.car, [26, 57], Front.north);
  ground.prop(Prop.car, [38, 57], Front.north);
  ground.prop(Prop.car, [45, 55], Front.east);
  ground.prop(Prop.snowman, [35.5, 53]);
  ground.prop(Prop.sledge, [13, 53], Front.east);
  ground.prop(Prop.woodpile, [50, 47.5]);
  // Under a roof of its own one steps out of a car with dry shoes.
  ground.fill([29, 7, 46], [35, 8, 50], Material.slate);
  for (const [atEast, atSouth] of [
    [29, 49.5],
    [34.5, 49.5],
  ] as const) {
    ground.post([atEast, 0, atSouth], 7, Material.brass);
  }
  ground.fill([30, -1, 46], [34, 0, 52], Material.carpet);
  ground.lamp([31.75, 6, 48]);
  for (const at of [
    [24, 50],
    [41, 50],
    [12, 59],
    [51, 61],
  ] as const) {
    ground.lampPost(at);
  }
}
