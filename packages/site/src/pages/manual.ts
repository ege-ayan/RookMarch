import { MEDAL_LOOKS, TIER_CLASSES } from "@rookmarch/client/honours/medal-looks";
import { TITLE_LOOKS } from "@rookmarch/client/honours/title-looks";
import { STRONGHOLDS } from "@rookmarch/client/hud/stronghold-looks";
import { vehicleName } from "@rookmarch/client/hud/vehicle-names";
import { EVERY_VEHICLE, vehicleOutline } from "@rookmarch/client/icons/vehicle-outlines";
import { MEANS_OUTLINES } from "@rookmarch/client/icons/weapon-outlines";
import { DIFFICULTY_NAMES } from "@rookmarch/client/room/plan-names";
import { DROPPED_SECONDS } from "@rookmarch/shared/combat/dropped-weapons";
import { MEDALS, TITLES } from "@rookmarch/shared/honours";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import {
  Difficulty,
  MATCH_MINUTES,
  USUAL_FOOTBALL_LENGTH,
  USUAL_LENGTH,
  WINNING_POINTS,
} from "@rookmarch/shared/room-plan";
import { TEAM_SIZE, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { WRECK_POINTS } from "@rookmarch/shared/standings";
import { STRONGHOLD_POINTS } from "@rookmarch/shared/strongholds";
import { MENDING_TICKS, TankFault } from "@rookmarch/shared/vehicles/tank-faults";
import { CAPTURE_POINTS, ZONE_POINT_TICKS } from "@rookmarch/shared/zones";

import { scene } from "../addresses.ts";
import { titled } from "../discovery/search-texts.ts";
import { answersTo } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import { opening, photo, playLink, table } from "../pieces.ts";
import { icon } from "../signs.ts";
import { GUIDE_LINKS } from "./guides.ts";

const KEYS: readonly (readonly [keys: string, onFoot: string, tank: string, aircraft: string])[] = [
  ["W A S D", "Walk, climb a ladder", "Drive and turn", "Throttle, roll"],
  ["Mouse", "Aim", "Turn the turret", "Fly there"],
  ["Left button", "Fire", "Fire", "Fire the guns"],
  ["Right button", "Look down the sights", "Look through the gun sight", "-"],
  ["Shift", "Sprint", "-", "-"],
  ["Space", "Jump, climb over a wall", "-", "Drop a bomb"],
  ["Shift and Space", "Climb up whatever is in front of you", "-", "-"],
  ["Q and E", "Lean around a corner", "-", "-"],
  ["C", "Crouch, or dive while you swim", "-", "-"],
  ["Z", "Lie down, and get up again", "-", "-"],
  ["F", "Get in, take a gun, swap weapons, help up, open a store", "Get out. Hold it to blow the tank up", "Bail out"],
  ["R", "Reload", "Reload", "Reload the guns"],
  ["V", "Strike with the blade", "-", "Into the cockpit and out again"],
  ["G", "Your utility: throw it, set it down, build or repair", "-", "-"],
  ["1, 2 and 3", "Main weapon, second weapon, blade", "Change seat with 1 and 2", "-"],
  ["L", "Your torch, at night", "The headlamps, at night", "The landing light, at night"],
  ["M", "The whole map. At your base, another choice", "The whole map", "The whole map"],
  ["T or middle button", "Point a place out to your team", "The same", "The same"],
  ["Tab", "Scoreboard", "Scoreboard", "Scoreboard"],
];

const FAULTS: readonly (readonly [part: string, meaning: string, fault: TankFault | null])[] = [
  ["Track", "It stands still", TankFault.tracks],
  ["Engine", "It crawls", TankFault.engine],
  ["Gun", "It cannot fire", TankFault.gun],
  ["Turret ring", "It hardly turns its turret", TankFault.turret],
  ["Crew", "It loads slowly", TankFault.crew],
  ["Ammunition", "More than half as much damage again", null],
];

const DIFFICULTY_TEXTS: Readonly<Record<Difficulty, string>> = {
  [Difficulty.recruit]: "Sees late, aims late, misses. For a first evening, or for trying out a tank in peace.",
  [Difficulty.regular]: "Shoots back and hits now and then. This is who you meet in a quick match.",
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
  ["Can I play alone?", "Yes. Bots are always there, and fill every place that nobody else has."],
  [
    "Can I play with friends in a private room?",
    "Yes. Open a custom lobby and send them the link. Strangers only come in if the host allows it.",
  ],
  ["How many people fit into a match?", "24 in a battle, twelve on each side, and ten in tank football."],
  [
    "Can I play at night?",
    "Yes. Every battle map can be played by day or by night. The host of a room picks the time, and quick matches have both in turns.",
  ],
  ["Is there anything to unlock?", "No. Every weapon, tank and aircraft is yours from the start."],
  [
    "Which game modes are there?",
    "Three: zone capture and team deathmatch, both twelve against twelve, and tank football, five against five.",
  ],
  [
    "Are there classes?",
    "No. You fill five loadouts with whatever you like from the stores of each side, and pick one of them before every life.",
  ],
  [
    "Where do I get ammunition?",
    "From the boxes on the map, which are marked wherever you look, or from somebody who carries one. Everybody comes with a few magazines and no more.",
  ],
  [
    "Is it historically correct?",
    "The things are, more or less. What happens with them is not, and one of the maps lies in a war that never took place.",
  ],
  ["Why has my tank gone?", "You left it alone. Somebody took it, or it went home after a minute."],
  [
    "Where do I find a tank or an aircraft?",
    "In the list that opens before you go into battle. Click one, and you start in it. Only the light vehicles stand about on the maps.",
  ],
];

const CHAPTERS: readonly (readonly [id: string, name: string, text: () => Html])[] = [
  ["start", "Getting in", start],
  ["choice", "Going into battle", choice],
  ["controls", "Controls", controls],
  ["moving", "Moving", moving],
  ["shooting", "Shooting", shooting],
  ["ammunition", "Ammunition and repairs", supplies],
  ["armour", "Tank against tank", armour],
  ["map", "The map", battleMap],
  ["signs", "Who killed whom", signs],
  ["points", "Winning", points],
  ["zones", "Zone capture", zones],
  ["football", "Tank football", football],
  ["strongholds", "On the outskirts", outskirts],
  ["night", "By night", byNight],
  ["medals", "Medals and titles", honours],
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
      <div><dt>Quick match</dt><dd>Puts you into a battle for <a href="#zones">three zones</a> that is going on, or begins one. Bots take the places that nobody else has.</dd></div>
      <div><dt>Custom lobby</dt><dd>A room of your own, where you pick the game, the map, the sides, the length and every bot. This is also the way to a <a href="#points">team deathmatch</a> and to <a href="#football">tank football</a>.</dd></div>
      <div><dt>Armoury</dt><dd>Everything there is, to turn around and look into, and the place where you fill your <a href="/loadouts/">loadouts</a>.</dd></div>
      <div><dt>Room code</dt><dd>Five letters and digits from a friend. An invite link does the same without typing.</dd></div>
    </dl>
    <p>There is no account and nothing to download. After a match nothing of what you did is kept, so nobody is ahead of you.</p>`;
}

function choice(): Html {
  return html`<p>Before every life you see the map, and beside it all that your side has ready: your own feet with any of your five <a href="/loadouts/">loadouts</a>, three kinds of <a href="/vehicles/tanks/">tank</a> and up to three of <a href="/vehicles/aircraft/">aircraft</a>. Click what you want, then go into battle.</p>
    ${photo("choice", "The choice before a battle: a map of a harbour town and its bay, five loadouts, and cards with pictures of tanks and aircraft and their strengths.", "Bright bars show what each of them is good at.")}
    <ul class="advice">
      <li>There are only a few of each. When one is lost, the list says how long until the next. Shermans come back quickly, Tigers do not.</li>
      <li>Nobody is sent in before they ask for it. Study the map for as long as you like, and press the button when you are ready.</li>
      <li>A zone or a <a href="#strongholds">stronghold</a> that your side holds is a way in, too. Click on its flag on the map, and you begin right beside it, on foot. While an enemy is at the flag, that way is closed.</li>
      <li>While your side holds no more zones than the other, the two arrows on the map are a way in as well: the front, a short run from the next zone.</li>
      <li>After a death you see who it was, with what and from how far, and then the camera shows them to you.</li>
      <li>The button counts the last seconds, and then you come back when you press it. Never before.</li>
      <li>Changed your mind? Press M while you are still at your base.</li>
    </ul>`;
}

function controls(): Html {
  return html`${table(["Key", "On foot", "In a tank", "In the air"], KEYS)}
    <p>These are the keys as they come. The settings let you give every action another one, and there you also set how fast the mouse turns.</p>
    <p>Esc frees the mouse and shows the room. From there you change your loadout or your side, even in the middle of a match. Press it again to go on.</p>`;
}

function moving(): Html {
  return html`<ul class="advice">
      <li>A jump clears a metre. In front of something higher, up to a metre and a half, the same key climbs over it.</li>
      <li>Hold Shift and press Space to climb what is higher, up to a good two and a half metres. In the middle of a jump you still get hold of an edge.</li>
      <li>Q and E lean to the left and to the right. Your enemy sees half a head, and you see all of them.</li>
      <li>Z puts you on the ground. You are hard to see and to hit there, and your aim is steady, but you only crawl. Getting down and up takes half a second in which you cannot fire.</li>
      <li>Walk into a ladder to go up, and away from it to come down. Jump to let go.</li>
      <li>You can fall three metres for free. The next few cost the most, but a fall from less than twelve always leaves you alive, if only just. From twelve on, nobody gets up.</li>
      <li>Tanks can be stood on, and they take you along. Your enemy's tank too, until somebody notices.</li>
      <li>Deep water is for swimming. C takes you below the surface for ten seconds, and Space brings you out where the bank is low. Both hands are busy, so nobody fires from the water, and whoever falls into it is not hurt.</li>
      <li>Left alone for five seconds, you heal by yourself.</li>
    </ul>`;
}

function shooting(): Html {
  return html`<p>This is not a game for running and gunning. While you sprint you cannot fire, and right after it you do not hit. Stand still, and your aim comes back within about a second. The lines around your cross hairs show how far it has got.</p>
    <ul class="advice">
      <li>A head counts double. Arms and legs count three quarters.</li>
      <li>Bullets take time to arrive. Aim ahead of whoever runs, and further ahead of whatever flies.</li>
      <li>Machine guns hit hard. They are at their best when you aim from the ground, or at least crouch.</li>
      <li>Sniper rifles, machine guns and everything larger shoot through people. Two enemies in one line are one bullet's work.</li>
      <li>A ring around your cross hairs shows how long a reload still takes. It cannot be hurried, but sprinting or a blow breaks it off.</li>
      <li>Sandbags steady the hands of everybody near them, whoever has put them there. A line on the screen tells you when.</li>
      <li>Somebody right in front of you and nothing in the magazine? V, whatever you are holding.</li>
      <li>A spade needs one blow. A knife leaves next to nothing, and from behind nothing at all.</li>
      <li>Rockets, shells and bombs do not have to hit you. The large ones kill from ten metres away, so get something solid in between.</li>
      <li>How many hits each weapon takes at which distance is on <a href="/weapons/">its page</a>.</li>
    </ul>`;
}

function armour(): Html {
  return html`<p>Whoever hits a tank sees where: a picture of it opens at the edge of the screen, with the way of the shell, the splinters inside, and what they broke.</p>
    ${photo("duel", "A Pershing has destroyed a Wirbelwind at the end of a street. A picture beside it shows the shell and its splinters inside the turret, and a medal in the middle says steel duel.", "One shell, and the gun, the turret ring and the crew are gone at once.")}
    ${table(
      ["What is hit", "What it means", "Mended after"],
      FAULTS.map(([part, meaning, fault]) => [
        part,
        meaning,
        fault === null ? "Never" : `${seconds(MENDING_TICKS[fault])} s`,
      ]),
    )}
    <ul class="advice">
      <li>The crew mends everything by itself, but not the plates: only a <a href="/equipment/repair-kit/">repair kit</a> gives a tank its health back. A red sign above your health says what is broken, and for how long.</li>
      <li>Come at a plate from too flat an angle and the shell glances off. So stand at an angle yourself, and shoot at what faces you.</li>
      <li>Flak tanks are open at the top. A grenade, a bomb or a bullet from above does far more to them than from ahead.</li>
      <li>Every tank here has <a href="/vehicles/tanks/">a page</a> with a button that looks through its armour.</li>
      <li>Front plates are thick, and the engine lies behind. Both are reasons to go around.</li>
    </ul>
    ${photo("damaged", "Smoke rises from a Pershing between the houses of a town. Signs above its health say: gun jammed, turret stuck, loader hurt.", "The other end of it. Four seconds can be long.")}`;
}

function battleMap(): Html {
  return html`<p>The corner of the screen shows what is around you, and M opens all of it. Your friends are always on it, and real players among them are green, so you know who can hear you. Wherever you look, their names show you the way to them. An enemy is only there while you or one of your friends can see them, and for a moment after that. Walls and smoke hide people from the map too.</p>
    ${photo("tank-sight", "Behind the turret of a Pershing in the desert, with a small map in the corner and three other tanks around it.")}
    <p>Boxes of ammunition, light vehicles and the strongholds on the outskirts are on the map too. In the list behind Tab every real player has a tag.</p>
    <p>T or the middle mouse button points out what you are looking at. On the open map it is the place under your pointer. Everybody on your side sees it for a while, and bots who are near and have nothing better to do go and look.</p>
    <p>So looking at an enemy helps everybody on your side, even if you miss.</p>`;
}

/** What each sign at the top right of the screen means. */
const SIGNS: readonly (readonly [KillMeans, string])[] = [
  [KillMeans.headshot, "Shot in the head"],
  [KillMeans.blade, "Stabbed, or hit with a spade"],
  [KillMeans.blast, "Blown up"],
  [KillMeans.crush, "Under the tracks of a tank"],
  [KillMeans.downed, "Shot down in an aircraft"],
  [KillMeans.crash, "Flew into something"],
  [KillMeans.fall, "Fell too far"],
];

function signs(): Html {
  return html`<p>The top right of the screen tells who killed whom. Between the two names stands what did it: every weapon, tank and aircraft has a sign of its own, and so has every way to die.</p>
    ${photo("killer", "The camera shows a Messerschmitt above a town in the woods, and under it: killed by Krause, Messerschmitt, 250 kg bomb, 97 m.", "Now you know where to go next.")}
    <ul class="signs">${SIGNS.map(([means, text]) => html`<li>${icon(MEANS_OUTLINES[means])}${text}</li>`)}</ul>
    <p>And these are the tanks and aircraft:</p>
    <ul class="signs">${EVERY_VEHICLE.map((model) => html`<li>${icon(vehicleOutline(model))}${vehicleName(model)}</li>`)}</ul>`;
}

function points(): Html {
  return html`<p>The first side with ${USUAL_LENGTH.pointsToWin} points wins. After ${USUAL_LENGTH.matchMinutes} minutes it is whoever leads. In a room of your own you decide about both: from ${MATCH_MINUTES[0]} to ${MATCH_MINUTES.at(-1) ?? ""} minutes, and from ${WINNING_POINTS[0]} to ${WINNING_POINTS.at(-1) ?? ""} points.</p>
    ${table(
      ["In a team deathmatch, for", "Points"],
      [
        ["An enemy soldier", 1],
        ["An aircraft with somebody in it, beyond that", WRECK_POINTS.plane],
        ["A tank with somebody in it, beyond that", WRECK_POINTS.tank],
      ],
    )}
    <p>Then the result shows for a moment, everybody loads the next map, and it starts again. Friends stay on the same side.</p>`;
}

function zones(): Html {
  return html`<p>Three zones lie between the two sides: A, B and C. Each has a pole in the middle and a line on the ground around it. Stand inside, on foot, and your flag goes up. If theirs hangs there, it has to come down first.</p>
    ${photo("flag", "The green flag with a white star in front of a church, and the zones A, B and C at the top of the screen.", "B is ours. A and C are up for grabs.")}
    <ul class="advice">
      <li>Every zone that you hold gives your side a point every ${ZONE_POINT_TICKS / TICKS_PER_SECOND} seconds. Kills give your side nothing.</li>
      <li>With friends beside you the flag moves faster. With an enemy there it does not move at all.</li>
      <li>Nobody takes a zone from inside a tank. Get out, or bring somebody who walks.</li>
      <li>Helping to take one is worth ${CAPTURE_POINTS} points to you.</li>
      <li>Two zones win a match. Whoever runs after the third usually loses the first.</li>
    </ul>`;
}

function football(): Html {
  const { matchMinutes, pointsToWin } = USUAL_FOOTBALL_LENGTH;
  return html`<p>The ball is a giant aircraft bomb that never went off. Five tanks on each side push it about a stadium, and it has to get into the other goal before somebody loses patience with it. You get there from a custom lobby.</p>
    ${photo("football", "A Sherman pushes a striped bomb as high as itself over the grass of a stadium, next to the smoke of a shell.", "Gently. Gently!")}
    <ul class="advice">
      <li>The bar at the top shows how much the bomb has taken. Ramming it, shooting at it and squeezing it between tanks wears it out. Left alone, it calms down, and the later in the match, the more it takes.</li>
      <li>When the bar is full it goes off, and takes every tank near it along. Nobody gets a goal for that, and the next one falls from the sky.</li>
      <li>Shells do nothing to tanks here. They kick the bomb a long way, so they are your long passes, and your last hope in front of your own goal.</li>
      <li>Get behind it before you push. Whoever drives at it from the side sends it there, and own goals count.</li>
      <li>Everybody drives the medium tank of their side, with a far better engine than usual, and nobody gets out. A lost one is replaced within seconds.</li>
      <li>${pointsToWin} goals win, or whoever leads after ${matchMinutes} minutes.</li>
    </ul>`;
}

function outskirts(): Html {
  return html`<p>Every battle map has one or two places far from the fighting that help a whole side for as long as it holds them. Which ones they are differs from map to map. Stand inside, on foot, until your flag is up. Then somebody has to stay, or somebody else will come.</p>
    <dl class="terms">${Object.values(STRONGHOLDS).map(({ name, effect }) => html`<div><dt>${name}</dt><dd>${effect}.</dd></div>`)}</dl>
    <p>When the other side takes one, they have what you had. Helping to take one is worth ${STRONGHOLD_POINTS} points to you.</p>`;
}

function supplies(): Html {
  return html`<p>Everybody comes with a few magazines, and nobody with more. The numbers at the bottom of the screen are what is loaded and what is left.</p>
    <ul class="advice">
      <li>Boxes of ammunition stand about on every map and never run out. They are on the map, and marked in front of you with the way to them.</li>
      <li>Walk up to one, and your magazines and your grenades are back. It takes twelve seconds before it does that again.</li>
      <li>An <a href="/equipment/ammo-box/">ammo box</a> of your own does the same for everybody around it.</li>
      <li>Tanks, cars and fixed guns only get their health back from a <a href="/equipment/repair-kit/">repair kit</a>. Without one a broken gun stays broken.</li>
      <li>Whoever falls leaves their weapon behind for ${DROPPED_SECONDS} seconds. Stand over it and press F to swap it for yours, whichever side it is from.</li>
      <li>Your blade needs neither.</li>
    </ul>`;
}

function honours(): Html {
  return html`<p>What you have just done stands in the middle of the screen, with a sound of its own: one medal at a time, and the best of them if you earned several. There are ${MEDALS.length} medals. Most come by themselves, and some will take you an evening.</p>
    <ul class="signs medals">${MEDALS.map((medal) => {
      const { name, blurb, icon: outline, tier } = MEDAL_LOOKS[medal];
      return html`<li class="${TIER_CLASSES[tier]}">${icon(outline)}<span>${name}<small>${blurb}</small></span></li>`;
    })}</ul>
    <p>Whoever does the same thing again and again gets a title. It stands beside the name for the rest of the match, so everybody knows whom to look out for.</p>
    <ul class="signs medals">${TITLES.map((title) => {
      const { name, deed, icon: outline } = TITLE_LOOKS[title];
      return html`<li>${icon(outline)}<span>${name}<small>${deed}</small></span></li>`;
    })}</ul>
    <p>Neither is worth any points, and both are gone with the match.</p>`;
}

function walls(): Html {
  return html`<p>Everything but the bedrock is made of blocks, and explosions break them. What has nothing to stand on comes down.</p>
    ${table(
      ["With this", "you get through"],
      [
        ["Grenade", "Hedges, doors, planks, tiles"],
        ["Rocket", "A brick or stone wall, sandbags, and whoever leans on them"],
        ["Tank shell", "The same with a larger hole, and thin concrete"],
        ["Bomb", "Half a house, and everybody in it"],
        ["The tank itself", "Houses, walls, trees and sandbags, but not concrete, steel or earth"],
      ],
    )}
    <p>So a wall is where you hide until somebody brings a rocket, or simply does not brake. The other way round, there is always one more door than you see.</p>
    ${photo("stalingrad-hall", "Two Soviet soldiers run through a factory hall that has lost its roof.")}`;
}

function byNight(): Html {
  return html`<p>Every battle can be fought by moonlight, with the same maps, weapons and rules. It is dark, so take a light. Quick matches have days and nights in turns. In your own room you decide: day, night, or one after the other.</p>
    ${photo("berlin-night", "A Soviet tank drives towards a gate with columns with its lamps on, under a sky that glows red.", "With your lamps on you see the road, and everybody sees you.")}
    <ul class="advice">
      <li>The towns are blacked out: no lamp burns in any street. L lights your torch, the headlamps of your tank or the landing light of your aircraft.</li>
      <li>A light gives you away. Without one, enemies notice you from less than half as far as by day. With one, from further away than by day.</li>
      <li>Every shot gives you away: the flash lights up the wall behind you.</li>
      <li>Now and then a star shell goes up over a place that is fought for. When one burns above you, get out of the street.</li>
    </ul>`;
}

function rooms(): Html {
  return html`<p>Whoever opens a custom lobby is its host. The host picks the game, the map and the time of day, how long a match lasts and how many points win it, adds bots, turns friendly fire on or off, and starts the match when everybody is there. Send your friends the link: it takes them straight in.</p>
    ${photo("lobby", "The lobby of a room: twelve places on each side, and a soldier with five loadouts to choose from in the middle.", "Every place in a room can be somebody, a bot, or empty.")}
    <ul class="advice">
      <li>Everybody chooses one of their loadouts, and changes sides while there is a place.</li>
      <li>Each bot has a loadout and a difficulty of its own. Two against twelve? Go ahead.</li>
      <li>Tick "Strangers may join", and quick matches send people to you once the match runs.</li>
      <li>When the host leaves, the next one takes over.</li>
    </ul>`;
}

function bots(): Html {
  return html`<p>Bots play by your rules: they see what you could see, and their weapons do what yours do. They drive tanks and ride along in them, man the guns that stand about, fly, bomb and fight each other in the air. If you are in their team, they leave the fighter and the heavy tank to you. In a quick match they fill both sides up to ${TEAM_SIZE}.</p>
    ${photo("winter-sky", "A Messerschmitt above the snowy roofs of a city on a frozen river.", "Everybody else down there is a bot.")}
    <dl class="terms">${Object.values(Difficulty).map(
      (difficulty) => html`<div><dt>${DIFFICULTY_NAMES[difficulty]}</dt><dd>${DIFFICULTY_TEXTS[difficulty]}</dd></div>`,
    )}</dl>`;
}

function screen(): Html {
  return html`<ul class="advice">
      <li>The game draws 720 lines and makes them larger. That is how it is meant to look. On a slow computer choose 360 in the settings and switch the shadows off, on a large screen choose 1080.</li>
      <li>A corner of the screen shows frames a second and your ping. Switch either of them off if it makes you nervous.</li>
      <li>Alt and Enter fill the whole screen.</li>
      <li>There is no music, as you will want to hear where the shots come from. Wear headphones: a tank is heard long before it is seen.</li>
      <li>A recent Chrome, Edge, Firefox or Safari will do. Use a mouse: a touchpad works, but not for long.</li>
    </ul>`;
}

function guides(): Html {
  return html`<dl class="terms">${GUIDE_LINKS.map(({ name, path, text }) => html`<div><dt><a href="${path}">${name}</a></dt><dd>${text}</dd></div>`)}</dl>`;
}

function seconds(ticks: number): number {
  return Math.round(ticks / TICKS_PER_SECOND);
}

function questions(): Html {
  return html`<dl class="terms">${ANSWERS.map(([question, answer]) => html`<div><dt>${question}</dt><dd>${answer}</dd></div>`)}</dl>`;
}
