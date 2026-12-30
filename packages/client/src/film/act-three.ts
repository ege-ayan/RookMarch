import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

import { NightSound } from "../audio/night-voices.ts";
import { FOXTROT, ONSLAUGHT } from "../audio/tracks.ts";
import { Cry } from "../night/dead-voices.ts";
import { muzzleBurst } from "../play/burst-looks.ts";
import { atTable, CIGAR, faceOf, MIDDLE, SEATS, TABLE_TOP } from "./card-table.ts";
import { Role } from "./figure-models.ts";
import { running, SITTING, STANDING } from "./figure-pose.ts";
import { FilmProp } from "./film-props.ts";
import { FilmSound } from "./film-sounds.ts";
import type { ShownProp } from "./film-view.ts";
import { OffStage, type Player, type Shot, TitleKind } from "./shot.ts";
import {
  acted,
  along,
  at,
  besides,
  camera,
  corpse,
  eased,
  Facing,
  held,
  light,
  runner,
  since,
  yawTowards,
} from "./stage-craft.ts";

/** In which the front desk rings back. */

const { harlan, thistlewood, volkonin, hohenlaun, driverOne, driverTwo, driverThree, driverFour } = Role;
const { frontDesk } = OffStage;

/** A leaf of the door turns about its outer edge. */
const DOORWAY = { west: at(50, 0, 23.2), east: at(54, 0, 23.2) } as const;
function doorLeaves(open: number): ShownProp[] {
  return [
    { prop: FilmProp.doorLeaf, place: DOORWAY.west, yaw: open * 1.7 },
    { prop: FilmProp.doorLeaf, place: DOORWAY.east, yaw: Math.PI - open * 1.7 },
  ];
}

const GLASS_UP: Position = [0.22, 1.5, -0.55];

const TOAST: Shot = {
  seconds: 5.4,
  score: { track: FOXTROT, loudness: 0.62, from: 33.1 },
  picture: (seconds) => {
    const { cast, props } = atTable(seconds, {
      focus: seconds < 2.6 ? faceOf(harlan) : MIDDLE,
      ...{ goats: true, isRaised: true },
      turns: {
        [harlan]: {
          hasNoCards: true,
          looksAt: at(52.5, 1.6, 27.2),
          keys: [
            [0.2, { right: GLASS_UP, lean: 0.04 }],
            [2.7, { right: [0.22, 1.66, -0.62], lean: 0.1 }],
            [3.6, { right: [0.12, 1.46, -0.26], nod: -0.2 }],
          ],
        },
        [volkonin]: {
          hasNoCards: true,
          keys: [
            [1.4, { right: [0.24, 1.1, -0.44] }],
            [2.5, { right: [0.24, 1.62, -0.6], lean: 0.2 }],
            [3.5, { right: [0.12, 1.46, -0.26], nod: -0.25 }],
          ],
        },
        [thistlewood]: {
          keys: [
            [1.6, {}],
            [2.6, { left: [-0.22, 1.5, -0.5] }],
            [3.6, { left: [-0.08, 1.4, -0.26] }],
          ],
        },
        [hohenlaun]: { isAway: true },
      },
    });
    const glasses = cast
      .filter(({ role }) => role === harlan || role === volkonin)
      .map((player) => held(player, { hand: "right", prop: FilmProp.glass, lift: 0.02 }));
    return {
      view: camera(seconds, {
        from: at(50.6, 1.9, 30.2),
        to: at(51, 1.8, 29.8),
        look: at(54, 1.25, 27.2),
        degrees: 42,
        over: 5,
      }),
      cast,
      props: [...props, ...glasses, ...doorLeaves(0)],
      lights: [light(at(53, 2, 28.4), 3.4, "#ffc98a", 0.3)],
    };
  },
  speeches: [{ at: 0.9, seconds: 1.7, who: harlan, text: "Fellas. To 1945." }],
  cues: [
    { at: 2.8, does: ({ sounds }) => sounds?.play(FilmSound.clink) },
    { at: 4.3, does: ({ sounds }) => sounds?.night(NightSound.knock, at(52, 1.5, 24)) },
  ],
};

