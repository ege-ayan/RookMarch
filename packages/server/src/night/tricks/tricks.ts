import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

import type { Zombie } from "../zombie.ts";
import { playHowler } from "./howler.ts";
import { playOx } from "./ox.ts";
import { AS_USUAL, type Surroundings, type Turn } from "./trick.ts";

/** Lets one of the dead do what only its kind does. */
export function playTrick(zombie: Zombie, surroundings: Surroundings): Turn {
  switch (zombie.kind) {
    case ZombieKind.howler:
      return playHowler(zombie, surroundings);
    case ZombieKind.ox:
      return playOx(zombie, surroundings);
    case ZombieKind.walker:
    case ZombieKind.runner:
      return AS_USUAL;
  }
}
