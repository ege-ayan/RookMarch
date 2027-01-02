import type { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";

import { Icon } from "../icons/icon.tsx";
import { weaponOutline } from "../icons/weapon-outlines.ts";
import { type Slots, slotName } from "./slots.ts";

type SlotTilesProps<Kept extends Slots> = { team: Team; kept: Kept; onChange: (kept: Kept) => void };

/** The loadouts that the player keeps. One of them is always chosen, whatever they go into battle in. */
export function SlotTiles<Kept extends Slots>({ team, kept, onChange }: SlotTilesProps<Kept>): JSX.Element {
  return (
    <ul class="slot-tiles" aria-label="Loadout">
      {kept.slots.map((slot, index) => (
        <li key={index}>
          <button
            type="button"
            class="tile"
            aria-pressed={index === kept.chosenSlot}
            onClick={() => {
              onChange({ ...kept, chosenSlot: index });
            }}
          >
            <Icon outline={weaponOutline(slot.loadouts[team].primary)} name="" />
            {slotName(slot, index)}
          </button>
        </li>
      ))}
    </ul>
  );
}
