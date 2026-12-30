import type { Solid } from "../solid/box-model.ts";
import { PAPER_WHITE, redSideStar, sideCross, sideStar, topStar } from "../solid/insignia.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tiers, tube, wheel } from "../solid/shapes.ts";
import { GREEN, GREY, OLIVE, RUBBER, STEEL } from "./paints.ts";
import { CANVAS, GLASS, LAMP, pairOf, type TankModel, WOOD } from "./tank-parts.ts";

const SEAT = "#5b5138";
const LEATHER = "#3a2a1e";
const BRASS = "#a5813a";
const FLOOR = "#38351f";
const PANE = "#c4d8dc";

/** What the gun of a car stands on, from its ring up to where it tilts. */
function post(height: number, color: string): Solid[] {
  return [drum([0, -0.4, 0], 1.3, 0.8, color), drum([0, 0.4, 0], 0.45, height - 1.6, STEEL)];
}

/** A steering wheel, leaning towards whoever holds it. */
function steering(x: number, y: number, z: number): Solid[] {
  return [
    box([x - 1.7, y, z], [x + 1.7, y + 0.35, z + 0.35], STEEL),
    box([x - 1.7, y - 2, z - 0.8], [x + 1.7, y - 1.65, z - 0.45], STEEL),
    ...[x - 1.7, x + 1.35].map((from) => box([from, y - 2, z - 0.8], [from + 0.35, y + 0.35, z + 0.2], STEEL)),
    box([x - 0.2, y - 3, z - 3], [x + 0.2, y - 0.8, z - 0.2], STEEL),
  ];
}

/** The jeep: a box on wheels, with a heavy Browning between its seats. */
export const JEEP: TankModel = {
  gear: {
    tyres: ([-1, 1] as const).flatMap((side) => [-11, 11].map((z) => ({ side, x: 5.6, z }))),
    radius: 3.6,
    width: 2.3,
    paint: OLIVE,
  },
  hull: [
    ...mirrored(box([2.4, 3, -16], [3.6, 4.2, 16], OLIVE.dark)),
    ...[-11, 11].map((z) => box([-5.6, 3.2, z - 0.6], [5.6, 4.2, z + 0.6], STEEL)),
    box([-6.6, 4.2, -5], [6.6, 5, 15.6], FLOOR),
    // The bonnet, and its flat grille with the slots.
    ribs(
      [
        { z: -15.6, half: 4.6, y: [4.2, 9.2], cut: 0.5 },
        { z: -5, half: 5.2, y: [4.2, 9.8], cut: 0.5 },
      ],
      OLIVE.body,
    ),
    box([-5.2, 4, -16.2], [5.2, 9.4, -15.4], OLIVE.body),
    ...[-2.6, -1.4, -0.2, 1, 2.2].map((x) => box([x, 5, -16.3], [x + 0.55, 8.4, -16.1], GLASS)),
    ...mirrored(tube([4, 7.4], [-16.5, -15.4], 0.95, LAMP)),
    box([-7.2, 3.6, -17.4], [7.2, 4.8, -16.6], OLIVE.dark),
    // Flat fenders.
    ...mirrored(box([4.6, 7.8, -15.4], [8, 8.4, -6], OLIVE.body)),
    ...mirrored(box([7.4, 5.4, -6.6], [8, 8.4, -5.8], OLIVE.dark)),
    // Its sides are cut out where people get in.
    ...mirrored(box([6.6, 4.2, -5.6], [7.4, 9.8, -3.6], OLIVE.body)),
    ...mirrored(box([6.6, 4.2, -3.6], [7.4, 6, 4], OLIVE.body)),
    ...mirrored(box([6.6, 4.2, 4], [7.4, 9.6, 16], OLIVE.body)),
    ...mirrored(box([5.2, 7.6, 7.2], [8, 8.4, 15], OLIVE.dark)),
    box([-6.6, 4.2, 15.2], [6.6, 9.6, 16], OLIVE.body),
    // The frame of the windscreen, and the wipers on it.
    box([-6.4, 9.8, -6], [6.4, 10.6, -5.4], OLIVE.dark),
    box([-6.4, 15.6, -6], [6.4, 16.2, -5.4], OLIVE.dark),
    ...mirrored(box([5.8, 10.6, -6], [6.4, 15.6, -5.4], OLIVE.dark)),
    box([-0.25, 10.6, -6], [0.25, 15.6, -5.4], OLIVE.dark),
    ...mirrored(box([2.6, 12, -6.15], [2.85, 15.6, -6], STEEL)),
    ...steering(-4, 11, -2.6),
    ...mirrored(box([1.6, 5, -0.4], [6.2, 7.2, 3.6], SEAT)),
    ...mirrored(box([1.6, 7.2, 2.8], [6.2, 11, 3.8], SEAT)),
    // The spare wheel and the can at its back.
    tube([2.4, 8], [16, 18], 3.4, RUBBER),
    tube([2.4, 8], [17.9, 18.3], 1.7, OLIVE.body),
    box([-6, 5.2, 16], [-2.6, 9.6, 17.6], OLIVE.light),
    ...mirrored(sideStar([7.45, 7, 9.6], 2.2, PAPER_WHITE)),
    topStar([0, 9.75, -10.4], 2.4, PAPER_WHITE),
  ],
  turret: post(9.5, OLIVE.dark),
  gun: [
    box([-0.6, -1.4, -1], [0.6, -0.8, 1.4], OLIVE.dark),
    box([-0.75, -0.9, -2.6], [0.75, 0.8, 3.6], STEEL),
    tube([0, 0], [-6, -2.6], 0.6, "#4b4f52"),
    tube([0, 0], [-11, -6], 0.35, STEEL),
    ...mirrored(box([0.4, -0.6, 3.6], [0.8, 0.6, 5], WOOD)),
    box([-2.8, -1.3, -1.6], [-0.75, 0.6, 1], OLIVE.light),
    box([-0.9, 0.6, -0.6], [-0.4, 0.95, 0.6], BRASS),
    box([-0.12, 0.8, -2.4], [0.12, 1.4, -2.1], STEEL),
  ],
  machineGun: [],
  lamps: pairOf([4, 7.4, -16.5]),
  panes: mirrored(box([0.25, 10.6, -5.75], [5.8, 15.6, -5.65], PANE)),
};

