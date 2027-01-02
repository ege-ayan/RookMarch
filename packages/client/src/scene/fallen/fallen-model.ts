import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { Team } from "@rookmarch/shared/team";
import { Color } from "three";

import { FOREARM_LENGTH, unladen } from "../soldiers/soldier-model.ts";
import { headgearOf, kitOf, UNIFORMS, type Uniform } from "../soldiers/uniforms.ts";
import type { Solid } from "../solid/box-model.ts";
import { box, tiers } from "../solid/shapes.ts";
import { FOREARM_GUARD, FUEL_DRUM, HEADPHONES, LINKS, RADIO, RADIO_LAMP, slings, VISOR } from "./fallen-gear.ts";

/** What one of the fallen is put together from. Lengths between joints are those of soldiers. */
export const FallenPart = {
  head: "head",
  hair: "hair",
  helmet: "helmet",
  eyes: "eyes",
  torso: "torso",
  lamp: "lamp",
  hips: "hips",
  upperLeft: "upperLeft",
  upperRight: "upperRight",
  foreLeft: "foreLeft",
  foreRight: "foreRight",
  thighLeft: "thighLeft",
  thighRight: "thighRight",
  stump: "stump",
  shin: "shin",
  foot: "foot",
} as const;
export type FallenPart = (typeof FallenPart)[keyof typeof FallenPart];
export const FALLEN_PARTS: readonly FallenPart[] = Object.values(FallenPart);

/** Parts that one does not have are empty. */
export type FallenModel = Readonly<Record<FallenPart, readonly Solid[]>>;

const MUD = "#3b362b";
const FLESH = "#5e2420";
const DRY = "#3f1a17";
const BONE = "#c9c0a2";
const SKIN = { light: "#848870", dark: "#62654f" } as const;
/** What has become of the colours of living faces and hands. */
const TURNED: ReadonlyMap<string, string> = new Map([
  ["#cf9f78", SKIN.light],
  ["#b98560", SKIN.dark],
  ["#8f5a44", "#1c1210"],
  ["#2a211b", "#14100d"],
]);
const SHIRT = "#837b66";
/** How much of the mud sticks to cloth, and to what they carry. */
const MUDDY = { cloth: 0.52, kit: 0.45 } as const;

function mixed(one: string, other: string, share: number): string {
  return `#${new Color(one).lerp(new Color(other), share).getHexString()}`;
}

function repainted(solids: readonly Solid[], change: (color: string) => string): Solid[] {
  return solids.map((solid) => ({ ...solid, color: change(solid.color) }));
}

function muddy(solids: readonly Solid[]): Solid[] {
  return repainted(solids, (color) => mixed(color, MUD, MUDDY.kit));
}

/** A uniform after weeks in the ground. */
function faded({ jacket, trousers, webbing, boots, helmet, hair }: Uniform): Uniform {
  const fade = (color: string): string => mixed(color, MUD, MUDDY.cloth);
  return {
    ...{ jacket: fade(jacket), trousers: fade(trousers), webbing: fade(webbing) },
    ...{ boots: fade(boots), helmet: fade(helmet), hair: fade(hair) },
  };
}

/** Sunken eyes, an open mouth and a cheek that is gone. */
const FACE: readonly Solid[] = [
  box([-0.85, 0.75, -2.14], [0.85, 1.55, -1.85], "#1a0f0d"),
  box([-0.65, 1.38, -2.2], [0.65, 1.56, -2.05], BONE),
  box([-0.9, 0.1, -2.02], [0.5, 0.8, -1.7], DRY),
  box([-1.45, 2.65, -2.1], [-0.35, 3.5, -1.95], "#2a2620"),
  box([0.35, 2.65, -2.1], [1.45, 3.5, -1.95], "#2a2620"),
  box([1, 1.6, -2.12], [1.8, 2.5, -1.2], FLESH),
];

const EYES: readonly Solid[] = [
  box([-1.1, 2.95, -2.2], [-0.7, 3.25, -2.05], "#ffffff"),
  box([0.7, 2.95, -2.2], [1.1, 3.25, -2.05], "#ffffff"),
];