const ROOM_SERVICE: Shot = {
  seconds: 8.6,
  picture: (seconds) => {
    const { cast, props } = atTable(seconds, {
      focus: at(52.4, 1.5, 24),
      ...{ goats: true, isRaised: true },
      turns: {
        [harlan]: { hasNoCards: true },
        [volkonin]: { hasNoCards: true },
        [thistlewood]: {
          looksAt: seconds < 3.6 ? MIDDLE : faceOf(harlan),
          keys: [
            [3, {}],
            [3.7, { nod: -0.12 }],
            [6.4, { nod: -0.12 }],
          ],
        },
        [hohenlaun]: { isAway: true },
      },
    });
    return {
      view: camera(seconds, {
        from: at(54.35, 1.95, 30.6),
        to: at(54.15, 1.8, 29.7),
        look: at(52.9, 1.35, 25),
        degrees: 42,
        degreesTo: 36,
        over: 8,
      }),
      cast,
      props: [...props, ...doorLeaves(eased(seconds, 6.6, 8.6) * 0.7)],
      lights: [light(at(53.4, 2.1, 27), 3, "#ffc98a", 0.34)],
    };
  },
  speeches: [
    { at: 0.8, seconds: 1.8, who: harlan, text: "Did anybody order room service?" },
    { at: 3.5, seconds: 1.4, who: thistlewood, text: "That will be the ice." },
    { at: 5.4, seconds: 0.7, who: thistlewood, text: "Come in!" },
  ],
  cues: [{ at: 6.6, does: ({ sounds }) => sounds?.play(FilmSound.hinges, DOORWAY.west) }],
};

/** When something drops into the glass that he holds over his shoulder. */
const SERVED_SECONDS = 5.5;

const ICE: Shot = {
  seconds: 12.4,
  score: { track: FOXTROT, loudness: 0.34 },
  picture: (seconds) => {
    const near = eased(seconds, 0, 3.6);
    const waiter = corpse(9, along(at(52.6, 0, 22.4), at(53.05, 0, 24.75), near), Facing.south, {
      kind: ZombieKind.guest,
      action: seconds > 4.2 && seconds < SERVED_SECONDS + 0.5 ? ZombieAction.plead : ZombieAction.walk,
    });
    const isServed = seconds >= SERVED_SECONDS;
    const { cast, props } = atTable(seconds, {
      focus: at(53.1, 1.6, 24.8),
      ...{ goats: true, isRaised: true },
      turns: {
        [hohenlaun]: { isAway: true },
        [harlan]: { hasNoCards: true },
        [volkonin]: { hasNoCards: true },
        [thistlewood]: {
          hasNoCards: true,
          looksAt: since(seconds, [at(54.4, 1.45, 27.6), [7, at(53.7, 1.24, 26.2)], [9.7, at(53.2, 1.5, 28.2)]]),
          keys: [
            [0.8, { right: [0.18, 1.16, -0.42] }],
            [1.7, { right: [0.42, 1.5, -0.1], tilt: 0.06 }],
            [6.2, { right: [0.42, 1.5, -0.1], tilt: 0.06 }],
            [7, { right: [0.16, 1.24, -0.44], lean: 0.04 }],
            [9.2, { right: [0.16, 1.24, -0.44], lean: 0.08, nod: 0.06 }],
          ],
        },
      },
    });
    const [drinker] = cast.filter(({ role }) => role === thistlewood);
    const drink = drinker === undefined ? [] : [held(drinker, { hand: "right", prop: FilmProp.glass, lift: 0.02 })];
    const [glass] = drink;
    const gift =
      glass === undefined || seconds < SERVED_SECONDS - 0.22
        ? []
        : [
            {
              prop: FilmProp.fingers,
              size: 0.62,
              place: [
                glass.place[0],
                glass.place[1] + 0.11 + Math.max(0, SERVED_SECONDS - seconds) * 1.6,
                glass.place[2],
              ] as const,
              pitch: 1.2,
            },
          ];
    return {
      view: camera(seconds, {
        ...{ from: at(53.2, 1.45, 27.5), to: at(53.35, 1.42, 27.2), look: at(53.25, 1.5, 25.4) },
        ...{ degrees: 36, degreesTo: 33, over: 8 },
      }),
      cast,
      props: [...props, ...drink, ...gift, ...doorLeaves(0.7 + 0.3 * eased(seconds, 0, 1.4))],
      dead: [waiter],
      lights: [
        light(at(53.6, 1.7, 26.7), 2.4, "#ffc98a", 0.42),
        light(at(52.4, 2.1, 23.6), 3, "#7f9cc0", isServed ? 0.5 : 0.35),
      ],
    };
  },
  speeches: [
    { at: 1.7, seconds: 0.9, who: thistlewood, text: "Just two lumps." },
    { at: 3.4, seconds: 1.3, who: thistlewood, text: "There's a good chap." },
    { at: 9.9, seconds: 1.4, who: thistlewood, text: "This is not ice." },
  ],
  cues: [
    { at: 2.6, does: ({ sounds }) => sounds?.cry(Cry.wheeze, at(53, 1.6, 24.6)) },
    { at: SERVED_SECONDS, does: ({ sounds }) => sounds?.play(FilmSound.plop) },
    { at: SERVED_SECONDS + 0.04, does: ({ sounds }) => sounds?.play(FilmSound.clink) },
  ],
};

