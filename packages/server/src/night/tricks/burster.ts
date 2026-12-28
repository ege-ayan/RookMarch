import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { begin, type Zombie } from "../zombie.ts";
import { AS_USUAL, BUSY, DeedKind, type Surroundings, type Turn } from "./trick.ts";

/** How near each comes, in metres, and how long it takes then: enough to run away, or to stop it with a good hit. */
const DROWNED = { metres: 2.4, ticks: Math.round(TICKS_PER_SECOND * 0.9) } as const;
const COURIER = { metres: 2.8, ticks: Math.round(TICKS_PER_SECOND * 0.7) } as const;

/** Comes up to people and bursts. */
export function playBurster(zombie: Zombie, { nearest, sees, face, settle }: Surroundings): Turn {
  const { metres, ticks } = zombie.kind === ZombieKind.courier ? COURIER : DROWNED;
  if (zombie.action === ZombieAction.swell) {
    settle();
    return zombie.actionTicks < ticks ? BUSY : { deeds: [{ kind: DeedKind.burst, zombie }], isBusy: true };
  }
  const isNear = nearest !== null && nearest.metres < metres && sees(nearest.prey);
  if (zombie.action === ZombieAction.walk && isNear) {
    face(nearest.prey.feet);
    begin(zombie, ZombieAction.swell);
    return BUSY;
  }
  return AS_USUAL;
}
