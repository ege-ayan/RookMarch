import type { ModelBox } from "../solid/box-model.ts";

/** Stores for whoever has saved up. Measured as those in store-models.ts: voxels of 10 cm, with their front to -z. */

const WOOD = { light: "#8a6a40", dark: "#5d452a", old: "#6f5837" } as const;
const STEEL = { dark: "#33383c", light: "#6c757a", bright: "#a9b2b5" } as const;
const OLIVE = { light: "#5f6b3c", dark: "#464f2e" } as const;
const CLOTH = "#b9ab86";
const BRASS = "#c79a3e";
const RED = "#9c3227";
const COPPER = "#a8673c";
const BRICK = "#8a4a38";

type Corner = readonly [number, number, number];

function box(from: Corner, to: Corner, color: string): ModelBox {
  return { from, to, color };
}

/** A tent over a heavy gun on its tripod, with a second rack behind it. */
export const QUARTERMASTER: readonly ModelBox[] = [
  box([-13, 0, 3], [-12, 22, 4], WOOD.dark),
  box([12, 0, 3], [13, 22, 4], WOOD.dark),
  box([-13, 0, -7], [-12, 18, -6], WOOD.dark),
  box([12, 0, -7], [13, 18, -6], WOOD.dark),
  box([-14, 21, 0], [14, 22, 5], OLIVE.dark),
  box([-14, 19.6, -4], [14, 20.6, 1], OLIVE.light),
  box([-14, 18, -8], [14, 19, -3], OLIVE.dark),
  box([-13, 2, 3.4], [13, 21, 3.8], OLIVE.light),
  box([-11, 0, -3], [11, 7, 1], WOOD.old),
  box([-11.6, 7, -4], [11.6, 8, 2], WOOD.light),
  // The gun on the counter.
  box([-8, 8, -1.6], [-6.6, 11, -0.4], STEEL.dark),
  box([-9.4, 11, -1.8], [-3, 13, -0.2], STEEL.dark),
  box([-3, 11.6, -1.5], [6, 12.4, -0.5], STEEL.light),
  box([6, 11.4, -1.7], [7.4, 12.6, -0.3], STEEL.dark),
  box([-7, 9.4, -2.8], [-4.6, 11.6, -1.8], OLIVE.dark),
  box([8, 8, -2], [10.6, 11, 0.6], OLIVE.dark),
  ...[-8, -4, 0, 4, 8].flatMap((x) => [
    box([x - 0.5, 8, 2.6], [x + 0.6, 12, 3.4], WOOD.dark),
    box([x - 0.3, 12, 2.7], [x + 0.3, 18, 3.3], STEEL.dark),
  ]),
  box([-3, 2, -3.4], [3, 5.6, -3], BRASS),
  box([-1.4, 2.8, -3.6], [1.4, 4.8, -3.3], OLIVE.dark),
];

/** A chopping block with an axe in it, a grindstone, and a wall of things with edges. */
export const BLADES: readonly ModelBox[] = [
  box([-10, 0, 3], [-9, 19, 4], WOOD.dark),
  box([9, 0, 3], [10, 19, 4], WOOD.dark),
  box([-10, 6, 3.2], [10, 18, 3.8], WOOD.old),
  box([-10.6, 18, 0], [10.6, 19, 4.6], WOOD.light),
  // The block and the axe.
  box([-8, 0, -4], [-3, 6, 1], WOOD.light),
  box([-7.6, 6, -3.6], [-3.4, 6.3, 0.6], "#b08a58"),
  box([-6, 6, -2.4], [-5, 9, -0.2], STEEL.bright),
  box([-5.6, 8, -8], [-4.8, 9, -0.6], WOOD.dark),
  // The grindstone in its trough.
  box([2, 0, -4], [8, 3, 1], WOOD.dark),
  box([4, 2, -4.6], [6, 10, 1.6], "#8c897c"),
  box([4.2, 1.6, -3], [5.8, 10.6, 0], "#8c897c"),
  box([6, 5.4, -2], [8.4, 6.2, -1.2], STEEL.dark),
  // Scythe, sabres, a hammer and a fork on the wall.
  box([-8.6, 7, 2.6], [-8, 17, 3.2], WOOD.light),
  box([-8.6, 16, 2.4], [-3, 17, 3], STEEL.bright),
  box([-1.6, 8, 2.6], [-1, 16.4, 3.1], STEEL.bright),
  box([-2.2, 8.6, 2.5], [-0.4, 9.2, 3.2], BRASS),
  box([0.8, 8, 2.6], [1.4, 16.4, 3.1], STEEL.bright),
  box([0.2, 8.6, 2.5], [2, 9.2, 3.2], BRASS),
  box([4, 8, 2.6], [4.6, 16, 3.1], WOOD.light),
  box([3, 14.6, 2.3], [5.6, 16.6, 3.3], STEEL.dark),
  box([7.4, 7.4, 2.6], [8, 14, 3.1], WOOD.light),
  ...[6.6, 7.4, 8.2].map((x) => box([x, 14, 2.6], [x + 0.5, 17, 3], STEEL.bright)),
];

