import { CATALOGUE, type Entry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { KIT_NAMES } from "@rookmarch/client/hud/weapon-names";
import { ARSENAL, type HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { damageAt, type Firearm } from "@rookmarch/shared/combat/firearm";
import { BodyPart, DAMAGE_SHARE } from "@rookmarch/shared/combat/hit-boxes";
import { gearOf, KITS, type Kit } from "@rookmarch/shared/combat/kits";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import { OFFERS, OfferKind, priceOf, StoreKind } from "@rookmarch/shared/night/stores";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { TEAMS, type Team } from "@rookmarch/shared/team";
import { TANK_TRAITS, TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

import { classPath } from "../addresses.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import {
  capitalized,
  card,
  classOf,
  entryOf,
  link,
  neighbours,
  opening,
  portrait,
  table,
  teamFilter,
  teamName,
  traitList,
  viewer,
} from "../pieces.ts";

const DISTANCES = [10, 40, 80, 150] as const;

/** What is found under each heading, by the roles of the armoury. */
const GROUPS: readonly (readonly [name: string, text: string, roles: readonly string[]])[] = [
  ["Rifles", "One pull, one shot, no working of a bolt. What most people carry, and for a reason.", ["Rifle"]],
  [
    "Bolt-action rifles",
    "A single hit in the chest ends it. A miss gives the other side a second to think.",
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
    "They hold a street, as long as whoever holds them is on one knee.",
    ["Automatic rifle", "Machine gun"],
  ],
  [
    "Sniper rifles",
    "Two people per team may carry one. Everybody they aim at is marked for their friends.",
    ["Sniper rifle"],
  ],
  [
    "Against tanks",
    "Heavy, slow to load, and the reason tank crews look behind them.",
    ["Rocket launcher", "Anti-tank rifle"],
  ],
  ["Pistols", "Quicker to draw than anything is to reload.", ["Pistol"]],
  ["Blades", "They never run dry. You only have to get there.", ["Blade"]],
];

const { weapons } = CATALOGUE;

export function weaponPages(): Page[] {
  return [overview(), ...weapons.map(weaponPage)];
}

function overview(): Page {
  return {
    path: "/weapons/",
    title: "Weapons of Rookmarch: every rifle, machine gun and launcher",
    description: `All ${weapons.length} weapons that a soldier can carry in Rookmarch, with their damage, reach and rate of fire, to turn around in 3D.`,
    body: html`${opening(
      "Weapons",
      `There are ${weapons.length} of them, and all are yours from the first minute. Nothing has to be unlocked, and nothing can be bought.`,
      "aurore-square",
      "Axis infantry on the cobbles of a village square.",
    )}
    <div class="tools">${teamFilter()}<p>Click one to turn it around and see how many hits it takes.</p></div>
    ${GROUPS.map(
      ([name, text, roles]) => html`<section class="shelf">
        <header><h2>${name}</h2><p>${text}</p></header>
        <ul class="cards">${weapons.filter(({ role }) => roles.includes(role)).map((entry) => card(SectionId.weapons, entry))}</ul>
      </section>`,
    )}
    <section class="ledger">
      <h2>Side by side</h2>
      <p>The numbers the server uses. Click a heading to sort by it.</p>
      ${table(["Weapon", "Side", "Damage", "Rounds a minute", "Magazine", "Reload, s", "Metres a second"], weapons.map(row))}
    </section>`,
  };
}

function row(entry: Entry): (Html | string | number)[] {
  const arm = ARSENAL[weaponOf(entry)];
  const damage = arm.blast?.damage ?? (arm.force?.damage ?? 0) * arm.pellets;
  const loading = arm.isBlade ? ["-", "-", "-"] : [arm.magazine, seconds(arm.reloadTicks), arm.muzzleSpeed];
  return [
    link(SectionId.weapons, entry),
    html`<span class="${classOf(entry.team)}">${teamName(entry.team)}</span>`,
    Math.round(damage),
    arm.magazine === 1 ? "-" : Math.round((TICKS_PER_SECOND * 60) / arm.ticksPerShot),
    ...loading,
  ];
}

function weaponPage(entry: Entry): Page {
  const { id, name, role, text, team, traits } = entry;
  const weapon = weaponOf(entry);
  const arm = ARSENAL[weapon];
  return {
    path: `/weapons/${id}/`,
    title: `${name}: ${role.toLowerCase()} in Rookmarch`,
    description: text,
    body: html`<article class="exhibit">
      <nav class="trail" aria-label="Where you are"><a href="/weapons/">Weapons</a> / ${name}</nav>
      ${viewer(SectionId.weapons, entry)}
      <div class="about">
        <p class="${classOf(team)}">${role}, ${teamName(team)}</p>
        <h1>${name}</h1>
        <p class="lead">${text}</p>
        ${traitList(traits)}
      </div>
      <div class="facts">
        ${arm.isBlade ? null : effectOf(arm)}
        ${carriers(weapon)}
        ${atNight(weapon)}
        ${rivals(entry)}
      </div>
      ${neighbours(SectionId.weapons, id)}
    </article>`,
  };
}

function effectOf(arm: Firearm): Html | null {
  const { force, blast, pellets } = arm;
  if (force !== null) {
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
      </section>`;
  }
  return blast === null
    ? null
    : html`<section>
        <h2>Hits to stop a tank</h2>
        ${table(
          ["Tank", "Front", "Side", "Rear"],
          Object.entries(TankKind).map(([kindName, kind]) => {
            const { health } = TANK_TRAITS[kind];
            const { front, side, rear } = blast.armour;
            return [capitalized(kindName), ...[front, side, rear].map((harm) => Math.ceil(health / harm))];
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
function rivals({ id, role }: Entry): Html | null {
  const others = weapons.filter((other) => other.role === role && other.id !== id);
  return others.length === 0
    ? null
    : html`<section>
        <h2>What the others have</h2>
        <ul class="people wide">${others.map(
          (other) =>
            html`<li><a href="/weapons/${other.id}/">${portrait(SectionId.weapons, other)}${other.name}<small class="${classOf(other.team)}">${teamName(other.team)}</small></a></li>`,
        )}</ul>
      </section>`;
}

function weaponOf({ id, exhibit }: Entry): HandWeapon {
  if (exhibit.type !== ExhibitType.weapon) {
    throw new Error(`${entryOf(SectionId.weapons, id).name} is no weapon.`);
  }
  return exhibit.weapon;
}

function seconds(ticks: number): string {
  return (ticks / TICKS_PER_SECOND).toFixed(1);
}
