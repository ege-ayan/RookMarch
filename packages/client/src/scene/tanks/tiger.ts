import { PAPER_WHITE, sideCross, sideNumber } from "../solid/insignia.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tiers, tube } from "../solid/shapes.ts";
import { GREY, STEEL, TRACK } from "./paints.ts";
import type { TrackGear } from "./running-gear.ts";
import { GLASS, headlamps, MACHINE_GUN, muzzleBrake, pairOf, type TankModel } from "./tank-parts.ts";

const TIGER_GEAR: TrackGear = {
  x: [9, 15.4],
  z: [-30, 30],
  top: 10.6,
  cut: 5,
  wheels: [-20.6, -14.8, -9, -3.2, 2.6, 8.4, 14.2, 20],
  radius: 4,
  isOverlapping: true,
  drivesAhead: true,
  paint: GREY,
};

const LAMP_PLACE = [10.6, 13.4, -25.6] as const;

/** The Tiger: a huge box of upright plates on overlapping wheels, with a turret like a horseshoe and the longest gun. */
export const TIGER: TankModel = {
  gear: TIGER_GEAR,
  hull: [
    ...headlamps(LAMP_PLACE, 3, GREY),
    box([-9, 3, -24], [9, 10.6, 28], GREY.dark),
    ribs(
      [
        { z: -30.6, half: 9, y: [6, 10.4] },
        { z: -26, half: 9, y: [3, 11.6] },
        { z: -17, half: 9, y: [3, 12] },
      ],
      GREY.body,
    ),
    box([-8.4, 6.8, -31.4], [8.4, 9.6, -30.5], TRACK),
    box([-16, 10.6, -29], [16, 11.2, 30], GREY.dark),
    box([-13.6, 11.2, -27], [13.6, 12.2, -17], GREY.light),
    // One upright box from the driver to the engine.
    box([-14.4, 11.2, -18], [14.4, 18.6, 28], GREY.body),
    box([-14, 18.6, -17.6], [14, 19, 27.6], GREY.light),
    box([-9.6, 13.4, -19], [-3.6, 17, -17.9], GREY.light),
    box([-9, 14.8, -19.3], [-4.2, 15.7, -18.9], GLASS),
    tube([6, 15], [-20.2, -18], [1.4, 2.3], GREY.dark),
    tube([6, 15], [-23.6, -20], 0.45, STEEL),
    ...mirrored(drum([8, 19, -13.4], 2.7, 0.5, GREY.dark)),
    ...mirrored(box([3, 19, 15], [11, 19.5, 25.4], STEEL)),
    // Both exhausts stand upright at the back, behind their guards.
    ...mirrored(drum([4.8, 11, 29.6], 1.7, 10, STEEL)),
    ...mirrored(box([2.6, 11, 29.4], [7, 17.6, 31.6], GREY.dark)),
    // A rope of steel along each side.
    ...mirrored(tube([14.6, 17], [-14, 22], 0.4, STEEL)),
    ...sideCross([14.46, 14.4, -2], 2.7).flatMap(mirrored),
  ],
  turret: [
    // Flat in front and round behind.
    tiers(
      [
        { y: 0, half: 10.6, z: [-9.4, 3] },
        { y: 8.6, half: 10.4, z: [-8.6, 3] },
      ],
      GREY.body,
    ),
    tiers(
      [
        { y: 0, half: 10.6, z: [-8, 12.6], cut: 7.4 },
        { y: 8.6, half: 10.4, z: [-8, 12.4], cut: 7.2 },
      ],
      GREY.body,
    ),
    tiers(
      [
        { y: 8.6, half: 10, z: [-8, 11.8], cut: 6.8 },
        { y: 9.2, half: 9.6, z: [-7.6, 11.4], cut: 6.6 },
      ],
      GREY.light,
    ),
    drum([-5, 9, 6], 3.4, 3, GREY.dark),
    drum([-5, 10.4, 6], 3.5, 0.7, GLASS),
    drum([4.6, 9.2, 1], 2.7, 0.7, GREY.dark),
    drum([0, 9.2, -4], 1.4, 1, GREY.dark),
    ribs(
      [
        { z: 11.8, half: 8, y: [1.4, 7], cut: 1 },
        { z: 17, half: 7, y: [1.8, 6.6], cut: 1 },
      ],
      GREY.dark,
    ),
    // Links of track, and the pots that throw smoke.
    ...mirrored(box([10.5, 1.4, -6.4], [11.5, 7, -2.6], TRACK)),
    ...[-7.6, -6.2, -4.8].flatMap((z) => mirrored(tube([11.9, 7.4], [z, z + 1], 0.6, STEEL))),
    ...([1, -1] as const).flatMap((side) =>
      sideNumber("131", { side, place: [10.64, 4.4, 2.6], dot: 0.8, color: PAPER_WHITE }),
    ),
  ],
  gun: [
    ribs(
      [
        { z: -3.4, half: 9.6, y: [-3.8, 3.8], cut: 0.8 },
        { z: 0.4, half: 9.9, y: [-4.1, 4.1], cut: 0.8 },
      ],
      GREY.light,
    ),
    ribs(
      [
        { z: -7, half: 2.8, y: [-2.6, 2.6], cut: 1.2 },
        { z: -3.4, half: 5, y: [-3.2, 3.2], cut: 1.2 },
      ],
      GREY.body,
    ),
    tube([0, 0], [-16, -7], [1.9, 2.2], GREY.body),
    tube([0, 0], [-35, -16], [1.45, 1.7], GREY.dark),
    ...muzzleBrake(39, 2.9, GREY.dark),
    tube([5.6, 0], [-5, -3], 0.5, STEEL),
  ],
  machineGun: MACHINE_GUN,
  lamps: pairOf(LAMP_PLACE),
};
