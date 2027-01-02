import type { RoomSettings } from "@rookmarch/shared/room-plan";
import { isAgainstTheDead, Mode } from "@rookmarch/shared/rules";
import type { JSX } from "preact";

import { Check } from "../check.tsx";
import { Picker, type PickerProps } from "../picker/picker.tsx";
import { GAME_CHOICES, HOUR_CHOICES, LENGTH_CHOICES, MAP_CHOICES, pointChoices } from "./rule-choices.ts";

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
  // The dead come where they can, by night, and until it is over.
  const isBetweenTeams = !isAgainstTheDead(mode);
  // There is only one pitch, and no shell harms a tank on it.
  const isFootball = mode === Mode.football;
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
      {isBetweenTeams && !isFootball && (
        <Field
          label="Map"
          value={map}
          groups={MAP_CHOICES}
          hasCards
          isDisabled={isDisabled}
          onChange={(wanted) => {
            onChange({ map: wanted });
          }}
        />
      )}
      {isBetweenTeams && (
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
      {isBetweenTeams && <LengthFields settings={settings} isDisabled={isDisabled} onChange={onChange} />}
      {!isFootball && (
        <Check
          isOn={hasFriendlyFire}
          isDisabled={isDisabled}
          onChange={(isOn) => {
            onChange({ hasFriendlyFire: isOn });
          }}
        >
          Friendly fire
        </Check>
      )}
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
        label={settings.mode === Mode.football ? "Goals to win" : "Points to win"}
        value={settings.pointsToWin}
        groups={pointChoices(settings.mode)}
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
