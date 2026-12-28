import type { Position } from "@rookmarch/shared/movement/collision";
import type { Puddle } from "@rookmarch/shared/night/night-state";
import { PUDDLE_METRES, PuddleKind } from "@rookmarch/shared/night/puddles";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

const LASTS_TICKS: Readonly<Record<PuddleKind, number>> = {
  [PuddleKind.bile]: TICKS_PER_SECOND * 8,
  [PuddleKind.fire]: TICKS_PER_SECOND * 7,
  [PuddleKind.frost]: TICKS_PER_SECOND * 9,
  [PuddleKind.blaze]: TICKS_PER_SECOND * 9,
};
/** Up or down, as nobody upstairs stands in it. */
const HEIGHT_METRES = 1.2;
/** No more of them are there at the same time. The oldest goes first. */
export const MOST_PUDDLES = 16;

/** `culpritId` is whoever is paid for what happens to the dead in it, or null. */
type Laid = Puddle & { culpritId: number | null };

/** What burns, freezes or stinks on the ground. */
export class Puddles {
  #all: readonly Laid[] = [];
  /** Those that are still in the air. */
  #falling: { laid: Omit<Laid, "until">; at: number }[] = [];

  get all(): readonly Puddle[] {
    return this.#all.map(({ kind, place, until }) => ({ kind, place, until }));
  }

  lay(kind: PuddleKind, place: Position, tick: number, culpritId: number | null = null): void {
    const until = tick + LASTS_TICKS[kind];
    this.#all = [...this.#all, { kind, place, until, culpritId }].slice(-MOST_PUDDLES);
  }

  layLater(kind: PuddleKind, place: Position, at: number): void {
    this.#falling.push({ laid: { kind, place, culpritId: null }, at });
  }

  /** True when one has come or gone. */
  step(tick: number): boolean {
    const due = this.#falling.filter(({ at }) => at <= tick);
    this.#falling = this.#falling.filter(({ at }) => at > tick);
    for (const { laid } of due) {
      this.lay(laid.kind, laid.place, tick);
    }
    const left = this.#all.filter(({ until }) => until > tick);
    const hasDried = left.length < this.#all.length;
    this.#all = hasDried ? left : this.#all;
    return hasDried || due.length > 0;
  }

  /** What somebody at a place stands in, the last that was laid there. */
  at([x, y, z]: Position): Laid | null {
    return (
      this.#all.findLast(({ kind, place }) => {
        const metres = Math.hypot(place[0] - x, place[2] - z);
        return metres < PUDDLE_METRES[kind] && Math.abs(place[1] - y) < HEIGHT_METRES;
      }) ?? null
    );
  }
}