const CIGAR_FALLS = 1.5;

const SPEECHLESS: Shot = {
  seconds: 2.9,
  score: null,
  picture: (seconds) => {
    const drop = Math.max(0, seconds - CIGAR_FALLS);
    const mouth = at(55.02, 1.42, 27.35);
    return {
      view: camera(seconds, { from: at(54.05, 1.5, 27), look: at(55.35, 1.42, 27.45), degrees: 34, over: 3 }),
      ...(() => {
        const { cast, props } = atTable(seconds, {
          focus: at(53.1, 1.6, 24.8),
          ...{ goats: true, isRaised: true },
          turns: {
            [harlan]: {
              hasNoCards: true,
              wears: drop > 0 ? [] : [CIGAR],
              keys: [
                [0.6, {}],
                [1.3, { nod: -0.06, lean: -0.12 }],
              ],
            },
            [hohenlaun]: { isAway: true },
          },
        });
        const cigar: ShownProp = {
          prop: FilmProp.cigar,
          place: [mouth[0] - drop * 0.3, mouth[1] - drop * drop * 5, mouth[2]],
          yaw: Facing.west,
          pitch: -drop * 5,
        };
        return { cast, props: [...props, ...(drop > 0 && drop < 0.4 ? [cigar] : [])] };
      })(),
      lights: [light(at(54.4, 1.6, 27.3), 2.4, "#ffc98a", 0.45)],
    };
  },
  cues: [
    { at: 0.05, does: ({ sounds }) => sounds?.play(FilmSound.scratch) },
    { at: CIGAR_FALLS + 0.35, does: ({ sounds }) => sounds?.play(FilmSound.tap) },
  ],
};

/** Where they stop to let him finish. */
const CLOSING_IN = [
  [49.2, 27.5],
  [50, 28.9],
  [50.6, 27.4],
] as const;

const CANCEL: Shot = {
  seconds: 8.4,
  picture: (seconds) => {
    const caller: Player = {
      ...{ role: hohenlaun, place: at(47.95, 0, 28.25), yaw: Facing.west, size: 0.96 },
      pose: acted(seconds, STANDING, [
        [0, { left: [-0.26, 1.36, -0.17], right: [-0.1, 1.36, -0.24], lean: 0.18 }],
        [6.2, { left: [-0.26, 1.36, -0.17], right: [-0.1, 1.36, -0.24], lean: 0.18 }],
        [6.8, { left: [-0.26, 1.36, -0.17], right: [-0.1, 1.36, -0.24], lean: 0, nod: -0.12 }],
      ]),
      looksAt: since(seconds, [at(49.4, 1.5, 25.8), [1.4, at(45.6, 1.4, 28.4)], [6.4, at(45.6, 1.5, 27.3)]]),
    };
    const come = CLOSING_IN.map(([east, south], index) =>
      runner(20 + index, { from: at(51 + index * 0.5, 0, 22.6 - index), to: at(east, 0, south), speed: 0.95, seconds }),
    );
    return {
      view: camera(seconds, {
        from: at(45.85, 1.5, 27.5),
        to: at(46.2, 1.48, 27.6),
        look: at(48.4, 1.32, 27.95),
        degrees: 38,
        degreesTo: 33,
        over: 8,
        shake: 0.004,
      }),
      cast: [caller],
      props: [
        { prop: FilmProp.sideTable, place: at(47.25, 0, 28.2) },
        { prop: FilmProp.telephone, place: at(47.25, 0.84, 28.2), yaw: Facing.east },
        held(caller, { hand: "left", prop: FilmProp.receiver, lift: 0.1, yaw: -Math.PI / 2, pitch: 0.2 }),
        { prop: FilmProp.europe, place: MIDDLE },
        ...doorLeaves(1),
      ],
      dead: come,
      lights: [light(at(46.7, 1.8, 27.6), 3, "#ffc98a", 1), light(at(52, 2.2, 24.5), 4, "#7f9cc0", 0.4)],
    };
  },
  speeches: [
    { at: 0.9, seconds: 2.2, who: hohenlaun, text: "I would like to cancel the wake-up call." },
    { at: 3.8, seconds: 2.4, who: frontDesk, text: "I am afraid it has already gone out, sir.", isOnTelephone: true },
  ],
  cues: [
    { at: 0.2, does: ({ sounds }) => sounds?.cry(Cry.groan, at(52, 1.5, 24)) },
    { at: 6.9, does: ({ sounds }) => sounds?.cry(Cry.snarl, at(51, 1.5, 25)) },
  ],
};

