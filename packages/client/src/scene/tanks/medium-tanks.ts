import type { ModelBox } from "../solid/box-model.ts";
import { mirrored } from "../solid/mirrored.ts";
import {
  cross,
  GLASS,
  GREEN,
  MACHINE_GUN,
  OLIVE,
  runningGear,
  SAND,
  STEEL,
  star,
  type TankModel,
  TRACK,
  WOOD,
} from "./tank-parts.ts";

/** The M4: tall, with a sloped front and a rounded turret. */
export const SHERMAN: TankModel = {
  hull: [
    ...runningGear([-17, -11, -3.5, 2.5, 10, 16], 2.6, OLIVE),
    { from: [-9.6, 3, -26], to: [9.6, 10, 27], color: OLIVE.dark },
    { from: [-14, 9.8, -21], to: [14, 13, 27], color: OLIVE.body },
    // The front plate, sloped in steps.
    { from: [-14, 9.8, -27], to: [14, 11.2, -21], color: OLIVE.body },
    { from: [-13.6, 11.2, -25], to: [13.6, 13, -20], color: OLIVE.light },
    { from: [-12.6, 13, -22.6], to: [12.6, 15, 26], color: OLIVE.body },
    { from: [-11.6, 15, -20], to: [11.6, 17, 25], color: OLIVE.light },
    { from: [-8, 3, -29], to: [8, 9.8, -26], color: OLIVE.dark },
    // Hatches, vents and what the crew has tied on.
    { from: [3.4, 17, -17], to: [8.4, 17.6, -12.6], color: OLIVE.dark },
    { from: [-8.4, 17, -17], to: [-3.4, 17.6, -12.6], color: OLIVE.dark },
    { from: [4.4, 17.2, -17.6], to: [7.4, 18.2, -16.6], color: GLASS },
    { from: [-8, 17, 14], to: [8, 17.5, 23], color: OLIVE.dark },
    { from: [-10, 14, 26], to: [10, 17, 29], color: WOOD },
    { from: [6, 11.6, -25.6], to: [8, 13.4, -24.6], color: STEEL },
    { from: [6.6, 12.2, -29], to: [7.3, 12.9, -25], color: STEEL },
    ...star(14, 9.6, 6, OLIVE.mark).flatMap(mirrored),
  ],
  turret: [
    { from: [-9, 0, -9], to: [9, 7, 9], color: OLIVE.body },
    { from: [-7.4, 0, -11.6], to: [7.4, 6.6, -9], color: OLIVE.body },
    { from: [-7.4, 0.8, 9], to: [7.4, 6.6, 14], color: OLIVE.body },
    { from: [-7.6, 7, -7.6], to: [7.6, 8.2, 8], color: OLIVE.light },
    { from: [-10.4, 1, -6], to: [10.4, 6, 6], color: OLIVE.body },
    { from: [0, 8.2, 0], to: [7, 9.2, 7], color: OLIVE.dark },
    { from: [-6, 8.2, -4], to: [-2, 8.8, 1], color: OLIVE.dark },
    { from: [-7, 8.2, 9.6], to: [-6.7, 24, 9.9], color: STEEL },
    ...star(10.4, 0.6, 0, OLIVE.mark).flatMap(mirrored),
  ],
  gun: [
    { from: [-5, -2.6, -4], to: [5, 2.8, -1.6], color: OLIVE.dark },
    { from: [-1.9, -1.7, -7], to: [1.9, 1.7, -4], color: OLIVE.body },
    { from: [-1, -1, -26], to: [1, 1, -7], color: OLIVE.dark },
    { from: [-1.2, -1.2, -29], to: [1.2, 1.2, -26], color: STEEL },
  ],
  machineGun: MACHINE_GUN,
};

/** The Panzer IV: boxy, with skirts on its turret and a long gun with a muzzle brake. */
export const PANZER_4: TankModel = {
  hull: [
    ...runningGear([-18, -13, -8, -3, 2, 7, 12, 17], 2, SAND),
    { from: [-9.6, 3, -27], to: [9.6, 10, 27], color: SAND.dark },
    { from: [-14, 9.8, -28], to: [14, 10.8, 28], color: SAND.body },
    { from: [-13, 10.8, -17], to: [13, 16, 19], color: SAND.body },
    { from: [-12.6, 16, -16.6], to: [12.6, 17, 19], color: SAND.light },
    { from: [-9.6, 10.6, -26], to: [9.6, 12.4, -17], color: SAND.light },
    { from: [-12, 10.8, 19], to: [12, 15.6, 28], color: SAND.dark },
    // Spare track links on the bow, visors and the bow machine gun.
    { from: [-8, 6, -28.4], to: [8, 9, -27], color: TRACK },
    { from: [-9.4, 13, -17.5], to: [-4.4, 14.6, -17], color: GLASS },
    { from: [5, 12.4, -18.4], to: [8, 15, -17], color: SAND.dark },
    { from: [6.2, 13.3, -22], to: [6.9, 14, -18], color: STEEL },
    { from: [-8, 15.6, 20], to: [8, 16, 27], color: STEEL },
    { from: [-9, 12, 28], to: [9, 14.6, 30], color: STEEL },
    // Green stripes over the sand.
    { from: [-13.1, 11, -10], to: [13.1, 16.1, -6], color: "#5d6a3f" },
    { from: [-13.1, 11, 6], to: [13.1, 16.1, 9.6], color: "#5d6a3f" },
    ...cross(13, 11, -2).flatMap(mirrored),
  ],
  turret: [
    { from: [-8.4, 0, -10], to: [8.4, 7, 8], color: SAND.body },
    { from: [-7, 1, 8], to: [7, 6.4, 13.6], color: SAND.dark },
    { from: [-7.6, 7, -9], to: [7.6, 7.8, 7.6], color: SAND.light },
    ...mirrored({ from: [10, 0.4, -7], to: [10.6, 7.4, 12], color: SAND.body }),
    ...mirrored({ from: [10.05, 0.3, 1], to: [10.7, 7.5, 4.6], color: "#5d6a3f" }),
    { from: [-10, 0.4, 13.6], to: [10, 7.4, 14.2], color: SAND.body },
    { from: [0, 7.8, 0.5], to: [7, 9.4, 7.5], color: SAND.dark },
    { from: [-7.4, 2.6, -10.3], to: [-5.4, 4, -10], color: GLASS },
    ...cross(10.6, 1, -3).flatMap(mirrored),
  ],
  gun: [
    { from: [-4.6, -2.6, -3.4], to: [4.6, 3, -1], color: SAND.dark },
    { from: [-1.6, -1.6, -8], to: [1.6, 1.6, -3.4], color: SAND.body },
    { from: [-0.9, -0.9, -27], to: [0.9, 0.9, -8], color: SAND.dark },
    { from: [-1.6, -1.1, -29], to: [1.6, 1.1, -27.4], color: STEEL },
  ],
  machineGun: MACHINE_GUN,
};

