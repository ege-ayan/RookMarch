import type { Position } from "#/movement/collision.ts";
import type { EngineKind } from "#/night/engines.ts";
import type { StoreKind } from "#/night/stores.ts";
import { BLOCK_METRES } from "#/world/dimensions.ts";

import type { EngineSite, FlatPlace, StoreSite } from "../game-map.ts";
import type { Origin, Spot } from "./grounds.ts";

/** A trap catches whoever is no higher than this above the ground, in blocks. */
const TRAP_HEIGHT = 5;

/** The same as an engine on the map, in the metres of the place that it stands in. */
type EnginePlan = {
  kind: EngineKind;
  name: string;
  at: FlatPlace;
  yaw: number;
  /** In blocks, for what does not stand on the ground. */
  up?: number;
  /** The two corners of what a trap closes. */
  reach?: readonly [from: FlatPlace, to: FlatPlace];
  exit?: Spot;
};

/** What there is to pay for in a place that is laid out from `origin`. */
export function sitesFrom(origin: Origin): {
  store: (kind: StoreKind, at: FlatPlace, yaw: number) => StoreSite;
  engine: (plan: EnginePlan) => EngineSite;
} {
  const flat = ([east, south]: FlatPlace): FlatPlace => [origin.x + east, origin.z + south];
  const place = ([east, up, south]: Spot): Position => {
    return [origin.x + east, (origin.level + up) * BLOCK_METRES, origin.z + south];
  };
  return {
    store: (kind, at, yaw) => ({ kind, at: flat(at), yaw }),
    engine: ({ at, up, reach, exit, ...plan }) => ({
      ...plan,
      at: flat(at),
      ...(up === undefined ? {} : { level: (origin.level + up) * BLOCK_METRES }),
      ...(reach === undefined
        ? {}
        : {
            reach: {
              from: place([reach[0][0], 0, reach[0][1]]),
              to: place([reach[1][0], TRAP_HEIGHT, reach[1][1]]),
            },
          }),
      ...(exit === undefined ? {} : { exit: place(exit) }),
    }),
  };
}
