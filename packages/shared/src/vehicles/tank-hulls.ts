import { HULL, type HullSize, TANK_DECKS } from "../movement/hulls.ts";
import { Team } from "../team.ts";
import { TankKind, type TankType } from "./tank-kinds.ts";

/** The room that a vehicle on the ground takes up, and what people bump into and stand on. */
export type TankHull = { size: HullSize; decks: readonly HullSize[] };

const TANK: TankHull = { size: HULL, decks: TANK_DECKS };

/** Cars are of very different length. */
const CARS: Readonly<Record<Team, TankHull>> = {
  [Team.allies]: {
    size: { halfWidth: 0.85, halfLength: 1.7, height: 1.5 },
    decks: [{ halfWidth: 0.8, halfLength: 1.65, height: 0.95 }],
  },
  [Team.axis]: {
    size: { halfWidth: 0.85, halfLength: 1.2, height: 1.3 },
    decks: [{ halfWidth: 0.75, halfLength: 1.1, height: 0.75 }],
  },
  [Team.comintern]: {
    size: { halfWidth: 1.05, halfLength: 2.7, height: 1.9 },
    decks: [{ halfWidth: 1, halfLength: 2.6, height: 1.15 }],
  },
};

export function tankHull({ kind, make }: TankType): TankHull {
  return kind === TankKind.car ? CARS[make] : TANK;
}
