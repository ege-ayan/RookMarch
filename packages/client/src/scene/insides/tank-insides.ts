import type { Position } from "@rookmarch/shared/movement/collision";
import { Team } from "@rookmarch/shared/team";
import { type TankBuild, tankBuild } from "@rookmarch/shared/vehicles/tank-builds";
import { type OrganBox, organsOf, TankOrgan } from "@rookmarch/shared/vehicles/tank-insides";
import { TankKind, type TankType } from "@rookmarch/shared/vehicles/tank-kinds";

import { cornersOf, type Solid } from "../solid/box-model.ts";
import { Axis } from "../solid/loft.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, drum, ribs, tube, wheel } from "../solid/shapes.ts";
import { axlesOf, runningGear, type TrackGear, type WheelPart } from "../tanks/running-gear.ts";
import { TANK_VOXEL_METRES } from "../tanks/tank-parts.ts";
import { SEATED, seated, standing } from "./crew.ts";
import { fan, radialEngine, radiator, vEngine } from "./engines.ts";
import { Inside, type InsideModel, METAL } from "./inside.ts";
import { around, inRow, moved, onBothSides, type Piece, piece, sized, turned } from "./piece.ts";
import { round, smallRound } from "./rounds.ts";

const { iron, bright, dark, black, brass, copper } = METAL;
const DRIVEN: WheelPart = "driveWheel";

/** A box in voxels. */
type Room = { from: Position; to: Position };

/** What a tank is loaded with: how thick and how long its rounds are, in voxels. */
const ROUNDS: Readonly<Record<TankKind, { radius: number; length: number }>> = {
  [TankKind.medium]: { radius: 0.5, length: 8.4 },
  [TankKind.heavy]: { radius: 0.62, length: 9.6 },
  [TankKind.flak]: { radius: 0.24, length: 2.6 },
  [TankKind.car]: { radius: 0.1, length: 0.9 },
};
export const TIPS: Readonly<Record<Team, readonly [string, string]>> = {
  [Team.allies]: ["#e2e2dc", "#d9b43a"],
  [Team.axis]: ["#2f3338", "#c9b04a"],
  [Team.comintern]: ["#3c4248", "#b9483a"],
};

/** Everything behind the armour of a tank, each thing where a shell finds it. */
export function tankInsides(type: TankType, tracked: TrackGear): InsideModel[] {
  const build = tankBuild(type);
  const room = (organ: TankOrgan, isInTurret = false): Room => {
    const found = organsOf(type).find((one) => one.organ === organ && one.isInTurret === isInTurret);
    return roomOf(found);
  };
  const engine = room(TankOrgan.engine);
  return [
    ...tracksOf(tracked),
    { inside: Inside.engine, organ: TankOrgan.engine, pieces: engineIn(engine, type, tracked.drivesAhead) },
    { inside: Inside.cooling, pieces: coolingIn(engine) },
    { inside: Inside.gears, pieces: gearsOf(build, tracked, engine) },
    { inside: Inside.fuel, pieces: fuelBeside(engine, tracked) },
    { inside: Inside.ammunition, organ: TankOrgan.ammunition, pieces: racksIn(room(TankOrgan.ammunition), type) },
    { inside: Inside.turretRing, organ: TankOrgan.turret, isInTurret: true, pieces: ringOf(build) },
    { inside: Inside.gun, organ: TankOrgan.gun, isInTurret: true, pieces: gunOf(type, build) },
    { inside: Inside.controls, pieces: controlsOf(build) },
    ...crewOf(type),
    ...(type.kind === TankKind.flak ? [] : [{ inside: Inside.radio, isInTurret: true, pieces: radioIn(build) }]),
  ];
}

function roomOf(organ: OrganBox | undefined): Room {
  const inVoxels = ([x, y, z]: Position): Position => {
    return [x / TANK_VOXEL_METRES, y / TANK_VOXEL_METRES, z / TANK_VOXEL_METRES];
  };
  return organ === undefined
    ? { from: [0, 0, 0], to: [0, 0, 0] }
    : { from: inVoxels(organ.box.from), to: inVoxels(organ.box.to) };
}

