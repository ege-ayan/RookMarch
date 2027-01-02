import type { Area } from "@rookmarch/shared/last-stand/positions";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Ladder } from "@rookmarch/shared/movement/ladders";
import { BLOCK_METRES, CRATER_BLOCKS, WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A cell is a square metre. */
const CELL_BLOCKS = 2;
/** So many floors above each other are known, from the lowest up. */
export const LEVELS = 3;
/** Blocks that one of the dead needs above the ground. */
const HEADROOM = 4;
/** So many cells around a person are looked at for ground. */
const NEAR_CELLS = 2;

/** Blocks that are walked up, vaulted, and climbed, one on the shoulders of the other. */
const STEP = 1;
const VAULT = 3;
const CLIMB = 10;
const DROP = 24;
const LADDER_CLIMB = 60;
/** More room than this makes no difference: nobody falls or climbs further in one go. */
const MOST_ROOM = LADDER_CLIMB + HEADROOM;

/** What ways cost, in steps. */
const COST = { step: 1, vault: 4, climb: 10, perClimbedBlock: 1, drop: 2, deepDrop: 6 } as const;
/** No way from one node to the next costs more. */
export const MOST_COST = COST.climb + LADDER_CLIMB * COST.perClimbedBlock;

/** To the cells beside a cell: east, west, south and north. The opposite of each differs in its last bit. */
const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const WAYS = DIRECTIONS.length * LEVELS;

/** Stands for no node. */
export const NOWHERE = -1;

/** A way out of a node. */
export type Way = { to: number; cost: number };

/**
 * Where the dead can get to in a part of the world: up to three floors on every square metre. Each floor
 * with room to stand is a node, whose number is its cell times `LEVELS` plus its level.
 */
export class HordeGrid {
  readonly area: Area;
  readonly nodeCount: number;
  readonly #world: VoxelWorld;
  /** In blocks, 0 for none. */
  readonly #floors: Uint8Array;
  /** How many blocks above each floor are free. */
  readonly #rooms: Uint8Array;
  /** What the way into each node costs from each level of each cell beside it, 0 where there is none. */
  readonly #entries: Uint8Array;
  /** For each direction, the cells from which a ladder leads that way. */
  readonly #ladders: readonly ReadonlySet<number>[];
  #surveys = 0;

  constructor(world: VoxelWorld, area: Area) {
    this.#world = world;
    this.area = area;
    this.nodeCount = area.width * area.depth * LEVELS;
    this.#floors = new Uint8Array(this.nodeCount);
    this.#rooms = new Uint8Array(this.nodeCount);
    this.#entries = new Uint8Array(this.nodeCount * WAYS);
    this.#ladders = DIRECTIONS.map(
      ([x, z]) =>
        new Set(
          world.ladders
            .filter(({ wall }) => wall[0] === x && wall[1] === z)
            .map((ladder) => this.#footOf(ladder))
            .filter((cell) => cell !== NOWHERE),
        ),
    );
    const cells = Array.from({ length: area.width * area.depth }, (_, cell) => cell);
    for (const cell of cells) {
      this.#survey(cell);
    }
    for (const cell of cells) {
      this.#connect(cell);
    }
  }

  /** How often the ground has changed. */
  get surveys(): number {
    return this.#surveys;
  }

  /** Looks again at the ground around these blocks. */
  resurvey(blocks: Iterable<readonly [x: number, y: number, z: number]>): void {
    this.#surveys += 1;
    const cells = new Set<number>();
    for (const [x, , z] of blocks) {
      cells.add(this.#cellAt(x * BLOCK_METRES, z * BLOCK_METRES));
    }
    cells.delete(NOWHERE);
    const changed = new Set(cells);
    for (const cell of cells) {
      this.#survey(cell);
      for (const direction of DIRECTIONS.keys()) {
        changed.add(this.#beside(cell, direction));
      }
    }
    changed.delete(NOWHERE);
    for (const cell of changed) {
      this.#connect(cell);
    }
  }

  /** The highest floor that is not above these feet, or the lowest one there. `NOWHERE` outside of the area. */
  nodeAt([x, y, z]: Position): number {
    const cell = this.#cellAt(x, z);
    if (cell === NOWHERE) {
      return NOWHERE;
    }
    let node = NOWHERE;
    for (let level = 0; level < LEVELS; level += 1) {
      const candidate = cell * LEVELS + level;
      const isFloor = this.#floors[candidate] !== 0;
      if (isFloor && (node === NOWHERE || this.heightOf(candidate) <= y + BLOCK_METRES)) {
        node = candidate;
      }
    }
    return node;
  }

  /**
   * The node from which someone at a place can be got at. A person fits beside a wall where the dead have no
   * room, and then the only floor of that very cell may be a roof far above.
   */
  nodeNear(place: Position): number {
    const [x, y, z] = this.within(place);
    let [best, least] = [NOWHERE, Number.POSITIVE_INFINITY];
    for (let byZ = -NEAR_CELLS; byZ <= NEAR_CELLS; byZ += 1) {
      for (let byX = -NEAR_CELLS; byX <= NEAR_CELLS; byX += 1) {
        const node = this.nodeAt([x + byX, y, z + byZ]);
        const [nodeX, floor, nodeZ] = this.placeOf(node);
        const isAbove = floor > y + BLOCK_METRES;
        const metres = Math.hypot(nodeX - x, nodeZ - z) + Math.abs(floor - y);
        if (node !== NOWHERE && !isAbove && metres < least) {
          [best, least] = [node, metres];
        }
      }
    }
    return best === NOWHERE ? this.nodeAt([x, y, z]) : best;
  }

  /** The place itself, or the nearest one inside of the area. */
  within([x, y, z]: Position): Position {
    const { area } = this;
    const [lastX, lastZ] = [area.x + area.width - 0.5, area.z + area.depth - 0.5];
    return [Math.min(lastX, Math.max(area.x + 0.5, x)), y, Math.min(lastZ, Math.max(area.z + 0.5, z))];
  }

  /** Metres. */
  heightOf(node: number): number {
    return (this.#floors[node] ?? 0) * BLOCK_METRES;
  }

  /** The middle of a node, on its floor. */
  placeOf(node: number): Position {
    const cell = Math.floor(node / LEVELS);
    const column = cell % this.area.width;
    const row = (cell - column) / this.area.width;
    return [this.area.x + column + 0.5, this.heightOf(node), this.area.z + row + 0.5];
  }

  isFloor(node: number): boolean {
    return this.#floors[node] !== 0;
  }

  /** Whether nothing is above a node but the sky. */
  isOpen(node: number): boolean {
    return (this.#rooms[node] ?? 0) >= MOST_ROOM;
  }

  /** Calls back for every node from which someone can get into this one, with what that costs. */
  eachEntry(node: number, visit: (from: number, cost: number) => void): void {
    const cell = Math.floor(node / LEVELS);
    for (let direction = 0; direction < DIRECTIONS.length; direction += 1) {
      const beside = this.#beside(cell, direction);
      for (let level = 0; beside !== NOWHERE && level < LEVELS; level += 1) {
        const cost = this.#entries[node * WAYS + direction * LEVELS + level] ?? 0;
        if (cost > 0) {
          visit(beside * LEVELS + level, cost);
        }
      }
    }
  }

  /** Marks with 1 every node that people can walk to from this one, without climbing anywhere. */
  walkableFrom(start: number): Uint8Array {
    const marks = new Uint8Array(this.nodeCount);
    const waiting = start === NOWHERE ? [] : [start];
    for (let node = waiting.pop(); node !== undefined; node = waiting.pop()) {
      const here = node;
      marks[here] = 1;
      this.eachEntry(here, (from) => {
        if (marks[from] === 0 && this.isStep(from, here)) {
          marks[from] = 1;
          waiting.push(from);
        }
      });
    }
    return marks;
  }

  waysFrom(node: number): Way[] {
    const cell = Math.floor(node / LEVELS);
    const level = node % LEVELS;
    return Array.from(DIRECTIONS.keys()).flatMap((direction) => {
      const beside = this.#beside(cell, direction);
      const nodes = beside === NOWHERE ? [] : Array.from({ length: LEVELS }, (_, other) => beside * LEVELS + other);
      return nodes
        .map((to) => ({ to, cost: this.#entries[to * WAYS + (direction ^ 1) * LEVELS + level] ?? 0 }))
        .filter(({ cost }) => cost > 0);
    });
  }

  /** What the way between two nodes side by side costs, 0 when there is none. */
  costOf(from: number, to: number): number {
    return this.waysFrom(from).find((way) => way.to === to)?.cost ?? 0;
  }

  /** The node that someone gets into who walks from one there without climbing, or `NOWHERE`. */
  stepTo(from: number, x: number, z: number): number {
    const cell = this.#cellAt(x, z);
    if (cell === Math.floor(from / LEVELS)) {
      return from;
    }
    // This is asked many times for each of the dead in every tick, so nothing is put together for it.
    const [own, level] = [Math.floor(from / LEVELS), from % LEVELS];
    for (let direction = 0; cell !== NOWHERE && direction < DIRECTIONS.length; direction += 1) {
      for (let other = 0; this.#beside(own, direction) === cell && other < LEVELS; other += 1) {
        const to = cell * LEVELS + other;
        if ((this.#entries[to * WAYS + (direction ^ 1) * LEVELS + level] ?? 0) > 0 && this.isStep(from, to)) {
          return to;
        }
      }
    }
    return NOWHERE;
  }

  /** Whether one node is no more than a step higher or lower than another. */
  isStep(from: number, to: number): boolean {
    return Math.abs((this.#floors[to] ?? 0) - (this.#floors[from] ?? 0)) <= STEP;
  }

  /** The node that someone gets to who walks straight from one to a place, `NOWHERE` if they would have to climb. */
  walkedTo(from: number, [x, , z]: Position, [toX, , toZ]: Position): number {
    const samples = Math.ceil(Math.hypot(toX - x, toZ - z) * 3);
    let node = from;
    for (let sample = 1; sample <= samples; sample += 1) {
      const share = sample / samples;
      node = this.stepTo(node, x + (toX - x) * share, z + (toZ - z) * share);
      if (node === NOWHERE) {
        return NOWHERE;
      }
    }
    return node;
  }

  #cellAt(x: number, z: number): number {
    const column = Math.floor(x) - this.area.x;
    const row = Math.floor(z) - this.area.z;
    const isInside = column >= 0 && row >= 0 && column < this.area.width && row < this.area.depth;
    return isInside ? column + row * this.area.width : NOWHERE;
  }

  #beside(cell: number, direction: number): number {
    const [x, z] = DIRECTIONS[direction] ?? [0, 0];
    const column = (cell % this.area.width) + x;
    const row = Math.floor(cell / this.area.width) + z;
    const isInside = column >= 0 && row >= 0 && column < this.area.width && row < this.area.depth;
    return isInside ? column + row * this.area.width : NOWHERE;
  }

  /** The cell from which someone gets onto a ladder. The ladder itself may hang in the cell of its wall. */
  #footOf({ x, z, wall }: Ladder): number {
    const [wallX, wallZ] = [(x + wall[0]) * BLOCK_METRES, (z + wall[1]) * BLOCK_METRES];
    return this.#cellAt(wallX - wall[0], wallZ - wall[1]);
  }

  /** Finds the floors of a cell. */
  #survey(cell: number): void {
    const x = (this.area.x + (cell % this.area.width)) * CELL_BLOCKS;
    const z = (this.area.z + Math.floor(cell / this.area.width)) * CELL_BLOCKS;
    const top = this.#topOf(x, z);
    let floor = Math.max(1, this.#world.groundAt(x, z) - CRATER_BLOCKS - 1);
    for (let level = 0; level < LEVELS; level += 1) {
      let room = floor > top ? 0 : this.#roomAbove(x, floor, z, top);
      while (floor <= top && room < HEADROOM) {
        floor += room + 1;
        room = floor > top ? 0 : this.#roomAbove(x, floor, z, top);
      }
      const node = cell * LEVELS + level;
      const isFound = floor <= top && room >= HEADROOM;
      this.#floors[node] = isFound ? floor : 0;
      this.#rooms[node] = isFound ? room : 0;
      floor += room + 1;
    }
  }

  /** The height of the highest of the four columns of a cell. */
  #topOf(x: number, z: number): number {
    const world = this.#world;
    return Math.max(world.topAt(x, z), world.topAt(x + 1, z), world.topAt(x, z + 1), world.topAt(x + 1, z + 1));
  }

  #roomAbove(x: number, floor: number, z: number, top: number): number {
    let room = 0;
    while (room < MOST_ROOM && (floor + room >= top || this.#isLayerFree(x, floor + room, z))) {
      room += 1;
    }
    return room;
  }

  #isLayerFree(x: number, y: number, z: number): boolean {
    const world = this.#world;
    return (
      y >= WORLD_BLOCKS.y ||
      !(
        world.isSolidAt(x, y, z) ||
        world.isSolidAt(x + 1, y, z) ||
        world.isSolidAt(x, y, z + 1) ||
        world.isSolidAt(x + 1, y, z + 1)
      )
    );
  }

  /** Finds what the ways into a cell cost. */
  #connect(cell: number): void {
    for (let direction = 0; direction < DIRECTIONS.length; direction += 1) {
      const beside = this.#beside(cell, direction);
      const hasLadder = this.#ladders[direction ^ 1]?.has(beside) === true;
      for (let level = 0; level < LEVELS; level += 1) {
        const to = cell * LEVELS + level;
        for (let other = 0; other < LEVELS; other += 1) {
          const cost = beside === NOWHERE ? 0 : this.#priceOf(beside * LEVELS + other, to, hasLadder);
          this.#entries[to * WAYS + direction * LEVELS + other] = cost;
        }
      }
    }
  }

  #priceOf(from: number, to: number, hasLadder: boolean): number {
    const [low, high] = [this.#floors[from] ?? 0, this.#floors[to] ?? 0];
    const top = Math.max(low, high) + HEADROOM;
    if (low === 0 || high === 0 || low + (this.#rooms[from] ?? 0) < top || high + (this.#rooms[to] ?? 0) < top) {
      return 0;
    }
    const rise = high - low;
    if (rise > VAULT) {
      return rise <= (hasLadder ? LADDER_CLIMB : CLIMB) ? COST.climb + rise * COST.perClimbedBlock : 0;
    }
    if (rise > STEP) {
      return COST.vault;
    }
    if (rise >= -VAULT) {
      return COST.step;
    }
    return rise >= -CLIMB ? COST.drop : dropPrice(rise);
  }
}

function dropPrice(rise: number): number {
  return rise >= -DROP ? COST.deepDrop : 0;
}
