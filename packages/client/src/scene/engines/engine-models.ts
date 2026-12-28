import { EngineKind } from "@rookmarch/shared/night/engines";

import type { ModelBox } from "../solid/box-model.ts";

/** The machines of a night. In voxels of 10 cm from the ground beneath their middle, with their front to -z. */

const WOOD = { light: "#8a6a40", dark: "#5d452a", old: "#6f5837" } as const;
const IRON = { dark: "#33383c", light: "#6c757a", black: "#22252a", rust: "#7c4a2c" } as const;
const BRASS = "#c79a3e";
const COPPER = "#a8673c";
const RED = "#9c3227";
const GREEN = "#43584a";
const STONE = { light: "#8c897c", dark: "#6d6a5e" } as const;
const CLOTH = "#d8cba4";
const HAZARD = "#c9b83f";

type Corner = readonly [number, number, number];

function box(from: Corner, to: Corner, color: string): ModelBox {
  return { from, to, color };
}

/** On a post, with a lever that everybody wants to pull. */
function switchPost(cover: string): ModelBox[] {
  return [
    box([-1, 0, -0.4], [1, 9, 1.2], WOOD.dark),
    box([-3.4, 8, -1.4], [3.4, 15, 1], cover),
    box([-3.8, 15, -2], [3.8, 15.8, 1.6], IRON.dark),
    box([-2.6, 9, -1.8], [-0.6, 14, -1.3], IRON.black),
    box([-2, 11, -3.8], [-1.2, 12, -1.6], IRON.light),
    box([-2.4, 10.8, -5], [-0.8, 12.4, -3.6], RED),
    box([0.8, 11.6, -1.9], [2.6, 13.4, -1.3], CLOTH),
    box([0.4, 9, -1.7], [3, 10.4, -1.3], HAZARD),
    box([2.2, 0, 0.2], [2.8, 8, 0.8], IRON.black),
  ];
}

const GENERATOR: readonly ModelBox[] = [
  box([-13, 0, -5], [13, 1.6, 6], WOOD.dark),
  box([-12, 1.6, -4], [2, 11, 5], GREEN),
  box([-11, 11, -3], [1, 12.6, 4], IRON.dark),
  ...[-10, -7.6, -5.2, -2.8, -0.4].map((x) => box([x, 3, -4.5], [x + 1.4, 9.4, -3.8], IRON.black)),
  box([2, 3, -3], [5, 9, 4], IRON.light),
  box([5, 2, -4], [12, 11.6, 5], COPPER),
  ...[5.6, 7.4, 9.2, 11].map((x) => box([x, 1.8, -4.3], [x + 0.8, 11.9, 5.3], IRON.dark)),
  box([-10, 12.6, 1], [-8, 22, 3], IRON.rust),
  box([-10.4, 21, 0.6], [-7.6, 22.4, 3.4], IRON.black),
  // The switchboard with its large lever.
  box([13, 0, -1], [14, 19, 5], WOOD.dark),
  box([12.6, 8, -2], [18, 19, 0], IRON.dark),
  box([13.4, 14, -2.6], [15.4, 17, -1.9], CLOTH),
  box([16, 9.6, -4.6], [17, 11, -1.9], IRON.light),
  box([15.6, 9, -6], [17.4, 11.6, -4.6], RED),
];

const BELL: readonly ModelBox[] = [
  box([-7, 0, -2], [-5.4, 24, 0], WOOD.dark),
  box([5.4, 0, -2], [7, 24, 0], WOOD.dark),
  box([-9, 0, -4], [-4, 1.4, 2], STONE.dark),
  box([4, 0, -4], [9, 1.4, 2], STONE.dark),
  box([-8.4, 23, -2.4], [8.4, 25, 0.4], WOOD.old),
  box([-7, 25, -4], [7, 26, 2], IRON.rust),
  box([-5, 26, -3], [5, 27, 1], IRON.rust),
  box([-2.6, 17.4, -3.4], [2.6, 22, 1.4], BRASS),
  box([-3.6, 15.4, -4.4], [3.6, 17.6, 2.4], BRASS),
  box([-0.8, 22, -1.6], [0.8, 23, -0.4], IRON.black),
  box([-0.7, 13.4, -1.6], [0.7, 15.6, -0.4], IRON.black),
  box([-0.3, 4, -1.3], [0.3, 13.6, -0.7], "#b9a878"),
  box([-0.7, 3, -1.7], [0.7, 4.6, -0.3], "#b9a878"),
];

