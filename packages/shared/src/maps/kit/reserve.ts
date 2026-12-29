import type { FlatPlace, MapSide } from "../game-map.ts";
import type { Nest } from "../layout.ts";
import { type Bases, takeBases } from "./bases.ts";
import { type Outskirts, takeOutskirts } from "./outskirts.ts";
import type { SitePlan } from "./site-plan.ts";
import { type Street, takeStreets } from "./streets.ts";
import { keepFree } from "./strew.ts";

export type Reserved = {
  ways: readonly Street[];
  bases: Bases;
  sides: readonly MapSide[];
  hotspots: readonly FlatPlace[];
  tankPosts: readonly FlatPlace[];
  nests: readonly Nest[];
  outskirts: Outskirts;
};

/** Keeps free what a map needs to be played on, before anything is built. */
export function reserve(plan: SitePlan, { ways, bases, sides, hotspots, tankPosts, nests, outskirts }: Reserved): void {
  takeStreets(plan, ways);
  takeBases(plan, bases);
  keepFree(
    plan,
    sides.flatMap(({ spawns }) => spawns.flatMap(({ places }) => places)),
    4,
  );
  takeOutskirts(plan, outskirts);
  keepFree(plan, hotspots, 3);
  keepFree(plan, tankPosts, 4);
  keepFree(
    plan,
    nests.map(({ at }) => at),
    6,
  );
}
