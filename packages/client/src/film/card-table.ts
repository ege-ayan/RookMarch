import type { Position } from "@rookmarch/shared/movement/collision";

import { Role } from "./figure-models.ts";
import { type Pose, SITTING } from "./figure-pose.ts";
import { FilmProp } from "./film-props.ts";
import type { ShownProp, WornProp } from "./film-view.ts";
import type { Player } from "./shot.ts";
import { acted, at, besides, Facing, held, type Key } from "./stage-craft.ts";

/** Those who play for the war. */
export type General = typeof Role.harlan | typeof Role.thistlewood | typeof Role.volkonin | typeof Role.hohenlaun;
const GENERALS = [Role.harlan, Role.thistlewood, Role.volkonin, Role.hohenlaun] as const;

type Seat = { place: Position; yaw: number; size: number; manner: Pose };

export const SEATS: Readonly<Record<General, Seat>> = {
  // Leans back, as if the chair were his as well.
  [Role.harlan]: {
    ...{ place: at(55.35, 0, 27.5), yaw: Facing.west, size: 1.04 },
    manner: { ...SITTING, lean: -0.06, sway: -0.05, left: [-0.36, 1.05, -0.48], right: [0.2, 1.16, -0.42] },
  },
  // Sits as he was taught to, some fifty years ago.
  [Role.thistlewood]: {
    ...{ place: at(53.5, 0, 25.65), yaw: Facing.south, size: 1 },
    manner: { ...SITTING, lean: -0.02, nod: -0.06, left: [-0.24, 1.16, -0.38], right: [0.18, 1.16, -0.42] },
  },
  // Takes up two places.
  [Role.volkonin]: {
    ...{ place: at(53.5, 0, 29.35), yaw: Facing.north, size: 1.1 },
    manner: { ...SITTING, lean: 0.12, left: [-0.42, 0.98, -0.44], right: [0.24, 1.1, -0.44] },
  },
  // Would like to be under the table.
  [Role.hohenlaun]: {
    ...{ place: at(51.65, 0, 27.5), yaw: Facing.east, size: 0.96 },
    manner: { ...SITTING, lean: 0.26, nod: 0.02, left: [-0.12, 1.12, -0.42], right: [0.12, 1.14, -0.42] },
  },
};

export const CIGAR: WornProp = { prop: FilmProp.cigar, off: [0.7, 1.3, -2] };
export const MONOCLE: WornProp = { prop: FilmProp.monocle, off: [0.92, 3.2, -2.35], turn: [Math.PI / 2, 0, 0] };
export const USUAL_WEAR: Readonly<Record<General, readonly WornProp[]>> = {
  [Role.harlan]: [CIGAR],
  [Role.thistlewood]: [],
  [Role.volkonin]: [],
  [Role.hohenlaun]: [MONOCLE],
};

/** Where the eyes of somebody are who sits there. */
export function faceOf(general: General): Position {
  return besides(SEATS[general], [0, 1.52, -0.1]);
}

export const TABLE_TOP = 1;
export const MIDDLE = at(53.5, TABLE_TOP, 27.5);

/** What somebody does who does not just sit there. */
export type Turn = {
  keys?: readonly Key[];
  looksAt?: Position;
  wears?: readonly WornProp[];
  /** Their cards are not in their hand. */
  hasNoCards?: boolean;
  isAway?: boolean;
};

export type Table = {
  turns?: Partial<Record<General, Turn>>;
  /** What everybody looks at who does not look at something else. */
  focus: Position;
  goats?: boolean;
  /** Harlan's stack lies in the middle. */
  isRaised?: boolean;
};

/** Everybody at the table, and what is on it. */
export function atTable(
  seconds: number,
  { turns = {}, focus, goats = false, isRaised = false }: Table,
): {
  cast: Player[];
  props: ShownProp[];
} {
  const cast: Player[] = [];
  const props: ShownProp[] = [...still(), ...stakes(isRaised), ...(goats ? herd() : [])];
  for (const role of GENERALS) {
    const { manner, ...seat } = SEATS[role];
    const {
      keys = [],
      looksAt = focus,
      wears = USUAL_WEAR[role],
      hasNoCards = false,
      isAway = false,
    } = turns[role] ?? {};
    props.push({ prop: FilmProp.cushion, place: besides(seat, [0, 0.5, 0.1]) });
    if (isAway) {
      continue;
    }
    const player: Player = { role, ...seat, pose: acted(seconds, manner, keys), looksAt, wears };
    cast.push(player);
    if (!hasNoCards) {
      props.push(held(player, { hand: "right", prop: FilmProp.fan, lift: -0.02, pitch: 0.12 }));
    }
    if (role === Role.thistlewood) {
      props.push(held(player, { hand: "left", prop: FilmProp.teacup, lift: 0.03 }));
    }
  }
  return { cast, props };
}

/** What stays where it is all evening. */
function still(): ShownProp[] {
  return [
    { prop: FilmProp.europe, place: MIDDLE },
    { prop: FilmProp.bottle, place: at(54.55, TABLE_TOP, 28.55) },
    { prop: FilmProp.glass, place: at(54.3, TABLE_TOP, 28.75) },
    { prop: FilmProp.glass, place: at(54.72, TABLE_TOP, 26.75) },
    { prop: FilmProp.glass, place: at(52.35, TABLE_TOP, 26.45) },
    { prop: FilmProp.candlestick, place: at(52.35, TABLE_TOP, 28.7) },
    { prop: FilmProp.flame, place: at(52.35, TABLE_TOP + 0.2, 28.7) },
    { prop: FilmProp.sideTable, place: at(49, 0, 25.3) },
    { prop: FilmProp.gramophone, place: at(49, 0.84, 25.3), yaw: -2.3 },
    { prop: FilmProp.record, place: at(49, 1, 25.3) },
  ];
}

const CHIPS: readonly (readonly [east: number, south: number])[] = [
  [54.65, 27.3],
  [54.6, 27.7],
  [53.1, 26.35],
  [53, 28.7],
  [52.4, 27.2],
];

function stakes(isRaised: boolean): ShownProp[] {
  return CHIPS.map(([east, south], index) => {
    const place = index === 0 && isRaised ? at(53.35, TABLE_TOP + 0.02, 27.1) : at(east, TABLE_TOP, south);
    return { prop: FilmProp.chips, place, yaw: index * 1.7 };
  });
}

export const GOATS: readonly Position[] = [at(53.98, TABLE_TOP + 0.02, 28.12), at(54.2, TABLE_TOP + 0.02, 28.3)];

export function herd(): ShownProp[] {
  return GOATS.map((place, index) => ({ prop: FilmProp.goat, place, yaw: 2.5 - index * 0.9 }));
}