const WELL: readonly ModelBox[] = [
  box([-7, 0, -5], [7, 7, -3], STONE.light),
  box([-7, 0, 5], [7, 7, 7], STONE.light),
  box([-8, 0, -4], [-6, 7, 6], STONE.dark),
  box([6, 0, -4], [8, 7, 6], STONE.dark),
  box([-7.6, 7, -5.6], [7.6, 8, -2.8], STONE.dark),
  box([-7.6, 7, 4.8], [7.6, 8, 7.6], STONE.dark),
  box([-6, 3, -3], [6, 5, 5], "#2f6f86"),
  box([-8, 7, 0.4], [-7, 21, 1.6], WOOD.dark),
  box([7, 7, 0.4], [8, 21, 1.6], WOOD.dark),
  box([-7, 15, 0.4], [7, 16.6, 1.6], WOOD.old),
  box([8, 15.4, 0.6], [10, 16.2, 1.4], IRON.dark),
  box([9.4, 13, 0.6], [10, 16.2, 1.4], IRON.dark),
  box([-0.3, 11, 0.8], [0.3, 15, 1.4], "#b9a878"),
  box([-1.8, 8, -0.6], [1.8, 11, 2.8], WOOD.light),
  box([-10, 20.6, -5], [10, 21.6, 1], IRON.rust),
  box([-10, 22, -2.6], [10, 23, 4.6], IRON.rust),
  box([-10, 20.6, 1], [10, 21.6, 7], IRON.rust),
];

/** Its head is drawn by itself, as that turns. */
const GUNNER: readonly ModelBox[] = [
  box([-5, 0, -5], [5, 2, 5], WOOD.dark),
  box([-3.6, 2, -3.6], [3.6, 12, 3.6], "#5a4632"),
  box([-4, 11, -4], [4, 13, 4], BRASS),
  box([-2.6, 4, -4], [2.6, 10, -3.5], CLOTH),
  box([-0.3, 6.6, -4.3], [0.3, 9.4, -3.9], IRON.black),
  box([-0.3, 6.4, -4.3], [2, 7, -3.9], IRON.black),
  box([3.6, 6, -0.6], [6, 7.2, 0.6], IRON.light),
  box([5.4, 6, -0.6], [6.4, 9.6, 0.6], IRON.light),
];
export const GUNNER_HEAD: readonly ModelBox[] = [
  box([-3, 0, -3], [3, 6, 3], BRASS),
  box([-2.4, 6, -2.4], [2.4, 10, 2.4], "#c9a36a"),
  box([-1.7, 7.6, -2.7], [-0.5, 8.8, -2.3], "#ffffff"),
  box([0.5, 7.6, -2.7], [1.7, 8.8, -2.3], "#ffffff"),
  box([-1.8, 6.6, -2.7], [1.8, 7, -2.3], "#3a2416"),
  box([-2.8, 10, -2.8], [2.8, 11, 2.8], RED),
  box([-1.6, 11, -1.6], [1.6, 13, 1.6], RED),
  box([-5, 1, -2], [-3, 4.6, 2], IRON.dark),
  box([-4.6, 2, -14], [-3.4, 3.4, -2], IRON.light),
  box([3, 1, -2], [5, 4.6, 2], IRON.dark),
  box([3.4, 2, -14], [4.6, 3.4, -2], IRON.light),
];

