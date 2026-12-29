import { MAX_SLOT_NAME_LENGTH } from "@rookmarch/shared/combat/loadout-slots";
import type { Loadout } from "@rookmarch/shared/combat/loadouts";
import type { Team } from "@rookmarch/shared/team";
import type { ComponentChildren, JSX } from "preact";
import { useMemo, useState } from "preact/hooks";

import { type Exhibit, ExhibitType } from "../armoury/exhibit.ts";
import { ShowcaseCanvas } from "../armoury/showcase-canvas.tsx";
import { EQUIPMENT_STORIES, type Story, WEAPON_STORIES } from "../armoury/stories.ts";
import { TraitList } from "../armoury/trait-list.tsx";
import { equipmentTraits, type Trait, weaponTraits } from "../armoury/traits.ts";
import { TEAM_CLASSES, TEAM_NAMES } from "../hud/team-names.ts";
import { WEAPON_NAMES } from "../hud/weapon-names.ts";
import { EmblemIcon, Icon } from "../icons/icon.tsx";
import { weaponOutline } from "../icons/weapon-outlines.ts";
import { Picker } from "../picker/picker.tsx";
import type { Settings } from "../settings/settings.ts";
import { chosenLoadouts, exchanged, PART_NAMES, PARTS, Part, slotName, withChosen } from "./slots.ts";
import { weaponChoices } from "./weapon-choices.ts";

type LoadoutStageProps = {
  team: Team;
  settings: Settings;
  onChange: (settings: Settings) => void;
  /** Whatever belongs between the soldier and the slots. */
  children?: ComponentChildren;
};

/** The player's soldier with what they carry, and the five slots to keep that in. */
export function LoadoutStage({ team, settings, onChange, children }: LoadoutStageProps): JSX.Element {
  const [part, setPart] = useState<Part>(Part.primary);
  const loadouts = chosenLoadouts(settings);
  const loadout = loadouts[team];
  const slot = settings.slots[settings.chosenSlot];
  // What the player only looks at while they choose is on the stage already.
  const [pointed, setPointed] = useState<string | null>(null);
  const shown = useMemo(
    () => (pointed === null ? loadout : exchanged(team, loadout, part, pointed)),
    [team, loadout, part, pointed],
  );
  const { exhibit, story, traits } = useMemo(() => detailsOf(team, shown, part), [team, shown, part]);
  return (
    <section class="loadout-stage">
      <ShowcaseCanvas exhibit={exhibit} label={`A soldier of the ${TEAM_NAMES[team]} with ${partName(shown, part)}`} />
      <div class="about">
        <label class="slot-name">
          <span class={TEAM_CLASSES[team]}>
            <EmblemIcon team={team} /> Name of the loadout
          </span>
          <input
            type="text"
            value={slot?.name ?? ""}
            maxLength={MAX_SLOT_NAME_LENGTH}
            autoComplete="off"
            spellcheck={false}
            onInput={(event) => {
              onChange(withChosen(settings, { name: event.currentTarget.value }));
            }}
          />
        </label>
        <div class="parts">
          {PARTS.map((one) => (
            <PartRow
              key={one}
              part={one}
              team={team}
              loadout={loadout}
              isShown={one === part}
              onPoint={(name) => {
                setPart(one);
                setPointed(name);
              }}
              onChange={(changed) => {
                setPart(one);
                onChange(withChosen(settings, { loadouts: { ...loadouts, [team]: changed } }));
              }}
            />
          ))}
        </div>
        <p>{story.text}</p>
        <TraitList traits={traits} />
      </div>
      {children}
      <fieldset class="slots">
        <legend>Loadout</legend>
        {settings.slots.map((one, index) => (
          <label key={index}>
            <input
              type="radio"
              name="slot"
              checked={index === settings.chosenSlot}
              onChange={() => {
                onChange({ ...settings, chosenSlot: index });
              }}
            />
            <Icon outline={weaponOutline(one.loadouts[team].primary)} name="" />
            {slotName(one, index)}
          </label>
        ))}
      </fieldset>
    </section>
  );
}

type PartRowProps = {
  part: Part;
  team: Team;
  loadout: Loadout;
  isShown: boolean;
  onPoint: (name: string | null) => void;
  onChange: (loadout: Loadout) => void;
};

function PartRow({ part, team, loadout, isShown, onPoint, onChange }: PartRowProps): JSX.Element {
  return (
    <div class={isShown ? "part shown" : "part"}>
      <span>{PART_NAMES[part]}</span>
      <Picker
        label={PART_NAMES[part]}
        value={partName(loadout, part)}
        groups={weaponChoices(team, part)}
        onChange={(wanted) => {
          onChange(exchanged(team, loadout, part, wanted));
        }}
        onPoint={onPoint}
      />
    </div>
  );
}

function partName(loadout: Loadout, part: Part): string {
  return WEAPON_NAMES[loadout[part]];
}

function detailsOf(team: Team, loadout: Loadout, part: Part): { exhibit: Exhibit; story: Story; traits: Trait[] } {
  if (part === Part.utility) {
    const weapon = loadout.utility;
    return {
      exhibit: { type: ExhibitType.equipment, weapon, make: team },
      story: EQUIPMENT_STORIES[weapon],
      traits: equipmentTraits(weapon),
    };
  }
  const weapon = loadout[part];
  return {
    exhibit: { type: ExhibitType.soldier, team, weapon },
    story: WEAPON_STORIES[weapon],
    traits: weaponTraits(weapon),
  };
}
