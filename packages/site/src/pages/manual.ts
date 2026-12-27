import { DIFFICULTY_NAMES } from "@rookmarch/client/room/plan-names";
import { Difficulty } from "@rookmarch/shared/room-plan";
import { TEAM_SIZE } from "@rookmarch/shared/rules";
import { POINTS_TO_WIN, WRECK_POINTS } from "@rookmarch/shared/standings";

import { scene } from "../addresses.ts";
import { titled } from "../discovery/search-texts.ts";
import { answersTo } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import { opening, photo, playLink, table } from "../pieces.ts";
import { GUIDE_LINKS } from "./guides.ts";

const KEYS: readonly (readonly [keys: string, onFoot: string, tank: string, aircraft: string])[] = [
  ["W A S D", "Walk, climb a ladder", "Drive and turn", "Throttle, look aside"],
  ["Mouse", "Aim", "Turn the turret", "Fly there"],
  ["Left button", "Fire", "Fire", "Fire the guns"],
  ["Right button", "Look down the sights", "Look through the gun sight", "-"],
  ["Shift", "Sprint", "-", "-"],
  ["Space", "Jump, climb over a wall", "-", "Drop a bomb"],
  ["C", "Crouch", "-", "-"],
  ["E", "Get in, take a gun, help up, open a store", "Get out. Hold it to blow the tank up", "Bail out"],
  ["R", "Reload", "Reload", "-"],
  ["G", "Hold a grenade, let go to throw", "-", "-"],
  ["F", "Put up sandbags, as Support", "-", "-"],
  ["1 and 2", "Change weapon", "Change seat", "-"],
  ["Tab", "Scoreboard", "Scoreboard", "Scoreboard"],
];

const DIFFICULTY_TEXTS: Readonly<Record<Difficulty, string>> = {
  [Difficulty.recruit]: "Sees late, aims late, misses. For a first evening, or for trying out a tank in peace.",
  [Difficulty.regular]: "Shoots back and hits now and then. This is who you meet in quick play.",
  [Difficulty.veteran]: "Quick, steady, and throws a grenade after whoever hides.",
  [Difficulty.ace]: "Is waiting for you already. You were asked whether you were sure.",
};

/** Plain text, as search engines are given the same. */
const ANSWERS: readonly (readonly [question: string, answer: string])[] = [
  ["What does it cost?", "Nothing. Rookmarch is free, and there is nothing to buy in it either."],
  [
    "Do I have to download or install anything?",
    "No. It runs in the browser. Open play.rookmarch.party, type a name, and you are in.",
  ],
  ["Do I need an account?", "No. A name is enough, and you can take another one next time."],
  [
    "Which computers can run it?",
    "Any with a recent Chrome, Edge, Firefox or Safari, a keyboard and a mouse. That includes Macs, Linux and most Chromebooks. On a slow one, choose 360 lines in the settings.",
  ],
  ["Can I play on a phone?", "No. It needs a keyboard and a mouse."],
  ["Can I play alone?", "Yes. Bots are always there, and one person can take the Night Shift."],
  [
    "Can I play with friends in a private room?",
    "Yes. Create a room and send them the link. Strangers only come in if the host allows it.",
  ],
  ["How many people fit into a match?", "24 in a battle, twelve on each side. The Night Shift is for one to four."],
  ["Is there anything to unlock?", "No. Every weapon, tank and aircraft is yours from the start."],
  [
    "Does it have zombies?",
    "Yes, in the Night Shift: ten waves, nine kinds of dead, and doors, guns and rations to buy.",
  ],
  [
    "Is it historically correct?",
    "The things are, more or less. What happens with them is not, and one of the maps lies in a war that never took place.",
  ],
  ["Why has my tank gone?", "You left it alone. Somebody took it, or it went home after a minute."],
];

const CHAPTERS: readonly (readonly [id: string, name: string, text: () => Html])[] = [
  ["start", "Getting in", start],
  ["controls", "Controls", controls],
  ["moving", "Moving", moving],
  ["shooting", "Shooting", shooting],
  ["points", "Winning", points],
  ["walls", "Breaking things", walls],
  ["rooms", "Your own room", rooms],
  ["bots", "Bots", bots],
  ["screen", "Picture and speed", screen],
  ["guides", "How to", guides],
  ["questions", "Questions", questions],
];

export function manualPage(): Page {
  return {
    path: "/manual/",
    name: "Field manual",
    parents: [],
    title: titled("How to play: controls, rooms, bots and rules"),
    description:
      "Controls on foot, in a tank and in the air, how points are won, private rooms, bots, and answers to common questions about the free WW2 browser FPS.",
    share: {
      picture: scene("drop"),
      alt: "Allied parachutists come down over a village church.",
      line: "Everything there is to know",
    },
    subject: answersTo(ANSWERS),
    body: html`${opening(
      "Field manual",
      "You can play without having read a word of this. You will only die more often.",
      "drop",
      "Allied parachutists come down over a village church.",
    )}
    <div class="manual">
      <nav aria-label="Chapters"><ol>${CHAPTERS.map(([id, name]) => html`<li><a href="#${id}">${name}</a></li>`)}</ol></nav>
      <div>${CHAPTERS.map(([id, name, text]) => html`<section id="${id}"><h2>${name}</h2>${text()}</section>`)}</div>
    </div>
    <section class="moment"><p>That is all. The rest you learn on the way to the square.</p>${playLink()}</section>`,
  };
}

