import type { Team } from "@rookmarch/shared/team";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import type { ComponentChildren, JSX } from "preact";
import { useMemo } from "preact/hooks";

import { type Exhibit, ExhibitType } from "../armoury/exhibit.ts";
import { ShowcaseCanvas } from "../armoury/showcase-canvas.tsx";
import { TEAM_NAMES } from "../hud/team-names.ts";
import { vehicleName } from "../hud/vehicle-names.ts";

/** What everybody drives in a match of football, when there is nothing to choose, and how it is played. */
export function FootballStage({ team, children }: { team: Team; children: ComponentChildren }): JSX.Element {
  const exhibit = useMemo((): Exhibit => ({ type: ExhibitType.tank, kind: TankKind.medium, make: team }), [team]);
  const name = vehicleName({ type: VehicleKind.tank, kind: TankKind.medium, make: team });
  return (
    <section class="loadout-stage">
      <ShowcaseCanvas exhibit={exhibit} label={`A ${name} of the ${TEAM_NAMES[team]}`} />
      <div class="about">
        <h2>Tank football</h2>
        <ul class="house-rules">
          <li>The ball is an aircraft bomb that never went off. Push it over their line, all of it.</li>
          <li>Shells kick it far, and do nothing to tanks.</li>
          <li>
            Ram it, shoot it or squeeze it too often, and it goes off. Leave it alone, and it calms down. The later in
            the match, the more it takes.
          </li>
          <li>Whoever is near when it goes off gets a new tank.</li>
        </ul>
      </div>
      {children}
    </section>
  );
}
