import type { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import type { RoomSettings } from "@rookmarch/shared/room-plan";
import { isAgainstTheDead, Mode } from "@rookmarch/shared/rules";
import type { JSX } from "preact";

import { furthestAct } from "../night/furthest-act.ts";
import { Picker, type PickerProps } from "../picker/picker.tsx";
import { mapPicture } from "../pictures/pictures.ts";
import {
  GAME_CHOICES,
  HOUR_CHOICES,
  LENGTH_CHOICES,
  MAP_CHOICES,
  nightActChoices,
  POINT_CHOICES,
} from "./rule-choices.ts";

type RulesFormProps = {
  settings: RoomSettings;
  /** Where the first match takes place. */
  firstMap: MapId;
  /** Only the host may change anything. */
  isDisabled: boolean;
  /** Gets only what is new. */
  onChange: (change: Partial<RoomSettings>) => void;
};

/** What the matches of a room are like, each rule on a tile that changes it. */
export function RulesForm({ settings, firstMap, isDisabled, onChange }: RulesFormProps): JSX.Element {
  const { mode, hasFriendlyFire, isOpen } = settings;
  return (
    <form class="rules" aria-label="Rules">
      <MapTile settings={settings} firstMap={firstMap} isDisabled={isDisabled} onChange={onChange} />
      <Rule
        label="Game"
        value={mode}
        groups={GAME_CHOICES}
        hasCards
        isDisabled={isDisabled}
        onChange={(wanted) => {
          onChange({ mode: wanted });
        }}
      />
      {/* The dead come where they can, by night, and until it is over. */}
      {!isAgainstTheDead(mode) && <BattleRules settings={settings} isDisabled={isDisabled} onChange={onChange} />}
      {mode === Mode.night && <NightRule settings={settings} isDisabled={isDisabled} onChange={onChange} />}
      <Switch
        label="Friendly fire"
        isOn={hasFriendlyFire}
        isDisabled={isDisabled}
        names={["Off", "On"]}
        onChange={(isOn) => {
          onChange({ hasFriendlyFire: isOn });
        }}
      />
      <Switch
        label="Strangers may join"
        isOn={isOpen}
        isDisabled={isDisabled}
        names={["No", "Yes"]}
        onChange={(isOn) => {
          onChange({ isOpen: isOn });
        }}
      />
      {mode === Mode.lastStand && (
        <p>
          Up to ten of you against the fallen. A night takes about eight minutes, and you decide whether another one
          follows
        </p>
      )}
    </form>
  );
}

function MapTile({ settings: { mode, map }, firstMap, isDisabled, onChange }: RulesFormProps): JSX.Element {
  const { name } = mapOf(firstMap);
  return (
    <div class="map-tile" style={{ backgroundImage: `url(${mapPicture(firstMap)})` }}>
      <small>{map === null && !isAgainstTheDead(mode) ? `Map, ${name} first` : "Map"}</small>
      {isAgainstTheDead(mode) ? (
        <strong>{name}</strong>
      ) : (
        <Picker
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
    </div>
  );
}

type SomeRulesProps = Pick<RulesFormProps, "settings" | "isDisabled" | "onChange">;

/** Whichever comes first, the time or the points, ends a match. */
function BattleRules({ settings, isDisabled, onChange }: SomeRulesProps): JSX.Element {
  return (
    <>
      <Rule
        label="Time"
        value={settings.hour}
        groups={HOUR_CHOICES}
        isDisabled={isDisabled}
        onChange={(hour) => {
          onChange({ hour });
        }}
      />
      <Rule
        label="Length"
        value={settings.matchMinutes}
        groups={LENGTH_CHOICES}
        isDisabled={isDisabled}
        onChange={(matchMinutes) => {
          onChange({ matchMinutes });
        }}
      />
      <Rule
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

function NightRule({ settings: { nightAct }, isDisabled, onChange }: SomeRulesProps): JSX.Element | null {
  // The host may have got further than whoever looks on.
  const acts = nightActChoices(Math.max(furthestAct(), nightAct));
  return (acts[0]?.choices.length ?? 0) < 2 ? null : (
    <Rule
      label="Begins with"
      value={nightAct}
      groups={acts}
      isDisabled={isDisabled}
      onChange={(wanted) => {
        onChange({ nightAct: wanted });
      }}
    />
  );
}

/** A picker with its name above it. */
function Rule<Value>(props: PickerProps<Value>): JSX.Element {
  return (
    <div class="rule">
      <small>{props.label}</small>
      <Picker {...props} />
    </div>
  );
}

type SwitchProps = {
  label: string;
  isOn: boolean;
  isDisabled: boolean;
  /** What it says when it is off, and when it is on. */
  names: readonly [string, string];
  onChange: (isOn: boolean) => void;
};

/** A rule that is either so or not, which one click changes. */
function Switch({ label, isOn, isDisabled, names: [off, on], onChange }: SwitchProps): JSX.Element {
  return (
    <div class="rule">
      <small>{label}</small>
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-label={label}
        disabled={isDisabled}
        onClick={() => {
          onChange(!isOn);
        }}
      >
        {isOn ? on : off}
      </button>
    </div>
  );
}
