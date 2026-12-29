import { CATALOGUE, type Entry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { TEAM_STORIES, TRADE_STORIES } from "@rookmarch/client/armoury/stories";
import { TRADE_NAMES } from "@rookmarch/client/hud/weapon-names";
import type { HandWeapon, ThrownWeapon } from "@rookmarch/shared/combat/arsenal";
import { PRESETS, STORES, TRADES, Trade } from "@rookmarch/shared/combat/loadouts";
import { UTILITIES } from "@rookmarch/shared/combat/utilities";
import { TEAMS, Team } from "@rookmarch/shared/team";

import { loadoutPath, pictureOf, scene } from "../addresses.ts";
import { described, titled } from "../discovery/search-texts.ts";
import { collectionOf, thingOf } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import { counted, link, opening, portrait, teamName, trail, traitList, viewer } from "../pieces.ts";
import { sideName } from "../signs.ts";

const PARENTS = [{ name: "Loadouts", path: "/loadouts/" }] as const;

/** The parts of a loadout, with the key that takes each in hand. */
const PARTS = [
  ["primary", "Main weapon", "1"],
  ["secondary", "Second weapon", "2"],
  ["blade", "Blade", "3, or V for a quick blow"],
  ["utility", "Utility", "G"],
] as const;

/** How to play each of them, for its own page. */
const ADVICE: Readonly<Record<Trade, readonly string[]>> = {
  [Trade.rifleman]: [
    "Two hits in the chest are enough at any distance you will fight at. Stop, aim, fire twice.",
    "A grenade goes off three and a half seconds after you let go. Bounce it off a wall and around the corner.",
    "Empty? The spade needs one blow, and reaches further than you would think.",
  ],
  [Trade.assault]: [
    "Throw smoke into the street and cross it. It hides you for fourteen seconds, from bots too.",
    "Inside, you are faster than anybody. Outside, keep to the walls, and look around the corner with Q or E first.",
    "You cannot fire while you sprint. Stop running one step before the door, not in it.",
  ],
  [Trade.shotgunner]: [
    "Within fifteen metres one shot is enough, and whoever stands beside your target gets some of it too. Further away, fire twice.",
    "Upper floors have two ways in. Listen for the ladder.",
    "A blow with the blade is quicker than reloading a double-barrelled gun.",
  ],
  [Trade.gunner]: [
    "Find sandbags, or somebody who brings some, and kneel behind them. Standing up, you waste half of the belt.",
    "Drop your box of ammunition where the tank hunters are: rockets are what your team runs out of.",
    "Machine guns are how a street is closed. Fire at the corner, not at the soldier.",
  ],
  [Trade.tankHunter]: [
    "From behind, any tank gives way twice as fast as from the front, and its engine is there too. Let it pass, then fire.",
    "A rocket opens a house as well, and it takes a flak gun off its mount.",
    "Your repair kit is the only thing that gives a tank its health back. Its driver will wait for you, for once.",
  ],
  [Trade.marksman]: [
    "Hold your sights on somebody, and your whole team sees them for a few seconds.",
    "Your bullet goes through two people and hits a third. After two shots they know which tower, so leave it.",
    "Whoever climbs up to you finds you with a pistol. Keep it loaded.",
  ],
};

export function loadoutPages(): Page[] {
  return [overview(), ...TRADES.map(loadoutPage)];
}

function overview(): Page {
  return {
    path: "/loadouts/",
    name: "Loadouts",
    parents: [],
    title: titled("WW2 loadouts: build your own five soldiers"),
    description:
      "Five slots, each with a main weapon, a second one, a blade and a utility for every side. What each army has in its stores, and presets to start from.",
    share: {
      picture: scene("stalingrad-hall"),
      alt: "Two Soviet soldiers run through the ruined hall of a tractor factory.",
      line: "Five slots, and all of it is yours",
    },
    subject: collectionOf(TRADES.map((trade) => ({ name: TRADE_NAMES[trade], path: loadoutPath(trade) }))),
    body: html`${opening(
      "Loadouts",
      "There are no classes. There are five slots, and what goes into them is nobody's business but yours.",
      "stalingrad-hall",
      "Two Soviet soldiers run through the ruined hall of a tractor factory.",
    )}
    <section class="uniforms">
      <h2>How a slot is filled</h2>
      <p>Open the armoury in the menu, give a slot a name, and choose four things for each of the three sides. In a battle you pick a slot before every life. Your browser remembers them, and nobody else does.</p>
      <dl>${PARTS.map(([part, name, key]) => html`<div><dt>${name}</dt><dd>${PART_TEXTS[part]} Key: ${key}.</dd></div>`)}</dl>
    </section>
    <section class="shelf"><header><h2>What to start from</h2><p>Six ways to be useful. Five of them are in your slots already, and bots carry them too.</p></header></section>
    ${TRADES.map(
      (trade) => html`<section class="squad">
        <div>
          <p class="role">${TRADE_STORIES[trade].role}</p>
          <h2><a href="${loadoutPath(trade)}">${TRADE_NAMES[trade]}</a></h2>
          <p>${TRADE_STORIES[trade].text}</p>
        </div>
        <ul>${TEAMS.map(
          (team) =>
            html`<li><a href="${loadoutPath(trade)}">${portrait(SectionId.loadouts, presetEntry(team, trade))}${sideName(team)}</a></li>`,
        )}</ul>
      </section>`,
    )}
    <section class="uniforms">
      <h2>Not sure?</h2>
      <p>Start as a rifleman, or read <a href="/manual/choose-a-loadout/">what to take with you</a>.</p>
    </section>
    <section class="uniforms" id="stores">
      <h2>What each side has</h2>
      <p>Two of them meet on every map. Which one you wear is up to the map and the side you join, so every slot has something for all three.</p>
      <dl>${TEAMS.map((team) => html`<div><dt>${sideName(team)}</dt><dd>${TEAM_STORIES[team]}</dd>${PARTS.map(([part, name]) => stored(name, STORES[team][part]))}</div>`)}</dl>
    </section>`,
  };
}

const PART_TEXTS = {
  primary: "What you are there for: a rifle, a machine gun, a rocket launcher.",
  secondary: "A pistol, or something that should not fit into a holster.",
  blade: "It never runs dry.",
  utility: "Exactly one, from smoke to a repair kit. Some of them only one side has.",
} as const;

function stored(name: string, weapons: readonly (HandWeapon | ThrownWeapon)[]): Html {
  const links = weapons.map((weapon, index) => html`${index === 0 ? null : ", "}${linkTo(weapon)}`);
  return html`<dd><strong>${name}:</strong> ${links}</dd>`;
}

function loadoutPage(trade: Trade): Page {
  const { role, text } = TRADE_STORIES[trade];
  const name = TRADE_NAMES[trade];
  const shown = presetEntry(Team.allies, trade);
  const next = TRADES[(TRADES.indexOf(trade) + 1) % TRADES.length] ?? trade;
  return {
    path: loadoutPath(trade),
    name,
    parents: PARENTS,
    title: titled(`${name} loadout: WW2 weapons and how to play it`),
    description: described(`The ${name.toLowerCase()} in Rookmarch, a free WW2 browser FPS.`, text, [
      "Loadouts of all three sides, and tips.",
    ]),
    share: {
      picture: pictureOf(SectionId.loadouts, shown.id),
      alt: `${name}, a voxel soldier from Rookmarch.`,
      line: role,
    },
    subject: thingOf(name, text),
    body: html`<article class="exhibit">
      ${trail(PARENTS, name)}
      ${viewer(
        SectionId.loadouts,
        shown,
        TEAMS.map((team) => [teamName(team), SectionId.loadouts, presetEntry(team, trade).id] as const),
      )}
      <div class="about">
        <p class="role">${role}</p>
        <h1>${name}</h1>
        <p class="lead">${text}</p>
        ${TEAMS.map((team) => {
          const { id, traits } = presetEntry(team, trade);
          return html`<div data-traits="${SectionId.loadouts}/${id}"${id === shown.id ? null : html` hidden`}>${traitList(traits)}</div>`;
        })}
      </div>
      <div class="facts">
        <section>
          <h2>How to play it</h2>
          <ul class="advice">${ADVICE[trade].map((line) => html`<li>${line}</li>`)}</ul>
        </section>
        <section class="broad">
          <h2>What it carries</h2>
          <p>To begin with. Everything here can be <a href="/loadouts/#stores">swapped for something else</a>.</p>
          <div class="kitbags">${TEAMS.map((team) => bagOf(team, trade))}</div>
        </section>
      </div>
      <nav class="neighbours"><a href="${loadoutPath(next)}" rel="next">${portrait(SectionId.loadouts, presetEntry(Team.axis, next))}<span>Next</span>${TRADE_NAMES[next]}</a></nav>
    </article>`,
  };
}

function bagOf(team: Team, trade: Trade): Html {
  const { primary, secondary, blade, utility } = PRESETS[trade][team];
  const { count, isWork } = UTILITIES[utility];
  return html`<div>
      <h3>${sideName(team)}</h3>
      <ul>
        ${[primary, secondary, blade].map((weapon) => item(weapon, null))}
        ${item(utility, isWork || count === 1 ? null : `${counted(count)} of them`)}
      </ul>
    </div>`;
}

function item(weapon: HandWeapon | ThrownWeapon, note: string | null): Html {
  const [section, entry] = found(weapon);
  return html`<li>${portrait(section, entry)}<span>${link(section, entry)}${note === null ? null : `, ${note}`}</span></li>`;
}

function linkTo(weapon: HandWeapon | ThrownWeapon): Html {
  const [section, entry] = found(weapon);
  return link(section, entry);
}

/** The entry of something that is carried, and the section that it is in. */
function found(weapon: HandWeapon | ThrownWeapon): readonly [SectionId, Entry] {
  for (const section of [SectionId.weapons, SectionId.equipment]) {
    const entry = CATALOGUE[section].find(({ exhibit }) => "weapon" in exhibit && exhibit.weapon === weapon);
    if (entry !== undefined) {
      return [section, entry];
    }
  }
  throw new Error(`Nobody has written about weapon ${weapon}.`);
}

/** What a side finds in the slot of a trade at first. */
export function presetEntry(team: Team, trade: Trade): Entry {
  const entry = CATALOGUE.loadouts.find((one) => {
    return one.exhibit.type === ExhibitType.soldier && one.team === team && one.name === TRADE_NAMES[trade];
  });
  if (entry === undefined) {
    throw new Error(`Nobody has equipped ${TRADE_NAMES[trade]}.`);
  }
  return entry;
}