function hairOf(color: string): Solid[] {
  return [
    tiers(
      [
        { y: 4.3, x: -0.3, half: 1.95, z: [-1.2, 2.2], cut: 0.5 },
        { y: 5.5, x: -0.25, half: 1.9, z: [-1.9, 2.1], cut: 0.5 },
        { y: 6, x: -0.3, half: 1.4, z: [-1.3, 1.6], cut: 0.5 },
      ],
      color,
    ),
    box([-1.9, 4.5, -2.15], [-0.5, 5.4, -1.8], color),
    box([0.9, 4.7, -2.1], [1.6, 5.35, -1.7], FLESH),
  ];
}

/** What killed them, with three ribs in it, and the earth they have lain in. */
const WOUND: readonly Solid[] = [
  tiers(
    [
      { y: 3.4, x: 1.1, half: 0.9, z: [-2.35, -1.6], cut: 0.3 },
      { y: 6.2, x: 1.3, half: 1.1, z: [-2.45, -1.6], cut: 0.4 },
    ],
    DRY,
  ),
  ...[3.9, 4.8, 5.7].map((y) => box([0.5, y, -2.52], [2, y + 0.28, -2.3], BONE)),
  tiers(
    [
      { y: 0.2, x: -1.5, half: 1.3, z: [-2.1, -1.5], cut: 0.3 },
      { y: 2.6, x: -1.3, half: 0.9, z: [-2.12, -1.5], cut: 0.4 },
    ],
    "#2f2820",
  ),
];

/** Where a sleeve ends that has been torn off. */
const TORN: Solid = tiers(
  [
    { y: -3.4, half: 1.22, z: [-1.25, 1.25], cut: 0.4 },
    { y: -2.6, half: 1.2, z: [-1.25, 1.25], cut: 0.4 },
  ],
  DRY,
);
const BARE_KNEE: Solid = box([-0.9, -6.4, -1.4], [0.6, -5, -0.9], SKIN.dark);

const HAND = -FOREARM_LENGTH;
/** An open hand, as none of them holds anything any more. */
const CLAW: readonly Solid[] = [
  tiers(
    [
      { y: HAND - 0.5, half: 0.72, z: [-0.5, 0.5], cut: 0.15 },
      { y: HAND + 1.2, half: 0.6, z: [-0.6, 0.6], cut: 0.2 },
    ],
    SKIN.light,
  ),
  ...[-0.72, -0.24, 0.24].map((x) => box([x, HAND - 1.7, -0.55], [x + 0.36, HAND - 0.4, -0.1], SKIN.dark)),
  box([0.6, HAND - 0.9, -0.5], [0.9, HAND + 0.2, 0], SKIN.dark),
];
const BARE_FOREARM: readonly Solid[] = [
  tiers(
    [
      { y: -3.6, half: 0.72, z: [-0.74, 0.74], cut: 0.25 },
      { y: -1.4, half: 0.84, z: [-0.86, 0.86], cut: 0.3 },
      { y: 0.5, half: 0.9, z: [-0.9, 0.9], cut: 0.3 },
    ],
    SKIN.light,
  ),
  box([-0.5, -2.8, -0.95], [0.5, -1.3, -0.7], FLESH),
  ...CLAW,
];

type Build = {
  team: Team;
  /** In a shirt, as whoever had no time to dress. */
  isInShirt?: boolean;
  /** Still carries what soldiers of that army carry. */
  hasKit?: boolean;
  isWounded?: boolean;
  /** Sleeves that are gone. */
  isBare?: { left?: boolean; right?: boolean };
  wears?: Partial<Record<"head" | "torso" | "forearm" | "lamp", readonly Solid[]>>;
};

