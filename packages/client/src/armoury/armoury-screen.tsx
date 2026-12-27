import type { JSX } from "preact";
import { useState } from "preact/hooks";

import { TEAM_CLASSES, TEAM_NAMES } from "../hud/team-names.ts";
import { CATALOGUE, type Entry, SECTION_IDS, SECTION_NAMES, SectionId } from "./catalogue.ts";
import { ShowcaseCanvas } from "./showcase-canvas.tsx";
import { TraitList } from "./trait-list.tsx";

/** Everything in the game to look at from all sides, with what it can do. */
export function ArmouryScreen({ onClose }: { onClose: () => void }): JSX.Element | null {
  const [section, setSection] = useState<SectionId>(SectionId.weapons);
  const entries = CATALOGUE[section];
  const [chosen, setChosen] = useState<string | null>(null);
  const entry = entries.find(({ id }) => id === chosen) ?? entries[0];
  if (entry === undefined) {
    return null;
  }
  return (
    <main class="armoury">
      <header>
        <h1>Armoury</h1>
        <nav aria-label="What to look at">
          {SECTION_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === section}
              onClick={() => {
                setSection(id);
                setChosen(null);
              }}
            >
              {SECTION_NAMES[id]}
            </button>
          ))}
        </nav>
        <button type="button" onClick={onClose}>
          Back
        </button>
      </header>
      <ul class="entries">
        {entries.map(({ id, name, team, role }) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={id === entry.id}
              onClick={() => {
                setChosen(id);
              }}
            >
              <span class={team === null ? undefined : TEAM_CLASSES[team]}>{name}</span>
              <small>{role}</small>
            </button>
          </li>
        ))}
      </ul>
      <ShowcaseCanvas exhibit={entry.exhibit} label={entry.name} />
      <EntryDetails entry={entry} />
    </main>
  );
}

function EntryDetails({ entry: { name, team, role, text, traits } }: { entry: Entry }): JSX.Element {
  return (
    <section class="about" aria-live="polite">
      <p class={team === null ? undefined : TEAM_CLASSES[team]}>
        {role}
        {team !== null && `, ${TEAM_NAMES[team]}`}
      </p>
      <h2>{name}</h2>
      <p>{text}</p>
      <TraitList traits={traits} />
    </section>
  );
}
