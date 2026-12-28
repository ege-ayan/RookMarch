import { Medal } from "@rookmarch/shared/honours";

import {
  BOOT,
  BROKEN_WALL,
  CROWN,
  chevrons,
  DUCK,
  DUEL,
  EYE,
  FIGHTER,
  FLAG,
  FLAME,
  HEART,
  KEY,
  PARACHUTE,
  PISTOL,
  RETURN,
  SCOPE,
  SKEWER,
  SPADE,
  STAR,
  TANK,
  TOMBSTONE,
} from "../icons/medal-icons.ts";
import type { Outline } from "../icons/outline.ts";
import {
  BLOW,
  BOMB,
  BULLET,
  CRASH,
  DAGGER,
  DEMOLITION,
  DROP,
  EXPLOSION,
  FALLING_AIRCRAFT,
  OPEN_DOOR,
  SKULL,
  TRACK_OVER,
} from "../icons/pixel-icons.ts";
import { Flourish, Tier } from "./fanfares.ts";

/** How a medal is called, what it is for, and what it looks and sounds like. */
export type MedalLook = { name: string; blurb: string; icon: Outline; tier: Tier; flourish: Flourish };

export const MEDAL_LOOKS: Readonly<Record<Medal, MedalLook>> = {
  [Medal.doubleKill]: look("Double kill", "Two in a row", chevrons(2), Tier.bronze, Flourish.none),
  [Medal.tripleKill]: look("Triple kill", "Three in a row", chevrons(3), Tier.silver, Flourish.none),
  [Medal.quadKill]: look("Quad kill", "Four in a row", chevrons(4), Tier.gold, Flourish.drums),
  [Medal.pentaKill]: look("Penta kill", "Five in a row", chevrons(5), Tier.legend, Flourish.drums),
  [Medal.massacre]: look("Massacre", "Somebody stop them", SKULL, Tier.legend, Flourish.boom),
  [Medal.rampage]: look("Rampage", "5 kills in one life", FLAME, Tier.silver, Flourish.drums),
  [Medal.unstoppable]: look("Unstoppable", "10 kills in one life", FLAME, Tier.gold, Flourish.drums),
  [Medal.oneManArmy]: look("One man army", "15 kills in one life", STAR, Tier.legend, Flourish.drums),
  [Medal.legend]: look("Living legend", "20 kills in one life", CROWN, Tier.legend, Flourish.boom),
  [Medal.firstBlood]: look("First blood", "The first kill of the match", DROP, Tier.silver, Flourish.steel),
  [Medal.headshot]: look("Head shot", "Right between the eyes", SKULL, Tier.bronze, Flourish.none),
  [Medal.longShot]: look("Long shot", "From far away", SCOPE, Tier.silver, Flourish.none),
  [Medal.eagleEye]: look("Eagle eye", "From very far away", SCOPE, Tier.gold, Flourish.steel),
  [Medal.twoForOne]: look("Two for one", "One bullet, two graves", SKEWER, Tier.gold, Flourish.steel),
  [Medal.shishKebab]: look("Shish kebab", "One bullet through three", SKEWER, Tier.legend, Flourish.steel),
  [Medal.noScope]: look("No scope", "Who needs a telescope?", EYE, Tier.gold, Flourish.none),
  [Medal.gravedigger]: look("Gravedigger", "Dug in with a spade", SPADE, Tier.silver, Flourish.thud),
  [Medal.cutthroat]: look("Cutthroat", "Close work with a knife", DAGGER, Tier.silver, Flourish.steel),
  [Medal.backstab]: look("Backstab", "They never saw it coming", DAGGER, Tier.gold, Flourish.steel),
  [Medal.lightsOut]: look("Lights out", "Goodnight from the butt of a gun", BLOW, Tier.silver, Flourish.thud),
  [Medal.overkill]: look("Overkill", "All that for one soldier", EXPLOSION, Tier.silver, Flourish.boom),
  [Medal.fireInTheHole]: look("Fire in the hole", "Three or more in one blast", DEMOLITION, Tier.gold, Flourish.boom),
  [Medal.tankHunter]: look("Tank hunter", "Destroyed a tank on foot", TANK, Tier.gold, Flourish.clang),
  [Medal.tankDuel]: look("Steel duel", "Won tank against tank", DUEL, Tier.silver, Flourish.clang),
  [Medal.tankBuster]: look("Tank buster", "Opened a tank from the air", TANK, Tier.gold, Flourish.whistle),
  [Medal.cookOff]: look("Cook-off", "Right into the ammunition", FLAME, Tier.gold, Flourish.boom),
  [Medal.dogfight]: look("Dogfight", "Won in the air", FIGHTER, Tier.silver, Flourish.whistle),
  [Medal.flakMaster]: look(
    "Closed airspace",
    "Shot down with a flak gun",
    FALLING_AIRCRAFT,
    Tier.silver,
    Flourish.whistle,
  ),
  [Medal.duckHunt]: look("Duck hunt", "Brought down an aircraft with a small gun", DUCK, Tier.legend, Flourish.quack),
  [Medal.skeetShooting]: look(
    "Skeet shooting",
    "A shell for an aircraft",
    FALLING_AIRCRAFT,
    Tier.legend,
    Flourish.whistle,
  ),
  [Medal.deathFromAbove]: look("Death from above", "Delivered by air mail", BOMB, Tier.silver, Flourish.whistle),
  [Medal.roadkill]: look("Roadkill", "Should have looked both ways", TRACK_OVER, Tier.silver, Flourish.thud),
  [Medal.kamikaze]: look("Return to sender", "One aircraft, no way back", CRASH, Tier.gold, Flourish.whistle),
  [Medal.clayPigeon]: look("Clay pigeon", "Still under their parachute", PARACHUTE, Tier.gold, Flourish.whistle),
  [Medal.payback]: look("Payback", "They had it coming", RETURN, Tier.bronze, Flourish.none),
  [Medal.closeCall]: look("Close call", "Won with hardly any health left", HEART, Tier.silver, Flourish.none),
  [Medal.fromTheGrave]: look("From the grave", "Dead, but not done", TOMBSTONE, Tier.gold, Flourish.bell),
  [Medal.buzzkill]: look("Buzzkill", "Ended a rampage", CROWN, Tier.silver, Flourish.none),
  [Medal.lastRound]: look("Last round", "Made it count", BULLET, Tier.silver, Flourish.none),
  [Medal.knockKnock]: look("Knock knock", "Got the gunner in the hatch", OPEN_DOOR, Tier.silver, Flourish.clang),
  [Medal.grandTheftPanzer]: look("Grand theft panzer", "In a tank of the enemy", KEY, Tier.gold, Flourish.clang),
  [Medal.comeback]: look("Comeback", "After dying again and again", RETURN, Tier.bronze, Flourish.none),
  [Medal.gunslinger]: look("Gunslinger", "With a pistol", PISTOL, Tier.silver, Flourish.none),
  [Medal.evictionNotice]: look("Eviction notice", "Cleared out of the zone", BOOT, Tier.bronze, Flourish.none),
  [Medal.zoneTaken]: look("Flag up", "Took a zone", FLAG, Tier.bronze, Flourish.drums),
  [Medal.bulldozer]: look("Bulldozer", "Doors are for others", BROKEN_WALL, Tier.silver, Flourish.boom),
};

/** For the class of whatever takes the colour of a tier. */
export const TIER_CLASSES: Readonly<Record<Tier, string>> = {
  [Tier.bronze]: "bronze",
  [Tier.silver]: "silver",
  [Tier.gold]: "gold",
  [Tier.legend]: "legend",
};

/** With more than this, the tags of one deed would reach down to where the player aims. */
const MOST_AT_ONCE = 4;

/** The medals worth showing for one deed, in the order in which they came. */
export function rarest(medals: readonly Medal[]): Medal[] {
  const best = medals.toSorted((one, other) => MEDAL_LOOKS[other].tier - MEDAL_LOOKS[one].tier).slice(0, MOST_AT_ONCE);
  return medals.filter((medal) => best.includes(medal));
}

function look(name: string, blurb: string, icon: Outline, tier: Tier, flourish: Flourish): MedalLook {
  return { name, blurb, icon, tier, flourish };
}
