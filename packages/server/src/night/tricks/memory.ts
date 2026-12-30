import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";

import { begin, type Zombie } from "../zombie.ts";

/** Some take a while for something, and can be stopped by enough damage until it is done. */

/** Lets one begin with such a thing. */
export function concentrate(zombie: Zombie, action: ZombieAction): void {
  begin(zombie, action);
  zombie.healthBefore = zombie.health;
}

/** Whether it has lost such a share of its health since then. It is stunned after that. */
export function isDisturbed(zombie: Zombie, share: number): boolean {
  const isHurt = zombie.healthBefore - zombie.health > zombie.fullHealth * share;
  if (isHurt) {
    begin(zombie, ZombieAction.stunned);
  }
  return isHurt;
}
