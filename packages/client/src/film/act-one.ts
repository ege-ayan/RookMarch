import { NightSound } from "../audio/night-voices.ts";
import { FOXTROT } from "../audio/tracks.ts";
import { atTable, faceOf, GOATS, MIDDLE, MONOCLE, TABLE_TOP } from "./card-table.ts";
import { Role } from "./figure-models.ts";
import { FilmProp } from "./film-props.ts";
import { FilmSound } from "./film-sounds.ts";
import type { ShownProp } from "./film-view.ts";
import { type Shot, TitleKind } from "./shot.ts";
import { along, at, camera, eased, light, since } from "./stage-craft.ts";

/** In which four men play for the war, and one of them loses it. */

const { harlan, thistlewood, volkonin, hohenlaun } = Role;

/** From above the lamp, from below nothing: a face needs a little of its own. */
const onFace = (role: typeof harlan | typeof thistlewood | typeof volkonin | typeof hohenlaun, strength = 0.42) =>
  light(along(faceOf(role), at(53.5, 1.5, 27.5), 0.5), 2.6, "#ffc98a", strength);

/** Where each of them is looked at from. */
const CLOSE = {
  harlan: { from: at(54, 1.5, 27.05), look: at(55.35, 1.46, 27.45), degrees: 36 },
  thistlewood: { from: at(53.05, 1.42, 27.1), look: at(53.45, 1.46, 25.65), degrees: 35 },
  volkonin: { from: at(53.95, 1.34, 27.95), look: at(53.5, 1.52, 29.35), degrees: 38 },
  hohenlaun: { from: at(53.05, 1.42, 27.85), look: at(51.75, 1.4, 27.5), degrees: 34 },
} as const;

const BLACK: Shot = {
  seconds: 6.4,
  score: null,
  titles: [
    { at: 0.8, until: 5.8, kind: TitleKind.card, lines: ["The following is a true story."] },
    { at: 3.2, until: 5.8, kind: TitleKind.card, lines: ["", "Nobody in it has confirmed this."] },
  ],
  cues: [{ at: 0.2, does: ({ sounds }) => sounds?.play(FilmSound.wind) }],
};

const HOTEL: Shot = {
  seconds: 10,
  score: { track: FOXTROT, loudness: 0.16 },
  picture: (seconds) => ({
    view: camera(seconds, {
      ...{ from: at(33.6, 1.1, 57.2), to: at(31.4, 6.6, 63.4) },
      ...{ look: at(35.4, 1.5, 53), lookTo: at(32, 4.6, 44) },
      ...{ degrees: 46, degreesTo: 60, over: 9.4 },
    }),
  }),
  titles: [
    { at: 1, until: 4.6, kind: TitleKind.place, lines: ["The Alps, 31 December 1944"] },
    { at: 4.9, until: 9.6, kind: TitleKind.place, lines: ["Grand Hotel Morgenruh.", "Closed for the winter."] },
    { at: 7.4, until: 9.6, kind: TitleKind.place, lines: ["", "", "That is what the sign says."] },
  ],
  cues: [
    { at: 0, does: ({ sounds }) => sounds?.play(FilmSound.wind) },
    { at: 5, does: ({ sounds }) => sounds?.play(FilmSound.wind) },
  ],
};

const TABLE: Shot = {
  seconds: 6.6,
  score: { track: FOXTROT, loudness: 0.62 },
  picture: (seconds) => ({
    view: camera(seconds, {
      ...{ from: at(58.4, 2.7, 30.7), to: at(57.4, 2.35, 29.9), look: at(53.2, 0.95, 27.3), degrees: 40, over: 6.6 },
    }),
    ...atTable(seconds, {
      focus: MIDDLE,
      turns: {
        [harlan]: {
          keys: [
            [2, {}],
            [2.6, { left: [-0.2, 1.12, -0.7], lean: 0.05 }],
            [4.6, { left: [-0.2, 1.12, -0.7], lean: 0.05 }],
            [5.4, {}],
          ],
        },
        [thistlewood]: {
          keys: [
            [3, {}],
            [3.8, { left: [-0.1, 1.38, -0.28], nod: -0.1 }],
            [5, { left: [-0.1, 1.38, -0.28], nod: -0.1 }],
            [5.8, {}],
          ],
        },
      },
    }),
  }),
  speeches: [{ at: 2.5, seconds: 2.6, who: harlan, text: "I'll see your Belgium..." }],
};

