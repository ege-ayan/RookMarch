import { crossOutline, type Decal, rectangleOutline, starOutline } from "./decal.ts";
import { Axis } from "./loft.ts";

type Place = readonly [x: number, y: number, z: number];

export const PAPER_WHITE = "#e4e2d4";
export const INK = "#1b1b1b";
export const RED = "#b5342b";

/** How far one layer of paint lies over the one beneath, in voxels. */
const LAYER = 0.08;

/** A star on the right side. `lean` is how much further out the side is for every voxel up. */
export function sideStar([x, y, z]: Place, radius: number, color: string, lean = 0): Decal {
  const outline = starOutline(radius).map(([across, up]) => [up, across] as const);
  return { on: Axis.x, at: x, facing: 1, middle: [y, z], outline, lean: [lean, 0], color };
}

/** A star on something flat that points ahead. */
export function topStar([x, y, z]: Place, radius: number, color: string): Decal {
  const outline = starOutline(radius).map(([across, back]) => [across, -back] as const);
  return { on: Axis.y, at: y, facing: 1, middle: [x, z], outline, color };
}

/** A star on the front. `lean` is how much further back the front is for every voxel up. */
export function frontStar([x, y, z]: Place, radius: number, color: string, lean = 0): Decal {
  return {
    on: Axis.z,
    at: z,
    facing: -1,
    middle: [x, y],
    outline: starOutline(radius),
    lean: [0, lean],
    color,
  };
}

/** The black cross with white edges on the right side. */
export function sideCross([x, y, z]: Place, reach: number, lean = 0): Decal[] {
  const painted = { on: Axis.x, facing: 1, middle: [y, z], lean: [lean, 0] } as const;
  return [
    { ...painted, at: x, outline: crossOutline(reach, reach * 0.42), color: PAPER_WHITE },
    { ...painted, at: x + LAYER, outline: crossOutline(reach, reach * 0.22), color: INK },
  ];
}

export function topCross([x, y, z]: Place, reach: number): Decal[] {
  const painted = { on: Axis.y, facing: 1, middle: [x, z] } as const;
  return [
    { ...painted, at: y, outline: crossOutline(reach, reach * 0.42), color: PAPER_WHITE },
    { ...painted, at: y + LAYER, outline: crossOutline(reach, reach * 0.22), color: INK },
  ];
}

/** A red star with a white edge. */
export function redSideStar([x, y, z]: Place, radius: number, lean = 0): Decal[] {
  return [sideStar([x, y, z], radius * 1.3, PAPER_WHITE, lean), sideStar([x + LAYER, y, z], radius, RED, lean)];
}

export function redTopStar([x, y, z]: Place, radius: number): Decal[] {
  return [topStar([x, y, z], radius * 1.3, PAPER_WHITE), topStar([x, y + LAYER, z], radius, RED)];
}

/** A white star on a blue disc, as American aircraft wear it. */
export function roundTopStar([x, y, z]: Place, radius: number): Decal[] {
  const disc = {
    on: Axis.y,
    facing: 1,
    middle: [x, z],
    at: y,
    outline: roundOutline(radius),
    color: "#2c3a5c",
  } as const;
  return [bar(disc, radius), disc, topStar([x, y + LAYER * 2, z], radius, PAPER_WHITE)];
}

export function roundSideStar([x, y, z]: Place, radius: number): Decal[] {
  const disc = {
    on: Axis.x,
    facing: 1,
    middle: [y, z],
    at: x,
    outline: roundOutline(radius),
    color: "#2c3a5c",
  } as const;
  const sideBar = { ...bar(disc, radius), outline: rectangleOutline(radius * 0.32, radius * 1.9) };
  return [sideBar, disc, sideStar([x + LAYER * 2, y, z], radius, PAPER_WHITE)];
}

/** The white bars on both sides of the disc. */
function bar(disc: Decal, radius: number): Decal {
  return {
    ...disc,
    at: disc.at - LAYER / 2,
    outline: rectangleOutline(radius * 1.9, radius * 0.32),
    color: PAPER_WHITE,
  };
}

const ROUND_CORNERS = 12;

function roundOutline(radius: number): [number, number][] {
  return Array.from({ length: ROUND_CORNERS }, (_, index) => {
    const turn = (index / ROUND_CORNERS) * Math.PI * 2;
    return [Math.sin(turn) * radius, Math.cos(turn) * radius];
  });
}

/** Three dots across and five down for each figure, line by line. */
const FIGURES = [
  "111101101101111",
  "010110010010111",
  "111001111100111",
  "111001111001111",
  "101101111001001",
  "111100111001111",
  "111100111101111",
  "111001010010010",
  "111101111101111",
  "111101111001111",
] as const;
const FIGURE = { across: 3, step: 4 } as const;

/** What a number is painted on: which side, where its middle is, how large each dot is, and how the side leans. */
type Board = { side: 1 | -1; place: Place; dot: number; lean?: number; color: string };

/** A number on a side that is read from there. */
export function sideNumber(number: string, { side, place: [x, y, z], dot, lean = 0, color }: Board): Decal[] {
  const wide = number.length * FIGURE.step - 1;
  return Array.from(number).flatMap((digit, index) =>
    Array.from(FIGURES[Number(digit)] ?? "").flatMap((filled, spot): Decal[] => {
      const across = index * FIGURE.step + (spot % FIGURE.across) - (wide - 1) / 2;
      const up = 2 - Math.floor(spot / FIGURE.across);
      if (Number(filled) === 0) {
        return [];
      }
      return [
        {
          on: Axis.x,
          at: side * (x + up * dot * lean),
          facing: side,
          middle: [y + up * dot, z - side * across * dot],
          outline: rectangleOutline(dot / 2, dot / 2),
          lean: [side * lean, 0],
          color,
        },
      ];
    }),
  );
}
