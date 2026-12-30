import { CATALOGUE, type Entry, SECTION_IDS, type SectionId } from "@rookmarch/client/armoury/catalogue";
import { STRONGHOLDS } from "@rookmarch/client/hud/stronghold-looks";
import type { GameMap, MapId, NightPlan } from "@rookmarch/shared/maps/game-map";
import { BATTLE_MAP_IDS, MAP_IDS, mapOf, NIGHT_MAP_IDS } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";

import { mapPath, pathOf, planOf, scene } from "../addresses.ts";
import { described, titled } from "../discovery/search-texts.ts";
import { articleUrl, collectionOf, thingOf } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import { MAP_STORIES } from "../map-stories.ts";
import { enginesThere, priceLine } from "../night-goods.ts";
import type { Page } from "../page.ts";
import { sizeOf } from "../picture-size.ts";
import { capitalized, classOf, counted, opening, photo, playLink, portrait, teamName, trail } from "../pieces.ts";
import { plannedArea } from "../plan-area.ts";
import { sideName } from "../signs.ts";
import { isOn } from "./vehicles.ts";

const PARENTS = [{ name: "Maps", path: "/maps/" }] as const;

/** The large ones first, and those that only the dead come to last. */
const SHOWN = [...MAP_IDS.filter((id) => !NIGHT_MAP_IDS.includes(id)), ...NIGHT_MAP_IDS];

const MARKS = [
  ["Start", "S"],
  ["Tank", "T"],
  ["Aircraft", "A"],
  ["Gun", "G"],
  ["Light vehicle", "V"],
  ["Stronghold", "H"],
  ["Ammunition", "B"],
  ["Store", "$"],
  ["Door", "D"],
  ["Machine", "M"],
] as const;

export function mapPages(): Page[] {
  return [overview(), ...SHOWN.map(mapPage)];
}

