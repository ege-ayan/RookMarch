import { Team } from "@rookmarch/shared/team";

import { type SoldierPart, soldierModel, unladen } from "../scene/soldiers/soldier-model.ts";
import { UNIFORMS, type Uniform } from "../scene/soldiers/uniforms.ts";
import type { Solid } from "../scene/solid/box-model.ts";
import { box, drum, tiers } from "../scene/solid/shapes.ts";

/** Everybody who has a part in the film and is still alive. */
export const Role = {
  /** General Buck Harlan. Has never lost a hand that he was awake for. */
  harlan: "harlan",
  /** Brigadier Sir Percival Thistlewood-Pryce. */
  thistlewood: "thistlewood",
  /** Marshal Bogdan Volkonin. */
  volkonin: "volkonin",
  /** Field Marshal Ottokar von Hohenlaun. */
  hohenlaun: "hohenlaun",
  /** Herr Nachtigall, who has had the night shift for fifty-one years. */
  porter: "porter",
  driverOne: "driverOne",
  driverTwo: "driverTwo",
  driverThree: "driverThree",
  driverFour: "driverFour",
} as const;
export type Role = (typeof Role)[keyof typeof Role];
export const ROLES: readonly Role[] = Object.values(Role);

/** What a figure is put together from. The mouth goes down when it opens, and the lids come down over the eyes. */
export type FigurePart = Exclude<SoldierPart, "parachute"> | "mouth" | "lids";
export type FigureModel = Readonly<Record<FigurePart, readonly Solid[]>>;

const SKIN = "#cf9f78";
const PALE = "#d8b89a";
const GOLD = "#d7ab3e";
const BLACK = "#17150f";
const RED = "#b3322a";
const WHITE = "#e6dfcc";

const lids = (skin: string): Solid[] => [
  box([-1.35, 2.7, -2.2], [-0.4, 3.5, -2], skin),
  box([0.4, 2.7, -2.2], [1.35, 3.5, -2], skin),
];
/** Behind the lip it is dark. */
const GAPE = box([-0.85, 0.75, -2.12], [0.85, 1.5, -1.9], "#3a1512");
const chin = (skin: string): Solid => box([-1.05, 0.3, -2.2], [1.05, 1.15, -1.5], skin);

/** With a stiff crown that rises towards the front. */
function peakedCap(cloth: string, band: string, badge: string): Solid[] {
  return [
    drum([0, 4.5, 0], 2.35, 1.3, band),
    tiers(
      [
        { y: 5.6, half: 2.5, z: [-2.5, 2.4], cut: 1 },
        { y: 6.7, half: 3.3, z: [-3.3, 3], cut: 1.3 },
        { y: 7.6, half: 3, z: [-3.4, 2], cut: 1.2 },
      ],
      cloth,
    ),
    box([-1.9, 4.2, -3.6], [1.9, 4.65, -2], BLACK),
    box([-1.7, 4.7, -2.6], [1.7, 5, -2.3], badge),
    box([-0.55, 5.9, -3.35], [0.55, 6.9, -2.9], badge),
  ];
}

const epaulettes = (color: string): Solid[] =>
  [-1, 1].map((side) => box([side * 2.6 - 0.9, 9.1, -1.1], [side * 2.6 + 0.9, 9.75, 1.1], color));

/** Rows of small bright things on the left of a chest. */
function ribbons(rows: number, colors: readonly string[]): Solid[] {
  return Array.from({ length: rows * 3 }, (_, index) => {
    const [x, y] = [0.7 + (index % 3) * 0.72, 7.8 - Math.floor(index / 3) * 0.7];
    return box([x, y, -2.32], [x + 0.62, y + 0.45, -1.9], colors[(index * 5) % colors.length] ?? GOLD);
  });
}

/** He has worn all of them, as one never knows. They cover him down to the belt, on both sides. */
const MEDALS: readonly Solid[] = Array.from({ length: 30 }, (_, index) => {
  const [column, row] = [index % 6, Math.floor(index / 6)];
  const x = -2.35 + column * 0.8;
  const y = 7.7 - row * 1.15;
  const metal = [GOLD, "#c9ccd0", RED][(index * 7) % 3] ?? GOLD;
  return [
    box([x + 0.1, y + 0.45, -2.4], [x + 0.5, y + 0.85, -2], [RED, "#3c5a96", "#d9c36a"][index % 3] ?? RED),
    box([x, y - 0.15, -2.5], [x + 0.6, y + 0.45, -2.1], metal),
  ];
}).flat();

