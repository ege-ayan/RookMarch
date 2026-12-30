import { CATALOGUE, SectionId } from "@rookmarch/client/armoury/catalogue";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { DRINKS, MOST_DRINKS } from "@rookmarch/shared/night/drinks";
import { heatForce, MOST_HEAT } from "@rookmarch/shared/night/heat";
import { MOST_POLISH, polishedForce } from "@rookmarch/shared/night/polish";
import { NIGHT_PLAYERS } from "@rookmarch/shared/night/waves";
import { BOSSES, COMMONS, MINIBOSSES, SPECIALS, type ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

import { GAME, mapPath, pathOf, scene } from "../addresses.ts";
import { deadEntry } from "../dead-entries.ts";
import { described, titled } from "../discovery/search-texts.ts";
import { collectionOf } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import { MAP_STORIES } from "../map-stories.ts";
import { isInvention, NIGHT_ARMS } from "../night-arms.ts";
import { boonList, doorList, engineList, storeLists } from "../night-goods.ts";
import type { Page } from "../page.ts";
import { capitalized, card, counted, opening, photo, playLink, portrait } from "../pieces.ts";
import { deadPages } from "./the-dead.ts";

const HOTEL = MapId.hotelMorgenruh;

/** How it came to all this, with the sky that each hour has. */
const EVENING = [
  {
    clock: "22:00",
    where: "Card room",
    sky: "#43304f",
    name: "Four men who should not know each other",
    text: "An American general, a British brigadier, a Soviet marshal and a German field marshal meet once a year in a hotel that is closed, and play cards. For the war. Romania is on the table, and two goats.",
  },
  {
    clock: "23:40",
    where: "Card room",
    sky: "#33294f",
    name: "Four kings",
    text: "The field marshal bets Berlin. He has an excellent hand. The marshal opposite him has a better one, and the brigadier is so kind as to explain what that means.",
  },
  {
    clock: "23:50",
    where: "Front desk",
    sky: "#262650",
    name: "A wake-up call, please",
    text: "He has had enough of this year. Six o'clock, he tells the night porter. For whom, sir? For everybody. The night porter does what he is told. That is all that is wrong with him.",
  },
  {
    clock: "00:00",
    where: "Office of Night Work",
    sky: "#141a3f",
    name: "The telephones ring",
    text: "When Germany ran out of soldiers, a clerk in the cellar of this hotel read the small print of their contracts: service does not end with death. The wake-up line has been connected to his drawers ever since. They open.",
  },
  {
    clock: "00:04",
    where: "Lobby",
    sky: "#102142",
    name: "Your generals have checked out",
    text: "They took the window. Their four drivers had only come in to get warm, and nobody has told them anything. The other guests are on their way down. You are the drivers.",
  },
] as const;

const BOSS_SCENE =
  "The Concierge, the Soprano, the Foreman and the Field Marshal side by side in the dark ballroom of a hotel.";

const DEAD_GROUPS = [
  ["crowd", "The guests", "They come by the dozen, from every side at once, and they run.", COMMONS],
  [
    "special",
    "The special guests",
    "Each of them punishes a habit: not looking up, looking away, running to help.",
    SPECIALS,
  ],
  ["minibosses", "The staff", "A new face in the middle of a wave that was bad enough without it.", MINIBOSSES],
  ["bosses", "The management", "A wave belongs to each of these. The night goes on when they do not.", BOSSES],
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
      `Free co-op WW2 zombies in your browser: a haunted hotel, ${CATALOGUE.dead.length} kinds of dead, bosses, ${NIGHT_ARMS.length} weapons of their own, traps, perks and doors.`,
      `For one to ${counted(NIGHT_PLAYERS)}.`,
    ),
    share: {
      picture: scene("night-bosses"),
      alt: BOSS_SCENE,
      line: "Co-op zombies in a hotel that is closed for the winter",
    },
    isAtNight: true,
    subject: collectionOf(CATALOGUE.dead.map(({ id, name }) => ({ name, path: pathOf(SectionId.dead, id) }))),
    body: html`${opening(
      "Night Shift",
      `One to ${counted(NIGHT_PLAYERS)} of you, one snowed-in hotel, and the dead, who have been promised a wake-up call. Hold out until morning. Nobody can tell you how long that is.`,
      "night-bosses",
      BOSS_SCENE,
    )}
    <ul class="counts">${[
      [CATALOGUE.dead.length, "kinds of dead", "#dead"],
      [BOSSES.length, "bosses", "#bosses"],
      [NIGHT_ARMS.length, "weapons only at night", "#arms"],
      [DRINKS.length, "cocktails", "#stores"],
      [1, "way out", "#story"],
    ].map(
      ([count, what, to]) => html`<li><a href="${to ?? ""}"><strong>${count ?? 0}</strong> ${what ?? ""}</a></li>`,
    )}</ul>
    ${story()}
    ${howItGoes()}
    <div id="dead">${DEAD_GROUPS.map(
      ([id, name, text, kinds]) => html`<section class="shelf" id="${id}">
      <header><h2>${name}</h2><p>${text}</p></header>
      <ul class="cards large">${kinds.map((kind) => card(SectionId.dead, deadEntry(kind)))}</ul>
    </section>`,
    )}</div>
    ${arms()}
    ${goods()}
    ${place()}
    <section class="moment dawn"><p>Bring three friends, or go alone and see how far you get.</p>${playLink("Start the shift")}</section>`,
  };
}