const flickers = (seconds: number): boolean => Math.sin(seconds * 23) + Math.sin(seconds * 37) > 1.1;

/** When Harlan fires, out of a pistol that was meant for the last hand. */
const SHOTS = [1.1, 1.5, 1.9, 2.6, 3.1, 3.5] as const;
/** Past the camera, and out of the window. */
const EXIT = at(61.2, 0, 26.5);

const CHAOS: Shot = {
  seconds: 6.6,
  score: { track: ONSLAUGHT, loudness: 0.85, from: 15.3 },
  picture: (seconds) => {
    const phase = seconds * 13;
    const flee = (from: Position, delay: number): { place: Position; yaw: number } => {
      const share = Math.min(1, Math.max(0, seconds - delay) / 2);
      const place = along(from, EXIT, share);
      return { place, yaw: yawTowards(from, EXIT) };
    };
    const shooter: Player = {
      ...{ role: harlan, place: at(56, 0, 30.5), yaw: yawTowards(at(56, 0, 30.5), at(53, 0, 24.5)), size: 1.04 },
      pose: { ...STANDING, lean: 0.12, right: [0.12, 1.42, -0.62], left: [-0.02, 1.38, -0.56] },
      looksAt: at(53, 1.5, 24.5),
    };
    const flight = flee(at(54.6, 0, 29.9), 1);
    const smuggler: Player = {
      ...{ role: volkonin, ...flight, size: 1.1 },
      pose: { ...running(phase, false), left: [-0.3, 1.1, -0.28], right: [0.3, 1.1, -0.28] },
    };
    const tea = flee(at(56, 0, 26.5), 0.4);
    const lost = flee(at(53, 0, 30.6), 2.6);
    const goats = ([-0.3, 0.3] as const).map(
      (side): ShownProp => ({ prop: FilmProp.goat, place: besides(smuggler, [side, 1.12, -0.3]), yaw: smuggler.yaw }),
    );
    const dead = [
      ...[0, 1, 2, 3, 4, 5].map((index) =>
        runner(30 + index, {
          from: at(51 + (index % 3), 0, 20 - index * 1.5),
          to: at(51.4 + (index % 3) * 1.5, 0, 25.6 + (index % 2) * 0.4),
          ...{ speed: 4.6, seconds, kind: index % 2 === 0 ? ZombieKind.runner : ZombieKind.guest },
        }),
      ),
      ...(seconds > 1.4
        ? [corpse(40, at(58.5, 0, 30.5), Facing.north, { action: seconds < 3 ? ZombieAction.rise : ZombieAction.howl })]
        : []),
      ...(seconds > 0.8
        ? [
            runner(41, {
              from: at(45, 0, 30.5),
              to: at(51, 0, 29.8),
              speed: 3.4,
              seconds: seconds - 0.8,
              kind: ZombieKind.runner,
            }),
          ]
        : []),
    ];
    return {
      view: camera(seconds, {
        from: at(61, 1.9, 28.4),
        to: at(60.4, 1.75, 28.3),
        look: at(54.4, 1.2, 27.5),
        degrees: 56,
        over: 6,
        shake: 0.016,
      }),
      cast: [
        shooter,
        smuggler,
        { role: thistlewood, ...tea, pose: { ...running(phase + 1, false), left: [-0.24, 1.3, -0.4] } },
        { role: hohenlaun, ...lost, size: 0.96, pose: running(phase + 2, true) },
      ],
      props: [
        { prop: FilmProp.europe, place: MIDDLE },
        ...goats,
        held(shooter, { hand: "right", prop: FilmProp.pistol }),
        held(
          { role: thistlewood, ...tea, pose: { ...STANDING, left: [-0.24, 1.3, -0.4] } },
          { hand: "left", prop: FilmProp.teacup, lift: 0.03 },
        ),
        ...flyingCards(seconds),
        ...doorLeaves(1),
      ],
      dead,
      isDark: flickers(seconds),
      lights: [
        light(at(57.6, 2.2, 28.4), 5, "#ffc98a", flickers(seconds) ? 0.14 : 0.55),
        light(at(52.4, 2.2, 23.8), 4, "#7f9cc0", 0.5),
        ...(SHOTS.some((when) => seconds >= when && seconds < when + 0.06)
          ? [light(at(55.5, 1.5, 29.6), 6, "#ffd28a", 1.4)]
          : []),
      ],
    };
  },
  cues: [
    { at: 0, does: ({ sounds }) => sounds?.night(NightSound.crash) },
    { at: 1.4, does: ({ sounds }) => sounds?.night(NightSound.plaster, at(58.5, 2, 30.5)) },
    { at: 0.5, does: ({ sounds }) => sounds?.cry(Cry.shriek, at(52, 1.5, 24)) },
    { at: 2.2, does: ({ sounds }) => sounds?.cry(Cry.snarl, at(51, 1.5, 26)) },
    { at: 3.8, does: ({ sounds }) => sounds?.cry(Cry.shriek, at(58, 1.5, 30)) },
    { at: 5.6, does: ({ sounds }) => sounds?.night(NightSound.pane, at(62, 1.5, 27)) },
    { at: 2.4, does: ({ sounds }) => sounds?.play(FilmSound.bleat) },
    ...SHOTS.map(
      (when) =>
        ({
          at: when,
          does: ({ sounds, burst }) => {
            const muzzle = at(55.65, 1.5, 29.8);
            sounds?.shot(Weapon.colt, muzzle, 3);
            burst(muzzleBurst(muzzle, [-0.45, 0, -0.89], 0.7, [0, 0, 0]));
          },
        }) satisfies NonNullable<Shot["cues"]>[number],
    ),
  ],
};

