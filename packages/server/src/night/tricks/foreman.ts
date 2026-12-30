import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Zombie } from "../zombie.ts";
import { begin } from "../zombie.ts";
import { concentrate, isDisturbed } from "./memory.ts";
import { playMoves } from "./play-moves.ts";
import { BUSY, type Surroundings, type Turn } from "./trick.ts";

/** How long his clock stays broken, and how long it takes him to wind it up. */
const BROKEN_TICKS = TICKS_PER_SECOND * 16;
const WINDING_TICKS = TICKS_PER_SECOND * 3;
/** What stops him from it, as a share of his health. */
const SHARE = 0.03;

/** While his clock runs, whoever falls near him has only had a break. */
export function playForeman(zombie: Zombie, surroundings: Surroundings): Turn {
  if (zombie.armour > 0) {
    zombie.timer = BROKEN_TICKS;
    return playMoves(zombie, surroundings);
  }
  zombie.timer = Math.max(0, zombie.timer - 1);
  if (zombie.action === ZombieAction.cast) {
    surroundings.settle();
    if (isDisturbed(zombie, SHARE)) {
      zombie.timer = BROKEN_TICKS / 2;
    } else if (zombie.actionTicks >= WINDING_TICKS) {
      zombie.armour = zombie.fullArmour;
      zombie.hasHelmet = true;
      begin(zombie, ZombieAction.walk);
    }
    return BUSY;
  }
  if (zombie.timer === 0 && zombie.action === ZombieAction.walk) {
    concentrate(zombie, ZombieAction.cast);
    return BUSY;
  }
  return playMoves(zombie, surroundings);
}

/** Whether his clock still runs. */
export function keepsTime({ armour }: Zombie): boolean {
  return armour > 0;
}
