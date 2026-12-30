import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { begin, type Zombie } from "../zombie.ts";
import { AS_USUAL, BUSY, DeedKind, type Surroundings, type Turn } from "./trick.ts";

const CRANKING_TICKS = TICKS_PER_SECOND * 3;
const REST_TICKS = TICKS_PER_SECOND * 11;
/** Metres. Any nearer it would rather bite, and it stops at the second one. */
const HOWLS = { from: 5, stop: 19, to: 28 } as const;
/** Then its siren is broken, or a team could wait for more and more points to come. */
const MOST_CALLS = 2;

/** Keeps away and calls others. */
export function playHowler(zombie: Zombie, { nearest, sees, face, settle }: Surroundings): Turn {
  if (zombie.action === ZombieAction.howl) {
    settle();
    if (zombie.actionTicks < CRANKING_TICKS) {
      return BUSY;
    }
    begin(zombie, ZombieAction.walk);
    zombie.cooldown = REST_TICKS;
    zombie.tricks += 1;
    return { deeds: [{ kind: DeedKind.summon, zombie, count: null, of: null }], isBusy: true };
  }
  const isWilling = zombie.action === ZombieAction.walk && zombie.tricks < MOST_CALLS;
  if (!isWilling || nearest === null || nearest.metres < HOWLS.from || nearest.metres > HOWLS.to) {
    return AS_USUAL;
  }
  if (!sees(nearest.prey)) {
    return AS_USUAL;
  }
  if (zombie.cooldown === 0) {
    begin(zombie, ZombieAction.howl);
  } else if (nearest.metres > HOWLS.stop) {
    return AS_USUAL;
  }
  face(nearest.prey.feet);
  settle();
  return BUSY;
}
