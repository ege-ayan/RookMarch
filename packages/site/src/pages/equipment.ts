import { CATALOGUE, type Entry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { TRADE_NAMES } from "@rookmarch/client/hud/weapon-names";
import { type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { PRESETS, STORES, TRADES } from "@rookmarch/shared/combat/loadouts";
import { TEAMS, type Team } from "@rookmarch/shared/team";

import { loadoutPath, pathOf, pictureOf, scene } from "../addresses.ts";
import { described, titled } from "../discovery/search-texts.ts";
import { collectionOf, thingOf } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import {
  card,
  classOf,
  neighbours,
  opening,
  portrait,
  teamFilter,
  teamName,
  trail,
  traitList,
  viewer,
} from "../pieces.ts";
import { sideName } from "../signs.ts";
import { presetEntry } from "./loadouts.ts";

const PARENTS = [{ name: "Equipment", path: "/equipment/" }] as const;

const { equipment } = CATALOGUE;

/** How to use each of them, for its own page. */
const ADVICE: Readonly<Record<ThrownWeapon, readonly string[]>> = {
  [Weapon.grenade]: [
    "Hold G while you aim, and let go to throw. It bursts three and a half seconds later.",
    "It bounces. A wall behind them is as good as a straight throw.",
    "It does little to a tank, but a few of them break a fixed gun.",
  ],
  [Weapon.smokeGrenade]: [
    "Throw it between you and them, not at your own feet.",
    "The cloud is nine metres across and hangs there for fourteen seconds. Bots lose sight of you as well.",
    "Smoke hides you from the enemy's map too.",
  ],
  [Weapon.ammoBox]: [
    "Everybody of your side who comes within a few steps gets their magazines and their grenades back.",
    "It serves ten times, or lasts a minute and a half, whichever is over first.",
    "Every map has boxes of its own, which never run out. They are on the map and marked wherever you look.",
  ],
  [Weapon.medicineBox]: [
    "Whoever stands within four metres heals about twenty health a second. There are five hundred in the box.",
    "Put it behind a wall. Those who need it are standing still.",
    "It does nothing for tanks. They want a spanner.",
  ],
  [Weapon.repairKit]: [
    "Stand beside a tank, a car or a fixed gun and hold G. Every turn gives it back a tenth of its health.",
    "You have ten turns, which is one whole tank. A box of ammunition has more.",
    "Without one, nothing on the ground ever gets its health back. Crews know this and will be friendly to you.",
  ],
  [Weapon.sandbags]: [
    "One press puts up a wall in front of you. You have three.",
    "Whoever stands beside sandbags aims with a much steadier hand, and so does everybody else who finds room there. It works with those that belong to the map too.",
    "They stop bullets. They do not stop a rocket, or a tank.",
  ],
  [Weapon.signalSmoke]: [
    "Four seconds after it has gone up, eight bombs fall in a row across it. That row is about forty metres long.",
    "It does not spare whoever has asked for it, nor your friends where friendly fire is on.",
    "Best against what cannot leave: a flak gun, a nest, a tank with a broken track.",
  ],
  [Weapon.bouncingMine]: [
    "It is armed a second and a half after you have laid it. Three of yours can lie about at a time.",
    "Doorways, ladders and flags. People look at the windows, not at the floor.",
    "Your own side can walk over it.",
  ],
  [Weapon.molotov]: [
    "It bursts where it lands, so there is nothing to wait for and nothing to throw back.",
    "Use it to close a door or a staircase for a while, rather than to hit somebody.",
    "The ground burns for seven seconds, for you as well. Do not follow it.",
  ],
  [Weapon.alarmClock]: [
    "Throw it away from your friends, and shoot while the dead look the other way.",
    "It is what gets you to somebody who lies on the ground.",
    "Bosses do not care what time it is.",
  ],
  [Weapon.snowGlobe]: [
    "Everybody within nine metres is drawn into it for four seconds, and then it closes.",
    "Throw it where they come from, not where they are. It holds as many as you like.",
    "The great ones are too large for it. What is around them is not.",
  ],
};

export function equipmentPages(): Page[] {
  return [overview(), ...equipment.map(equipmentPage)];
}

function overview(): Page {
  return {
    path: "/equipment/",
    name: "Equipment",
    parents: [],
    title: titled("WW2 equipment: grenades, smoke, mines, repair kits"),
    description: `${equipment.length} things for one key: grenades, smoke, molotovs, mines, sandbags, repair kits, ammo boxes and an air strike, with numbers and 3D models.`,
    share: {
      picture: scene("drop"),
      alt: "Allied parachutists come down over a village church.",
      line: "One key, and one thing on it",
    },
    subject: collectionOf(equipment.map(({ id, name }) => ({ name, path: pathOf(SectionId.equipment, id) }))),
    body: html`${opening(
      "Equipment",
      "Everybody takes one of these into battle, and it is always on the G key. Choose well, or choose something loud.",
      "drop",
      "Allied parachutists come down over a village church.",
    )}
    <div class="tools">${teamFilter()}<p>It goes into a slot of your <a href="/loadouts/">loadout</a>. Most can be had by everybody, and each side has one that the others only know from below.</p></div>
    <section class="shelf"><ul class="cards">${equipment.map((entry) => card(SectionId.equipment, entry))}</ul></section>`,
  };
}

function equipmentPage(entry: Entry): Page {
  const { id, name, role, text, team, traits } = entry;
  const item = itemOf(entry);
  const isAtNight = !TEAMS.some((one) => STORES[one].utility.includes(item));
  const owner = isAtNight ? "only on the Night Shift" : teamName(team);
  return {
    path: pathOf(SectionId.equipment, id),
    name,
    parents: PARENTS,
    title: titled(`${name}: how to use them in a WW2 shooter`, `${name}: WW2 equipment`),
    description: described(`${name} in Rookmarch, a free WW2 browser FPS.`, text, [
      "What it does, who has it, and a 3D model.",
    ]),
    share: {
      picture: pictureOf(SectionId.equipment, id),
      alt: `${name}, a voxel model from Rookmarch.`,
      line: isAtNight ? role : `${role}, ${owner}`,
    },
    subject: thingOf(name, text),
    isAtNight,
    body: html`<article class="exhibit">
      ${trail(PARENTS, name)}
      ${viewer(SectionId.equipment, entry)}
      <div class="about">
        <p class="role">${role}${isAtNight ? null : html`, ${sideName(team)}`}</p>
        <h1>${name}</h1>
        <p class="lead">${text}</p>
        ${traitList(traits)}
      </div>
      <div class="facts">
        <section>
          <h2>How to use it</h2>
          <ul class="advice">${ADVICE[item].map((line) => html`<li>${line}</li>`)}</ul>
        </section>
        ${isAtNight ? soldAtNight() : carriers(item)}
      </div>
      ${neighbours(SectionId.equipment, id)}
    </article>`,
  };
}

function soldAtNight(): Html {
  return html`<section>
        <h2>Where to get it</h2>
        <p>From the <a href="/night-shift/#stores">stores of the Night Shift</a>. Nobody would hand one out by day.</p>
      </section>`;
}

/** Whose loadouts have it to begin with. */
function carriers(item: ThrownWeapon): Html {
  const found = TEAMS.flatMap((team) => TRADES.map((trade) => ({ team, trade }))).filter(({ team, trade }) => {
    return PRESETS[trade][team].utility === item;
  });
  return html`<section>
        <h2>Who carries it</h2>
        <p>${ownersOf(item)} can put it into any <a href="/loadouts/">loadout</a>.${found.length === 0 ? null : " These have it from the start:"}</p>
        <ul class="people">${found.map(
          ({ team, trade }) =>
            html`<li><a href="${loadoutPath(trade)}">${portrait(SectionId.loadouts, presetEntry(team, trade))}${TRADE_NAMES[trade]}<small class="${classOf(team)}">${teamName(team)}</small></a></li>`,
        )}</ul>
      </section>`;
}

function ownersOf(item: ThrownWeapon): string {
  const owners: Team[] = TEAMS.filter((team) => STORES[team].utility.includes(item));
  return owners.length === TEAMS.length ? "Everybody" : owners.map((team) => `The ${teamName(team)}`).join(" and ");
}

function itemOf({ name, exhibit }: Entry): ThrownWeapon {
  if (exhibit.type !== ExhibitType.equipment) {
    throw new Error(`${name} is no equipment.`);
  }
  return exhibit.weapon;
}
