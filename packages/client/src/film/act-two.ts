import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

import { NightSound } from "../audio/night-voices.ts";
import { FOXTROT } from "../audio/tracks.ts";
import { Cry } from "../night/dead-voices.ts";
import { atTable, MIDDLE } from "./card-table.ts";
import { Role } from "./figure-models.ts";
import { STANDING } from "./figure-pose.ts";
import { FilmProp } from "./film-props.ts";
import { FilmSound } from "./film-sounds.ts";
import type { ShownProp } from "./film-view.ts";
import { OffStage, type Player, type Shot, TitleKind } from "./shot.ts";
import { acted, at, besides, camera, corpse, eased, Facing, held, light, since } from "./stage-craft.ts";

/** In which somebody rings the front desk, and the front desk does as it is told. */

const { harlan, volkonin, hohenlaun, porter } = Role;
const { frontDesk, dead } = OffStage;

const PHONE_TABLE = at(47.25, 0, 28.2);
const CALLER = { place: at(47.95, 0, 28.25), yaw: Facing.west } as const;
/** A receiver at the left ear. */
const AT_EAR: Position = [-0.26, 1.36, -0.17];

function onPhone(at_: Position, isLifted: boolean): ShownProp[] {
  return [
    { prop: FilmProp.sideTable, place: at_ },
    { prop: FilmProp.telephone, place: [at_[0], at_[1] + 0.84, at_[2]], yaw: Facing.east },
    ...(isLifted ? [] : [receiverOn([at_[0], at_[1] + 0.84, at_[2]])]),
  ];
}

/** Lies across its fork. */
function receiverOn([x, y, z]: Position, yaw: number = Facing.east): ShownProp {
  return { prop: FilmProp.receiver, place: [x, y + 0.17, z], yaw, roll: Math.PI / 2 };
}

const CALL: Shot = {
  seconds: 12.2,
  score: { track: FOXTROT, loudness: 0.34 },
  picture: (seconds) => {
    const caller: Player = {
      ...{ role: hohenlaun, ...CALLER, size: 0.96 },
      pose: acted(seconds, STANDING, [
        [0, { left: AT_EAR, right: [0.14, 1.24, -0.32], lean: 0.14, nod: 0.05 }],
        [8.4, { left: AT_EAR, right: [0.14, 1.24, -0.32], lean: 0.14, nod: 0.05 }],
        [9.2, { left: AT_EAR, right: [0.2, 1, -0.3], lean: 0.02, nod: -0.1 }],
      ]),
      looksAt: since(seconds, [at(47.4, 1, 28.6), [1.6, at(45.4, 1.3, 28.9)], [8.4, at(45.5, 1.56, 27.4)]]),
    };
    const { cast, props } = atTable(seconds, {
      focus: MIDDLE,
      ...{ goats: true, isRaised: true },
      turns: {
        [hohenlaun]: { isAway: true },
        [volkonin]: {
          hasNoCards: true,
          keys: [
            [0, { left: [-0.5, 1.5, -0.3], right: [0.5, 1.5, -0.3] }],
            [1.2, { left: [-0.5, 1.7, -0.2], right: [0.5, 1.7, -0.2], lean: -0.1 }],
            [2.4, { left: [-0.5, 1.5, -0.3], right: [0.5, 1.5, -0.3] }],
            [3.6, { left: [-0.5, 1.7, -0.2], right: [0.5, 1.7, -0.2], lean: -0.1 }],
            [5, {}],
          ],
        },
        [harlan]: { hasNoCards: true },
      },
    });
    return {
      view: camera(seconds, {
        from: at(45.75, 1.5, 27.3),
        to: at(46.15, 1.5, 27.5),
        look: at(48.4, 1.3, 28.05),
        degrees: 38,
        degreesTo: 34,
        over: 11,
      }),
      cast: [...cast, caller],
      props: [
        ...props,
        ...onPhone(PHONE_TABLE, true),
        held(caller, { hand: "left", prop: FilmProp.receiver, lift: 0.1, yaw: -Math.PI / 2, pitch: 0.2 }),
      ],
      lights: [light(at(46.7, 1.8, 27.6), 3, "#ffc98a", 1.05)],
    };
  },
  speeches: [
    { at: 0.8, seconds: 0.9, who: hohenlaun, text: "Front desk?" },
    { at: 2.1, seconds: 1.6, who: hohenlaun, text: "A wake-up call, please." },
    { at: 4.2, seconds: 1.1, who: hohenlaun, text: "Six o'clock." },
    { at: 6, seconds: 1.1, who: frontDesk, text: "For whom, sir?", isOnTelephone: true },
    { at: 9.2, seconds: 1.4, who: hohenlaun, text: "For everybody." },
  ],
};

