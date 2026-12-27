import type { ModelBox } from "../solid/box-model.ts";
import { mirrored } from "../solid/mirrored.ts";
import { PANZER_4, SHERMAN } from "./medium-tanks.ts";
import {
  cross,
  GREEN,
  MACHINE_GUN,
  OLIVE,
  runningGear,
  SAND,
  STEEL,
  star,
  type TankModel,
  WOOD,
} from "./tank-parts.ts";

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

/** The ZSU-37: one quick gun in a wide box without a roof, on the tracks of a light tank. */
export const ZSU_37: TankModel = {
  hull: [
    ...runningGear([-19, -11.6, -4.2, 3.2, 10.6, 18], 2.5, GREEN),
    { from: [-9.6, 3, -27], to: [9.6, 10, 27], color: GREEN.dark },
    { from: [-14, 9.8, -27], to: [14, 11, 28], color: GREEN.body },
    { from: [-10, 6, -29], to: [10, 11, -26], color: GREEN.body },
    { from: [-13, 11, -23], to: [13, 14, 27], color: GREEN.body },
    { from: [-12.4, 14, -19], to: [12.4, 17, 25], color: GREEN.light },
    { from: [-8, 12, -23.6], to: [-2.6, 15, -19], color: GREEN.dark },
    { from: [-7, 13.4, -23.9], to: [-3.6, 14.2, -23.6], color: STEEL },
    { from: [4, 14, -22], to: [9, 14.6, -19], color: STEEL },
    ...mirrored({ from: [13, 11, -14], to: [14.6, 13, 6], color: WOOD }),
    ...star(13, 11.2, 14, GREEN.mark).flatMap(mirrored),
  ],
  turret: [
    { from: [-10, 0, -9], to: [10, 1.4, 11], color: GREEN.dark },
    ...mirrored({ from: [9, 1.4, -8], to: [10.8, 8.4, 11], color: GREEN.body }),
    ...mirrored({ from: [3.6, 1.4, -10], to: [10, 9.4, -8], color: GREEN.light }),
    { from: [-9, 1.4, 10], to: [9, 7, 12], color: GREEN.body },
    { from: [-3.6, 1.4, -10], to: [3.6, 2.6, -8], color: GREEN.light },
    { from: [-8, 1.4, 4], to: [-4, 6, 9], color: WOOD },
    { from: [8, 7, 10.4], to: [8.3, 23, 10.7], color: STEEL },
    ...star(10.8, 2, 1, GREEN.mark).flatMap(mirrored),
  ],
  gun: [
    { from: [-2, -2, -4], to: [2, 2, 6], color: GREEN.dark },
    { from: [-1, -1, -14], to: [1, 1, -4], color: STEEL },
    { from: [-0.7, -0.7, -27], to: [0.7, 0.7, -14], color: STEEL },
    // Its flash hider is a funnel.
    { from: [-1, -1, -28.4], to: [1, 1, -27], color: STEEL },
    { from: [-1.5, -1.5, -30], to: [1.5, 1.5, -28.4], color: STEEL },
    // A clip of rounds from above.
    { from: [-0.8, 2, -1], to: [0.8, 5, 3], color: "#a5813a" },
    ...mirrored({ from: [2, -1, 1], to: [4, 0.6, 3], color: STEEL }),
  ],
  machineGun: MACHINE_GUN,
};
