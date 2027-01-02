import type { StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { Position } from "@rookmarch/shared/movement/collision";

import type { Tagged } from "../play/cast.ts";
import { TagLook } from "../play/name-tags.ts";

/** Signs have numbers below 0, as no player has. No others use these. */
const FIRST_CACHE_ID = -710;
/** In metres: how far above the ground a sign is, and from how far it can be seen. */
const CACHE_SIGN = { above: 0.9, visible: 45, most: 2 } as const;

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
