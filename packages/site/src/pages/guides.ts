import { SectionId } from "@rookmarch/client/armoury/catalogue";
import { HEAVY_NAMES } from "@rookmarch/client/hud/dead-names";
import { BATTLE_MAP_IDS } from "@rookmarch/shared/maps/maps";
import { DAWN_WAVE, NIGHT_PLAYERS, WAVES_PER_HOUR } from "@rookmarch/shared/night/waves";
import { BOSSES, MINIBOSSES } from "@rookmarch/shared/night/zombie-kinds";
import { TEAM_SIZE } from "@rookmarch/shared/rules";

import { pathOf } from "../addresses.ts";
import { deadEntry } from "../dead-entries.ts";
import { described, titled } from "../discovery/search-texts.ts";
import { THE_GAME } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import { counted, link, opening, photo, playLink, table } from "../pieces.ts";
import { armour, ground, sky } from "./vehicle-tables.ts";

/** Something that people want to know how to do, on a page of its own below the manual. */
type Guide = {
  slug: string;
  name: string;
  /** Said once more in the words that somebody would search for. */
  title: string;
  description: string;
  text: string;
  picture: readonly [scene: string, alt: string];
  chapters: readonly (readonly [name: string, text: Html])[];
  isAtNight?: boolean;
  /** The last words before the button. */
  farewell: string;
};

