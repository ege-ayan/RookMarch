import type { ModelBox, Solid } from "../scene/solid/box-model.ts";
import { box, drum, tiers, tube } from "../scene/solid/shapes.ts";

/** Things that somebody holds, plays with or runs away from. */
export const FilmProp = {
  cardBack: "cardBack",
  king: "king",
  ace: "ace",
  europe: "europe",
  chips: "chips",
  goat: "goat",
  teacup: "teacup",
  glass: "glass",
  bottle: "bottle",
  telephone: "telephone",
  receiver: "receiver",
  guestBook: "guestBook",
  switchboard: "switchboard",
  plug: "plug",
  boardLamp: "boardLamp",
  candlestick: "candlestick",
  flame: "flame",
  monocle: "monocle",
  fingers: "fingers",
  fan: "fan",
  cigar: "cigar",
  gramophone: "gramophone",
  record: "record",
  sideTable: "sideTable",
  cushion: "cushion",
  doorLeaf: "doorLeaf",
  mug: "mug",
  pistol: "pistol",
  suitcase: "suitcase",
} as const;
export type FilmProp = (typeof FilmProp)[keyof typeof FilmProp];

/** What gives light by itself. */
export const GLOWING: ReadonlySet<FilmProp> = new Set([FilmProp.flame, FilmProp.boardLamp]);

const BRASS = "#c9a040";
const INK = "#16140f";
const PAPER = "#e9e2cd";
const RED = "#b3322a";
const WOOD = "#5b3a22";
const GLASS = "#b9cfd2";

/** The war as it stands tonight. */
const EUROPE = [
  "~~~~~~~~~~~~SSS~~SSSRRRRRRRRRR",
  "~~~~~~~~~~~SSS~~SSSRRRRRRRRRRR",
  "~~~~~~~~~~SSS~~~SS~RRRRRRRRRRR",
  "~~~~B~~~~~SSS~S~~~~RRRRRRRRRRR",
  "~~~BBB~~~~~S~SS~~~PRRRRRRRRRRR",
  "~B~~BB~~~~D~~S~~~PPRRRRRRRRRRR",
  "BB~~BBB~~~D~~~~PPPPPRRRRRRRRRR",
  "BB~BBBB~LLGGGGGPPPPPRRRRRRRRRR",
  "~~~BBBB~LGGGGGGPPPPPPRRRRRRRRR",
  "~~~~~~~LLGGGGGGPPPPPPRRRRRRRRR",
  "~~~~FFFFFGGGGCCCCPPPRRRRRRRRR~",
  "~~~FFFFFFFGGGCCCHHHKKRRRR~~RRR",
  "~~~~FFFFFFHHHGGHHHHKKK~RR~~~RR",
  "~~~~FFFFFTTTTTKHHHKKKK~~~~~~~R",
  "~II~FFFFF~~TT~KKKKKKK~~~~~~UUU",
  "IIIIIIFF~~~~TT~KKKKKK~~UUUUUUU",
  "IIIIIIII~~T~~TT~KKKK~~UUUUUUUU",
  "IIIIIII~~~T~~~TT~KK~~UUUUUUUU~",
  "IIIIIII~~~~~~~T~~KK~~~UUUUU~~~",
  "~IIIII~~~~~~TT~~~KK~~~~~~~~~~~",
  "~~~~~~AAAAAA~~~~~~~~~KK~~~~~~~",
  "~AAAAAAAAAAAA~~~~~~~~~~~~~AAAA",
] as const;
const SEA = "~";
const COUNTRIES: Readonly<Record<string, string>> = {
  "~": "#7fa3a8",
  S: "#b7ab7c",
  R: "#b06a54",
  B: "#c98f8a",
  D: "#c9b36a",
  L: "#d8a860",
  G: "#8b9489",
  P: "#c3b48c",
  F: "#7d94b8",
  C: "#a9a06e",
  H: "#a08a64",
  K: "#93a06c",
  T: "#8fae72",
  I: "#d2bd74",
  U: "#bf9a68",
  A: "#dcca98",
};
/** Voxels to a square of it. */
const SQUARE = 1.45;

