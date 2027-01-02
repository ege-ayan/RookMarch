import { metresBetween, positionOn } from "@rookmarch/shared/last-stand/positions";
import type { StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { MapId } from "@rookmarch/shared/maps/game-map";
import { groundedAt } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Fate } from "@rookmarch/shared/night/night-state";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Roster, Tagged } from "../play/cast.ts";
import { TagLook } from "../play/name-tags.ts";

/** Signs have numbers below 0, as no player has. No others use these. */
const FIRST_CACHE_ID = -710;
/** In metres: how far above the ground a sign is, and from how far it can be seen. */
const CACHE_SIGN = { above: 0.9, visible: 45, most: 2 } as const;

const FIRST_ROAD_ID = -720;
/** The sign of a position to which people could go, in metres above it. */
const ROAD_SIGN_ABOVE = 6;

/** Where the positions are that people can choose from. */
export function roadSigns(
  { choices }: Pick<StandState, "choices">,
  { map, world, eyes }: { map: MapId; world: VoxelWorld; eyes: Position },
): Tagged[] {
  return choices.flatMap(({ goal }, index) => {
    if (goal === null) {
      return [];
    }
    const { at, name } = positionOn(map, goal);
    const [x, y, z] = groundedAt(world, at);
    const metres = Math.round(metresBetween([eyes[0], eyes[2]], at));
    const place: Position = [x, y + ROAD_SIGN_ABOVE, z];
    return [{ id: FIRST_ROAD_ID - index, name: `${name} ${metres} m`, place, look: TagLook.beacon }];
  });
}

/** Turns the names of those who lie on the ground into calls for help. */
export function withCalls(
  names: readonly Tagged[],
  { defenders }: Pick<StandState, "defenders">,
  { roster, eyes }: { roster: Roster; eyes: Position },
): Tagged[] {
  const fallen = new Set(defenders.filter(({ fate }) => fate === Fate.down).map(({ playerId }) => playerId));
  return names.map((tagged) => {
    const friend = fallen.has(tagged.id) ? roster.get(tagged.id) : undefined;
    const [x, , z] = tagged.place;
    const metres = Math.round(Math.hypot(x - eyes[0], z - eyes[2]));
    return friend === undefined
      ? tagged
      : { ...tagged, name: `+ Help ${friend.name}, ${metres} m`, look: TagLook.calling };
  });
}

/** Where the nearest boxes of parts are, through all walls, as most of them are in houses. */
export function cacheSigns({ caches }: Pick<StandState, "caches">, eyes: Position): Tagged[] {
  const { above, visible, most } = CACHE_SIGN;
  return nearestOf(caches, eyes, { visible, most }).map(({ place: [x, y, z], metres }, index) => {
    const name = `Parts ${Math.round(metres)} m`;
    return { id: FIRST_CACHE_ID - index, name, place: [x, y + above, z], look: TagLook.supply };
  });
}

function nearestOf(
  places: readonly Position[],
  eyes: Position,
  { visible, most }: Readonly<Record<"visible" | "most", number>>,
): { place: Position; metres: number }[] {
  return places
    .map((place) => ({ place, metres: Math.hypot(place[0] - eyes[0], place[2] - eyes[2]) }))
    .filter(({ metres }) => metres < visible)
    .toSorted((one, other) => one.metres - other.metres)
    .slice(0, most);
}
