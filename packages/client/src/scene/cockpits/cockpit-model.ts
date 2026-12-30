import type { Solid } from "../solid/box-model.ts";
import { Axis, type Loft } from "../solid/loft.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, ribs, tube } from "../solid/shapes.ts";
import { type CockpitPlan, type Glasshouse, Grip } from "./cockpit-plans.ts";

type Place = readonly [x: number, y: number, z: number];

/** In voxels from the eyes: where the glass begins on both sides, how wide it is inside, and where the panel is. */
export const SILL = -2.3;
export const HALF = 3.2;
export const PANEL_Z = -6.4;
const FLOOR = -9.4;
const COAMING = -1.72;
const BACK = 3.6;
/** How high the sides of the glass stand before they lean in to the roof, as a share of the way up from the sill. */
const SHOULDER = 0.62;

const BLACK = "#191a1a";
const IRON = "#6c7071";
const WORN = "#9aa0a0";
const RED = "#a8322a";
const YELLOW = "#c9a53a";
const PAPER = "#cbbf98";
const WEBBING = "#a4946a";

/** Where the hands are, and what turns around where: the stick, and the levers for the throttle. */
export const STICK_FOOT: Place = [0, -8.6, -3.4];
export const THROTTLE_FOOT: Place = [-2.75, -4.5, -3.6];

/** A straight rod between two places, as thick as wide. */
export function bar(from: Place, to: Place, thick: number, color: string, wide = thick): Loft {
  const lengths = [0, 1, 2].map((axis) => Math.abs((to[axis] ?? 0) - (from[axis] ?? 0)));
  const along = lengths.indexOf(Math.max(...lengths));
  const half = [wide / 2, thick / 2] as const;
  if (along === Axis.x) {
    const sections = [from, to].map(([x, y, z]) => ({ at: x, middle: [y, z] as const, half }));
    return { along: Axis.x, sections: inOrder(sections), color };
  }
  if (along === Axis.y) {
    const sections = [from, to].map(([x, y, z]) => ({ at: y, middle: [x, z] as const, half }));
    return { along: Axis.y, sections: inOrder(sections), color };
  }
  const sections = [from, to].map(([x, y, z]) => ({ at: z, middle: [x, y] as const, half }));
  return { along: Axis.z, sections: inOrder(sections), color };
}

function inOrder<Item extends { at: number }>(list: readonly Item[]): Item[] {
  return list.toSorted((one, other) => one.at - other.at);
}

/** Everything of a cockpit that never moves. */
export function cockpitSolids(plan: CockpitPlan): Solid[] {
  return [
    ...tub(plan),
    ...panel(plan),
    ...gunsight(),
    ...leftSide(plan),
    ...rightSide(plan),
    ...seat(plan),
    ...frames(plan),
  ];
}

/** Floor and walls, with the ribs that hold the skin. */
function tub({ paint: { wall, trim } }: CockpitPlan): Solid[] {
  const stations = [-5.4, -3.2, -1, 1.2, 3];
  return [
    box([-HALF - 0.6, FLOOR - 0.4, -10], [HALF + 0.6, FLOOR, BACK], "#2c2f2c"),
    ...mirrored(box([HALF, FLOOR, -10], [HALF + 0.5, SILL, BACK], wall)),
    // The rail that the canopy slides on.
    ...mirrored(box([HALF - 0.32, SILL, -7.4], [HALF + 0.5, SILL + 0.22, BACK], trim)),
    ...mirrored(box([HALF - 0.12, SILL + 0.2, -6.8], [HALF + 0.08, SILL + 0.34, BACK], IRON)),
    ...stations.flatMap((z) => mirrored(box([HALF - 0.2, FLOOR, z - 0.16], [HALF, SILL, z + 0.16], trim))),
    ...[-4.3, -6.6].flatMap((y) => mirrored(box([HALF - 0.14, y - 0.1, -10], [HALF, y + 0.1, BACK], trim))),
    // The bulkhead in front of the feet, and one behind the seat.
    box([-HALF, FLOOR, -10.2], [HALF, COAMING - 0.4, -9.8], wall),
    box([-HALF, FLOOR, BACK], [HALF, SILL, BACK + 0.3], wall),
    ...mirrored(box([0.75, -8.2, -9.4], [1.75, -7, -9.1], IRON)),
    ...mirrored(bar([1.25, -7.4, -9.2], [1.25, FLOOR, -8.6], 0.2, IRON)),
  ];
}

