import { BufferAttribute, BufferGeometry } from "three";

import { sectionAt } from "../solid/bands.ts";
import { isLoft, type Solid } from "../solid/box-model.ts";
import { Axis, type Loft, loftCorners } from "../solid/loft.ts";

/** From one hoop to the next, in voxels. */
const STEP = 3.6;
/** The skeleton lies this much inside of the skin, as a share. */
const WITHIN = 0.95;
/** What is at least this long, and this wide at its thickest, has a skeleton. Paint and pipes are not. */
const SKINNED: Readonly<Record<Axis, { long: number; wide: number }>> = {
  [Axis.x]: { long: 11, wide: 7.5 },
  [Axis.y]: { long: 9, wide: 9 },
  [Axis.z]: { long: 40, wide: 4 },
};

export function isSkinned(solid: Solid): solid is Loft {
  if (!isLoft(solid)) {
    return false;
  }
  const { along, sections } = solid;
  const { long, wide } = SKINNED[along];
  const places = sections.map(({ at }) => at);
  const widest = Math.max(...sections.map(({ half }) => half[along === Axis.z ? 0 : 1] * 2));
  return Math.max(...places) - Math.min(...places) >= long && widest >= wide;
}

/** The hoops and the stringers of an aircraft, two ends for each line. */
export function airframeLines(solids: readonly Solid[]): BufferGeometry {
  const ends = solids.filter(isSkinned).flatMap(skeletonOf);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(ends.flat()), 3));
  return geometry;
}

type Point = readonly [x: number, y: number, z: number];

function skeletonOf(loft: Loft): Point[] {
  const [first, last] = [loft.sections[0]?.at ?? 0, loft.sections.at(-1)?.at ?? 0];
  const count = Math.max(2, Math.round(Math.abs(last - first) / STEP));
  // Those on the left run from the middle outwards as well, so their places fall.
  const sections = loft.sections.toSorted((one, other) => one.at - other.at);
  const hoops = Array.from({ length: count + 1 }, (_, index) => {
    const section = sectionAt(sections, first + ((last - first) * index) / count);
    const half = [section.half[0] * WITHIN, section.half[1] * WITHIN] as const;
    return loftCorners({ ...loft, sections: [{ ...section, half }] });
  });
  return hoops.flatMap((hoop, index) => {
    const next = hoops[index + 1];
    return hoop.flatMap((corner, place) => {
      const beside = hoop[(place + 1) % hoop.length] ?? corner;
      const behind = next?.[place];
      return behind === undefined ? [corner, beside] : [corner, beside, corner, behind];
    });
  });
}