const ORGAN: readonly ModelBox[] = [
  box([-12, 2, -4], [12, 9, 5], "#7a2b2b"),
  box([-12.6, 9, -5], [12.6, 10.4, 5.6], BRASS),
  box([-11, 10.4, 0], [11, 24, 5], "#2f5f6a"),
  box([-12.6, 23.4, -2], [12.6, 25, 5.6], BRASS),
  ...[-9.6, -7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2].map((x, index) =>
    box([x, 11, -1.4], [x + 1.8, 17 + Math.abs(3.5 - index) * 1.6, 0.4], BRASS),
  ),
  box([-11, 3, -4.5], [-4, 8, -3.9], CLOTH),
  box([4, 3, -4.5], [11, 8, -3.9], CLOTH),
  box([-3, 3, -4.6], [3, 8, -3.9], "#2f5f6a"),
  box([-14.6, 5.4, -0.6], [-12, 6.4, 0.6], IRON.light),
  box([-14.6, 5.4, -0.6], [-13.8, 9, 0.6], IRON.light),
  box([-10, 0, -4.6], [-7, 3.4, -3], IRON.dark),
  box([7, 0, -4.6], [10, 3.4, -3], IRON.dark),
  box([-10, 0, 3.6], [-7, 3.4, 5.2], IRON.dark),
  box([7, 0, 3.6], [10, 3.4, 5.2], IRON.dark),
  // Two little figures that keep time.
  box([-3.6, 18, -2], [-1.6, 22, 0], RED),
  box([-3.2, 22, -1.7], [-2, 23.2, -0.4], "#c9a36a"),
  box([1.6, 18, -2], [3.6, 22, 0], "#3e5f7a"),
  box([2, 22, -1.7], [3.2, 23.2, -0.4], "#c9a36a"),
];

const CANNON: readonly ModelBox[] = [
  ...[-6, 4.6].flatMap((x) => [
    box([x, 1, -4.6], [x + 1.4, 9, 3.4], WOOD.dark),
    box([x, 0, -2.6], [x + 1.4, 10, 1.4], WOOD.dark),
    box([x - 0.2, 3.8, -1.8], [x + 1.6, 6.2, 0.6], IRON.dark),
  ]),
  box([-4.6, 4, -1.4], [4.6, 5.6, 0.2], IRON.black),
  box([-3.4, 3, -3], [-2, 8, 12], WOOD.old),
  box([2, 3, -3], [3.4, 8, 12], WOOD.old),
  box([-3.4, 1, 10], [3.4, 4, 14], WOOD.old),
  box([-2.4, 7, -6], [2.4, 12, 6], BRASS),
  box([-1.9, 7.6, -16], [1.9, 11.4, -6], BRASS),
  box([-2.6, 7, -17.4], [2.6, 12, -15.6], BRASS),
  box([-1.2, 8.4, -17.6], [1.2, 10.6, -17.2], "#14150f"),
  box([-1.6, 8, 6], [1.6, 11, 8], BRASS),
  ...[8, 10.4, 12.8].map((x) => box([x, 0, 4], [x + 2, 2, 6], IRON.black)),
  ...[9.2, 11.6].map((x) => box([x, 2, 4], [x + 2, 4, 6], IRON.black)),
];

const CART: readonly ModelBox[] = [
  ...[-9, -5, -1, 3, 7].map((z) => box([-7, 0, z], [7, 0.8, z + 2], WOOD.dark)),
  box([-5, 0.8, -11], [-4, 1.8, 11], IRON.light),
  box([4, 0.8, -11], [5, 1.8, 11], IRON.light),
  ...[-5, 3].flatMap((z) => [
    box([-5.4, 1.4, z], [-3.8, 4.4, z + 3], IRON.dark),
    box([3.8, 1.4, z], [5.4, 4.4, z + 3], IRON.dark),
  ]),
  box([-5.6, 4, -7], [5.6, 5.4, 8], IRON.rust),
  box([-6, 5.4, -7.4], [6, 12, -6.2], IRON.rust),
  box([-6, 5.4, 7.2], [6, 12, 8.4], IRON.rust),
  box([-6.4, 5.4, -7], [-5.2, 12, 8], IRON.dark),
  box([5.2, 5.4, -7], [6.4, 12, 8], IRON.dark),
  box([-3, 5.4, 2], [3, 8, 6], "#7b5a36"),
  box([8, 0, -2], [9, 13, -1], WOOD.dark),
  box([7.4, 11, -3], [9.6, 14, -0.4], BRASS),
];

