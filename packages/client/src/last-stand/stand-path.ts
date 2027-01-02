import type { StandState } from "@rookmarch/shared/last-stand/stand-state";

/** The positions of a stand in the order in which people held them. Each push is for another one. */
export class StandPath {
  readonly #positions = new Map<number, number>();

  /** The numbers of the positions, as far as the player was there. The last one is that of now. */
  get positions(): number[] {
    return Array.from(this.#positions.values());
  }

  note({ push, position }: Pick<StandState, "push" | "position">): void {
    if (Array.from(this.#positions.keys()).some((known) => known > push)) {
      // Another stand has begun.
      this.#positions.clear();
    }
    this.#positions.set(push, position);
  }
}
