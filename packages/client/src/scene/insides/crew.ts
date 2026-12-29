import { Team } from "@rookmarch/shared/team";

import { Axis } from "../solid/loft.ts";
import { mirrored } from "../solid/mirrored.ts";
import { box, ribs, tiers } from "../solid/shapes.ts";
import { LEATHER, METAL } from "./inside.ts";
import { moved, type Piece, piece, turned } from "./piece.ts";

const SKIN = "#dcae88";
const BOOT = "#4a3a2e";

type Clothes = { coat: string; trousers: string; cap: string };
const CLOTHES: Readonly<Record<Team, Clothes>> = {
  [Team.allies]: { coat: "#9a8a5c", trousers: "#7d7450", cap: "#6e5a40" },
  [Team.axis]: { coat: "#5a6068", trousers: "#4b5058", cap: "#3c4046" },
  [Team.comintern]: { coat: "#6b7048", trousers: "#585c3e", cap: "#3f3a34" },
};

/** From what they sit on to the top of their cap, in voxels of 10 cm. */
export const SEATED = 8.8;
/** From their soles to what they would sit on. */
export const LEGS = 7.8;

/** Head, body and arms, which reach ahead. */
function body({ coat, cap }: Clothes): Piece[] {
  return [
    ...piece(
      tiers(
        [
          { y: 0, half: 1.6, z: [-1, 1.1], cut: 0.4 },
          { y: 1.6, half: 1.5, z: [-0.9, 1], cut: 0.4 },
          { y: 5, half: 2.1, z: [-1.1, 1.1], cut: 0.5 },
          { y: 5.7, half: 1.4, z: [-0.8, 0.9], cut: 0.4 },
        ],
        coat,
      ),
      box([-1.62, 1.1, -1.05], [1.62, 1.5, 1.12], BOOT),
      box([-0.55, 5.6, -0.5], [0.55, 6.3, 0.6], SKIN),
      box([-0.95, 6.1, -1.1], [0.95, 8, 0.95], SKIN),
      box([-0.18, 6.7, -1.35], [0.18, 7.2, -1.1], SKIN),
      ...mirrored(box([0.25, 7.1, -1.14], [0.6, 7.4, -1.09], METAL.black)),
      tiers(
        [
          { y: 7.5, half: 1.1, z: [-1.2, 1.15], cut: 0.3 },
          { y: 8.8, half: 0.8, z: [-0.8, 0.9], cut: 0.4 },
        ],
        cap,
      ),
      // What they hear each other with.
      ...mirrored(box([0.95, 6.7, -0.4], [1.35, 7.6, 0.5], METAL.black)),
      box([-1.2, 8.5, -0.1], [1.2, 8.95, 0.2], METAL.black),
      box([0.5, 6.35, -1.35], [1.2, 6.55, -0.3], METAL.black),
    ),
    ...arm(coat, -1),
    ...arm(coat, 1),
  ];
}

function arm(coat: string, side: -1 | 1): Piece[] {
  const upper = moved([side * 2.35, 5, 0], turned(Axis.x, 32, piece(box([-0.55, -2.9, -0.6], [0.55, 0.4, 0.6], coat))));
  const lower = moved(
    [side * 2.2, 2.9, -1.4],
    turned(
      Axis.y,
      side * 14,
      piece(box([-0.48, -0.5, -2.5], [0.48, 0.5, 0.4], coat), box([-0.45, -0.45, -3.4], [0.45, 0.45, -2.5], SKIN)),
    ),
  );
  return [...upper, ...lower];
}

/** Somebody on a seat, which is at 0. Their legs reach far ahead if there is not much room below. */
export function seated(team: Team, isLow = false): Piece[] {
  const clothes = CLOTHES[team];
  const thigh = piece(box([-0.75, -0.7, -4.4], [0.75, 0.75, 0.4], clothes.trousers));
  const shin = piece(
    box([-0.6, -3.8, -0.6], [0.6, 0.6, 0.6], clothes.trousers),
    box([-0.65, -4.5, -1.5], [0.65, -3.5, 0.7], BOOT),
  );
  const legs = [-0.9, 0.9].flatMap((x) => [
    ...moved([x, 0.75, 0], turned(Axis.x, isLow ? 10 : 0, thigh)),
    ...moved([x, isLow ? 1.4 : 0.6, -4.2], turned(Axis.x, isLow ? 52 : 0, shin)),
  ]);
  return [
    ...body(clothes),
    ...legs,
    ...piece(
      box([-1.9, -0.6, -1.7], [1.9, 0, 1.6], LEATHER),
      ribs(
        [
          { z: 1.4, half: 1.8, y: [0.4, 4.4], cut: 0.5 },
          { z: 2, half: 1.8, y: [0.4, 4.4], cut: 0.5 },
        ],
        LEATHER,
      ),
      box([-0.3, -2.6, -0.3], [0.3, -0.6, 0.3], METAL.dark),
    ),
  ];
}

/** Somebody on their feet, whose hips are at 0. */
export function standing(team: Team): Piece[] {
  const clothes = CLOTHES[team];
  return [
    ...body(clothes),
    ...piece(
      ...mirrored(box([0.15, -6.8, -0.8], [1.5, 0.2, 0.8], clothes.trousers)),
      ...mirrored(box([0.1, -LEGS, -1.6], [1.55, -6.6, 0.9], BOOT)),
    ),
  ];
}
