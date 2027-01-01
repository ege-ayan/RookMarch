import type { FlatPlace, GameMap } from "@rookmarch/shared/maps/game-map";
import { BASE_POINT, baseOf, type Flags, frontOf, frontPoint, openPoints } from "@rookmarch/shared/spawn-points";
import type { Team } from "@rookmarch/shared/team";
import { WORLD_METRES } from "@rookmarch/shared/world/dimensions";
import { holderOf, ZONE_LETTERS, type ZoneState } from "@rookmarch/shared/zones";

import type { HudPoint } from "../hud/hud-state.ts";
import { STRONGHOLDS } from "../hud/stronghold-looks.ts";
import { Holder, holderFor } from "../scene/zones/holder.ts";

/** Every place on the map where a team may come in, or could if it held it. `chosen` is the number of one of them. */
export function spawnChoices(
  map: GameMap,
  flags: Flags,
  { team, chosen }: { team: Team; chosen: number },
): readonly HudPoint[] {
  const open = openPoints(map, flags, team);
  const front = frontOf(map, flags, team);
  const pointAt = (number: number, [x, z]: FlatPlace, state: ZoneState | null) => ({
    number,
    isChosen: number === chosen,
    isOpen: open.includes(number),
    isFront: number === frontPoint(map),
    holder: state === null ? Holder.friends : holderFor(team, holderOf(state)),
    x: x / WORLD_METRES.x,
    y: z / WORLD_METRES.z,
  });
  const first = BASE_POINT + 1;
  return [
    { ...pointAt(BASE_POINT, baseOf(map, team), null), name: "Base", kind: null },
    ...flags.zones.flatMap((state, index) => {
      const place = map.zones[index];
      return place === undefined
        ? []
        : [{ ...pointAt(first + index, place, state), name: ZONE_LETTERS[index] ?? "", kind: null }];
    }),
    ...flags.strongholds.flatMap((state, index) => {
      const site = map.strongholds[index];
      return site === undefined
        ? []
        : [
            {
              ...pointAt(first + map.zones.length + index, site.at, state),
              name: STRONGHOLDS[site.kind].name,
              kind: site.kind,
            },
          ];
    }),
    ...(front === null ? [] : [{ ...pointAt(frontPoint(map), front.at, null), name: "Front", kind: null }]),
  ];
}
