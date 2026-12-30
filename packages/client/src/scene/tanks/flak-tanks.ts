import type { Solid } from "../solid/box-model.ts";
import { PAPER_WHITE, redSideStar, sideCross, sideStar } from "../solid/insignia.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tiers, tube } from "../solid/shapes.ts";
import { GREEN, OLIVE, SAND, STEEL } from "./paints.ts";
import { PANZER_4_GEAR, PANZER_4_HULL, PANZER_4_LAMP, PATCHES } from "./panzer-4.ts";
import type { TrackGear } from "./running-gear.ts";
import { SHERMAN_GEAR, SHERMAN_HULL, SHERMAN_LAMP } from "./sherman.ts";
import { antenna, GLASS, headlamps, MACHINE_GUN, pairOf, type TankModel, WOOD } from "./tank-parts.ts";

/** What can be seen of the inside from above. */
const INSIDE = "#23241f";
const BRASS = "#a5813a";

/** One barrel of 20 millimetres with its funnel, `muzzle` long. */
function lightBarrel(x: number, y: number, muzzle: number, cradle: string): Solid[] {
  return [
    tube([x, y], [-6, 5], 1.1, cradle),
    tube([x, y], [-muzzle + 2.4, -6], 0.5, STEEL),
    tube([x, y], [-muzzle, -muzzle + 2.4], [1, 0.55], STEEL),
  ];
}

/** The Skink: a turret of leaning plates on the hull of a Sherman, with four barrels side by side. */
export const SKINK: TankModel = {
  gear: SHERMAN_GEAR,
  hull: SHERMAN_HULL,
  turret: [
    tiers(
      [
        { y: 0, half: 10.6, z: [-10, 12], cut: 3 },
        { y: 2.6, half: 11, z: [-10.6, 13], cut: 3.2 },
        { y: 12, half: 8, z: [-4.6, 11], cut: 2.4 },
      ],
      OLIVE.body,
    ),
    tiers(
      [
        { y: 12, half: 7, z: [-3.6, 10], cut: 2 },
        { y: 12.2, half: 7, z: [-3.6, 10], cut: 2 },
      ],
      INSIDE,
    ),
    // The gap that the guns look out of.
    tiers(
      [
        { y: 3.4, half: 6.6, z: [-10.5, -4] },
        { y: 11, half: 6.6, z: [-5.6, -2] },
      ],
      INSIDE,
    ),
    ribs(
      [
        { z: 11.4, half: 6, y: [2, 8], cut: 1 },
        { z: 15.4, half: 5.4, y: [2.6, 7.4], cut: 1 },
      ],
      OLIVE.dark,
    ),
    antenna(-7, 9, 9),
    ...mirrored(sideStar([10.1, 5.6, 1.6], 3.4, PAPER_WHITE, -0.319)),
  ],
  gun: [
    ...[-4.6, -1.6, 1.6, 4.6].flatMap((x) => lightBarrel(x, 0, 25, OLIVE.dark)),
    box([-5.8, -1.6, -3], [5.8, -0.8, 3], OLIVE.light),
    ...[-4.6, -1.6, 1.6, 4.6].map((x) => box([x - 0.5, 1, -1], [x + 0.5, 3.6, 2.4], WOOD)),
  ],
  machineGun: MACHINE_GUN,
  lamps: pairOf(SHERMAN_LAMP),
};

/** The whirlwind: nine plates without a roof, widest at half their height, around barrels in two rows. */
export const WIRBELWIND: TankModel = {
  gear: PANZER_4_GEAR,
  hull: PANZER_4_HULL,
  turret: [
    tiers(
      [
        { y: 0, half: 8.8, z: [-9, 9], cut: 4.8 },
        { y: 5.6, half: 12, z: [-12, 12], cut: 6.4 },
        { y: 12, half: 8.6, z: [-8.6, 8.6], cut: 4.6 },
      ],
      SAND.body,
    ),
    tiers(
      [
        { y: 5.2, half: 12.14, z: [-12.1, 12.1], cut: 6.4 },
        { y: 6, half: 12.14, z: [-12.1, 12.1], cut: 6.4 },
      ],
      SAND.dark,
    ),
    tiers(
      [
        { y: 12, half: 7.8, z: [-7.8, 7.8], cut: 4 },
        { y: 12.2, half: 7.8, z: [-7.8, 7.8], cut: 4 },
      ],
      INSIDE,
    ),
    // The slit that the guns look out of, from top to bottom.
    tiers(
      [
        { y: 1.4, half: 4.6, z: [-9.9, -4] },
        { y: 5.6, half: 4.6, z: [-12.2, -4] },
        { y: 12, half: 4.6, z: [-8.8, -4] },
      ],
      INSIDE,
    ),
    // Green over the sand, on every second plate.
    ...mirrored(
      tiers(
        [
          { y: 6.2, x: 10.1, half: 1.85, z: [3, 5.6] },
          { y: 11.8, x: 7.2, half: 1.65, z: [2, 3.8] },
        ],
        PATCHES[0],
      ),
    ),
    ...mirrored(
      tiers(
        [
          { y: 0.4, x: 7.4, half: 1.76, z: [-4, -1] },
          { y: 5, x: 10, half: 1.76, z: [-5, -2] },
        ],
        PATCHES[1],
      ),
    ),
    ...sideCross([10.34, 8.8, -0.6], 2.1, -0.53).flatMap(mirrored),
  ],
  gun: [
    ...[-3, 3].flatMap((x) => [-2, 2].flatMap((y) => lightBarrel(x, y, 24, SAND.dark))),
    box([-3.6, -1, -2], [3.6, 1, 2], SAND.dark),
    ...mirrored(box([4, 1.4, -1], [6.4, 2.6, 3], BRASS)),
    ...mirrored(box([4, -2.6, -1], [6.4, -1.4, 3], BRASS)),
  ],
  machineGun: MACHINE_GUN,
  lamps: pairOf(PANZER_4_LAMP),
};

