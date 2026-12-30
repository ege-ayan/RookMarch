import { PAPER_WHITE, redSideStar, sideNumber } from "../solid/insignia.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tiers, tube } from "../solid/shapes.ts";
import { GREEN, STEEL } from "./paints.ts";
import type { TrackGear } from "./running-gear.ts";
import {
  antenna,
  fuelDrum,
  GLASS,
  headlamps,
  MACHINE_GUN,
  muzzleBrake,
  pairOf,
  type TankModel,
  WOOD,
} from "./tank-parts.ts";

/** Of the widest part of its turret: how much further in the sides are for every voxel up. */
const LEAN = -0.32;

const IS_2_GEAR: TrackGear = {
  x: [9.4, 15],
  z: [-29, 30],
  top: 9,
  cut: 4.2,
  wheels: [-20, -12, -4, 4, 12, 20],
  radius: 2.7,
  rollers: [-13, 0, 13],
  drivesAhead: false,
  paint: GREEN,
};

const LAMP_PLACE = [10.4, 13.6, -21.8] as const;

/** The IS-2: a pointed bow, a turret like an egg far ahead, and a gun with a brake as large as a bucket. */
export const IS_2: TankModel = {
  gear: IS_2_GEAR,
  hull: [
    ...headlamps(LAMP_PLACE, 4.6, GREEN),
    // The bow is cast in one piece, and narrower than the rest.
    tiers(
      [
        { y: 3.4, half: 9.2, z: [-25, 0] },
        { y: 8, half: 9.2, z: [-31.4, 0], cut: 3 },
        { y: 12.4, half: 8.8, z: [-26, 0], cut: 3.4 },
        { y: 17, half: 6.8, z: [-20, 0], cut: 3 },
      ],
      GREEN.light,
    ),
    box([-9.2, 3.4, -2], [9.2, 9, 28], GREEN.dark),
    box([-15.2, 9, -27], [15.2, 9.5, 30], GREEN.dark),
    tiers(
      [
        { y: 9.4, half: 14.2, z: [-23, 30], cut: 3 },
        { y: 13.4, half: 13.4, z: [-19, 30], cut: 3 },
        { y: 17, half: 10.6, z: [-15, 27], cut: 2 },
      ],
      GREEN.body,
    ),
    box([-3, 14, -24.8], [3, 14.8, -22], GLASS),
    box([-8, 17, 9], [8, 17.6, 25], GREEN.dark),
    ...[11, 15.6, 20.2].map((z) => box([-6.6, 17.6, z], [6.6, 17.9, z + 3], STEEL)),
    ...fuelDrum(14.4, 13, [5, 15], 2.5, GREEN).flatMap(mirrored),
    ...fuelDrum(14.4, 13, [17, 27], 2.5, GREEN).flatMap(mirrored),
    tube([12.4, 11], [-16, 3], 1, WOOD),
    box([-9.4, 11, 29.6], [9.4, 13, 31], WOOD),
  ],
  turret: [
    tiers(
      [
        { y: 0, half: 8.6, z: [-10, 10], cut: 4.6 },
        { y: 3, half: 10.8, z: [-12, 18], cut: 6.6 },
        { y: 7.4, half: 9.4, z: [-10, 17], cut: 6 },
        { y: 9, half: 6.6, z: [-6, 13], cut: 4.6 },
      ],
      GREEN.body,
    ),
    // The band by which friends knew it from the air and from afar.
    tiers(
      [
        { y: 5.6, half: 10.12, z: [-10.96, 17.56], cut: 6.2 },
        { y: 6.5, half: 9.84, z: [-10.54, 17.36], cut: 6.1 },
      ],
      PAPER_WHITE,
    ),
    drum([-4, 8.7, 4.8], 3.2, 2.2, GREEN.dark),
    drum([-4, 9.4, 4.8], 3.3, 0.6, GLASS),
    drum([3.6, 8.7, 3], 2.7, 0.7, GREEN.light),
    // A machine gun looks back.
    tube([-4.4, 4], [16, 18.6], [1.8, 1.4], GREEN.dark),
    tube([-4.4, 4], [18.6, 22], 0.4, STEEL),
    antenna(5, 7, 12),
    ...redSideStar([10.56, 4, -1.6], 2.3, LEAN).flatMap(mirrored),
    ...([1, -1] as const).flatMap((side) =>
      sideNumber("24", { side, place: [10.55, 3.8, 6.8], dot: 0.62, lean: LEAN, color: PAPER_WHITE }),
    ),
  ],
  gun: [
    ribs(
      [
        { z: -5.4, half: 4, y: [-3.6, 3.4], cut: 1.6 },
        { z: 0.4, half: 6.8, y: [-4.4, 4.2], cut: 1.8 },
      ],
      GREEN.light,
    ),
    tube([0, 0], [-12, -5.4], [2.3, 3], GREEN.body),
    tube([0, 0], [-33, -12], [1.75, 2.1], GREEN.dark),
    ...muzzleBrake(39, 3.6, GREEN.dark),
  ],
  machineGun: MACHINE_GUN,
  lamps: pairOf(LAMP_PLACE),
};
