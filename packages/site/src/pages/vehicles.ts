import { CATALOGUE, type Entry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { type Exhibit, ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { PLANE_TRAITS } from "@rookmarch/shared/vehicles/plane-kinds";
import { TANK_KINDS, TANK_TRAITS, type TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

import { mapPath } from "../addresses.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import {
  card,
  classOf,
  link,
  neighbours,
  opening,
  photo,
  portrait,
  table,
  teamFilter,
  teamName,
  traitList,
  viewer,
} from "../pieces.ts";

type VehicleSection = typeof SectionId.tanks | typeof SectionId.aircraft | typeof SectionId.guns;

const KILOMETRES_PER_HOUR = 3.6;

const SHELVES: readonly {
  section: VehicleSection;
  name: string;
  text: string;
  /** What to know about all of them, on the page of each. */
  advice: readonly string[];
}[] = [
  {
    section: SectionId.tanks,
    name: "Tanks",
    text: "They wait behind each team's start. Press E beside one and drive off, alone or with a friend at the machine gun on top.",
    advice: [
      "Show your front to whatever can hurt you. The rear takes twice as much.",
      "The turret turns at its own pace. The round mark shows where the shell would land now, not where you look.",
      "On your way out, hold E to set a charge. Five seconds later nobody else can have your tank.",
      "One that is left alone belongs to whoever climbs in first, enemies too.",
    ],
  },
  {
    section: SectionId.aircraft,
    name: "Aircraft",
    text: "Get in at the airfield and you are in the air. Look where you want to go, and the aircraft turns there by itself.",
    advice: [
      "The round mark is where your guns point, the square one where a bomb would fall.",
      "There is no landing. Fly low over your own base to fill the tanks and mend the holes.",
      "Out of fuel, you can only glide. Out of luck, press E: the parachute opens with Space, or by itself near the ground.",
      "An aircraft that hits something goes off like a bomb, with you in it. Some call that a plan.",
    ],
  },
  {
    section: SectionId.guns,
    name: "Fixed guns",
    text: "Each side has set some up, and each will fire for the other. Nobody can break them, only whoever stands behind them.",
    advice: [
      "Step up to it and press E, whichever side has put it there.",
      "You stand in the open. Fire, then look around.",
    ],
  },
];

const TANK_KILLERS = [
  ["Bazooka or Panzerschreck", Weapon.bazooka],
  ["PTRS-41", Weapon.ptrs],
  ["Medium tank", Weapon.cannon],
  ["Heavy tank or heavy gun", Weapon.heavyCannon],
] as const;

export function vehiclePages(): Page[] {
  return [
    overview(),
    ...SHELVES.flatMap((shelf) => CATALOGUE[shelf.section].map((entry) => vehiclePage(shelf, entry))),
  ];
}

function overview(): Page {
  const count = SHELVES.reduce((sum, { section }) => sum + CATALOGUE[section].length, 0);
  return {
    path: "/vehicles/",
    title: "Vehicles of Rookmarch: tanks, aircraft and guns",
    description: `${count} machines that anybody may take: tanks, fighters, dive bombers and flak guns of three sides, with their armour, speed and fuel.`,
    body: html`${opening(
      "Vehicles",
      "Nobody has to earn a tank here, or learn to take off. Walk up to one, press E, and it is your problem.",
      "column",
      "Three Allied tanks roll towards a village while a fighter crosses above them.",
    )}
    <div class="tools">${teamFilter()}<nav class="jumps" aria-label="On this page">${SHELVES.map(({ section, name }) => html`<a href="#${section}">${name}</a>`)}</nav></div>
    ${SHELVES.map(
      ({ section, name, text }) => html`<section class="shelf" id="${section}">
        <header><h2>${name}</h2><p>${text}</p></header>
        <ul class="cards large">${CATALOGUE[section].map((entry) => card(section, entry, 4))}</ul>
        ${section === SectionId.tanks ? armour() : null}
        ${section === SectionId.aircraft ? sky() : null}
      </section>`,
    )}`,
  };
}

/** How many hits each weapon needs for each tank. */
function armour(): Html {
  const heads = TANK_KINDS.map((kind) => CATALOGUE.tanks.find((entry) => isTank(entry.exhibit, kind))?.role ?? "");
  return html`<div class="aside">
      <h3>Hits to stop one, from the front and from behind</h3>
      ${table(
        ["Hit by", ...heads],
        TANK_KILLERS.map(([name, weapon]) => {
          const { front, rear } = ARSENAL[weapon].blast?.armour ?? { front: 0, rear: 0 };
          return [
            name,
            ...TANK_KINDS.map((kind) => {
              const { health } = TANK_TRAITS[kind];
              return `${Math.ceil(health / front)} or ${Math.ceil(health / rear)}`;
            }),
          ];
        }),
      )}
      <p>Bullets do nothing to a tank. A dive bomber's one bomb does everything.</p>
    </div>`;
}

function sky(): Html {
  return html`<div class="aside">
      ${photo("dogfight", "A Lightning chases a Messerschmitt over a desert town.")}
      <h3>In the air</h3>
      ${table(
        ["Aircraft", "Slowest, km/h", "In a dive, km/h", "Minutes of fuel", "Bombs"],
        CATALOGUE.aircraft.map((entry) => {
          const { limits, flightTicks, bombs } = planeTraits(entry.exhibit);
          return [
            link(SectionId.aircraft, entry),
            Math.round(limits.least * KILOMETRES_PER_HOUR),
            Math.round(limits.most * KILOMETRES_PER_HOUR),
            (flightTicks / TICKS_PER_SECOND / 60).toFixed(1),
            bombs === null ? "None" : ARSENAL[bombs].magazine,
          ];
        }),
      )}
    </div>`;
}

function vehiclePage({ section, name: shelf, advice }: (typeof SHELVES)[number], entry: Entry): Page {
  const { id, name, role, text, team, traits, exhibit } = entry;
  const places = MAP_IDS.filter((map) => isOn(exhibit, map));
  const rivals = CATALOGUE[section].filter((other) => other.role === role && other.id !== id);
  return {
    path: `/vehicles/${section}/${id}/`,
    title: `${name}: ${role.toLowerCase()} in Rookmarch`,
    description: text,
    body: html`<article class="exhibit">
      <nav class="trail" aria-label="Where you are"><a href="/vehicles/">Vehicles</a> / <a href="/vehicles/#${section}">${shelf}</a> / ${name}</nav>
      ${viewer(section, entry)}
      <div class="about">
        <p class="${classOf(team)}">${role}, ${teamName(team)}</p>
        <h1>${name}</h1>
        <p class="lead">${text}</p>
        ${traitList(traits)}
      </div>
      <div class="facts">
        <section>
          <h2>Before you get in</h2>
          <ul class="advice">${advice.map((line) => html`<li>${line}</li>`)}</ul>
        </section>
        <section>
          <h2>Where it stands</h2>
          ${
            places.length === 0
              ? html`<p>Nowhere at the moment.</p>`
              : html`<ul class="plain">${places.map((map) => html`<li><a href="${mapPath(map)}">${mapOf(map).name}</a></li>`)}</ul>`
          }
        </section>
        <section>
          <h2>What the others have</h2>
          <ul class="people wide">${rivals.map(
            (other) =>
              html`<li><a href="/vehicles/${section}/${other.id}/">${portrait(section, other)}${other.name}<small class="${classOf(other.team)}">${teamName(other.team)}</small></a></li>`,
          )}</ul>
        </section>
      </div>
      ${neighbours(section, id)}
    </article>`,
  };
}

/** Whether a map has one of these at its start or later. */
export function isOn(exhibit: Exhibit, id: (typeof MAP_IDS)[number]): boolean {
  const { tanks, planes, guns } = mapOf(id);
  switch (exhibit.type) {
    case ExhibitType.tank:
      return tanks.some(({ kind, make }) => kind === exhibit.kind && make === exhibit.make);
    case ExhibitType.plane:
      return planes.some(({ kind, make }) => kind === exhibit.kind && make === exhibit.make);
    case ExhibitType.gun:
      return guns.some(({ kind, make }) => kind === exhibit.kind && make === exhibit.make);
    case ExhibitType.soldier:
    case ExhibitType.weapon:
    case ExhibitType.zombie:
      return false;
  }
}

function isTank(exhibit: Exhibit, kind: TankKind): boolean {
  return exhibit.type === ExhibitType.tank && exhibit.kind === kind;
}

function planeTraits(exhibit: Exhibit): (typeof PLANE_TRAITS)[keyof typeof PLANE_TRAITS] {
  if (exhibit.type !== ExhibitType.plane) {
    throw new Error("Only aircraft have the traits of one.");
  }
  return PLANE_TRAITS[exhibit.kind];
}