const GUIDES: readonly Guide[] = [
  {
    slug: "destroy-a-tank",
    name: "How to destroy a tank",
    title: "How to destroy a tank in a WW2 shooter, on foot",
    description:
      "Where a tank is weak, how many rockets, shells or bombs each one takes, and how to get close enough without being seen.",
    text: "A tank cannot see what is right beside it, and its crew cannot hold a zone from inside. That is all the advantage you need.",
    picture: ["guettar-fort", "Two Shermans roll past a wrecked lorry towards a desert fort with white towers."],
    chapters: [
      [
        "Know what hurts it",
        html`<p>Rifles, machine guns and pistols do nothing to armour, so do not even start. The one exception is the <a href="${pathOf(SectionId.weapons, "ptrs-41")}">PTRS-41</a>. Take the <a href="/loadouts/tank-hunter/">tank hunter</a> out of your slots, climb into a tank yourself, or man one of the <a href="/vehicles/guns/">heavy guns</a> that each side has set up.</p>
        ${armour()}`,
      ],
      [
        "Get behind it",
        html`<p>Front armour is there to be shot at. From behind, a hit does up to twice as much, and it finds the engine. A tank without its engine crawls for twelve seconds, which is time for another rocket. So let it drive past before you do anything.</p>
        <ul class="advice">
          <li>Wait inside a house beside the road, away from the window. Tank crews look at windows.</li>
          <li>Fire, then change your place before you reload. The smoke of a rocket points straight at you.</li>
          <li>A turret needs time to turn, and a heavy tank needs the most. Run around it, not away from it.</li>
          <li>Come in at a right angle. What hits a plate too flat glances off.</li>
          <li>Walls help only for a while. One shell opens them, and a tank drives right through.</li>
        </ul>`,
      ],
      [
        "Look through it first",
        html`<p>Every tank has <a href="/vehicles/tanks/tiger/">a page</a> with a button that makes its armour transparent. You see where the ammunition lies, where the crew sits, and how many hits each side stands. Flak tanks have no roof at all: fire at those from a window.</p>
        <p>Its health never comes back by itself. If one drives off smoking, go after it before somebody with a repair kit does.</p>`,
      ],
      [
        "Take it instead",
        html`<p>Many tanks are lost because their driver got out to look at something. One that stands empty belongs to whoever climbs in first. If you hear nobody inside, press F.</p>
        <p>The other way round: when you have to leave yours, hold F to set a charge. Five seconds later nobody else can have it.</p>`,
      ],
      [
        "Ask from above",
        html`<p>A <a href="${pathOf(SectionId.aircraft, "stuka")}">Stuka</a> carries a single heavy bomb, and one is enough for any tank. Come in steeply, put the square mark on the tank, press Space, and pull up at once.</p>
        ${photo("dogfight", "A Lightning chases a Messerschmitt over a desert town.")}`,
      ],
    ],
    farewell: "There is always another tank. Go and find it.",
  },
  {
    slug: "choose-a-tank",
    name: "Which tank to choose",
    title: "Tiger, Sherman or T-34: which WW2 tank to choose",
    description:
      "What sets American, German and Soviet tanks apart: armour, speed, turret and reload time compared, and how to fight in each of the nine.",
    text: "Every nation had its own idea of a good tank. You feel it in the first corner that you take.",
    picture: ["column", "A Soviet tank rolls towards a collective farm while an aircraft crosses above it."],
    chapters: [
      [
        "Three ways to build a tank",
        html`<ul class="advice">
          <li>American tanks turn their turrets quickly and are loaded first. The armour is ordinary, and when one burns, the next is there within a minute.</li>
          <li>German tanks have the best guns and the thickest fronts. They crawl, their turrets crawl more, and a lost one is missed for long.</li>
          <li>Soviet tanks are fast, and their plates lean, so that shells glance off. Their guns load slowly and hardly look down: a hill is no place for them.</li>
        </ul>
        ${ground()}`,
      ],
      [
        "For your first drive",
        html`<p>Take the <a href="${pathOf(SectionId.tanks, "sherman")}">Sherman</a>. It forgives a miss, because the next shell is loaded in about three seconds, and it forgives being surprised, because its turret is there before theirs. With the Soviets take the <a href="${pathOf(SectionId.tanks, "t-34")}">T-34</a>, and do not stop, not even for a house: every tank goes through brick, stone and sandbags. It loses a little speed and gains a door.</p>`,
      ],
      [
        "In a heavy one",
        html`<p>A <a href="${pathOf(SectionId.tanks, "tiger")}">Tiger</a> wins every duel from ahead and loses every one from behind. Find a place with a wall on each side, show your front, and let them come. The <a href="${pathOf(SectionId.tanks, "is-2")}">IS-2</a> hits hardest of all and then loads for nearly ten seconds: fire, drive back behind the corner, and come out when the ring is full. The <a href="${pathOf(SectionId.tanks, "pershing")}">Pershing</a> is the one that can keep up with an attack.</p>
        ${armour()}`,
      ],
      [
        "Against aircraft",
        html`<p>Flak tanks have thin walls, no roof and quick turrets. The <a href="${pathOf(SectionId.tanks, "wirbelwind")}">Wirbelwind</a> fills the sky for a few seconds, the <a href="${pathOf(SectionId.tanks, "skink")}">Skink</a> does so for longer, and the <a href="${pathOf(SectionId.tanks, "zsu-37")}">ZSU-37</a> needs only a few hits. All of them clear a street, and none of them should meet another tank.</p>`,
      ],
    ],
    farewell: "The best tank is the one that saw the other first.",
  },
  {
    slug: "fly",
    name: "How to fly",
    title: "How to fly a WW2 plane in your browser",
    description:
      "Taking off, turning, strafing, bombing and bailing out with a mouse and a keyboard, and what each of the nine aircraft is good at.",
    text: "You need no joystick and no lessons. You look somewhere, and the aircraft goes there.",
    picture: ["dogfight", "A Lightning chases a Messerschmitt over a desert town."],
    chapters: [
      [
        "Taking off",
        html`<p>Choose an aircraft in the list that opens before you go into battle, and you are in the air already. Nobody has ever crashed on the runway here, because nobody uses it.</p>
        <p>W gives more throttle and S less. The mouse does everything else: the aircraft turns towards the point that you look at, and leans into the turn by itself. It turns tighter when it is slower.</p>
        <p>V takes you into the cockpit. Every instrument there works, and the mouse turns your head: over the shoulder, too, where the others come from.</p>
        ${photo("cockpit", "Behind a Mustang above the flat roofs of a desert town, with a small map in the corner.")}`,
      ],
      [
        "Hitting something",
        html`<ul class="advice">
          <li>The round mark shows where your guns point. Bullets take time to arrive, so put it ahead of whatever flies across.</li>
          <li>Come from behind and a little below. Then the other pilot has to turn to see you.</li>
          <li>Against people on the ground, start firing early and walk the bullets through them. Pull up before you join them.</li>
          <li>The square mark shows where a bomb would fall. Space lets it go.</li>
        </ul>
        ${sky()}`,
      ],
      [
        "Coming home",
        html`<p>There is no landing. Fly low over your own base, and the tanks fill up and the holes are mended. Watch the fuel: without it you can only glide.</p>
        <p>If there is no way home, press F to jump out. The parachute opens with Space, or by itself near the ground. The aircraft goes on alone, and whoever it hits will not like it.</p>`,
      ],
      [
        "Staying alive",
        html`<p>Shells of <a href="/vehicles/guns/">flak guns</a> and <a href="${pathOf(SectionId.tanks, "wirbelwind")}">flak tanks</a> burst near you, so close is close enough. Do not fly straight for more than a few seconds, and never come back along the way you went.</p>
        <p>Everybody on the ground can hear you coming, and half of them are at a gun. That makes you popular.</p>`,
      ],
    ],
    farewell: "Bots fly too, so look behind you now and then.",
  },
  {
    slug: "survive-the-night-shift",
    name: "How to survive the Night Shift",
    title: "How to survive the zombie waves of the Night Shift",
    description: `What to buy first, which door to open, and how one to ${counted(NIGHT_PLAYERS)} players get through all ${DAWN_WAVE} waves of zombies until the sun rises.`,
    text: `${DAWN_WAVE} waves stand between you and the sunrise. Most people who do not see it had enough points and nothing to show for them.`,
    picture: ["hollenfels-yard", "The Butcher crosses the snowy yard of a castle towards somebody with an Arc Lamp."],
    isAtNight: true,
    chapters: [
      [
        "The first three waves",
        html`<p>Everybody begins with a pistol, a combat knife and grenades, whatever their loadouts say. The first dead are slow. Use the time: aim for the head, because that pays extra, and save ammunition. The knife needs none at all.</p>
        <p>Half of what each is worth goes to whoever hurt it and half to everybody alive. So shoot what is dangerous, not what is worth most.</p>`,
      ],
      [
        "What to buy, and when",
        html`<ul class="advice">
          <li>First a gun with a large magazine from the rack. Later waves come in crowds, and a rifle loads too often.</li>
          <li>Then one visit to the armourer in every hour. The dead get stronger by about as much as he makes you.</li>
          <li>Iron rations next: half as much health again forgives one mistake. On your own, smelling salts let you get up once without a friend.</li>
          <li>From the third hour on, save for the <a href="/night-shift/#arms">inventor</a>. Between you, have one thing that stops a crowd, like the <a href="${pathOf(SectionId.weapons, "thunder-bell")}">Thunder Bell</a>, and one that hurts a boss, like the <a href="${pathOf(SectionId.weapons, "pocket-88")}">Pocket 88</a>.</li>
          <li>The lucky crate is for whoever has points left. Nobody has ever got what they needed.</li>
        </ul>
        <p>All <a href="/night-shift/#stores">prices and effects</a> are on the page of the Night Shift.</p>`,
      ],
      [
        "Doors and power",
        html`<p>Every door gives you more room and better stores, and gives them another way in. Open the first one early, while the waves are small, and agree on where all of you will run to when it gets tight. Everybody can put points into the same door.</p>
        <p>Look for the generator, and start it before the second hour. Wires, saws and organs do nothing without it. Then fight where two traps are close together: let them come, pay, and switch on the second one when the first has to rest.</p>
        ${photo("night-trap", "The dead burn in the gateway of a castle, where flames come out of pipes in the ground.", "They never look down.")}`,
      ],
      [
        "Who to shoot first",
        html`<p>Whoever makes the others worse: the <a href="${pathOf(SectionId.dead, "howler")}">Howler</a>, the <a href="${pathOf(SectionId.dead, "sawbones")}">Sawbones</a>, the <a href="${pathOf(SectionId.dead, "drummer")}">Drummer</a>. Then those who hurt from afar, like the <a href="${pathOf(SectionId.dead, "spitter")}">Spitter</a> and the <a href="${pathOf(SectionId.dead, "wireman")}">Wireman</a>. Leave the <a href="${pathOf(SectionId.dead, "drowned")}">Drowned</a> until it is among its friends, and leave the <a href="${pathOf(SectionId.dead, "widow")}">Widow</a> alone altogether.</p>
        <p>In every tenth wave somebody comes who takes a plan. There is <a href="/manual/beat-the-bosses/">a page about that</a>.</p>`,
      ],
      [
        "When somebody goes down",
        html`<p>Clear the ground around them first, then hold F. Two people on the ground are worse than one. An alarm clock, a bell or an organ keeps the crowd busy for just long enough. Whoever is not helped in time can come back when the wave is over, once they press Respawn, but without what they had bought.</p>`,
      ],
      [
        "When all of you go down",
        html`<p>Then you have lost this night, but not the hour. The next one begins with the first wave of the hour that you had reached, and you get points and tuning to match. Spend them before you look around: there are three quarters of a minute.</p>`,
      ],
    ],
    farewell: "The sun rises for whoever is still there.",
  },
  {
    slug: "beat-the-bosses",
    name: "How to beat the bosses of the night",
    title: "How to beat all ten zombie bosses of the Night Shift",
    description:
      "When each boss of the Night Shift comes, where its weak spot is and what to bring: from Old Iron in wave 10 to the Miller in wave 100.",
    text: "They are large, they are late, and they have all done this before. So should you.",
    picture: [
      "night-bosses",
      "The bosses of the Night Shift in front of a castle in the snow, the Miller in the middle.",
    ],
    isAtNight: true,
    chapters: [
      [
        "What all of them have in common",
        html`<ul class="advice">
          <li>Every one of them has a place that glows. A hit there counts three times.</li>
          <li>If it wears plates, bullets do little until those are gone. Rockets, grenades and the <a href="${pathOf(SectionId.weapons, "pocket-88")}">Pocket 88</a> take them off.</li>
          <li>It takes a breath before everything that it does. Learn what it looks like, and be somewhere else.</li>
          <li>The crowd keeps coming. One of you looks after that, and the others look after the boss.</li>
          <li>It gets stronger with each of you, but not as much as you do.</li>
          <li>It always leaves something behind for everybody, and you get a longer rest.</li>
        </ul>`,
      ],
      [
        "One on every hour",
        html`${table(
          ["Wave", "Who", "What to do about it"],
          BOSSES.map((kind, index) => [
            (index + 1) * WAVES_PER_HOUR,
            link(SectionId.dead, deadEntry(kind)),
            HEAVY_NAMES[kind].hint,
          ]),
        )}
        <p>Each of them has a page with more advice and with what it can take.</p>`,
      ],
      [
        "And those in between",
        html`<p>In the seventh wave of an hour a miniboss comes, and from wave 23 on an old acquaintance in every third. In the second half of the night the bosses bring one of them along.</p>
        ${table(
          ["First in wave", "Who", "What to do about it"],
          MINIBOSSES.map((kind, index) => [
            index * WAVES_PER_HOUR + 7,
            link(SectionId.dead, deadEntry(kind)),
            HEAVY_NAMES[kind].hint,
          ]),
        )}
        ${photo("saltgrave-village", "The Bellringer in front of a white tavern, beside a colourful street organ.", "The Bellringer is twelve metres away. This is about right.")}`,
      ],
      [
        "Try one tonight",
        html`<p>You do not have to play for hours to meet the Miller. Press "Night Shift" in the menu, and let the night begin with its last hour. You get points and tuning for it. You will need them.</p>`,
      ],
    ],
    farewell: "He is waiting at the mill.",
  },
  {
    slug: "play-with-friends",
    name: "How to play with friends",
    title: "Browser FPS to play with friends: private rooms",
    description:
      "How to open a private room, send your friends the link, choose the map and the sides, and fill the empty places with bots. No account needed.",
    text: "It takes one link. Nobody has to install anything, sign up, or remember a password.",
    picture: ["mortain-square", "Axis infantry on the cobbles in front of a church."],
    chapters: [
      [
        "Open a room",
        html`<p>Type your name, press "Custom lobby", and you are its host. Copy the invite link and send it to your friends. It takes them straight into the lobby. If somebody would rather type, the room also has a code of five characters.</p>
        ${photo("lobby", "The lobby of a room: twelve places on each side, and a soldier with five loadouts to choose from in the middle.")}`,
      ],
      [
        "Decide what you play",
        html`<ul class="advice">
          <li>A battle for <a href="/manual/#zones">three zones</a>, for up to ${TEAM_SIZE} on each side, on any of ${counted(BATTLE_MAP_IDS.length)} <a href="/maps/">maps</a>, by day or by night.</li>
          <li>The same as a <a href="/manual/#points">team deathmatch</a>, where kills count instead of flags.</li>
          <li>The <a href="/night-shift/">Night Shift</a> for up to ${counted(NIGHT_PLAYERS)}, against the dead.</li>
          <li>A quick round of five minutes, or an evening of forty-five. You choose the length, and the points that win.</li>
          <li>All of you together against bots, or against each other with bots on both sides.</li>
          <li>Friendly fire on, if you want to find out who your friends are.</li>
        </ul>`,
      ],
      [
        "Fill it with bots",
        html`<p>Each empty place can be a bot with a loadout and a <a href="/manual/#bots">difficulty</a> of its own. Two of you against twelve recruits is a good first evening. Two against twelve aces is a short one.</p>
        <p>If you tick "Strangers may join", quick matches send other people to you as well.</p>`,
      ],
      [
        "What everybody needs",
        html`<p>A computer with a keyboard and a mouse, and a recent Chrome, Edge, Firefox or Safari. The game draws few lines on purpose, so an old laptop will do. In the settings it can draw even fewer.</p>`,
      ],
    ],
    farewell: "Send the link now. They have time.",
  },
  {
    slug: "choose-a-loadout",
    name: "What to take with you",
    title: "Which WW2 loadout to choose: a guide for beginners",
    description:
      "Five slots and a full armoury: what to start with, which utility your team is missing, and what each side has that the others do not.",
    text: "There is no best loadout. There is one that fits the street in front of you, and you have five slots.",
    picture: ["stalingrad-hall", "Two Soviet soldiers run through the ruined hall of a tractor factory."],
    chapters: [
      [
        "Your first match",
        html`<p>Take the <a href="/loadouts/rifleman/">rifleman</a>, who is in your first slot already. The rifle is good at every distance, two hits in the chest are enough, and the grenades solve what the rifle does not. You learn the map without having to learn a weapon at the same time.</p>`,
      ],
      [
        "What the map asks for",
        html`<ul class="advice">
          <li>Narrow streets, stairs and factory halls: a submachine gun or a shotgun, as in <a href="/maps/stalingrad/">Stalingrad</a> or <a href="/maps/berlin/">Berlin</a>.</li>
          <li>Fields, hills and roofs with a view, as at <a href="/maps/prokhorovka/">Prokhorovka</a>: a <a href="/loadouts/marksman/">marksman</a>, or else a rifleman who takes their time.</li>
          <li>A road that everybody has to cross: a <a href="/loadouts/machine-gunner/">machine gunner</a>, on one knee behind sandbags.</li>
        </ul>`,
      ],
      [
        "One thing for the G key",
        html`<p>You carry exactly one <a href="/equipment/">utility</a>, so let the others decide it for you. Does everybody run dry? An ammo box. Does your side love its tanks? A repair kit, or they will not have them for long. Is there a street that nobody gets across? Smoke.</p>
        <p>Each side has one that the others envy: the Allies call bombers with <a href="/equipment/signal-smoke/">signal smoke</a>, the Axis lays <a href="/equipment/bouncing-mines/">bouncing mines</a>, and the Comintern throws <a href="/equipment/molotovs/">molotovs</a>.</p>`,
      ],
      [
        "What your team is missing",
        html`<p>If you have seen an enemy tank twice, nobody on your side is dealing with it. Change to the <a href="/loadouts/tank-hunter/">tank hunter</a>. You can do so from the menu behind Esc at any time. It counts from your next life, or at once if you are still at your start.</p>
        <p>Read <a href="/manual/destroy-a-tank/">how to destroy a tank</a> first. It takes two minutes.</p>`,
      ],
      [
        "Make it your own",
        html`<p>Open the armoury in the menu and fill the slots for all three sides, as you never know which one the next map gives you. Give each a name that you recognize while somebody shoots at you. All <a href="/weapons/">numbers</a> can be compared here.</p>`,
      ],
    ],
    farewell: "If it does not work out, the next life is a few seconds away.",
  },
];

