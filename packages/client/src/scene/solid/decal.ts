import { BufferAttribute, BufferGeometry, Color, Vector3 } from "three";

import { ACROSS, type Axis } from "./loft.ts";

type Spot = readonly [number, number];

/** Something painted on a flat side: an outline around its middle, whose corners can all be seen from there. */
export type Decal = {
  on: Axis;
  at: number;
  /** Which way along the axis it is seen from. */
  facing: 1 | -1;
  /** In the order x, y, z, like the outline. */
  middle: Spot;
  outline: readonly Spot[];
  /** How much further along the axis it lies for every voxel that way, on a side that leans. */
  lean?: Spot;
  color: string;
};

export function decalGeometry({ on, at, facing, middle, outline, lean = [0, 0], color }: Decal): BufferGeometry {
  const [axisU, axisV] = ACROSS[on];
  const pointAt = ([u, v]: Spot): Vector3 => {
    const point = new Vector3();
    point.setComponent(on, at + u * lean[0] + v * lean[1]);
    point.setComponent(axisU, middle[0] + u);
    point.setComponent(axisV, middle[1] + v);
    return point;
  };
  const corners = outline.map(pointAt);
  const hub = pointAt([0, 0]);
  const normal = new Vector3();
  normal.setComponent(on, facing);
  const triangles = corners.flatMap((corner, index) => {
    const next = corners[(index + 1) % corners.length] ?? corner;
    const isSeen = corner.clone().sub(hub).cross(next.clone().sub(hub)).dot(normal) > 0;
    return isSeen ? [hub, corner, next] : [hub, next, corner];
  });
  const paint = new Color(color).toArray();
  const geometry = new BufferGeometry();
  const values = {
    position: triangles.flatMap((point) => point.toArray()),
    normal: triangles.flatMap(() => normal.toArray()),
    color: triangles.flatMap(() => paint),
  };
  for (const [name, numbers] of Object.entries(values)) {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(numbers), 3));
  }
  geometry.setIndex(triangles.map((_, index) => index));
  return geometry;
}

/** How far in the corners between the points of a star lie. */
const STAR_WAIST = 0.4;

/** Five points, the first of them the way of the second axis. */
export function starOutline(radius: number): Spot[] {
  return Array.from({ length: 10 }, (_, index): Spot => {
    const turn = (index / 10) * Math.PI * 2;
    const away = index % 2 === 0 ? radius : radius * STAR_WAIST;
    return [Math.sin(turn) * away, Math.cos(turn) * away];
  });
}

/** A cross whose arms reach that far and are twice `half` wide. */
export function crossOutline(reach: number, half: number): Spot[] {
  return [
    [half, reach],
    [half, half],
    [reach, half],
    [reach, -half],
    [half, -half],
    [half, -reach],
    [-half, -reach],
    [-half, -half],
    [-reach, -half],
    [-reach, half],
    [-half, half],
    [-half, reach],
  ];
}

export function rectangleOutline(halfU: number, halfV: number): Spot[] {
  return [
    [halfU, halfV],
    [halfU, -halfV],
    [-halfU, -halfV],
    [-halfU, halfV],
  ];
}
