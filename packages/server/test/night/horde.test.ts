import type { Area, StandPosition } from "@rookmarch/shared/last-stand/positions";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Approaches } from "#/last-stand/approaches.ts";
import { Horde, type Prey } from "#/night/horde.ts";
import { HordeGrid } from "#/night/horde-grid.ts";

const GROUND = 20;
const AREA: Area = { x: 0, z: 0, width: 40, depth: 40 };
const MIDDLE: StandPosition = {
  ...{ name: "Here", at: [20, 20], metres: 10, supplies: [], sandbags: [] },
  start: { places: [[20, 20]], yaw: 0 },
};
/** Stands for no side of the world, so that one takes the shortest way. */
const NO_SIDE = -1;

/** Level ground with whatever is built on it. Boxes are in blocks, from the ground up. */
function worldWith(...boxes: readonly (readonly [from: Position, to: Position])[]): VoxelWorld {
  const world = new VoxelWorld(() => GROUND);
  world.fill({ from: [0, 0, 0], to: [200, GROUND, 200] }, Material.soil);
  for (const [[fromX, fromY, fromZ], [toX, toY, toZ]] of boxes) {
    world.fill({ from: [fromX, GROUND + fromY, fromZ], to: [toX, GROUND + toY, toZ] }, Material.brick);
  }
  return world;
}

function placed(x: number, z: number, blocks = 0): Position {
  return [x, (GROUND + blocks) / 2, z];
}

function someoneAt(feet: Position): Prey {
  return { id: 1, feet, yaw: 0, noise: 0 };
}

function hordeIn(world: VoxelWorld, grid = new HordeGrid(world, AREA)): Horde {
  return new Horde(world, grid, new Approaches(grid, MIDDLE, () => 0.5), () => 0.5);
}

function raise(horde: Horde, feet: Position): void {
  horde.raise({ kind: ZombieKind.walker, feet, yaw: 0, hasHelmet: false }, 100).side = NO_SIDE;
}

/** Lets one of them go after someone. Returns the seconds until its first blow, or null. */
function chase(world: VoxelWorld, from: Position, victim: Prey, seconds = 40): number | null {
  const horde = hordeIn(world);
  raise(horde, from);
  horde.scout([victim]);
  for (let tick = 1; tick <= seconds * TICKS_PER_SECOND; tick += 1) {
    if (horde.step([victim]).blows.length > 0) {
      return tick / TICKS_PER_SECOND;
    }
  }
  return null;
}

describe("one of the dead", () => {
  it("walks up to somebody and strikes", () => {
    const seconds = chase(worldWith(), placed(5.5, 5.5), someoneAt(placed(20.5, 5.5)));
    // It takes a while to get up, and to strike.
    expect(seconds).toBeGreaterThan(3);
    expect(seconds).toBeLessThan(6.5);
  });

  it("walks around a wall that is too high", () => {
    const wall = [
      [24, 0, 0],
      [26, 14, 30],
    ] as const;
    expect(chase(worldWith(wall), placed(5.5, 5.5), someoneAt(placed(20.5, 5.5)))).toBeGreaterThan(8);
  });

  it("gets at somebody who leans on a wall under high eaves", () => {
    const wall = [
      [21, 0, 0],
      [22, 14, 60],
    ] as const;
    const eaves = [
      [20, 14, 0],
      [40, 15, 60],
    ] as const;
    expect(chase(worldWith(wall, eaves), placed(5.5, 5.5), someoneAt(placed(10.25, 15.5)))).not.toBeNull();
  });

  it("comes down from an upper floor, whatever lies beneath it", () => {
    const loft = [
      [20, 6, 10],
      [40, 7, 20],
    ] as const;
    const step = [
      [40, 0, 10],
      [42, 1, 20],
    ] as const;
    expect(chase(worldWith(loft, step), placed(15.5, 7.5, 7), someoneAt(placed(30.5, 7.5)))).toBeLessThan(9);
  });

  it("climbs onto a roof that no ladder leads to", () => {
    const house = [
      [30, 0, 30],
      [50, 8, 50],
    ] as const;
    expect(chase(worldWith(house), placed(5.5, 20.5), someoneAt(placed(20.5, 20.5, 8)))).not.toBeNull();
  });

  it("jumps down from a roof", () => {
    const house = [
      [30, 0, 30],
      [50, 8, 50],
    ] as const;
    expect(chase(worldWith(house), placed(20.5, 20.5, 8), someoneAt(placed(5.5, 20.5)))).not.toBeNull();
  });

  it("finds the stairs to the next floor and the way into a closed room once its wall is broken", () => {
    const room = [
      [
        [20, 0, 20],
        [40, 14, 22],
      ],
      [
        [20, 0, 38],
        [40, 14, 40],
      ],
      [
        [20, 0, 20],
        [22, 14, 40],
      ],
      [
        [38, 0, 20],
        [40, 14, 40],
      ],
      [
        [20, 14, 20],
        [40, 15, 40],
      ],
    ] as const;
    const world = worldWith(...room);
    const victim = someoneAt(placed(15.5, 15.5));
    expect(chase(world, placed(3.5, 15.5), victim, 20)).toBeNull();
    const grid = new HordeGrid(world, AREA);
    const horde = hordeIn(world, grid);
    const hole = [28, 29].flatMap((z) =>
      [0, 1, 2, 3, 4].flatMap((y) => [20, 21].map((x) => [x, GROUND + y, z] as const)),
    );
    for (const place of hole) {
      world.setBlock({ place, material: Material.air });
    }
    grid.resurvey(hole);
    raise(horde, placed(3.5, 15.5));
    horde.scout([victim]);
    const steps = Array.from({ length: 20 * TICKS_PER_SECOND }, () => horde.step([victim]).blows.length);
    expect(steps.some((blows) => blows > 0)).toBe(true);
  });
});

