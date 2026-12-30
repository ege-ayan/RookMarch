import type { Solid } from "../solid/box-model.ts";
import { type Decal, rectangleOutline } from "../solid/decal.ts";
import { PAPER_WHITE, sideCross, sideNumber } from "../solid/insignia.ts";
import { Axis } from "../solid/loft.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tiers, tube, wheel } from "../solid/shapes.ts";
import { SAND, STEEL, TRACK } from "./paints.ts";
import type { TrackGear } from "./running-gear.ts";
import { GLASS, headlamps, MACHINE_GUN, muzzleBrake, pairOf, type TankModel } from "./tank-parts.ts";

export const PANZER_4_LAMP = [11.6, 11.9, -27.4] as const;

/** Its camouflage: green and brown over the sand. */
export const PATCHES = ["#5f6b3c", "#6e4630"] as const;

/** A slanting stripe on the right side, from `y` up. */
function stripe(x: number, [bottom, top]: readonly [number, number], z: number, color: string): Decal {
  const half = (top - bottom) / 2;
  const outline = rectangleOutline(half, 1.7).map(([up, along]) => [up, along + up * 0.55] as const);
  return { on: Axis.x, at: x, facing: 1, middle: [bottom + half, z], outline, color };
}

export const PANZER_4_GEAR: TrackGear = {
  x: [8.6, 13],
  z: [-28, 28],
  top: 9.4,
  cut: 4,
  wheels: [-17.5, -12.5, -7.5, -2.5, 2.5, 7.5, 12.5, 17.5],
  radius: 2.2,
  rollers: [-14, -4.6, 4.6, 14],
  drivesAhead: true,
  paint: SAND,
};

/** Everything on tracks but the skirts, which the anti-aircraft tank goes without. */
export const PANZER_4_HULL: readonly Solid[] = [
  ...headlamps(PANZER_4_LAMP, 2.4, SAND),
  box([-8.6, 3, -22], [8.6, 10, 27], SAND.dark),
  // A stepped bow, with spare links of track as more armour.
  ribs(
    [
      { z: -29, half: 8.6, y: [5, 8.4] },
      { z: -25, half: 8.6, y: [3, 9.8] },
      { z: -17, half: 8.6, y: [3, 11.4] },
    ],
    SAND.body,
  ),
  box([-7.6, 5.4, -29.8], [7.6, 8, -28.9], TRACK),
  box([-13.8, 9.6, -29], [13.8, 10.2, 29], SAND.dark),
  // The upright box for the crew, and the engine behind it.
  box([-12.8, 10.2, -17], [12.8, 17.4, 13], SAND.body),
  ribs(
    [
      { z: 13, half: 12, y: [10.2, 17] },
      { z: 28, half: 11.4, y: [10.2, 15] },
    ],
    SAND.light,
  ),
  box([-9.4, 13.4, -17.8], [-4, 15.6, -16.9], SAND.light),
  box([-8.8, 14.2, -18], [-4.6, 14.9, -17.7], GLASS),
  tube([6, 13.8], [-19, -17], 1.9, SAND.dark),
  tube([6, 13.8], [-22.4, -19], 0.4, STEEL),
  wheel([-8, 12.4, 29.4], 1.9, 13, STEEL),
  ...mirrored(box([6.6, 16.4, 16], [10.6, 16.9, 25], SAND.dark)),
  ...[-8, 4].map((z) => box([-12.9, 10.4, z], [12.9, 17.5, z + 3], PATCHES[0])),
];

const SKIRT = { from: -21, wide: 9.4, count: 5 } as const;

const SKIRTS: readonly Solid[] = [
  ...Array.from({ length: SKIRT.count }, (_, index): Solid => {
    const z = SKIRT.from + index * SKIRT.wide;
    return box([14.6, index === 0 ? 8.4 : 6.6, z], [15, 16.4, z + SKIRT.wide - 0.4], SAND.body);
  }),
  ...[-14, 4, 19].map((z) => stripe(15.06, [6.8, 16.2], z, PATCHES[0])),
  ...[-6.4, 11.8].map((z) => stripe(15.06, [6.8, 16.2], z, PATCHES[1])),
  box([12.8, 15.6, -20], [14.6, 16.1, -19.4], STEEL),
  box([12.8, 15.6, 24], [14.6, 16.1, 24.6], STEEL),
  ...sideCross([15.12, 11.6, -1], 3),
].flatMap(mirrored);

/** A second skin around the turret, open in front. */
const APRON: readonly Solid[] = [
  ribs(
    [
      { z: -9.6, x: 9, half: 0.2, y: [1, 7.4] },
      { z: -6, x: 10.8, half: 0.2, y: [0.6, 7.8] },
      { z: 8.6, x: 10.8, half: 0.2, y: [0.6, 7.8] },
      { z: 14.4, x: 6.2, half: 0.2, y: [0.6, 7.8] },
    ],
    SAND.body,
  ),
  stripe(11.06, [0.8, 7.6], -3.6, PATCHES[1]),
  stripe(11.06, [0.8, 7.6], 6.4, PATCHES[0]),
].flatMap(mirrored);

/** The Panzer IV: a box with skirts of thin plates, and a long gun. */
export const PANZER_4: TankModel = {
  gear: PANZER_4_GEAR,
  hull: [...PANZER_4_HULL, ...SKIRTS],
  turret: [
    tiers(
      [
        { y: 0, half: 8.8, z: [-9.4, 9], cut: 3.6 },
        { y: 6.8, half: 7.6, z: [-8.4, 8.4], cut: 3.2 },
        { y: 7.8, half: 6.8, z: [-6.6, 8], cut: 3 },
      ],
      SAND.light,
    ),
    box([-6, 1, 8.4], [6, 6, 12.6], SAND.dark),
    ...APRON,
    box([-6.3, 0.6, 14.2], [6.3, 7.8, 14.6], SAND.body),
    drum([0, 7.8, 5.4], 3.5, 2.6, SAND.dark),
    drum([0, 8.8, 5.4], 3.6, 0.7, GLASS),
    ...([1, -1] as const).flatMap((side) =>
      sideNumber("421", { side, place: [11.1, 4.2, 1.6], dot: 0.75, color: PAPER_WHITE }),
    ),
  ],
  gun: [
    ribs(
      [
        { z: -3, half: 3.8, y: [-2.6, 2.8], cut: 0.8 },
        { z: 0, half: 4.8, y: [-3, 3.4], cut: 0.8 },
      ],
      SAND.dark,
    ),
    tube([0, 0], [-8, -3], 1.9, SAND.body),
    tube([0, 0], [-30, -8], [1, 1.2], SAND.dark),
    ...muzzleBrake(33, 2, SAND.dark),
  ],
  machineGun: MACHINE_GUN,
  lamps: pairOf(PANZER_4_LAMP),
};
