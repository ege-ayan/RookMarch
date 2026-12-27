import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

import type { Zombie } from "../zombie.ts";
import { playDrowned } from "./drowned.ts";
import { playHeavy } from "./heavy.ts";
import { playHowler } from "./howler.ts";
import { playLeaper } from "./leaper.ts";
import { AS_USUAL, type Surroundings, type Turn } from "./trick.ts";

/** Lets one of the dead do what only its kind does. */
export function playTrick(zombie: Zombie, surroundings: Surroundings): Turn {
  switch (zombie.kind) {
    case ZombieKind.drowned:
      return playDrowned(zombie, surroundings);
    case ZombieKind.howler:
      return playHowler(zombie, surroundings);
    case ZombieKind.leaper:
      return playLeaper(zombie, surroundings);
    case ZombieKind.ox:
    case ZombieKind.oldIron:
      return playHeavy(zombie, surroundings);
    case ZombieKind.shambler:
    case ZombieKind.jogger:
    case ZombieKind.sprinter:
    case ZombieKind.doorman:
      return AS_USUAL;
  }
}
