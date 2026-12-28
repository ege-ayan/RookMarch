import { Boon } from "@rookmarch/shared/night/boons";
import { clockAt, Twist } from "@rookmarch/shared/night/waves";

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

/** What a wave is called that is unlike all others, and what is different. Null for any other. */
export const TWIST_NAMES: Readonly<Record<Twist, { name: string; effect: string } | null>> = {
  [Twist.none]: null,
  [Twist.stampede]: { name: "Stampede", effect: "All of them run" },
  [Twist.fog]: { name: "Fog", effect: "You will hear them first" },
  [Twist.crawl]: { name: "Knee-high", effect: "Look down" },
  [Twist.iron]: { name: "Iron hats", effect: "Do not aim for the head" },
  [Twist.powder]: { name: "Special delivery", effect: "Each of them carries a satchel" },
  [Twist.blackout]: { name: "Lights out", effect: "Something moves in the dark" },
};

/** The time on the church clock in a wave. */
export function clockText(wave: number): string {
  const { hours, minutes } = clockAt(wave);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
