import { gearOf, KITS, Kit, MOST_SNIPERS } from "@rookmarch/shared/combat/kits";
import type { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";

import { Icon } from "../icons/icon.tsx";
import { weaponOutline } from "../icons/weapon-outlines.ts";
import { contentsOf, KIT_NAMES } from "./weapon-names.ts";

type KitPickerProps = {
  team: Team;
  wanted: Kit;
  /** What the player gets, which may not be what they want. */
  granted: Kit;
  onChange: (kit: Kit) => void;
};

/** What the player carries on foot in their next life. */
export function KitPicker({ team, wanted, granted, onChange }: KitPickerProps): JSX.Element {
  const isRefused = wanted === Kit.sniper && granted === Kit.boltRifleman;
  return (
    <div class="kit-picker">
      <ul aria-label="Class">
        {KITS.map((kit) => (
          <li key={kit}>
            <button
              type="button"
              aria-pressed={kit === wanted}
              onClick={() => {
                onChange(kit);
              }}
            >
              <Icon outline={weaponOutline(gearOf({ team, kit }).first)} name="" />
              {KIT_NAMES[kit]}
            </button>
          </li>
        ))}
      </ul>
      <p role="status">
        {isRefused
          ? `Your team has ${MOST_SNIPERS} snipers already. You get a bolt-action rifle.`
          : contentsOf(gearOf({ team, kit: wanted }))}
      </p>
    </div>
  );
}
