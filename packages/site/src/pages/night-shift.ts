import { CATALOGUE, SectionId } from "@rookmarch/client/armoury/catalogue";
import { hourName } from "@rookmarch/client/hud/hour-names";
import { clockText } from "@rookmarch/client/hud/night-words";
import { mapOf, NIGHT_MAP_IDS } from "@rookmarch/shared/maps/maps";
import { RATIONS } from "@rookmarch/shared/night/rations";
import { MOST_TUNING, tunedForce } from "@rookmarch/shared/night/stores";
import {
  blowDamage,
  commonHealth,
  DAWN_WAVE,
  FIRST_WAVES,
  firstWaveOf,
  heaviesOf,
  hourOf,
  NIGHT_HOURS,
  NIGHT_PLAYERS,
  paceShares,
  WAVES_PER_HOUR,
  waveSize,
} from "@rookmarch/shared/night/waves";
import { BOSSES, COMMONS, MINIBOSSES, SPECIALS, type ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

import { mapPath, pathOf, scene } from "../addresses.ts";
import { deadEntry } from "../dead-entries.ts";
import { described, titled } from "../discovery/search-texts.ts";
import { collectionOf } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import { MAP_STORIES } from "../map-stories.ts";
import { isInvention, NIGHT_ARMS } from "../night-arms.ts";
import { boonList, doorList, engineList, storeLists, twistList } from "../night-goods.ts";
import type { Page } from "../page.ts";
import { capitalized, card, counted, link, opening, photo, playLink, portrait, table } from "../pieces.ts";
import { deadPages, FIRST_COMMONS } from "./the-dead.ts";

/** What each hour of the night is like, from eight in the evening on. */
const HOUR_STORIES = [
  "Slow ones, and time to look around. Buy a gun, open a door, laugh a little. Then something in the shape of a tank walks up the road.",
  "They fire back now, and some of them burn. On the hour somebody plays the organ, on himself.",
  "The ground is not safe any more, and what you kill is sewn together again. Then the pond comes to visit.",
  "Drums, and puddles in every good corner. No wall that you like will live to see eleven.",
  "The first frost, from the wrong season. At midnight, look up.",
  "Lightning in the lanes. Bosses stop coming alone, and fire stops being your friend.",
  "Some of them you can only see by their eyes. The storm has a name and a hat.",
  "Somebody weeps in the dark, and you had better let her. Then the houses begin to shake.",
  "Nobody new comes, only all of them, two large ones at a time. The breath in front of your face is not yours.",
  "Three large ones in one wave, and one more hour. It was his mill, all along.",
] as const;

/** The sky over each hour, from dusk to dawn. */
const HOUR_SKIES = [
  ...["#43304f", "#33294f", "#262650", "#1c2149", "#141a3f"],
  ...["#101738", "#102142", "#16304f", "#33405f", "#7a4a42"],
] as const;

const BOSS_SCENE =
  "The bosses of the Night Shift in front of a castle in the snow: the Miller in the middle, General Winter, the Organist, the Boilerman and others beside him.";

const DEAD_GROUPS = [
  ["crowd", "The crowd", "They come by the dozen. What changes is how fast they are, and what they wear.", COMMONS],
  [
    "special",
    "The special ones",
    "Each of them punishes a habit: staying together, walking alone, standing still, not looking up.",
    SPECIALS,
  ],
  [
    "minibosses",
    "The minibosses",
    "A new one in every seventh wave of an hour, and later old friends in every third.",
    MINIBOSSES,
  ],
  ["bosses", "The bosses", "One on every hour. The night goes on when they do not.", BOSSES],
] as const satisfies readonly (readonly [string, string, string, readonly ZombieKind[]])[];

export function nightPages(): Page[] {
  return [overview(), ...deadPages()];
}

function overview(): Page {
  return {
    path: "/night-shift/",
    name: "Night Shift",
    parents: [],
    title: titled("Night Shift: co-op zombie survival in the browser"),
    description: described(
      `Free co-op WW2 zombies in your browser: ${DAWN_WAVE} waves, ${BOSSES.length} bosses, ${CATALOGUE.dead.length} kinds of dead, ${NIGHT_ARMS.length} weapons of their own, traps, perks and doors.`,
      `For one to ${counted(NIGHT_PLAYERS)}.`,
    ),
    share: { picture: scene("night-bosses"), alt: BOSS_SCENE, line: `Co-op zombies, ${DAWN_WAVE} waves until sunrise` },
    isAtNight: true,
    subject: collectionOf(CATALOGUE.dead.map(({ id, name }) => ({ name, path: pathOf(SectionId.dead, id) }))),
    body: html`${opening(
      "Night Shift",
      `One to ${counted(NIGHT_PLAYERS)} of you, ${counted(NIGHT_HOURS.length)} hours of darkness, and the dead in ${DAWN_WAVE} waves. Whoever still stands after the last one sees the sun rise.`,
      "night-bosses",
      BOSS_SCENE,
    )}
    <ul class="counts">${[
      [DAWN_WAVE, "waves", "#hours"],
      [CATALOGUE.dead.length, "kinds of dead", "#dead"],
      [BOSSES.length, "bosses", "#bosses"],
      [NIGHT_ARMS.length, "weapons only at night", "#arms"],
      [NIGHT_MAP_IDS.length, "places", "#places"],
    ].map(
      ([count, what, to]) => html`<li><a href="${to ?? ""}"><strong>${count ?? 0}</strong> ${what ?? ""}</a></li>`,
    )}</ul>
    ${howItGoes()}
    ${hours()}
    <div id="dead">${DEAD_GROUPS.map(
      ([id, name, text, kinds]) => html`<section class="shelf" id="${id}">
      <header><h2>${name}</h2><p>${text}</p></header>
      <ul class="cards large">${kinds.map((kind) => card(SectionId.dead, deadEntry(kind)))}</ul>
    </section>`,
    )}</div>
    ${arms()}
    ${goods()}
    ${places()}
    <section class="ledger">
      <h2>In numbers</h2>
      <p>What the server counts with. Health is that of a Shambler, for any number of people. The armourer makes your weapons hit up to ${tunedForce(MOST_TUNING)} times as hard, which is about what you will need.</p>
      ${table(["Wave", "Clock", "Dead, for one", `Dead, for ${counted(NIGHT_PLAYERS)}`, "Health", "That run", "A blow takes"], [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(waveRow))}
    </section>
    <section class="moment dawn"><p>Bring three friends, or go alone and see how far you get.</p>${playLink("Start the shift")}</section>`,
  };
}

function howItGoes(): Html {
  return html`<section class="steps">
      <h2>How a night goes</h2>
      <ol>
        <li><h3>You have next to nothing</h3><p>A pistol, a combat knife and two grenades. That is the same for everybody, and it will not do for long.</p></li>
        <li><h3>They come</h3><p>From the dark, from the side that you are not watching. Every wave has something that the last one did not have.</p></li>
        <li><h3>You are paid</h3><p>Half of what each is worth goes to whoever hurt it, and half to everybody who is still alive. So nobody has to steal a kill. A shot in the head pays extra.</p></li>
        <li><h3>You go shopping</h3><p>Between two waves there is time for the gun rack, the rations and the armourer, and more of it after a boss. The stores stay open during a wave, if you are brave.</p></li>
        <li><h3>You switch things on</h3><p>Start the generator, and the wires, saws and organs of the place work for you. Lure them in, pay, pull the lever.</p></li>
        <li><h3>Somebody goes down</h3><p>Hold F beside them and they get up again. Nobody comes in time? Once the wave is over they can press Respawn, and start again without what they had bought.</p></li>
      </ol>
      <p>A night has ${counted(NIGHT_HOURS.length)} hours of ${counted(WAVES_PER_HOUR)} waves. If all of you fall, the next one begins with the hour that you had reached, and whoever opens a room can begin with any of them: later hours come with points, tuning and a longer time to spend it all. If you would rather not learn everything the hard way, read <a href="/manual/survive-the-night-shift/">how to survive the Night Shift</a>.</p>
    </section>`;
}

function hours(): Html {
  return html`<section class="hours" id="hours">
      <header><h2>From dusk to dawn</h2><p>Every ${counted(WAVES_PER_HOUR)} waves the church clock strikes, and somebody comes who has been waiting for it.</p></header>
      <ol>${NIGHT_HOURS.map(hourLine)}</ol>
    </section>`;
}

function hourLine(hour: number): Html {
  const [first, last] = [firstWaveOf(hour), hour * WAVES_PER_HOUR];
  const isNew = (wave: number): boolean => hourOf(wave) === hour;
  const fresh = [
    ...COMMONS.filter((kind) => isNew(FIRST_COMMONS.get(kind) ?? 1)),
    ...SPECIALS.filter((kind) => isNew(FIRST_WAVES[kind])),
  ].map(deadEntry);
  const [boss] = heaviesOf(last);
  const minibosses = heaviesOf(last - 3);
  return html`<li style="--sky-now: ${HOUR_SKIES[hour - 1] ?? ""}">
          <p class="clock">${clockText(first)}<small>Waves ${first} to ${last}</small></p>
          <div>
            <h3>${hourName(hour)}</h3>
            <p>${HOUR_STORIES[hour - 1] ?? ""}</p>
            ${fresh.length === 0 ? null : html`<p class="fresh">New: ${fresh.map((entry, index) => html`${index === 0 ? null : ", "}${link(SectionId.dead, entry)}`)}</p>`}
          </div>
          <ul>${minibosses.map((kind) => visitor(kind, last - 3))}${boss === undefined ? null : visitor(boss, last)}</ul>
        </li>`;
}

/** One of the large ones, with the wave in which it comes. */
function visitor(kind: ZombieKind, wave: number): Html {
  const entry = deadEntry(kind);
  return html`<li><a href="${pathOf(SectionId.dead, entry.id)}">${portrait(SectionId.dead, entry)}${entry.name}<small>Wave ${wave}</small></a></li>`;
}

function arms(): Html {
  const [inventions, others] = [NIGHT_ARMS.filter(isInvention), NIGHT_ARMS.filter((entry) => !isInvention(entry))];
  return html`<section class="shelf" id="arms">
      <header><h2>What the inventor built</h2><p>Nobody asked for any of it. Everybody wants one.</p></header>
      <ul class="cards">${inventions.map((entry) => card(SectionId.weapons, entry, 2))}</ul>
    </section>
    <section class="shelf">
      <header><h2>What else is only sold at night</h2><p>All <a href="/weapons/">weapons of the battle</a> are there as well.</p></header>
      <ul class="people wide">${others.map(
        (entry) =>
          html`<li><a href="${pathOf(SectionId.weapons, entry.id)}">${portrait(SectionId.weapons, entry)}${entry.name}<small>${entry.role}</small></a></li>`,
      )}</ul>
    </section>`;
}

function goods(): Html {
  const doors = NIGHT_MAP_IDS.map(mapOf).flatMap(({ id, name, night }) =>
    night === null || night.doors.length === 0
      ? []
      : [doorList(html`Doors of <a href="${mapPath(id)}">${name}</a>`, night.doors)],
  );
  return html`<section class="stores" id="stores">
      <h2>What points can buy</h2>
      <div>${[...storeLists()]}${doors}</div>
      <p>A door costs so much for four people, and a quarter of it for one. Everybody can put something in, from either side. All ${counted(RATIONS.length)} rations work at the same time, if you can pay for them. Going down does not cost you any of it. Dying does.</p>
    </section>
    <section class="stores machines" id="machines">
      <h2>What the place does for you</h2>
      <p>Traps, guns and stranger things stand about everywhere. Each is paid for once and works for everybody.</p>
      ${engineList()}
      ${photo("night-trap", "The dead burn in the gateway of a castle, where flames come out of pipes in the ground.", "A burner in the main gate of Hollenfels. They walk in all by themselves.")}
      <h3>What they let fall</h3>
      <p>Now and then one of them has something on it that glows. Whoever walks over it wins it for everybody.</p>
      ${boonList()}
      <h3>Waves unlike all others</h3>
      <p>From the ninth wave on, every fifth is a surprise.</p>
      ${twistList()}
    </section>`;
}

function places(): Html {
  return html`<div id="places">${NIGHT_MAP_IDS.map((id) => {
    const { pictures, setting, text } = MAP_STORIES[id];
    const [[picture, alt] = ["night-bosses", ""]] = pictures;
    const { stores = [], engines = [], doors = [] } = mapOf(id).night ?? {};
    return html`<section class="place">
        <a href="${mapPath(id)}" tabindex="-1"><img src="${scene(picture)}" width="1280" height="720" loading="lazy" alt="${alt}" /></a>
        <div>
          <p class="role">${setting}</p>
          <h2><a href="${mapPath(id)}">${mapOf(id).name}</a></h2>
          <p>${text}</p>
          <p>${capitalized(counted(stores.length))} stores, ${counted(engines.length)} machines, ${doors.length === 0 ? "and not a single door" : `${counted(doors.length)} doors`}</p>
        </div>
      </section>`;
  })}</div>`;
}

function waveRow(wave: number): (Html | string | number)[] {
  return [
    wave,
    clockText(wave),
    waveSize(wave, 1),
    waveSize(wave, NIGHT_PLAYERS),
    commonHealth(wave),
    `${Math.round(paceShares(wave).sprinters * 100)}%`,
    blowDamage(wave),
  ];
}