/** The war goes up in the air. */
function flyingCards(seconds: number): ShownProp[] {
  return Array.from({ length: 26 }, (_, index): ShownProp => {
    const [way, height] = [index * 2.4, 2.2 + ((index * 7) % 5) * 0.36];
    const time = Math.max(0, seconds - 0.25);
    const reach = Math.min(2.6, time * (0.8 + ((index * 5) % 7) * 0.2));
    const up = Math.max(0.02, TABLE_TOP + height * time - 1.5 * time * time);
    const isDown = up <= 0.02;
    const [x, y, z] = at(53.5 + Math.cos(way) * reach, up, 27.5 + Math.sin(way) * reach);
    return {
      prop: index % 5 === 0 ? FilmProp.king : FilmProp.cardBack,
      place: [x, y, z],
      yaw: way + (isDown ? 0 : time * 4),
      pitch: isDown ? 0 : time * (5 + (index % 4)),
    };
  });
}

const CAR_PARK: Shot = {
  seconds: 7,
  score: { track: ONSLAUGHT, loudness: 0.5 },
  picture: (seconds) => {
    const metres = seconds * 4;
    const team = [
      { role: thistlewood, east: 47, south: 51.9, size: 1, isInPanic: false },
      { role: harlan, east: 48.3, south: 51.2, size: 1.04, isInPanic: false },
      { role: volkonin, east: 50.3, south: 52.2, size: 1.1, isInPanic: false },
      { role: hohenlaun, east: 52.2, south: 51.4, size: 0.96, isInPanic: true },
    ] as const;
    const cast = team.map(({ role, east, south, size, isInPanic }, index): Player => {
      const player = { role, size, place: at(east - metres, 0, south), yaw: Facing.west };
      const pose = running(seconds * 12.5 + index * 1.3, isInPanic);
      const talking = role === thistlewood ? seconds < 3 : role === harlan && seconds > 2.8;
      const looksAt = talking
        ? besides(player, [role === harlan ? -1.2 : 1.2, 1.6, 0.6])
        : besides(player, [0, 1.5, -5]);
      return {
        ...player,
        looksAt,
        pose: role === volkonin ? { ...pose, left: [-0.3, 1.1, -0.28], right: [0.3, 1.1, -0.28] } : pose,
      };
    });
    const [, , smuggler] = cast;
    const goats =
      smuggler === undefined
        ? []
        : ([-0.33, 0.33] as const).map(
            (side): ShownProp => ({
              prop: FilmProp.goat,
              place: besides(smuggler, [side, 1.12, -0.32]),
              yaw: smuggler.yaw,
            }),
          );
    const dead = [0, 1, 2, 3, 4, 5].map((index) =>
      runner(50 + index, {
        from: at(55.5 + index * 1.4, 0, 50.7 + (index % 3) * 0.9),
        to: at(5.5 + index * 1.4, 0, 50.7 + (index % 3) * 0.9),
        ...{ speed: 4.5, seconds, kind: index % 2 === 0 ? ZombieKind.runner : ZombieKind.guest },
      }),
    );
    const eyes = at(42.4 - metres, 1.35, 52.3);
    return {
      view: camera(seconds, { from: eyes, look: at(49.2 - metres, 1.25, 51.6), degrees: 42, shake: 0.02 }),
      cast,
      props: goats,
      dead,
      lights: [
        light(at(44.6 - metres, 2.4, 52.6), 5, "#ffcf9a", 0.6),
        light(at(52 - metres, 2.6, 51.6), 7, "#9ab4e0", 0.6),
      ],
    };
  },
  speeches: [
    { at: 0.8, seconds: 1.6, who: thistlewood, text: "What about our drivers?!" },
    { at: 3, seconds: 1.1, who: harlan, text: "They'll be fine!" },
    { at: 4.6, seconds: 1.7, who: harlan, text: "They're professionals!" },
  ],
  cues: Array.from({ length: 22 }, (_, step) => ({
    at: step * 0.3,
    does: ({ sounds }) => sounds?.play(FilmSound.snow),
  })),
};