const WHITE_NUMBER = "#d9d6c4";

/** A 4 on each side of the turret, readable on both. */
function figureFour(z: number): ModelBox[] {
  return [-1, 1].flatMap((side): ModelBox[] => {
    const stroke = (y: readonly [number, number], along: readonly [number, number]): ModelBox => {
      const [near, far] = side === 1 ? along : [2 - along[1], 2 - along[0]];
      const [inner, outer] = side === 1 ? [9.6, 9.7] : [-9.7, -9.6];
      return { from: [inner, y[0], z + near], to: [outer, y[1], z + far], color: WHITE_NUMBER };
    };
    return [stroke([1.4, 5.6], [0, 0.6]), stroke([3, 3.6], [0, 2]), stroke([3.4, 5.6], [1.4, 2])];
  });
}

/** The T-34: every plate leans, its turret sits far ahead, and it carries its fuel in drums. */
export const T_34: TankModel = {
  hull: [
    // Five large wheels without any rollers above them.
    ...runningGear([-18, -9.5, -0.5, 8, 16.5], 3.8, GREEN),
    { from: [-9.6, 3, -27], to: [9.6, 10, 27], color: GREEN.dark },
    { from: [-14, 9.8, -26], to: [14, 11, 28], color: GREEN.body },
    // The front plate, from the nose up to the roof in steps.
    { from: [-10, 6, -29], to: [10, 9.8, -26], color: GREEN.body },
    { from: [-13, 11, -24.6], to: [13, 12.6, 27], color: GREEN.body },
    { from: [-12, 12.6, -22], to: [12, 14.2, 26], color: GREEN.light },
    { from: [-11, 14.2, -19.4], to: [11, 15.6, 25], color: GREEN.body },
    { from: [-10, 15.6, -17], to: [10, 17, 22], color: GREEN.light },
    { from: [-7.6, 12.6, -24], to: [-1.6, 15.4, -19], color: GREEN.dark },
    { from: [-6.4, 14, -24.2], to: [-3, 14.8, -24], color: GLASS },
    { from: [3.6, 12, -26], to: [7.6, 15, -21], color: GREEN.dark },
    { from: [5.2, 13, -29], to: [5.9, 13.7, -26], color: STEEL },
    { from: [-7, 17, 10], to: [7, 17.4, 21], color: GREEN.dark },
    // Two drums on each side, a log, and the exhausts.
    ...mirrored({ from: [12, 11, 1], to: [15.4, 14.6, 11], color: GREEN.dark }),
    ...mirrored({ from: [12, 11, 13], to: [15.4, 14.6, 23], color: GREEN.dark }),
    ...mirrored({ from: [13, 11, -18], to: [14.6, 12.6, -2], color: WOOD }),
    ...mirrored({ from: [4, 10, 27], to: [6.4, 12.4, 29.6], color: STEEL }),
  ],
  turret: [
    { from: [-8.4, 0, -12], to: [8.4, 7.2, 6], color: GREEN.body },
    { from: [-9.6, 0.8, -8], to: [9.6, 6, 7], color: GREEN.body },
    { from: [-7.4, 0.8, 6], to: [7.4, 7, 12], color: GREEN.body },
    { from: [-7.4, 7.2, -10], to: [7.4, 8.2, 10], color: GREEN.light },
    { from: [-7, 8.2, -1], to: [-1, 10.6, 5], color: GREEN.dark },
    { from: [1.4, 8.2, -1], to: [6, 8.8, 4], color: GREEN.dark },
    { from: [6, 8.2, 7], to: [6.3, 23, 7.3], color: STEEL },
    ...star(9.6, 0.8, -3, GREEN.mark).flatMap(mirrored),
    ...[1.4, 4.4].flatMap(figureFour),
  ],
  gun: [
    { from: [-4.4, -2.8, -5], to: [4.4, 2.8, -1.6], color: GREEN.dark },
    { from: [-2, -2, -9], to: [2, 2, -5], color: GREEN.body },
    { from: [-1.1, -1.1, -29], to: [1.1, 1.1, -9], color: GREEN.dark },
    { from: [-1.2, -1.2, -30], to: [1.2, 1.2, -29], color: STEEL },
  ],
  machineGun: MACHINE_GUN,
};
