import { Team } from "@rookmarch/shared/team";

import type { ModelBox, Solid } from "../solid/box-model.ts";
import { tiers } from "../solid/shapes.ts";

export type Uniform = {
  jacket: string;
  trousers: string;
  webbing: string;
  boots: string;
  helmet: string;
  hair: string;
};

/** Green, blue-grey and brown, so that all three can be told apart from across a field. */
export const UNIFORMS: Readonly<Record<Team, Uniform>> = {
  [Team.allies]: {
    jacket: "#68743f",
    trousers: "#566036",
    webbing: "#b0a677",
    boots: "#6b4526",
    helmet: "#465329",
    hair: "#4a3320",
  },
  [Team.axis]: {
    jacket: "#5a6a70",
    trousers: "#49565c",
    webbing: "#22201e",
    boots: "#1c1a19",
    helmet: "#3a4449",
    hair: "#7a5f3a",
  },
  [Team.comintern]: {
    jacket: "#9c7a48",
    trousers: "#6f5533",
    webbing: "#4c2f1a",
    boots: "#1f1b18",
    helmet: "#8d857a",
    hair: "#3a2a1c",
  },
};

const NET = "#6d7a45";
const FUR = "#b0a698";
const RED = "#c0352b";
const BRASS = "#d0a848";
const TIN = "#b9bcbc";
const CANVAS = "#6e6a5a";
const LEATHER = "#3b2616";

/** The American helmet is round under its net, and the German one reaches down over the ears and neck. */
export function headgearOf(team: Team, { helmet }: Uniform): Solid[] {
  switch (team) {
    case Team.allies:
      return [
        dome(helmet),
        tiers(
          [
            { y: 4, half: 2.8, z: [-3.2, 2.8], cut: 1.3 },
            { y: 4.6, half: 2.7, z: [-3, 2.7], cut: 1.2 },
          ],
          NET,
        ),
        ...strap(LEATHER),
      ];
    case Team.axis:
      return [
        dome(helmet),
        tiers(
          [
            { y: 3.9, half: 2.75, z: [-3.2, 2.9], cut: 1.1 },
            { y: 4.8, half: 2.6, z: [-2.7, 2.7], cut: 1 },
          ],
          helmet,
        ),
        // Flared over the ears and the neck.
        tiers(
          [
            { y: 2.2, half: 3, z: [-0.7, 3.4], cut: 0.7 },
            { y: 4.6, half: 2.6, z: [-0.8, 2.8], cut: 0.6 },
          ],
          helmet,
        ),
        ...strap(LEATHER),
      ];
    case Team.comintern:
      return furHat(helmet);
  }
}

function dome(color: string): Solid {
  return tiers(
    [
      { y: 4.2, half: 2.6, z: [-2.7, 2.7], cut: 1 },
      { y: 5.6, half: 2.5, z: [-2.5, 2.6], cut: 1.1 },
      { y: 6.7, half: 1.8, z: [-1.8, 1.9], cut: 0.9 },
      { y: 7.2, half: 1, z: [-1, 1.1], cut: 0.5 },
    ],
    color,
  );
}

/** Under the chin. */
function strap(color: string): ModelBox[] {
  return [
    ...[-2.1, 1.95].map((x): ModelBox => ({ from: [x, 0.9, -0.9], to: [x + 0.15, 4.2, -0.4], color })),
    { from: [-1.5, 0.55, -1], to: [1.5, 0.8, -0.4], color },
  ];
}

/** No helmet, but a hat of fur with a star and flaps over the ears. */
function furHat(cloth: string): Solid[] {
  return [
    tiers(
      [
        { y: 4.6, half: 2.3, z: [-2.3, 2.3], cut: 0.7 },
        { y: 7, half: 2.2, z: [-2.1, 2.1], cut: 0.8 },
        { y: 7.5, half: 1.6, z: [-1.5, 1.5], cut: 0.6 },
      ],
      cloth,
    ),
    tiers(
      [
        { y: 4.2, half: 2.75, z: [-2.9, 2.8], cut: 0.9 },
        { y: 6.3, half: 2.65, z: [-2.75, 2.7], cut: 0.9 },
      ],
      FUR,
    ),
    tiers(
      [
        { y: 1.5, half: 1.9, z: [1.6, 2.5], cut: 0.3 },
        { y: 4.4, half: 2.4, z: [1.6, 2.7], cut: 0.3 },
      ],
      FUR,
    ),
    ...[-1, 1].map((side) =>
      tiers(
        [
          { y: 1.2, x: side * 2.3, half: 0.45, z: [-0.9, 1.6], cut: 0.2 },
          { y: 4.4, x: side * 2.35, half: 0.5, z: [-1.3, 1.9], cut: 0.2 },
        ],
        FUR,
      ),
    ),
    { from: [-0.7, 4.7, -3.05], to: [0.7, 6, -2.8], color: RED },
    { from: [-0.25, 5.1, -3.15], to: [0.25, 5.6, -3], color: BRASS },
  ];
}

/** A rolled cape from the left shoulder to the right hip. */
const ROLLED_CAPE: readonly Solid[] = [0, 1, 2, 3, 4].map((step) => {
  const [x, y] = [-2.5 + step * 1.3, 9.1 - step * 1.7];
  return tiers(
    [
      { y: y - 1.1, x: x + 0.45, half: 0.9, z: [-2.7, 2.6], cut: 0.5 },
      { y: y + 1.1, x: x - 0.45, half: 0.9, z: [-2.7, 2.6], cut: 0.5 },
    ],
    CANVAS,
  );
});

