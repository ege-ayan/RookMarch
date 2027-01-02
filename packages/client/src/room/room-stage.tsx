import { FIRST_ARMS } from "@rookmarch/shared/night/first-arms";
import type { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";
import { useMemo, useState } from "preact/hooks";

import { type Exhibit, ExhibitType } from "../armoury/exhibit.ts";
import { ShowcaseCanvas } from "../armoury/showcase-canvas.tsx";
import { TEAM_NAMES } from "../hud/team-names.ts";
import { WEAPON_NAMES } from "../hud/weapon-names.ts";
import { exhibitOf } from "../loadouts/about-part.ts";
import { Armament, type Glance } from "../loadouts/armament.tsx";
import { SlotTiles } from "../loadouts/slot-tiles.tsx";
import { chosenLoadouts, exchanged, Part, partName } from "../loadouts/slots.ts";
import type { Settings } from "../settings/settings.ts";

type RoomStageProps = { team: Team; settings: Settings; onChange: (settings: Settings) => void };

/** The player's soldier, and below them what they carry. */
export function RoomStage({ team, settings, onChange }: RoomStageProps): JSX.Element {
  const loadout = chosenLoadouts(settings)[team];
  // What the player only looks at while they choose is in the hands of the soldier already.
  const [glance, setGlance] = useState<Glance>(null);
  const part = glance?.part ?? Part.primary;
  const shown = useMemo(
    () => (glance === null ? loadout : exchanged(team, loadout, glance.part, glance.name)),
    [team, loadout, glance],
  );
  const exhibit = useMemo(() => exhibitOf(team, shown, part), [team, shown, part]);
  return (
    <>
      <Soldier team={team} exhibit={exhibit} weapon={partName(shown, part)} />
      <div class="outfit">
        <SlotTiles team={team} kept={settings} onChange={onChange} />
        <Armament team={team} kept={settings} onChange={onChange} onGlance={setGlance} />
      </div>
    </>
  );
}

/** The player's soldier as a night begins, when there is nothing to choose. */
export function NightStage({ team }: { team: Team }): JSX.Element {
  const pistol = FIRST_ARMS.pistols[team];
  const exhibit = useMemo((): Exhibit => ({ type: ExhibitType.soldier, team, weapon: pistol }), [team, pistol]);
  const arms: readonly (keyof typeof WEAPON_NAMES)[] = [pistol, FIRST_ARMS.blade, FIRST_ARMS.thrown];
  return (
    <>
      <Soldier team={team} exhibit={exhibit} weapon={WEAPON_NAMES[pistol]} />
      <div class="outfit">
        <p>Everybody starts the night with the same three things</p>
        <ul class="night-kit">
          {arms.map((weapon) => (
            <li key={weapon}>{WEAPON_NAMES[weapon]}</li>
          ))}
        </ul>
      </div>
    </>
  );
}

function Soldier({ team, exhibit, weapon }: { team: Team; exhibit: Exhibit; weapon: string }): JSX.Element {
  return (
    <div class="soldier">
      <ShowcaseCanvas exhibit={exhibit} label={`A soldier of the ${TEAM_NAMES[team]} with ${weapon}`} />
    </div>
  );
}
