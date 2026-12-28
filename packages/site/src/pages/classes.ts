import { CATALOGUE, classEntry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { KIT_STORIES, TEAM_STORIES } from "@rookmarch/client/armoury/stories";
import { KIT_NAMES, WEAPON_NAMES } from "@rookmarch/client/hud/weapon-names";
import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { gearOf, KITS, Kit } from "@rookmarch/shared/combat/kits";
import { TEAMS, Team } from "@rookmarch/shared/team";

import { classPath, pictureOf, scene } from "../addresses.ts";
import { described, titled } from "../discovery/search-texts.ts";
import { collectionOf, thingOf } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import { link, opening, portrait, teamName, trail, traitList, viewer } from "../pieces.ts";
import { sideName } from "../signs.ts";

const PARENTS = [{ name: "Classes", path: "/classes/" }] as const;

/** How to play each of them, for its own page. */
const ADVICE: Readonly<Record<Kit, readonly string[]>> = {
  [Kit.rifleman]: [
    "Two hits in the chest are enough at any distance you will fight at. Stop, aim, fire twice.",
    "Your grenades go off three and a half seconds after you let go. Bounce them off a wall and around the corner.",
    "Empty? The spade needs one blow, and reaches further than you would think.",
  ],
  [Kit.boltRifleman]: [
    "Keep your distance. Between two of your shots a submachine gun fires about ten.",
    "Fire, step behind the wall, work the bolt, step out somewhere else.",
    "A head counts double, but you do not need it. Aim for the middle, and wait until two of them stand in one line: the bullet goes through.",
  ],
  [Kit.shockTrooper]: [
    "Throw smoke into the street and cross it. It hides you for fourteen seconds, from bots too.",
    "Inside, you are faster than anybody. Outside, keep to the walls.",
    "You cannot fire while you sprint. Stop running one step before the door, not in it.",
  ],
  [Kit.shotgunner]: [
    "Within fifteen metres one shot is enough, and whoever stands beside your target gets some of it too. Further away, fire twice.",
    "Upper floors have two ways in. Listen for the ladder.",
    "The knife is quicker than reloading a double-barrelled gun. From behind it needs a single stab.",
  ],
  [Kit.support]: [
    "Put up your sandbags first, then kneel behind them. Standing up, you waste half of the belt.",
    "Drop your ammunition where the tank hunters are: rockets are what your team runs out of.",
    "Machine guns are how a street is closed. Fire at the corner, not at the soldier.",
  ],
  [Kit.antiTank]: [
    "From behind, any tank gives way twice as fast as from the front, and its engine is there too. Let it pass, then fire.",
    "A rocket opens a house as well. Make a door where nobody is watching.",
    "Your pistol is for the walk there. Do not start anything with it.",
  ],
  [Kit.sniper]: [
    "Hold your sights on somebody, and your whole team sees them for four seconds.",
    "Your bullet goes through two people and hits a third. After two shots they know which tower, so leave it.",
    "You have no second weapon. Whoever climbs up to you has won.",
  ],
};

export function classPages(): Page[] {
  return [overview(), ...KITS.map(classPage)];
}

function overview(): Page {
  return {
    path: "/classes/",
    name: "Classes",
    parents: [],
    title: titled("Seven soldier classes of a WW2 shooter"),
    description:
      "Rifleman, shock trooper, shotgunner, support, anti-tank or sniper: what each WW2 class carries on all three sides, how to play it, and 3D models.",
    share: {
      picture: scene("foundry-hall"),
      alt: "Two Soviet soldiers run through the ruined hall of a tractor factory.",
      line: "Seven ways to be useful",
    },
    subject: collectionOf(KITS.map((kit) => ({ name: KIT_NAMES[kit], path: classPath(kit) }))),
    body: html`${opening(
      "Classes",
      "Seven ways to be useful. Each is a fixed set, so nobody has a better one than you, only a different one.",
      "foundry-hall",
      "Two Soviet soldiers run through the ruined hall of a tractor factory.",
    )}
    ${KITS.map(
      (kit) => html`<section class="squad">
        <div>
          <p class="role">${KIT_STORIES[kit].role}</p>
          <h2><a href="${classPath(kit)}">${KIT_NAMES[kit]}</a></h2>
          <p>${KIT_STORIES[kit].text}</p>
        </div>
        <ul>${TEAMS.map((team) => {
          const entry = classEntry(team, kit);
          return html`<li><a href="${classPath(kit)}">${portrait(SectionId.classes, entry)}${sideName(team)}</a></li>`;
        })}</ul>
      </section>`,
    )}
    <section class="uniforms">
      <h2>Not sure?</h2>
      <p>Start as a rifleman, or read <a href="/manual/choose-a-class/">which class to choose</a>.</p>
    </section>
    <section class="uniforms">
      <h2>Three uniforms</h2>
      <p>Two of them meet on every map. Which one you wear is up to the map and the side you join.</p>
      <dl>${TEAMS.map((team) => html`<div><dt>${sideName(team)}</dt><dd>${TEAM_STORIES[team]}</dd></div>`)}</dl>
    </section>`,
  };
}

function classPage(kit: Kit): Page {
  const { role, text } = KIT_STORIES[kit];
  const name = KIT_NAMES[kit];
  const [first] = TEAMS;
  const shown = classEntry(first ?? Team.allies, kit);
  const next = KITS[(KITS.indexOf(kit) + 1) % KITS.length] ?? kit;
  return {
    path: classPath(kit),
    name,
    parents: PARENTS,
    title: titled(`${name} class: WW2 loadouts and how to play it`),
    description: described(`The ${name.toLowerCase()} in Rookmarch, a free WW2 browser FPS.`, text, [
      "Loadouts of all three sides, and tips.",
    ]),
    share: {
      picture: pictureOf(SectionId.classes, shown.id),
      alt: `${name}, a voxel soldier from Rookmarch.`,
      line: role,
    },
    subject: thingOf(name, text),
    body: html`<article class="exhibit">
      ${trail(PARENTS, name)}
      ${viewer(
        SectionId.classes,
        shown,
        TEAMS.map((team) => [teamName(team), SectionId.classes, classEntry(team, kit).id] as const),
      )}
      <div class="about">
        <p class="role">${role}</p>
        <h1>${name}</h1>
        <p class="lead">${text}</p>
        ${TEAMS.map((team) => {
          const { id, traits } = classEntry(team, kit);
          return html`<div data-traits="${SectionId.classes}/${id}"${id === shown.id ? null : html` hidden`}>${traitList(traits)}</div>`;
        })}
      </div>
      <div class="facts">
        <section>
          <h2>How to play it</h2>
          <ul class="advice">${ADVICE[kit].map((line) => html`<li>${line}</li>`)}</ul>
        </section>
        <section class="broad">
          <h2>What it carries</h2>
          <div class="kitbags">${TEAMS.map((team) => bagOf(team, kit))}</div>
        </section>
      </div>
      <nav class="neighbours"><a href="${classPath(next)}" rel="next">${portrait(SectionId.classes, classEntry(Team.axis, next))}<span>Next</span>${KIT_NAMES[next]}</a></nav>
    </article>`,
  };
}

function bagOf(team: Team, kit: Kit): Html {
  const { first, second, thrown, sandbags } = gearOf({ team, kit });
  return html`<div>
      <h3>${sideName(team)}</h3>
      <ul>
        ${[first, second].filter((weapon) => weapon !== null).map(gun)}
        ${thrown === null ? null : html`<li>${thrown.count === 1 ? WEAPON_NAMES[thrown.weapon] : `${thrown.count} ${WEAPON_NAMES[thrown.weapon].toLowerCase()}`}</li>`}
        ${sandbags === 0 ? null : html`<li>${sandbags} walls of sandbags</li>`}
      </ul>
    </div>`;
}

function gun(weapon: HandWeapon): Html | null {
  const entry = CATALOGUE.weapons.find(
    ({ exhibit }) => exhibit.type === ExhibitType.weapon && exhibit.weapon === weapon,
  );
  return entry === undefined
    ? null
    : html`<li>${portrait(SectionId.weapons, entry)}${link(SectionId.weapons, entry)}</li>`;
}
