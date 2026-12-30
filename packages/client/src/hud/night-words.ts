import { Boon } from "@rookmarch/shared/night/boons";
import { Omen } from "@rookmarch/shared/night/omens";
import { clockAt } from "@rookmarch/shared/night/waves";

/** What each gift of the dead is called, and what it does. */
export const BOON_NAMES: Readonly<Record<Boon, { name: string; effect: string }>> = {
  [Boon.fullLoad]: { name: "Full load", effect: "Ammunition for everybody" },
  [Boon.sureShot]: { name: "Sure shot", effect: "Every hit kills" },
  [Boon.doublePay]: { name: "Double pay", effect: "Twice the points" },
  [Boon.quiet]: { name: "Quiet, please", effect: "They all lie down again" },
  [Boon.goodAsNew]: { name: "Good as new", effect: "Every wall stands again" },
  [Boon.ironSkin]: { name: "Iron skin", effect: "Nothing can hurt you" },
  [Boon.coldSnap]: { name: "Cold snap", effect: "The dead stand still" },
  [Boon.payday]: { name: "Payday", effect: "Points for everybody" },
};

/** Something that is said in large letters. */
export type Herald = { title: string; text: string | null };

/** What each wave is called, and what the hotel would like its guests to know. */
const WAVES: readonly Herald[] = [
  { title: "Wake-Up Call", text: "Somebody has ordered it for everybody" },
  { title: "Lights Out", text: "We apologise for the wiring" },
  { title: "The Concierge", text: "He will be right behind you" },
  { title: "Room Service", text: "They have let themselves in" },
  { title: "Do Not Disturb", text: "Some guests only move while nobody looks" },
  { title: "The Soprano", text: "Please keep your voices down" },
  { title: "Kitchen Fire", text: "The chef recommends to run" },
  { title: "Checking Out", text: "It is almost morning" },
  { title: "The Foreman", text: "Nobody goes home before the shift is over" },
  { title: "Familiar Faces", text: "Not everybody who calls for help is a friend" },
  { title: "Full House", text: "All rooms are taken" },
  { title: "The Field Marshal", text: "One last hand" },
];

export function waveHerald(wave: number): Herald {
  return WAVES[wave - 1] ?? { title: `Wave ${wave}`, text: null };
}

/** What is said when the night does something to everybody. Null for what speaks for itself. */
export const OMEN_HERALDS: Readonly<Record<Omen, Herald | null>> = {
  [Omen.none]: null,
  [Omen.darkness]: null,
  [Omen.falseDawn]: { title: "Dawn", text: "You held out until the sun rose" },
  [Omen.highNote]: { title: "The high note", text: "Now! Aim for her throat" },
  [Omen.spades]: { title: "Spades", text: "They dig themselves out around you" },
  [Omen.clubs]: { title: "Clubs", text: "Jump when his fists come down" },
  [Omen.hearts]: { title: "Hearts", text: "He heals. Hit him with all that you have" },
  [Omen.diamonds]: { title: "Diamonds", text: "Nothing gets through from the front" },
};
export const FUSE_HERALD: Herald = { title: "The fuse has blown", text: "Start the generator in the cellar" };
export const ENCORE_HERALD: Herald = { title: "Not yet", text: "It is half past three" };

/** The time on the hotel clock in a wave. */
export function clockText(wave: number): string {
  const { hours, minutes } = clockAt(wave);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
/** What the clock shows when the sun rises, and when it only seems to. */
export const DAWN_TIME = "06:00";
