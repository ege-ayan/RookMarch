import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Grounds, type Origin } from "../kit/grounds.ts";

/** The north-western corner of the castle, in metres. All its places are counted from there. */
export const CORNER = { x: 464, z: 270 } as const;
/** So many metres square. */
export const SIDE = 96;
/** From one terrace up to the next, in blocks. */
export const RISE = 5;
/** Where each terrace ends in the south, in metres. The walls that hold them up stand on their edges. */
export const EDGES = { upper: 33.5, middle: 65.5 } as const;

const GATE_LEVEL = 40;
/** The three wards: each is one terrace further up the rock. */
export const GATE_WARD: Origin = { ...CORNER, level: GATE_LEVEL };
export const MIDDLE_WARD: Origin = { ...CORNER, level: GATE_LEVEL + RISE };
export const UPPER_WARD: Origin = { ...CORNER, level: GATE_LEVEL + RISE * 2 };

/** The same castle, with heights counted from the ground of each ward. */
export type Castle = { gate: Grounds; middle: Grounds; upper: Grounds };

export function castleIn(world: VoxelWorld): Castle {
  return {
    gate: new Grounds(world, GATE_WARD),
    middle: new Grounds(world, MIDDLE_WARD),
    upper: new Grounds(world, UPPER_WARD),
  };
}