/** The tracks themselves, and the springs across the hull that their wheels hang on. */
function tracksOf(gear: TrackGear): InsideModel[] {
  const solids = runningGear(gear);
  const side = (isLeft: boolean): Solid[] => {
    return solids.filter((solid) => cornersOf(solid).some(([x]) => (isLeft ? x < -1 : x > 1)));
  };
  // Small wheels in pairs hang on springs of their own, outside.
  const bars = gear.radius < 2.6 ? [] : gear.wheels.map((z) => z);
  const bar = (z: number, isLeft: boolean): Solid[] => {
    const at = isLeft ? z : z + 0.8;
    const spring = wheel([-gear.x[0], 3.1, at], 0.3, gear.x[0] * 2, bright);
    const arm = box([gear.x[0] - 0.4, 2.7, z - 1.6], [gear.x[0] + 0.4, 3.5, z + 0.5], dark);
    return isLeft ? mirrored(arm).slice(0, 1).concat(spring) : [arm, spring];
  };
  return ([true, false] as const).map((isLeft) => ({
    inside: Inside.tracks,
    organ: isLeft ? TankOrgan.leftTrack : TankOrgan.rightTrack,
    isClear: true,
    pieces: piece(...side(isLeft), ...bars.flatMap((z) => bar(z, isLeft))),
  }));
}

/** How long an engine of twelve cylinders is, and how high all of them are, in its own voxels. */
const ENGINE = { length: 14.4, high: 9.6, below: 3 } as const;

function engineIn({ from, to }: Room, { kind, make }: TankType, drivesAhead: boolean): Piece[] {
  const high = to[1] - from[1];
  // The gearbox and the fan are behind it.
  const long = to[2] - from[2] - (drivesAhead ? 2.6 : 4.6);
  const isRound = make === Team.allies && kind !== TankKind.heavy;
  if (isRound) {
    const size = Math.min(high / 8.9, 1.35);
    const middle = from[1] + 4.45 * size;
    return moved([0, middle, from[2] + 4], sized([size, size, size * 1.15], radialEngine(1)));
  }
  const size = Math.min(high / ENGINE.high, long / ENGINE.length, 1.2);
  return moved([0, from[1] + ENGINE.below * size, from[2] + 1.6 * size], sized(size, vEngine()));
}

/** Water runs through both sides of the engine room, and fans blow over it. */
function coolingIn({ from, to }: Room): Piece[] {
  const high = Math.min(7.4, to[1] - from[1] - 0.4);
  const long = Math.min(8, to[2] - from[2] - 5);
  const middle = (from[1] + to[1]) / 2;
  const reach = Math.min(2.6, high / 2 - 0.3);
  const upright = turned(Axis.y, 90, radiator(long, high, 1.1));
  return [
    ...onBothSides(6.4, moved([-0.55, middle, from[2] + 2 + long / 2], upright)),
    ...onBothSides(5.2, moved([0, middle, to[2] - 1.2], fan(reach))),
    ...piece(
      ...mirrored(tube([4.6, to[1] - 1.2], [from[2] + 0.4, from[2] + 3.4], 0.4, copper)),
      ...mirrored(box([2.4, to[1] - 1.6, from[2] + 0.2], [5, to[1] - 0.8, from[2] + 1], copper)),
    ),
  ];
}

function gearsOf({ hull }: TankBuild, gear: TrackGear, engine: Room): Piece[] {
  const front = hull.from[2] / TANK_VOXEL_METRES;
  const driven = axlesOf(gear).find(({ part }) => part === DRIVEN)?.at ?? [0, 5, 0];
  const [, axle, z] = driven;
  const inner = gear.x[0];
  const shaft = 3.9;
  const lies = gear.drivesAhead ? { from: front + 4.2, to: front + 13 } : { from: z - 2.4, to: z + 1.8 };
  const box1 = ribs(
    [
      { z: lies.from, half: 1.9, y: [3, 7.6], cut: 0.7 },
      { z: lies.from + (lies.to - lies.from) * 0.4, half: 2.4, y: [2.9, 8.2], cut: 0.8 },
      { z: lies.to, half: 1.7, y: [3, 6.6], cut: 0.7 },
    ],
    iron,
  );
  const grooves = [0.2, 0.4, 0.6, 0.8].map((share) => {
    const at = lies.from + (lies.to - lies.from) * share;
    return box([-2.5, 3.2, at - 0.12], [2.5, 7.4, at + 0.12], dark);
  });
  const long = gear.drivesAhead ? [tube([0, shaft], [lies.to, engine.from[2] + 0.6], 0.42, bright)] : [];
  const joints = gear.drivesAhead
    ? [lies.to + 0.6, engine.from[2] - 0.6].map((at) => tube([0, shaft], [at - 0.5, at + 0.5], 0.8, dark))
    : [];
  // What brakes one track is what turns the tank.
  const drums = mirrored(wheel([3.2, axle, z], 2.1, 1.6, copper));
  const finals = [
    ...mirrored(wheel([2.2, axle, z], 0.5, inner - 1.6, bright)),
    ...mirrored(wheel([inner - 2.2, axle, z], 2.4, 1.8, iron)),
    ...mirrored(wheel([inner - 0.6, axle, z], 1.3, 1, dark)),
  ];
  const rods = gear.drivesAhead ? [] : mirrored(box([2.6, 3.2, front + 6], [2.8, 3.4, lies.from], bright));
  return [
    ...piece(box1, ...grooves, ...long, ...joints, ...drums, ...finals, ...rods),
    ...onBothSides(
      inner - 2.3,
      moved([0, axle, z], around(12, Axis.x, piece(box([-0.1, 2.3, -0.3], [1.9, 2.75, 0.3], bright)))),
    ),
  ];
}

