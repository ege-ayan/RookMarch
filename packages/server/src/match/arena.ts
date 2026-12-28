import type { GameMap } from "@rookmarch/shared/maps/game-map";
import { bareStage, buildStage, copyOf, type Stage } from "@rookmarch/shared/maps/stage";
import { joined, parted } from "@rookmarch/shared/world/parts";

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

  /** Works everything out, which takes seconds on a server. */
  static of(map: GameMap): Arena {
    return new Arena(buildStage(map));
  }

  /** The arena that `save` has kept, in a hundredth of the time. */
  static load(map: GameMap, bytes: Uint8Array): Arena {
    const [blocks, walkGrid, driveGrid] = parted(bytes);
    if (blocks === undefined || walkGrid === undefined || driveGrid === undefined) {
      throw new RangeError("This is no saved arena.");
    }
    const stage = bareStage(map);
    stage.world.load(blocks);
    const arena = new Arena(stage);
    arena.#walkGrid = WalkGrid.load(stage.world, walkGrid);
    arena.#driveGrid = DriveGrid.load(stage.world, driveGrid);
    return arena;
  }

  save(): Uint8Array<ArrayBuffer> {
    return joined([this.#built.world.save(), this.walkGrid.save(), this.driveGrid.save()]);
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