/** The board of the instruments, under a hood that keeps the sun off. */
function panel({ paint, instruments }: CockpitPlan): Solid[] {
  const { panel: board, trim } = paint;
  return [
    box([-HALF, -5.3, PANEL_Z - 0.3], [HALF, COAMING - 0.1, PANEL_Z], board),
    // A lower board between the knees.
    box([-1.1, -6.4, PANEL_Z - 0.2], [1.1, -5.3, PANEL_Z + 0.1], board),
    ribs(
      [
        { z: -9.6, half: HALF + 0.3, y: [COAMING - 0.6, COAMING - 0.12], cut: 0.2 },
        { z: -7.4, half: HALF + 0.3, y: [COAMING - 0.4, COAMING], cut: 0.2 },
        { z: PANEL_Z + 0.55, half: HALF, y: [COAMING - 0.28, COAMING - 0.06], cut: 0.1 },
      ],
      "#262824",
    ),
    ...instruments.flatMap(({ x, y, radius }) => [
      tube([x, y], [PANEL_Z - 0.05, PANEL_Z + 0.1], radius * 1.2, BLACK),
      ...[-1, 1].flatMap((side) =>
        [-1, 1].map((up) => {
          const [at, over] = [x + side * radius * 0.98, y + up * radius * 0.98];
          return box([at - 0.05, over - 0.05, PANEL_Z], [at + 0.05, over + 0.05, PANEL_Z + 0.06], WORN);
        }),
      ),
    ]),
    // Switches with their guards, and the lamps that nobody wants to see lit.
    ...[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((x) => box([x - 0.05, -5.75, -6.4], [x + 0.05, -5.5, -6], WORN)),
    box([-0.9, -6.15, PANEL_Z], [-0.5, -5.95, PANEL_Z + 0.35], RED),
    box([0.5, -6.15, PANEL_Z], [0.9, -5.95, PANEL_Z + 0.35], YELLOW),
    ...mirrored(box([2.3, -5.2, PANEL_Z], [3, -4.98, PANEL_Z + 0.12], trim)),
  ];
}

/** The glass of the gunsight, in voxels from the eyes: how wide to each side, from where to where it stands, how far ahead. */
export const SIGHT_GLASS = { half: 0.7, foot: -0.84, head: 0.74, ahead: -6.1 } as const;

/** The lamp and the lenses of the gunsight, which stand on the hood. */
function gunsight(): Solid[] {
  const { half, foot, head, ahead } = SIGHT_GLASS;
  return [
    box([-0.5, COAMING - 0.06, ahead - 0.7], [0.5, foot - 0.22, ahead + 0.3], BLACK),
    box([-0.34, foot - 0.24, ahead - 0.45], [0.34, foot - 0.06, ahead + 0.12], "#2f3231"),
    box([-0.12, COAMING + 0.2, ahead + 0.3], [0.12, COAMING + 0.4, ahead + 0.42], WORN),
    box([0.24, COAMING + 0.22, ahead + 0.3], [0.38, COAMING + 0.36, ahead + 0.4], RED),
    ...mirrored(box([half, foot - 0.2, ahead - 0.06], [half + 0.07, head, ahead + 0.06], BLACK)),
    // A pad for whoever comes down hard.
    box([-0.72, foot - 0.3, ahead + 0.1], [0.72, foot - 0.12, ahead + 0.3], "#3a2a20"),
  ];
}

/** Throttle, trim wheels and the handle for the wheels under the wings. */
function leftSide({ paint: { trim } }: CockpitPlan): Solid[] {
  const [x, y, z] = THROTTLE_FOOT;
  return [
    box([-HALF, y - 0.9, z - 1.3], [x - 0.15, y + 0.2, z + 1.3], "#2a2d2c"),
    box([x - 0.12, y - 0.5, z - 1.2], [x + 0.35, y, z + 1.2], BLACK),
    ...[-0.8, 0, 0.8].map((at) => box([x - 0.1, y - 0.02, z + at - 0.03], [x + 0.3, y + 0.03, z + at + 0.03], WORN)),
    // Two wheels for the trim, one upright and one flat.
    upright(-HALF + 0.05, [-6, -1.6], 0.8, 0.26, BLACK),
    upright(-HALF + 0.3, [-6, -1.6], 0.24, 0.1, WORN),
    bar([-2.95, -6.6, -5], [-2.7, -5.2, -5.4], 0.18, WORN),
    box([-2.95, -5.3, -5.6], [-2.45, -4.95, -5.2], RED),
    bar([-3.02, -3.3, -9], [-3.02, -3.5, 2], 0.16, WORN),
    bar([-3.02, -3.62, -9], [-3.02, -3.82, 2], 0.12, YELLOW),
    box([-HALF, -4.9, 0.3], [-2.75, -3.9, 1.9], trim),
  ];
}

/** Wireless, fuses, a bottle of oxygen, and a map that somebody has pushed into the ribs. */
function rightSide({ paint: { trim, wall } }: CockpitPlan): Solid[] {
  return [
    box([2.5, -5.4, -4.4], [HALF, -3.7, -1.6], "#2a2d2c"),
    ...[-4, -3.4, -2.8, -2.2].map((z) => box([2.4, -4.1, z - 0.12], [2.5, -3.86, z + 0.12], WORN)),
    ...[-3.8, -2.9, -2].map((z) => box([2.36, -4.9, z - 0.22], [2.5, -4.44, z + 0.22], BLACK)),
    box([2.42, -5.24, -4.2], [2.5, -5.06, -1.8], trim),
    box([2.6, -4.6, -0.8], [HALF, -3.2, 0.9], wall),
    box([2.75, -3.5, -0.6], [3, -2.7, 0.6], PAPER),
    tube([2.65, -6.6], [-3.6, 0.6], 0.5, "#4d6b3a"),
    tube([2.65, -6.6], [-3.9, -3.6], [0.2, 0.44], YELLOW),
    ...[-3, 0].map((z) => tube([2.65, -6.6], [z - 0.1, z + 0.1], 0.54, IRON)),
    bar([3.02, -3, -9], [3.02, -3.2, 2], 0.14, WORN),
    bar([3, -3.3, -4.6], [2.85, -3.7, -3.9], 0.12, BLACK),
  ];
}

/** Armour behind the head and the back, a cushion on it, and straps. */
function seat({ paint: { leather, wall }, glass: { roof } }: CockpitPlan): Solid[] {
  return [
    ribs(
      [
        { z: 2.5, half: 1.7, y: [FLOOR, Math.min(1.1, roof - 0.7)], cut: 0.9 },
        { z: 2.75, half: 1.7, y: [FLOOR, Math.min(1.1, roof - 0.7)], cut: 0.9 },
      ],
      wall,
    ),
    box([-0.85, -0.75, 2.05], [0.85, 0.65, 2.5], leather),
    box([-1.4, -7, 2.1], [1.4, -1.2, 2.5], leather),
    box([-1.7, -7.8, -1.6], [1.7, -7.2, 2.4], leather),
    ...mirrored(box([1.6, -8, -1.4], [1.85, -5.6, 2.4], IRON)),
    ...mirrored(box([0.55, -7, 1.96], [0.9, -1.1, 2.1], WEBBING)),
  ];
}

/** An upright disc on the left wall, whose axis goes across. */
function upright(x: number, [y, z]: readonly [number, number], radius: number, wide: number, color: string): Loft {
  const round = { middle: [y, z], half: [radius, radius], cut: radius * 0.586 } as const;
  return {
    along: Axis.x,
    sections: [
      { at: x, ...round },
      { at: x + wide, ...round },
    ],
    color,
  };
}

/** How wide the glass is to each side, from the sill up to the shoulder and to the roof. */
export function hoopCorners({ roof, roofHalf }: Glasshouse): { shoulder: number; shoulderHalf: number } {
  return { shoulder: SILL + (roof - SILL) * SHOULDER, shoulderHalf: roofHalf + (HALF - roofHalf) * 0.66 };
}

/** The frames that hold the glass. */
function frames({ glass, paint: { frame } }: CockpitPlan): Solid[] {
  const { pane, ahead, roof, roofHalf, hoops, isCaged, thick } = glass;
  const { shoulder, shoulderHalf } = hoopCorners(glass);
  const [first = -4] = hoops;
  const last = hoops.at(-1) ?? first;
  const top = roof - 0.2;
  const rod = (from: Place, to: Place, size = thick): Loft => bar(from, to, size, frame);
  const foot: Place = [pane[0], COAMING - 0.05, ahead[0]];
  const head: Place = [pane[1], top, ahead[1]];
  return [
    ...mirrored(rod(foot, head)),
    rod([-pane[0], foot[1], ahead[0]], [pane[0], foot[1], ahead[0]]),
    rod([-pane[1], top, ahead[1]], [pane[1], top, ahead[1]]),
    // From the pane in front back to the first hoop, at the roof.
    ...mirrored(rod(head, [roofHalf, roof, first])),
    ...mirrored(rod([HALF, SILL + 0.1, ahead[0] + 0.6], foot)),
    ...hoops.flatMap((z) => [
      ...mirrored(rod([HALF, SILL, z], [shoulderHalf, shoulder, z], thick * 1.15)),
      ...mirrored(rod([shoulderHalf, shoulder, z], [roofHalf, roof, z], thick * 1.15)),
      rod([-roofHalf, roof, z], [roofHalf, roof, z], thick * 1.15),
    ]),
    ...(isCaged
      ? [
          ...mirrored(
            rod([shoulderHalf, shoulder, first], [shoulderHalf, shoulder, Math.max(last, BACK)], thick * 0.8),
          ),
          ...mirrored(rod([roofHalf, roof, first], [roofHalf, roof, Math.max(last, BACK)], thick * 0.8)),
        ]
      : []),
    // A mirror over the pane, as every pilot wanted one.
    box([-0.62, top + 0.02, ahead[1] + 0.12], [0.62, top + 0.34, ahead[1] + 0.3], BLACK),
    box([-0.54, top + 0.07, ahead[1] + 0.3], [0.54, top + 0.29, ahead[1] + 0.33], "#8fa3ab"),
  ];
}

/** What the right hand holds, from the joint at its foot upwards, and where the hand is on it. */
export function gripSolids(grip: Grip): { solids: Solid[]; hand: Place } {
  switch (grip) {
    case Grip.stick:
      return {
        solids: [
          bar([0, 0, 0], [0, 3.4, 0.1], 0.26, IRON),
          bar([0, 3.2, 0.1], [0, 4.5, -0.1], 0.44, BLACK),
          box([-0.1, 4.2, -0.42], [0.1, 4.5, -0.2], RED),
          box([-0.2, -0.2, -0.3], [0.2, 0.7, 0.3], BLACK),
        ],
        hand: [0.02, 3.9, 0],
      };
    case Grip.ring:
      return {
        solids: [
          bar([0, 0, 0], [0, 3.3, 0], 0.26, IRON),
          bar([-0.6, 3.5, 0], [0, 3.1, 0], 0.24, BLACK),
          bar([0, 3.1, 0], [0.6, 3.5, 0], 0.24, BLACK),
          ...mirrored(bar([0.6, 3.4, 0], [0.6, 4.4, 0], 0.26, BLACK)),
          bar([-0.6, 4.5, 0], [0.6, 4.5, 0], 0.26, BLACK),
          box([0.1, 4.45, -0.3], [0.4, 4.75, -0.05], RED),
          box([-0.2, -0.2, -0.3], [0.2, 0.7, 0.3], BLACK),
        ],
        hand: [0.6, 3.95, 0],
      };
    case Grip.yoke:
      return {
        solids: [
          bar([1.9, -0.6, 0], [1.9, 3.7, -0.2], 0.4, IRON),
          bar([0, 3.7, -0.2], [2, 3.7, -0.2], 0.34, IRON),
          box([-0.3, 3.4, -0.3], [0.3, 4, 0.1], BLACK),
          ...mirrored(bar([0.2, 3.7, 0], [1.15, 3.5, 0.05], 0.22, BLACK)),
          ...mirrored(bar([1.15, 3.3, 0.05], [1.05, 4.6, 0.05], 0.34, BLACK)),
          box([0.94, 4.5, -0.25], [1.16, 4.75, 0], RED),
        ],
        hand: [1.1, 4, 0.1],
      };
  }
}

/** The lever of the throttle with its round knob, from its joint upwards. */
export const THROTTLE_LEVER: readonly Solid[] = [
  box([0, 0, -0.07], [0.12, 1.25, 0.07], WORN),
  tube([0.06, 1.35], [-0.24, 0.24], 0.24, BLACK),
  box([0.24, 0, 0.12], [0.32, 1, 0.22], WORN),
  box([0.2, 0.95, 0.05], [0.4, 1.18, 0.3], RED),
];

/** The knees of the pilot, and their shins down to the pedals. */
export function legSolids(cloth: string): Solid[] {
  return mirrored(
    ribs(
      [
        { z: -5.2, x: 1.35, half: 0.62, y: [-7.2, -5.9], cut: 0.3 },
        { z: -4.4, x: 1.35, half: 0.76, y: [-7.3, -5.6], cut: 0.35 },
        { z: 1.6, x: 0.85, half: 0.85, y: [-7.6, -5.8], cut: 0.35 },
      ],
      cloth,
    ),
  ).concat(
    mirrored(bar([1.35, -6.4, -4.8], [1.3, -8.6, -8], 1, cloth)),
    mirrored(box([0.85, -8.9, -9.1], [1.75, -7.6, -7.9], "#2b211a")),
  );
}
