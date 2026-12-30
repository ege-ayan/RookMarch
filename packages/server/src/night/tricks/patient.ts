import { shortestTurn } from "@rookmarch/shared/movement/angles";
import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";

import type { Prey } from "../horde.ts";
import { begin, type Zombie } from "../zombie.ts";
import { AS_USUAL, BUSY, type Surroundings, type Turn } from "./trick.ts";

/** Half of what somebody sees at once, in radians, and from how far they see that it is there, in metres. */
const SEEN = { halfAngle: 0.72, metres: 45 } as const;

/** Only moves while nobody looks at it. It is very quick then. */
export function playPatient(zombie: Zombie, { prey, sees, settle }: Surroundings): Turn {
  const isAble = zombie.action === ZombieAction.walk || zombie.action === ZombieAction.freeze;
  if (!isAble) {
    return AS_USUAL;
  }
  if (prey.some((one) => looksAt(one, zombie) && sees(one))) {
    settle();
    if (zombie.action !== ZombieAction.freeze) {
      begin(zombie, ZombieAction.freeze);
    }
    return BUSY;
  }
  if (zombie.action === ZombieAction.freeze) {
    begin(zombie, ZombieAction.walk);
  }
  return AS_USUAL;
}

function looksAt({ feet, yaw }: Prey, zombie: Zombie): boolean {
  const [x, z] = [zombie.feet[0] - feet[0], zombie.feet[2] - feet[2]];
  return Math.hypot(x, z) < SEEN.metres && Math.abs(shortestTurn(yaw, Math.atan2(-x, -z))) < SEEN.halfAngle;
}
