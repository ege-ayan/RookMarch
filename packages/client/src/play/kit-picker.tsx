import { gearOf, KITS, Kit, MOST_SNIPERS } from "@rookmarch/shared/combat/kits";
import type { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";

import { contentsOf, KIT_NAMES } from "../hud/weapon-names.ts";

type KitPickerProps = {
  team: Team;
  wanted: Kit;
  /** What the player has now or gets next, which may not be what they want. Null before that is known. */
  granted: Kit | null;
  onChange: (kit: Kit) => void;
};

export function KitPicker({ team, wanted, granted, onChange }: KitPickerProps): JSX.Element {
  const isRefused = wanted === Kit.sniper && granted === Kit.boltRifleman;
  return (
    <fieldset class="kits">
      <legend>Class</legend>
      {KITS.map((kit) => (
        <label key={kit} class="check">
          <input
            type="radio"
            name="kit"
            checked={kit === wanted}
            onChange={() => {
              onChange(kit);
            }}
          />
          <span>
            {KIT_NAMES[kit]}
            <small>{contentsOf(gearOf({ team, kit }))}</small>
          </span>
        </label>
      ))}
      {isRefused && (
        <p role="status" class="notice">
          Your team has {MOST_SNIPERS} snipers already. You get a bolt-action rifle.
        </p>
      )}
      <p>Changes at your base, or when you come back.</p>
    </fieldset>
  );
}
