import type { Position } from "@rookmarch/shared/movement/collision";
import { Team } from "@rookmarch/shared/team";
import { PlaneKind, type PlaneType } from "@rookmarch/shared/vehicles/plane-kinds";

import { PLANE_MODELS } from "../planes/plane-models.ts";
import { PLANE_VOXEL_METRES, type PlaneModel } from "../planes/plane-parts.ts";
import { sectionAt } from "../solid/bands.ts";
import type { Solid } from "../solid/box-model.ts";
import { Axis, type Loft, type Section } from "../solid/loft.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tube } from "../solid/shapes.ts";
import { airframeLines, isSkinned } from "./airframe-lines.ts";
import { SEATED, seated } from "./crew.ts";
import { fan, radialEngine, radiator, vEngine } from "./engines.ts";
import { CREAM, Inside, type InsideModel, METAL } from "./inside.ts";
import type { Opened } from "./opened.ts";
import { inRow, moved, type Piece, piece, sized, turned } from "./piece.ts";
import { filled, type RoundSize } from "./rounds.ts";
import { coil, TIPS } from "./tank-insides.ts";

const { iron, bright, dark, black, brass, copper } = METAL;
const FUEL = "#b04a50";

type Span = readonly [from: number, to: number];
type Room = { from: Position; to: Position };

/** Where everything is in an aircraft, in voxels from its middle. */
type PlanePlan = {
  engine: () => Piece[];
  /** Whoever sits in it: where, how high the glass is over them, and which way they look. */
  crew: readonly { z: number; top: number; looksBack?: boolean }[];
  /** Where the works of its guns are, and of the one that fires through the propeller's hub. */
  breech: number;
  hub?: number;
  /** How big its guns are, 1 being a machine gun. */
  calibre: number;
  /** Boxes of belts, on both sides unless they lie in the middle. */
  belts: readonly Room[];
  /** Which part of each wing holds fuel, and the tank in its body. */
  wingFuel: Span | null;
  bodyFuel: Room | null;
  /** What cools it: its middle, and how wide, high and deep it is. */
  coolers: readonly { at: Position; size: Position; isOnBothSides?: boolean }[];
  /** Where in each wing a wheel lies once it is up, and where its leg turns. Null if they never go up. */
  wheels: { wheel: Span; hinge: Span } | null;
};

/** An engine of twelve cylinders, whose shaft is `y` high. */
function twelve(y: number, z: number, size: Position, isHanging = false): () => Piece[] {
  return () => moved([0, y, z], sized(size, vEngine(6, isHanging)));
}

/** From the middle of the Lightning to each of its engines. */
const BOOM = 19;

