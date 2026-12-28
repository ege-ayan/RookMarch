import type { Position } from "@rookmarch/shared/movement/collision";
import { BLOCK_METRES, CRATER_BLOCKS, WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { LOOSE, Material } from "@rookmarch/shared/world/material";
import { joined, parted } from "@rookmarch/shared/world/parts";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Ground } from "./ground.ts";
import { CELL_COUNT, COLUMNS, cellOf, NEIGHBOURS } from "./walk-grid.ts";

/** The cells that a tank covers, whichever way it turns there. */
const REACH = 2;
const COVERED = [-2, -1, 0, 1, 2].flatMap((x) =>
  [-2, -1, 0, 1, 2].filter((z) => Math.hypot(x, z) <= REACH + 0.3).map((z) => ({ x, z })),
);
/** Blocks between the highest and the lowest ground under a tank. More is a wall or a ditch. */
const MOST_UNEVEN = 2;
/** What has so many free blocks below it is a roof to drive under. Doors for people are lower. */
const HEADROOM = 10;
/** Blocks that a tank climbs at once. Sandbags are higher. */
const STEP = 1;
const BLOCKS_PER_CELL = 2;
/** The blocks of a cell. */
const OWN = [0, 1].flatMap((z) => [0, 1].map((x) => ({ x, z })));

/** What is known of each cell. */
type Cells = { tops: Uint8Array; lows: Uint8Array; isSteep: Uint8Array; isOpen: Uint8Array };

/** Where tanks can drive: for each square metre whether the ground around it is level and free. They drive through leaves. */
export class DriveGrid implements Ground {
  readonly #world: VoxelWorld;
  /** The height of the highest and the lowest firm block of each cell. */
  readonly #tops: Uint8Array;
  readonly #lows: Uint8Array;
  /** 1 for each cell with a step in it that no tank climbs. */
  readonly #isSteep: Uint8Array;
  readonly #isOpen: Uint8Array;

  private constructor(world: VoxelWorld, { tops, lows, isSteep, isOpen }: Cells) {
    this.#world = world;
    this.#tops = tops;
    this.#lows = lows;
    this.#isSteep = isSteep;
    this.#isOpen = isOpen;
  }

  static over(world: VoxelWorld): DriveGrid {
    const cells = (): Uint8Array => new Uint8Array(CELL_COUNT);
    const grid = new DriveGrid(world, { tops: cells(), lows: cells(), isSteep: cells(), isOpen: cells() });
    // Cells share the blocks at their edges, so all are looked at once beforehand.
    const known = world.tops();
    for (const [block, top] of known.entries()) {
      known[block] = grid.#firmTop(block % WORLD_BLOCKS.x, Math.floor(block / WORLD_BLOCKS.x), top);
    }
    const topAt = (x: number, z: number): number =>
      x < WORLD_BLOCKS.x && z < WORLD_BLOCKS.z ? (known[x + z * WORLD_BLOCKS.x] ?? 0) : WORLD_BLOCKS.y;
    for (let cell = 0; cell < CELL_COUNT; cell += 1) {
      grid.#survey(cell, topAt);
    }
    for (let cell = 0; cell < CELL_COUNT; cell += 1) {
      grid.#judge(cell);
    }
    return grid;
  }