/** A tank for fuel on each side of the engine room, with straps around it. */
function fuelBeside(engine: Room, { x: [inner], top }: TrackGear): Piece[] {
  const [low, high] = [engine.from[1] + 0.2, engine.to[1] - 0.4];
  const [from, to] = [engine.from[2] - 1, engine.to[2] - 3];
  const isAbove = high - top > 3.4;
  const [x0, x1] = isAbove ? [inner + 0.3, inner + 3.7] : [inner - 1.5, inner - 0.15];
  const y: readonly [number, number] = isAbove ? [top + 1.2, high] : [low, high];
  const middle = (x0 + x1) / 2;
  const half = (x1 - x0) / 2;
  const tank = ribs(
    [
      { z: from, x: middle, half, y, cut: 0.4 },
      { z: to, x: middle, half, y, cut: 0.4 },
    ],
    "#b04a50",
  );
  const straps = [0.2, 0.5, 0.8].map((share) => {
    const at = from + (to - from) * share;
    return box([x0 - 0.08, y[0] - 0.08, at - 0.25], [x1 + 0.08, y[1] + 0.08, at + 0.25], bright);
  });
  return piece(
    ...[tank, ...straps, drum([middle, y[1], from + 1.4], 0.5, 0.5, brass)].flatMap((solid) => mirrored(solid)),
    box([-inner + 1, low - 0.4, from - 0.5], [inner - 1, low - 0.1, from - 0.2], copper),
  );
}

/** Racks on both sides below the turret, with every round in its own place. */
function racksIn({ from, to }: Room, { kind, make }: TankType): Piece[] {
  const { radius, length } = ROUNDS[kind];
  const pitch = radius * 2 + 0.24;
  const isSmall = kind === TankKind.flak;
  const [near, far] = [isSmall ? 2.6 : 3, to[0]];
  const columns = Math.floor((far - near) / pitch);
  const rows = Math.floor((to[1] - from[1] - 0.3) / pitch);
  const deep = isSmall ? Math.floor((to[2] - from[2] - 0.6) / (length + 0.3)) : 1;
  const start = isSmall ? from[2] + 0.3 : (from[2] + to[2] - length) / 2;
  const [armour, blast] = TIPS[make];
  const make1 = isSmall ? smallRound : round;
  const rack = Array.from({ length: columns }, (_, column) =>
    Array.from({ length: rows }, (__, row) => {
      const tip = (column + row) % 3 === 0 ? blast : armour;
      const at: Position = [near + pitch * (column + 0.5), from[1] + 0.3 + pitch * (row + 0.5), start];
      return inRow(deep, [0, 0, length + 0.3], moved(at, make1({ radius, length, tip })));
    }).flat(),
  ).flat();
  const width = columns * pitch;
  const shelves = Array.from({ length: rows + 1 }, (_, row) => from[1] + 0.22 + pitch * row).filter((__, row) => {
    return !isSmall || row % 3 === 0;
  });
  const frame = [start + length * 0.45, start + length * deep * 0.92].flatMap((z) => [
    ...shelves.map((y) => box([near, y, z - 0.18], [near + width, y + 0.12, z + 0.18], iron)),
    ...[near - 0.1, near + width].map((x) => {
      return box([x, from[1], z - 0.25], [x + 0.14, from[1] + 0.4 + rows * pitch, z + 0.25], dark);
    }),
  ]);
  return [-1, 1].flatMap((side) => {
    const middle = near + width / 2;
    const own = [...rack, ...piece(...frame)];
    return moved([side * middle, 0, 0], moved([-middle, 0, 0], own));
  });
}