const PLANS: Readonly<Record<PlaneKind, Readonly<Record<Team, PlanePlan>>>> = {
  [PlaneKind.fighter]: {
    [Team.allies]: {
      engine: twelve(-1, -38, [0.72, 0.72, 1.4]),
      crew: [{ z: 3, top: 8.8 }],
      breech: 1,
      calibre: 1,
      belts: [{ from: [35, -2.1, -3], to: [44, -1.1, 0.4] }],
      wingFuel: [6, 26],
      bodyFuel: { from: [-2.6, -2.4, 11], to: [2.6, 3.4, 19] },
      coolers: [{ at: [0, -6.9, 3], size: [4.2, 3.6, 3] }],
      wheels: { wheel: [6, -9], hinge: [20, -7.6] },
    },
    [Team.axis]: {
      engine: twelve(0.6, -36, [0.66, 0.66, 1.3], true),
      crew: [{ z: -0.4, top: 7.2 }],
      breech: -17,
      hub: -13,
      calibre: 0.9,
      belts: [{ from: [0.5, -2.6, -17], to: [2.7, 0.6, -14] }],
      wingFuel: null,
      bodyFuel: { from: [-2.1, -3.2, 3.4], to: [2.1, 2.6, 11] },
      coolers: [
        { at: [12, -5, 0], size: [7, 1.7, 3], isOnBothSides: true },
        { at: [0, -4.6, -30], size: [3.8, 1.8, 2.4] },
      ],
      wheels: { wheel: [22, -3], hinge: [7, -4.6] },
    },
    [Team.comintern]: {
      engine: twelve(-0.8, -35, [0.7, 0.7, 1.25]),
      crew: [{ z: 1.6, top: 7.6 }],
      breech: -16,
      hub: -13.4,
      calibre: 0.95,
      belts: [{ from: [0.5, -2.4, -16.4], to: [3, 1, -13.6] }],
      wingFuel: [8, 26],
      bodyFuel: null,
      coolers: [
        { at: [0, -5.8, 1], size: [3.8, 2.8, 3] },
        { at: [0, -3.9, -31], size: [3, 1.6, 2] },
      ],
      wheels: { wheel: [6, -9], hinge: [18, -6] },
    },
  },
  [PlaneKind.interceptor]: {
    [Team.allies]: {
      engine: () => [-BOOM, BOOM].flatMap((x) => moved([x, 0, 0], boosted())),
      crew: [{ z: -2.4, top: 6.8 }],
      breech: -21,
      calibre: 1.1,
      belts: [{ from: [1.9, -3.2, -27], to: [3, 0.6, -20] }],
      wingFuel: [5, 15],
      bodyFuel: null,
      coolers: [
        { at: [BOOM - 3.4, 0, 10], size: [2.4, 2.4, 3], isOnBothSides: true },
        { at: [BOOM + 3.4, 0, 10], size: [2.4, 2.4, 3], isOnBothSides: true },
        { at: [BOOM, -3.6, -33], size: [4, 1.9, 2], isOnBothSides: true },
      ],
      wheels: null,
    },
    [Team.axis]: {
      engine: () => [...moved([0, 0, -35.4], sized(1.18, radialEngine(2))), ...moved([0, 0, -39.4], fan(4.5))],
      crew: [{ z: -1.6, top: 8 }],
      breech: -2,
      calibre: 1.3,
      belts: [
        { from: [11, -3.4, -5], to: [17, -2.2, -0.8] },
        { from: [27.4, -2.4, -5], to: [32, -1.6, -1.6] },
      ],
      wingFuel: null,
      bodyFuel: { from: [-2.9, -3.6, -7], to: [2.9, -1.9, 9] },
      coolers: [],
      wheels: { wheel: [6, -9.6], hinge: [20, -8] },
    },
    [Team.comintern]: {
      engine: () => moved([0, 0, -35.4], sized(1.14, radialEngine(2))),
      crew: [{ z: 2.6, top: 8 }],
      breech: -19,
      calibre: 1.2,
      belts: [{ from: [0.4, 1.8, -20], to: [3.4, 3.8, -16.6] }],
      wingFuel: [6, 26],
      bodyFuel: null,
      coolers: [{ at: [0, -4, -12], size: [3.2, 1.8, 3] }],
      wheels: { wheel: [7, -9.4], hinge: [20, -7] },
    },
  },
  [PlaneKind.diveBomber]: {
    [Team.allies]: {
      engine: () => moved([0, 0, -33.6], sized(1.22, radialEngine(1))),
      crew: [
        { z: -4.4, top: 8.4 },
        { z: 8, top: 8.2, looksBack: true },
      ],
      breech: -17,
      calibre: 1,
      belts: [{ from: [0.5, 1.4, -18], to: [3.4, 3.8, -15] }],
      wingFuel: [7, 24],
      bodyFuel: null,
      coolers: [{ at: [0, -4, -23], size: [3.6, 2, 2.4] }],
      wheels: { wheel: [7, -8], hinge: [22, -7] },
    },
    [Team.axis]: {
      engine: twelve(0.8, -36, [0.76, 0.76, 1.35], true),
      crew: [
        { z: -2.6, top: 9.2 },
        { z: 8, top: 8.8, looksBack: true },
      ],
      breech: -1.6,
      calibre: 1,
      belts: [{ from: [27.6, -6.4, -5], to: [33, -5.4, -1.8] }],
      wingFuel: [6, 16],
      bodyFuel: null,
      coolers: [
        { at: [0, -5.4, -33], size: [4.6, 2.8, 2.6] },
        { at: [21, -7.6, -1], size: [5, 1.4, 3], isOnBothSides: true },
      ],
      wheels: null,
    },
    [Team.comintern]: {
      engine: twelve(-0.8, -36, [0.86, 0.86, 1.3]),
      crew: [
        { z: -2.4, top: 9.4 },
        { z: 6, top: 9.2, looksBack: true },
      ],
      breech: -1,
      calibre: 1.5,
      belts: [{ from: [25.4, -4.4, -5], to: [32, -2.6, -1] }],
      wingFuel: null,
      bodyFuel: { from: [-3.6, -5.4, -12], to: [3.6, -2.8, 4] },
      coolers: [{ at: [0, -3.4, -15.4], size: [6.4, 4, 2.4] }],
      wheels: null,
    },
  },
};

