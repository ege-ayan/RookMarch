import type { Weapon } from "@rookmarch/shared/combat/arsenal";
import { FIRST_ARMS } from "@rookmarch/shared/night/first-arms";
import type { Team } from "@rookmarch/shared/team";
import type { ComponentChildren, JSX } from "preact";
import { useMemo } from "preact/hooks";

import { type Exhibit, ExhibitType } from "../armoury/exhibit.ts";
import { ShowcaseCanvas } from "../armoury/showcase-canvas.tsx";
import { TEAM_NAMES } from "../hud/team-names.ts";
import { WEAPON_NAMES } from "../hud/weapon-names.ts";
import { Icon } from "../icons/icon.tsx";
import { weaponOutline } from "../icons/weapon-outlines.ts";

/** The player's soldier as a night begins, when there is nothing to choose. */
export function NightStage({ team, children }: { team: Team; children: ComponentChildren }): JSX.Element {
  const pistol = FIRST_ARMS.pistols[team];
  const exhibit = useMemo((): Exhibit => ({ type: ExhibitType.soldier, team, weapon: pistol }), [team, pistol]);
  const arms: readonly Weapon[] = [pistol, FIRST_ARMS.blade, FIRST_ARMS.thrown];
  return (
    <section class="loadout-stage">
      <ShowcaseCanvas exhibit={exhibit} label={`A soldier of the ${TEAM_NAMES[team]} with ${WEAPON_NAMES[pistol]}`} />
      <div class="about">
        <h2>Night kit</h2>
        <p>Everybody starts the night with the same three things.</p>
        <ul class="night-kit">
          {arms.map((weapon) => (
            <li key={weapon}>
              <Icon outline={weaponOutline(weapon)} name="" /> {WEAPON_NAMES[weapon]}
            </li>
          ))}
        </ul>
        <p>Whatever is louder has to be bought, found or built before the lamps go out.</p>
      </div>
      {children}
    </section>
  );
}