function story(): Html {
  return html`<section class="hours" id="story">
      <header><h2>New Year's Eve 1944</h2><p>The evening so far. The game opens with a film of it, and you can watch that as often as you like from the <a href="${GAME}">main menu</a>.</p></header>
      <ol>${EVENING.map(
        ({ clock, where, sky, name, text }) => html`<li style="--sky-now: ${sky}">
          <p class="clock">${clock}<small>${where}</small></p>
          <div>
            <h3>${name}</h3>
            <p>${text}</p>
          </div>
        </li>`,
      )}</ol>
    </section>`;
}

function howItGoes(): Html {
  return html`<section class="steps">
      <h2>How a night goes</h2>
      <ol>
        <li><h3>You have next to nothing</h3><p>A pistol, a combat knife and two grenades. That is the same for everybody, and it will not do for long.</p></li>
        <li><h3>They come to you</h3><p>Through windows, vents, floors and lift doors, on all sides at once. You will not have to look for anybody.</p></li>
        <li><h3>You get into it</h3><p>Every kill in quick succession makes you hit harder, up to ${counted(heatForce(MOST_HEAT))} times as hard. Stop for a few seconds, and it is gone.</p></li>
        <li><h3>You are paid</h3><p>Half of what each is worth goes to whoever hurt it, and half to everybody who is still alive. So nobody has to steal a kill. A shot in the head pays extra.</p></li>
        <li><h3>You spend it</h3><p>On a gun, on a drink, on a door, or on the shoe polisher in the cellar, who makes one weapon up to ${counted(polishedForce(MOST_POLISH))} times as strong and gives it a silly name.</p></li>
        <li><h3>Somebody goes down</h3><p>Hold F beside them and they get up again. Nobody comes in time? Once the wave is over they can press Respawn, and start again without what they had bought.</p></li>
      </ol>
      <p>Whoever plays alone does not need anybody: what takes two people never comes, and nothing holds you in one place. If all of you fall, the next night begins near where this one ended. If you would rather not learn everything the hard way, read <a href="/manual/survive-the-night-shift/">how to survive the Night Shift</a>.</p>
    </section>`;
}

function arms(): Html {
  const [inventions, others] = [NIGHT_ARMS.filter(isInvention), NIGHT_ARMS.filter((entry) => !isInvention(entry))];
  return html`<section class="shelf" id="arms">
      <header><h2>What the inventor built</h2><p>Nobody asked for any of it. Everybody wants one.</p></header>
      <ul class="cards">${inventions.map((entry) => card(SectionId.weapons, entry, 2))}</ul>
    </section>
    <section class="shelf">
      <header><h2>What else is only sold at night</h2><p>Many <a href="/weapons/">weapons of the battle</a> are there as well.</p></header>
      <ul class="people wide">${others.map(
        (entry) =>
          html`<li><a href="${pathOf(SectionId.weapons, entry.id)}">${portrait(SectionId.weapons, entry)}${entry.name}<small>${entry.role}</small></a></li>`,
      )}</ul>
    </section>`;
}

function goods(): Html {
  const doors = mapOf(HOTEL).night?.doors ?? [];
  return html`<section class="stores" id="stores">
      <h2>What points can buy</h2>
      <div>${[...storeLists(), doorList("Doors", doors)]}</div>
      <p>A door costs so much for four people, and a quarter of it for one. Everybody can put something in, from either side. Nobody can hold more than ${counted(MOST_DRINKS)} of the ${counted(DRINKS.length)} drinks, so choose. Going down does not cost you any of it. Dying does.</p>
    </section>
    <section class="stores machines" id="machines">
      <h2>What the house does for you</h2>
      <p>Traps, guns and stranger things stand about everywhere. Each is paid for once and works for everybody.</p>
      ${engineList()}
      ${photo("night-trap", "The dead twitch in blue lightning in a dark corridor of guest rooms.", "The wires in the corridor upstairs. They walk in all by themselves.")}
      <h3>What they let fall</h3>
      <p>Now and then one of them has something on it that glows. Whoever walks over it wins it for everybody.</p>
      ${boonList()}
    </section>`;
}

function place(): Html {
  const { pictures, setting, text } = MAP_STORIES[HOTEL];
  const [[picture, alt] = ["night-bosses", ""]] = pictures;
  const { stores = [], engines = [], doors = [] } = mapOf(HOTEL).night ?? {};
  return html`<div id="places"><section class="place">
        <a href="${mapPath(HOTEL)}" tabindex="-1"><img src="${scene(picture)}" width="1280" height="720" loading="lazy" alt="${alt}" /></a>
        <div>
          <p class="role">${setting}</p>
          <h2><a href="${mapPath(HOTEL)}">${mapOf(HOTEL).name}</a></h2>
          <p>${text}</p>
          <p>${capitalized(counted(stores.length))} stores, ${counted(engines.length)} machines, ${counted(doors.length)} doors, three floors.</p>
        </div>
      </section></div>`;
}