/** What drives the Lightning on each side, with the compressor behind it. */
function boosted(): Piece[] {
  return [
    ...twelve(-0.6, -36, [0.68, 0.68, 1.35])(),
    ...piece(
      drum([0, 1.2, -5.4], 1.7, 1, iron),
      drum([0, 2.2, -5.4], 1.1, 0.9, bright),
      drum([0, 0.6, -5.4], 0.5, 0.6, dark),
      ...mirrored(tube([1.7, 1.4], [-17, -5.4], 0.42, METAL.rust)),
      tube([0, -1.2], [-14, 6], 0.5, copper),
    ),
  ];
}

export function openedPlane({ kind, make }: PlaneType): Opened {
  const model = PLANE_MODELS[kind][make];
  return {
    voxelMetres: PLANE_VOXEL_METRES,
    shells: [{ solids: [...model.airframe, ...model.canopy] }],
    insides: planeInsides(make, model, PLANS[kind][make]),
    frame: airframeLines(model.airframe),
  };
}

function planeInsides(make: Team, model: PlaneModel, plan: PlanePlan): InsideModel[] {
  const [tip] = TIPS[make];
  const right = wingOf(model.airframe);
  const size = { length: 1.5 * plan.calibre, radius: 0.17 * plan.calibre, tip };
  const optional = (inside: Inside, pieces: readonly Piece[]): InsideModel[] => {
    return pieces.length === 0 ? [] : [{ inside, pieces }];
  };
  return [
    { inside: Inside.engine, pieces: plan.engine() },
    ...plan.crew.map(({ z, top, looksBack = false }) => ({
      inside: Inside.crew,
      pieces: moved([0, top - SEATED - 0.2, z], turned(Axis.y, looksBack ? 180 : 0, seated(make, true))),
    })),
    { inside: Inside.gun, pieces: gunsOf(model, plan) },
    { inside: Inside.ammunition, pieces: plan.belts.flatMap((belt) => beltsIn(belt, size)) },
    { inside: Inside.fuel, pieces: fuelOf(plan, right) },
    ...optional(Inside.cooling, coolingOf(plan)),
    { inside: Inside.controls, pieces: controlsOf(plan, right) },
    { inside: Inside.radio, pieces: radioOf(plan) },
    ...optional(Inside.gears, plan.wheels === null ? [] : wheelsIn(plan.wheels, right)),
    { inside: Inside.frame, pieces: piece(...model.airframe.filter(isWing).flatMap(sparsOf)) },
  ];
}

/** A box of rounds on the right, and one like it on the left. */
function beltsIn({ from: [x0, y0, z0], to: [x1, y1, z1] }: Room, size: RoundSize): Piece[] {
  return [...filled([x0, y0, z0], [x1, y1, z1], size), ...filled([-x1, y0, z0], [-x0, y1, z1], size)];
}

function isWing(solid: Solid): solid is Loft {
  return isSkinned(solid) && solid.along === Axis.x;
}

/** The right wing. */
function wingOf(airframe: readonly Solid[]): readonly Section[] {
  const reachOf = ({ sections }: Loft): number => sections.at(-1)?.at ?? 0;
  const [widest] = airframe.filter(isWing).toSorted((one, other) => reachOf(other) - reachOf(one));
  return widest?.sections ?? [];
}

/** The two beams that carry a wing. */
function sparsOf(wing: Loft): Solid[] {
  return [0.27, 0.66].map((share): Loft => {
    const sections = wing.sections.map(({ at, middle: [y, z], half: [thick, deep] }) => ({
      at,
      middle: [y, z + (share * 2 - 1) * deep] as const,
      half: [thick * 0.82, 0.22] as const,
    }));
    return { along: Axis.x, sections, color: iron };
  });
}

