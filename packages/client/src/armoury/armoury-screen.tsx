import { TEAMS, Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";
import { useState } from "preact/hooks";

import { TEAM_CLASSES, TEAM_NAMES } from "../hud/team-names.ts";
import { LoadoutStage } from "../loadouts/loadout-stage.tsx";
import type { Inside } from "../scene/insides/inside.ts";
import type { Settings } from "../settings/settings.ts";
import { CATALOGUE, type Entry, SECTION_IDS, SECTION_NAMES, SectionId } from "./catalogue.ts";
import { ShowcaseCanvas } from "./showcase-canvas.tsx";
import { TraitList } from "./trait-list.tsx";
import { xrayed } from "./xray.ts";
import { XrayLegend } from "./xray-legend.tsx";

/** The player's own loadouts come first. Those in the catalogue are only what everybody starts with. */
const MINE = "mine";
type Tab = SectionId | typeof MINE;
const TABS: readonly Tab[] = [MINE, ...SECTION_IDS.filter((id) => id !== SectionId.loadouts)];

type ArmouryScreenProps = {
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
  onClose: () => void;
};

/** What the player takes into a match, and everything in the game to look at from all sides. */
export function ArmouryScreen({ settings, onSettingsChange, onClose }: ArmouryScreenProps): JSX.Element {
  const [tab, setTab] = useState<Tab>(MINE);
  return (
    <main class="armoury">
      <header>
        <h1>Armoury</h1>
        <nav aria-label="What to look at">
          {TABS.map((one) => (
            <button
              key={one}
              type="button"
              aria-pressed={one === tab}
              onClick={() => {
                setTab(one);
              }}
            >
              {one === MINE ? "Your loadouts" : SECTION_NAMES[one]}
            </button>
          ))}
        </nav>
        <button type="button" onClick={onClose}>
          Back
        </button>
      </header>
      {tab === MINE ? (
        <OwnLoadouts settings={settings} onChange={onSettingsChange} />
      ) : (
        <Section key={tab} section={tab} />
      )}
    </main>
  );
}

/** Everybody has one of each for all three armies, as nobody knows where the next match puts them. */
function OwnLoadouts({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (settings: Settings) => void;
}): JSX.Element {
  const [team, setTeam] = useState<Team>(Team.allies);
  return (
    <div class="own-loadouts">
      <LoadoutStage team={team} settings={settings} onChange={onChange}>
        <nav class="armies" aria-label="Army">
          {TEAMS.map((one) => (
            <button
              key={one}
              type="button"
              class={TEAM_CLASSES[one]}
              aria-pressed={one === team}
              onClick={() => {
                setTeam(one);
              }}
            >
              {TEAM_NAMES[one]}
            </button>
          ))}
        </nav>
      </LoadoutStage>
    </div>
  );
}

function Section({ section }: { section: SectionId }): JSX.Element | null {
  const entries = CATALOGUE[section];
  const [chosen, setChosen] = useState<string | null>(null);
  const [isXraying, setIsXraying] = useState(false);
  const [pointed, setPointed] = useState<Inside | null>(null);
  const entry = entries.find(({ id }) => id === chosen) ?? entries[0];
  if (entry === undefined) {
    return null;
  }
  const opened = xrayed(entry.exhibit);
  return (
    <>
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
      <div class="view">
        <ShowcaseCanvas exhibit={entry.exhibit} label={entry.name} isXraying={isXraying} pointed={pointed} />
        {opened !== null && (
          <button
            type="button"
            class="xray"
            aria-pressed={isXraying}
            onClick={() => {
              setIsXraying(!isXraying);
            }}
          >
            X-ray
          </button>
        )}
        {opened !== null && isXraying && <XrayLegend xray={opened} pointed={pointed} onPoint={setPointed} />}
      </div>
      <EntryDetails entry={entry} />
    </>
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
