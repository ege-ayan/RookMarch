import { cornersOf, isBox, type ModelBox, type Solid } from "../scene/solid/box-model.ts";

type Corner = readonly [x: number, y: number, z: number];
type Spot = readonly [x: number, y: number];

/** From where something is drawn: the place of each of its corners on the paper, where y goes down. */
export type Aspect = (corner: Corner) => Spot;

/** From its right, so that it points to the right. */
export const fromTheRight: Aspect = ([, y, z]) => [-z, -y];
/** Its front at the top, as on a map. */
export const fromAbove: Aspect = ([x, , z]) => [x, z];
/** The same with its front to the right. */
export const fromAboveAcross: Aspect = ([x, , z]) => [-z, x];
/** For what is upright and flat, laid down with its top to the right. */
export const laidDown: Aspect = ([x, y]) => [y, x];
/** The same for what is flat the other way. */
export const laidOnEdge: Aspect = ([, y, z]) => [y, z];

/** One shape of a single colour, as the path of an SVG. `isDim` is for what lies behind the rest. */
export type Layer = { path: string; isDim: boolean };

/** A drawing in one colour, from the back to the front. */
export type Outline = { x: number; y: number; width: number; height: number; layers: readonly Layer[] };

/** Solids that are drawn as one shape. `at` is where the point that they are measured from lies. */
export type Part = { solids: readonly Solid[]; at?: Corner; isDim?: boolean };

/** What the parts of a model look like in one colour. */
export function outlineOf(parts: readonly Part[], aspect: Aspect): Outline {
  const drawn = parts.map(({ solids, at = [0, 0, 0], isDim = false }) => ({
    isDim,
    shapes: solids.map((solid) => hullOf(allCornersOf(solid).map((corner) => aspect(movedBy(corner, at))))),
  }));
  const spots = drawn.flatMap(({ shapes }) => shapes.flat());
  const [xs, ys] = [spots.map(([x]) => x), spots.map(([, y]) => y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return {
    x: left,
    y: top,
    width: Math.max(...xs) - left,
    height: Math.max(...ys) - top,
    layers: drawn.map(({ shapes, isDim }) => ({ path: shapes.map(pathOf).join(""), isDim })),
  };
}

/** A drawing given row by row, in which every `#` is a pixel. */
export function pixelOutline(rows: readonly string[]): Outline {
  const runs = rows.flatMap((row, y) =>
    Array.from(row.matchAll(/#+/g), ({ index, 0: run }) => `M${index} ${y}h${run.length}v1h-${run.length}z`),
  );
  return {
    x: 0,
    y: 0,
    width: rows[0]?.length ?? 0,
    height: rows.length,
    layers: [{ path: runs.join(""), isDim: false }],
  };
}

function movedBy([x, y, z]: Corner, [right, up, back]: Corner): Corner {
  return [x + right, y + up, z + back];
}

function allCornersOf(solid: Solid): readonly Corner[] {
  return isBox(solid) ? boxCorners(solid) : cornersOf(solid);
}

function boxCorners({ from, to }: ModelBox): Corner[] {
  return [from[0], to[0]].flatMap((x) =>
    [from[1], to[1]].flatMap((y) => [from[2], to[2]].map((z): Corner => [x, y, z])),
  );
}

/** The corners that lie furthest out, always the same way around, so that shapes that overlap leave no holes. */
function hullOf(spots: readonly Spot[]): Spot[] {
  const sorted = spots.toSorted(([x1, y1], [x2, y2]) => x1 - x2 || y1 - y2);
  return [...halfHull(sorted), ...halfHull(sorted.toReversed())];
}

function halfHull(sorted: readonly Spot[]): Spot[] {
  const hull: Spot[] = [];
  for (const spot of sorted) {
    while (hull.length > 1 && !turnsLeft(hull.at(-2) ?? spot, hull.at(-1) ?? spot, spot)) {
      hull.pop();
    }
    hull.push(spot);
  }
  // The last one is the first of the other half.
  return hull.slice(0, -1);
}

function turnsLeft([x1, y1]: Spot, [x2, y2]: Spot, [x3, y3]: Spot): boolean {
  return (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1) > 1e-9;
}

function pathOf(corners: readonly Spot[]): string {
  return corners.length < 3 ? "" : `M${corners.map(([x, y]) => `${rounded(x)} ${rounded(y)}`).join("L")}z`;
}

function rounded(value: number): number {
  return Math.round(value * 10) / 10;
}