/** A cupboard full of wires and a bulb that knows better, with half a bicycle on its roof. */
export const INVENTOR: readonly ModelBox[] = [
  box([-11, 0, -2], [11, 7.6, 4], WOOD.dark),
  box([-11.6, 7.6, -3.4], [11.6, 8.8, 4.4], COPPER),
  box([-11, 8.8, 2.8], [11, 21, 4], "#3a4c57"),
  box([-11.4, 20.6, 0], [11.4, 21.8, 4.4], COPPER),
  // Dials and a row of tubes.
  ...[-8, -4.6].map((x) => box([x - 1.3, 15, 2.4], [x + 1.3, 17.6, 2.9], CLOTH)),
  ...[-8.4, -5].map((x) => box([x + 0.3, 16, 2.2], [x + 0.6, 17.4, 2.5], RED)),
  ...[-2, 0, 2].map((x) => box([x - 0.6, 14.4, 2], [x + 0.6, 18, 2.9], "#9fdcff")),
  box([-3, 13.8, 2], [3, 14.4, 2.9], BRASS),
  // A coil on the left and a funnel on the right.
  ...[8.8, 10, 11.2, 12.4, 13.6].map((y) => box([-10, y, -1.8], [-6, y + 0.7, 1.6], COPPER)),
  box([-8.6, 8.8, -0.6], [-7.4, 15.6, 0.6], STEEL.dark),
  box([-9, 15.6, -1], [-7, 17.4, 1], "#9fdcff"),
  box([4.4, 8.8, -1.4], [9.6, 12, 1.8], STEEL.light),
  box([5.4, 12, -0.8], [8.6, 14, 1.2], BRASS),
  box([4.6, 14, -1.6], [9.4, 15.4, 2], BRASS),
  // Half a gun that is not finished yet.
  box([-4, 8.8, -2.4], [2.4, 10, -1.2], STEEL.dark),
  box([2.4, 9, -2.2], [4, 9.8, -1.4], "#9fdcff"),
  // The bicycle.
  box([-2, 21.8, 1], [6, 22.6, 1.8], RED),
  ...[-4.6, 4.6].flatMap((x) => [
    box([x - 0.6, 21.8, 0.8], [x + 3.6, 22.4, 1.6], STEEL.dark),
    box([x - 0.6, 25.2, 0.8], [x + 3.6, 25.8, 1.6], STEEL.dark),
    box([x - 0.8, 22.4, 0.8], [x - 0.2, 25.2, 1.6], STEEL.dark),
    box([x + 3.2, 22.4, 0.8], [x + 3.8, 25.2, 1.6], STEEL.dark),
  ]),
  box([-7, 2, -2.4], [7, 5.6, -2], BRASS),
];

/** A box as long as a coffin, with a question mark on it. */
export const CRATE: readonly ModelBox[] = [
  box([-10, 0, -4], [10, 8, 4], WOOD.light),
  ...[-10.3, -3.6, 2.6, 9.3].map((x) => box([x, -0.1, -4.3], [x + 1, 8.2, 4.3], WOOD.dark)),
  box([-10.4, 6.6, -4.4], [10.4, 7.8, 4.4], WOOD.dark),
  box([-10.6, 8, -4.6], [10.6, 9.4, 4.6], WOOD.old),
  box([-10.4, 9.4, -1], [10.4, 10, 1], STEEL.dark),
  // The question.
  box([-1.2, 5, -4.5], [1.6, 5.8, -4.2], "#ffd94a"),
  box([0.8, 3.4, -4.5], [1.6, 5.2, -4.2], "#ffd94a"),
  box([-0.3, 2.6, -4.5], [1.6, 3.5, -4.2], "#ffd94a"),
  box([-0.3, 1.8, -4.5], [0.5, 2.7, -4.2], "#ffd94a"),
  box([-0.3, 0.6, -4.5], [0.5, 1.3, -4.2], "#ffd94a"),
  // Light comes out between its boards.
  box([-9.4, 7.9, -4.2], [9.4, 8.1, 4.2], "#ffe9a0"),
  box([-8, 2, -4.4], [-5, 5, -4.1], "#a8743a"),
  box([5, 2, -4.4], [8, 5, -4.1], "#a8743a"),
];

