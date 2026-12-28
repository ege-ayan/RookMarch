import { KITS, Kit, MOST_SNIPERS } from "@rookmarch/shared/combat/kits";
import type { Team } from "@rookmarch/shared/team";
import type { ComponentChildren, JSX } from "preact";
import { useMemo } from "preact/hooks";

import { classEntry } from "../armoury/catalogue.ts";
import { ShowcaseCanvas } from "../armoury/showcase-canvas.tsx";
import { TraitList } from "../armoury/trait-list.tsx";
import { TEAM_CLASSES, TEAM_NAMES } from "../hud/team-names.ts";
import { KIT_NAMES } from "../hud/weapon-names.ts";
import { EmblemIcon } from "../icons/icon.tsx";

type ClassStageProps = {
  team: Team;
  wanted: Kit;
  /** What the player gets, which may not be what they want. Null before that is known. */
  granted: Kit | null;
  onChange: (kit: Kit) => void;
  /** Whatever belongs between the soldier and the choice. */
  children?: ComponentChildren;
};

/** The player's soldier as the others will see them, and the choice of what they carry. */
export function ClassStage({ team, wanted, granted, onChange, children }: ClassStageProps): JSX.Element {
  const { exhibit, name, role, text, traits } = useMemo(() => classEntry(team, wanted), [team, wanted]);
  const isRefused = wanted === Kit.sniper && granted !== null && granted !== Kit.sniper;
  return (
    <section class="class-stage">
      <ShowcaseCanvas exhibit={exhibit} label={`${name} of the ${TEAM_NAMES[team]}`} />
      <div class="about">
        <p class={TEAM_CLASSES[team]}>
          <EmblemIcon team={team} /> {role}
        </p>
        <h2>{name}</h2>
        <p>{text}</p>
        <TraitList traits={traits} />
      </div>
      {children}
      <fieldset class="kits">
        <legend>Class</legend>
        {KITS.map((kit) => (
          <label key={kit}>
            <input
              type="radio"
              name="kit"
              checked={kit === wanted}
              onChange={() => {
                onChange(kit);
              }}
            />
            {KIT_NAMES[kit]}
          </label>
        ))}
      </fieldset>
      {isRefused && (
        <p role="status" class="notice">
          Your team has {MOST_SNIPERS} snipers already. You go as a rifleman.
        </p>
      )}
    </section>
  );
}