const ZSU_37_GEAR: TrackGear = {
  x: [9, 13],
  z: [-26, 27],
  top: 8.4,
  cut: 3.8,
  wheels: [-17.6, -10.6, -3.6, 3.4, 10.4, 17.4],
  radius: 2.4,
  rollers: [-9, 0, 9],
  drivesAhead: true,
  paint: GREEN,
};

const ZSU_37_LAMP = [10, 11.4, -24.6] as const;

/** The ZSU-37: a small, light tank with a tall open box at its back, and one thin barrel. */
export const ZSU_37: TankModel = {
  gear: ZSU_37_GEAR,
  hull: [
    tiers(
      [
        { y: 3, half: 9, z: [-20, 25] },
        { y: 8.4, half: 9, z: [-27.4, 27] },
      ],
      GREEN.dark,
    ),
    tiers(
      [
        { y: 8.4, half: 13.4, z: [-27, 28] },
        { y: 9.2, half: 13.4, z: [-26, 28] },
        { y: 13.4, half: 12, z: [-14, 27.6] },
      ],
      GREEN.body,
    ),
    tiers(
      [
        { y: 9.8, x: -3.6, half: 3, z: [-25.2, -20] },
        { y: 13, x: -3.6, half: 3, z: [-16, -12] },
      ],
      GREEN.light,
    ),
    box([-5.4, 11.4, -21.4], [-1.8, 12, -20], GLASS),
    ...headlamps(ZSU_37_LAMP, 2.6, GREEN),
    ...[-12, -8.6, -5.2].map((z) => box([3, 13.4, z], [10, 13.8, z + 2.4], STEEL)),
    tube([13, 11.6], [-10, 4], 0.9, STEEL),
    tube([-13, 11.4], [-12, 8], 0.9, WOOD),
  ],
  turret: [
    // Four high walls that lean in at the top.
    tiers(
      [
        { y: 0, half: 11.6, z: [-12, 14], cut: 3 },
        { y: 7, half: 12, z: [-12.6, 15], cut: 3.2 },
        { y: 11.6, half: 10.6, z: [-10, 13.4], cut: 3 },
      ],
      GREEN.body,
    ),
    tiers(
      [
        { y: 11.6, half: 9.8, z: [-9.2, 12.6], cut: 2.6 },
        { y: 11.8, half: 9.8, z: [-9.2, 12.6], cut: 2.6 },
      ],
      INSIDE,
    ),
    tiers(
      [
        { y: 4, half: 2.6, z: [-12.5, -8] },
        { y: 7, half: 2.6, z: [-12.8, -8] },
        { y: 11.8, half: 2.6, z: [-10.2, -8] },
      ],
      INSIDE,
    ),
    box([-9, 11.6, 6], [-4.6, 13, 12], WOOD),
    drum([7, 11.6, 9.6], 1.4, 1.8, GREEN.dark),
    antenna(9, 10, 12),
    ...redSideStar([12, 3.6, 1.6], 3.2, 0.05).flatMap(mirrored),
  ],
  gun: [
    ribs(
      [
        { z: -4, half: 1.8, y: [-2, 1.8], cut: 0.6 },
        { z: 6, half: 2.2, y: [-2.4, 2.2], cut: 0.6 },
      ],
      GREEN.dark,
    ),
    tube([0, 0], [-16, -4], [0.9, 1.3], GREEN.light),
    tube([0, 0], [-26, -16], 0.75, STEEL),
    tube([0, 0], [-29, -26], [1.8, 0.8], STEEL),
    // A clip of rounds from above.
    box([-0.7, 2, -1], [0.7, 5.6, 3.4], BRASS),
    ...mirrored(box([2.2, -0.6, -3.4], [4.4, 1.6, -2.8], GREEN.light)),
  ],
  machineGun: MACHINE_GUN,
  lamps: pairOf(ZSU_37_LAMP),
};
