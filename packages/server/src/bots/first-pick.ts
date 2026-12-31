import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Fighter } from "../match/fighter.ts";

/** Nobody waits longer than this for people who do not make up their minds, or who have left their computer. */
const MOST_TICKS = TICKS_PER_SECOND * 60;

/** As a match begins, people choose what to come in before bots get any of it. */
export class FirstPick {
  #until: number | null = null;
  #isOver = false;

  /** Whether everybody has chosen who was asked at the start. Whoever comes later finds what bots have left. */
  isOver(tick: number, fighters: readonly Fighter[]): boolean {
    this.#until ??= tick + MOST_TICKS;
    this.#isOver ||= tick >= this.#until || !fighters.some((one) => one.getsToChoose && one.isChoosing);
    return this.#isOver;
  }
}
