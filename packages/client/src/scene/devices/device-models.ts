import type { ModelBox } from "../solid/box-model.ts";

/** What is drawn of the things that people set up, and of what they set them up with. */
export const DeviceShape = { wire: 0, barrel: 1, bell: 2, parts: 3 } as const;
export type DeviceShape = (typeof DeviceShape)[keyof typeof DeviceShape];

/** The models are built in tenths of a metre. */
export const DEVICE_VOXEL_METRES = 0.1;

const WOOD = { light: "#8a6a40", dark: "#5d452a", old: "#6f5837" } as const;
const STEEL = { light: "#8f979b", dark: "#565d61" } as const;
const BRASS = "#c79a3e";
const FUEL = { red: "#a3392a", dark: "#7d2a20", stripe: "#d9cfae" } as const;

type Corner = readonly [number, number, number];

function box(from: Corner, to: Corner, color: string): ModelBox {
  return { from, to, color };
}

/** Two rows of coils, side by side. */
const COILS = { count: 21, every: 2.5, rows: [-4, 4], radius: 4.2, corners: 14, thick: 0.09 } as const;

/** Coil after coil, held up by crosses of wood. */
function wire(): ModelBox[] {
  const coils = Array.from({ length: COILS.count }, (_, index) => (index - (COILS.count - 1) / 2) * COILS.every);
  const crosses = [-25, 0, 25].flatMap((x) =>
    [0, 1, 2, 3, 4, 5].flatMap((step) => [
      box([x - 0.5, step * 1.7, step * 2.4 - 6.8], [x + 0.5, step * 1.7 + 2, step * 2.4 - 5.2], WOOD.dark),
      box([x - 0.5, step * 1.7, 5.2 - step * 2.4], [x + 0.5, step * 1.7 + 2, 6.8 - step * 2.4], WOOD.old),
    ]),
  );
  return [...COILS.rows.flatMap((z) => coils.flatMap((x, index) => coil(x, z, index))), ...crosses];
}

/** One turn of wire, which leans on to the next one, with a barb here and there. */
function coil(x: number, z: number, index: number): ModelBox[] {
  const { corners, every, radius, thick } = COILS;
  const cornerAt = (corner: number): Corner => {
    const turn = (corner / corners) * Math.PI * 2;
    return [x + (corner / corners) * every, radius * (1 - Math.cos(turn)), z + radius * Math.sin(turn)];
  };
  return Array.from({ length: corners }, (_, corner) => corner).flatMap((corner) => {
    const [one, other] = [cornerAt(corner), cornerAt(corner + 1)];
    const strand = box(
      [Math.min(one[0], other[0]) - thick, Math.min(one[1], other[1]) - thick, Math.min(one[2], other[2]) - thick],
      [Math.max(one[0], other[0]) + thick, Math.max(one[1], other[1]) + thick, Math.max(one[2], other[2]) + thick],
      STEEL.dark,
    );
    const [barbX, barbY, barbZ] = one;
    const barb = box([barbX - 0.5, barbY - 0.16, barbZ - 0.16], [barbX + 0.5, barbY + 0.16, barbZ + 0.16], STEEL.light);
    return (corner + index) % 3 === 0 ? [strand, barb] : [strand];
  });
}

/** As round as boxes get. */
function drum(from: number, to: number, radius: number, color: string): ModelBox[] {
  const [wide, narrow] = [radius, radius * 0.42];
  const middle = radius * 0.76;
  return [
    box([-wide, from, -narrow], [wide, to, narrow], color),
    box([-narrow, from, -wide], [narrow, to, wide], color),
    box([-middle, from, -middle], [middle, to, middle], color),
  ];
}

const BARREL: readonly ModelBox[] = [
  ...drum(0, 9, 3, FUEL.red),
  ...[0, 2.9, 5.8, 8.6].flatMap((up) => drum(up, up + 0.5, 3.2, FUEL.dark)),
  ...drum(3.9, 5.1, 3.06, FUEL.stripe),
  box([0.8, 9, 0.8], [1.8, 9.5, 1.8], BRASS),
];

const BELL: readonly ModelBox[] = [
  box([-7, 0, -0.9], [-5.6, 22, 0.9], WOOD.dark),
  box([5.6, 0, -0.9], [7, 22, 0.9], WOOD.dark),
  box([-7.6, 0, -5], [-5, 1.3, 5], WOOD.old),
  box([5, 0, -5], [7.6, 1.3, 5], WOOD.old),
  box([-8.4, 21, -1.2], [8.4, 23, 1.2], WOOD.light),
  box([-0.5, 19, -0.5], [0.5, 21, 0.5], STEEL.dark),
  ...[
    { from: 17, to: 19.4, radius: 1.9 },
    { from: 14, to: 17, radius: 2.7 },
    { from: 12.6, to: 14, radius: 3.5 },
  ].flatMap(({ from, to, radius }) => drum(from, to, radius, BRASS)),
  box([-0.6, 11, -0.6], [0.6, 12.8, 0.6], STEEL.dark),
  box([-0.2, 4, -0.2], [0.2, 11, 0.2], "#b9a878"),
];

const PARTS: readonly ModelBox[] = [
  box([-3.4, 0, -2.2], [3.4, 0.4, 2.2], WOOD.dark),
  box([-3.4, 0.4, -2.2], [3.4, 2.6, -1.8], WOOD.light),
  box([-3.4, 0.4, 1.8], [3.4, 2.6, 2.2], WOOD.light),
  box([-3.4, 0.4, -1.8], [-3, 2.6, 1.8], WOOD.old),
  box([3, 0.4, -1.8], [3.4, 2.6, 1.8], WOOD.old),
  box([-3, 0.4, -1.8], [3, 1.9, 1.8], STEEL.dark),
  // A roll of wire, a gear and the handle of a hammer look out of it.
  box([-2.6, 1.9, -1.3], [-0.6, 3.5, 1.1], STEEL.light),
  box([-2.1, 2.2, -1.4], [-1.1, 3.2, 1.2], STEEL.dark),
  box([0.2, 1.9, -1.2], [1.6, 3.3, -0.6], BRASS),
  box([1.9, 1.9, 0], [2.4, 4.6, 0.5], WOOD.light),
  box([1.3, 4.4, -0.2], [3, 5.2, 0.7], STEEL.light),
];

export const DEVICE_MODELS: Readonly<Record<DeviceShape, readonly ModelBox[]>> = {
  [DeviceShape.wire]: wire(),
  [DeviceShape.barrel]: BARREL,
  [DeviceShape.bell]: BELL,
  [DeviceShape.parts]: PARTS,
};
