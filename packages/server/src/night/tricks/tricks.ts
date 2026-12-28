import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

import type { Zombie } from "../zombie.ts";
import { playBurster } from "./burster.ts";
import { playHowler } from "./howler.ts";
import { playLeaper } from "./leaper.ts";
import { playMoves } from "./play-moves.ts";
import type { Surroundings, Turn } from "./trick.ts";
import { playWidow } from "./widow.ts";

/** Those that have a trick which is not only one move after the other. */
const PLAYERS: Readonly<Partial<Record<ZombieKind, (zombie: Zombie, surroundings: Surroundings) => Turn>>> = {
  [ZombieKind.drowned]: playBurster,
  [ZombieKind.courier]: playBurster,
  [ZombieKind.howler]: playHowler,
  [ZombieKind.leaper]: playLeaper,
  [ZombieKind.widow]: playWidow,
};

/** Lets one of the dead do what only its kind does. */
export function playTrick(zombie: Zombie, surroundings: Surroundings): Turn {
  return (PLAYERS[zombie.kind] ?? playMoves)(zombie, surroundings);
}
