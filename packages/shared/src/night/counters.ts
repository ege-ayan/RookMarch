import type { FlatPlace, NightPlan } from "../maps/game-map.ts";
import type { Position } from "../movement/collision.ts";
import { ENGINE_TRAITS, type EngineKind } from "./engines.ts";
import type { NightState } from "./night-state.ts";
import type { StoreKind } from "./stores.ts";

/** Whoever is this near to something can spend points there, in metres. */
const REACH_METRES = 2.8;
/** Not from the floor above, nor from the cellar. */
const REACH_HEIGHT = 2.5;

/** The kinds of places where points can be spent. */
export const CounterType = { store: 0, door: 1, engine: 2 } as const;
export type CounterType = (typeof CounterType)[keyof typeof CounterType];

/** A place where someone can spend points. `index` is its number among those of its type. */
export type Counter =
  | { type: typeof CounterType.store; index: number; kind: StoreKind }
  | { type: typeof CounterType.door; index: number }
  | { type: typeof CounterType.engine; index: number; kind: EngineKind };

type Places = Pick<NightPlan, "stores" | "doors" | "engines">;

/** The number of a counter as it is sent: stores first, then doors, then engines. */
export function counterAt({ stores, doors, engines }: Places, number: number): Counter | null {
  const store = stores[number];
  if (store !== undefined) {
    return { type: CounterType.store, index: number, kind: store.kind };
  }
  const door = number - stores.length;
  if (door >= 0 && door < doors.length) {
    return { type: CounterType.door, index: door };
  }
  const engine = engines[door - doors.length];
  return engine === undefined ? null : { type: CounterType.engine, index: door - doors.length, kind: engine.kind };
}

/** The number of the nearest counter for someone, or null. Nobody pays for a door that is open, or for power twice. */
export function counterInReach(
  { stores, doors, engines }: Places,
  { doors: missing, engines: states }: Pick<NightState, "doors" | "engines">,
  [x, y, z]: Position,
): number | null {
  const metresTo = ({ at: [atX, atZ], level }: { at: FlatPlace; level?: number }): number => {
    const isLevel = level === undefined || Math.abs(level - y) < REACH_HEIGHT;
    return isLevel ? Math.hypot(atX - x, atZ - z) : Number.POSITIVE_INFINITY;
  };
  const metres = [
    ...stores.map(metresTo),
    ...doors.map((site, door) => (missing[door] === 0 ? Number.POSITIVE_INFINITY : metresTo(site))),
    ...engines.map((site, engine) => {
      const isDone = ENGINE_TRAITS[site.kind].restsTicks === 0 && states[engine]?.until !== 0;
      return isDone ? Number.POSITIVE_INFINITY : metresTo(site);
    }),
  ];
  const least = Math.min(...metres);
  return least < REACH_METRES ? metres.indexOf(least) : null;
}