const RAISE: Shot = {
  seconds: 5,
  picture: (seconds) => {
    const push = eased(seconds, 0.9, 1.9);
    const { cast, props } = atTable(seconds, {
      focus: faceOf(harlan),
      turns: {
        [harlan]: {
          looksAt: seconds < 2.4 ? faceOf(hohenlaun) : faceOf(thistlewood),
          keys: [
            [0.5, {}],
            [1.2, { lean: 0.16, left: [-0.2, 1.08, -0.72] }],
            [3.2, { lean: 0.16, left: [-0.2, 1.08, -0.72] }],
            [4, {}],
          ],
        },
      },
    });
    return {
      view: camera(seconds, { ...CLOSE.harlan, to: at(54.1, 1.48, 27.1), over: 5 }),
      cast,
      props: [
        ...props,
        { prop: FilmProp.chips, place: along(at(54.7, TABLE_TOP, 27.5), at(54.2, TABLE_TOP, 27.35), push) },
      ],
      lights: [onFace(harlan)],
    };
  },
  speeches: [{ at: 0.7, seconds: 2.5, who: harlan, text: "...and I raise you the Ardennes." }],
  titles: [
    {
      at: 1.4,
      until: 4.9,
      kind: TitleKind.person,
      lines: ["General Buck Harlan", "United States Army. Has never paid a hotel bill."],
    },
  ],
  cues: [{ at: 1.7, does: ({ sounds }) => sounds?.play(FilmSound.chips) }],
};

const AGAIN: Shot = {
  seconds: 5.8,
  picture: (seconds) => ({
    view: camera(seconds, { ...CLOSE.thistlewood, to: at(53.1, 1.42, 26.95), over: 5.8 }),
    ...atTable(seconds, {
      focus: faceOf(thistlewood),
      isRaised: true,
      turns: {
        [thistlewood]: {
          looksAt: seconds < 1.6 ? MIDDLE : faceOf(harlan),
          keys: [
            [1.4, {}],
            [2, { nod: -0.16, tilt: 0.08 }],
            [4.4, { nod: -0.1, tilt: 0.08 }],
            [5.1, { left: [-0.08, 1.4, -0.26], nod: -0.12 }],
          ],
        },
      },
    }),
    lights: [onFace(thistlewood)],
  }),
  speeches: [
    { at: 0.5, seconds: 1.4, who: thistlewood, text: "The Ardennes again?" },
    { at: 2.1, seconds: 2.3, who: thistlewood, text: "They were in a dreadful state last time." },
  ],
  titles: [
    {
      at: 1.2,
      until: 5.7,
      kind: TitleKind.person,
      lines: ["Brigadier Sir Percival Thistlewood-Pryce", "British Army. Has been told that there is a war on."],
    },
  ],
};