/** The motorcycle: one behind the handlebar, and one behind the gun in the sidecar. */
export const SIDECAR: TankModel = {
  gear: {
    tyres: [
      { side: -1, x: 3.3, z: -8.4 },
      { side: -1, x: 3.3, z: 7.4 },
      { side: 1, x: 7.2, z: 4.6 },
    ],
    radius: 3.3,
    width: 1.4,
    paint: GREY,
  },
  hull: [
    // The fork, with the lamp and the handlebar on it.
    ...[-5.2, -3].map((x) =>
      ribs(
        [
          { z: -8.9, x, half: 0.3, y: [2.8, 3.8] },
          { z: -5, x, half: 0.3, y: [9.4, 10.4] },
        ],
        GREY.dark,
      ),
    ),
    tube([-4, 9], [-7.4, -5.6], 1.1, GREY.dark),
    tube([-4, 9], [-7.6, -7.4], 0.9, LAMP),
    box([-7.4, 10.2, -5.2], [-0.6, 10.8, -4.6], STEEL),
    ...[-7.4, -2.2].map((x) => box([x, 10.1, -5.1], [x + 1.6, 10.9, -3.4], RUBBER)),
    ...[-8.4, 7.4].map((z) => {
      return ribs(
        [
          { z: z - 3.4, x: -4, half: 1, y: [4.6, 5.2] },
          { z: z - 1.4, x: -4, half: 1, y: [6.9, 7.5] },
          { z: z + 1.4, x: -4, half: 1, y: [6.9, 7.5] },
          { z: z + 3.6, x: -4, half: 1, y: [4.4, 5] },
        ],
        GREY.body,
      );
    }),
    // The engine lies across, with a cylinder on each side.
    box([-5.2, 2, -3.6], [-2.8, 6.6, 3.4], GREY.dark),
    box([-7.4, 3.2, -2.6], [-0.8, 5.2, -0.4], STEEL),
    ...[-7, -6.2, -1.8, -1].map((x) => box([x, 2.9, -2.8], [x + 0.35, 5.5, -0.2], "#5a5e62")),
    tube([-2.4, 2.6], [-0.4, 11], 0.5, STEEL),
    ribs(
      [
        { z: -4.6, x: -4, half: 0.9, y: [7.4, 9.4], cut: 0.5 },
        { z: -2.4, x: -4, half: 1.6, y: [6.6, 9.8], cut: 0.8 },
        { z: 0.8, x: -4, half: 1.2, y: [6.6, 8.6], cut: 0.6 },
      ],
      GREY.body,
    ),
    box([-5.4, 7.6, 0.8], [-2.6, 8.8, 4], LEATHER),
    box([-5.4, 8, 6], [-2.6, 9.2, 10], LEATHER),
    box([-7.4, 4, 5.4], [-5.4, 7.6, 9.6], CANVAS),
    // The tub of the sidecar, open on top.
    ...[-3.4, 6].map((z) => box([-3, 2.8, z], [7.2, 3.5, z + 0.7], STEEL)),
    ribs(
      [
        { z: -11, x: 3.8, half: 1.4, y: [4.4, 6], cut: 0.6 },
        { z: -7, x: 3.8, half: 2.8, y: [3.4, 7.2], cut: 0.8 },
        { z: -1.4, x: 3.8, half: 3.1, y: [3.2, 7.6], cut: 0.8 },
      ],
      GREY.body,
    ),
    box([0.8, 3.2, -1.4], [6.8, 4, 9], GREY.dark),
    ...[0.7, 6.3].map((x) => box([x, 3.6, -1.4], [x + 0.6, 7.6, 9], GREY.body)),
    box([0.7, 3.6, 8.4], [6.9, 8.8, 9.2], GREY.body),
    box([1.4, 4, 3.4], [6.2, 5.4, 8.2], LEATHER),
    ribs(
      [
        { z: 1, x: 8, half: 1, y: [4.8, 5.4] },
        { z: 3.2, x: 8, half: 1, y: [6.9, 7.5] },
        { z: 6, x: 8, half: 1, y: [6.9, 7.5] },
        { z: 8.2, x: 8, half: 1, y: [4.8, 5.4] },
      ],
      GREY.body,
    ),
    // A spare wheel on the lid, and what the crew needs for the night.
    tube([3.8, 6.4], [9.2, 10.4], 2.7, RUBBER),
    tube([3.8, 6.4], [10.3, 10.6], 1.5, GREY.light),
    wheel([1, 9.6, 9], 1, 5.6, CANVAS),
    ...sideCross([6.95, 5.6, -0.2], 1.3),
  ],
  turret: post(3.5, GREY.dark),
  gun: [
    box([-0.5, -1.2, -0.8], [0.5, -0.6, 1.2], GREY.dark),
    box([-0.55, -0.7, -2], [0.55, 0.7, 3.4], STEEL),
    tube([0, 0], [-9.6, -2], 0.5, "#52565a"),
    tube([0, 0], [-11, -9.6], 0.65, STEEL),
    box([-0.5, -0.9, 3.4], [0.5, 0.5, 6.6], LEATHER),
    box([-0.3, -2.2, 1.6], [0.3, -0.7, 2.4], STEEL),
    drum([-1.6, -1.2, 0], 1.1, 1.8, GREY.dark),
    box([-0.1, 0.6, -8], [0.1, 1.3, -7.7], STEEL),
  ],
  machineGun: [],
  lamps: [[-4, 9, -7.6]],
};

