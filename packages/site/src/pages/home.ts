import { CATALOGUE, SectionId } from "@rookmarch/client/armoury/catalogue";
import { TEAM_STORIES } from "@rookmarch/client/armoury/stories";
import { BATTLE_MAP_IDS, MAP_IDS, mapOf, NIGHT_MAP } from "@rookmarch/shared/maps/maps";
import { DAWN_WAVE } from "@rookmarch/shared/night/waves";
import { TEAMS, type Team } from "@rookmarch/shared/team";

import { GAME, mapPath, pathOf, scene } from "../addresses.ts";
import { THE_GAME } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import { MAP_STORIES } from "../map-stories.ts";
import type { Page } from "../page.ts";
import { entryOf, photo, playLink, portrait, viewer } from "../pieces.ts";
import { sideName } from "../signs.ts";
import { GUIDE_LINKS } from "./guides.ts";

const { weapons, tanks, aircraft, dead } = CATALOGUE;

const COUNTS: readonly (readonly [count: number, what: string, path: string])[] = [
  [weapons.length, "weapons", "/weapons/"],
  [tanks.length, "tanks", "/vehicles/tanks/"],
  [aircraft.length, "aircraft", "/vehicles/aircraft/"],
  [MAP_IDS.length, "maps", "/maps/"],
  [dead.length, "kinds of dead", "/night-shift/#dead"],
  [0, "downloads", GAME],
];

/** What can be turned around on the first page. */
const EXHIBITS = [
  ["Tiger", SectionId.tanks, "tiger"],
  ["Lightning", SectionId.aircraft, "lightning"],
  ["PPSh-41", SectionId.weapons, "ppsh-41"],
  ["Sniper", SectionId.classes, "allies-sniper"],
  ["88 mm gun", SectionId.guns, "fixed-88-mm-gun"],
  ["Old Iron", SectionId.dead, "old-iron"],
] as const;

/** Those for everybody at once. The small one is on the page of all maps. */
const LARGE_MAPS = BATTLE_MAP_IDS.filter((id) => mapOf(id).night === null);