const ROMANIA: Shot = {
  seconds: 7,
  picture: (seconds) => {
    const put = GOATS.map((place, index): ShownProp => {
      const share = eased(seconds, 4 + index * 0.55, 4.45 + index * 0.55);
      return { prop: FilmProp.goat, place: along(at(53.7, 1.5, 28.5), place, share), yaw: 2.5 - index * 0.9 };
    });
    const { cast, props } = atTable(seconds, {
      focus: faceOf(volkonin),
      isRaised: true,
      turns: {
        [volkonin]: {
          looksAt: seconds > 3.7 && seconds < 5.3 ? MIDDLE : faceOf(harlan),
          keys: [
            [0.4, {}],
            [0.7, { left: [-0.42, 1.3, -0.44], lean: 0.02 }],
            [0.95, { left: [-0.42, 1, -0.44], lean: 0.2 }],
            [3.3, { lean: 0.04 }],
            [4.2, { left: [-0.1, 1.14, -0.8], lean: 0.28 }],
            [5, { left: [-0.1, 1.14, -0.8], lean: 0.28 }],
            [5.7, { lean: -0.04, nod: -0.1 }],
          ],
        },
      },
    });
    return {
      view: camera(seconds, {
        ...{
          from: CLOSE.volkonin.from,
          to: at(54.15, 1.72, 27.25),
          look: at(53.5, 1.42, 29.35),
          lookTo: at(53.65, 1.24, 28.9),
        },
        ...{ degrees: 42, degreesTo: 45, after: 3, over: 1.1 },
      }),
      cast,
      props: [...props, ...(seconds > 3.9 ? put.filter((_, index) => seconds > 3.9 + index * 0.55) : [])],
      lights: [onFace(volkonin)],
    };
  },
  speeches: [
    { at: 0.7, seconds: 1.1, who: volkonin, text: "Romania." },
    { at: 4.1, seconds: 1.3, who: volkonin, text: "And two goats." },
  ],
  titles: [
    {
      at: 1.3,
      until: 6.9,
      kind: TitleKind.person,
      lines: ["Marshal Bogdan Volkonin", "Red Army. Awarded himself most of these."],
    },
  ],
  cues: [
    { at: 0.93, does: ({ sounds }) => sounds?.play(FilmSound.fist) },
    { at: 0.98, does: ({ sounds }) => sounds?.play(FilmSound.medals) },
    { at: 4.42, does: ({ sounds }) => sounds?.play(FilmSound.tap) },
    { at: 4.97, does: ({ sounds }) => sounds?.play(FilmSound.tap) },
    { at: 5.4, does: ({ sounds }) => sounds?.play(FilmSound.bleat) },
  ],
};

const WHAT_KIND: Shot = {
  seconds: 3.4,
  picture: (seconds) => ({
    view: camera(seconds, { ...CLOSE.harlan, degrees: 30, over: 3 }),
    ...atTable(seconds, {
      focus: GOATS[0] ?? MIDDLE,
      ...{ goats: true, isRaised: true },
      turns: {
        [harlan]: {
          looksAt: seconds < 0.9 ? (GOATS[0] ?? MIDDLE) : faceOf(volkonin),
          keys: [
            [0.7, { lean: 0.1, nod: 0.12 }],
            [1.2, { lean: 0.02, tilt: -0.1 }],
          ],
        },
      },
    }),
    lights: [onFace(harlan)],
  }),
  speeches: [{ at: 1, seconds: 1.4, who: harlan, text: "What kind of goats?" }],
};

const GOOD_GOATS: Shot = {
  seconds: 3.2,
  picture: (seconds) => ({
    view: camera(seconds, { ...CLOSE.volkonin, degrees: 30, over: 3 }),
    ...atTable(seconds, {
      focus: faceOf(volkonin),
      ...{ goats: true, isRaised: true },
      turns: {
        [volkonin]: {
          looksAt: faceOf(harlan),
          keys: [
            [0, { lean: 0 }],
            [1, { lean: 0 }],
            [1.5, { lean: 0.08, nod: 0.12 }],
            [2, { lean: 0.02 }],
          ],
        },
      },
    }),
    lights: [onFace(volkonin)],
  }),
  speeches: [{ at: 1.1, seconds: 1.1, who: volkonin, text: "Good goats." }],
};

/** His hands tell what his face does not. */
const trembling = (seconds: number, much: number): number => Math.sin(seconds * 34) * much;

const BERLIN: Shot = {
  seconds: 6.8,
  picture: (seconds) => {
    const shiver = trembling(seconds, 0.006);
    return {
      view: camera(seconds, { ...CLOSE.hohenlaun, to: at(52.75, 1.42, 27.75), degrees: 36, degreesTo: 30, over: 6 }),
      ...atTable(seconds, {
        focus: faceOf(hohenlaun),
        ...{ goats: true, isRaised: true },
        turns: {
          [hohenlaun]: {
            looksAt: since(seconds, [faceOf(harlan), [1.3, faceOf(volkonin)], [2.4, MIDDLE], [3.6, faceOf(harlan)]]),
            keys: [
              [0, { right: [0.12, 1.14 + shiver, -0.42], left: [-0.12, 1.12 - shiver, -0.42] }],
              [3.4, { right: [0.12, 1.14 + shiver, -0.42], left: [-0.12, 1.12 - shiver, -0.42] }],
              [4.2, { right: [0.12, 1.14 + shiver, -0.42], left: [-0.1, 1.1, -0.6], lean: 0.16, nod: -0.14 }],
            ],
          },
        },
      }),
      lights: [onFace(hohenlaun, 0.5)],
    };
  },
  speeches: [{ at: 4.1, seconds: 1.3, who: hohenlaun, text: "...Berlin." }],
  titles: [
    {
      at: 0.8,
      until: 6.7,
      kind: TitleKind.person,
      lines: ["Field Marshal Ottokar von Hohenlaun", "German Army. Losing."],
    },
  ],
};

