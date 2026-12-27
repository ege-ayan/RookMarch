import { CATALOGUE, type Entry, SECTION_IDS, type SectionId } from "@rookmarch/client/armoury/catalogue";
import type { GameMap, MapId } from "@rookmarch/shared/maps/game-map";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import type { Team } from "@rookmarch/shared/team";
import { WORLD_METRES } from "@rookmarch/shared/world/dimensions";

import { mapPath, pathOf, planOf, scene } from "../addresses.ts";
import { type Html, html } from "../html.ts";
import { MAP_STORIES } from "../map-stories.ts";
import type { Page } from "../page.ts";
import { classOf, opening, photo, playLink, portrait, teamName } from "../pieces.ts";
import { isOn } from "./vehicles.ts";

/** The large ones first. Crossroads is for a few people, or for the night. */
const SHOWN = [
  ...MAP_IDS.filter((id) => mapOf(id).night === null),
  ...MAP_IDS.filter((id) => mapOf(id).night !== null),
];

const MARKS = [
  ["Start", "S"],
  ["Tank", "T"],
  ["Aircraft", "A"],
  ["Gun", "G"],
] as const;

export function mapPages(): Page[] {
  return [overview(), ...SHOWN.map(mapPage)];
}

function overview(): Page {
  return {
    path: "/maps/",
    title: "Maps of Rookmarch",
    description: `${SHOWN.length} maps made of blocks that break: a Norman village, a factory in Stalingrad, a desert town, a frozen river. With plans of each.`,
    body: html`${opening(
      "Maps",
      "Each is half a kilometre long and made of blocks half a metre wide. Nearly all of them break.",
      "eisbruck-bridge",
      "Allied infantry cross a snowy bridge towards a gate tower.",
    )}
    ${SHOWN.map((id) => {
      const { setting, text, pictures } = MAP_STORIES[id];
      const [[picture, alt] = ["hero", ""]] = pictures;
      const [west, east] = teamsOf(mapOf(id));
      return html`<section class="place">
        <a href="${mapPath(id)}" tabindex="-1"><img src="${scene(picture)}" width="1280" height="720" loading="lazy" alt="${alt}" /></a>
        <div>
          <p class="role">${setting}</p>
          <h2><a href="${mapPath(id)}">${mapOf(id).name}</a></h2>
          <p>${text}</p>
          <p>${side(west)} from the west, ${side(east)} from the east</p>
        </div>
      </section>`;
    })}`,
  };
}

function mapPage(id: MapId): Page {
  const map = mapOf(id);
  const { setting, text, lanes, moment, pictures } = MAP_STORIES[id];
  const [[first, alt] = ["hero", ""], ...others] = pictures;
  const next = SHOWN[(SHOWN.indexOf(id) + 1) % SHOWN.length] ?? id;
  return {
    path: mapPath(id),
    title: `${map.name}: a map of Rookmarch`,
    description: text,
    body: html`${opening(map.name, `${setting}. ${text}`, first, alt)}
    <section class="lanes">
      <h2>Three ways through</h2>
      <ol>${lanes.map(([name, what]) => html`<li><h3>${name}</h3><p>${what}</p></li>`)}</ol>
    </section>
    ${plan(map)}
    <section class="gallery">${others.map(([name, what]) => photo(name, what, what))}</section>
    <section class="moment"><p>${moment}</p>${playLink()}</section>
    ${machines(id)}
    <nav class="neighbours"><a href="${mapPath(next)}" rel="next"><img class="portrait" src="${planOf(next)}" loading="lazy" alt="" /><span>Next</span>${mapOf(next).name}</a></nav>`,
  };
}

/** The map from above, with a mark for everything that can be used. */
function plan({ id, name, sides, tanks, planes, guns }: GameMap): Html {
  const starts = sides.flatMap(({ team, spawns }) =>
    spawns.flatMap(({ places: [at] }) => (at === undefined ? [] : [{ at, team }])),
  );
  const marked = [starts, tanks, planes, guns] as const;
  return html`<section class="plan">
      <h2>From above</h2>
      <p>A pixel for every block, north at the top. The fight is in the middle. Tanks and aircraft start further out.</p>
      <div class="sheet">
        <img src="${planOf(id)}" width="1024" height="640" loading="lazy" alt="Plan of ${name}" />
        ${MARKS.flatMap(([what, letter], index) =>
          (marked[index] ?? []).map(
            ({ at: [x, z], team }) =>
              html`<span class="mark ${classOf(team)}" style="left: ${percent(x, WORLD_METRES.x)}; top: ${percent(z, WORLD_METRES.z)}" title="${what}, ${team === null ? "whoever comes first" : teamName(team)}">${letter}</span>`,
          ),
        )}
      </div>
      <ul class="legend">${MARKS.map(([what, letter]) => html`<li><span class="mark">${letter}</span>${what}</li>`)}${sides.map(
        ({ team }) => html`<li><span class="mark ${classOf(team)}"></span>${teamName(team)}</li>`,
      )}</ul>
    </section>`;
}

/** Everything with an engine or a mount that stands on a map. */
function machines(id: MapId): Html {
  const found = SECTION_IDS.flatMap((section) =>
    CATALOGUE[section].filter(({ exhibit }) => isOn(exhibit, id)).map((entry) => [section, entry] as const),
  );
  return html`<section class="shelf">
      <header><h2>What you find there</h2></header>
      <ul class="people wide">${found.map(([section, entry]) => machine(section, entry))}</ul>
    </section>`;
}

function machine(section: SectionId, entry: Entry): Html {
  return html`<li><a href="${pathOf(section, entry.id)}">${portrait(section, entry)}${entry.name}<small class="${classOf(entry.team)}">${entry.role}</small></a></li>`;
}

function side(team: Team): Html {
  return html`<span class="${classOf(team)}">${teamName(team)}</span>`;
}

function percent(metres: number, all: number): string {
  return `${((metres / all) * 100).toFixed(2)}%`;
}
