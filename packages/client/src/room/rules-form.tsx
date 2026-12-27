import { BATTLE_MAP_IDS, mapOf, NIGHT_MAP, NIGHT_MAP_IDS } from "@rookmarch/shared/maps/maps";
import type { RoomSettings } from "@rookmarch/shared/room-plan";
import { MODES, Mode } from "@rookmarch/shared/rules";
import type { JSX } from "preact";

import { Check } from "../check.tsx";
import { MODE_NAMES } from "./plan-names.ts";

type RulesFormProps = {
  settings: RoomSettings;
  /** Only the host may change anything, and only before a match. */
  isDisabled: boolean;
  onChange: (settings: RoomSettings) => void;
};

/** What the matches of a room are like. */
export function RulesForm({ settings, isDisabled, onChange }: RulesFormProps): JSX.Element {
  const { mode, map, hasFriendlyFire, isOpen } = settings;
  const isNight = mode === Mode.night;
  const maps = isNight ? NIGHT_MAP_IDS : BATTLE_MAP_IDS;
  const shown = map ?? (isNight ? NIGHT_MAP : null);
  return (
    <form class="rules" aria-label="Rules">
      <label>
        Game
        <select
          value={mode}
          disabled={isDisabled}
          onChange={(event) => {
            const wanted = MODES.find((one) => one === event.currentTarget.value) ?? Mode.battle;
            // Nights have maps of their own.
            onChange({
              ...settings,
              mode: wanted,
              map: (wanted === Mode.night) === isNight ? map : null,
            });
          }}
        >
          {MODES.map((one) => (
            <option key={one} value={one}>
              {MODE_NAMES[one]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Map
        <select
          value={shown === null ? "" : mapOf(shown).name}
          disabled={isDisabled}
          onChange={(event) => {
            const wanted = event.currentTarget.value;
            onChange({ ...settings, map: maps.find((id) => mapOf(id).name === wanted) ?? null });
          }}
        >
          {!isNight && <option value="">Large maps in turns</option>}
          {maps.map((id) => (
            <option key={id} value={mapOf(id).name}>
              {mapOf(id).name}
            </option>
          ))}
        </select>
      </label>
      <Check
        isOn={hasFriendlyFire}
        isDisabled={isDisabled}
        onChange={(isOn) => {
          onChange({ ...settings, hasFriendlyFire: isOn });
        }}
      >
        Friendly fire
      </Check>
      <Check
        isOn={isOpen}
        isDisabled={isDisabled}
        onChange={(isOn) => {
          onChange({ ...settings, isOpen: isOn });
        }}
      >
        Strangers may join
      </Check>
    </form>
  );
}