const DESK_PHONE = at(25.5, 1.5, 40.3);
/** The desk was made for a taller man, so he stands on a box. */
const PORTER = { place: at(24.45, 0.4, 41), yaw: Facing.east } as const;
const BOARD = at(22.14, 1.05, 41.1);

function atDesk(isLifted: boolean): ShownProp[] {
  return [
    { prop: FilmProp.telephone, place: DESK_PHONE, yaw: Facing.west },
    ...(isLifted ? [] : [receiverOn(DESK_PHONE, Facing.west)]),
    { prop: FilmProp.guestBook, place: at(25.5, 1.5, 41.15), yaw: Facing.east },
    { prop: FilmProp.candlestick, place: at(25.55, 1.5, 42.1) },
    { prop: FilmProp.flame, place: at(25.55, 1.7, 42.1) },
    { prop: FilmProp.switchboard, place: BOARD, yaw: Facing.east },
  ];
}

const FRONT_DESK: Shot = {
  seconds: 11,
  score: { track: FOXTROT, loudness: 0.12 },
  picture: (seconds) => {
    const hasHungUp = seconds > 5;
    const clerk: Player = {
      ...{ role: porter, ...PORTER },
      pose: acted(seconds, STANDING, [
        [0, { left: AT_EAR, right: [0.2, 1.14, -0.72], lean: 0.1 }],
        [4.4, { left: AT_EAR, right: [0.2, 1.14, -0.72], lean: 0.1 }],
        [5, { left: [-0.6, 1.28, -0.72], right: [0.2, 1.14, -0.72], lean: 0.14 }],
        [5.7, { left: [-0.2, 1.18, -0.7], right: [0.2, 1.18, -0.78], lean: 0.24, nod: 0.3 }],
        [7.4, { left: [-0.2, 1.18, -0.7], right: [0.34, 1.18, -0.78], lean: 0.24, nod: 0.3 }],
        [8.2, { left: [-0.2, 1.14, -0.66], right: [0.3, 1.14, -0.7], lean: 0.04 }],
      ]),
      looksAt: since(seconds, [at(27.5, 1.4, 40.2), [5, at(25.5, 1.5, 41.15)], [7.6, at(27.4, 1.6, 42.1)]]),
    };
    return {
      view: camera(seconds, {
        from: at(27.7, 2, 42.3),
        to: at(27.2, 1.95, 42),
        look: at(24.4, 1.75, 41.02),
        degrees: 38,
        degreesTo: 34,
        over: 10,
      }),
      cast: [clerk],
      props: [
        ...atDesk(!hasHungUp),
        ...(hasHungUp
          ? []
          : [held(clerk, { hand: "left", prop: FilmProp.receiver, lift: 0.1, yaw: -Math.PI / 2, pitch: 0.2 })]),
      ],
      lights: [light(at(25.9, 2.2, 41.7), 2.8, "#ffc27a", 0.5), light(at(23, 2.6, 41), 2.4, "#ff9d5a", 0.4)],
    };
  },
  speeches: [
    { at: 0.6, seconds: 1.3, who: porter, text: "For everybody, sir?" },
    { at: 2.6, seconds: 1.3, who: hohenlaun, text: "For EVERYBODY!", isOnTelephone: true },
    { at: 8.3, seconds: 1.7, who: porter, text: "It does say everybody." },
  ],
  cues: [
    { at: 4.98, does: ({ sounds }) => sounds?.play(FilmSound.hook, DESK_PHONE) },
    { at: 6.4, does: ({ sounds }) => sounds?.play(FilmSound.tap, DESK_PHONE) },
  ],
};

/** When the plug goes in, and how quickly the lamps come on that nobody has seen on before. */
const PLUGGED_SECONDS = 3.1;
const LAMP_EVERY = 0.075;