function europe(): Solid[] {
  const squares = EUROPE.flatMap((row, south) =>
    Array.from(row, (country, east): ModelBox => {
      const [x, z] = [(east - row.length / 2) * SQUARE, (south - EUROPE.length / 2) * SQUARE];
      const up = country === SEA ? 0.12 : 0.24;
      return box([x, 0, z], [x + SQUARE, up, z + SQUARE], COUNTRIES[country] ?? PAPER);
    }),
  );
  const [halfX, halfZ] = [(EUROPE[0].length / 2) * SQUARE, (EUROPE.length / 2) * SQUARE];
  return [box([-halfX - 1, -0.05, -halfZ - 1], [halfX + 1, 0.08, halfZ + 1], PAPER), ...squares];
}

/** It lies flat, its foot towards whoever plays it. */
function card(...signs: Solid[]): Solid[] {
  return [box([-0.95, 0, -1.35], [0.95, 0.08, 1.35], PAPER), ...signs];
}

const spade = (x: number, z: number, size: number, color: string): Solid[] => [
  box([x - size * 0.5, 0.08, z - size * 0.2], [x + size * 0.5, 0.14, z + size * 0.35], color),
  box([x - size * 0.28, 0.08, z - size * 0.6], [x + size * 0.28, 0.14, z + size * 0.6], color),
];

const GOAT = "#d9d2c0";

