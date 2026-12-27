import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { begin, type Zombie } from "../zombie.ts";
import { AS_USUAL, BUSY, DeedKind, type Surroundings, type Turn } from "./trick.ts";

const SWELLS_FROM_METRES = 2.4;
/** Long enough to run away from it, or to stop it with a good hit. */
const SWELLING_TICKS = Math.round(TICKS_PER_SECOND * 0.9);

/** Walks up to people and bursts. */
export function playDrowned(zombie: Zombie, { nearest, sees, face, settle }: Surroundings): Turn {
  if (zombie.action === ZombieAction.swell) {
    settle();
    return zombie.actionTicks < SWELLING_TICKS ? BUSY : { deeds: [{ kind: DeedKind.burst, zombie }], isBusy: true };
  }
  const isNear = nearest !== null && nearest.metres < SWELLS_FROM_METRES && sees(nearest.prey);
  if (zombie.action === ZombieAction.walk && isNear) {
    face(nearest.prey.feet);
    begin(zombie, ZombieAction.swell);
    return BUSY;
  }
  return AS_USUAL;
}
