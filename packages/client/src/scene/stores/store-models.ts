import { StoreKind } from "@rookmarch/shared/night/stores";

import type { ModelBox } from "../solid/box-model.ts";
import { BLADES, CRATE, INVENTOR, MASON, QUARTERMASTER, TELEPHONE } from "./night-store-models.ts";

const WOOD = { light: "#8a6a40", dark: "#5d452a", old: "#6f5837" } as const;
const STEEL = { dark: "#33383c", light: "#6c757a" } as const;
const OLIVE = { light: "#5f6b3c", dark: "#464f2e" } as const;
const CLOTH = "#b9ab86";
const BRASS = "#c79a3e";
const RED = "#9c3227";
const TIN = "#a9b0ae";

/** The size of a voxel of these, in metres. They stand on the ground at 0 and their front looks to -z. */
export const STORE_VOXEL_METRES = 0.1;

type Corner = readonly [number, number, number];

function box(from: Corner, to: Corner, color: string): ModelBox {
  return { from, to, color };
}

/** An open crate with a second one beneath it, and belts and magazines that hang out. */
const AMMUNITION: readonly ModelBox[] = [
  box([-8, 0, -4], [8, 5, 4], OLIVE.dark),
  box([-8.2, 1.6, -4.2], [8.2, 2.4, 4.2], WOOD.dark),
  box([-7, 5, -3.6], [7, 9, 3.6], OLIVE.light),
  box([-7.2, 5.6, -3.8], [7.2, 6.4, 3.8], OLIVE.dark),
  box([-6.4, 9, -3], [6.4, 9.3, 3], STEEL.dark),
  // The lid leans against the back.
  box([-7, 9, 3.4], [7, 14.5, 4.2], OLIVE.light),
  box([-5.5, 11, 3.1], [5.5, 12.4, 3.4], CLOTH),
  ...[-5, -3, -1, 1, 3, 5].map((x) => box([x - 0.6, 9.3, -2], [x + 0.6, 10.8, 1], x % 3 === 0 ? BRASS : STEEL.light)),
  ...[0, 1, 2, 3, 4].map((step) =>
    box([-6.4 + step * 0.9, 8.4 - step, -4.3], [-5.6 + step * 0.9, 9 - step, -3.6], BRASS),
  ),
];

/** A rack with a roof, in which rifles stand. */
const GUNS: readonly ModelBox[] = [
  box([-11, 0, 1], [-10, 19, 3], WOOD.dark),
  box([10, 0, 1], [11, 19, 3], WOOD.dark),
  box([-11, 1, 0], [11, 2.4, 4], WOOD.old),
  box([-11, 12, 1.6], [11, 13, 3], WOOD.old),
  box([-12, 19, -3], [12, 20, 4.4], WOOD.light),
  box([-10, 2.4, 3], [10, 19, 3.6], WOOD.old),
  ...[-8, -5, -2, 1, 4, 7].flatMap((x, index) => {
    const height = index % 2 === 0 ? 11 : 9;
    return [
      box([x - 0.5, 2.4, 0.4], [x + 0.6, 6.4, 2.2], index % 3 === 1 ? WOOD.dark : WOOD.light),
      box([x - 0.4, 6.4, 0.8], [x + 0.4, 6.4 + height * 0.45, 1.8], WOOD.light),
      box([x - 0.25, 6.4 + height * 0.45, 1], [x + 0.25, 6.4 + height, 1.5], STEEL.dark),
    ];
  }),
  box([-3, 15, 2.4], [3, 17.6, 3], CLOTH),
];

const MARBLE = "#cfc6b4";
const MAHOGANY = { light: "#7a3f28", dark: "#4d2619" } as const;
const BOTTLES = ["#3f7a4a", "#b8862f", "#8c2f2a", "#d9d2b0", "#2f5a6b", "#6b3d7a"] as const;