/** One of the soldiers of this battle, some time after it. */
function built({
  team,
  isInShirt = false,
  hasKit = false,
  isWounded = true,
  isBare = {},
  wears = {},
}: Build): FallenModel {
  const own = UNIFORMS[team];
  const cloth = { ...faded(own), ...(isInShirt ? { jacket: SHIRT } : {}) };
  const body = unladen(team, cloth);
  const turned = (solids: readonly Solid[]): Solid[] => repainted(solids, (color) => TURNED.get(color) ?? color);
  const sleeve = turned(body.forearm.slice(0, 1));
  const forearm = (isTorn = false): Solid[] => [
    ...(isTorn ? BARE_FOREARM : [...sleeve, ...CLAW]),
    ...(wears.forearm ?? []),
  ];
  const upperArm = (isTorn = false): Solid[] => [...turned(body.upperArm), ...(isTorn ? [TORN] : [])];
  const thigh = turned(body.thigh);
  return {
    head: [...turned(body.head), ...FACE, ...(wears.head ?? [])],
    hair: wears.head === undefined ? hairOf(mixed(own.hair, "#15120e", 0.45)) : [],
    helmet: muddy(headgearOf(team, own)),
    eyes: EYES,
    torso: [
      ...turned(body.torso),
      ...(isWounded ? WOUND : []),
      ...(hasKit ? muddy(kitOf(team, own)) : []),
      ...(wears.torso ?? []),
    ],
    lamp: wears.lamp ?? [],
    hips: turned(body.hips),
    upperLeft: upperArm(isBare.left),
    upperRight: upperArm(isBare.right),
    foreLeft: forearm(isBare.left),
    foreRight: forearm(isBare.right),
    thighLeft: thigh,
    thighRight: [...thigh, BARE_KNEE],
    stump: [stumpOf(cloth.trousers), STUMP_END],
    shin: turned(body.shin),
    foot: turned(body.foot),
  };
}

function stumpOf(color: string): Solid {
  return tiers(
    [
      { y: -3, half: 1.3, z: [-1.4, 1.35], cut: 0.5 },
      { y: 0.8, half: 1.4, z: [-1.6, 1.6], cut: 0.5 },
    ],
    color,
  );
}
const STUMP_END: Solid = tiers(
  [
    { y: -3.5, half: 0.9, z: [-0.95, 0.95], cut: 0.4 },
    { y: -2.9, half: 1.34, z: [-1.44, 1.39], cut: 0.5 },
  ],
  FLESH,
);

/** Everybody who can be met. Of the ordinary ones there is somebody from each army. */
export const Figure = {
  american: 0,
  german: 1,
  soviet: 2,
  runningAmerican: 3,
  runningGerman: 4,
  operator: 5,
  ox: 6,
} as const;
export type Figure = (typeof Figure)[keyof typeof Figure];
export const FIGURES: readonly Figure[] = Object.values(Figure);

const IN_SHIRT = { isInShirt: true, isBare: { left: true, right: true } } as const;

const BUILDS: Readonly<Record<Figure, Build>> = {
  [Figure.american]: {
    ...{ team: Team.allies, isBare: { left: true } },
    wears: { torso: slings(mixed("#b0a677", MUD, MUDDY.kit)) },
  },
  [Figure.german]: { team: Team.axis, hasKit: true },
  [Figure.soviet]: { team: Team.comintern, hasKit: true, isBare: { right: true } },
  [Figure.runningAmerican]: { ...IN_SHIRT, team: Team.allies, wears: { torso: slings("#5b4a33") } },
  [Figure.runningGerman]: { ...IN_SHIRT, team: Team.axis, wears: { torso: slings("#3a2c1e") } },
  [Figure.operator]: {
    ...{ team: Team.allies, isWounded: false },
    wears: { head: HEADPHONES, torso: RADIO, lamp: RADIO_LAMP },
  },
  [Figure.ox]: {
    ...{ team: Team.comintern, isWounded: false },
    wears: { head: VISOR, torso: [...LINKS, ...FUEL_DRUM], forearm: FOREARM_GUARD },
  },
};

export function fallenModel(figure: Figure): FallenModel {
  return built(BUILDS[figure]);
}

/** Who somebody of this kind was. `luck` is from 0 to 1. */
export function figureOf(kind: ZombieKind, luck: number): Figure {
  const among = (figures: readonly [Figure, ...Figure[]]): Figure =>
    figures[Math.floor(((luck * 7) % 1) * figures.length)] ?? figures[0];
  if (kind === ZombieKind.ox) {
    return Figure.ox;
  }
  if (kind === ZombieKind.howler) {
    return Figure.operator;
  }
  return kind === ZombieKind.runner
    ? among([Figure.runningAmerican, Figure.runningGerman])
    : among([Figure.american, Figure.german, Figure.soviet]);
}
