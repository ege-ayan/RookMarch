import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { begin, type Zombie } from "../zombie.ts";
import { AS_USUAL, BUSY, type Surroundings, type Turn } from "./trick.ts";

/** Whoever comes this near has asked for it, in metres. */
const PATIENCE_METRES = 4.5;
/** Nobody can wait for her to go away. */
const PATIENCE_TICKS = TICKS_PER_SECOND * 30;

/** Sits and weeps until somebody disturbs her. From then on nothing stops her. */
export function playWidow(zombie: Zombie, { nearest, sees, settle }: Surroundings): Turn {
  if (zombie.action === ZombieAction.walk && zombie.tricks === 0) {
    begin(zombie, ZombieAction.weep);
    zombie.tricks = 1;
  }
  if (zombie.action !== ZombieAction.weep) {
    return AS_USUAL;
  }
  settle();
  const isDisturbed = nearest !== null && nearest.metres < PATIENCE_METRES && sees(nearest.prey);
  if (isDisturbed || zombie.health < zombie.fullHealth || zombie.isImpatient || zombie.actionTicks > PATIENCE_TICKS) {
    begin(zombie, ZombieAction.walk);
  }
  return BUSY;
}