/** A field telephone on a post, with a wire that leads somewhere. */
export const TELEPHONE: readonly ModelBox[] = [
  box([-6, 0, 1], [6, 1, 4], WOOD.dark),
  box([-5, 1, 2], [-4, 24, 3], WOOD.dark),
  box([4, 1, 2], [5, 19, 3], WOOD.dark),
  box([-8, 21, 2.2], [-1, 22, 2.8], WOOD.old),
  ...[-7.4, -5.8, -2.4].map((x) => box([x, 22, 2.2], [x + 0.8, 23.4, 2.8], "#d8e2e4")),
  box([-5, 7, 1.4], [5, 18, 3.4], OLIVE.dark),
  box([-6, 18, -2.4], [6, 19, 4], WOOD.light),
  box([-3.6, 9, 0], [3.6, 16, 1.6], OLIVE.light),
  box([-2.4, 13, -0.6], [2.4, 15, 0.1], STEEL.dark),
  box([-3.4, 14.4, -1.6], [-1.8, 16, 0], STEEL.dark),
  box([1.8, 14.4, -1.6], [3.4, 16, 0], STEEL.dark),
  box([-3.4, 15.4, -1.4], [3.4, 16.2, -0.4], STEEL.dark),
  box([-1.4, 9.8, -0.4], [1.4, 12.4, 0.2], CLOTH),
  box([3.6, 11, 0.4], [5.4, 11.8, 1.2], STEEL.light),
  box([-4.4, 1, -1.4], [-2, 9, 1.4], "#26261f"),
  // A map of everything that can be hit from there.
  box([5.4, 6, 1.6], [12, 15, 2.2], WOOD.old),
  box([6, 6.6, 1.3], [11.4, 14.4, 1.7], "#d8cba4"),
  box([7, 7.6, 1.1], [8.4, 9, 1.4], RED),
  box([9.4, 10, 1.1], [10.8, 11.4, 1.4], RED),
  box([7.2, 12, 1.1], [8, 12.8, 1.4], RED),
];

/** Bricks, a tub of mortar and a barrow. */
export const MASON: readonly ModelBox[] = [
  ...[0, 1, 2, 3].flatMap((row) =>
    Array.from({ length: 5 - row }, (_, index) => {
      const x = -11 + index * 2.2 + row * 1.1;
      return box([x, row * 1.6, 0], [x + 2, row * 1.6 + 1.5, 3.4], (index + row) % 2 === 0 ? BRICK : "#9c5a44");
    }),
  ),
  box([1, 0, -1], [6, 3.4, 3.4], WOOD.dark),
  box([1.4, 3.2, -0.6], [5.6, 3.5, 3], "#a09c8e"),
  box([3, 3, 0.4], [3.6, 9, 1], WOOD.light),
  // The barrow with sandbags.
  box([7.6, 3, -4], [13, 6, 2], RED),
  box([8, 0, -5], [12.6, 3, -3.6], STEEL.dark),
  box([7.6, 4, 2], [8.4, 5, 6], WOOD.light),
  box([12.2, 4, 2], [13, 5, 6], WOOD.light),
  box([8, 6, -3.4], [12.6, 7.6, -0.6], "#b9a878"),
  box([8, 6, -0.4], [12.6, 7.4, 1.8], "#a8976a"),
  box([8.6, 7.6, -2.6], [12, 9, 0.6], "#b9a878"),
  // A ladder and a plumb line on a frame.
  box([-10.6, 0, 3.6], [-9.8, 20, 4.4], WOOD.light),
  box([-6.6, 0, 3.6], [-5.8, 20, 4.4], WOOD.light),
  ...[3, 7, 11, 15, 18].map((y) => box([-10, y, 3.7], [-6.4, y + 0.7, 4.3], WOOD.light)),
  box([-3.4, 9, -0.6], [0.4, 13, 0.2], CLOTH),
  box([-1.8, 0, 0], [-1, 9, 0.6], WOOD.dark),
];
