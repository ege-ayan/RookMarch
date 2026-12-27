import { mirrored } from "../solid/mirrored.ts";
import {
  cross,
  GLASS,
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