const MUG: Position = [0.12, 1.14, -0.36];
const SOFA: readonly {
  role: typeof driverOne | typeof driverTwo | typeof driverThree | typeof driverFour;
  south: number;
}[] = [
  { role: driverOne, south: 28.6 },
  { role: driverTwo, south: 29.45 },
  { role: driverThree, south: 31.6 },
  { role: driverFour, south: 32.45 },
];
const RINGS_SECONDS = 2.6;
const LOBBY_PHONE = at(39.5, 0.5, 30.5);

const DRIVERS: Shot = {
  seconds: 17.6,
  score: null,
  picture: (seconds) => {
    const isUp = seconds > RINGS_SECONDS + 1.6;
    const cast = SOFA.map(({ role, south }, index): Player => {
      const seat = { place: at(37.95, 0, south), yaw: Facing.east };
      const sip = 0.4 + index * 0.35;
      return {
        ...{ role, ...seat },
        pose: acted(
          seconds,
          {
            ...SITTING,
            hips: [0, 0.7, 0.12],
            right: MUG,
            left: [-0.06, 1.12, -0.36],
            leftFoot: [-0.14, 0, -0.44],
            rightFoot: [0.14, 0, -0.44],
          },
          [
            [sip, {}],
            [sip + 0.5, { right: [0.06, 1.36, -0.26], nod: -0.1 }],
            [sip + 1.1, { right: [0.06, 1.36, -0.26], nod: -0.1 }],
            [sip + 1.6, {}],
            ...(role === driverFour
              ? ([
                  [9.4, {}],
                  [9.9, { lean: 0.26 }],
                ] as const)
              : []),
          ],
        ),
        looksAt: since(seconds, [
          at(42, 0.8, 30.6),
          [RINGS_SECONDS + 0.5, LOBBY_PHONE],
          [7.4, role === driverFour ? LOBBY_PHONE : at(39.5, 0.9, 31.2)],
          [14.6, at(39.6, 3.4, 30.4)],
        ]),
      };
    });
    const mugs = cast.map((player) => held(player, { hand: "right", prop: FilmProp.mug, lift: 0.01 }));
    return {
      view: camera(seconds, {
        from: at(41.5, 1.55, 30.5),
        to: at(41, 1.42, 30.5),
        look: at(37.8, 1.1, 30.5),
        degrees: 54,
        degreesTo: 48,
        over: 15,
      }),
      cast,
      props: [
        ...mugs,
        { prop: FilmProp.telephone, place: LOBBY_PHONE, yaw: Facing.west },
        ...(isUp
          ? [{ prop: FilmProp.receiver, place: at(39.5, 0.55, 30.95), yaw: 0.4, pitch: Math.PI / 2 }]
          : [receiverAcross(LOBBY_PHONE)]),
      ],
      lights: [
        light(at(41.4, 0.9, 30.5), 5.4, "#ff9a4a", 0.95 + Math.sin(seconds * 9) * 0.06 + Math.sin(seconds * 23) * 0.04),
      ],
    };
  },
  speeches: [
    { at: 4.7, seconds: 1.3, who: frontDesk, text: "Good morning, gentlemen.", isOnTelephone: true },
    { at: 6.6, seconds: 2.1, who: frontDesk, text: "Your generals have checked out.", isOnTelephone: true },
    { at: 9.9, seconds: 1, who: driverFour, text: "Did they pay?" },
    { at: 11.7, seconds: 1.8, who: frontDesk, text: "It has been put on your room.", isOnTelephone: true },
    { at: 14.8, seconds: 2.3, who: frontDesk, text: "The other guests are on their way down.", isOnTelephone: true },
  ],
  cues: [
    { at: 0, does: ({ sounds }) => sounds?.play(FilmSound.fire, at(42, 0.5, 30.5)) },
    { at: 5, does: ({ sounds }) => sounds?.play(FilmSound.fire, at(42, 0.5, 30.5)) },
    { at: 10, does: ({ sounds }) => sounds?.play(FilmSound.fire, at(42, 0.5, 30.5)) },
    { at: RINGS_SECONDS, does: ({ sounds }) => sounds?.play(FilmSound.ring, LOBBY_PHONE) },
    { at: RINGS_SECONDS + 1.6, does: ({ sounds }) => sounds?.play(FilmSound.hook, LOBBY_PHONE) },
  ],
};

