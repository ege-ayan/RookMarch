import { CATALOGUE, type Entry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { KIT_NAMES } from "@rookmarch/client/hud/weapon-names";
import { ARSENAL, type HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { buttOf } from "@rookmarch/shared/combat/butts";
import { armourDamageOf, damageAt, type Firearm } from "@rookmarch/shared/combat/firearm";
import { BodyPart, DAMAGE_SHARE } from "@rookmarch/shared/combat/hit-boxes";
import { gearOf, KITS, type Kit } from "@rookmarch/shared/combat/kits";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import { OFFERS, OfferKind, priceOf, StoreKind } from "@rookmarch/shared/night/stores";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { TEAMS, type Team } from "@rookmarch/shared/team";

import { classPath, pathOf, pictureOf, scene } from "../addresses.ts";
import { described, thingTitle, titled } from "../discovery/search-texts.ts";
import { collectionOf, thingOf } from "../discovery/structured-data.ts";
import { WEAPON_HISTORIES } from "../histories/weapons.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import {
  card,
  classOf,
  counted,
  entryOf,
  historySection,
  link,
  neighbours,
  opening,
  portrait,
  table,
  teamFilter,
  teamName,
  trail,
  traitList,
  viewer,
} from "../pieces.ts";
import { sideName } from "../signs.ts";
import { hitsToStop } from "./vehicle-tables.ts";

const DISTANCES = [10, 40, 80, 150] as const;

/** What is found under each heading, by the roles of the armoury. */
const GROUPS: readonly (readonly [name: string, text: string, roles: readonly string[]])[] = [
  ["Rifles", "One pull, one shot, no working of a bolt. What most people carry, and for a reason.", ["Rifle"]],
  [
    "Bolt-action rifles",
    "A single hit in the chest ends it, and the bullet goes on into whoever stands behind. A miss gives the other side a second to think.",
    ["Bolt-action rifle"],
  ],
  [
    "Submachine guns",
    "For doorways, stairs and cellars. Past thirty metres they are mostly noise.",
    ["Submachine gun"],
  ],
  ["Shotguns", "The last word in any room. Nobody has ever won a field with one.", ["Shotgun"]],
  [
    "Machine guns",
    "They hold a street, best with whoever holds them on one knee. Three or four hits are plenty.",
    ["Automatic rifle", "Machine gun"],
  ],
  [
    "Sniper rifles",
    "Two people per team may carry one. Everybody they aim at is marked for their friends, and one bullet can do for three.",
    ["Sniper rifle"],
  ],
  [
    "Against tanks",
    "Heavy, slow to load, and the reason tank crews look behind them.",
    ["Rocket launcher", "Anti-tank rifle"],
  ],
  ["Pistols", "Quicker to draw than anything is to reload.", ["Pistol"]],
  [
    "Blades",
    "They never run dry. A spade kills with one blow, a knife with one in the back. You only have to get there.",
    ["Blade"],
  ],
];

const PARENTS = [{ name: "Weapons", path: "/weapons/" }] as const;
const COLUMNS = [
  "Weapon",
  "Side",
  "Damage",
  "Rounds a minute",
  "Magazine",
  "Reload, s",
  "Metres a second",
  "Butt",
] as const;

const { weapons } = CATALOGUE;

export function weaponPages(): Page[] {
  return [overview(), ...weapons.map(weaponPage)];
}

function overview(): Page {
  return {
    path: "/weapons/",
    name: "Weapons",
    parents: [],
    title: titled("WW2 weapons compared: damage, fire rate, 3D models"),
    description: `All ${weapons.length} WW2 weapons of Rookmarch side by side: rifles, machine guns, snipers and rocket launchers, with damage, fire rate, reload time and a 3D model.`,
    share: {
      picture: scene("aurore-square"),
      alt: "Axis infantry in a village square made of voxels.",
      line: `${weapons.length} weapons of the Second World War`,
    },
    subject: collectionOf(weapons.map(({ id, name }) => ({ name, path: pathOf(SectionId.weapons, id) }))),
    body: html`${opening(
      "Weapons",
      `There are ${weapons.length} of them, and all are yours from the first minute. Nothing has to be unlocked, and nothing can be bought.`,
      "aurore-square",
      "Axis infantry on the cobbles of a village square.",
    )}
    <div class="tools">${teamFilter()}<p>Click one to turn it around and see how many hits it takes. V strikes with the butt of whatever you hold.</p></div>
    ${GROUPS.map(
      ([name, text, roles]) => html`<section class="shelf">
        <header><h2>${name}</h2><p>${text}</p></header>
        <ul class="cards">${weapons.filter(({ role }) => roles.includes(role)).map((entry) => card(SectionId.weapons, entry))}</ul>
      </section>`,
    )}
    <section class="ledger">
      <h2>Side by side</h2>
      <p>The numbers the server uses. Click a heading to sort by it.</p>
      ${table(COLUMNS, weapons.map(row))}
    </section>`,
  };
}

function row(entry: Entry): (Html | string | number)[] {
  const arm = ARSENAL[weaponOf(entry)];
  const loading = arm.isBlade ? ["-", "-", "-"] : [arm.magazine, seconds(arm.reloadTicks), arm.muzzleSpeed];
  return [
    link(SectionId.weapons, entry),
    sideName(entry.team),
    damageOf(arm),
    arm.magazine === 1 ? "-" : roundsAMinute(arm),
    ...loading,
    buttOf(weaponOf(entry))?.damage ?? "-",
  ];
}

function weaponPage(entry: Entry): Page {
  const { id, name, role, text, team, traits } = entry;
  const weapon = weaponOf(entry);
  const arm = ARSENAL[weapon];
  const history = WEAPON_HISTORIES[id] ?? null;
  const fullName = history?.fullName ?? name;
  return {
    path: `/weapons/${id}/`,
    name,
    parents: PARENTS,
    title: thingTitle(fullName, role.toLowerCase()),
    description: described(`${fullName}, WW2 ${role.toLowerCase()}: ${inNumbers(arm)}.`, text, [
      "With its history and a 3D model.",
      "From the free browser FPS Rookmarch.",
    ]),
    share: {
      picture: pictureOf(SectionId.weapons, id),
      alt: `${fullName}, a voxel model from Rookmarch.`,
      line: `${role}, ${teamName(team)}`,
    },
    subject: thingOf(fullName, text, history),
    body: html`<article class="exhibit">
      ${trail(PARENTS, name)}
      ${viewer(SectionId.weapons, entry)}
      <div class="about">
        <p class="role">${role}, ${sideName(team)}</p>
        <h1>${name}</h1>
        <p class="lead">${text}</p>
        ${traitList(traits)}
      </div>
      <div class="facts">
        ${arm.isBlade ? null : hitsOnPeople(weapon)}
        ${hitsOnTanks(weapon)}
        ${carriers(weapon)}
        ${atNight(weapon)}
        ${rivals(entry)}
        ${history === null ? null : historySection(name, history)}
      </div>
      ${neighbours(SectionId.weapons, id)}
    </article>`,
  };
}

function hitsOnPeople(weapon: HandWeapon): Html | null {
  const { force, pellets, pierces } = ARSENAL[weapon];
  if (force === null) {
    return null;
  }
  const hits = (metres: number, part: BodyPart): number =>
    Math.ceil(FULL_HEALTH / (damageAt(force, metres) * pellets * DAMAGE_SHARE[part]) - 1e-6);
  const unit = pellets === 1 ? "hits" : "shots, if every pellet hits";
  return html`<section>
        <h2>How many ${unit}</h2>
        ${table(
          ["Distance", "Head", "Chest", "Arm or leg"],
          DISTANCES.map((metres) => [
            `${metres} m`,
            hits(metres, BodyPart.head),
            hits(metres, BodyPart.chest),
            hits(metres, BodyPart.leg),
          ]),
        )}
        ${pierces === 0 ? null : html`<p>A bullet goes through ${pierces === 1 ? "one person" : `${counted(pierces)} people`} and hits the next. Each of them takes a fifth of its force.</p>`}
      </section>`;
}

function hitsOnTanks(weapon: HandWeapon): Html | null {
  return armourDamageOf(ARSENAL[weapon]).side === 0
    ? null
    : html`<section>
        <h2>Hits to stop a tank</h2>
        ${table(
          ["Tank", "Front", "Side", "Rear"],
          CATALOGUE.tanks.map((entry) => {
            const { front, side, rear } = hitsToStop(entry, weapon);
            return [link(SectionId.tanks, entry), front, side, rear];
          }),
        )}
      </section>`;
}

/** Who goes into battle with it. */
function carriers(weapon: HandWeapon): Html {
  const outfits = TEAMS.flatMap((team) => KITS.map((kit) => ({ team, kit }))).filter((outfit) => {
    const { first, second } = gearOf(outfit);
    return first === weapon || second === weapon;
  });
  return html`<section>
      <h2>Who carries it</h2>
      <ul class="people">${outfits.map(({ team, kit }) => carrier(team, kit))}</ul>
    </section>`;
}

function carrier(team: Team, kit: Kit): Html {
  const entry = CATALOGUE.classes.find(
    ({ exhibit }) => exhibit.type === ExhibitType.soldier && exhibit.outfit.team === team && exhibit.outfit.kit === kit,
  );
  return html`<li><a href="${classPath(kit)}">${entry === undefined ? null : portrait(SectionId.classes, entry)}${KIT_NAMES[kit]}<small class="${classOf(team)}">${teamName(team)}</small></a></li>`;
}

function atNight(weapon: HandWeapon): Html | null {
  const offer = OFFERS[StoreKind.guns].find((one) => one.kind === OfferKind.weapon && one.weapon === weapon);
  return offer === undefined
    ? null
    : html`<section>
        <h2>On the Night Shift</h2>
        <p>The gun rack has one for ${priceOf(offer, { tuning: 0, saltsBought: 0 })} points, whoever you are. The <a href="/night-shift/#stores">armourer</a> makes it hit up to three times as hard.</p>
      </section>`;
}

/** The same thing in other hands. */
function rivals(entry: Entry): Html | null {
  const { id, role } = entry;
  const others = weapons.filter((other) => other.role === role && other.id !== id);
  return others.length === 0
    ? null
    : html`<section class="broad">
        <h2>Against its rivals</h2>
        <ul class="people wide">${others.map(
          (other) =>
            html`<li><a href="/weapons/${other.id}/">${portrait(SectionId.weapons, other)}${other.name}<small class="${classOf(other.team)}">${teamName(other.team)}</small></a></li>`,
        )}</ul>
        ${table(COLUMNS, [entry, ...others].map(row))}
      </section>`;
}

function weaponOf({ id, exhibit }: Entry): HandWeapon {
  if (exhibit.type !== ExhibitType.weapon) {
    throw new Error(`${entryOf(SectionId.weapons, id).name} is no weapon.`);
  }
  return exhibit.weapon;
}

function damageOf({ blast, force, pellets }: Firearm): number {
  return Math.round(blast?.damage ?? (force?.damage ?? 0) * pellets);
}

function roundsAMinute({ ticksPerShot }: Firearm): number {
  return Math.round((TICKS_PER_SECOND * 60) / ticksPerShot);
}

/** The few numbers that somebody would ask for first. */
function inNumbers(arm: Firearm): string {
  const damage = `${damageOf(arm)} damage`;
  if (arm.isBlade) {
    return damage;
  }
  return arm.magazine === 1
    ? `${damage}, ${seconds(arm.reloadTicks)} s to reload`
    : `${damage}, ${roundsAMinute(arm)} rounds a minute, ${arm.magazine} in the magazine`;
}

function seconds(ticks: number): string {
  return (ticks / TICKS_PER_SECOND).toFixed(1);
}