const SWITCHBOARD: Shot = {
  seconds: 6.6,
  score: null,
  picture: (seconds) => {
    const into = eased(seconds, 0.7, PLUGGED_SECONDS);
    const [x, y, z] = at(22.24, 1.18, 41.1);
    const plug: Position = [x + (1 - into) * 0.34, y + (1 - into) * 0.12, z + (1 - into) * 0.2];
    const clerk: Player = { role: porter, place: at(23.0, 0, 41.5), yaw: Facing.west, pose: STANDING };
    const [atX, atY, atZ] = besides(clerk, [0, 0, 0]);
    // The hand follows the plug.
    const right: Position = [atZ - plug[2] + 0.02, plug[1] - atY, plug[0] - atX + 0.05];
    const lit = Math.floor((seconds - PLUGGED_SECONDS - 0.35) / LAMP_EVERY);
    const lamps = Array.from({ length: 21 }, (_, index): ShownProp => {
      const [column, row] = [index % 7, Math.floor(index / 7)];
      return {
        prop: FilmProp.boardLamp,
        place: at(22.09 + 0.09, 1.05 + (11.1 - row * 2.7) * 0.06, 41.1 + (-6.9 + column * 2.3) * 0.06),
      };
    });
    const isDip = seconds > PLUGGED_SECONDS && seconds < PLUGGED_SECONDS + 0.5 && Math.floor(seconds * 14) % 2 === 0;
    return {
      view: camera(seconds, {
        from: at(23.05, 1.62, 40.62),
        to: at(22.8, 1.5, 40.8),
        look: at(22.2, 1.3, 41.12),
        lookTo: at(22.15, 1.24, 41.06),
        degrees: 44,
        over: 6,
      }),
      cast: [{ ...clerk, pose: { ...STANDING, right, lean: 0.16 }, looksAt: plug }],
      props: [
        ...atDesk(false),
        { prop: FilmProp.plug, place: plug, yaw: Facing.east },
        ...lamps.slice(0, Math.max(0, lit)),
      ],
      lights: [
        light(at(22.9, 1.9, 40.9), 1.7, "#ffc27a", isDip ? 0.05 : 0.55),
        ...(lit > 0 ? [light(at(22.5, 1.5, 41.1), 1.6, "#ff8a3a", Math.min(1, lit / 21) * 0.7)] : []),
      ],
      isDark: isDip,
    };
  },
  titles: [{ at: 0.8, until: 3.4, kind: TitleKind.label, lines: ["Room 0. Staff, deceased."] }],
  cues: [
    { at: PLUGGED_SECONDS - 0.05, does: ({ sounds }) => sounds?.play(FilmSound.hook) },
    { at: PLUGGED_SECONDS + 0.05, does: ({ sounds }) => sounds?.night(NightSound.fuse) },
    { at: PLUGGED_SECONDS + 0.3, does: ({ sounds }) => sounds?.play(FilmSound.purr) },
  ],
};

const CELLAR = -5;
const MORGUE_TABLE = at(3.7, CELLAR, 7.3);
const DRAWER = at(1.5, CELLAR, 6.5);

const MORGUE: Shot = {
  seconds: 11.4,
  picture: (seconds) => {
    const walk = eased(seconds, 5.6, 7);
    const [x, y, z] = DRAWER;
    const feet: Position = [x + walk * 1.45, y, z + walk * 0.45];
    const isUp = seconds > 7.6;
    const action = seconds < 5.5 ? ZombieAction.rise : ZombieAction.walk;
    const ear = besides({ place: feet, yaw: Facing.east - 0.35 }, [0.3, 1.52, -0.12]);
    return {
      view: camera(seconds, {
        from: at(7.4, CELLAR + 1.75, 9.2),
        to: at(6.3, CELLAR + 1.6, 8.4),
        look: at(3.1, CELLAR + 1.1, 7),
        degrees: 44,
        degreesTo: 38,
        over: 9,
      }),
      props: [
        ...onPhone(MORGUE_TABLE, isUp),
        ...(isUp ? [{ prop: FilmProp.receiver, place: ear, yaw: Facing.south, roll: 0.15 }] : []),
      ],
      dead: seconds > 3.4 ? [corpse(3, feet, Facing.east - 0.35, { action })] : [],
      lights: [light(at(5, CELLAR + 2.4, 8), 4.5, "#b9d0e0", 0.75)],
    };
  },
  speeches: [{ at: 8.7, seconds: 1.8, who: dead, text: "(Speaking.)", isSilent: true }],
  cues: [
    { at: 0.4, does: ({ sounds }) => sounds?.night(NightSound.farTelephone, MORGUE_TABLE) },
    { at: 3.4, does: ({ sounds }) => sounds?.night(NightSound.drawer, DRAWER) },
    { at: 7.6, does: ({ sounds }) => sounds?.play(FilmSound.hook, MORGUE_TABLE) },
    { at: 8.7, does: ({ sounds }) => sounds?.cry(Cry.groan, MORGUE_TABLE) },
  ],
};

