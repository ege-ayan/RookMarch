import type { Solid } from "../solid/box-model.ts";
import { frontStar, PAPER_WHITE, sideStar } from "../solid/insignia.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tiers, tube, wheel, wing } from "../solid/shapes.ts";
import { OLIVE, STEEL } from "./paints.ts";
import type { TrackGear } from "./running-gear.ts";
import { antenna, CANVAS, headlamps, MACHINE_GUN, pairOf, type TankModel, WOOD } from "./tank-parts.ts";

/** Its wheels hang in pairs, on the middle of each of these. */
const BOGIES = [-14.5, 0, 14.5] as const;

export const SHERMAN_LAMP = [10.6, 14.2, -25.6] as const;

export const SHERMAN_GEAR: TrackGear = {
  x: [9.6, 14],
  z: [-28, 28],
  top: 10,
  cut: 4.6,
  wheels: BOGIES.flatMap((z) => [z - 3.1, z + 3.1]),
  radius: 2.5,
  drivesAhead: true,
  paint: OLIVE,
};

export const SHERMAN_HULL: readonly Solid[] = [
  ...headlamps(SHERMAN_LAMP, 3, OLIVE),
  ...BOGIES.flatMap((z) =>
    mirrored(
      tiers(
        [
          { y: 3.4, x: 14.5, half: 0.5, z: [z - 3.4, z + 3.4] },
          { y: 7.6, x: 14.5, half: 0.5, z: [z - 1.6, z + 1.6] },
        ],
        OLIVE.dark,
      ),
    ),
  ),
  box([-9.6, 3, -24], [9.6, 11, 27], OLIVE.dark),
  // The round cover of its gears.
  wing(
    [
      { x: -9.6, z: [-29.6, -21], y: 7.4, thick: 8.4, cut: 3 },
      { x: 9.6, z: [-29.6, -21], y: 7.4, thick: 8.4, cut: 3 },
    ],
    OLIVE.body,
  ),
  box([-13.9, 9.7, -26], [13.9, 11.6, 28], OLIVE.body),
  // Tall, sloped in front and rounded along its edges.
  ribs(
    [
      { z: -27.4, half: 13.4, y: [9.8, 11] },
      { z: -17, half: 13.4, y: [9.8, 19.4], cut: 2.4 },
      { z: 20, half: 13.4, y: [9.8, 19.4], cut: 2.4 },
      { z: 29, half: 12.6, y: [10.6, 17], cut: 2.2 },
    ],
    OLIVE.body,
  ),
  // The hoods over both heads in the bow.
  ...mirrored(
    ribs(
      [
        { z: -21.4, x: 6, half: 2.8, y: [14.6, 15.8], cut: 0.5 },
        { z: -18.4, x: 6, half: 2.8, y: [14.6, 19.6], cut: 0.8 },
        { z: -12, x: 6, half: 2.8, y: [14.6, 19.9], cut: 0.8 },
      ],
      OLIVE.light,
    ),
  ),
  ...mirrored(drum([6, 19.8, -14.6], 2.4, 0.5, OLIVE.dark)),
  tube([6, 13.4], [-26.4, -23], 1.3, OLIVE.dark),
  tube([6, 13.4], [-29, -26.4], 0.4, STEEL),
  box([-8, 19.4, 9], [8, 19.8, 20], OLIVE.dark),
  // What the crew has tied on.
  wheel([-10, 18.9, 26], 1.8, 13, CANVAS),
  box([4.4, 17, 24.6], [9.4, 20.4, 28.4], WOOD),
  ...mirrored(sideStar([13.5, 14.8, 5], 3.6, PAPER_WHITE)),
  frontStar([0, 14.6, -23.6], 2.8, PAPER_WHITE, 1.24),
];

/** The M4: tall and round, on six small wheels, with a short gun. */
export const SHERMAN: TankModel = {
  gear: SHERMAN_GEAR,
  hull: SHERMAN_HULL,
  turret: [
    tiers(
      [
        { y: 0, half: 9.4, z: [-10.4, 11.4], cut: 6 },
        { y: 5, half: 10, z: [-11, 12], cut: 6.2 },
        { y: 8, half: 8.6, z: [-8.6, 10.6], cut: 5.4 },
        { y: 9.4, half: 5.8, z: [-5, 7.6], cut: 3.8 },
      ],
      OLIVE.body,
    ),
    ribs(
      [
        { z: 8, half: 6.6, y: [1.6, 7.8], cut: 1.6 },
        { z: 15.4, half: 6, y: [2.4, 7.2], cut: 1.6 },
      ],
      OLIVE.body,
    ),
    drum([3.8, 9, 3.4], 3.4, 1.2, OLIVE.dark),
    drum([-4.2, 8.8, 2], 2.5, 0.9, OLIVE.light),
    drum([-5, 8.2, -3.4], 0.9, 1.6, OLIVE.dark),
    antenna(-5.4, 6, 12),
    ...mirrored(sideStar([10.05, 4.2, 1], 3.2, PAPER_WHITE)),
  ],
  gun: [
    // The curved shield in front of the turret.
    ribs(
      [
        { z: -3.6, half: 5.4, y: [-3, 3.2], cut: 1.6 },
        { z: -0.4, half: 6.4, y: [-4, 4], cut: 1.6 },
      ],
      OLIVE.light,
    ),
    tube([0, 0], [-7.4, -3.4], 1.9, OLIVE.dark),
    tube([0, 0], [-27, -7.4], [1, 1.3], OLIVE.dark),
    tube([3.6, 0.6], [-6, -3], 0.4, STEEL),
  ],
  machineGun: MACHINE_GUN,
  lamps: pairOf(SHERMAN_LAMP),
};