function figure(
  team: Team,
  uniform: Partial<Uniform>,
  extras: { head: readonly Solid[]; torso?: readonly Solid[]; mouth: readonly Solid[]; skin?: string },
): FigureModel {
  const { parachute: _, head, torso, ...others } = unladen(team, { ...UNIFORMS[team], ...uniform });
  const { skin = SKIN } = extras;
  return {
    ...others,
    head: [...head, GAPE, ...extras.head],
    torso: [...torso, ...(extras.torso ?? [])],
    mouth: [chin(skin), ...extras.mouth],
    lids: lids(skin),
  };
}

/** Someone from the ranks, as they are everywhere else in the game. */
function driver(team: Team, extras: readonly Solid[] = []): FigureModel {
  const { parachute: _, head, ...others } = soldierModel(team);
  return { ...others, head: [...head, GAPE, ...extras], mouth: [chin(SKIN)], lids: lids(SKIN) };
}

const THISTLEWOODS_PRIDE: readonly Solid[] = [
  box([-1.6, 1.45, -2.85], [1.6, 2.15, -2], "#b5622a"),
  box([-3.3, 1.75, -2.6], [-1.4, 2.5, -1.7], "#b5622a"),
  box([1.4, 1.75, -2.6], [3.3, 2.5, -1.7], "#b5622a"),
  box([-3.9, 2.3, -2.3], [-3.1, 3.4, -1.7], "#c9743a"),
  box([3.1, 2.3, -2.3], [3.9, 3.4, -1.7], "#c9743a"),
];