const SILENCE: Shot = {
  seconds: 3,
  picture: (seconds) => ({
    view: camera(seconds, { from: at(50.5, 2.3, 29.9), look: at(53.7, 1.1, 27.2), degrees: 44, over: 3 }),
    ...atTable(seconds, {
      focus: faceOf(hohenlaun),
      ...{ goats: true, isRaised: true },
      turns: {
        [hohenlaun]: { looksAt: seconds < 1.5 ? faceOf(harlan) : faceOf(thistlewood) },
        [thistlewood]: {
          keys: [
            [0, { left: [-0.08, 1.4, -0.26] }],
            [2, { left: [-0.08, 1.4, -0.26] }],
            [2.6, {}],
          ],
        },
      },
    }),
  }),
};

const cardAt = (index: number, [east, south]: readonly [number, number], turned: number) => ({
  place: at(east, TABLE_TOP + 0.03 + index * 0.004, south),
  yaw: turned + (index - 1.5) * -0.07,
});

const KINGS = [0, 1, 2, 3].map((index) => cardAt(index, [52.62, 27.17 + index * 0.17], -Math.PI / 2));
const ACES = [0, 1, 2, 3].map((index) => cardAt(index, [53.22 + index * 0.17, 28.42], 0));

const kings = (): ShownProp[] => KINGS.map((card) => ({ prop: FilmProp.king, size: 1.25, ...card }));
const aces = (count: number): ShownProp[] =>
  ACES.slice(0, count).map((card) => ({ prop: FilmProp.ace, size: 1.25, ...card }));

const FOUR_KINGS: Shot = {
  seconds: 4.4,
  picture: (seconds) => {
    const { cast, props } = atTable(seconds, {
      focus: at(52.6, TABLE_TOP, 27.4),
      ...{ goats: true, isRaised: true },
      turns: {
        [hohenlaun]: {
          hasNoCards: true,
          looksAt: seconds < 1.6 ? at(52.6, 1, 27.4) : faceOf(volkonin),
          keys: [
            [0.8, { right: [0.1, 1.08, -0.82], lean: 0.3 }],
            [1.3, { right: [0.1, 1.08, -0.82], lean: 0.3 }],
            [2, { right: [0.3, 1.02, -0.5], lean: -0.04, nod: -0.16 }],
          ],
        },
      },
    });
    const laid = eased(seconds, 0.2, 0.85);
    const spread = KINGS.map((card, index): ShownProp => {
      const share = eased(seconds, 0.85, 1.25);
      const [x, y, z] = along(at(51.9, 1.2, 27.4), at(52.62, TABLE_TOP + 0.03, 27.42), laid);
      return {
        prop: FilmProp.king,
        size: 1.25,
        yaw: card.yaw,
        place: along([x, y + index * 0.004, z], card.place, share),
      };
    });
    return {
      view: camera(seconds, { from: at(53.55, 1.9, 28.35), look: at(52.2, 1.24, 27.42), degrees: 48, over: 4 }),
      cast,
      props: [...props, ...spread],
      lights: [onFace(hohenlaun)],
    };
  },
  speeches: [{ at: 1.8, seconds: 1.3, who: hohenlaun, text: "Four kings." }],
  cues: [{ at: 0.85, does: ({ sounds }) => sounds?.night(NightSound.card) }],
};

/** When each ace comes down. */
const ACE_SECONDS = [0.9, 1.6, 2.3, 3.7] as const;

