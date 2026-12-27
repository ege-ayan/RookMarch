import type { ModelBox } from "../solid/box-model.ts";
import { mirrored } from "../solid/mirrored.ts";
import { PANZER_4, SHERMAN } from "./medium-tanks.ts";
import { cross, MACHINE_GUN, OLIVE, SAND, STEEL, star, type TankModel, WOOD } from "./tank-parts.ts";

/** Four barrels side by side in pairs, one pair over the other, `aside` from the middle. */
function quadGun(aside: number, cradle: string): ModelBox[] {
  const barrels = [-1.7, 1.7].flatMap((y): ModelBox[] => [
    { from: [aside - 0.5, y - 0.5, -26], to: [aside + 0.5, y + 0.5, -3], color: STEEL },
    { from: [aside - 0.8, y - 0.8, -28.6], to: [aside + 0.8, y + 0.8, -26], color: STEEL },
    { from: [aside - 1.1, y - 1.1, -5], to: [aside + 1.1, y + 1.1, 5], color: cradle },
  ]);
  return [
    ...barrels.flatMap(mirrored),
    { from: [-aside, -1, -1.4], to: [aside, 1, 1.6], color: cradle },
    ...mirrored({ from: [aside + 1.1, -2.4, -1], to: [aside + 3, 1, 3.4], color: WOOD }),
  ];
}

/** The hull of a Sherman under four light guns. */
export const SKINK: TankModel = {
  hull: SHERMAN.hull,
  turret: [
    { from: [-9.4, 0, -9], to: [9.4, 1.4, 11], color: OLIVE.dark },
    ...mirrored({ from: [8, 1.4, -10], to: [9.8, 9, 11], color: OLIVE.body }),
    ...mirrored({ from: [6.8, 1.4, -12], to: [8.6, 8, -9], color: OLIVE.light }),
    { from: [-8, 1.4, 10], to: [8, 8, 12], color: OLIVE.body },
    { from: [-6, 1.4, 12], to: [6, 6, 14.6], color: OLIVE.dark },
    { from: [-7.4, 8, 10.6], to: [-7.1, 24, 10.9], color: STEEL },
    ...star(9.8, 2, 1, OLIVE.mark).flatMap(mirrored),
  ],
  gun: quadGun(3.4, OLIVE.dark),
  machineGun: MACHINE_GUN,
};

/** The whirlwind: a turret of leaning plates without a roof on the hull of a Panzer IV. */
export const WIRBELWIND: TankModel = {
  hull: PANZER_4.hull,
  turret: [
    { from: [-9, 0, -9], to: [9, 1.4, 9], color: SAND.dark },
    // Wider at half its height than above and below.
    ...mirrored({ from: [8.8, 0.6, -7], to: [10.4, 5, 7], color: SAND.body }),
    ...mirrored({ from: [8.2, 5, -7], to: [9.8, 9.6, 7], color: SAND.light }),
    ...mirrored({ from: [6.2, 0.6, 7], to: [9.4, 5, 10], color: SAND.body }),
    ...mirrored({ from: [5.8, 5, 6.8], to: [8.8, 9.6, 9.4], color: "#5d6a3f" }),
    { from: [-6.6, 0.6, 9], to: [6.6, 5, 11], color: SAND.body },
    { from: [-6, 5, 8.6], to: [6, 9.6, 10.4], color: SAND.light },
    ...mirrored({ from: [6.4, 0.6, -11], to: [9.4, 5, -7], color: SAND.body }),
    ...mirrored({ from: [6, 5, -10.4], to: [8.8, 8.4, -7], color: "#5d6a3f" }),
    ...cross(10.4, 0.2, 0).flatMap(mirrored),
  ],
  gun: quadGun(3, SAND.dark),
  machineGun: MACHINE_GUN,
};
