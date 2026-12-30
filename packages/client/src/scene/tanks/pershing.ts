import { frontStar, PAPER_WHITE, sideStar } from "../solid/insignia.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tiers, tube } from "../solid/shapes.ts";
import { OLIVE, STEEL } from "./paints.ts";
import type { TrackGear } from "./running-gear.ts";
import { antenna, CANVAS, GLASS, headlamps, MACHINE_GUN, muzzleBrake, pairOf, type TankModel } from "./tank-parts.ts";

/** The boxes for tools on its fenders, from the front to the back of each. */
const LOCKERS = [
  [-14, -3],
  [-2.4, 8],
  [8.6, 21],
] as const;

const PERSHING_GEAR: TrackGear = {
  x: [10.8, 15.8],
  z: [-29.6, 30],
  top: 9.6,
  cut: 4.6,
  wheels: [-19, -11.4, -3.8, 3.8, 11.4, 19],
  radius: 3.4,
  rollers: [-15, -7.6, 0, 7.6, 15],
  drivesAhead: false,
  paint: OLIVE,
};

const LAMP_PLACE = [8.6, 14.6, -25.2] as const;

/** The M26: low and wide, with a round turret that hangs far over its back. */
export const PERSHING: TankModel = {
  gear: PERSHING_GEAR,
  hull: [
    ...headlamps(LAMP_PLACE, 5, OLIVE),
    // A cast bow that leans far back.
    tiers(
      [
        { y: 3.2, half: 10.6, z: [-24, 27] },
        { y: 7.6, half: 10.8, z: [-30.4, 30] },
        { y: 14.6, half: 10.8, z: [-20, 30], cut: 1 },
        { y: 16.4, half: 10, z: [-15.6, 28], cut: 1 },
      ],
      OLIVE.body,
    ),
    box([-16, 9.8, -28], [16, 10.4, 30], OLIVE.dark),
    ...mirrored(box([11.4, 8.4, -29.6], [15.8, 10.4, -27.6], OLIVE.dark)),
    ...LOCKERS.flatMap(([from, to]) => [
      ...mirrored(box([11.2, 10.4, from], [15.6, 14, to], OLIVE.dark)),
      ...mirrored(box([11, 14, from - 0.2], [15.8, 14.6, to + 0.2], OLIVE.light)),
    ]),
    ribs(
      [
        { z: -20.6, half: 1.8, y: [13, 14.4], cut: 0.5 },
        { z: -16, half: 2, y: [13, 17.4], cut: 0.7 },
        { z: -12, half: 2, y: [13, 17.4], cut: 0.7 },
      ],
      OLIVE.light,
    ),
    ...mirrored(drum([5.6, 16.2, -13.4], 2.6, 0.7, OLIVE.dark)),
    tube([5.6, 12], [-25.6, -22], [1, 1.6], OLIVE.dark),
    tube([5.6, 12], [-28.4, -25.4], 0.4, STEEL),
    ...mirrored(tube([8.6, 13.4], [-23.6, -21], 0.9, OLIVE.light)),
    // The engine deck, and the rest for the gun on a march.
    box([-9.4, 16.4, 12], [9.4, 17, 27], OLIVE.dark),
    ...[14, 18, 22].map((z) => box([-8, 17, z], [8, 17.3, z + 2.4], STEEL)),
    ...mirrored(
      ribs(
        [
          { z: 27.4, x: 2.6, half: 0.4, y: [15.6, 16.6] },
          { z: 30.4, x: 1.2, half: 0.4, y: [18.8, 19.8] },
        ],
        STEEL,
      ),
    ),
    ...mirrored(sideStar([15.65, 12.2, 2.8], 1.9, PAPER_WHITE)),
    frontStar([0, 10.8, -25.76], 2.5, PAPER_WHITE, 1.486),
  ],
  turret: [
    tiers(
      [
        { y: 0, half: 8.8, z: [-10, 9], cut: 4.4 },
        { y: 2.8, half: 11.2, z: [-11.4, 19.6], cut: 6 },
        { y: 7.4, half: 10.4, z: [-10.4, 20.4], cut: 5.6 },
        { y: 9.4, half: 7.4, z: [-6.4, 16.6], cut: 4.4 },
      ],
      OLIVE.body,
    ),
    drum([4.4, 9.2, 3.2], 3.3, 2, OLIVE.dark),
    drum([4.4, 9.8, 3.2], 3.4, 0.7, GLASS),
    drum([-4.6, 9.2, 2.6], 2.6, 0.7, OLIVE.light),
    drum([-1, 9.2, -3.6], 1.1, 1.4, OLIVE.dark),
    // A roll of canvas at the very back.
    ribs(
      [
        { z: 20, half: 8, y: [3, 6.4], cut: 1.2 },
        { z: 22.4, half: 8, y: [3.2, 6.2], cut: 1.2 },
      ],
      CANVAS,
    ),
    antenna(-7, 8, 15),
    antenna(6.6, 8, 16),
    ...mirrored(sideStar([10.95, 5, 5.4], 3, PAPER_WHITE, -0.17)),
  ],
  gun: [
    // The widest shield of all.
    ribs(
      [
        { z: -4.8, half: 6.6, y: [-3.4, 3], cut: 1.6 },
        { z: -0.4, half: 9, y: [-4.4, 4], cut: 1.4 },
      ],
      OLIVE.light,
    ),
    tube([0, 0], [-10, -4.8], [2, 2.6], OLIVE.body),
    tube([0, 0], [-33, -10], [1.3, 1.6], OLIVE.dark),
    ...muzzleBrake(36, 2.5, OLIVE.dark),
    tube([4.6, 0.4], [-7, -4], 0.4, STEEL),
  ],
  machineGun: MACHINE_GUN,
  lamps: pairOf(LAMP_PLACE),
};