export const FILM_PROPS: Readonly<Record<FilmProp, readonly Solid[]>> = {
  cardBack: card(
    box([-0.75, 0.08, -1.15], [0.75, 0.13, 1.15], RED),
    box([-0.35, 0.13, -0.6], [0.35, 0.17, 0.6], PAPER),
  ),
  king: card(
    box([-0.5, 0.08, -0.8], [0.5, 0.13, 0.9], "#3c5a96"),
    box([-0.35, 0.13, -0.5], [0.35, 0.17, 0.1], "#d8b89a"),
    box([-0.45, 0.13, -0.85], [0.45, 0.18, -0.5], BRASS),
    box([-0.85, 0.08, -1.25], [-0.55, 0.13, -0.85], RED),
  ),
  ace: card(...spade(0, 0, 1.1, INK), box([-0.85, 0.08, -1.25], [-0.6, 0.13, -0.85], INK)),
  europe: europe(),
  chips: [
    ...[0, 1, 2, 3].map((step) => drum([0, step * 0.42, 0], 0.75, 0.36, step % 2 === 0 ? RED : PAPER)),
    ...[0, 1].map((step) => drum([1.7, step * 0.42, 0.4], 0.75, 0.36, step % 2 === 0 ? "#3c5a96" : PAPER)),
  ],
  goat: [
    box([-0.6, 1, -1.2], [0.6, 2.2, 1.2], GOAT),
    ...[-0.55, 0.2].flatMap((x) => [-1.1, 0.75].map((z) => box([x, 0, z], [x + 0.35, 1.1, z + 0.35], GOAT))),
    box([-0.4, 1.8, -2], [0.4, 2.8, -1.1], GOAT),
    box([-0.3, 1.6, -2.4], [0.3, 2.2, -1.9], "#c4bba4"),
    box([-0.1, 1.1, -2.2], [0.1, 1.7, -2], "#a39a84"),
    box([-0.4, 2.8, -1.5], [-0.2, 3.5, -1], WOOD),
    box([0.2, 2.8, -1.5], [0.4, 3.5, -1], WOOD),
    box([-0.42, 2.3, -1.95], [-0.38, 2.5, -1.75], INK),
  ],
  teacup: [
    drum([0, -0.2, 0], 1.3, 0.2, PAPER),
    tiers(
      [
        { y: 0, half: 0.5, z: [-0.5, 0.5], cut: 0.2 },
        { y: 1.2, half: 0.85, z: [-0.85, 0.85], cut: 0.35 },
      ],
      PAPER,
    ),
    box([0.8, 0.3, -0.12], [1.2, 0.9, 0.12], PAPER),
    drum([0, 1.1, 0], 0.65, 0.12, "#7a4a22"),
  ],
  glass: [
    drum([0, 0, 0], 0.6, 0.15, GLASS),
    drum([0, 0.1, 0], 0.15, 0.8, GLASS),
    tiers(
      [
        { y: 0.9, half: 0.3, z: [-0.3, 0.3], cut: 0.1 },
        { y: 2.1, half: 0.65, z: [-0.65, 0.65], cut: 0.25 },
      ],
      GLASS,
    ),
    drum([0, 1.6, 0], 0.5, 0.2, "#d9a63e"),
  ],
  bottle: [
    drum([0, 0, 0], 0.8, 2.6, "#2f4a34"),
    drum([0, 2.6, 0], 0.35, 1.5, "#2f4a34"),
    drum([0, 4, 0], 0.42, 0.4, RED),
    box([-0.6, 0.6, -0.85], [0.6, 1.9, -0.7], PAPER),
  ],
  telephone: [
    tiers(
      [
        { y: 0, half: 1.7, z: [-1.5, 1.5], cut: 0.4 },
        { y: 1.4, half: 1.1, z: [-0.6, 1.1], cut: 0.3 },
        { y: 2, half: 0.9, z: [-0.3, 0.9], cut: 0.3 },
      ],
      INK,
    ),
    box([-1.5, 2, 0], [-1.1, 2.6, 0.8], BRASS),
    box([1.1, 2, 0], [1.5, 2.6, 0.8], BRASS),
    box([-0.6, 0.6, -1.45], [0.6, 1.4, -0.7], BRASS),
  ],
  receiver: [
    box([-0.3, -1.6, -0.3], [0.3, 1.6, 0.3], INK),
    drum([0, 1.3, -0.3], 0.65, 0.7, INK),
    drum([0, -2, -0.3], 0.65, 0.7, INK),
    drum([0, 1.95, -0.3], 0.5, 0.2, BRASS),
    drum([0, -2.15, -0.3], 0.5, 0.2, BRASS),
    drum([0, -0.3, 0], 0.38, 0.6, BRASS),
  ],
  guestBook: [
    box([-2.6, 0, -1.8], [2.6, 0.35, 1.8], "#6b1f26"),
    box([-2.4, 0.35, -1.65], [-0.08, 0.6, 1.65], PAPER),
    box([0.08, 0.35, -1.65], [2.4, 0.6, 1.65], PAPER),
    ...[0, 1, 2, 3, 4].map((line) => box([-2, 0.6, -1.2 + line * 0.5], [-0.4, 0.64, -1.1 + line * 0.5], "#6a6252")),
    ...[0, 1].map((line) => box([0.4, 0.6, -1.2 + line * 0.5], [1.8, 0.64, -1.1 + line * 0.5], "#6a6252")),
  ],
  switchboard: [
    box([-9, 0, 0], [9, 13, 1.4], WOOD),
    box([-8.4, 0.8, -0.2], [8.4, 12.2, 0.2], "#2a2018"),
    ...[0, 1, 2].flatMap((row) =>
      [0, 1, 2, 3, 4, 5, 6].flatMap((column) => {
        const [x, y] = [-7.4 + column * 2.3, 9.6 - row * 2.7];
        return [
          box([x, y, -0.5], [x + 1, y + 1, -0.1], BRASS),
          box([x + 0.3, y + 0.3, -0.6], [x + 0.7, y + 0.7, -0.4], INK),
          box([x - 0.1, y - 0.7, -0.35], [x + 1.1, y - 0.25, -0.1], PAPER),
        ];
      }),
    ),
    // The last socket has a row to itself, and nobody has dusted it.
    box([-1.6, 1.2, -0.55], [1.6, 3, -0.1], "#7d7468"),
    box([-0.4, 1.7, -0.7], [0.4, 2.5, -0.4], INK),
    box([-3.4, 3.1, -0.45], [3.4, 3.8, -0.1], "#8f866f"),
  ],
  plug: [box([-0.3, -0.3, -1.6], [0.3, 0.3, 0.6], RED), box([-0.15, -0.15, 0.6], [0.15, 0.15, 1.2], BRASS)],
  boardLamp: [box([-0.35, -0.35, -0.35], [0.35, 0.35, 0.35], "#ffffff")],
  candlestick: [drum([0, 0, 0], 1.1, 0.3, BRASS), drum([0, 0.3, 0], 0.35, 1, BRASS), drum([0, 1.3, 0], 0.4, 2, PAPER)],
  flame: [
    tiers(
      [
        { y: 0, half: 0.2, z: [-0.2, 0.2] },
        { y: 0.5, half: 0.38, z: [-0.38, 0.38], cut: 0.1 },
        { y: 1.4, half: 0.08, z: [-0.08, 0.08] },
      ],
      "#ffffff",
    ),
  ],
  monocle: [
    drum([0, 0, 0], 0.55, 0.1, "#dfe9ea"),
    ...[-0.72, 0.56].flatMap((at) => [
      box([at, -0.02, -0.72], [at + 0.16, 0.14, 0.72], BRASS),
      box([-0.72, -0.02, at], [0.72, 0.14, at + 0.16], BRASS),
    ]),
  ],
  // Five cards in a hand. Whoever holds them looks at their faces.
  fan: [-2, -1, 0, 1, 2].flatMap((at) => {
    const [x, y, z] = [at * 0.8, -Math.abs(at) * 0.22, at * 0.05];
    return [
      box([x - 0.75, y, z - 0.04], [x + 0.75, y + 2.4, z + 0.04], PAPER),
      box([x - 0.6, y + 0.2, z - 0.08], [x + 0.6, y + 2.2, z - 0.04], RED),
      box([x - 0.55, y + 1.5, z + 0.04], [x - 0.2, y + 2.1, z + 0.08], INK),
    ];
  }),
  cigar: [box([-0.25, -0.25, -2.6], [0.25, 0.25, 0], "#6b4423"), box([-0.3, -0.3, -2.9], [0.3, 0.3, -2.6], "#ff8a3a")],
  fingers: [
    box([-0.7, 0, -0.5], [0.7, 0.8, 0.9], "#8e9a72"),
    ...[-0.7, -0.2, 0.3].map((x) => box([x, 0.1, -1.8], [x + 0.38, 0.6, -0.4], "#8e9a72")),
    box([0.6, 0.2, -0.8], [1.2, 0.6, 0.2], "#7d8a62"),
    box([-0.5, 0.1, 0.9], [0.5, 0.7, 1.2], "#5c1f1c"),
  ],
  gramophone: [
    box([-3, 0, -3], [3, 2.4, 3], WOOD),
    box([-3.2, 2.2, -3.2], [3.2, 2.6, 3.2], "#6e472a"),
    // The horn opens towards whoever listens.
    box([2, 2.6, 1.8], [2.6, 5.2, 2.4], BRASS),
    tube([1.6, 6.2], [-0.6, 2.4], [0.9, 0.35], BRASS),
    tube([1.6, 6.6], [-3, -0.6], [3, 0.9], "#d8ae48"),
  ],
  record: [
    drum([0, 0, 0], 2.4, 0.2, INK),
    drum([0, 0.2, 0], 0.7, 0.06, RED),
    box([-2, 0.2, -0.12], [-1, 0.24, 0.12], "#4a443a"),
  ],
  sideTable: [drum([0, 13.4, 0], 4, 0.6, WOOD), drum([0, 0.6, 0], 0.6, 13, WOOD), drum([0, 0, 0], 2.4, 0.6, WOOD)],
  cushion: [
    tiers(
      [
        { y: 0, half: 3.4, z: [-3.4, 3.4], cut: 0.8 },
        { y: 1.4, half: 3.8, z: [-3.8, 3.8], cut: 1 },
        { y: 3, half: 3.2, z: [-3.2, 3.2], cut: 0.9 },
      ],
      "#7d2430",
    ),
  ],
  doorLeaf: [
    box([0, 0, -0.6], [33, 50, 0.6], "#5b3a22"),
    ...[3, 27].flatMap((y) => [3, 18].map((x) => box([x, y, -0.9], [x + 12, y + 20, 0.9], "#6e472a"))),
    box([29, 23, -1.5], [30.5, 25, 1.5], BRASS),
  ],
  mug: [
    drum([0, 0, 0], 0.75, 1.5, "#8b8f86"),
    drum([0, 1.4, 0], 0.6, 0.14, "#3a2415"),
    box([0.7, 0.3, -0.15], [1.2, 1.1, 0.15], "#8b8f86"),
  ],
  pistol: [box([-0.35, -0.2, -2.8], [0.35, 0.75, 0.6], "#3b3f44"), box([-0.35, -1.7, -0.2], [0.35, -0.2, 0.7], WOOD)],
  suitcase: [box([-3, 0, -1], [3, 4, 1], "#7a4d2a"), box([-0.8, 4, -0.2], [0.8, 4.7, 0.2], INK)],
};
