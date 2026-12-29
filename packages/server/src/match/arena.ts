import { gzipSync } from "node:zlib";

import type { FlatPlace, GameMap } from "@rookmarch/shared/maps/game-map";
import { bareStage, buildStage, copyOf, type Stage } from "@rookmarch/shared/maps/stage";
import { joined, parted } from "@rookmarch/shared/world/parts";

import { DriveGrid } from "../bots/drive-grid.ts";
import { goalsOnFoot } from "../bots/goals.ts";
import type { Ground } from "../bots/ground.ts";
import { Search } from "../bots/search.ts";
import { cellOf, WalkGrid } from "../bots/walk-grid.ts";
import { Ways } from "../bots/ways.ts";

type SavedWays = Readonly<Record<"walking" | "driving", readonly Uint8Array[]>>;

/** A map as it is before a battle, and what bots must know of its ground. Every room on a machine shares it. */
export class Arena {
  readonly #built: Stage;
  #walkGrid: WalkGrid | null = null;
  #driveGrid: DriveGrid | null = null;
  /** By goals, compressed. Nothing in an arena that was not saved. */
  #savedWays: SavedWays = { walking: [], driving: [] };

  constructor(built: Stage) {
    this.#built = built;
  }

  /** Works everything out, which takes seconds on a server. */
  static of(map: GameMap): Arena {
    return new Arena(buildStage(map));
  }

  /** The arena that `save` has kept, in a hundredth of the time. */
  static load(map: GameMap, bytes: Uint8Array): Arena {
    const [blocks, walkGrid, driveGrid, walking, driving] = parted(bytes);
    if (!(blocks && walkGrid && driveGrid && walking && driving)) {
      throw new RangeError("This is no saved arena.");
    }
    const stage = bareStage(map);
    stage.world.load(blocks);
    const arena = new Arena(stage);
    arena.#walkGrid = WalkGrid.load(stage.world, walkGrid);
    arena.#driveGrid = DriveGrid.load(stage.world, driveGrid);
    // Copies, as the rest of the file would stay in memory with them.
    arena.#savedWays = { walking: parted(new Uint8Array(walking)), driving: parted(new Uint8Array(driving)) };
    return arena;
  }

  /** Bots have no part in a night, so where there is nothing to fight for nobody needs any ways. */
  save(): Uint8Array<ArrayBuffer> {
    const { hotspots, tankPosts } = this.#built.map;
    const onFoot = hotspots.length === 0 ? [] : goalsOnFoot(this.#built, this.walkGrid).goals;
    return joined([
      this.#built.world.save(),
      this.walkGrid.save(),
      this.driveGrid.save(),
      joined(onFoot.map((goal) => zippedWays(this.walkGrid, goal))),
      joined(tankPosts.map((goal) => zippedWays(this.driveGrid, goal))),
    ]);
  }

  /** The ways to all goals of bots, which would take a server seconds to find. */
  get savedWays(): SavedWays {
    return this.#savedWays;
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

function zippedWays(grid: Ground, [x, z]: FlatPlace): Uint8Array {
  const search = new Search(grid, cellOf([x, 0, z]));
  search.advance(Number.POSITIVE_INFINITY);
  return gzipSync(Ways.from(search.distances).save(), { level: 9 });
}
