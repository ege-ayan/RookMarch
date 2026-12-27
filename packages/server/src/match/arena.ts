import { copyOf, type Stage } from "@rookmarch/shared/maps/stage";

import { DriveGrid } from "../bots/drive-grid.ts";
import { WalkGrid } from "../bots/walk-grid.ts";

/** A map as it is before a battle, and what bots must know of its ground. Every room on a machine shares it. */
export class Arena {
  readonly #built: Stage;
  #walkGrid: WalkGrid | null = null;
  #driveGrid: DriveGrid | null = null;

  constructor(built: Stage) {
    this.#built = built;
  }

  /** A stage of its own for one room. */
  open(): Stage {
    return copyOf(this.#built);
  }

  get walkGrid(): WalkGrid {
    this.#walkGrid ??= WalkGrid.over(this.#built.world);
    return this.#walkGrid;
  }

  get driveGrid(): DriveGrid {
    this.#driveGrid ??= DriveGrid.over(this.#built.world);
    return this.#driveGrid;
  }
}
