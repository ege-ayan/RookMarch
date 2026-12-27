import { BufferAttribute, BufferGeometry, Color, Vector3 } from "three";

export const Axis = { x: 0, y: 1, z: 2 } as const;
export type Axis = (typeof Axis)[keyof typeof Axis];

/**
 * A rectangle across an axis, in voxels: half its size around its middle, given in the order x, y, z. `cut` is how
 * much of each corner is missing.
 */
export type Section = {
  at: number;
  middle: readonly [number, number];
  half: readonly [number, number];
  cut?: number;
};

/** A solid that goes through all of its sections along one axis: a sloped plate, a wing or a rounded turret. */
export type Loft = {
  along: Axis;
  sections: readonly Section[];
  color: string;
  /** What looks down has this colour instead. */
  underside?: string;
};

type Point = readonly [x: number, y: number, z: number];

/** A face that looks down at least this steeply shows the colour of the underside. */
const DOWNWARDS = -0.35;
/** A face smaller than this is none, in square voxels. */
const NO_AREA = 1e-6;

/** The two other axes of each, in their order. */
export const ACROSS: Readonly<Record<Axis, readonly [Axis, Axis]>> = {
  [Axis.x]: [Axis.y, Axis.z],
  [Axis.y]: [Axis.x, Axis.z],
  [Axis.z]: [Axis.x, Axis.y],
};

export function loftGeometry({ along, sections, color, underside = color }: Loft): BufferGeometry {
  const rings = sections.map((section) => ringOf(section, along));
  const faces = [...sidesOf(rings), ...endsOf(rings)].flatMap(trianglesOf);
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const [body, below] = [new Color(color).toArray(), new Color(underside).toArray()];
  for (const { corners, normal } of faces) {
    const paint = normal.y < DOWNWARDS ? below : body;
    for (const corner of corners) {
      positions.push(...corner.toArray());
      normals.push(...normal.toArray());
      colors.push(...paint);
    }
  }
  const geometry = new BufferGeometry();
  for (const [name, values] of Object.entries({ position: positions, normal: normals, color: colors })) {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(values), 3));
  }
  // Boxes have an index, and only what is alike can be put together.
  geometry.setIndex(Array.from({ length: positions.length / 3 }, (_, index) => index));
  return geometry;
}

/** The corners of a loft, in voxels. */
export function loftCorners({ along, sections }: Loft): Point[] {
  return sections.flatMap((section) => ringOf(section, along).corners.map(({ x, y, z }): Point => [x, y, z]));
}

type Ring = { middle: Vector3; corners: Vector3[] };

/** Eight corners around the middle of a section. */
function ringOf({ at, middle: [u, v], half: [halfU, halfV], cut = 0 }: Section, along: Axis): Ring {
  const [axisU, axisV] = ACROSS[along];
  const pointAt = (offU: number, offV: number): Vector3 => {
    const point = new Vector3();
    point.setComponent(along, at);
    point.setComponent(axisU, u + offU);
    point.setComponent(axisV, v + offV);
    return point;
  };
  const [shortU, shortV] = [halfU - Math.min(cut, halfU), halfV - Math.min(cut, halfV)];
  const corners = [
    pointAt(halfU, -shortV),
    pointAt(halfU, shortV),
    pointAt(shortU, halfV),
    pointAt(-shortU, halfV),
    pointAt(-halfU, shortV),
    pointAt(-halfU, -shortV),
    pointAt(-shortU, -halfV),
    pointAt(shortU, -halfV),
  ];
  return { middle: pointAt(0, 0), corners };
}

/** A flat outline, and somewhere behind it. */
type Outline = { corners: readonly Vector3[]; inside: Vector3 };

function sidesOf(rings: readonly Ring[]): Outline[] {
  return rings.slice(1).flatMap((ring, index) => {
    const before = rings[index] ?? ring;
    const inside = before.middle.clone().lerp(ring.middle, 0.5);
    return ring.corners.map((corner, place): Outline => {
      const next = (place + 1) % ring.corners.length;
      const corners = [before.corners[place], corner, ring.corners[next], before.corners[next]];
      return { corners: corners.filter((one) => one !== undefined), inside };
    });
  });
}

function endsOf(rings: readonly Ring[]): Outline[] {
  const [first, second] = rings;
  const [beforeLast, last] = rings.slice(-2);
  return [
    { corners: first?.corners ?? [], inside: second?.middle ?? new Vector3() },
    { corners: last?.corners ?? [], inside: beforeLast?.middle ?? new Vector3() },
  ];
}

type Triangle = { corners: readonly [Vector3, Vector3, Vector3]; normal: Vector3 };

/** Turned so that each can be seen from outside. */
function trianglesOf({ corners, inside }: Outline): Triangle[] {
  const [first, ...others] = corners;
  return others.slice(1).flatMap((third, index): Triangle[] => {
    const second = others[index];
    if (first === undefined || second === undefined) {
      return [];
    }
    const normal = second.clone().sub(first).cross(third.clone().sub(first));
    if (normal.lengthSq() < NO_AREA) {
      return [];
    }
    normal.normalize();
    return normal.dot(first.clone().sub(inside)) < 0
      ? [{ corners: [first, third, second], normal: normal.negate() }]
      : [{ corners: [first, second, third], normal }];
  });
}
