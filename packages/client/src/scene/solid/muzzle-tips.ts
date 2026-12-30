import type { Position } from "@rookmarch/shared/movement/collision";

import { cornersOf, type Solid } from "./box-model.ts";

/** What ends within so many voxels of the very front is part of the muzzle. */
const FRONT_VOXELS = 0.4;
/** Ends that are closer together than this belong to the same barrel. */
const APART_VOXELS = 1.6;

/** Where the barrels of a gun end that points along -z, in its own voxels. More than one for a gun with several. */
export function tipsOf(solids: readonly Solid[]): readonly Position[] {
  const front = Math.min(...solids.flatMap(cornersOf).map(([, , z]) => z));
  if (!Number.isFinite(front)) {
    return [];
  }
  const ends = solids.flatMap((solid): Position[] => {
    const corners = cornersOf(solid);
    const nearest = Math.min(...corners.map(([, , z]) => z));
    return nearest <= front + FRONT_VOXELS ? [[...middleOf(solid, corners, nearest), front]] : [];
  });
  return ends.filter((end, index) => ends.findIndex((other) => isSameBarrel(end, other)) === index);
}

/** The middle of the end of a solid. A box only has two opposite corners. */
function middleOf(
  solid: Solid,
  corners: readonly (readonly [x: number, y: number, z: number])[],
  nearest: number,
): [x: number, y: number] {
  const end = "from" in solid ? corners : corners.filter(([, , z]) => z <= nearest + FRONT_VOXELS);
  const across = (axis: 0 | 1): number => {
    const places = end.map((corner) => corner[axis]);
    return (Math.min(...places) + Math.max(...places)) / 2;
  };
  return [across(0), across(1)];
}

function isSameBarrel([x, y]: Position, [otherX, otherY]: Position): boolean {
  return Math.hypot(x - otherX, y - otherY) < APART_VOXELS;
}