export const ENGINE_MODELS: Readonly<Record<EngineKind, readonly ModelBox[]>> = {
  [EngineKind.generator]: GENERATOR,
  [EngineKind.fence]: switchPost("#3a4c57"),
  [EngineKind.saw]: switchPost("#6b4a30"),
  [EngineKind.burner]: switchPost(RED),
  [EngineKind.bell]: BELL,
  [EngineKind.well]: WELL,
  [EngineKind.gunner]: GUNNER,
  [EngineKind.organ]: ORGAN,
  [EngineKind.cannon]: CANNON,
  [EngineKind.cart]: CART,
};

/** One of the blades that rise from the floor. It lies in the plane of its axle, which runs along x. */
export const SAW_BLADE: readonly ModelBox[] = [
  box([-0.25, -7, -5], [0.25, 7, 5], "#b4bbbe"),
  box([-0.25, -5, -7], [0.25, 5, 7], "#b4bbbe"),
  box([-0.3, -8.4, -1.6], [0.3, 8.4, 0.4], "#dfe6e8"),
  box([-0.3, -0.4, -8.4], [0.3, 1.6, 8.4], "#dfe6e8"),
  box([-0.3, -6.6, -6.6], [0.3, -4.6, -4.6], "#dfe6e8"),
  box([-0.3, 4.6, 4.6], [0.3, 6.6, 6.6], "#dfe6e8"),
  box([-0.6, -1.4, -1.4], [0.6, 1.4, 1.4], IRON.black),
];

/** What lies about where a trap bites, for a reach so long along x or z, in voxels of its own size. */
export function trapModel(kind: EngineKind, width: number, depth: number): ModelBox[] {
  const isWide = width >= depth;
  const half = Math.max(width, depth) / 2;
  /** `along` runs with the longer side. */
  const placed = (along: readonly [number, number], up: readonly [number, number], across: number, color: string) =>
    isWide
      ? box([along[0], up[0], -across], [along[1], up[1], across], color)
      : box([-across, up[0], along[0]], [across, up[1], along[1]], color);
  switch (kind) {
    case EngineKind.fence:
      return [
        placed([-half - 1, -half], [0, 24], 1, WOOD.dark),
        placed([half, half + 1], [0, 24], 1, WOOD.dark),
        ...[3, 8, 13, 18].map((y) => placed([-half, half], [y, y + 0.4], 0.2, IRON.light)),
        ...[3, 8, 13, 18].flatMap((y) => [
          placed([-half - 0.2, -half + 1], [y - 0.6, y + 1], 1.3, "#d8e2e4"),
          placed([half - 1, half + 0.2], [y - 0.6, y + 1], 1.3, "#d8e2e4"),
        ]),
      ];
    case EngineKind.saw:
      return [
        placed([-half, half], [0, 0.5], 1.4, IRON.dark),
        placed([-half, half], [0.5, 0.6], 0.6, "#0d0d0a"),
        ...[-1, 1].map((side) => placed([side * half - 1, side * half + 1], [0, 2.4], 2, HAZARD)),
      ];
    case EngineKind.burner:
      return [
        placed([-half, half], [0.2, 1.6], 0.7, COPPER),
        ...Array.from({ length: Math.floor((half * 2) / 6) + 1 }, (_, index) => {
          const along = -half + index * 6;
          return placed([along - 0.7, along + 0.7], [1.4, 3.4], 0.8, IRON.black);
        }),
      ];
    case EngineKind.generator:
    case EngineKind.bell:
    case EngineKind.well:
    case EngineKind.gunner:
    case EngineKind.organ:
    case EngineKind.cannon:
    case EngineKind.cart:
      return [];
  }
}