/** What each army wears over its jacket. Measured from the waist. */
export function kitOf(team: Team, { trousers, webbing }: Uniform): Solid[] {
  const belt = tiers(
    [
      { y: 0.6, half: 3, z: [-2.1, 2.1], cut: 0.7 },
      { y: 1.7, half: 3, z: [-2.1, 2.1], cut: 0.7 },
    ],
    webbing,
  );
  switch (team) {
    case Team.allies:
      return [
        belt,
        ...straps(webbing),
        ...[-2.7, -1.25, 0.2, 1.65].map((x) => pouch([x, 0.4, -2.9], [1.15, 1.9, 0.9], webbing)),
        // The haversack with a bedroll over it, a spade on its back and a canteen at the hip.
        pouch([-2.3, 3.2, 2], [4.6, 5.6, 2.3], webbing),
        { from: [-2.35, 6.6, 4.2], to: [2.35, 7, 4.45], color: trousers },
        roll(8.9, 3.1, 1.15, trousers),
        { from: [-0.3, 2.2, 4.3], to: [0.3, 6.4, 4.7], color: "#5b4326" },
        { from: [-0.9, 1.4, 4.3], to: [0.9, 3.4, 4.6], color: "#3c4236" },
        pouch([2.5, -0.9, 0.2], [1.1, 2.4, 1.6], "#7d7650"),
      ];
    case Team.axis:
      return [
        belt,
        ...straps(webbing),
        { from: [-0.6, 0.6, -2.35], to: [0.6, 1.8, -2.05], color: TIN },
        ...[-2.6, -1.65, 0.85, 1.8].map((x) => pouch([x, 0.3, -2.95], [0.85, 2, 0.95], webbing)),
        // The dark collar, the tin of the gas mask, a bread bag and a bottle.
        collar("#2f3d38"),
        tiers(
          [
            { y: 0.2, x: -0.4, half: 0.95, z: [2.1, 4], cut: 0.5 },
            { y: 3.9, x: -1.4, half: 0.95, z: [2.1, 4], cut: 0.5 },
          ],
          "#4b564c",
        ),
        pouch([0.9, -1, 1.9], [2, 2.4, 1.3], "#7b7a62"),
        pouch([1.3, 3, 2], [1.6, 4, 1.2], webbing),
      ];
    case Team.comintern:
      return [
        belt,
        ...ROLLED_CAPE,
        { from: [-0.75, 0.5, -2.4], to: [0.75, 1.9, -2.05], color: BRASS },
        ...[-1.9, 0.75].map((x): ModelBox => ({ from: [x, 9, -1.95], to: [x + 1.15, 9.8, -1.6], color: RED })),
        // The seams of a quilted jacket.
        ...[-2, -0.7, 0.6, 1.9].map(
          (x): ModelBox => ({ from: [x, 2, -2.16], to: [x + 0.15, 8.4, -1.9], color: "#7f6136" }),
        ),
        pouch([1.3, 0.3, -2.9], [1.3, 1.9, 0.9], webbing),
        // A sack, tied at its neck.
        tiers(
          [
            { y: 2.6, half: 2, z: [2, 4.2], cut: 0.7 },
            { y: 5.5, half: 2.1, z: [2, 4.4], cut: 0.8 },
            { y: 7.8, half: 1, z: [2, 3.4], cut: 0.5 },
            { y: 8.6, half: 1.3, z: [2, 3.6], cut: 0.5 },
          ],
          CANVAS,
        ),
      ];
  }
}

/** The collar of a jacket. */
export function collar(color: string): Solid {
  return tiers(
    [
      { y: 9.2, half: 2.1, z: [-1.9, 1.8], cut: 0.8 },
      { y: 10.5, half: 1.6, z: [-1.5, 1.5], cut: 0.6 },
    ],
    color,
  );
}

/** A bag with a flap that is a little wider than the rest of it. */
function pouch(
  [x, y, z]: readonly [number, number, number],
  [width, height, depth]: readonly [number, number, number],
  color: string,
): Solid {
  const [middle, half] = [x + width / 2, width / 2];
  return tiers(
    [
      { y, x: middle, half: half * 0.92, z: [z + depth * 0.06, z + depth], cut: 0.12 },
      { y: y + height * 0.55, x: middle, half: half * 0.92, z: [z + depth * 0.06, z + depth], cut: 0.12 },
      { y: y + height * 0.56, x: middle, half, z: [z, z + depth], cut: 0.12 },
      { y: y + height, x: middle, half, z: [z + depth * 0.1, z + depth], cut: 0.12 },
    ],
    color,
  );
}

/** Something rolled up that lies across the back. */
function roll(y: number, z: number, radius: number, color: string): Solid {
  return tiers(
    [
      { y: y - radius, half: 2.9, z: [z - radius * 0.5, z + radius * 0.5] },
      { y: y - radius * 0.4, half: 2.9, z: [z - radius, z + radius] },
      { y: y + radius * 0.4, half: 2.9, z: [z - radius, z + radius] },
      { y: y + radius, half: 2.9, z: [z - radius * 0.5, z + radius * 0.5] },
    ],
    color,
  );
}

function straps(color: string): Solid[] {
  return [-1.9, 1.9].map((x) =>
    tiers(
      [
        { y: 1.6, x, half: 0.4, z: [-2.15, 2.15] },
        { y: 7, x: x * 0.95, half: 0.4, z: [-2.35, 2.25] },
        { y: 10.05, x: x * 0.85, half: 0.4, z: [-1.6, 1.5] },
      ],
      color,
    ),
  );
}
