import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { begin, type Zombie } from "../zombie.ts";
import { AS_USUAL, BUSY, type Surroundings, type Turn } from "./trick.ts";

/** Whoever comes near enough to help is near enough. */
const SPRINGS_METRES = 2.6;
/** If nobody has a heart, it comes by itself. */
const PATIENCE_TICKS = TICKS_PER_SECOND * 25;

/** Lies there and calls for help under the name of a friend. */
export function playImpostor(zombie: Zombie, { nearest, settle }: Surroundings): Turn {
  if (zombie.tricks === 0) {
    zombie.tricks = 1;
    begin(zombie, ZombieAction.plead);
  }
  if (zombie.action !== ZombieAction.plead) {
    return AS_USUAL;
  }
  settle();
  const isTempted = nearest !== null && nearest.metres < SPRINGS_METRES;
  if (isTempted || zombie.health < zombie.fullHealth || zombie.isImpatient || zombie.actionTicks > PATIENCE_TICKS) {
    begin(zombie, ZombieAction.walk);
  }
  return BUSY;
}