  /** What was found out about a world, for a file. */
  save(): Uint8Array<ArrayBuffer> {
    return joined([this.#tops, this.#lows, this.#isSteep, this.#isOpen]);
  }

  static load(world: VoxelWorld, bytes: Uint8Array): DriveGrid {
    const [tops, lows, isSteep, isOpen] = parted(bytes);
    if (tops === undefined || lows === undefined || isSteep === undefined || isOpen?.length !== CELL_COUNT) {
      throw new RangeError("This is no saved grid.");
    }
    return new DriveGrid(world, { tops, lows, isSteep, isOpen });
  }

  /** The same grid over a copy of its world, for next to nothing. */
  over(copy: VoxelWorld): DriveGrid {
    return new DriveGrid(copy, {
      tops: this.#tops.slice(),
      lows: this.#lows.slice(),
      isSteep: this.#isSteep.slice(),
      isOpen: this.#isOpen.slice(),
    });
  }

  /** Looks again at the ground around these blocks. */
  resurvey(blocks: Iterable<readonly [x: number, y: number, z: number]>): void {
    const cells = new Set<number>();
    for (const [x, , z] of blocks) {
      // The cells to the west and north look over their edge.
      for (const [asideX, asideZ] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ] as const) {
        cells.add(cellOf([(x - asideX) * BLOCK_METRES, 0, (z - asideZ) * BLOCK_METRES]));
      }
    }
    const around = new Set<number>();
    for (const cell of cells) {
      this.#survey(cell, (x, z) => this.#firmTop(x, z));
      for (const { x, z } of COVERED) {
        around.add(cell + x + z * COLUMNS);
      }
    }
    for (const cell of around) {
      this.#judge(cell);
    }
  }

  placeOf(cell: number): Position {
    const x = cell % COLUMNS;
    return [x + 0.5, (this.#tops[cell] ?? 0) * BLOCK_METRES, (cell - x) / COLUMNS + 0.5];
  }

  needsJump(): boolean {
    return false;
  }

  waysFrom(from: number): number[] {
    return NEIGHBOURS.map((offset) => from + offset).filter((cell) => this.costOf(from, cell) > 0);
  }

  costOf(_from: number, to: number): number {
    return this.#isOpen[to] ?? 0;
  }

  isStraight(from: Position, [x, , z]: Position): boolean {
    const [wayX, wayZ] = [x - from[0], z - from[2]];
    const samples = Math.ceil(Math.hypot(wayX, wayZ) * 2);
    return Array.from({ length: samples }, (_, sample) => (sample + 1) / samples).every((share) => {
      return this.#isOpen[cellOf([from[0] + wayX * share, 0, from[2] + wayZ * share])] === 1;
    });
  }

  #survey(cell: number, topAt: (x: number, z: number) => number): void {
    const x = (cell % COLUMNS) * BLOCKS_PER_CELL;
    const z = Math.floor(cell / COLUMNS) * BLOCKS_PER_CELL;
    let [highest, lowest] = [0, WORLD_BLOCKS.y];
    let isSteep = false;
    for (const aside of OWN) {
      const [blockX, blockZ] = [x + aside.x, z + aside.z];
      const here = topAt(blockX, blockZ);
      highest = Math.max(highest, here);
      lowest = Math.min(lowest, here);
      isSteep ||=
        Math.abs(here - topAt(blockX + 1, blockZ)) > STEP || Math.abs(here - topAt(blockX, blockZ + 1)) > STEP;
    }
    this.#tops[cell] = highest;
    this.#lows[cell] = lowest;
    this.#isSteep[cell] = isSteep ? 1 : 0;
  }

  #judge(cell: number): void {
    if (cell >= 0 && cell < CELL_COUNT) {
      this.#isOpen[cell] = this.#isLevelAround(cell) ? 1 : 0;
    }
  }

  /** Whether a tank finds room at a cell. There is none at the edge of the map. */
  #isLevelAround(cell: number): boolean {
    const [column, row] = [cell % COLUMNS, Math.floor(cell / COLUMNS)];
    if (column < REACH || column >= COLUMNS - REACH || row < REACH || row >= CELL_COUNT / COLUMNS - REACH) {
      return false;
    }
    let [highest, lowest] = [0, WORLD_BLOCKS.y];
    for (const { x, z } of COVERED) {
      const covered = cell + x + z * COLUMNS;
      if (this.#isSteep[covered] === 1) {
        return false;
      }
      highest = Math.max(highest, this.#tops[covered] ?? 0);
      lowest = Math.min(lowest, this.#lows[covered] ?? 0);
    }
    return highest - lowest <= MOST_UNEVEN;
  }

  /**
   * How many blocks high the ground is at a place, or whatever stands on it but leaves and high roofs. From `top` on up
   * there is nothing but air.
   */
  #firmTop(x: number, z: number, top: number = WORLD_BLOCKS.y): number {
    let floor = Math.max(1, this.#world.groundAt(x, z) - CRATER_BLOCKS - 1);
    let room = 0;
    while (room < HEADROOM && floor + room < top) {
      if (this.#isLoose(x, floor + room, z)) {
        room += 1;
      } else {
        floor += room + 1;
        room = 0;
      }
    }
    return floor;
  }

  #isLoose(x: number, y: number, z: number): boolean {
    const material = this.#world.materialAt(x, y, z);
    return material === Material.air || LOOSE.has(material);
  }
}