const RING = { radius: 8, teeth: 48 } as const;

/** The toothed ring that the turret turns on, the motor that turns it, and its seat of rollers. */
function ringOf({ ring }: TankBuild): Piece[] {
  const { radius, teeth } = RING;
  const step = (2 * Math.PI * radius) / teeth;
  const floor = -(ring[1] / TANK_VOXEL_METRES) + 4.4;
  return [
    ...around(
      teeth,
      Axis.y,
      piece(
        box([-step * 0.52, -0.2, radius - 0.9], [step * 0.52, 0.5, radius], iron),
        box([-step * 0.52, -1.3, radius - 0.5], [step * 0.52, -0.3, radius], dark),
        box([-step * 0.25, -1.1, radius - 1], [step * 0.25, -0.3, radius - 0.5], bright),
      ),
    ),
    ...around(24, Axis.y, piece(drum([0, -0.32, radius - 0.45], 0.16, 0.16, brass))),
    ...moved([-6, -1.3, 2.8], around(9, Axis.y, piece(box([-0.24, 0, 0.7], [0.24, 0.9, 1.1], bright)))),
    ...piece(
      drum([-6, -1.3, 2.8], 0.85, 0.9, iron),
      drum([-6, -4, 2.8], 1.1, 2.7, copper),
      drum([-6, -4.4, 2.8], 0.8, 0.4, black),
      // All its wires come up through the middle.
      drum([0, floor, 0], 0.5, 1.4, dark),
      drum([0, floor + 1.4, 0], 0.9, 0.5, copper),
    ),
  ];
}

/** Where the guns of an anti-aircraft tank lie beside each other, from their mount. */
const FLAK_GUNS: Readonly<Record<Team, readonly (readonly [x: number, y: number])[]>> = {
  [Team.allies]: [-4.6, -1.6, 1.6, 4.6].map((x) => [x, 0] as const),
  [Team.axis]: [-3, 3].flatMap((x) => [-2, 2].map((y) => [x, y] as const)),
  [Team.comintern]: [[0, 0]],
};

function gunOf({ kind, make }: TankType, { gun }: TankBuild): Piece[] {
  const [up, mount] = [gun.up / TANK_VOXEL_METRES, -gun.ahead / TANK_VOXEL_METRES];
  const muzzle = mount - gun.length / TANK_VOXEL_METRES;
  if (kind === TankKind.flak) {
    const size = make === Team.comintern ? 1.5 : 1;
    return FLAK_GUNS[make].flatMap(([x, y]) => moved([x, up + y, 0], lightGun(muzzle, mount, size, true)));
  }
  const bore = kind === TankKind.heavy ? 0.62 : 0.5;
  return [
    ...moved([0, up, 0], heavyGun(muzzle, bore)),
    ...moved([-2.6, up - 0.2, 0], coaxial(mount)),
    // The telescope of the gunner.
    ...piece(
      tube([-3.6, up + 0.9], [mount, 0.4], 0.32, dark),
      tube([-3.6, up + 0.9], [0.4, 1.1], 0.5, black),
      box([-3.8, up + 0.6, mount - 0.2], [-3.4, up + 1.2, mount], "#8fd0e8"),
    ),
  ];
}

