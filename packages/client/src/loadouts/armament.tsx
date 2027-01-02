import type { Loadout } from "@rookmarch/shared/combat/loadouts";
import type { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";
import { useMemo, useState } from "preact/hooks";

import { TraitList } from "../armoury/trait-list.tsx";
import { Picker } from "../picker/picker.tsx";
import { aboutPart } from "./about-part.ts";
import { chosenLoadouts, exchanged, PART_NAMES, PARTS, type Part, partName, type Slots, withChosen } from "./slots.ts";
import { weaponChoices } from "./weapon-choices.ts";

/** What somebody looks at while they choose, and null once they no longer do. */
export type Glance = { part: Part; name: string } | null;

type ArmamentProps<Kept extends Slots> = {
  team: Team;
  kept: Kept;
  onChange: (kept: Kept) => void;
  onGlance?: (glance: Glance) => void;
  /** The pointer of the game is drawn on the page, and what opens must not cover it. */
  isInPlace?: boolean;
};

/** The four things in the chosen loadout, each of which opens everything that could be there instead. */
export function Armament<Kept extends Slots>(props: ArmamentProps<Kept>): JSX.Element {
  const { team, kept, onChange } = props;
  const loadouts = chosenLoadouts(kept);
  return (
    <div class="armament">
      {PARTS.map((part) => (
        <PartTile
          key={part}
          part={part}
          team={team}
          loadout={loadouts[team]}
          isInPlace={props.isInPlace === true}
          onGlance={(name) => {
            props.onGlance?.(name === null ? null : { part, name });
          }}
          onChange={(loadout) => {
            onChange(withChosen(kept, { loadouts: { ...loadouts, [team]: loadout } }));
          }}
        />
      ))}
    </div>
  );
}

type PartTileProps = {
  part: Part;
  team: Team;
  loadout: Loadout;
  isInPlace: boolean;
  onGlance: (name: string | null) => void;
  onChange: (loadout: Loadout) => void;
};

function PartTile({ part, team, loadout, isInPlace, onGlance, onChange }: PartTileProps): JSX.Element {
  const [pointed, setPointed] = useState<string | null>(null);
  const { story, traits } = useMemo(
    () => aboutPart(pointed === null ? loadout : exchanged(team, loadout, part, pointed), part),
    [team, loadout, part, pointed],
  );
  return (
    <div class="part">
      <small>{PART_NAMES[part]}</small>
      <Picker
        label={PART_NAMES[part]}
        value={partName(loadout, part)}
        groups={weaponChoices(team, part)}
        isInPlace={isInPlace}
        details={
          <>
            <p>{story.text}</p>
            <TraitList traits={traits} />
          </>
        }
        onChange={(wanted) => {
          onChange(exchanged(team, loadout, part, wanted));
        }}
        onPoint={(name) => {
          setPointed(name);
          onGlance(name);
        }}
      />
    </div>
  );
}
