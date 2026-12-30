import type { FlatPlace, GameMap } from "@rookmarch/shared/maps/game-map";
import type { Team } from "@rookmarch/shared/team";

/** The middle of the first places where a team starts. */
export function baseOf({ sides }: GameMap, team: Team): FlatPlace {
  const places = sides.find((side) => side.team === team)?.spawns[0]?.places ?? [];
  const mean = (axis: 0 | 1): number =>
    places.reduce((sum, place) => sum + place[axis], 0) / Math.max(1, places.length);
  return [mean(0), mean(1)];
}
