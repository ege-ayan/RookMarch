import type { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";

import { Icon } from "../icons/icon.tsx";
import { weaponOutline } from "../icons/weapon-outlines.ts";
import { chosenLoadouts, type Slots, slotName } from "../loadouts/slots.ts";
import { contentsOf } from "./weapon-names.ts";

type SlotPickerProps = { team: Team; kept: Slots; onChoose: (slot: number) => void };

/** What the player carries on foot in their next life. */
export function SlotPicker({ team, kept, onChoose }: SlotPickerProps): JSX.Element {
  return (
    <div class="slot-picker">
      <ul aria-label="Loadout">
        {kept.slots.map((slot, index) => (
          <li key={index}>
            <button
              type="button"
              aria-pressed={index === kept.chosenSlot}
              onClick={() => {
                onChoose(index);
              }}
            >
              <Icon outline={weaponOutline(slot.loadouts[team].primary)} name="" />
              {slotName(slot, index)}
            </button>
          </li>
        ))}
      </ul>
      <p role="status">{contentsOf(chosenLoadouts(kept)[team])}</p>
    </div>
  );
}
