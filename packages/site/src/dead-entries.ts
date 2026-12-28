import { CATALOGUE, type Entry } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { DEAD_STORIES } from "@rookmarch/client/armoury/stories";
import type { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** The way from a kind of dead to what the armoury says about it, and back. */

export function deadEntry(kind: ZombieKind): Entry {
  const found = CATALOGUE.dead.find((entry) => kindOf(entry) === kind);
  if (found === undefined) {
    throw new Error(`${DEAD_STORIES[kind].name} is not in the armoury.`);
  }
  return found;
}

export function kindOf({ exhibit, name }: Entry): ZombieKind {
  if (exhibit.type !== ExhibitType.zombie) {
    throw new Error(`${name} is alive.`);
  }
  return exhibit.kind;
}
