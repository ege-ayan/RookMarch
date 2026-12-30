import { PAPER_WHITE, redSideStar, sideNumber } from "../solid/insignia.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tiers, tube } from "../solid/shapes.ts";
import { GREEN, STEEL } from "./paints.ts";
import type { TrackGear } from "./running-gear.ts";
import { antenna, fuelDrum, GLASS, headlamps, MACHINE_GUN, pairOf, type TankModel, WOOD } from "./tank-parts.ts";

/** How much further in the sides of its turret are for every voxel up. */
const LEAN = -0.44;

const T_34_GEAR: TrackGear = {
  x: [8.8, 13.8],
  z: [-28, 29],
  top: 9.6,
  cut: 4.4,
  wheels: [-18.4, -9.6, -0.8, 8.2, 17.4],
  radius: 4.1,
  drivesAhead: false,
  paint: GREEN,
};

const LAMP_PLACE = [9, 13.6, -25.4] as const;

/** The T-34-85: every plate leans, five large wheels, and a turret far ahead. */
export const T_34: TankModel = {
  gear: T_34_GEAR,
  hull: [
    ...headlamps(LAMP_PLACE, 4, GREEN),
    tiers(
      [
        { y: 3.4, half: 8.8, z: [-23, 25] },
        { y: 9.6, half: 8.8, z: [-29.2, 28] },
      ],
      GREEN.dark,
    ),
    box([-14.2, 9.4, -26], [14.2, 9.9, 28], GREEN.dark),
    // One wedge from the nose to the roof, and leaning walls along both sides.
    tiers(
      [
        { y: 9.8, half: 14.2, z: [-29, 28] },
        { y: 16, half: 9.4, z: [-17.6, 21] },
      ],
      GREEN.body,
    ),
    tiers(
      [
        { y: 11.4, x: -4.4, half: 2.9, z: [-26.8, -22] },
        { y: 15.2, x: -4.4, half: 2.9, z: [-19.8, -16] },
      ],
      GREEN.light,
    ),
    box([-6, 14, -22.6], [-2.8, 14.6, -21], GLASS),
    tube([4.6, 13], [-25.6, -20], [1.4, 2], GREEN.dark),
    tube([4.6, 13], [-28, -25.4], 0.4, STEEL),
    tiers(
      [
        { y: 16, half: 7.6, z: [5, 20] },
        { y: 16.8, half: 6.6, z: [6, 19] },
      ],
      GREEN.dark,
    ),
    ...fuelDrum(13.6, 12.4, [3, 13], 2.1, GREEN).flatMap(mirrored),
    ...fuelDrum(13.6, 12.4, [15, 25], 2.1, GREEN).flatMap(mirrored),
    tube([-13.4, 11.4], [-20, 0], 1.1, WOOD),
    box([12, 10, -14], [14.4, 12.2, -5], GREEN.dark),
    ...mirrored(tube([4.6, 11.8], [25, 29], 1.4, STEEL)),
  ],
  turret: [
    tiers(
      [
        { y: 0, half: 7.8, z: [-10.4, 9], cut: 3.4 },
        { y: 2.6, half: 9.6, z: [-12, 12.4], cut: 4.2 },
        { y: 7.6, half: 7.4, z: [-9.6, 12], cut: 3.4 },
        { y: 9, half: 5.8, z: [-7, 10.4], cut: 2.8 },
      ],
      GREEN.body,
    ),
    drum([-3.4, 8.8, 3.6], 3, 2.3, GREEN.dark),
    drum([-3.4, 9.6, 3.6], 3.1, 0.6, GLASS),
    drum([3, 8.9, 2.4], 2.4, 0.6, GREEN.light),
    // Two mushrooms that let the smoke of the gun out.
    ...mirrored(drum([2.4, 8.8, 8.4], 1.5, 1.5, GREEN.light)),
    ...mirrored(box([9.4, 3.4, -4], [10, 3.8, 8], STEEL)),
    antenna(4.6, 7, 9.6),
    ...redSideStar([8.72, 5.2, -4.4], 2.2, LEAN).flatMap(mirrored),
    ...([1, -1] as const).flatMap((side) =>
      sideNumber("312", { side, place: [8.62, 5.3, 4.2], dot: 0.72, lean: LEAN, color: PAPER_WHITE }),
    ),
  ],
  gun: [
    ribs(
      [
        { z: -4.6, half: 3.2, y: [-2.8, 2.8], cut: 1.4 },
        { z: 0.6, half: 5, y: [-3.6, 3.6], cut: 1.6 },
      ],
      GREEN.light,
    ),
    tube([0, 0], [-10, -4.6], [1.6, 2.2], GREEN.body),
    tube([0, 0], [-34, -10], [1.05, 1.4], GREEN.dark),
  ],
  machineGun: MACHINE_GUN,
  lamps: pairOf(LAMP_PLACE),
};