/** Each of them has a drawer, and none of them is late. */
const DRAWERS: Shot = {
  seconds: 3.8,
  picture: (seconds) => ({
    view: camera(seconds, {
      from: at(39.6, CELLAR + 1.9, 8.6),
      to: at(37.8, CELLAR + 1.6, 7.4),
      look: at(30.5, CELLAR + 1, 1.6),
      degrees: 42,
      over: 3.8,
    }),
    dead: [23, 26, 29, 34, 37]
      .map((east, index) => ({ east, when: 0.3 + (4 - index) * 0.42, id: index + 4 }))
      .filter(({ when }) => seconds > when)
      .map(({ east, id }) => corpse(id, at(east + 0.5, CELLAR, 1.5), Facing.south, { action: ZombieAction.rise })),
    lights: [light(at(36, CELLAR + 2.4, 4), 6, "#a9c4d8", 0.4), light(at(28, CELLAR + 2.4, 4), 6, "#a9c4d8", 0.35)],
  }),
  cues: [0, 1, 2, 3, 4].map((index) => ({
    at: 0.3 + index * 0.42,
    does: ({ sounds }) => sounds?.night(NightSound.drawer, at(37 - index * 3, CELLAR, 1.5)),
  })),
};

/** The lamps of the corridor go out four times, and each time that they come back, somebody has come closer. */
const BLINKS = [
  { from: 1.8, to: 2.3 },
  { from: 3.6, to: 4.05 },
  { from: 5.2, to: 5.6 },
  { from: 6.7, to: 7.6 },
] as const;
const QUEUE: readonly (readonly [east: number, south: number])[][] = [
  [],
  [[45.4, 21]],
  [
    [45.1, 28],
    [46.1, 26.5],
    [45.6, 24],
    [44.9, 22],
  ],
  [
    [45.5, 37.6],
    [44.8, 36.2],
    [46.3, 35.6],
    [45.4, 34],
    [46, 32],
    [44.9, 31],
  ],
  [],
];

const CORRIDOR: Shot = {
  seconds: 7.6,
  score: { track: FOXTROT, loudness: 0.07 },
  opensDoor: true,
  picture: (seconds) => {
    const isDark = BLINKS.some(({ from, to }) => seconds >= from && seconds < to);
    const scene = BLINKS.filter(({ from }) => seconds >= from).length;
    const kinds = [
      ZombieKind.guest,
      ZombieKind.runner,
      ZombieKind.guest,
      ZombieKind.porter,
      ZombieKind.guest,
      ZombieKind.guest,
    ];
    return {
      view: camera(seconds, {
        from: at(45.6, 6.6, 41.5),
        to: at(45.6, 6.55, 40.6),
        look: at(45.5, 6.2, 30),
        degrees: 44,
        over: 7.6,
      }),
      dead: (QUEUE[scene] ?? []).map(([east, south], index) =>
        corpse(scene * 10 + index, at(east, 5, south), Facing.south, {
          kind: kinds[index] ?? ZombieKind.guest,
          action: ZombieAction.freeze,
        }),
      ),
      isDark,
      lights: isDark ? [] : [light(at(45.5, 7.2, 38.5), 4, "#ffb45a", 0.34)],
    };
  },
  cues: [
    ...BLINKS.map(
      ({ from }) =>
        ({ at: from, does: ({ sounds }) => sounds?.night(NightSound.creak) }) satisfies NonNullable<
          Shot["cues"]
        >[number],
    ),
    ...BLINKS.slice(0, 3).map(
      ({ to }) =>
        ({ at: to, does: ({ sounds }) => sounds?.night(NightSound.caught) }) satisfies NonNullable<
          Shot["cues"]
        >[number],
    ),
  ],
};

export const ACT_TWO: readonly Shot[] = [CALL, FRONT_DESK, SWITCHBOARD, MORGUE, DRAWERS, CORRIDOR];
