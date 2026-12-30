import { Omen } from "@rookmarch/shared/night/omens";

type Shown = { kind: Omen; until: number };

const NOTHING: Shown = { kind: Omen.none, until: 0 };
const FUSE: Shown = { kind: Omen.darkness, until: 0 };

/** What the night does to everybody at once. What passes comes before what lasts. */
export class Omens {
  #passing: Shown | null = null;
  #isFuseBlown = false;

  get now(): Shown {
    return this.#passing ?? (this.#isFuseBlown ? FUSE : NOTHING);
  }

  show(kind: Omen, until: number): void {
    this.#passing = { kind, until };
  }

  /** All lights go out until somebody does something about it. */
  blowFuse(): void {
    this.#isFuseBlown = true;
  }

  get isFuseBlown(): boolean {
    return this.#isFuseBlown;
  }

  /** The lights are on again. */
  mendFuse(): void {
    this.#isFuseBlown = false;
  }

  clear(): void {
    this.#passing = null;
    this.#isFuseBlown = false;
  }

  /** True when something has passed. */
  step(tick: number): boolean {
    const isOver = this.#passing !== null && this.#passing.until <= tick;
    this.#passing = isOver ? null : this.#passing;
    return isOver;
  }
}
