import { isBox, isLoft, type ModelBox, type Solid } from "./box-model.ts";
import type { Decal } from "./decal.ts";
import { Axis, type Loft, type Section } from "./loft.ts";

/** A solid on each side of a vehicle, given for the right one. */
export function mirrored(solid: Solid): Solid[] {
  return [onLeft(solid), solid];
}

function onLeft(solid: Solid): Solid {
  if (isBox(solid)) {
    return leftBox(solid);
  }
  return isLoft(solid) ? leftLoft(solid) : leftDecal(solid);
}

function leftBox({ from, to, color }: ModelBox): ModelBox {
  return { from: [-to[0], from[1], from[2]], to: [-from[0], to[1], to[2]], color };
}

function leftLoft(loft: Loft): Loft {
  const mirroredSection = ({ at, middle: [u, v], ...section }: Section): Section =>
    loft.along === Axis.x ? { ...section, at: -at, middle: [u, v] } : { ...section, at, middle: [-u, v] };
  return { ...loft, sections: loft.sections.map(mirroredSection) };
}

function leftDecal(decal: Decal): Decal {
  const { on, at, facing, middle, outline, lean = [0, 0] } = decal;
  return on === Axis.x
    ? { ...decal, at: -at, facing: facing === 1 ? -1 : 1, lean: [-lean[0], -lean[1]] }
    : {
        ...decal,
        middle: [-middle[0], middle[1]],
        outline: outline.map(([u, v]) => [-u, v]),
        lean: [-lean[0], lean[1]],
      };
}
