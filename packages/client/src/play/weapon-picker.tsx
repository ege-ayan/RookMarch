import { PRIMARY_WEAPONS, type PrimaryWeapon } from "@rookmarch/shared/combat/soldier";
import type { JSX } from "preact";

import { WEAPON_NAMES } from "../hud/weapon-names.ts";

type WeaponPickerProps = { primary: PrimaryWeapon; onChange: (primary: PrimaryWeapon) => void };

export function WeaponPicker({ primary, onChange }: WeaponPickerProps): JSX.Element {
  return (
    <fieldset class="weapons">
      <legend>Weapon</legend>
      {PRIMARY_WEAPONS.map((weapon) => (
        <label key={weapon} class="check">
          <input
            type="radio"
            name="primary"
            checked={weapon === primary}
            onChange={() => {
              onChange(weapon);
            }}
          />
          {WEAPON_NAMES[weapon]}
        </label>
      ))}
      <p>Changes at your base, or when you come back.</p>
    </fieldset>
  );
}
