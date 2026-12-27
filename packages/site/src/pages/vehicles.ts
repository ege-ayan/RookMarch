import { CATALOGUE, type Entry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { type Exhibit, ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";

import { mapPath, pathOf, pictureOf, scene } from "../addresses.ts";
import { described, thingTitle, titled } from "../discovery/search-texts.ts";
import { collectionOf, thingOf } from "../discovery/structured-data.ts";
import { MACHINE_HISTORIES } from "../histories/machines.ts";
import { html } from "../html.ts";
import type { Crumb, Page } from "../page.ts";
import {
  card,
  classOf,
  historySection,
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
import { armour, ground, sky } from "./vehicle-tables.ts";

type VehicleSection = typeof SectionId.tanks | typeof SectionId.aircraft | typeof SectionId.guns;

type Shelf = {
  section: VehicleSection;
  name: string;
  text: string;
  /** What to know about all of them, on the page of each. */
  advice: readonly string[];
  title: string;
  description: string;
  picture: readonly [scene: string, alt: string];
};

const VEHICLES = { name: "Vehicles", path: "/vehicles/" } as const;

const SHELVES: readonly Shelf[] = [
  {
    section: SectionId.tanks,
    name: "Tanks",
    text: "Choose one before you go into battle and you start at its controls, alone or with a friend at the machine gun on top. No two of them drive alike.",
    advice: [
      "Show your front to whatever can hurt you. A hit from behind does twice as much.",
      "The turret turns at its own pace. The round mark shows where the shell would land now, not where you look, and the ring around it fills while the gun is loaded.",
      "On your way out, hold E to set a charge. Five seconds later nobody else can have your tank.",
      "One that is left alone belongs to whoever climbs in first, enemies too.",
    ],
    title: "WW2 tanks compared: Tiger, T-34, Sherman and more",
    description:
      "Nine WW2 tanks to drive in your browser: armour, speed, turret and reload time side by side, how many hits each one takes, and 3D models.",
    picture: ["column", "Three Allied tanks roll towards a village while a fighter crosses above them."],
  },
  {
    section: SectionId.aircraft,
    name: "Aircraft",
    text: "Choose one before you go into battle and you begin in the air. Look where you want to go, and the aircraft turns there by itself.",
    advice: [
      "The round mark is where your guns point, the square one where a bomb would fall.",
      "There is no landing. Fly low over your own base to fill the tanks and mend the holes.",
      "Out of fuel, you can only glide. Out of luck, press E: the parachute opens with Space, or by itself near the ground.",
      "An aircraft that hits something goes off like a bomb, with you in it. Some call that a plan.",
    ],
    title: "WW2 planes to fly in your browser, compared",
    description:
      "Nine WW2 aircraft from the Mustang to the Stuka: speed, turning, guns, bombs and fuel side by side, with their history and 3D models.",
    picture: ["dogfight", "A Lightning chases a Messerschmitt over a desert town."],
  },
  {
    section: SectionId.guns,
    name: "Fixed guns",
    text: "Each side has set some up, and each will fire for the other. Nobody can break them, only whoever stands behind them.",
    advice: [
      "Step up to it and press E, whichever side has put it there.",
      "You stand in the open. Fire, then look around.",
    ],
    title: "WW2 flak and machine-gun nests: the 88, Bofors and Maxim",
    description:
      "Nine fixed guns that anybody can man: anti-aircraft guns, machine-gun nests and the 88 mm, with damage, reach, history and 3D models.",
    picture: ["aurore", "The village of Sainte-Aurore from the air, with the church at the edge of its square."],
  },
];

export function vehiclePages(): Page[] {
  return [
    overview(),
    ...SHELVES.flatMap((shelf) => [
      shelfPage(shelf),
      ...CATALOGUE[shelf.section].map((entry) => vehiclePage(shelf, entry)),
    ]),
  ];
}

function overview(): Page {
  const count = SHELVES.reduce((sum, { section }) => sum + CATALOGUE[section].length, 0);
  return {
    path: "/vehicles/",
    name: VEHICLES.name,
    parents: [],
    title: titled("WW2 tanks, planes and guns that you can use"),
    description: `${count} WW2 machines, none like another: tanks, fighters, dive bombers and flak guns of three sides, with armour, speed, fuel and 3D models.`,
    share: {
      picture: scene("column"),
      alt: "Three Allied tanks roll towards a village while a fighter crosses above them.",
      line: `${count} tanks, aircraft and guns`,
    },
    subject: collectionOf(SHELVES.map(({ section, name }) => ({ name, path: shelfPath(section) }))),
    body: html`${opening(
      "Vehicles",
      "Nobody has to earn a tank here, or learn to take off. Choose one before you go in, and it is your problem.",
      "column",
      "Three Allied tanks roll towards a village while a fighter crosses above them.",
    )}
    <div class="tools">${teamFilter()}<nav class="jumps" aria-label="On this page">${SHELVES.map(({ section, name }) => html`<a href="#${section}">${name}</a>`)}</nav></div>
    ${SHELVES.map(
      ({ section, name, text }) => html`<section class="shelf" id="${section}">
        <header><h2><a href="${shelfPath(section)}">${name}</a></h2><p>${text}</p></header>
        <ul class="cards large">${CATALOGUE[section].map((entry) => card(section, entry, 4))}</ul>
      </section>`,
    )}`,
  };
}

function shelfPath(section: VehicleSection): string {
  return `${VEHICLES.path}${section}/`;
}

/** All machines of a kind, and what somebody should know before getting in. */
function shelfPage({ section, name, text, advice, title, description, picture: [picture, alt] }: Shelf): Page {
  const entries = CATALOGUE[section];
  return {
    path: shelfPath(section),
    name,
    parents: [VEHICLES],
    title: titled(title),
    description,
    share: { picture: scene(picture), alt, line: `${entries.length} from three sides` },
    subject: collectionOf(entries.map((entry) => ({ name: entry.name, path: pathOf(section, entry.id) }))),
    body: html`${opening(name, text, picture, alt)}
    <div class="tools">${teamFilter()}${trail([VEHICLES], name)}</div>
    <section class="shelf">
      <ul class="cards large">${entries.map((entry) => card(section, entry, 4))}</ul>
    </section>
    <section class="ledger">
      ${section === SectionId.tanks ? html`<h2>How they compare</h2>${ground()}<h2>What stops them</h2>${armour()}` : null}
      ${section === SectionId.aircraft ? html`<h2>How they compare</h2>${sky()}` : null}
      <h2>Before you get in</h2>
      <ul class="advice">${advice.map((line) => html`<li>${line}</li>`)}</ul>
      ${section === SectionId.tanks ? html`<p>On the other end of it? Read <a href="/manual/destroy-a-tank/">how to destroy a tank</a>. Cannot decide? Read <a href="/manual/choose-a-tank/">which tank to choose</a>.</p>` : null}
      ${section === SectionId.aircraft ? html`<p>More about it: <a href="/manual/fly/">how to fly</a>.</p>` : null}
    </section>`,
  };
}

function vehiclePage({ section, name: shelf, advice }: Shelf, entry: Entry): Page {
  const parents: Crumb[] = [VEHICLES, { name: shelf, path: shelfPath(section) }];
  const { id, name, role, text, team, traits, exhibit } = entry;
  const history = MACHINE_HISTORIES[id] ?? null;
  const fullName = history?.fullName ?? name;
  const places = MAP_IDS.filter((map) => isOn(exhibit, map));
  const rivals = CATALOGUE[section].filter((other) => other.role === role && other.id !== id);
  return {
    path: `/vehicles/${section}/${id}/`,
    name,
    parents,
    title: thingTitle(fullName, role.toLowerCase()),
    description: described(`${fullName}, WW2 ${role.toLowerCase()}: ${inNumbers(entry)}.`, text, [
      "With its history and a 3D model.",
      "From the free browser FPS Rookmarch.",
    ]),
    share: {
      picture: pictureOf(section, id),
      alt: `${fullName}, a voxel model from Rookmarch.`,
      line: `${role}, ${teamName(team)}`,
    },
    subject: thingOf(fullName, text, history),
    body: html`<article class="exhibit">
      ${trail(parents, name)}
      ${viewer(section, entry)}
      <div class="about">
        <p class="role">${role}, ${sideName(team)}</p>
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
          <h2>Where it fights</h2>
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
        ${history === null ? null : historySection(name, history)}
      </div>
      ${neighbours(section, id)}
    </article>`,
  };
}

/** Whether anybody can have one of these on a map. */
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

/** The two numbers that say most about it. */
function inNumbers({ traits }: Entry): string {
  return traits
    .slice(0, 2)
    .map(({ label, value }) => `${label.toLowerCase()} ${value}`)
    .join(", ");
}
