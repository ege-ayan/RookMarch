import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";
import type { RoomSettings } from "@rookmarch/shared/room-plan";
import { Mode } from "@rookmarch/shared/rules";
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
  return (
    <form class="rules" aria-label="Rules">
      <label>
        Game
        <select
          value={mode}
          disabled={isDisabled}
          onChange={(event) => {
            onChange({ ...settings, mode: event.currentTarget.value === Mode.night ? Mode.night : Mode.battle });
          }}
        >
          {Object.values(Mode).map((one) => (
            <option key={one} value={one}>
              {MODE_NAMES[one]}
            </option>
          ))}
        </select>
      </label>
      {mode === Mode.battle && (
        <label>
          Map
          <select
            value={map === null ? "" : mapOf(map).name}
            disabled={isDisabled}
            onChange={(event) => {
              const wanted = event.currentTarget.value;
              onChange({ ...settings, map: MAP_IDS.find((id) => mapOf(id).name === wanted) ?? null });
            }}
          >
            <option value="">Large maps in turns</option>
            {MAP_IDS.map((id) => (
              <option key={id} value={mapOf(id).name}>
                {mapOf(id).name}
              </option>
            ))}
          </select>
        </label>
      )}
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