/** Barrel, breech, the wedge that shuts it, and what takes up the kick. */
function heavyGun(muzzle: number, bore: number): Piece[] {
  const wall = bore * 1.6;
  const thread = Array.from({ length: Math.floor((-muzzle - 5) / 1.1) }, (_, index) => muzzle + 1 + index * 1.1);
  return [
    ...piece(
      tube([0, 0], [muzzle, -2], bore * 0.8, bright),
      ...thread.map((z) => tube([0, 0], [z, z + 0.24], bore * 1.02, iron)),
      tube([0, 0], [-8, -2.4], [wall, wall * 1.2], dark),
      box([-wall * 1.5, -wall * 1.7, -2.4], [wall * 1.5, wall * 1.7, 1.2], iron),
      box([-wall * 0.95, -wall * 2.3, -0.7], [wall * 0.95, wall * 1.9, 0.5], bright),
      tube([0, 0], [1.15, 1.35], bore * 1.3, black),
      box([wall * 1.5, -0.3, -0.6], [wall * 1.5 + 0.6, 0.3, 0.2], dark),
      box([wall * 1.5 + 0.3, -0.2, -0.4], [wall * 1.5 + 0.6, 1.8, 0], bright),
      // Two cylinders over it, and one under it.
      ...mirrored(tube([0.75, wall * 1.9 + 0.5], [-9, -0.6], 0.5, copper)),
      ...mirrored(tube([0.75, wall * 1.9 + 0.5], [-0.6, 0.8], 0.22, bright)),
      tube([0, -wall * 1.9 - 0.4], [-8.6, -1], 0.6, copper),
      ribs(
        [
          { z: -8.6, half: wall * 1.3, y: [-wall * 1.7, -wall * 1.1] },
          { z: -1, half: wall * 1.5, y: [-wall * 2, -wall * 1.4] },
        ],
        dark,
      ),
      // Nobody may stand where it comes back to.
      ...mirrored(box([wall * 1.9, -1.5, -0.4], [wall * 1.9 + 0.2, 1.3, 5], iron)),
      box([-wall * 2, -1.5, 4.8], [wall * 2, 1.3, 5], iron),
      box([-wall * 1.8, -4, 2.2], [wall * 1.8, -1.6, 4.8], "#6b6f58"),
    ),
    // The wheel that lifts it, and the arc that it runs on.
    ...moved([-wall * 1.9 - 1.5, -1.4, 0.4], handWheel(1.1)),
    ...inRow(7, [0, 0.32, 0.18], piece(box([-wall * 1.9 - 0.4, -3, -1.6], [-wall * 1.9, -2.8, -1.1], brass))),
  ];
}

/** A gun that loads itself. `hasClip` is one whose rounds stand on it. */
export function lightGun(muzzle: number, mount: number, size: number, hasClip = false): Piece[] {
  const clipped = { length: 2.6 * size, radius: 0.22 * size, tip: "#c9483a" };
  return [
    ...piece(
      tube([0, 0], [muzzle, mount], 0.24 * size, bright),
      box([-0.55 * size, -0.6 * size, mount], [0.55 * size, 0.6 * size, 3.6], iron),
      box([-0.35 * size, -0.35 * size, -1.6], [0.35 * size, 0.35 * size, 0.6], bright),
      box([0.55 * size, -0.2, -0.8], [0.95 * size, 0.2, -0.3], dark),
    ),
    ...moved([0, 0.75 * size, 0.6], coil(3, 0.3 * size, 7)),
    ...moved([0, 0, mount - 5], coil(4.6, 0.5 * size, 9)),
    ...(hasClip ? inRow(6, [0, 0.52 * size, 0], moved([0, size, -1.6], smallRound(clipped))) : []),
  ];
}

/** A spring along the way ahead. */
export function coil(length: number, radius: number, turns: number, color: string = bright): Piece[] {
  const parts = 8;
  const count = turns * parts;
  const wide = (2 * Math.PI * radius) / parts;
  const thick = Math.min(radius * 0.3, (length / turns) * 0.32);
  const link = piece(
    box([-wide * 0.56, radius - thick / 2, -thick / 2], [wide * 0.56, radius + thick / 2, thick / 2], color),
  );
  return Array.from({ length: count }, (_, index) => {
    return moved([0, 0, (index / count) * length], turned(Axis.z, (index / parts) * 360, link));
  }).flat();
}

function coaxial(mount: number): Piece[] {
  return [
    ...piece(
      box([-0.5, -0.6, mount + 3.6], [0.5, 0.5, mount + 8.4], dark),
      tube([0, 0], [mount - 2, mount + 3.6], 0.3, iron),
      box([-2.1, -1.8, mount + 4], [-0.6, 0.2, mount + 6.4], "#6b7048"),
    ),
    ...inRow(5, [-0.3, 0.05, 0], moved([-0.4, 0.4, mount + 4.4], smallRound({ length: 1, radius: 0.12, tip: copper }))),
  ];
}