/** A bar with a mirror behind the bottles, and a shaker on the marble. */
const DRINKS: readonly ModelBox[] = [
  box([-11, 0, -3], [11, 8.6, 1], MAHOGANY.dark),
  box([-11.8, 8.6, -4], [11.8, 9.6, 1.6], MARBLE),
  ...[-7.4, 0, 7.4].map((x) => box([x - 2.6, 1.6, -3.4], [x + 2.6, 7.4, -3], MAHOGANY.light)),
  // A rail for tired feet.
  box([-11, 1.4, -5], [11, 2, -4.4], BRASS),
  box([-11, 0, 3], [11, 22, 4.4], MAHOGANY.dark),
  box([-9.6, 10.6, 2.7], [9.6, 20.6, 3], "#8fa3a6"),
  box([-12, 22, 2], [12, 23.4, 5], MAHOGANY.light),
  box([-3.4, 23.4, 2.6], [3.4, 25, 4], BRASS),
  ...[10.4, 15.6].flatMap((y, shelf) => [
    box([-10, y - 0.6, 1.4], [10, y, 3], MAHOGANY.light),
    ...[-8.6, -6.4, -4, -1.6, 0.8, 3.2, 5.8, 8.2].flatMap((x, index) => {
      const color = BOTTLES[(index * 5 + shelf * 2) % BOTTLES.length] ?? BRASS;
      return [
        box([x - 0.7, y, 1.6], [x + 0.7, y + 2.6 + (index % 3) * 0.4, 2.7], color),
        box([x - 0.3, y + 2.6 + (index % 3) * 0.4, 1.9], [x + 0.3, y + 4, 2.4], color),
      ];
    }),
  ]),
  box([-6, 9.6, -2.4], [-4.4, 12.4, -0.8], TIN),
  box([-5.8, 12.4, -2.2], [-4.6, 13.4, -1], STEEL.light),
  ...[1, 3.4, 5.8].flatMap((x, index) => [
    box([x - 0.2, 9.6, -2], [x + 0.2, 10.8, -1.6], TIN),
    box([x - 0.7, 10.8, -2.5], [x + 0.7, 11.8, -1.1], [RED, "#e3a63c", "#dfe7d6"][index] ?? RED),
  ]),
];

/** A shoeshine machine for guests of rank: two large brushes, a brass coin box, and a pair of boots that nobody fetched. */
const POLISHER: readonly ModelBox[] = [
  box([-9, 0, -4], [9, 2, 5], MAHOGANY.dark),
  box([-8, 2, 0], [8, 19, 5], MAHOGANY.light),
  box([-9, 19, -1], [9, 20.6, 5.6], BRASS),
  box([-6.4, 14, -0.4], [6.4, 18, 0], "#26303a"),
  // Its name is in small lamps.
  ...[-5, -3, -1, 1, 3, 5].map((x) => box([x - 0.5, 15.5, -0.8], [x + 0.5, 16.5, -0.3], "#ffd98a")),
  // The brushes, over the rest on which a foot goes, or a barrel.
  ...[-4.4, 4.4].flatMap((x) => [
    box([x - 3, 6, -4.4], [x + 3, 12, 0], "#3a2a22"),
    box([x - 2.2, 5.2, -3.6], [x + 2.2, 12.8, -0.8], "#54392a"),
    box([x - 3.6, 8.4, -2.8], [x + 3.6, 9.6, -1.6], STEEL.light),
  ]),
  box([-1, 2, -5.6], [1, 5.6, -1], STEEL.dark),
  box([-1.8, 5.6, -6], [1.8, 6.4, 0], BRASS),
  box([8, 8, -1], [10.4, 13, 3], BRASS),
  box([8.8, 11.2, -1.3], [9.6, 11.8, -0.9], STEEL.dark),
  box([10.4, 9.6, 0.4], [12, 10.4, 1.2], STEEL.light),
  box([11.4, 9.6, -2], [12, 10.4, 1.2], RED),
  ...[-8, -5.4].flatMap((x) => [
    box([x, 2, -3.6], [x + 1.8, 3.2, -0.2], "#15130f"),
    box([x, 3.2, -1.8], [x + 1.8, 7, -0.2], "#1d1a15"),
  ]),
];

export const STORE_MODELS: Readonly<Record<StoreKind, readonly ModelBox[]>> = {
  [StoreKind.ammunition]: AMMUNITION,
  [StoreKind.guns]: GUNS,
  [StoreKind.bar]: DRINKS,
  [StoreKind.polisher]: POLISHER,
  [StoreKind.quartermaster]: QUARTERMASTER,
  [StoreKind.blades]: BLADES,
  [StoreKind.inventor]: INVENTOR,
  [StoreKind.crate]: CRATE,
  [StoreKind.telephone]: TELEPHONE,
  [StoreKind.mason]: MASON,
};
