import { CRATER_BLOCKS, villageGround } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { alongHull, type Hull } from "@rookmarch/shared/movement/hulls";
import { BLOCK_METRES, WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A cell is a square metre, which is a little more than a soldier takes up. */
const CELL_BLOCKS = 2;
export const COLUMNS = WORLD_BLOCKS.x / CELL_BLOCKS;
const ROWS = WORLD_BLOCKS.z / CELL_BLOCKS;
export const CELL_COUNT = COLUMNS * ROWS;

/** Blocks that a soldier needs above the ground. */
const HEADROOM = 4;
/** More room than this makes no difference to anyone. */
const MOST_ROOM = 16;
/** Blocks that are walked up, jumped up, and jumped down. */
const STEP = 1;
const JUMP = 2;
const DROP = 6;

/** A jump costs as much as this many steps. */
export const JUMP_COST = 5;

/** From a cell to those beside it. */
export const NEIGHBOURS = [1, -1, COLUMNS, -COLUMNS] as const;

/** Where soldiers can walk: for each square metre the lowest floor, as there are no routes upstairs. */
export class WalkGrid {
  readonly #world: VoxelWorld;
  /** In blocks. */
  readonly #floors: Uint8Array;
  /** How many blocks above each floor are free. */
  readonly #rooms: Uint8Array;
  /** 1 for each cell that a vehicle stands on. */
  readonly #isTaken = new Uint8Array(CELL_COUNT);
  #taken: readonly number[] = [];

  private constructor(world: VoxelWorld, floors: Uint8Array, rooms: Uint8Array) {
    this.#world = world;
    this.#floors = floors;
    this.#rooms = rooms;
  }

  static over(world: VoxelWorld): WalkGrid {
    const grid = new WalkGrid(world, new Uint8Array(CELL_COUNT), new Uint8Array(CELL_COUNT));
    for (let cell = 0; cell < CELL_COUNT; cell += 1) {
      grid.#survey(cell);
    }
    return grid;
  }

  /** The same grid over a copy of its world, for next to nothing. */
  over(copy: VoxelWorld): WalkGrid {
    return new WalkGrid(copy, this.#floors.slice(), this.#rooms.slice());
  }

  /** Looks again at the ground around these blocks. */
  resurvey(blocks: Iterable<readonly [x: number, y: number, z: number]>): void {
    const cells = new Set<number>();
    for (const [x, , z] of blocks) {
      cells.add(cellAt(x, z));
    }
    for (const cell of cells) {
      this.#survey(cell);
    }
  }

  /** Closes the cells under vehicles and opens those that they have left. True when that changes anything. */
  parkOn(hulls: readonly Parked[]): boolean {
    const taken = hulls.flatMap(cellsUnder);
    if (taken.length === this.#taken.length && taken.every((cell, index) => cell === this.#taken[index])) {
      return false;
    }
    for (const cell of this.#taken) {
      this.#isTaken[cell] = 0;
    }
    for (const cell of taken) {
      this.#isTaken[cell] = 1;
    }
    this.#taken = taken;
    return true;
  }

  /** The middle of a cell, on its floor. */
  placeOf(cell: number): Position {
    const x = cell % COLUMNS;
    const z = (cell - x) / COLUMNS;
    return [x + 0.5, (this.#floors[cell] ?? 0) * BLOCK_METRES, z + 0.5];
  }

  /** Whether it takes a jump to get from one cell into the one beside it. */
  needsJump(from: number, to: number): boolean {
    return (this.#floors[to] ?? 0) - (this.#floors[from] ?? 0) > STEP;
  }

  /** The cells that can be entered from a cell. */
  waysFrom(from: number): number[] {
    return NEIGHBOURS.map((offset) => from + offset).filter((cell) => this.costOf(from, cell) > 0);
  }

  /** What it takes to get from a cell into one beside it, 0 where nobody gets through. */
  costOf(from: number, to: number): number {
    // The last cell of a row is not beside the first one of the next.
    if (to < 0 || to >= CELL_COUNT || this.#isTaken[to] === 1 || Math.abs((from % COLUMNS) - (to % COLUMNS)) > 1) {
      return 0;
    }
    const [low, high] = [this.#floors[from] ?? 0, this.#floors[to] ?? 0];
    const rise = high - low;
    const top = Math.max(low, high) + HEADROOM;
    if (rise > JUMP || rise < -DROP || low + this.#roomIn(from) < top || high + this.#roomIn(to) < top) {
      return 0;
    }
    return rise > STEP ? JUMP_COST : 1;
  }

  /** Whether someone can walk straight from one place to another without a jump. */
  isStraight(from: Position, [x, , z]: Position): boolean {
    const [wayX, wayZ] = [x - from[0], z - from[2]];
    const metres = Math.hypot(wayX, wayZ);
    const [asideX, asideZ] = metres === 0 ? [0, 0] : [(-wayZ / metres) * SHOULDER, (wayX / metres) * SHOULDER];
    return [-1, 1].every((side) =>
      this.#isClear([from[0] + asideX * side, from[2] + asideZ * side], [wayX, wayZ], Math.ceil(metres * 3)),
    );
  }

  #isClear([x, z]: readonly [number, number], [wayX, wayZ]: readonly [number, number], samples: number): boolean {
    let cell = cellOf([x, 0, z]);
    for (let sample = 1; sample <= samples; sample += 1) {
      const next = cellOf([x + (wayX * sample) / samples, 0, z + (wayZ * sample) / samples]);
      if (next !== cell && this.costOf(cell, next) !== 1) {
        return false;
      }
      cell = next;
    }
    return true;
  }

  #roomIn(cell: number): number {
    return this.#rooms[cell] ?? 0;
  }

  /** Finds the lowest floor of a cell with room to stand. */
  #survey(cell: number): void {
    const x = (cell % COLUMNS) * CELL_BLOCKS;
    const z = Math.floor(cell / COLUMNS) * CELL_BLOCKS;
    let floor = Math.max(1, villageGround(x, z) - CRATER_BLOCKS - 1);
    let room = 0;
    while (room < HEADROOM && floor + room < WORLD_BLOCKS.y) {
      if (this.#isLayerFree(x, floor + room, z)) {
        room += 1;
      } else {
        floor += room + 1;
        room = 0;
      }
    }
    while (room < MOST_ROOM && this.#isLayerFree(x, floor + room, z)) {
      room += 1;
    }
    this.#floors[cell] = floor;
    this.#rooms[cell] = room;
  }

  #isLayerFree(x: number, y: number, z: number): boolean {
    const world = this.#world;
    return !(
      world.isSolidAt(x, y, z) ||
      world.isSolidAt(x + 1, y, z) ||
      world.isSolidAt(x, y, z + 1) ||
      world.isSolidAt(x + 1, y, z + 1)
    );
  }
}

type Parked = Pick<Hull, "place" | "yaw" | "size">;

/** Half as wide as a soldier, with a little to spare. */
const SHOULDER = 0.35;

function cellsUnder(hull: Parked): number[] {
  const { halfWidth, halfLength } = hull.size;
  const reach = Math.ceil(Math.hypot(halfWidth, halfLength));
  const [middleX, middleZ] = [Math.floor(hull.place[0]) + 0.5, Math.floor(hull.place[2]) + 0.5];
  const offsets = Array.from({ length: reach * 2 + 1 }, (_, index) => index - reach);
  return offsets.flatMap((x) =>
    offsets
      .map((z): [x: number, z: number] => [middleX + x, middleZ + z])
      .filter((place) => {
        const [across, along] = alongHull(hull, ...place);
        return Math.abs(across) < halfWidth + SHOULDER && Math.abs(along) < halfLength + SHOULDER;
      })
      .map(([placeX, placeZ]) => cellOf([placeX, 0, placeZ])),
  );
}

export function cellOf([x, , z]: Position): number {
  return cellAt(x / BLOCK_METRES, z / BLOCK_METRES);
}

/** The cell that holds a block. Places outside the map belong to the cell at its edge. */
function cellAt(x: number, z: number): number {
  const column = Math.min(COLUMNS - 1, Math.max(0, Math.floor(x / CELL_BLOCKS)));
  const row = Math.min(ROWS - 1, Math.max(0, Math.floor(z / CELL_BLOCKS)));
  return column + row * COLUMNS;
}