/** A wheel to turn by hand, upright and facing the back. */
export function handWheel(radius: number): Piece[] {
  return [
    ...around(
      14,
      Axis.z,
      piece(box([-radius * 0.24, radius - 0.14, -0.12], [radius * 0.24, radius + 0.12, 0.12], bright)),
    ),
    ...around(3, Axis.z, piece(box([-0.1, 0, -0.08], [0.1, radius, 0.08], iron))),
    ...piece(tube([0, 0], [-0.8, 0.2], 0.24, dark)),
  ];
}

/** Levers, pedals, dials and the wires behind them. */
function controlsOf({ hull }: TankBuild): Piece[] {
  const front = hull.from[2] / TANK_VOXEL_METRES;
  const roof = hull.to[1] / TANK_VOXEL_METRES;
  const x = -6.5;
  const lever = (at: number): Piece[] => {
    return moved(
      [x + at, 3.6, front + 5.6],
      turned(
        Axis.x,
        14,
        piece(box([-0.13, 0, -0.13], [0.13, 5, 0.13], iron), box([-0.24, 4.6, -0.24], [0.24, 5.6, 0.24], black)),
      ),
    );
  };
  const dials = [-1.1, 0, 1.1].map((at) => tube([x + at, roof - 3.4], [front + 5.4, front + 5.7], 0.42, "#e6dfc4"));
  return [
    ...lever(-1.7),
    ...lever(1.7),
    ...piece(
      ...[-1, 0, 1].map((at) => box([x + at - 0.35, 3.4, front + 3], [x + at + 0.35, 4.5, front + 3.2], dark)),
      box([x - 2, roof - 4.2, front + 5], [x + 2, roof - 2.6, front + 5.4], black),
      ...dials,
      box([x + 2, roof - 3.6, front + 5], [x + 2.2, roof - 3.4, -hull.from[2] - 4], copper),
      // Batteries, and what puts out a fire.
      ...[0, 2.2].map((at) => box([6.4, 3.4, 3 + front + 11 + at], [9, 5.4, 4.8 + front + 11 + at], black)),
      ...[0, 2.2].map((at) => box([6.8, 5.4, 3.3 + front + 11 + at], [7.2, 5.8, 3.8 + front + 11 + at], brass)),
      drum([-8.4, 3.4, front + 14.6], 0.6, 3.2, "#d23c30"),
      drum([-8.4, 6.6, front + 14.6], 0.3, 0.6, brass),
    ),
  ];
}

/** Whoever is in a box that a shell can find them in: at a seat, or on their feet. */
function crewOf(type: TankType): InsideModel[] {
  return organsOf(type)
    .filter(({ organ }) => organ === TankOrgan.crew)
    .map((organ) => {
      const { from, to } = roomOf(organ);
      const [x, z] = [(from[0] + to[0]) / 2, (from[2] + to[2]) / 2];
      const isStanding = organ.isInTurret && x > 0;
      const isLow = to[1] - from[1] < SEATED + 3.4;
      const person = isStanding ? standing(type.make) : seated(type.make, isLow);
      const pieces = moved([x, to[1] - SEATED - 0.1, organ.isInTurret ? z : to[2] - 1.8], person);
      return { inside: Inside.crew, organ: TankOrgan.crew, isInTurret: organ.isInTurret, pieces };
    });
}

/** At the back of the turret, with its dials to the front. */
function radioIn({ turret }: TankBuild): Piece[] {
  const back = turret.to[2] / TANK_VOXEL_METRES - 1.6;
  return piece(
    box([-3.6, 1.6, back - 2.4], [3.6, 5.2, back], "#5d6672"),
    box([-3.4, 1.8, back - 2.5], [0.2, 5, back - 2.4], black),
    ...[-2.6, -1.2].flatMap((x) => [2.6, 4].map((y) => tube([x, y], [back - 2.8, back - 2.5], 0.42, "#e6dfc4"))),
    ...[1, 2, 3].map((x) => tube([x, 4.2], [back - 2.8, back - 2.4], 0.26, brass)),
    box([0.8, 2.2, back - 2.55], [3.2, 3.2, back - 2.4], copper),
    ...[-2.4, 0, 2.4].map((x) => tube([x, 5.7], [back - 1.6, back - 0.6], 0.4, "#f0b060")),
  );
}
