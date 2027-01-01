import { type Area, type FlatPlace, MapId, type SpawnArea } from "../maps/game-map.ts";
import type { Stage } from "../maps/stage.ts";
import { directionOf } from "../movement/angles.ts";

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
  sandbags: readonly { at: FlatPlace; yaw: number }[];
};

/** The ways of the dead are worked out this far around a position, in metres to each side. */
const REACH = 100;

/** How far from its middle the sandbags around a position are, and how far each wall is from the middle of its side. */
const RING = { metres: 7.5, aside: [-6, -4.5, -3, 3, 4.5, 6] } as const;

const MARKET_SQUARE: StandPosition = {
  name: "Market Square",
  at: [530, 316],
  metres: 14,
  start: {
    places: [
      [526, 313],
      [528, 313],
      [530, 313],
      [532, 313],
      [534, 313],
      [526, 319],
      [528, 319],
      [530, 319],
      [532, 319],
      [534, 319],
    ],
    yaw: 0,
  },
  supplies: [[530, 316]],
  sandbags: ringAround([530, 316]),
};

/** By the maps on which people can hold out against the dead. */
const POSITIONS: ReadonlyMap<MapId, StandPosition> = new Map([[MapId.mortain, MARKET_SQUARE]]);

export const STAND_MAP_IDS: readonly MapId[] = Array.from(POSITIONS.keys());

/** Walls on all four sides, with a gap in the middle of each. */
function ringAround([x, z]: FlatPlace): StandPosition["sandbags"] {
  return [0, 1, 2, 3].flatMap((quarter) => {
    const yaw = (quarter * Math.PI) / 2;
    const [aheadX, , aheadZ] = directionOf(yaw, 0);
    return RING.aside.map((aside) => ({
      at: [x + aheadX * RING.metres - aheadZ * aside, z + aheadZ * RING.metres + aheadX * aside] as const,
      yaw,
    }));
  });
}

/** Throws for a map on which nobody can hold out. */
export function positionOn(map: MapId): StandPosition {
  const position = POSITIONS.get(map);
  if (position === undefined) {
    throw new RangeError(`There is no position to hold on map ${map}.`);
  }
  return position;
}

export function isAtPosition({ at, metres }: StandPosition, [x, , z]: readonly [number, number, number]): boolean {
  return Math.hypot(x - at[0], z - at[1]) < metres;
}

/** What the dead can walk on around a position. */
export function groundsOf({ at: [x, z] }: StandPosition): Area {
  return { x: x - REACH, z: z - REACH, width: REACH * 2, depth: REACH * 2 };
}

/** A stage as it is for a last stand: everybody starts at the position, and nobody has any vehicles or fixed guns. */
export function atLastStand({ map, world }: Stage): Stage {
  const { start, supplies } = positionOn(map.id);
  const [west, east] = map.sides;
  const spawns = [start];
  return {
    map: {
      ...map,
      sides: [
        { ...west, spawns },
        { ...east, spawns },
      ],
      supplies: [...map.supplies, ...supplies],
      strongholds: [],
      tanks: [],
      cars: [],
      planes: [],
      guns: [],
    },
    world,
  };
}
