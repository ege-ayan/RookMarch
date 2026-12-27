import { mirrored } from "../solid/mirrored.ts";
import {
  cross,
  GLASS,
  GREY,
  MACHINE_GUN,
  OLIVE,
  runningGear,
  STEEL,
  star,
  type TankModel,
  TRACK,
  WOOD,
} from "./tank-parts.ts";

/** The M26: low and wide, with a turret that hangs far over its ring. */
export const PERSHING: TankModel = {
  hull: [
    ...runningGear([-19, -12, -5, 2, 9, 16], 3, OLIVE),
    { from: [-9.6, 3, -26], to: [9.6, 10, 27], color: OLIVE.dark },
    { from: [-14, 9.8, -26], to: [14, 11, 28], color: OLIVE.body },
    // The front plate leans far back.
    { from: [-10, 5, -29], to: [10, 9.8, -26], color: OLIVE.body },
    { from: [-11, 11, -25], to: [11, 13, -14], color: OLIVE.body },
    { from: [-11, 13, -22], to: [11, 15, -14], color: OLIVE.light },
    { from: [-11.6, 11, -14], to: [11.6, 17, 11], color: OLIVE.body },
    { from: [-11, 11, 11], to: [11, 16, 27], color: OLIVE.light },
    // Boxes along the fenders.
    ...mirrored({ from: [11.6, 11, -10], to: [14, 14.4, 1], color: OLIVE.dark }),
    ...mirrored({ from: [11.6, 11, 3], to: [14, 14.4, 22], color: OLIVE.dark }),
    { from: [3, 15, -21], to: [8, 15.6, -16], color: OLIVE.dark },
    { from: [-8, 15, -21], to: [-3, 15.6, -16], color: OLIVE.dark },
    { from: [5, 11.4, -28], to: [5.8, 12.2, -24], color: STEEL },
    { from: [-9, 16, 13], to: [9, 16.5, 25], color: OLIVE.dark },
    { from: [-5, 9, 27], to: [5, 15, 29], color: WOOD },
    ...star(14, 10.6, 12, OLIVE.mark).flatMap(mirrored),
  ],
  turret: [
    { from: [-10, 0, -8], to: [10, 7.4, 9], color: OLIVE.body },
    { from: [-8.4, 0.4, -11.4], to: [8.4, 7, -8], color: OLIVE.body },
    { from: [-9, 1.6, 9], to: [9, 7.4, 18], color: OLIVE.body },
    { from: [-9, 7.4, -7], to: [9, 8.2, 16], color: OLIVE.light },
    { from: [0.4, 8.2, 0], to: [7, 9.8, 7], color: OLIVE.dark },
    { from: [-7, 8.2, -2], to: [-2.6, 8.8, 3], color: OLIVE.dark },
    { from: [-8, 2.6, 18], to: [8, 6, 19.4], color: WOOD },
    { from: [-8, 8.2, 13], to: [-7.7, 25, 13.3], color: STEEL },
    ...star(10, 1, 1, OLIVE.mark).flatMap(mirrored),
  ],
  gun: [
    { from: [-6.6, -3.4, -4], to: [6.6, 3, -1.4], color: OLIVE.dark },
    { from: [-2.6, -2.2, -8], to: [2.6, 2.2, -4], color: OLIVE.body },
    { from: [-1.2, -1.2, -25], to: [1.2, 1.2, -8], color: OLIVE.dark },
    { from: [-2.2, -1.4, -29], to: [2.2, 1.4, -26], color: STEEL },
  ],
  machineGun: MACHINE_GUN,
};

/** The Tiger: a box of thick, upright plates with a wide turret and a very long gun. */
export const TIGER: TankModel = {
  hull: [
    // Its wheels overlap.
    ...runningGear([-19, -13.4, -7.8, -2.2, 3.4, 9, 14.6, 20], 3.6, GREY),
    { from: [-9.6, 3, -28], to: [9.6, 10, 28], color: GREY.dark },
    { from: [-14, 9.8, -29], to: [14, 10.6, 29], color: GREY.body },
    { from: [-14, 10.6, -18], to: [14, 16.4, 28], color: GREY.body },
    { from: [-13.4, 16.4, -17.6], to: [13.4, 17.2, 27.6], color: GREY.light },
    { from: [-10, 10.6, -26], to: [10, 12.4, -18], color: GREY.light },
    { from: [-9, 5, -29.4], to: [9, 9.8, -28], color: GREY.body },
    { from: [-8, 6, -30], to: [8, 8.6, -29.4], color: TRACK },
    { from: [-9, 13, -18.6], to: [-3.6, 14.8, -18], color: GLASS },
    { from: [4, 12, -19.4], to: [8, 15.4, -18], color: GREY.dark },
    { from: [5.6, 13.2, -23], to: [6.4, 14, -19], color: STEEL },
    // The two exhausts at the back, in their guards.
    ...mirrored({ from: [3.4, 9, 28], to: [7, 17, 30.4], color: GREY.dark }),
    ...mirrored({ from: [4.4, 17, 28.6], to: [6, 19, 30], color: STEEL }),
    { from: [-9, 17.2, 14], to: [9, 17.7, 26], color: STEEL },
    ...cross(14, 11, 4).flatMap(mirrored),
  ],
  turret: [
    { from: [-9.8, 0, -9], to: [9.8, 7.6, 7], color: GREY.body },
    { from: [-8.6, 0, 7], to: [8.6, 7.6, 11], color: GREY.body },
    { from: [-6.6, 0, 11], to: [6.6, 7.6, 13.6], color: GREY.body },
    { from: [-9, 7.6, -8], to: [9, 8.2, 11], color: GREY.light },
    { from: [-9, 8.2, 1], to: [-2.6, 11, 7.4], color: GREY.dark },
    { from: [-8.4, 9.4, 0.8], to: [-3.2, 10.2, 1], color: GLASS },
    { from: [1.6, 8.2, -2], to: [6, 8.8, 3], color: GREY.dark },
    { from: [-8, 1.6, 13.6], to: [8, 6.4, 18], color: GREY.dark },
    ...mirrored({ from: [9.8, 4, -6], to: [11.6, 6.6, -2], color: STEEL }),
    ...cross(9.8, 1, 2).flatMap(mirrored),
  ],
  gun: [
    { from: [-9, -3.6, -3.4], to: [9, 3.6, -0.4], color: GREY.dark },
    { from: [-2.2, -2.2, -9], to: [2.2, 2.2, -3.4], color: GREY.body },
    { from: [-1.3, -1.3, -26], to: [1.3, 1.3, -9], color: GREY.dark },
    { from: [-2.2, -1.5, -29.6], to: [2.2, 1.5, -27], color: STEEL },
  ],
  machineGun: MACHINE_GUN,
};