function overview(): Page {
  return {
    path: "/maps/",
    name: "Maps",
    parents: [],
    title: titled("Destructible WW2 maps: Stalingrad to Berlin"),
    description: described(
      `${capitalized(counted(SHOWN.length))} WW2 maps made of blocks that break: Stalingrad in the snow, Berlin, a desert town, Normandy, Kursk and more, by day and by night.`,
      "With a plan of each.",
    ),
    share: {
      picture: scene("berlin-gate"),
      alt: "Soviet infantry and a heavy tank in front of a tall gate with columns.",
      line: `${SHOWN.length} places to break`,
    },
    subject: collectionOf(SHOWN.map((id) => ({ name: mapOf(id).name, path: mapPath(id) }))),
    body: html`${opening(
      "Maps",
      "The large ones are a kilometre long, and all are made of blocks half a metre wide. Nearly every one of those breaks, by day and by night.",
      "berlin-gate",
      "Soviet infantry and a heavy tank in front of a tall gate with columns.",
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
          <p>${BATTLE_MAP_IDS.includes(id) ? html`${sideName(west)} from the west, ${sideName(east)} from the east` : "The dead, from everywhere"}</p>
        </div>
      </section>`;
    })}`,
  };
}

function mapPage(id: MapId): Page {
  const map = mapOf(id);
  const { setting, text, lanes, moment, pictures, real } = MAP_STORIES[id];
  const [[first, alt] = ["hero", ""], ...others] = pictures;
  const isBattlefield = BATTLE_MAP_IDS.includes(id);
  const next = SHOWN[(SHOWN.indexOf(id) + 1) % SHOWN.length] ?? id;
  return {
    path: mapPath(id),
    name: map.name,
    parents: PARENTS,
    title: titled(`${map.name}: ${isBattlefield ? "WW2 battle map" : "zombie map"} with plan`),
    description: described(`${map.name}, ${withSmallStart(setting)}.`, text, [
      "With a plan and pictures.",
      "A map of the free browser FPS Rookmarch.",
    ]),
    share: { picture: scene(first), alt, line: setting },
    subject: thingOf(map.name, text),
    isAtNight: !isBattlefield,
    body: html`${opening(map.name, `${setting}. ${text}`, first, alt)}
    <div class="tools">${trail(PARENTS, map.name)}</div>
    <section class="lanes">
      <h2>${isBattlefield ? "Three ways through" : "What the doors open"}</h2>
      <ol>${lanes.map(([name, what]) => html`<li><h3>${name}</h3><p>${what}</p></li>`)}</ol>
    </section>
    ${plan(map)}
    <section class="gallery">${others.map(([name, what]) => photo(name, what, what))}</section>
    <section class="moment"><p>${moment}</p>${playLink()}</section>
    ${
      real === undefined
        ? null
        : html`<section class="ledger"><h2>What really happened there</h2><p>${real.text}</p><p><a href="${articleUrl(real)}">${real.article} on Wikipedia</a></p></section>`
    }
    ${isBattlefield ? outskirts(map) : null}
    ${isBattlefield ? machines(id) : null}
    ${map.night === null ? null : nightThings(map.night, isBattlefield)}
    <nav class="neighbours"><a href="${mapPath(next)}" rel="next"><img class="portrait" src="${planOf(next)}" width="${sizeOf(planOf(next)).width}" height="${sizeOf(planOf(next)).height}" loading="lazy" alt="" /><span>Next</span>${mapOf(next).name}</a></nav>`,
  };
}

/** The map from above, with a mark for everything that can be used. */
function plan(map: GameMap): Html {
  const { id, name, sides, tanks, planes, guns, cars, strongholds, supplies, night } = map;
  const area = plannedArea(map);
  const starts = (BATTLE_MAP_IDS.includes(id) ? sides : sides.slice(0, 1)).flatMap(({ team, spawns }) =>
    spawns.flatMap(({ places: [at] }) => (at === undefined ? [] : [{ at, team }])),
  );
  // Of a house with several floors the plan shows the one on which people begin.
  const isShown = ({ level }: { level?: number }): boolean => night?.house === undefined || level === night.start.level;
  const [stores, doors, engines] = [night?.stores ?? [], night?.doors ?? [], night?.engines ?? []].map((sites) =>
    sites.filter(isShown).map(({ at }) => ({ at, team: null })),
  );
  const [owned, open] = [[...tanks], [...planes]].map((stands) => stands.map(({ at, make }) => ({ at, team: make })));
  const [emplaced, parked] = [[...guns], [...cars]].map((stands) => stands.map(({ at, make }) => ({ at, team: make })));
  const worthy = strongholds.map(({ at }) => ({ at, team: null }));
  const boxes = supplies.map((at) => ({ at, team: null }));
  const marked = [
    ...[starts, owned ?? [], open ?? [], emplaced ?? [], parked ?? [], worthy, boxes],
    ...[stores ?? [], doors ?? [], engines ?? []],
  ];
  const found = MARKS.filter((_, kind) => (marked[kind] ?? []).length > 0);
  return html`<section class="plan">
      <h2>From above</h2>
      <p>A pixel for every block, north at the top. ${BATTLE_MAP_IDS.includes(id) ? "The fight is in the middle. Tanks and aircraft arrive further out." : "This is the floor on which you start. There is more of it above, and more than you would like below."}</p>
      <div class="sheet">
        <img src="${planOf(id)}" width="${area.width * 2}" height="${area.depth * 2}" loading="lazy" alt="Plan of ${name}" />
        ${MARKS.flatMap(([what, letter], kind) =>
          (marked[kind] ?? []).map(
            ({ at: [x, z], team }) =>
              html`<span class="mark ${classOf(team)}" style="left: ${percent(x - area.x, area.width)}; top: ${percent(z - area.z, area.depth)}" title="${what}, ${team === null ? "whoever comes first" : teamName(team)}">${letter}</span>`,
          ),
        )}
      </div>
      <ul class="legend">${found.map(([what, letter]) => html`<li><span class="mark">${letter}</span>${what}</li>`)}${(
        BATTLE_MAP_IDS.includes(id) ? sides : []
      ).map(({ team }) => html`<li>${sideName(team)}</li>`)}</ul>
    </section>`;
}

/** What is worth holding far away from the fighting. */
function outskirts({ strongholds }: GameMap): Html {
  const text =
    strongholds.length === 1
      ? "One place away from the fighting helps a whole side while it holds it."
      : `${capitalized(counted(strongholds.length))} places away from the fighting help a whole side for as long as it holds them.`;
  return html`<section class="ledger">
      <h2>On the outskirts</h2>
      <p>${text} Stand inside until your flag is up.</p>
      <dl class="terms">${strongholds.map(({ kind }) => {
        const { name, effect } = STRONGHOLDS[kind];
        return html`<div><dt>${name}</dt><dd>${effect}.</dd></div>`;
      })}</dl>
    </section>`;
}

/** What the dead of a map find in their way, and what it costs to put it there. */
function nightThings({ doors, engines }: NightPlan, isBattlefield: boolean): Html {
  return html`<section class="stores machines">
      <h2>${isBattlefield ? "When the dead come" : "What stands there"}</h2>
      <p>${isBattlefield ? html`On the <a href="/night-shift/">Night Shift</a> traps and stranger things stand beside every road.` : html`Traps and stranger things, each of which is paid for once and works for everybody. The <a href="/night-shift/#stores">stores</a> sell the same everywhere.`}</p>
      ${enginesThere(engines)}
      ${doors.length === 0 ? null : html`<h3>Doors</h3><p>For four people. Fewer of you pay less.</p><ul class="wares">${doors.map(({ name, price }) => priceLine(name, price, null))}</ul>`}
    </section>`;
}

/** Everything with an engine or a mount that fights on a map. */
function machines(id: MapId): Html {
  const found = SECTION_IDS.flatMap((section) =>
    CATALOGUE[section].filter(({ exhibit }) => isOn(exhibit, id)).map((entry) => [section, entry] as const),
  );
  return html`<section class="shelf">
      <header><h2>What each side brings</h2></header>
      <ul class="people wide">${found.map(([section, entry]) => machine(section, entry))}</ul>
    </section>`;
}

function machine(section: SectionId, entry: Entry): Html {
  return html`<li><a href="${pathOf(section, entry.id)}">${portrait(section, entry)}${entry.name}<small class="${classOf(entry.team)}">${entry.role}</small></a></li>`;
}

/** For the middle of a sentence, unless it begins with a name. */
function withSmallStart(setting: string): string {
  return setting.replace(/^(In|On|Somewhere)\b/, (word) => word.toLowerCase());
}

function percent(metres: number, all: number): string {
  return `${((metres / all) * 100).toFixed(2)}%`;
}
