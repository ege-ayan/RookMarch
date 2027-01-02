import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { begin, type Zombie } from "../zombie.ts";
import { breaches, charge, holesAhead, stamp } from "./charge.ts";
import { AS_USUAL, BUSY, type Surroundings, type Turn } from "./trick.ts";

/** It charges at whoever is so far away, and no more than so much higher or lower, in metres. */
const CHARGES = { from: 6, to: 24, height: 3, rests: TICKS_PER_SECOND * 6 } as const;
const STUNNED_TICKS = TICKS_PER_SECOND * 3;
/** While it walks it makes room for its head only so often. */
const PLOUGHS_EVERY = 12;

/** Charges at people, and does not walk around the furniture. */
export function playOx(zombie: Zombie, surroundings: Surroundings): Turn {
  const { action, actionTicks } = zombie;
  if (action === ZombieAction.stunned) {
    surroundings.settle();
    if (actionTicks >= STUNNED_TICKS) {
      begin(zombie, ZombieAction.walk);
    }
    return BUSY;
  }
  if (action === ZombieAction.stamp) {
    stamp(zombie, surroundings);
    return BUSY;
  }
  if (action === ZombieAction.charge) {
    const { deeds, isOver } = charge(zombie, surroundings);
    zombie.cooldown = isOver ? CHARGES.rests : zombie.cooldown;
    return { deeds, isBusy: true };
  }
  if (isTempted(zombie, surroundings)) {
    begin(zombie, ZombieAction.stamp);
    return BUSY;
  }
  const isWalking = action === ZombieAction.walk || action === ZombieAction.climb;
  const isDue = isWalking && actionTicks % PLOUGHS_EVERY === 0;
  return isDue && holesAhead(zombie).some(surroundings.isSolidAt)
    ? { deeds: breaches(zombie), isBusy: false }
    : AS_USUAL;
}

/** One that climbs would let go of the wall, and never get over it. */
function isTempted({ action, cooldown, feet }: Zombie, { nearest }: Surroundings): boolean {
  if (action !== ZombieAction.walk || cooldown > 0 || nearest === null) {
    return false;
  }
  const { metres, prey } = nearest;
  const isLevel = Math.abs(prey.feet[1] - feet[1]) < CHARGES.height;
  return metres >= CHARGES.from && metres <= CHARGES.to && isLevel;
}
