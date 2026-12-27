import { BoxGeometry, type BufferGeometry, Color, Float32BufferAttribute } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { type Decal, decalGeometry } from "./decal.ts";
import { type Loft, loftCorners, loftGeometry } from "./loft.ts";

/** A box of one colour. Corners are in voxels from the joint that the model turns about, facing -z. */
export type ModelBox = {
  from: readonly [number, number, number];
  to: readonly [number, number, number];
  color: string;
};

/** What models are put together from. */
export type Solid = ModelBox | Loft | Decal;

/** One mesh of all solids, coloured by its vertices. A voxel is one unit. */
export function modelGeometry(solids: readonly Solid[]): BufferGeometry {
  return mergeGeometries(solids.map(geometryOf));
}

export function isBox(solid: Solid): solid is ModelBox {
  return "from" in solid;
}

export function isLoft(solid: Solid): solid is Loft {
  return "sections" in solid;
}

function geometryOf(solid: Solid): BufferGeometry {
  if (isBox(solid)) {
    return boxGeometry(solid);
  }
  return isLoft(solid) ? loftGeometry(solid) : decalGeometry(solid);
}

/** The corners of a solid that lie furthest out, in voxels. What is painted on another has none of its own. */
export function cornersOf(solid: Solid): readonly (readonly [x: number, y: number, z: number])[] {
  if (isBox(solid)) {
    return [solid.from, solid.to];
  }
  return isLoft(solid) ? loftCorners(solid) : [];
}

function boxGeometry({ from, to, color }: ModelBox): BufferGeometry {
  const geometry = new BoxGeometry(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  geometry.translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
  const corners = geometry.getAttribute("position").count;
  const channels = new Color(color).toArray();
  geometry.setAttribute("color", new Float32BufferAttribute(Array.from({ length: corners }, () => channels).flat(), 3));
  geometry.deleteAttribute("uv");
  return geometry;
}