describe("a crowd", () => {
  it("lets no more than three strike at once and stands apart", () => {
    const horde = hordeIn(worldWith());
    for (let index = 0; index < 30; index += 1) {
      raise(horde, placed(4.5 + (index % 6), 4.5 + Math.floor(index / 6)));
    }
    const victim = someoneAt(placed(20.5, 20.5));
    horde.scout([victim]);
    let most = 0;
    for (let tick = 0; tick < 20 * TICKS_PER_SECOND; tick += 1) {
      most = Math.max(most, horde.step([victim]).blows.length);
    }
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(3);
    const places = Array.from(horde.zombies, ({ feet }) => feet);
    const gaps = places.flatMap((one, index) =>
      places.slice(index + 1).map((other) => Math.hypot(one[0] - other[0], one[2] - other[2])),
    );
    expect(Math.min(...gaps)).toBeGreaterThan(0.3);
  });
});

describe("several of them", () => {
  it("share two people among them and stick to that", () => {
    const horde = hordeIn(worldWith());
    for (let index = 0; index < 20; index += 1) {
      raise(horde, placed(18.5 + (index % 4), 15.5 + Math.floor(index / 4)));
    }
    const prey = [someoneAt(placed(8.5, 17.5)), { ...someoneAt(placed(31.5, 17.5)), id: 2 }];
    horde.scout(prey);
    let changes = 0;
    let before = new Map<number, number | null>();
    for (let tick = 0; tick < 5 * TICKS_PER_SECOND; tick += 1) {
      horde.step(prey);
      const now = new Map(Array.from(horde.zombies, ({ id, quarryId }) => [id, quarryId]));
      changes += Array.from(now).filter(([id, quarry]) => before.has(id) && before.get(id) !== quarry).length;
      before = now;
    }
    expect(Array.from(before.values()).filter((quarry) => quarry === 1).length).toBeGreaterThan(5);
    expect(Array.from(before.values()).filter((quarry) => quarry === 2).length).toBeGreaterThan(5);
    expect(changes).toBeLessThan(20);
  });

  it("strike whoever stands beside them, even if they are after somebody behind a wall", () => {
    const wall = [
      [30, 0, 0],
      [32, 14, 80],
    ] as const;
    const horde = hordeIn(worldWith(wall));
    raise(horde, placed(13.5, 15.5));
    const near = someoneAt(placed(12.5, 15.5));
    const behindWall = { ...someoneAt(placed(17.5, 15.5)), id: 2 };
    horde.scout([near, behindWall]);
    horde.step([near, { ...behindWall, noise: 1 }]);
    const [zombie] = horde.zombies;
    if (zombie !== undefined) {
      zombie.quarryId = behindWall.id;
    }
    const struck = Array.from({ length: 10 * TICKS_PER_SECOND }, () => {
      return horde.step([near, { ...behindWall, noise: 1 }]).blows.map(({ preyId }) => preyId);
    }).flat();
    expect(zombie?.quarryId).toBe(behindWall.id);
    expect(struck).toContain(near.id);
  });
});