function gunsOf({ muzzles }: PlaneModel, { breech, hub, calibre }: PlanePlan): Piece[] {
  const places = new Map(muzzles.map((muzzle) => [muzzle.join(" "), muzzle]));
  return [...places.values()].flatMap(([x, y, z]) => {
    const isInHub = x === 0 && y === 0 && hub !== undefined;
    return moved([x, y, z], planeGun((isInHub ? hub : breech) - z, isInHub ? 1.4 : calibre, x < 0 ? -1 : 1));
  });
}

/** From its muzzle to its back, with the belt coming in from `side`. */
function planeGun(length: number, size: number, side: -1 | 1): Piece[] {
  const works = 5.2 * size;
  const from = length - works;
  const aside = (near: number, far: number): Span => (side < 0 ? [-far, -near] : [near, far]);
  const [x0, x1] = aside(0.5 * size, 0.95 * size);
  return [
    ...piece(
      tube([0, 0], [0, from], 0.2 * size, bright),
      tube([0, 0], [from - Math.min(4, from * 0.4), from], 0.36 * size, iron),
      box([-0.5 * size, -0.55 * size, from], [0.5 * size, 0.5 * size, length], iron),
      box([-0.32 * size, 0.5 * size, from + 0.5], [0.32 * size, 0.62 * size, length - 1], bright),
      box([-0.35 * size, -0.4 * size, length], [0.35 * size, 0.35 * size, length + 0.5], dark),
      box([x0, -0.2 * size, from + works * 0.3], [x1, 0.2 * size, from + works * 0.7], brass),
    ),
    ...moved([0, 0, from - 2.4 * size], coil(2.2 * size, 0.42 * size, 6, brass)),
  ];
}

function fuelOf({ wingFuel, bodyFuel }: PlanePlan, wing: readonly Section[]): Piece[] {
  const inWings = wingFuel === null ? [] : wingTank(wing, wingFuel);
  const inBody = bodyFuel === null ? [] : bodyTank(bodyFuel);
  return piece(...inWings, ...inBody);
}

function wingTank(wing: readonly Section[], [from, to]: Span): Solid[] {
  const cells = 3;
  const wide = (to - from) / cells;
  return Array.from({ length: cells }, (_, index): Loft => {
    const sections = [from + wide * index + 0.2, from + wide * (index + 1) - 0.2].map((at) => {
      const { middle, half } = sectionAt(wing, at);
      return { at, middle, half: [half[0] * 0.66, half[1] * 0.34] as const, cut: 0.25 };
    });
    return { along: Axis.x, sections, color: FUEL };
  })
    .concat({
      along: Axis.x,
      sections: [from, to].map((at) => ({ at, middle: sectionAt(wing, at).middle, half: [0.2, 0.2] as const })),
      color: copper,
    })
    .flatMap(mirrored);
}

function bodyTank({ from, to }: Room): Solid[] {
  const [half, y] = [to[0], [from[1], to[1]] as const];
  const long = to[2] - from[2];
  return [
    ribs(
      [
        { z: from[2], half: half * 0.86, y, cut: 0.6 },
        { z: from[2] + long * 0.3, half, y, cut: 0.7 },
        { z: to[2], half: half * 0.8, y, cut: 0.6 },
      ],
      FUEL,
    ),
    ...[0.25, 0.7].map((share) => {
      const at = from[2] + long * share;
      return box([-half - 0.06, y[0] - 0.06, at - 0.2], [half + 0.06, y[1] + 0.06, at + 0.2], bright);
    }),
    drum([0, y[1], from[2] + long * 0.5], 0.5, 0.5, brass),
  ];
}

/** Whatever cools ahead of this lies right under the engine, and needs no pipes. */
const NOSE = -20;

/** Plates with water between them, and the pipes to the engine and back. */
function coolingOf({ coolers }: PlanePlan): Piece[] {
  return coolers.flatMap(({ at: [x, y, z], size: [wide, high, deep], isOnBothSides = false }) => {
    const engineAt = isOnBothSides && x > BOOM / 2 && x < BOOM * 1.5 ? x : 0;

    const pipes = [0.3, -0.3].map((share) => tube([engineAt + wide * share, y + high * 0.3], [NOSE, z], 0.28, copper));
    const own = [...moved([x, y, z], radiator(wide, high, deep)), ...(z < NOSE ? [] : piece(...pipes))];
    return isOnBothSides ? [...own, ...moved([-2 * x, 0, 0], own)] : own;
  });
}