export function homePage(): Page {
  return {
    path: "/",
    name: "Rookmarch",
    parents: [],
    title: "Rookmarch: free WW2 browser FPS with tanks, planes and zombies",
    description:
      "Free multiplayer WW2 shooter in your browser: 12 against 12 with tanks, planes and walls that break, or co-op zombies. No download, no account.",
    share: {
      picture: scene("hero"),
      alt: "Rookmarch: a town square under fire, made of voxels, with a tank, soldiers and two aircraft.",
      line: "A WW2 shooter made of blocks, in your browser",
    },
    subject: { mainEntity: THE_GAME },
    body: html`${hero()}
    <ul class="counts">${COUNTS.map(([count, what, path]) => html`<li><a href="${path}"><strong>${count}</strong> ${what}</a></li>`)}</ul>
    <section class="battle">
      <div>
        <h2>Twelve against twelve</h2>
        <p>The first side to 150 points wins. Go in on foot, in a tank or straight from the air: you choose before every life, with the map in front of you. Anyone can drive and anyone can fly.</p>
        <p>Or fight for ground: in <a href="/manual/#zones">zone capture</a> three flags count, and kills do not.</p>
        <p>Shells open walls, bombs bring houses down, and tanks drive right through them, so the corner you hid behind may be gone the next time you need it. Bots fill the empty places, and there is always somebody to shoot at.</p>
        <p><a href="/manual/">Read the field manual</a></p>
      </div>
      ${photo("column", "A Soviet tank rolls towards a collective farm while an aircraft crosses above it.")}
      ${photo("dogfight", "A Lightning chases a Messerschmitt over a desert town.")}
    </section>
    <section class="friends">
      ${photo("choice", "The choice before a battle: a map of a harbour town and its bay, the six classes, and cards with pictures of tanks and aircraft and their strengths.")}
      <div>
        <h2>No two tanks alike</h2>
        <p>A Tiger has the thickest front and the best gun, and turns like a house. A Sherman fires twice before it can answer. A T-34 is gone before either of them has aimed.</p>
        <p>Every nation built its machines in its own way, and you feel it as soon as you drive off. <a href="/manual/choose-a-tank/">Which tank to choose</a></p>
      </div>
    </section>
    <section class="turntable">
      <div>
        <h2>Pick it up and look at it</h2>
        <p>Everything here is the model from the game, block for block. Turn it around. <a href="/vehicles/">Vehicles</a>, <a href="/weapons/">weapons</a> and <a href="/classes/">classes</a> all have pages with their numbers.</p>
      </div>
      ${viewer(SectionId.tanks, entryOf(SectionId.tanks, "tiger"), EXHIBITS, true)}
    </section>
    <section class="sides">
      <h2>Three sides</h2>
      <div>${TEAMS.map(sideOf)}</div>
    </section>
    <section class="wall">
      <header><h2>The gun rack</h2><p>All of it is yours from the first minute.</p></header>
      <ul>${weapons.map((entry) => html`<li><a href="${pathOf(SectionId.weapons, entry.id)}">${portrait(SectionId.weapons, entry)}<span>${entry.name}</span></a></li>`)}</ul>
    </section>
    <section class="atlas">
      <h2>Places to break</h2>
      <p>From a hall in Stalingrad to a canal in Trieste, each a kilometre long. All of them by day, and all of them <a href="/manual/#night">by night</a>.</p>
      <div>${LARGE_MAPS.map((id) => {
        const { pictures, setting } = MAP_STORIES[id];
        const [[picture, alt] = ["hero", ""]] = pictures;
        return html`<a href="${mapPath(id)}"><img src="${scene(picture)}" width="1280" height="720" loading="lazy" alt="${alt}" /><strong>${mapOf(id).name}</strong><span>${setting}</span></a>`;
      })}</div>
    </section>
    <section class="night">
      <img src="${scene("night")}" width="1280" height="720" loading="lazy" alt="A crowd of the dead comes up a village street at night, one with a glowing belly, one with ox horns." />
      <div class="words">
        <h2>Night Shift</h2>
        <p>One to four of you, <a href="${mapPath(NIGHT_MAP)}">a dark mill village</a>, and the dead in waves. Earn points, spend them on guns, rations and doors, and pick your friends up when they go down.</p>
        <p>Something large comes in wave seven. Whoever still stands after wave ${DAWN_WAVE} sees the sun rise.</p>
        <p><a href="/night-shift/">Meet the dead</a></p>
      </div>
      <ul>${dead.map((entry) => html`<li><a href="${pathOf(SectionId.dead, entry.id)}">${portrait(SectionId.dead, entry)}<span>${entry.name}</span></a></li>`)}</ul>
    </section>
    <section class="friends">
      ${photo("lobby", "The lobby of a room, with twelve places on each side and a soldier in the middle.")}
      <div>
        <h2>Bring your friends</h2>
        <p>Create a room and send them the link. It takes them straight in, and nobody has to sign up for anything.</p>
        <p>Pick the map and the sides, and fill what is left with bots, from recruits who miss to aces who do not.</p>
        ${playLink()}
      </div>
    </section>
    <section class="ledger">
      <h2>Before your first match</h2>
      <p>Rookmarch is a multiplayer first-person shooter that runs in Chrome, Edge, Firefox or Safari. It costs nothing, sells nothing and keeps nothing: no levels, no unlocks, no account. Everybody has the same weapons, and an old laptop is enough.</p>
      <p>You can start a battle right away, alone against bots or with strangers. If you would rather know what you are doing:</p>
      <ul class="plain">${GUIDE_LINKS.map(({ name, path }) => html`<li><a href="${path}">${name}</a></li>`)}<li><a href="/manual/#questions">Questions and answers</a></li></ul>
    </section>`,
  };
}

function hero(): Html {
  return html`<header class="hero">
      <picture>
        <source media="(max-width: 44rem)" srcset="${scene("hero-narrow")}" />
        <img src="${scene("hero")}" width="1920" height="1080" fetchpriority="high" alt="Allied infantry and a Sherman cross a square towards an explosion while a fighter dives past the church." />
      </picture>
      <div class="words">
        <h1>Rookmarch <span>A free WW2 shooter made of blocks, in your browser</span></h1>
        <p>Open it, type a name, and you are in the fight.</p>
        ${playLink()}
        <p class="needs">No account and no download. Bring a keyboard and a mouse.</p>
      </div>
    </header>`;
}

/** A side with its soldier in front of its machines. */
function sideOf(team: Team): Html {
  const theirs = (section: SectionId): (typeof weapons)[number][] =>
    CATALOGUE[section].filter((entry) => entry.team === team);
  const [soldier] = theirs(SectionId.classes);
  const machines = [
    ...theirs(SectionId.tanks).map((entry) => [SectionId.tanks, entry] as const),
    ...theirs(SectionId.aircraft).map((entry) => [SectionId.aircraft, entry] as const),
  ];
  return html`<section>
      ${soldier === undefined ? null : portrait(SectionId.classes, soldier)}
      <h3>${sideName(team)}</h3>
      <p>${TEAM_STORIES[team]}</p>
      <ul>${machines.map(([section, entry]) => html`<li><a href="${pathOf(section, entry.id)}">${portrait(section, entry)}${entry.name}</a></li>`)}</ul>
    </section>`;
}
