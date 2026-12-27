import { CATALOGUE, type Entry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { DEAD_STORIES } from "@rookmarch/client/armoury/stories";
import { describedOffer, STORE_NAMES } from "@rookmarch/client/hud/store-names";
import { mapOf, NIGHT_MAP, NIGHT_MAP_IDS } from "@rookmarch/shared/maps/maps";
import { MOST_TUNING, OFFERS, type Offer, OfferKind, priceOf, StoreKind } from "@rookmarch/shared/night/stores";
import {
  blowDamage,
  commonHealth,
  DAWN_WAVE,
  heavyOf,
  NIGHT_PLAYERS,
  paceShares,
  specialKinds,
  waveSize,
} from "@rookmarch/shared/night/waves";
import { ZOMBIE_TRAITS, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

import { mapPath, pathOf, pictureOf, scene } from "../addresses.ts";
import { described, titled } from "../discovery/search-texts.ts";
import { collectionOf, thingOf } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import {
  card,
  counted,
  link,
  neighbours,
  opening,
  photo,
  playLink,
  table,
  trail,
  traitList,
  viewer,
} from "../pieces.ts";

const PARENTS = [{ name: "Night Shift", path: "/night-shift/" }] as const;

const WAVES = Array.from({ length: DAWN_WAVE }, (_, index) => index + 1);

/** How to survive each of them, for its own page. */
const ADVICE: Readonly<Record<ZombieKind, readonly string[]>> = {
  [ZombieKind.shambler]: [
    "Let them come close, and aim for the head. Every bullet that you save is a bullet for the next one.",
    "Without legs it crawls, and it still bites. Look down now and then.",
  ],
  [ZombieKind.jogger]: [
    "They arrive before the crowd does. Deal with them while the others are still on their way.",
    "You are a little faster, even walking. Walk away, turn, fire, walk away.",
  ],
  [ZombieKind.sprinter]: [
    "It takes less than the others. A shotgun or a spade is quicker than aiming.",
    "Put your back against a wall. They like the side that nobody watches.",
  ],
  [ZombieKind.drowned]: [
    "Shoot it from far away. What it leaves behind hurts and slows you.",
    "In the middle of its friends, it does your work for you.",
  ],
  [ZombieKind.howler]: [
    "You hear the siren before you see it. Drop everything and look for it.",
    "One hit is enough to stop the cranking. Killing it can wait.",
  ],
  [ZombieKind.leaper]: [
    "It goes for whoever is alone. Do not be alone.",
    "Pinned to the ground, you can only wait for a friend to shoot it off you. On your own, you get free after a while.",
  ],
  [ZombieKind.doorman]: [
    "The door stops bullets. It does not stop a grenade, and it does not cover the legs.",
    "One of you keeps it busy, and the other walks around it.",
  ],
  [ZombieKind.ox]: [
    "When it stamps, it is about to charge. Step to the side, not back.",
    "Brick does not stop it. If it runs into something harder, you have a few seconds with its back.",
    "The lantern on its back hurts it three times as much as anything else.",
  ],
  [ZombieKind.oldIron]: [
    "Save your rockets for this one. They take the plates off its front.",
    "Keep moving. Someone in front of it, someone behind it, and never the same person for long.",
    "The furnace on its back is what keeps it going. Put it out.",
  ],
};

export function nightPages(): Page[] {
  return [overview(), ...CATALOGUE.dead.map(deadPage)];
}

function overview(): Page {
  const others = NIGHT_MAP_IDS.filter((id) => id !== NIGHT_MAP).map(mapOf);
  const doors = mapOf(NIGHT_MAP).night?.doors ?? [];
  return {
    path: "/night-shift/",
    name: "Night Shift",
    parents: [],
    title: titled("Night Shift: co-op zombie survival in the browser"),
    description: described(
      `WW2 zombie survival for one to ${counted(NIGHT_PLAYERS)} players, free in your browser: ${DAWN_WAVE} waves, a gun rack, perks and doors to buy.`,
      "All zombies, prices and waves.",
    ),
    share: {
      picture: scene("horde"),
      alt: "A soldier with a machine gun faces a crowd of zombies on a village street at night.",
      line: `Co-op zombies, ${DAWN_WAVE} waves until sunrise`,
    },
    subject: collectionOf(CATALOGUE.dead.map(({ id, name }) => ({ name, path: pathOf(SectionId.dead, id) }))),
    body: html`${opening(
      "Night Shift",
      `One to ${counted(NIGHT_PLAYERS)} of you, a dark village, and the dead in waves. Whoever still stands after wave ${DAWN_WAVE} sees the sun rise.`,
      "horde",
      "A soldier with a machine gun faces the dead on a village street at night, the horned Ox among them.",
    )}
    <section class="steps">
      <h2>How a night goes</h2>
      <ol>
        <li><h3>They come</h3><p>From the dark, from the side that you are not watching. Every wave has more of them, and nearly every wave has something new.</p></li>
        <li><h3>You are paid</h3><p>Half of what each is worth goes to whoever hurt it, and half to everybody who is still alive. So nobody has to steal a kill. A shot in the head pays extra.</p></li>
        <li><h3>You go shopping</h3><p>Between two waves there is half a minute for the gun rack, the rations and the armourer. The stores stay open during a wave, if you are brave.</p></li>
        <li><h3>You open doors</h3><p>Behind them are better guns, more room, and new sides for the dead to come from. Everybody can put something in, from either side.</p></li>
        <li><h3>Somebody goes down</h3><p>Hold E beside them and they get up again. Nobody comes in time? They are back with the next wave, without what they had bought.</p></li>
      </ol>
      <p>All of this happens at <a href="${mapPath(NIGHT_MAP)}">${mapOf(NIGHT_MAP).name}</a>, and at ${others.map(({ id, name }) => html`<a href="${mapPath(id)}">${name}</a>`)} if the host of a room picks it. If you would rather not learn it the hard way, read <a href="/manual/survive-the-night-shift/">how to survive the Night Shift</a>.</p>
    </section>
    <section class="shelf" id="dead">
      <header><h2>The dead</h2><p>Each of them punishes a habit: staying together, walking alone, standing still, not looking up.</p></header>
      <ul class="cards large">${CATALOGUE.dead.map((entry) => card(SectionId.dead, entry))}</ul>
    </section>
    <section class="ledger">
      <h2>Wave by wave</h2>
      ${table(["Wave", "Dead, for one", `Dead, for ${counted(NIGHT_PLAYERS)}`, "Health of each", "That run", "A blow takes", "New"], WAVES.map(waveRow))}
      ${photo("iron", "Old Iron, a giant in the plates of a burnt-out tank, walks up a dark street.", html`${link(SectionId.dead, entryFor(ZombieKind.oldIron))} comes with wave ${DAWN_WAVE}. He is worth waiting for.`)}
    </section>
    <section class="stores" id="stores">
      <h2>What points can buy</h2>
      <div>${Object.values(StoreKind).map(store)}<section><h3>Doors</h3><ul>${doors.map(({ name, price }) => html`<li><strong>${name}</strong><span class="price">${price}</span></li>`)}</ul></section></div>
      <p>A door costs so much for four people, and a quarter of it for one. At most four rations work at a time. Going down does not cost you any of it. Dying does.</p>
    </section>
    <section class="moment"><p>Bring three friends, or go alone and see how far you get.</p>${playLink("Start the shift")}</section>`,
  };
}

function waveRow(wave: number): (Html | string | number)[] {
  const before = specialKinds(wave - 1);
  const heavy = heavyOf(wave);
  const kinds = [
    ...CATALOGUE.dead.map(kindOf).filter((kind) => isCommon(kind) && FIRST_COMMON[kind] === wave),
    ...specialKinds(wave).filter((kind) => !before.includes(kind)),
    ...(heavy === null ? [] : [heavy]),
  ];
  return [
    wave,
    waveSize(wave, 1),
    waveSize(wave, NIGHT_PLAYERS),
    commonHealth(wave),
    `${Math.round(paceShares(wave).sprinters * 100)}%`,
    blowDamage(wave),
    kinds.length === 0 ? "-" : html`${kinds.map((kind) => html`${link(SectionId.dead, entryFor(kind))} `)}`,
  ];
}

function store(kind: StoreKind): Html {
  const tunings = Array.from({ length: MOST_TUNING }, (_, tuning) => tuning);
  const lines = OFFERS[kind].flatMap((offer) =>
    offer.kind === OfferKind.tuning ? tunings.map((tuning) => priced(offer, tuning)) : [priced(offer, 0)],
  );
  return html`<section><h3>${STORE_NAMES[kind]}</h3><ul>${lines}</ul></section>`;
}

function priced(offer: Offer, tuning: number): Html {
  const { name, effect } = describedOffer(offer, null, tuning);
  return html`<li><strong>${name}</strong><span class="price">${priceOf(offer, { tuning, saltsBought: 0 })}</span>${
    effect === null ? null : html`<small>${effect}</small>`
  }</li>`;
}

function deadPage(entry: Entry): Page {
  const { id, name, role, text, traits } = entry;
  const kind = kindOf(entry);
  return {
    path: `/night-shift/${id}/`,
    name,
    parents: PARENTS,
    title: titled(`${name}: how to beat this WW2 zombie`),
    description: described(`${name}, a zombie of the Night Shift (${withSmallStart(role)}).`, text, [
      "Weak spots, health per wave and a 3D model.",
      "From the free browser FPS Rookmarch.",
    ]),
    share: { picture: pictureOf(SectionId.dead, id), alt: `${name}, a voxel zombie from Rookmarch.`, line: role },
    subject: thingOf(name, text),
    body: html`<article class="exhibit dark">
      ${trail(PARENTS, name)}
      ${viewer(SectionId.dead, entry)}
      <div class="about">
        <p class="role">${role}</p>
        <h1>${name}</h1>
        <p class="lead">${text}</p>
        ${traitList(traits)}
      </div>
      <div class="facts">
        <section>
          <h2>How to survive it</h2>
          <ul class="advice">${ADVICE[kind].map((line) => html`<li>${line}</li>`)}</ul>
        </section>
        <section>
          <h2>What it can take</h2>
          <p>In points of health, for someone alone. You have a hundred.</p>
          ${table(
            ["Wave", "Health"],
            wavesOf(kind).map((wave) => [wave, Math.round(commonHealth(wave) * ZOMBIE_TRAITS[kind].health)]),
          )}
        </section>
      </div>
      ${neighbours(SectionId.dead, id)}
    </article>`,
  };
}

function withSmallStart(role: string): string {
  return role.charAt(0).toLowerCase() + role.slice(1);
}

/** Some waves in which one can be met. */
function wavesOf(kind: ZombieKind): number[] {
  const isThere = (wave: number): boolean =>
    heavyOf(wave) === kind || specialKinds(wave).includes(kind) || isCommon(kind);
  const waves = WAVES.filter((wave) => isThere(wave) && wave >= FIRST_COMMON[kind]);
  return waves.filter(
    (_, index) => index === 0 || index === waves.length - 1 || index === Math.floor(waves.length / 2),
  );
}

/** From which wave on the ordinary ones come at this pace. The others say so themselves. */
const FIRST_COMMON: Readonly<Record<ZombieKind, number>> = {
  [ZombieKind.shambler]: 1,
  [ZombieKind.jogger]: 2,
  [ZombieKind.sprinter]: 4,
  [ZombieKind.drowned]: 1,
  [ZombieKind.howler]: 1,
  [ZombieKind.leaper]: 1,
  [ZombieKind.doorman]: 1,
  [ZombieKind.ox]: 1,
  [ZombieKind.oldIron]: 1,
};

function isCommon(kind: ZombieKind): boolean {
  return kind === ZombieKind.shambler || kind === ZombieKind.jogger || kind === ZombieKind.sprinter;
}

function entryFor(kind: ZombieKind): Entry {
  const found = CATALOGUE.dead.find((entry) => kindOf(entry) === kind);
  if (found === undefined) {
    throw new Error(`${DEAD_STORIES[kind].name} is not in the armoury.`);
  }
  return found;
}

function kindOf({ exhibit, name }: Entry): ZombieKind {
  if (exhibit.type !== ExhibitType.zombie) {
    throw new Error(`${name} is alive.`);
  }
  return exhibit.kind;
}