const FOUR_ACES: Shot = {
  seconds: 5,
  picture: (seconds) => {
    const next = ACE_SECONDS.findIndex((when) => seconds < when);
    const count = next === -1 ? ACE_SECONDS.length : next;
    const { cast, props } = atTable(seconds, {
      focus: at(53.5, TABLE_TOP, 28.4),
      ...{ goats: true, isRaised: true },
      turns: {
        [volkonin]: {
          looksAt: seconds < 3 ? at(53.4, 1, 28.4) : faceOf(hohenlaun),
          keys: ACE_SECONDS.flatMap((when, index) => {
            const over: [number, number] = [-0.28 + index * 0.17, -0.86];
            return [
              [when - 0.3, { left: [over[0], 1.24, over[1]], lean: 0.24 }],
              [when, { left: [over[0], 1, over[1]], lean: 0.3 }],
            ] as const;
          }),
        },
      },
    });
    return {
      view: camera(seconds, {
        from: at(52.75, 1.72, 27.4),
        to: at(52.95, 1.6, 27.55),
        look: at(53.45, 1.28, 28.8),
        degrees: 50,
        over: 5,
      }),
      cast,
      props: [...props, ...kings(), ...aces(count)],
      lights: [onFace(volkonin)],
    };
  },
  cues: ACE_SECONDS.map((when) => ({ at: when, does: ({ sounds }) => sounds?.play(FilmSound.fist) })),
};

/** From an eye into somebody's tea. */
const MONOCLE_FALLS = { from: 4.1, to: 4.62 } as const;

const LOST: Shot = {
  seconds: 6.6,
  picture: (seconds) => {
    const hasFallen = seconds >= MONOCLE_FALLS.from;
    const [eye, tea] = [at(51.98, 1.56, 27.6), at(52.3, 1.08, 27.62)];
    const share = Math.min(1, (seconds - MONOCLE_FALLS.from) / (MONOCLE_FALLS.to - MONOCLE_FALLS.from));
    const fall = along(eye, tea, share);
    const { cast, props } = atTable(seconds, {
      focus: faceOf(hohenlaun),
      ...{ goats: true, isRaised: true },
      turns: {
        [hohenlaun]: {
          hasNoCards: true,
          looksAt: seconds < 1 ? at(53.4, 1, 28.4) : at(56, 1.4, 27.8),
          wears: hasFallen ? [] : [MONOCLE],
          keys: [
            [0, { left: [-0.3, 1.02, -0.5], right: [0.3, 1.02, -0.5] }],
            [3.9, { left: [-0.3, 1.02, -0.5], right: [0.3, 1.02, -0.5], lean: 0.2 }],
            [4.2, { left: [-0.3, 1.02, -0.5], right: [0.3, 1.02, -0.5], lean: 0.2, nod: -0.1 }],
          ],
        },
      },
    });
    return {
      view: camera(seconds, {
        ...CLOSE.hohenlaun,
        from: at(53.2, 1.48, 27.75),
        to: at(52.95, 1.48, 27.7),
        look: at(51.75, 1.33, 27.52),
        degrees: 34,
        over: 6,
      }),
      cast,
      props: [
        ...props,
        { prop: FilmProp.teacup, place: at(52.3, TABLE_TOP + 0.03, 27.62), yaw: 0.6 },
        ...(hasFallen && share < 1
          ? [
              {
                prop: FilmProp.monocle,
                place: [fall[0], fall[1] - share * share * 0.02, fall[2]] as const,
                pitch: 1.5 + share * 5,
              },
            ]
          : []),
      ],
      lights: [onFace(hohenlaun, 0.5)],
    };
  },
  speeches: [
    { at: 0.9, seconds: 1.4, who: thistlewood, text: "Oh, bad luck, old man." },
    { at: 2.6, seconds: 1.3, who: thistlewood, text: "That was the war." },
  ],
  cues: [{ at: MONOCLE_FALLS.to, does: ({ sounds }) => sounds?.play(FilmSound.plop) }],
};

export const ACT_ONE: readonly Shot[] = [
  ...[BLACK, HOTEL, TABLE, RAISE, AGAIN, ROMANIA, WHAT_KIND, GOOD_GOATS],
  ...[BERLIN, SILENCE, FOUR_KINGS, FOUR_ACES, LOST],
];
