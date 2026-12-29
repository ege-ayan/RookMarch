import type { HitBox } from "../combat/boxes.ts";
import type { Position } from "../movement/collision.ts";
import { Team } from "../team.ts";
import { TankKind, type TankType } from "./tank-kinds.ts";

/** How a tank is put together, in metres. */
export type TankBuild = {
  /** What the turret turns about, from the middle of the underside. */
  ring: Position;
  /** From the ring: what the gun tilts about, and its length from there. */
  gun: { up: number; ahead: number; length: number };
  /** From the ring: where the gunner looks out of the hatch. */
  hatch: Position;
  /** From the middle of the underside: where whoever drives looks out, if they are not shut in. */
  wheel: Position | null;
  /** What can be hit of the hull, from the middle of the underside, and of the turret, from the ring. */
  hull: HitBox;
  turret: HitBox;
};

/** A box that no line goes through. */
const NOTHING: HitBox = { from: [0, 0, 0], to: [0, 0, 0] };
const SHUT_IN = { wheel: null } as const;
const HATCH: Position = [0.35, 1.45, 0.35];

/** Tall, with its turret in the middle. */
const SHERMAN: TankBuild = {
  ring: [0, 1.95, -0.25],
  gun: { up: 0.42, ahead: 0.95, length: 2.7 },
  hatch: HATCH,
  ...SHUT_IN,
  hull: { from: [-1.4, 0.25, -2.9], to: [1.4, 1.95, 2.9] },
  turret: { from: [-1, 0, -1.1], to: [1, 0.95, 1.5] },
};
const PANZER_4: TankBuild = {
  ring: [0, 1.75, -0.2],
  gun: { up: 0.42, ahead: 0.9, length: 3.3 },
  hatch: [0, 1.5, 0.55],
  ...SHUT_IN,
  hull: { from: [-1.5, 0.25, -2.9], to: [1.5, 1.75, 2.9] },
  turret: { from: [-1.1, 0, -1], to: [1.1, 0.85, 1.5] },
};

const BUILDS: Readonly<Record<TankKind, Readonly<Record<Team, TankBuild>>>> = {
  [TankKind.medium]: {
    [Team.allies]: SHERMAN,
    [Team.axis]: PANZER_4,
    /** Low, with its turret far ahead. */
    [Team.comintern]: {
      ring: [0, 1.6, -0.85],
      gun: { up: 0.42, ahead: 1, length: 3.4 },
      hatch: [-0.35, 1.45, 0.4],
      ...SHUT_IN,
      hull: { from: [-1.45, 0.25, -2.95], to: [1.45, 1.6, 2.95] },
      turret: { from: [-0.95, 0, -1.2], to: [0.95, 0.9, 1.3] },
    },
  },
  [TankKind.heavy]: {
    /** The turret hangs far over its ring at the back. */
    [Team.allies]: {
      ring: [0, 1.65, -0.55],
      gun: { up: 0.46, ahead: 1.1, length: 3.6 },
      hatch: [0.45, 1.5, 0.3],
      ...SHUT_IN,
      hull: { from: [-1.6, 0.25, -3], to: [1.6, 1.65, 3.1] },
      turret: { from: [-1.15, 0, -1.2], to: [1.15, 0.95, 2.1] },
    },
    [Team.axis]: {
      ring: [0, 1.9, 0.05],
      gun: { up: 0.45, ahead: 1.1, length: 3.9 },
      hatch: [-0.5, 1.6, 0.6],
      ...SHUT_IN,
      hull: { from: [-1.6, 0.25, -3], to: [1.6, 1.9, 3] },
      turret: { from: [-1.15, 0, -1.1], to: [1.15, 0.95, 1.8] },
    },
    [Team.comintern]: {
      ring: [0, 1.7, -0.75],
      gun: { up: 0.45, ahead: 1.1, length: 3.9 },
      hatch: [-0.4, 1.5, 0.5],
      ...SHUT_IN,
      hull: { from: [-1.5, 0.25, -3.1], to: [1.5, 1.7, 3.1] },
      turret: { from: [-1.1, 0, -1.2], to: [1.1, 0.9, 1.9] },
    },
  },
  [TankKind.flak]: {
    [Team.allies]: {
      ...SHERMAN,
      gun: { up: 0.65, ahead: 0.6, length: 2.5 },
      hatch: [0, 1.6, 0.6],
      turret: { from: [-1.1, 0, -1.2], to: [1.1, 1.25, 1.5] },
    },
    [Team.axis]: {
      ...PANZER_4,
      gun: { up: 0.62, ahead: 0.5, length: 2.4 },
      hatch: [0, 1.5, 0.6],
      turret: { from: [-1.2, 0, -1.2], to: [1.2, 1.2, 1.2] },
    },
    /** Its crew stands in a box at the back of a light tank. */
    [Team.comintern]: {
      ring: [0, 1.35, 0.95],
      gun: { up: 0.75, ahead: 0.5, length: 2.9 },
      hatch: [-0.5, 1.45, 0.5],
      ...SHUT_IN,
      hull: { from: [-1.35, 0.2, -2.6], to: [1.35, 1.35, 2.8] },
      turret: { from: [-1.2, 0, -1.3], to: [1.2, 1.2, 1.5] },
    },
  },
  /** The turret is no more than the mount of a machine gun, which nobody can hit. */
  [TankKind.car]: {
    /** A jeep, with its gun on a post between the seats. */
    [Team.allies]: {
      ring: [0, 0.8, 0.55],
      gun: { up: 0.95, ahead: 0.1, length: 1.1 },
      hatch: [0, 1.25, 0.5],
      wheel: [-0.4, 1.5, 0.15],
      hull: { from: [-0.8, 0.25, -1.65], to: [0.8, 0.95, 1.65] },
      turret: NOTHING,
    },
    /** A motorcycle, whose gunner sits in the sidecar. */
    [Team.axis]: {
      ring: [0.38, 0.6, -0.35],
      gun: { up: 0.35, ahead: 0.1, length: 1.1 },
      hatch: [0, 0.72, 0.55],
      wheel: [-0.4, 1.62, 0.24],
      hull: { from: [-0.65, 0.15, -1.15], to: [0.85, 0.75, 1.15] },
      turret: NOTHING,
    },
    /** A lorry with four Maxim guns on its bed. */
    [Team.comintern]: {
      ring: [0, 1.15, 1.15],
      gun: { up: 0.8, ahead: 0.15, length: 1 },
      hatch: [0, 1.4, 0.65],
      wheel: [-0.4, 1.75, -0.35],
      hull: { from: [-1, 0.3, -2.6], to: [1, 1.15, 2.6] },
      turret: NOTHING,
    },
  },
};

export function tankBuild({ kind, make }: TankType): TankBuild {
  return BUILDS[kind][make];
}
