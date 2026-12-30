import { bass, clean, crunch, lead, metal, type Player } from "./guitar.ts";
import { SEATS } from "./orchestra.ts";
import { underneath } from "./riff.ts";
import type { Note, Score } from "./score.ts";

/** Two guitarists play the same, one on each side. As nobody plays twice in the same way, it gets wide. */
function doubled(player: Player): (score: Score, bar: number, notes: readonly Note[]) => void {
  return (score, bar, notes) => {
    score.perform(player, SEATS.guitarLeft, bar, notes);
    score.perform(player, SEATS.guitarRight, bar, notes);
  };
}

const heavy = doubled(metal);
const open = doubled(crunch);
export const picking = doubled(clean);

/** A riff for both guitars, and the bass guitar below them. */
export function riff(score: Score, bar: number, notes: readonly Note[]): void {
  heavy(score, bar, notes);
  score.perform(bass, SEATS.bass, bar, underneath(notes));
}

/** Chords that ring, with more strings and less steel. */
export function strum(score: Score, bar: number, notes: readonly Note[]): void {
  open(score, bar, notes);
  score.perform(bass, SEATS.bass, bar, underneath(notes));
}

export function solo(score: Score, bar: number, notes: readonly Note[]): void {
  score.perform(lead, SEATS.lead, bar, notes);
}

/** Two lead guitars side by side. */
export function duel(score: Score, bar: number, first: readonly Note[], second: readonly Note[]): void {
  score.perform(lead, { ...SEATS.lead, pan: -0.35 }, bar, first);
  score.perform(lead, { ...SEATS.lead, pan: 0.35, gain: SEATS.lead.gain * 0.85 }, bar, second);
}