function receiverAcross([x, y, z]: Position): ShownProp {
  return { prop: FilmProp.receiver, place: [x, y + 0.17, z], yaw: Facing.west, roll: Math.PI / 2 };
}

/** They stand on the stairs and wait to be noticed. Then they run. */
const RUN_SECONDS = 3.4;
const GUESTS: readonly (readonly [east: number, step: number])[] = [
  [32, 2],
  [31, 3.4],
  [33, 4],
  [30.6, 5.6],
  [32.3, 6],
  [33.4, 7.2],
  [31.3, 8],
  [32.6, 9.2],
  [30.7, 9.6],
  [33.3, 10.4],
];

const GOING_DOWN: Shot = {
  seconds: 6.1,
  picture: (seconds) => {
    const run = Math.max(0, seconds - RUN_SECONDS);
    const dead = GUESTS.map(([east, step], index) => {
      // Ten steps down to the south, each half a metre high and a metre long, and then over the floor.
      const metres = 38 - step + run * (4.6 + (index % 3) * 0.6);
      const height = Math.max(0, Math.min(5, (38 - metres) * 0.5));
      const ahead = metres - 38;
      const drift = ahead > 0 ? (32 - east) * Math.min(1, ahead / 6) * 0.5 : 0;
      return corpse(60 + index, at(east + drift, height, metres), Facing.south, {
        kind: index % 3 === 0 ? ZombieKind.runner : ZombieKind.guest,
        action: run > 0 ? ZombieAction.walk : ZombieAction.freeze,
      });
    });
    return {
      view: camera(seconds, {
        from: at(32, 1.5, 43.2),
        look: at(32, 2.4, 34),
        lookTo: at(32, 1.7, 36),
        degrees: 46,
        degreesTo: 52,
        over: 5,
        shake: run > 0 ? 0.014 : 0.002,
      }),
      dead,
      isDark: seconds > 0.9 && seconds < RUN_SECONDS,
      lights:
        seconds > 0.9 && seconds < RUN_SECONDS
          ? [light(at(32, 4.4, 31), 9, "#6f8fc8", 0.85)]
          : [light(at(32, 3, 40), 7, "#ffb45a", 0.4)],
    };
  },
  cues: [
    { at: 0.9, does: ({ sounds }) => sounds?.night(NightSound.fuse) },
    { at: RUN_SECONDS - 0.5, does: ({ sounds }) => sounds?.night(NightSound.deskBell) },
    { at: RUN_SECONDS, does: ({ sounds }) => sounds?.cry(Cry.shriek, at(32, 2, 37)) },
    { at: RUN_SECONDS + 0.2, does: ({ sounds }) => sounds?.cry(Cry.bellow, at(31, 3, 34)) },
    { at: RUN_SECONDS + 0.7, does: ({ sounds }) => sounds?.cry(Cry.shriek, at(33, 1, 39)) },
  ],
};