/** Where its four barrels lie beside each other. */
const BARRELS = [-3.3, -1.1, 1.1, 3.3] as const;

/** The lorry: a wooden cab, and four Maxim guns on the bed behind it. */
export const LORRY: TankModel = {
  gear: {
    tyres: ([-1, 1] as const).flatMap((side) => [-17.6, 15].map((z) => ({ side, x: 7.2, z }))),
    radius: 4.2,
    width: 2.4,
    paint: GREEN,
  },
  hull: [
    ...mirrored(box([3, 4.4, -24], [4.4, 6, 26], GREEN.dark)),
    ...[-17.6, 15].map((z) => box([-7.2, 3.6, z - 0.7], [7.2, 4.8, z + 0.7], STEEL)),
    // The bonnet narrows to the radiator.
    ribs(
      [
        { z: -24.6, half: 3.4, y: [5.6, 11.6], cut: 1 },
        { z: -11, half: 5.2, y: [5.6, 13], cut: 1.2 },
      ],
      GREEN.body,
    ),
    box([-3.6, 5.4, -25.4], [3.6, 11.8, -24.4], GREEN.dark),
    box([-2.8, 6.2, -25.5], [2.8, 11, -25.3], GLASS),
    ...mirrored(tube([5.4, 10], [-23.4, -21.8], 1.3, GREEN.dark)),
    ...mirrored(tube([5.4, 10], [-23.6, -23.4], 1.1, LAMP)),
    box([-8.6, 4.6, -26], [8.6, 5.8, -25.4], GREEN.dark),
    // Bent fenders, and the steps under the doors.
    ...mirrored(
      ribs(
        [
          { z: -23.4, x: 8.2, half: 1.7, y: [6, 6.6] },
          { z: -20.4, x: 8.2, half: 1.7, y: [9.2, 9.8] },
          { z: -15, x: 8.2, half: 1.7, y: [9.2, 9.8] },
          { z: -11.4, x: 8.2, half: 1.7, y: [5.6, 6.2] },
          { z: -2, x: 8.2, half: 1.7, y: [5.2, 5.8] },
        ],
        GREEN.body,
      ),
    ),
    // An open cab: the driver is to be seen, and to be hit.
    box([-8, 6, -11], [8, 7, -1], FLOOR),
    box([-8, 7, -11.6], [8, 13, -10.6], GREEN.body),
    ...mirrored(box([7.4, 7, -10.6], [8, 11.6, -1.6], WOOD)),
    box([-8, 7, -1.6], [8, 15, -0.8], WOOD),
    ...mirrored(box([7.4, 13, -11.4], [8, 19, -10.8], GREEN.dark)),
    box([-8, 18.4, -11.4], [8, 19, -10.8], GREEN.dark),
    box([-0.3, 13, -11.4], [0.3, 18.4, -10.8], GREEN.dark),
    box([-7, 7, -4.6], [7, 9.4, -1.6], LEATHER),
    ...steering(-4, 13.6, -8.2),
    // The bed, with boards around it.
    box([-9.6, 9.6, 0], [9.6, 11.4, 26], WOOD),
    ...[1, 9, 17, 25].map((z) => box([-9.7, 9, z - 0.5], [9.7, 9.7, z + 0.5], GREEN.dark)),
    ...mirrored(box([9.2, 11.4, 0], [9.8, 14, 26], GREEN.body)),
    ...mirrored(box([9.7, 11.4, 6], [10, 14, 6.8], GREEN.dark)),
    ...mirrored(box([9.7, 11.4, 19], [10, 14, 19.8], GREEN.dark)),
    box([-9.2, 11.4, -0.2], [9.2, 14, 0.4], GREEN.body),
    box([-9.2, 11.4, 25.4], [9.2, 14, 26], GREEN.body),
    ...mirrored(box([5.6, 11.4, 20.4], [9, 13.6, 24.6], GREEN.light)),
    wheel([-8.4, 12.6, 3], 1.2, 7, CANVAS),
    ...mirrored(box([7.3, 4, 3], [9, 8.6, 9], GREEN.dark)),
    ...redSideStar([8.05, 9.4, -6], 1.5).flatMap(mirrored),
  ],
  turret: [
    drum([0, -0.2, 0], 3, 0.8, GREEN.dark),
    tiers(
      [
        { y: 0.6, half: 1.4, z: [-1.4, 1.4], cut: 0.6 },
        { y: 6, half: 0.8, z: [-0.8, 0.8], cut: 0.3 },
      ],
      GREEN.body,
    ),
  ],
  gun: [
    box([-4.6, -2, -1.4], [4.6, -1.2, 1.4], GREEN.dark),
    ...BARRELS.flatMap((x) => [
      box([x - 0.7, -1.2, -1.6], [x + 0.7, 0.9, 3.4], STEEL),
      tube([x, 0], [-8.6, -1.6], 0.85, GREEN.body),
      tube([x, 0], [-10, -8.6], 0.4, STEEL),
    ]),
    // The pipe that brings all of them water, and the frame that they are held by.
    box([-3.9, 0.9, -7.4], [3.9, 1.4, -6.8], STEEL),
    ...mirrored(box([4.2, -1.6, 0], [4.7, 0.6, 5], STEEL)),
    box([-4.7, 0, 4.6], [4.7, 0.6, 5.2], WOOD),
    box([-1.4, 3.2, -4], [1.4, 3.5, -3.8], STEEL),
    box([-0.15, 0.9, -4], [0.15, 3.2, -3.8], STEEL),
    ...BARRELS.map((x) => box([x - 0.5, -3.6, -0.8], [x + 0.5, -1.2, 0.8], BRASS)),
  ],
  machineGun: [],
  lamps: pairOf([5.4, 10, -23.6]),
  panes: mirrored(box([0.3, 13, -11.15], [7.4, 18.4, -11.05], PANE)),
};
