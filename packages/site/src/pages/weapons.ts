import { CATALOGUE, type Entry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { polishedName } from "@rookmarch/client/hud/polished-names";
import { STORE_NAMES } from "@rookmarch/client/hud/store-names";
import { TRADE_NAMES } from "@rookmarch/client/hud/weapon-names";
import { ARSENAL, type HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { armourDamageOf, damageAt, type Firearm } from "@rookmarch/shared/combat/firearm";
import { BodyPart, DAMAGE_SHARE } from "@rookmarch/shared/combat/hit-boxes";
import { PRESETS, STORES, TRADES } from "@rookmarch/shared/combat/loadouts";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import { effectOf } from "@rookmarch/shared/night/afflictions";
import { MOST_POLISH, polishedForce, TEMPERED_FROM, Temper, temperOf } from "@rookmarch/shared/night/polish";
import { IN_CRATES, OFFERS, OfferKind, priceOf, STORE_KINDS } from "@rookmarch/shared/night/stores";
import { waveAt } from "@rookmarch/shared/night/waves";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { TEAMS } from "@rookmarch/shared/team";

import { loadoutPath, pathOf, pictureOf, scene } from "../addresses.ts";
import { described, thingTitle, titled } from "../discovery/search-texts.ts";
import { collectionOf, thingOf } from "../discovery/structured-data.ts";
import type { History } from "../histories/history.ts";
import { WEAPON_HISTORIES } from "../histories/weapons.ts";
import { type Html, html } from "../html.ts";
import { BATTLE_ARMS, isInvention, isOnlyAtNight, NIGHT_ARMS } from "../night-arms.ts";
import type { Page } from "../page.ts";
import {
  capitalized,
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
import { presetEntry } from "./loadouts.ts";
import { ARMOURED, hitsToStop } from "./vehicle-tables.ts";

const DISTANCES = [10, 40, 80, 150] as const;
/** In which waves the page of a weapon says how many hits it takes. */
const WAVES = [1, 4, 7, 10] as const;

/** How often somebody can take a weapon to the polisher. */
const VISITS = Array.from({ length: MOST_POLISH }, (_, index) => index + 1);
const VISIT_WORDS = ["once", "twice", "three times"] as const;
const ORDINALS = ["first", "second", "third"] as const;
/** What the second visit puts into it. */
const TEMPER_WORDS: Readonly<Record<Temper, string>> = {
  [Temper.fire]: "sets fire to whatever it hits",
  [Temper.frost]: "slows whatever it hits",
  [Temper.lightning]: "leaps from one of them to the next",
};

/** What is found under each heading, by the roles of the armoury. */
const GROUPS: readonly (readonly [name: string, text: string, roles: readonly string[]])[] = [
  [
    "Rifles",
    "One pull, one shot, or a short burst. What most people carry, and for a reason.",
    ["Rifle", "Assault rifle", "Automatic rifle"],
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
    ["Machine gun"],
  ],
  [
    "Sniper rifles",
    "Everybody they aim at is marked for their friends, and one bullet can do for three.",
    ["Sniper rifle"],
  ],
  [
    "Against tanks",
    "Heavy, slow to load, and the reason tank crews look behind them.",
    ["Rocket launcher", "Bomb launcher", "Anti-tank rifle"],
  ],
  [
    "Second weapons",
    "Quicker to draw than anything is to reload. Some of them should not fit into a holster.",
    ["Pistol", "Revolver", "Silenced pistol", "Machine pistol", "Grenade launcher", "Sawn-off rifle"],
  ],
  [
    "Blades",
    "They never run dry. A spade kills with one blow, a knife with one in the back. You only have to get there.",
    ["Blade"],
  ],
];

const PART_WORDS = { primary: "the main weapon", secondary: "the second weapon", blade: "the blade" } as const;

const PARENTS = [{ name: "Weapons", path: "/weapons/" }] as const;
const COLUMNS = [
  "Weapon",
  "Side",
  "Damage",
  "Rounds a minute",
  "Magazine",
  "Reload, s",
  "Carried",
  "Metres a second",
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
    description: `All ${weapons.length} weapons of Rookmarch side by side: WW2 rifles, machine guns, snipers and launchers, with damage, fire rate, reload time and a 3D model.`,
    share: {
      picture: scene("mortain-square"),
      alt: "Axis infantry in front of a church made of voxels.",
      line: `${weapons.length} weapons, from a spade to a sawn-down 88`,
    },
    subject: collectionOf(weapons.map(({ id, name }) => ({ name, path: pathOf(SectionId.weapons, id) }))),
    body: html`${opening(
      "Weapons",
      `The ${BATTLE_ARMS.length} of the battle are all yours from the first minute. Nothing has to be unlocked, and nothing can be bought. Another ${NIGHT_ARMS.length} wait for the night.`,
      "mortain-square",
      "Axis infantry on the cobbles in front of a church.",
    )}
    <div class="tools">${teamFilter()}<p>Click one to turn it around and see how many hits it takes. V strikes with your blade, whatever you hold.</p></div>
    ${GROUPS.map(
      ([name, text, roles]) => html`<section class="shelf">
        <header><h2>${name}</h2><p>${text}</p></header>
        <ul class="cards">${BATTLE_ARMS.filter(({ role }) => roles.includes(role)).map((entry) => card(SectionId.weapons, entry))}</ul>
      </section>`,
    )}
    <section class="shelf after-dark" id="night">
      <header><h2>Only at night</h2><p>Nobody carries these into a battle. They are sold on the <a href="/night-shift/">Night Shift</a>, for points and never for money.</p></header>
      <ul class="people wide">${NIGHT_ARMS.map(
        (entry) =>
          html`<li><a href="${pathOf(SectionId.weapons, entry.id)}">${portrait(SectionId.weapons, entry)}${entry.name}<small>${entry.role}</small></a></li>`,
      )}</ul>
    </section>
    <section class="ledger">
      <h2>Side by side</h2>
      <p>The numbers the server uses. Click a heading to sort by it.</p>
      ${table(COLUMNS, weapons.map(row))}
    </section>`,
  };
}

function row(entry: Entry): (Html | string | number)[] {
  const arm = ARSENAL[weaponOf(entry)];
  const loading = arm.isBlade
    ? ["-", "-", "-", "-"]
    : [arm.magazine, seconds(arm.reloadTicks), roundsCarried(arm) ?? "-", arm.muzzleSpeed];
  return [
    link(SectionId.weapons, entry),
    isOnlyAtNight(entry) ? "Night" : sideName(entry.team),
    damageOf(arm),
    arm.magazine === 1 ? "-" : roundsAMinute(arm),
    ...loading,
  ];
}

function weaponPage(entry: Entry): Page {
  const { id, name, role, text, team, traits } = entry;
  const weapon = weaponOf(entry);
  const arm = ARSENAL[weapon];
  const history = WEAPON_HISTORIES[id] ?? null;
  const isAtNight = isOnlyAtNight(entry);
  const owner = isAtNight ? "Only on the Night Shift" : teamName(team);
  return {
    path: `/weapons/${id}/`,
    name,
    parents: PARENTS,
    ...wordsFor(entry, history),
    share: {
      picture: pictureOf(SectionId.weapons, id),
      alt: `${name}, a voxel model from Rookmarch.`,
      line: `${role}, ${isAtNight ? "only on the Night Shift" : owner}`,
    },
    subject: thingOf(name, text, isInvention(entry) ? null : history),
    isAtNight,
    body: html`<article class="exhibit">
      ${trail(PARENTS, name)}
      ${viewer(SectionId.weapons, entry)}
      <div class="about">
        <p class="role">${role}, ${isAtNight ? "only on the Night Shift" : sideName(team)}</p>
        <h1>${name}</h1>
        <p class="lead">${text}</p>
        ${traitList(traits)}
      </div>
      <div class="facts">
        ${arm.isBlade || isAtNight ? null : hitsOnPeople(weapon)}
        ${isAtNight ? hitsOnTheDead(weapon) : null}
        ${isAtNight ? sideEffects(weapon) : null}
        ${isAtNight ? null : hitsOnTanks(weapon)}
        ${isAtNight ? null : carriers(weapon)}
        ${atNight(weapon)}
        ${rivals(entry)}
        ${history === null ? null : historySection(name, history)}
      </div>
      ${neighbours(SectionId.weapons, id)}
    </article>`,
  };
}

/** What search engines show of the page of a weapon. */
function wordsFor(entry: Entry, history: History | null): Pick<Page, "title" | "description"> {
  const { name, role, text } = entry;
  const numbers = inNumbers(ARSENAL[weaponOf(entry)]);
  if (isInvention(entry)) {
    return {
      title: titled(`${name}: wonder weapon of the Night Shift, 3D model`, `${name}: wonder weapon of the Night Shift`),
      description: described(`${name}, a wonder weapon against zombies: ${numbers}.`, text, [
        "Where to get it, and a 3D model.",
        "From the free browser FPS Rookmarch.",
      ]),
    };
  }
  const fullName = capitalized(history?.fullName ?? name);
  return {
    title: thingTitle(fullName, role.toLowerCase()),
    description: described(`${fullName}, WW2 ${role.toLowerCase()}: ${numbers}.`, text, [
      "With its history and a 3D model.",
      "From the free browser FPS Rookmarch.",
    ]),
  };
}

/** How long it takes to stop a Night Guest with it, before the polisher has seen it and after each visit. */
function hitsOnTheDead(weapon: HandWeapon): Html {
  const damage = damageOf(ARSENAL[weapon]);
  const hits = (wave: number, polish: number): number =>
    Math.ceil(waveAt(wave).health / (damage * polishedForce(polish)) - 1e-6);
  return html`<section>
        <h2>What it takes to stop one</h2>
        <p>Shots or blows at the chest of a Night Guest, if all of it hits. In the head it takes half as many, and a streak of kills makes each hit do up to three times as much.</p>
        ${table(
          ["Wave", "As it was sold", ...VISITS.map((polish) => `Polished ${VISIT_WORDS[polish - 1] ?? ""}`)],
          WAVES.map((wave) => [wave, hits(wave, 0), ...VISITS.map((polish) => hits(wave, polish))]),
        )}
      </section>`;
}

/** What it does to the dead besides hurting them. */
function sideEffects(weapon: HandWeapon): Html | null {
  const { burn, chillSeconds, shockSeconds, chain, push } = effectOf(weapon);
  const { pierces, bounces } = ARSENAL[weapon];
  const lines = [
    burn === undefined ? null : `It goes on hurting them for ${burn.seconds} seconds after you have stopped.`,
    chillSeconds === undefined ? null : `It slows them for ${chillSeconds} seconds, and holds them if you go on.`,
    shockSeconds === undefined ? null : `They twitch on the spot for ${shockSeconds} seconds.`,
    chain === undefined ? null : `It jumps on to ${counted(chain.targets)} others within ${chain.metres} metres.`,
    push === undefined ? null : "It throws them back.",
    pierces === 0 ? null : `It goes through ${counted(pierces)} of them and hits the next.`,
    bounces ? "It bounces off walls and floors until it goes off." : null,
  ].filter((line) => line !== null);
  return lines.length === 0
    ? null
    : html`<section>
        <h2>What else it does</h2>
        <ul class="advice">${lines.map((line) => html`<li>${line}</li>`)}</ul>
      </section>`;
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
          ARMOURED.map((entry) => {
            const { front, side, rear } = hitsToStop(entry, weapon);
            return [link(SectionId.tanks, entry), front, side, rear];
          }),
        )}
      </section>`;
}

/** Who can take it into battle, and who has it from the start. */
function carriers(weapon: HandWeapon): Html {
  const parts = (["primary", "secondary", "blade"] as const).filter((part) => {
    return TEAMS.some((team) => STORES[team][part].includes(weapon));
  });
  const owners = TEAMS.filter((team) => parts.some((part) => STORES[team][part].includes(weapon)));
  const presets = TEAMS.flatMap((team) => TRADES.map((trade) => ({ team, trade }))).filter(({ team, trade }) => {
    return parts.some((part) => PRESETS[trade][team][part] === weapon);
  });
  const rounds = roundsCarried(ARSENAL[weapon]);
  const whose =
    owners.length === TEAMS.length ? "Everybody" : owners.map((team) => `The ${teamName(team)}`).join(" and ");
  return html`<section>
      <h2>Who carries it</h2>
      <p>${whose} can put it into any <a href="/loadouts/">loadout</a>, as ${parts.map((part) => PART_WORDS[part]).join(" or ")}.${rounds === null ? null : ` It comes with ${rounds} rounds, and boxes of ammunition have more.`}</p>
      ${
        presets.length === 0
          ? null
          : html`<ul class="people">${presets.map(
              ({ team, trade }) =>
                html`<li><a href="${loadoutPath(trade)}">${portrait(SectionId.loadouts, presetEntry(team, trade))}${TRADE_NAMES[trade]}<small class="${classOf(team)}">${teamName(team)}</small></a></li>`,
            )}</ul>`
      }
    </section>`;
}

function atNight(weapon: HandWeapon): Html | null {
  const sold = STORE_KINDS.flatMap((store) =>
    OFFERS[store].flatMap((offer) =>
      offer.kind === OfferKind.weapon && offer.weapon === weapon
        ? [{ store: STORE_NAMES[store], price: priceOf(offer, { polish: 0 }) }]
        : [],
    ),
  )[0];
  if (sold === undefined && !IN_CRATES.includes(weapon)) {
    return null;
  }
  return html`<section>
        <h2>On the Night Shift</h2>
        <p>${
          sold === undefined
            ? "No store has it. All that you can do is look through the lost property, again and again."
            : `You find it for ${sold.price} points under "${sold.store}", whoever you are.`
        } The <a href="/night-shift/#stores">shoe polisher</a> makes it hit up to ${polishedForce(MOST_POLISH)} times as hard. After the ${ORDINALS[TEMPERED_FROM - 1] ?? ""} visit it also ${TEMPER_WORDS[temperOf(weapon)]}, and after the last one it is called "${polishedName(weapon, MOST_POLISH)}".</p>
      </section>`;
}

/** The same thing in other hands. */
function rivals(entry: Entry): Html | null {
  const { id, role } = entry;
  const shelf = isOnlyAtNight(entry) ? weapons : BATTLE_ARMS;
  const others = shelf.filter((other) => other.role === role && other.id !== id);
  return others.length === 0
    ? null
    : html`<section class="broad">
        <h2>Against its rivals</h2>
        <ul class="people wide">${others.map(
          (other) =>
            html`<li><a href="/weapons/${other.id}/">${portrait(SectionId.weapons, other)}${other.name}<small class="${classOf(other.team)}">${isOnlyAtNight(other) ? "At night" : teamName(other.team)}</small></a></li>`,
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

/** Everything in the magazine and in the pockets of somebody who comes fresh from the stores. Null for what never runs out. */
function roundsCarried({ magazine, spares }: Firearm): number | null {
  return spares === null ? null : magazine * (spares + 1);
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