const NAME: Shot = {
  seconds: 6.4,
  titles: [{ at: 0.7, until: 6, kind: TitleKind.name, lines: ["Night Shift", "Service does not end with death."] }],
  cues: [{ at: 0.5, does: ({ sounds }) => sounds?.toll(3) }],
};

/** After the end, for whoever has not left yet. */
const KEYS: Shot = {
  seconds: 9.4,
  picture: (seconds) => {
    const crouch = {
      ...STANDING,
      hips: [0, 0.5, 0.1],
      lean: 0.34,
      leftFoot: [-0.16, 0, -0.22],
      rightFoot: [0.16, 0, 0.12],
      left: [-0.2, 0.7, -0.4],
      right: [0.2, 0.7, -0.4],
    } as const;
    const team = [
      { role: thistlewood, east: 38.9, south: 60.6 },
      { role: harlan, east: 39.7, south: 60.4 },
      { role: volkonin, east: 40.6, south: 60.5 },
      { role: hohenlaun, east: 41.4, south: 60.7 },
    ] as const;
    const cast = team.map(
      ({ role, east, south }, index): Player => ({
        ...{ role, place: at(east, 0, south), yaw: Facing.south, size: SEATS[role].size },
        pose: { ...crouch, sway: Math.sin(seconds * 26 + index) * 0.008 },
        looksAt: since(seconds, [
          at(east, 1, 64),
          [2, role === harlan ? at(40.8, 1.2, 61) : at(39.7, 1.1, 60.6)],
          [4.4, role === volkonin ? at(40.2, 1.3, 63) : at(40.6, 1.1, 60.6)],
          [6.8, at(38 + index, 0.4, 63)],
        ]),
      }),
    );
    return {
      view: camera(seconds, {
        from: at(40.1, 1.2, 63.6),
        look: at(40.1, 0.95, 60.4),
        degrees: 40,
        degreesTo: 37,
        over: 9,
      }),
      cast,
      props: [
        { prop: FilmProp.goat, place: at(40.45, 0, 61.4), yaw: 2.9 },
        { prop: FilmProp.goat, place: at(40.8, 0, 61.5), yaw: 3.6 },
      ],
      lights: [light(at(40.4, 2, 62.8), 4.5, "#ffcf9a", 0.65), light(at(40, 2.6, 58.6), 4, "#9ab4e0", 0.5)],
    };
  },
  speeches: [
    { at: 1.6, seconds: 1.7, who: harlan, text: "Who has got the car keys?" },
    { at: 4.8, seconds: 0.9, who: volkonin, text: "Drivers." },
  ],
  cues: [
    { at: 0, does: ({ sounds }) => sounds?.play(FilmSound.wind) },
    { at: 5, does: ({ sounds }) => sounds?.play(FilmSound.wind) },
    { at: 7.2, does: ({ sounds }) => sounds?.play(FilmSound.bleat) },
  ],
};

export const ACT_THREE: readonly Shot[] = [
  ...[TOAST, ROOM_SERVICE, ICE, SPEECHLESS, CANCEL, CHAOS],
  ...[CAR_PARK, DRIVERS, GOING_DOWN, NAME, KEYS],
];
