import { HOURS } from "@rookmarch/shared/maps/hour";
import { BATTLE_MAP_IDS, mapOf, NIGHT_MAP_IDS } from "@rookmarch/shared/maps/maps";
import { firstWaveOf, NIGHT_HOURS } from "@rookmarch/shared/night/waves";
import { MATCH_MINUTES, type RoomSettings, WINNING_POINTS } from "@rookmarch/shared/room-plan";
import { MODES, Mode } from "@rookmarch/shared/rules";
import type { JSX } from "preact";

import { Check } from "../check.tsx";
import { hourName } from "../hud/hour-names.ts";
import { HOUR_NAMES, MODE_NAMES } from "./plan-names.ts";

type RulesFormProps = {
  settings: RoomSettings;
  /** Only the host may change anything, and only before a match. */
  isDisabled: boolean;
  /** Gets only what is new. */
  onChange: (change: Partial<RoomSettings>) => void;
};

/** What the matches of a room are like. */
export function RulesForm({ settings, isDisabled, onChange }: RulesFormProps): JSX.Element {
  const { mode, map, hour, hasFriendlyFire, isOpen } = settings;
  const isNight = mode === Mode.night;
  const maps = isNight ? NIGHT_MAP_IDS : BATTLE_MAP_IDS;
  return (
    <form class="rules" aria-label="Rules">
      <label>
        Game
        <select
          value={mode}
          disabled={isDisabled}
          onChange={(event) => {
            onChange({ mode: MODES.find((one) => one === event.currentTarget.value) ?? Mode.battle });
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
          value={map === null ? "" : mapOf(map).name}
          disabled={isDisabled}
          onChange={(event) => {
            const wanted = event.currentTarget.value;
            onChange({ map: maps.find((id) => mapOf(id).name === wanted) ?? null });
          }}
        >
          <option value="">{isNight ? "Any place with walls" : "Large maps in turns"}</option>
          {maps.map((id) => (
            <option key={id} value={mapOf(id).name}>
              {mapOf(id).name}
            </option>
          ))}
        </select>
      </label>
      {isNight && (
        <label>
          Begins with
          <select
            value={String(settings.nightHour)}
            disabled={isDisabled}
            onChange={(event) => {
              onChange({ nightHour: Number(event.currentTarget.value) });
            }}
          >
            {NIGHT_HOURS.map((one) => (
              <option key={one} value={String(one)}>
                Wave {firstWaveOf(one)}: {hourName(one)}
              </option>
            ))}
          </select>
        </label>
      )}
      {!isNight && (
        <label>
          Time
          <select
            value={hour === null ? "" : HOUR_NAMES[hour]}
            disabled={isDisabled}
            onChange={(event) => {
              const wanted = event.currentTarget.value;
              onChange({ hour: HOURS.find((one) => HOUR_NAMES[one] === wanted) ?? null });
            }}
          >
            <option value="">Day and night in turns</option>
            {HOURS.map((one) => (
              <option key={one} value={HOUR_NAMES[one]}>
                {HOUR_NAMES[one]}
              </option>
            ))}
          </select>
        </label>
      )}
      {!isNight && <LengthFields settings={settings} isDisabled={isDisabled} onChange={onChange} />}
      <Check
        isOn={hasFriendlyFire}
        isDisabled={isDisabled}
        onChange={(isOn) => {
          onChange({ hasFriendlyFire: isOn });
        }}
      >
        Friendly fire
      </Check>
      <Check
        isOn={isOpen}
        isDisabled={isDisabled}
        onChange={(isOn) => {
          onChange({ isOpen: isOn });
        }}
      >
        Strangers may join
      </Check>
    </form>
  );
}

/** Whichever comes first ends a match. */
function LengthFields({ settings, isDisabled, onChange }: RulesFormProps): JSX.Element {
  return (
    <>
      <label>
        Length
        <select
          value={String(settings.matchMinutes)}
          disabled={isDisabled}
          onChange={(event) => {
            onChange({ matchMinutes: Number(event.currentTarget.value) });
          }}
        >
          {MATCH_MINUTES.map((minutes) => (
            <option key={minutes} value={String(minutes)}>
              {minutes} minutes
            </option>
          ))}
        </select>
      </label>
      <label>
        Points to win
        <select
          value={String(settings.pointsToWin)}
          disabled={isDisabled}
          onChange={(event) => {
            onChange({ pointsToWin: Number(event.currentTarget.value) });
          }}
        >
          {WINNING_POINTS.map((points) => (
            <option key={points} value={String(points)}>
              {points}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
