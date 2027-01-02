import { type Area, type FlatPlace, MapId, type SpawnArea } from "../maps/game-map.ts";
import type { Stage } from "../maps/stage.ts";
import { directionOf } from "../movement/angles.ts";

/** Something can be set up there, and looks that way. */
export type BuildSpot = { at: FlatPlace; yaw: number };

/** A place to hold against the dead. */
export type StandPosition = {
  name: string;
  at: FlatPlace;
  /** Whoever is no further from its middle than this is there. */
  metres: number;
  /** Where people start, and come back. */
  start: SpawnArea;
  /** Where a box of ammunition stands. */
  supplies: readonly FlatPlace[];
  /** Where somebody stood who put up a wall of sandbags, and which way they looked. */
  sandbags: readonly BuildSpot[];
  spots: readonly BuildSpot[];
};

/** The dead get about this far around the positions, in metres to each side. */
const REACH = 62;

/** How far from its middle the sandbags around a position are, and how far each wall is from the middle of its side. */
const RING = { metres: 7.5, aside: [-6, -4.5, -3, 3, 4.5, 6] } as const;
/** In the gaps and in the corners of that ring, so far from both middle lines. */
const SPOTS = { gap: 7, corner: 5.6 } as const;
const QUARTERS = [0, 1, 2, 3] as const;

/** By the maps on which people can hold out against the dead. They go from each position to the next one. */
const ROUTES: ReadonlyMap<MapId, readonly StandPosition[]> = new Map([
  [MapId.mortain, [position("Market Square", [530, 316]), position("Chapel", [628.75, 212.25])]],
]);

export const STAND_MAP_IDS: readonly MapId[] = Array.from(ROUTES.keys());

function position(name: string, at: FlatPlace): StandPosition {
  const [x, z] = at;
  return {
    ...{ name, at, metres: 14, sandbags: ringAround(at), spots: spotsAround(at) },
    start: { places: [-3, 3].flatMap((byZ) => [-4, -2, 0, 2, 4].map((byX) => [x + byX, z + byZ] as const)), yaw: 0 },
    supplies: [[x + 3, z]],
  };
}

/** Walls on all four sides, with a gap in the middle of each. */
function ringAround([x, z]: FlatPlace): BuildSpot[] {
  return QUARTERS.flatMap((quarter) => {
    const yaw = (quarter * Math.PI) / 2;
    const [aheadX, , aheadZ] = directionOf(yaw, 0);
    return RING.aside.map((aside) => ({
      at: [x + aheadX * RING.metres - aheadZ * aside, z + aheadZ * RING.metres + aheadX * aside] as const,
      yaw,
    }));
  });
}

/** One in each gap and one in each corner, and all of them look outwards. */
function spotsAround([x, z]: FlatPlace): BuildSpot[] {
  return QUARTERS.flatMap((quarter) => {
    return [
      { turns: quarter, metres: SPOTS.gap },
      { turns: quarter + 0.5, metres: Math.hypot(SPOTS.corner, SPOTS.corner) },
    ].map(({ turns, metres }) => {
      const yaw = (turns * Math.PI) / 2;
      const [aheadX, , aheadZ] = directionOf(yaw, 0);
      return { at: [x + aheadX * metres, z + aheadZ * metres] as const, yaw };
    });
  });
}

/** The positions of a map, one after the other. Throws for a map on which nobody can hold out. */
export function routeOn(map: MapId): readonly StandPosition[] {
  const route = ROUTES.get(map);
  if (route === undefined) {
    throw new RangeError(`There is no position to hold on map ${map}.`);
  }
  return route;
}

/** The position with that number, which begins with 0. */
export function positionOn(map: MapId, leg: number): StandPosition {
  const found = routeOn(map)[leg];
  if (found === undefined) {
    throw new RangeError(`There is no position ${leg} on map ${map}.`);
  }
  return found;
}

/** All spots of all positions. What is set up is told by its number in this list. */
export function spotsOn(map: MapId): (BuildSpot & { leg: number })[] {
  return routeOn(map).flatMap(({ spots }, leg) => spots.map((spot) => ({ ...spot, leg })));
}

export function isAtPosition({ at, metres }: StandPosition, [x, , z]: readonly [number, number, number]): boolean {
  return Math.hypot(x - at[0], z - at[1]) < metres;
}

/** What the dead can walk on: everything around the positions, and between them, in whole metres. */
export function groundsOf(route: readonly StandPosition[]): Area {
  const [allX, allZ] = [route.map(({ at }) => at[0]), route.map(({ at }) => at[1])];
  const [x, z] = [Math.floor(Math.min(...allX)) - REACH, Math.floor(Math.min(...allZ)) - REACH];
  return { x, z, width: Math.ceil(Math.max(...allX)) + REACH - x, depth: Math.ceil(Math.max(...allZ)) + REACH - z };
}

/** A stage as it is for a last stand: everybody starts at the first position, without any vehicles or fixed guns. */
export function atLastStand({ map, world }: Stage): Stage {
  const route = routeOn(map.id);
  const { start } = positionOn(map.id, 0);
  const [west, east] = map.sides;
  const spawns = [start];
  return {
    map: {
      ...map,
      sides: [
        { ...west, spawns },
        { ...east, spawns },
      ],
      supplies: [...map.supplies, ...route.flatMap(({ supplies }) => supplies)],
      strongholds: [],
      tanks: [],
      cars: [],
      planes: [],
      guns: [],
    },
    world,
  };
}