export const FIGURES: Readonly<Record<Role, FigureModel>> = {
  [Role.harlan]: figure(
    Team.allies,
    { hair: "#b9b2a2" },
    {
      head: [
        drum([0, 4.3, 0], 2.75, 1.5, "#4c5a2d"),
        drum([0, 5.8, 0], 2.2, 1.1, "#4c5a2d"),
        // Three stars, polished by somebody else.
        ...[-1.5, -0.35, 0.8].map((x) => box([x, 5, -3], [x + 0.7, 5.7, -2.5], "#f2e9c4")),
        box([-2.05, 1.5, -1.2], [2.05, 2.1, 0.6], "#c08f6a"),
      ],
      torso: [
        ...ribbons(4, ["#c0352b", "#e6dfcc", "#33508a", "#d7ab3e", "#4c8a4a"]),
        ...epaulettes("#c9b98a"),
        box([-0.55, 5.2, -2.3], [0.55, 9.4, -1.9], "#c9b98a"),
        box([-2.9, 0.2, -2.15], [2.9, 1.2, 2.1], "#5a3a20"),
      ],
      mouth: [],
    },
  ),
  [Role.thistlewood]: figure(
    Team.allies,
    { jacket: "#94855a", trousers: "#86794f", webbing: "#94855a", boots: "#5a3418", hair: "#b5622a" },
    {
      head: peakedCap("#94855a", RED, GOLD),
      torso: [
        ...ribbons(3, ["#8a2f8a", "#e6dfcc", "#33508a", "#c0352b"]),
        ...epaulettes("#a8986a"),
        box([-1.5, 7.6, -2.3], [-0.7, 9.6, -1.8], RED),
        box([0.7, 8.4, -2.3], [1.5, 9.6, -1.8], RED),
        box([-0.35, 6, -2.35], [0.35, 9.6, -1.9], "#6e5f38"),
        // A strap across the chest, for a sword that he has left on a train.
        ...[0, 1, 2, 3, 4, 5].map((step) => {
          return box(
            [-2.4 + step * 0.8, 1.5 + step * 1.35, -2.28],
            [-1.4 + step * 0.8, 3 + step * 1.35, -1.8],
            "#5a3418",
          );
        }),
      ],
      mouth: THISTLEWOODS_PRIDE,
      skin: "#dba083",
    },
  ),
  [Role.volkonin]: figure(
    Team.comintern,
    { jacket: "#7d7454", trousers: "#27345c", hair: "#1d1a17" },
    {
      head: [
        tiers(
          [
            { y: 4, half: 2.9, z: [-3, 2.9], cut: 0.9 },
            { y: 8.2, half: 3.1, z: [-3.1, 3], cut: 1 },
          ],
          "#8d8a86",
        ),
        box([-2.6, 8.1, -2.6], [2.6, 8.5, 2.6], RED),
        box([-0.7, 5.6, -3.4], [0.7, 6.9, -2.9], RED),
        // Brows that arrive before he does.
        box([-1.6, 3.5, -2.6], [-0.2, 4.1, -1.9], "#1d1a17"),
        box([0.2, 3.5, -2.6], [1.6, 4.1, -1.9], "#1d1a17"),
      ],
      torso: [
        tiers(
          [
            { y: -0.4, half: 3.1, z: [-2.5, 2], cut: 0.8 },
            { y: 3, half: 3.3, z: [-2.7, 2], cut: 0.9 },
            { y: 6.8, half: 3.4, z: [-2.2, 2.1], cut: 0.9 },
          ],
          "#7d7454",
        ),
        ...MEDALS.map((solid) => solid),
        ...epaulettes(GOLD),
        box([-1.6, 8.7, -2.1], [1.6, 9.9, -1.5], RED),
      ],
      mouth: [
        box([-1.7, 1.3, -2.7], [1.7, 2, -2], "#1d1a17"),
        box([-2.1, 0.7, -2.5], [-1.2, 1.7, -1.9], "#1d1a17"),
        box([1.2, 0.7, -2.5], [2.1, 1.7, -1.9], "#1d1a17"),
      ],
      skin: "#d08e6c",
    },
  ),
  [Role.hohenlaun]: figure(
    Team.axis,
    { jacket: "#6a7672", trousers: "#5c6763", hair: "#cfc9bc", boots: "#14120f" },
    {
      head: [...peakedCap("#6a7672", "#23403a", GOLD), box([-1.9, 0.8, -1.9], [-1.7, 2.6, -1.4], "#b98560")],
      torso: [
        box([-2.2, 5, -2.3], [-0.6, 9.4, -1.8], RED),
        box([0.6, 5, -2.3], [2.2, 9.4, -1.8], RED),
        box([-0.6, 5, -2.26], [0.6, 9.6, -1.8], "#e6dfcc"),
        box([-1.1, 9, -2.2], [1.1, 10.3, 1.6], "#23403a"),
        box([-0.5, 9.1, -2.5], [0.5, 10, -2.1], "#4a6ea8"),
        ...epaulettes(GOLD),
        box([-2.9, 0.2, -2.15], [2.9, 1.1, 2.1], BLACK),
      ],
      mouth: [
        box([-1.3, 1.5, -2.6], [1.3, 1.9, -2], WHITE),
        box([-2, 1.8, -2.5], [-1.2, 2.3, -2], WHITE),
        box([1.2, 1.8, -2.5], [2, 2.3, -2], WHITE),
      ],
      skin: PALE,
    },
  ),
  [Role.porter]: figure(
    Team.axis,
    { jacket: "#7c2230", trousers: "#26222a", hair: "#d8d3c6", boots: "#14120f" },
    {
      head: [
        // What is left of his hair stands on the sides.
        box([-2.7, 2.6, -0.4], [-1.9, 4.6, 1.8], "#d8d3c6"),
        box([1.9, 2.6, -0.4], [2.7, 4.6, 1.8], "#d8d3c6"),
        tiers(
          [
            { y: 4.2, half: 2.05, z: [-2, 2.1], cut: 0.6 },
            { y: 5.8, half: 1.5, z: [-1.4, 1.6], cut: 0.7 },
          ],
          PALE,
        ),
        // Round spectacles.
        ...[-1.6, 0.35].flatMap((x) => [
          box([x, 2.55, -2.45], [x + 1.25, 2.72, -2.2], GOLD),
          box([x, 3.55, -2.45], [x + 1.25, 3.72, -2.2], GOLD),
          box([x, 2.55, -2.45], [x + 0.17, 3.7, -2.2], GOLD),
          box([x + 1.08, 2.55, -2.45], [x + 1.25, 3.7, -2.2], GOLD),
        ]),
        box([-0.35, 3, -2.45], [0.35, 3.2, -2.2], GOLD),
      ],
      torso: [
        ...[0, 1, 2, 3].flatMap((row) => [
          box([-1.7, 2.6 + row * 1.7, -2.35], [-1.1, 3.2 + row * 1.7, -1.9], GOLD),
          box([1.1, 2.6 + row * 1.7, -2.35], [1.7, 3.2 + row * 1.7, -1.9], GOLD),
        ]),
        box([-1.3, 9, -2], [1.3, 10.2, 1.5], GOLD),
        ...epaulettes(GOLD),
      ],
      mouth: [],
      skin: PALE,
    },
  ),
  [Role.driverOne]: driver(Team.allies),
  [Role.driverTwo]: driver(Team.allies, [drum([0, 4.6, 0], 3.5, 0.5, "#8a7f55"), drum([0, 5, 0], 2.5, 1.3, "#8a7f55")]),
  [Role.driverThree]: driver(Team.comintern),
  [Role.driverFour]: driver(Team.axis),
};