export const GUIDE_LINKS = GUIDES.map(({ slug, name, text }) => ({ name, path: `/manual/${slug}/`, text }));

export function guidePages(): Page[] {
  return GUIDES.map(guidePage);
}

function guidePage({ slug, name, title, description, text, picture, chapters, farewell, isAtNight }: Guide): Page {
  const path = `/manual/${slug}/`;
  const [scene, alt] = picture;
  return {
    path,
    name,
    parents: [{ name: "Field manual", path: "/manual/" }],
    title: titled(title),
    description: described(description, "A guide to Rookmarch, the free WW2 browser FPS."),
    share: { picture: `/src/pictures/scenes/${scene}.webp`, alt, line: "From the field manual of Rookmarch" },
    subject: { about: THE_GAME },
    isAtNight: isAtNight ?? false,
    body: html`${opening(name, text, scene, alt)}
    <div class="guide">
      <nav class="trail" aria-label="Where you are"><a href="/manual/">Field manual</a> / ${name}</nav>
      ${chapters.map(([heading, chapter]) => html`<section><h2>${heading}</h2>${chapter}</section>`)}
      <section>
        <h2>Read on</h2>
        <ul class="plain">${GUIDE_LINKS.filter((other) => other.path !== path).map((other) => html`<li><a href="${other.path}">${other.name}</a></li>`)}</ul>
      </section>
    </div>
    <section class="moment"><p>${farewell}</p>${playLink()}</section>`,
  };
}
