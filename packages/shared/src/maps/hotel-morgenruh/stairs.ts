import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Grounds, Spot } from "../kit/grounds.ts";
import { type Hotel, STOREY } from "./plan.ts";

const Side = { near: "near", far: "far" } as const;
type Side = (typeof Side)[keyof typeof Side];

/**
 * One flight up from the ground floor above one that leads down to the cellar, so that both take the ground of one. A
 * step is a metre long and a block high, which people and the dead walk up without a jump.
 */
type Tower = {
  /** The end where the upper flight has arrived and the lower one begins: its north-western corner. */
  head: FlatPlace;
  /** Which way both lead from there. */
  runs: readonly [east: 0 | 1, south: 0 | 1];
  width: number;
  /** Of the upper flight. */
  tread: Material;
  /** Whether walls without a room behind them stand at its sides, and how far they follow the steps up. */
  sides: readonly Side[];
  isGrand: boolean;
};

/** Metres, one for each step. */
export const FLIGHT = STOREY;
const SKIN = 2;

export const GRAND_STAIRS: Tower = {
  head: [30, 28],
  runs: [0, 1],
  width: 4,
  tread: Material.carpet,
  sides: [Side.near, Side.far],
  isGrand: true,
};

const TOWERS: readonly Tower[] = [
  GRAND_STAIRS,
  // From the wine cellar by the kitchen to the rooms above.
  { head: [60, 10], runs: [0, 1], width: 2, tread: Material.wood, sides: [Side.near], isGrand: false },
  // From the morgue by the luggage room to the linen.
  { head: [4, 2], runs: [1, 0], width: 2, tread: Material.wood, sides: [Side.far], isGrand: false },
];

export function buildStairs({ ground }: Hotel): void {
  for (const tower of TOWERS) {
    buildTower(ground, tower);
  }
}

function buildTower(ground: Grounds, tower: Tower): void {
  const { width, tread, sides } = tower;
  for (let step = 0; step < FLIGHT; step += 1) {
    const [upper, lower] = [STOREY - step, -1 - step];
    fillStep(ground, tower, step, [0, width], [-STOREY - 1, upper], Material.panelling);
    fillStep(ground, tower, step, [0, width], [upper - 1, upper], tread);
    fillStep(ground, tower, step, [0, width], [upper, STOREY + 7], Material.air);
    fillStep(ground, tower, step, [0, width], [lower, upper - SKIN], Material.air);
    fillStep(ground, tower, step, [0, width], [lower - 1, lower], Material.stone);
    for (const side of sides) {
      raiseSide(ground, tower, step, side);
    }
  }
}

/** Along the servants' stairs the wall goes up to the ceiling, and only a rail stands on the floor above. */
function raiseSide(ground: Grounds, tower: Tower, step: number, side: Side): void {
  const { width, isGrand } = tower;
  const [wall, rail] =
    side === Side.near
      ? NEAR_SIDE
      : ([
          [width, width + 1],
          [width, width + 0.5],
        ] as const);
  const top = isGrand ? STOREY - step + 2 : STOREY;
  fillStep(ground, tower, step, wall, [-STOREY - 1, top], Material.panelling);
  if (isGrand) {
    fillStep(ground, tower, step, wall, [top - 1, top], Material.brass);
  } else {
    fillStep(ground, tower, step, rail, [STOREY, STOREY + 2], Material.panelling);
  }
}

/** A wall and a rail, on the side where a flight is counted from. */
const NEAR_SIDE = [
  [-1, 0],
  [-0.5, 0],
] as const;

/** `aside` is across the stairs, from the side at their north or their west. */
function fillStep(
  ground: Grounds,
  { head: [east, south], runs }: Tower,
  step: number,
  [asideFrom, asideTo]: readonly [number, number],
  [bottom, top]: readonly [number, number],
  material: Material,
): void {
  const [runsEast] = runs;
  const [from, to]: [Spot, Spot] =
    runsEast === 1
      ? [
          [east + step, bottom, south + asideFrom],
          [east + step + 1, top, south + asideTo],
        ]
      : [
          [east + asideFrom, bottom, south + step],
          [east + asideTo, top, south + step + 1],
        ];
  ground.fill(from, to, material);
}
