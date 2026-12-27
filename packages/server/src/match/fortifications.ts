import { sandbagWall } from "@rookmarch/shared/building/sandbags";
import { villageGuns, villagePlanes, villageSpawns, villageTanks } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { alongHull, type Hull } from "@rookmarch/shared/movement/hulls";
import { PLAYER_HALF_WIDTH, STANDING } from "@rookmarch/shared/movement/player";
import { TEAMS } from "@rookmarch/shared/team";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import type { Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** So many walls of one soldier stand at a time. The oldest makes room for the next. */
const MOST_WALLS = 4;

/** Nothing is built this near to where vehicles and soldiers start, in metres. */
const CLEARANCE = { vehicle: 6, soldier: 1.6 } as const;

type Site = { place: Position; metres: number };

/** What may be in the way of a wall: the feet of everyone on foot, and the hulls of vehicles. */
export type Obstacles = { bodies: readonly Position[]; hulls: readonly Hull[] };

/** The walls of sandbags that soldiers have put up. */
export class Fortifications {
  readonly #world: VoxelWorld;
  readonly #closed: readonly Site[];
  /** By who built them, the oldest first. */
  readonly #walls = new Map<number, readonly Block[][]>();

  constructor(world: VoxelWorld) {
    this.#world = world;
    const vehicles = [...villageTanks(world), ...villagePlanes(world), ...villageGuns(world)];
    const spawns = TEAMS.flatMap((team) => villageSpawns(world, team).places);
    this.#closed = [
      ...vehicles.map(({ place }) => ({ place, metres: CLEARANCE.vehicle })),
      ...spawns.map((place) => ({ place, metres: CLEARANCE.soldier })),
    ];
  }

  /** Puts up a wall unless something is in its way. Returns every block that this changes. */
  build(builder: { id: number; feet: Position; yaw: number }, obstacles: Obstacles): Block[] {
    const wall = sandbagWall(this.#world, builder.feet, builder.yaw);
    if (wall.length === 0 || wall.some((block) => this.#isTaken(middleOf(block), obstacles))) {
      return [];
    }
    const walls = [...(this.#walls.get(builder.id) ?? []), wall];
    const removed = walls.slice(0, -MOST_WALLS).flatMap((old) => this.#remainsOf(old));
    this.#walls.set(builder.id, walls.slice(-MOST_WALLS));
    const changes = [...removed, ...wall];
    for (const block of changes) {
      this.#world.setBlock(block);
    }
    return changes;
  }

  #isTaken(middle: Position, { bodies, hulls }: Obstacles): boolean {
    return (
      this.#closed.some(({ place, metres }) => distance(middle, place) < metres) ||
      bodies.some((feet) => isInBody(middle, feet)) ||
      hulls.some((hull) => isInHull(middle, hull))
    );
  }

  /** What to take away of a wall, some of which may have been shot to pieces. */
  #remainsOf(wall: readonly Block[]): Block[] {
    return wall
      .filter(({ place }) => this.#world.materialAt(...place) === Material.sandbag)
      .map(({ place }) => ({ place, material: Material.air }));
  }
}

function middleOf({ place: [x, y, z] }: Block): Position {
  return [(x + 0.5) * BLOCK_METRES, (y + 0.5) * BLOCK_METRES, (z + 0.5) * BLOCK_METRES];
}

function isInBody([blockX, blockY, blockZ]: Position, [x, y, z]: Position): boolean {
  const reach = PLAYER_HALF_WIDTH + BLOCK_METRES / 2;
  const isBeside = Math.abs(blockX - x) < reach && Math.abs(blockZ - z) < reach;
  return isBeside && blockY + BLOCK_METRES / 2 > y && blockY - BLOCK_METRES / 2 < y + STANDING.height;
}

function isInHull([x, y, z]: Position, hull: Hull): boolean {
  const [across, along] = alongHull(hull, x, z);
  const { halfWidth, halfLength, height } = hull.size;
  const isLevel = y > hull.place[1] - BLOCK_METRES && y < hull.place[1] + height + BLOCK_METRES;
  return isLevel && Math.abs(across) < halfWidth + BLOCK_METRES && Math.abs(along) < halfLength + BLOCK_METRES;
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
