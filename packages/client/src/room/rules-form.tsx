import type { RoomSettings } from "@rookmarch/shared/room-plan";
import { Mode } from "@rookmarch/shared/rules";
import type { JSX } from "preact";

import { Check } from "../check.tsx";
import { Picker, type PickerProps } from "../picker/picker.tsx";
import {
  GAME_CHOICES,
  HOUR_CHOICES,
  LENGTH_CHOICES,
  mapChoicesOf,
  NIGHT_HOUR_CHOICES,
  POINT_CHOICES,
} from "./rule-choices.ts";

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
  return (
    <form class="rules" aria-label="Rules">
      <Field
        label="Game"
        value={mode}
        groups={GAME_CHOICES}
        hasCards
        isDisabled={isDisabled}
        onChange={(wanted) => {
          onChange({ mode: wanted });
        }}
      />
      <Field
        label="Map"
        value={map}
        groups={mapChoicesOf(mode)}
        hasCards
        isDisabled={isDisabled}
        onChange={(wanted) => {
          onChange({ map: wanted });
        }}
      />
      {isNight ? (
        <Field
          label="Begins with"
          value={settings.nightHour}
          groups={NIGHT_HOUR_CHOICES}
          isDisabled={isDisabled}
          onChange={(nightHour) => {
            onChange({ nightHour });
          }}
        />
      ) : (
        <Field
          label="Time"
          value={hour}
          groups={HOUR_CHOICES}
          isDisabled={isDisabled}
          onChange={(wanted) => {
            onChange({ hour: wanted });
          }}
        />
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
      <Field
        label="Length"
        value={settings.matchMinutes}
        groups={LENGTH_CHOICES}
        isDisabled={isDisabled}
        onChange={(matchMinutes) => {
          onChange({ matchMinutes });
        }}
      />
      <Field
        label="Points to win"
        value={settings.pointsToWin}
        groups={POINT_CHOICES}
        isDisabled={isDisabled}
        onChange={(pointsToWin) => {
          onChange({ pointsToWin });
        }}
      />
    </>
  );
}

/** A picker with its name before it. */
function Field<Value>(props: PickerProps<Value>): JSX.Element {
  return (
    <div class="field">
      <span>{props.label}</span>
      <Picker {...props} />
    </div>
  );
}