function start(): Html {
  return html`<p>Open the game, type a name, and choose how you want to get in.</p>
    <dl class="terms">
      <div><dt>Quick play</dt><dd>Puts you into a battle that is going on, or begins one. Bots take the places that nobody else has.</dd></div>
      <div><dt>Night Shift</dt><dd>The same for the night: up to four people against <a href="/night-shift/">the dead</a>.</dd></div>
      <div><dt>Create a room</dt><dd>A lobby of your own, where you pick the map, the sides and every bot.</dd></div>
      <div><dt>Room code</dt><dd>Five letters and digits from a friend. An invite link does the same without typing.</dd></div>
    </dl>
    <p>There is no account and nothing to download. After a match nothing is kept, so nobody is ahead of you.</p>`;
}

function controls(): Html {
  return html`${table(["Key", "On foot", "In a tank", "In the air"], KEYS)}
    <p>Esc frees the mouse and shows the room. From there you change your class or your side, even in the middle of a match.</p>`;
}

function moving(): Html {
  return html`<ul class="advice">
      <li>A jump clears a metre. In front of something higher, up to a metre and a half, the same key climbs over it.</li>
      <li>Walk into a ladder to go up, and away from it to come down. Jump to let go.</li>
      <li>You can fall three metres for free. Six cost you half your health, and nine all of it.</li>
      <li>Tanks can be stood on, and they take you along. Your enemy's tank too, until somebody notices.</li>
      <li>Left alone for five seconds, you heal by yourself.</li>
    </ul>`;
}

function shooting(): Html {
  return html`<p>This is not a game for running and gunning. While you sprint you cannot fire, and right after it you do not hit. Stand still, and your aim comes back within about a second. The lines around your cross hairs show how far it has got.</p>
    <ul class="advice">
      <li>A head counts double. Arms and legs count three quarters.</li>
      <li>Bullets take time to arrive. Aim ahead of whoever runs, and further ahead of whatever flies.</li>
      <li>Machine guns are steady only when you crouch and aim.</li>
      <li>How many hits each weapon takes at which distance is on <a href="/weapons/">its page</a>.</li>
    </ul>`;
}

function points(): Html {
  return html`<p>The first side with ${POINTS_TO_WIN} points wins. After fifteen minutes it is whoever leads.</p>
    ${table(
      ["For", "Points"],
      [
        ["An enemy soldier", 1],
        ["An aircraft", WRECK_POINTS.plane],
        ["A tank", WRECK_POINTS.tank],
      ],
    )}
    <p>Then the result shows for a moment, everybody loads the next map, and it starts again. Friends stay on the same side.</p>`;
}

function walls(): Html {
  return html`<p>Everything but the bedrock is made of blocks, and explosions break them. What has nothing to stand on comes down.</p>
    ${table(
      ["With this", "you get through"],
      [
        ["Grenade", "Hedges, doors, planks, tiles"],
        ["Rocket", "A brick or stone wall, sandbags"],
        ["Tank shell", "The same, and more of it"],
        ["Bomb", "Concrete, and whoever was under it"],
      ],
    )}
    <p>So a wall is where you hide until somebody brings a rocket. The other way round, there is always one more door than you see.</p>
    ${photo("aurore-fields", "A Sherman and two riflemen cross a ploughed field towards a village.")}`;
}

function rooms(): Html {
  return html`<p>Whoever creates a room is its host. The host picks the game and the map, adds bots, turns friendly fire on or off, and starts the match when everybody is there. Send your friends the link: it takes them straight in.</p>
    ${photo("lobby", "The lobby of a room: twelve places on each side, bots with their class and difficulty, and the player's soldier in the middle.", "Every place in a room can be somebody, a bot, or empty.")}
    <ul class="advice">
      <li>Everybody chooses their own class, and changes sides while there is a place.</li>
      <li>Each bot has a class and a difficulty of its own. Two against twelve? Go ahead.</li>
      <li>Tick "Strangers may join", and quick play sends people to you once the match runs.</li>
      <li>When the host leaves, the next one takes over.</li>
    </ul>`;
}

function bots(): Html {
  return html`<p>Bots play by your rules: they see what you could see, and their weapons do what yours do. They drive tanks and man guns, and leave the flying to you. In quick play they fill both sides up to ${TEAM_SIZE}.</p>
    <dl class="terms">${Object.values(Difficulty).map(
      (difficulty) => html`<div><dt>${DIFFICULTY_NAMES[difficulty]}</dt><dd>${DIFFICULTY_TEXTS[difficulty]}</dd></div>`,
    )}</dl>`;
}

function screen(): Html {
  return html`<ul class="advice">
      <li>The game draws 540 lines and makes them larger. That is how it is meant to look. On a slow computer choose 360 in the settings, on a fast one 720.</li>
      <li>A corner of the screen shows frames a second and your ping. Switch either of them off if it makes you nervous.</li>
      <li>Alt and Enter fill the whole screen.</li>
      <li>A recent Chrome, Edge, Firefox or Safari will do. Use a mouse: a touchpad works, but not for long.</li>
    </ul>`;
}

function guides(): Html {
  return html`<dl class="terms">${GUIDE_LINKS.map(({ name, path, text }) => html`<div><dt><a href="${path}">${name}</a></dt><dd>${text}</dd></div>`)}</dl>`;
}

function questions(): Html {
  return html`<dl class="terms">${ANSWERS.map(([question, answer]) => html`<div><dt>${question}</dt><dd>${answer}</dd></div>`)}</dl>`;
}
