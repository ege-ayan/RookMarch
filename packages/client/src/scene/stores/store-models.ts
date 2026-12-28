import { StoreKind } from "@rookmarch/shared/night/stores";

import type { ModelBox } from "../solid/box-model.ts";
import { BLADES, CRATE, INVENTOR, MASON, QUARTERMASTER, TELEPHONE } from "./night-store-models.ts";

const WOOD = { light: "#8a6a40", dark: "#5d452a", old: "#6f5837" } as const;
const STEEL = { dark: "#33383c", light: "#6c757a" } as const;
const OLIVE = { light: "#5f6b3c", dark: "#464f2e" } as const;
const CLOTH = "#b9ab86";
const BRASS = "#c79a3e";
const RED = "#9c3227";
const GREEN = "#3d7a4b";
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

/** A stall with a striped awning, tins, a loaf and a pot on a small stove. */
const RATIONS: readonly ModelBox[] = [
  box([-10, 0, -2], [10, 8, 3], WOOD.old),
  box([-10.6, 8, -3], [10.6, 9, 3.6], WOOD.light),
  box([-10, 2, -2.3], [10, 6, -2], CLOTH),
  box([-1, 2.6, -2.5], [1, 5.4, -2.3], GREEN),
  box([-2.2, 3.4, -2.5], [2.2, 4.6, -2.3], GREEN),
  box([-10, 9, 2.6], [-9, 20, 3.4], WOOD.dark),
  box([9, 9, 2.6], [10, 20, 3.4], WOOD.dark),
  ...[-9, -5.4, -1.8, 1.8, 5.4].map((x, index) => box([x, 19, -4], [x + 3.6, 20, 4], index % 2 === 0 ? RED : CLOTH)),
  ...[-8, -6, -4].map((x) => box([x - 0.7, 9, -1], [x + 0.7, 11, 0.4], TIN)),
  ...[-7, -5].map((x) => box([x - 0.7, 11, -1], [x + 0.7, 13, 0.4], BRASS)),
  box([-1.8, 9, -1.4], [2.2, 10.6, 0.8], "#a8743a"),
  box([4.6, 9, -1.6], [8.6, 12, 1.6], STEEL.dark),
  box([5, 12, -1.2], [8.2, 13.2, 1.2], TIN),
];

/** A workbench with a vice, a grindstone and a board full of tools. */
const ARMOURER: readonly ModelBox[] = [
  box([-10, 0, -2], [-8.6, 8, 3], WOOD.dark),
  box([8.6, 0, -2], [10, 8, 3], WOOD.dark),
  box([-9, 2, -1.4], [9, 3, 2.6], WOOD.old),
  box([-10.6, 8, -2.8], [10.6, 9.4, 3.6], WOOD.light),
  box([-10, 9.4, 3], [10, 19, 3.6], WOOD.old),
  box([-9, 9.4, -2.4], [-6, 11, 0], STEEL.dark),
  box([-8.6, 11, -2.6], [-6.4, 12.2, -1.6], STEEL.light),
  box([-8.6, 11, -0.8], [-6.4, 12.2, 0.2], STEEL.light),
  box([5, 9.4, -1.6], [8, 10.4, 1.4], STEEL.dark),
  box([5.4, 10.4, -1.4], [7.6, 14, 1.2], "#8d8a80"),
  box([-3, 9.4, -1], [3.4, 10, 0.4], STEEL.dark),
  box([3.4, 9.5, -0.6], [6, 9.9, 0], STEEL.light),
  ...[-7, -4, -1, 2, 5].flatMap((x, index) => [
    box([x, 12.4, 2.5], [x + 0.6, 15, 3], WOOD.dark),
    box([x - 0.8, 15, 2.4], [x + 1.4, 16.2 + (index % 2), 3], index % 2 === 0 ? STEEL.light : RED),
  ]),
  box([-8, 3, -1], [-3, 6, 2], OLIVE.dark),
];

export const STORE_MODELS: Readonly<Record<StoreKind, readonly ModelBox[]>> = {
  [StoreKind.ammunition]: AMMUNITION,
  [StoreKind.guns]: GUNS,
  [StoreKind.rations]: RATIONS,
  [StoreKind.armourer]: ARMOURER,
  [StoreKind.quartermaster]: QUARTERMASTER,
  [StoreKind.blades]: BLADES,
  [StoreKind.inventor]: INVENTOR,
  [StoreKind.crate]: CRATE,
  [StoreKind.telephone]: TELEPHONE,
  [StoreKind.mason]: MASON,
};
