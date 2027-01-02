import type { BuildSpot } from "@rookmarch/shared/last-stand/positions";
import type { StandState } from "@rookmarch/shared/last-stand/stand-state";
import { groundedAt } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Tagged } from "../play/cast.ts";
import { TagLook } from "../play/name-tags.ts";

/** Signs have numbers below 0, as no player has. No others use these. */
const FIRST_CACHE_ID = -710;
const FIRST_SPOT_ID = -730;
/** In metres: how far above the ground a sign is, and from how far it can be seen. */
const CACHE_SIGN = { above: 0.9, visible: 45, most: 2 } as const;
const SPOT_SIGN = { above: 1.2, nearest: 2.4, visible: 16, most: 3 } as const;

/** Where the nearest boxes of parts are, through all walls, as most of them are in houses. */
export function cacheSigns({ caches }: Pick<StandState, "caches">, eyes: Position): Tagged[] {
  const { above, visible, most } = CACHE_SIGN;
  return nearestOf(caches, eyes, { nearest: 0, visible, most }).map(({ place: [x, y, z], metres }, index) => {
    const name = `Parts ${Math.round(metres)} m`;
    return { id: FIRST_CACHE_ID - index, name, place: [x, y + above, z], look: TagLook.supply };
  });
}

/** Where something could be set up, as long as there is anything to do that with. */
export function spotSigns(
  { devices, parts }: Pick<StandState, "devices" | "parts">,
  { spots, world, eyes }: { spots: readonly BuildSpot[]; world: VoxelWorld; eyes: Position },
): Tagged[] {
  if (parts === 0) {
    return [];
  }
  const free = spots.filter((_, spot) => devices.every((device) => device.spot !== spot));
  const places = free.map(({ at }) => groundedAt(world, at));
  return nearestOf(places, eyes, SPOT_SIGN).map(({ place: [x, y, z] }, index) => {
    return { id: FIRST_SPOT_ID - index, name: "Build", place: [x, y + SPOT_SIGN.above, z], look: TagLook.supply };
  });
}

function nearestOf(
  places: readonly Position[],
  eyes: Position,
  { nearest, visible, most }: Readonly<Record<"nearest" | "visible" | "most", number>>,
): { place: Position; metres: number }[] {
  return places
    .map((place) => ({ place, metres: Math.hypot(place[0] - eyes[0], place[2] - eyes[2]) }))
    .filter(({ metres }) => metres > nearest && metres < visible)
    .toSorted((one, other) => one.metres - other.metres)
    .slice(0, most);
}
