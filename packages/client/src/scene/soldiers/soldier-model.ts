/** A box of one colour. Corners are in voxels from the joint that the part turns about, facing -z. */
export type ModelBox = {
  from: readonly [number, number, number];
  to: readonly [number, number, number];
  color: string;
};

export const SOLDIER_VOXEL_METRES = 0.06;

/** Lengths between joints, in voxels. */
export const THIGH_LENGTH = 7;
export const SHIN_LENGTH = 6;
export const TORSO_LENGTH = 10;
export const SHOULDER = { across: 4, up: 9 } as const;
export const HIP_ACROSS = 1.5;

const Cloth = {
  jacket: "#6d6a45",
  trousers: "#5b5a3e",
  webbing: "#3f3a28",
  boots: "#33281d",
  helmet: "#4a5136",
} as const;
const SKIN = "#c99a74";
const EYES = "#2a211b";

/** The rigid parts a soldier is put together from. */
export const SOLDIER_PARTS = {
  head: [
    { from: [-1, 0, -1], to: [1, 1, 1], color: SKIN },
    { from: [-2, 1, -2], to: [2, 5, 2], color: SKIN },
    { from: [-1.5, 2.5, -2.1], to: [-0.5, 3.5, -2], color: EYES },
    { from: [0.5, 2.5, -2.1], to: [1.5, 3.5, -2], color: EYES },
    { from: [-2.5, 4, -3], to: [2.5, 5, 2.5], color: Cloth.helmet },
    { from: [-2.2, 5, -2.2], to: [2.2, 7, 2.2], color: Cloth.helmet },
  ],
  torso: [
    { from: [-3, 0, -2], to: [3, 10, 2], color: Cloth.jacket },
    { from: [-3.2, 1, -2.2], to: [3.2, 2.5, 2.2], color: Cloth.webbing },
    { from: [-2.4, 2.5, -2.2], to: [-1.4, 10, 2.2], color: Cloth.webbing },
    { from: [1.4, 2.5, -2.2], to: [2.4, 10, 2.2], color: Cloth.webbing },
    { from: [-2.2, 4, 2], to: [2.2, 9, 4], color: Cloth.trousers },
  ],
  arm: [
    { from: [-1, -7, -1], to: [1, 1, 1], color: Cloth.jacket },
    { from: [-0.9, -9, -0.9], to: [0.9, -7, 0.9], color: SKIN },
  ],
  thigh: [{ from: [-1.4, -7, -1.5], to: [1.4, 1, 1.5], color: Cloth.trousers }],
  shin: [
    { from: [-1.3, -4, -1.3], to: [1.3, 0.5, 1.3], color: Cloth.trousers },
    { from: [-1.5, -6, -2.4], to: [1.5, -3, 1.5], color: Cloth.boots },
  ],
} as const satisfies Record<string, readonly ModelBox[]>;
export type SoldierPart = keyof typeof SOLDIER_PARTS;
