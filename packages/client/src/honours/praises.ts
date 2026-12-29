import type { Medal, Title } from "@rookmarch/shared/honours";

import { Flourish, Tier } from "./fanfares.ts";
import { MEDAL_LOOKS } from "./medal-looks.ts";

/** What the player is praised with: a medal, or what they are known for from now on. */
export type Praise = { medal: Medal } | { title: Title };

/** For how long each of them is seen, in milliseconds. */
export const PRAISE_MS = 2200;
/** Whatever has waited longer than this is old news. */
const PATIENCE_MS = 5000;

/** Lets the player see one praise at a time, the rarest first. */
export class Praises {
  #waiting: { praise: Praise; since: number }[] = [];
  #isShownUntil = 0;

  /** For everything that one deed has earned, which is praised once. */
  add(praises: readonly Praise[], now: number): void {
    const best = rarest(praises);
    if (best !== undefined) {
      this.#waiting.push({ praise: best, since: now });
    }
  }

  /** The one to be shown from now on, if it is time for another. */
  next(now: number): Praise | null {
    this.#waiting = this.#waiting.filter(({ since }) => now - since < PATIENCE_MS);
    const best = now < this.#isShownUntil ? undefined : rarest(this.#waiting.map(({ praise }) => praise));
    if (best === undefined) {
      return null;
    }
    this.#waiting = this.#waiting.filter(({ praise }) => praise !== best);
    this.#isShownUntil = now + PRAISE_MS;
    return best;
  }

  forget(): void {
    this.#waiting = [];
    this.#isShownUntil = 0;
  }
}

export function weightOf(praise: Praise): { tier: Tier; flourish: Flourish } {
  return "medal" in praise ? MEDAL_LOOKS[praise.medal] : { tier: Tier.legend, flourish: Flourish.drums };
}

/** The first of the rarest. */
function rarest(praises: readonly Praise[]): Praise | undefined {
  return praises.toSorted((one, other) => weightOf(other).tier - weightOf(one).tier)[0];
}