/** What the pilot has before them, and the wires to the tail and to both wings. */
function controlsOf({ crew: [pilot] }: PlanePlan, wing: readonly Section[]): Piece[] {
  const [z, floor] = [pilot?.z ?? 0, (pilot?.top ?? 8) - SEATED - 2.6];
  const panel = z - 8;
  const high = floor + 6.4;
  const wires = [-0.8, 0.8].map((x) => box([x - 0.07, floor + 1.4, z], [x + 0.07, floor + 1.54, 40], copper));
  const rods: Loft = {
    along: Axis.x,
    sections: [wing[0]?.at ?? 3, (wing.at(-1)?.at ?? 50) * 0.84].map((at) => {
      const { middle, half } = sectionAt(wing, at);
      return { at, middle: [middle[0], middle[1] + half[1] * 0.56], half: [0.1, 0.1] };
    }),
    color: copper,
  };
  return [
    ...piece(
      box([-0.14, floor, z - 3.6], [0.14, floor + 4.6, z - 3.3], iron),
      box([-0.32, floor + 4.4, z - 3.75], [0.32, floor + 5.4, z - 3.15], black),
      ...mirrored(box([0.5, floor + 0.4, z - 8.4], [1.5, floor + 1.6, z - 8.1], dark)),
      box([-2.1, high - 1.8, panel - 0.3], [2.1, high + 0.9, panel], black),
      ...[-1.4, 0, 1.4].flatMap((x) => [-1, 0.2].map((y) => tube([x, high + y], [panel, panel + 0.15], 0.5, CREAM))),
      // The sight, over all the dials.
      box([-0.4, high + 0.9, panel - 0.6], [0.4, high + 1.7, panel + 0.3], bright),
      box([-2.7, floor + 2.6, z - 3.4], [-2.3, floor + 3.6, z - 1.2], brass),
      ...wires,
      ...mirrored(rods),
    ),
    ...inRow(2, [1.6, 0, 0], moved([-0.8, floor + 1.46, 39], piece(box([-0.2, -0.5, 0], [0.2, 0.7, 0.5], iron)))),
  ];
}

/** Behind everybody, with the bottles of air that they breathe high up. */
function radioOf({ crew, bodyFuel }: PlanePlan): Piece[] {
  const behind = Math.max(...crew.map(({ z }) => z + 5), (bodyFuel?.to[2] ?? 0) + 1);
  return piece(
    box([-1.5, -1.4, behind], [1.5, 1.4, behind + 3], "#5d6672"),
    box([-1.3, -1.2, behind - 0.15], [1.3, 1.2, behind], black),
    ...[-0.8, 0, 0.8].map((x) => tube([x, 0.5], [behind - 0.4, behind - 0.15], 0.3, CREAM)),
    ...mirrored(tube([0.7, -2.2], [behind + 0.4, behind + 4], 0.55, "#d8d2b0")),
    box([-0.05, 1.4, behind + 1.4], [0.05, 3.4, behind + 1.5], bright),
  );
}

/** Each lies flat in its wing, at the end of its leg. */
function wheelsIn(
  { wheel: [x, z], hinge: [hingeX, hingeZ] }: NonNullable<PlanePlan["wheels"]>,
  wing: readonly Section[],
): Piece[] {
  const heightAt = (at: number): number => sectionAt(wing, at).middle[0] - 0.3;
  const y = heightAt(x);
  const leg: Loft = {
    along: Axis.x,
    sections: [
      { at: x, middle: [y + 0.2, z], half: [0.3, 0.3], cut: 0.1 },
      { at: (x + hingeX) / 2, middle: [(y + heightAt(hingeX)) / 2, (z + hingeZ) / 2], half: [0.45, 0.45], cut: 0.2 },
      { at: hingeX, middle: [heightAt(hingeX), hingeZ], half: [0.6, 0.6], cut: 0.2 },
    ],
    color: bright,
  };
  return piece(
    ...[
      drum([x, y - 0.6, z], 3, 1.2, METAL.rubber),
      drum([x, y - 0.7, z], 1.7, 1.4, iron),
      drum([x, y - 0.8, z], 0.6, 1.6, brass),
      leg,
      drum([hingeX, heightAt(hingeX) - 0.7, hingeZ], 0.9, 1.4, dark),
    ].flatMap(mirrored),
  );
}
