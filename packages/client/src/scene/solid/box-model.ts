import { BoxGeometry, type BufferGeometry, Color, Float32BufferAttribute } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** A box of one colour. Corners are in voxels from the joint that the model turns about, facing -z. */
export type ModelBox = {
  from: readonly [number, number, number];
  to: readonly [number, number, number];
  color: string;
};

/** One mesh of all boxes, coloured by its vertices. A voxel is one unit. */
export function modelGeometry(boxes: readonly ModelBox[]): BufferGeometry {
  return mergeGeometries(boxes.map(boxGeometry));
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
