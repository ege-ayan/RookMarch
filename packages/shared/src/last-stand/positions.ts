import { type FlatPlace, MapId, type SpawnArea } from "../maps/game-map.ts";
import type { Stage } from "../maps/stage.ts";
import { directionOf } from "../movement/angles.ts";

/** A part of the world in whole metres. */
export type Area = { x: number; z: number; width: number; depth: number };

/** Somebody stood there and looked that way. */
type Stance = { at: FlatPlace; yaw: number };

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
  sandbags: readonly Stance[];
};

/** The dead get about this far around the positions, in metres to each side. */
const REACH = 62;

/** How far from its middle the sandbags around a position are, and how far each wall is from the middle of its side. */
const RING = { metres: 7.5, aside: [-6, -4.5, -3, 3, 4.5, 6] } as const;
const QUARTERS = [0, 1, 2, 3] as const;

/** People go from one position to another that lies about so far away, in metres. */
const WAY_METRES = { from: 70, to: 185 } as const;

/** By the maps on which people can hold out against the dead. Each night leads over some of them. */
const POSITIONS: ReadonlyMap<MapId, readonly StandPosition[]> = new Map([
  [
    MapId.mortain,
    [
      position("Market Square", [530, 316]),
      position("Chapel", [628.75, 212.25]),
      position("Hill Farm", [648, 378]),
      position("South Crossroads", [508, 438]),
      position("Bridge", [448, 326]),
      position("Abbey Gate", [496, 216]),
    ],
  ],
]);

export const STAND_MAP_IDS: readonly MapId[] = Array.from(POSITIONS.keys());

function position(name: string, at: FlatPlace): StandPosition {
  const [x, z] = at;
  return {
    ...{ name, at, metres: 14, sandbags: ringAround(at) },
    start: { places: [-3, 3].flatMap((byZ) => [-4, -2, 0, 2, 4].map((byX) => [x + byX, z + byZ] as const)), yaw: 0 },
    supplies: [[x + 3, z]],
  };
}

/** Walls on all four sides, with a gap in the middle of each. */
function ringAround([x, z]: FlatPlace): Stance[] {
  return QUARTERS.flatMap((quarter) => {
    const yaw = (quarter * Math.PI) / 2;
    const [aheadX, , aheadZ] = directionOf(yaw, 0);
    return RING.aside.map((aside) => ({
      at: [x + aheadX * RING.metres - aheadZ * aside, z + aheadZ * RING.metres + aheadX * aside] as const,
      yaw,
    }));
  });
}

/** All positions of a map. Throws for a map on which nobody can hold out. */
export function positionsOn(map: MapId): readonly StandPosition[] {
  const positions = POSITIONS.get(map);
  if (positions === undefined) {
    throw new RangeError(`There is no position to hold on map ${map}.`);
  }
  return positions;
}

/** The position with that number, which begins with 0. */
export function positionOn(map: MapId, number: number): StandPosition {
  const found = positionsOn(map)[number];
  if (found === undefined) {
    throw new RangeError(`There is no position ${number} on map ${map}.`);
  }
  return found;
}

/** The numbers of all positions to which people could go from that one. */
export function waysFrom(map: MapId, number: number): number[] {
  const { at } = positionOn(map, number);
  return Array.from(positionsOn(map).entries())
    .filter(([, other]) => {
      const metres = metresBetween(at, other.at);
      return metres >= WAY_METRES.from && metres <= WAY_METRES.to;
    })
    .map(([index]) => index);
}

export function metresBetween([x, z]: FlatPlace, [toX, toZ]: FlatPlace): number {
  return Math.hypot(toX - x, toZ - z);
}

export function isAtPosition({ at, metres }: StandPosition, [x, , z]: readonly [number, number, number]): boolean {
  return Math.hypot(x - at[0], z - at[1]) < metres;
}

/** What the dead can walk on: everything around the positions, and between them, in whole metres. */
export function groundsOf(positions: readonly StandPosition[]): Area {
  const [allX, allZ] = [positions.map(({ at }) => at[0]), positions.map(({ at }) => at[1])];
  const [x, z] = [Math.floor(Math.min(...allX)) - REACH, Math.floor(Math.min(...allZ)) - REACH];
  return { x, z, width: Math.ceil(Math.max(...allX)) + REACH - x, depth: Math.ceil(Math.max(...allZ)) + REACH - z };
}

/** A stage as it is for a last stand, without any vehicles or fixed guns. People start at the first position. */
export function atLastStand({ map, world }: Stage): Stage {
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
      supplies: [...map.supplies, ...positionsOn(map.id).flatMap(({ supplies }) => supplies)],
      strongholds: [],
      tanks: [],
      cars: [],
      planes: [],
      guns: [],
    },
    world,
  };
}
