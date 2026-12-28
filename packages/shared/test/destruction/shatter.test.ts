import { describe, expect, it } from "vitest";

import { BAZOOKA } from "#/combat/hand-arms.ts";
import { MUSTANG_BOMB as BOMB } from "#/combat/plane-arms.ts";
import { SHERMAN_GUN as CANNON } from "#/combat/tank-arms.ts";
import { GRENADE } from "#/combat/thrown-arms.ts";
import { shatter } from "#/destruction/shatter.ts";
import { CROSSROADS } from "#/maps/crossroads.ts";
import { buildStage, copyOf } from "#/maps/stage.ts";
import type { Position } from "#/movement/collision.ts";
import { asSentPlace } from "#/protocol/quantities.ts";
import { stepTank } from "#/vehicles/step-tank.ts";
import { NO_ORDERS, parkedTank } from "#/vehicles/tank.ts";
import { CRATER_BLOCKS, WORLD_BLOCKS } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

/** Level ground, in blocks and metres. */
const LEVEL = 28;
const GROUND = LEVEL / 2;
/** That of the village, in metres. */
const VILLAGE_GROUND = 20;

const intact = buildStage(CROSSROADS);

function village(): VoxelWorld {
  return copyOf(intact).world;
}

/** A field with a wall of one material across it. */
function wallOf(material: Material): VoxelWorld {
  const world = new VoxelWorld(() => LEVEL);
  world.fill({ from: [0, 0, 0], to: [WORLD_BLOCKS.x, LEVEL, WORLD_BLOCKS.z] }, Material.soil);
  world.fill({ from: [240, LEVEL, 256], to: [272, LEVEL + 24, 257] }, material);
  return world;
}

/** How wide a hole a blast right in front of the wall leaves, in metres. */
function holeIn(material: Material, power: number): number {
  const world = wallOf(material);
  const height = LEVEL + 12;
  shatter(world, asSentPlace([128.25, height / 2 + 0.25, 127.9]), power);
  const across = Array.from({ length: 32 }, (_, index) => world.isSolidAt(240 + index, height, 256));
  return across.filter((isSolid) => !isSolid).length / 2;
}

/** 200 bursts all over the village, the same ones each time. */
function bursts(): { place: Position; power: number }[] {
  const powers = [GRENADE, BAZOOKA, CANNON, BOMB].map(({ blast }) => blast.power);
  return Array.from({ length: 200 }, (_, index) => {
    const share = (step: number): number => (index * step) % 1;
    const place = asSentPlace([223 + share(0.618) * 66, VILLAGE_GROUND + share(0.377) * 9, 127 + share(0.755) * 66]);
    return { place, power: powers[index % 4] ?? 0 };
  });
}

describe("a blast", () => {
  it("breaks walls by what they are made of", () => {
    expect(holeIn(Material.brick, GRENADE.blast.power)).toBe(0);
    expect(holeIn(Material.wood, GRENADE.blast.power)).toBeGreaterThanOrEqual(1);
    expect(holeIn(Material.brick, BAZOOKA.blast.power)).toBeGreaterThanOrEqual(1.5);
    expect(holeIn(Material.brick, CANNON.blast.power)).toBeGreaterThanOrEqual(3);
    expect(holeIn(Material.concrete, BAZOOKA.blast.power)).toBe(0);
    expect(holeIn(Material.concrete, CANNON.blast.power)).toBeLessThan(2);
    expect(holeIn(Material.concrete, BOMB.blast.power)).toBeGreaterThanOrEqual(4);
    expect(holeIn(Material.core, BOMB.blast.power)).toBe(0);
  });

  it("digs craters that are not deep and can be driven out of", () => {
    const world = wallOf(Material.air);
    for (const [x, z] of [
      [128, 128],
      [128, 128],
      [128, 128],
      [132, 129],
      [125, 133],
    ] as const) {
      shatter(world, asSentPlace([x, GROUND - 1, z]), BOMB.blast.power);
    }
    const tops = Array.from({ length: 60 }, (_, row) =>
      Array.from({ length: 60 }, (__, column) => world.topAt(226 + column, 226 + row)),
    );
    expect(Math.min(...tops.flat())).toBe(LEVEL - CRATER_BLOCKS);
    for (const [row, line] of tops.entries()) {
      for (const [column, top] of line.entries()) {
        expect(Math.abs(top - (line[column + 1] ?? top))).toBeLessThanOrEqual(1);
        expect(Math.abs(top - (tops[row + 1]?.[column] ?? top))).toBeLessThanOrEqual(1);
      }
    }
  });

  it.each([0, 0.5, 1.3, 2.9])("lets a tank out of its crater, whichever way it heads (%d)", (yaw) => {
    const world = wallOf(Material.air);
    shatter(world, asSentPlace([128, GROUND, 128]), BOMB.blast.power);
    shatter(world, asSentPlace([131, GROUND, 130]), CANNON.blast.power);
    let tank = parkedTank([128, GROUND, 128], yaw);
    for (let tick = 0; tick < 420; tick += 1) {
      ({ tank } = stepTank(world, tank, { ...NO_ORDERS, forward: tick < 60 ? 0 : 1 }, []));
      expect(tank.place[1]).toBeGreaterThan(GROUND - CRATER_BLOCKS / 2 - 0.1);
    }
    expect(Math.hypot(tank.place[0] - 128, tank.place[2] - 128)).toBeGreaterThan(10);
    expect(tank.place[1]).toBeCloseTo(GROUND, 1);
  });

  it("lets fall what nothing holds up any more, and only that", () => {
    const world = wallOf(Material.air);
    world.fill({ from: [200, LEVEL, 200], to: [202, LEVEL + 8, 202] }, Material.wood);
    world.fill({ from: [196, LEVEL + 8, 196], to: [206, LEVEL + 12, 206] }, Material.brick);
    world.fill({ from: [203, LEVEL, 215], to: [204, LEVEL + 10, 216] }, Material.brick);
    const { broken, fallen } = shatter(world, asSentPlace([100.5, GROUND + 0.6, 100.5]), GRENADE.blast.power);
    expect(broken.every(({ material }) => material === Material.wood)).toBe(true);
    expect(fallen.filter(({ material }) => material === Material.brick)).toHaveLength(10 * 10 * 4);
    expect(world.topAt(200, 200)).toBe(LEVEL);
    expect(world.topAt(203, 215)).toBe(LEVEL + 10);
  });

  it("leaves nothing in the air, however much of the village is shot to pieces", () => {
    const world = village();
    for (const { place, power } of bursts()) {
      shatter(world, place, power);
    }
    // Another blast that breaks nothing finds nothing to fall either, wherever it is.
    for (const { place } of bursts()) {
      expect(shatter(world, place, 0)).toEqual({ broken: [], fallen: [] });
    }
    expect(world.changedChunks.length).toBeGreaterThan(10);
  });

  it("does the same to every world", () => {
    const [one, other] = [village(), village()];
    for (const { place, power } of bursts()) {
      shatter(one, place, power);
      shatter(other, place, power);
    }
    expect(other.changedChunks).toEqual(one.changedChunks);
    for (const chunk of one.changedChunks) {
      expect(other.checksum(chunk)).toBe(one.checksum(chunk));
    }
  });

  it("never breaks what lies deep", () => {
    const world = village();
    shatter(world, asSentPlace([228, 17, 132]), BOMB.blast.power);
    expect(world.materialAt(456, 34, 264)).toBe(Material.soil);
    expect(world.groundAt(456, 264) - CRATER_BLOCKS).toBeGreaterThan(34);
  });
});

describe("the damage to a chunk", () => {
  it("makes any other world the same, whatever has happened there", () => {
    const [battered, late, astray] = [village(), village(), village()];
    for (const { place, power } of bursts()) {
      shatter(battered, place, power);
    }
    shatter(astray, asSentPlace([256, VILLAGE_GROUND + 1, 160]), BOMB.blast.power);
    const touched = new Set([...battered.changedChunks, ...astray.changedChunks]);
    for (const chunk of touched) {
      const runs = battered.changesTo(chunk);
      for (const world of [late, astray]) {
        world.setChanges(chunk, runs);
        expect(world.checksum(chunk)).toBe(battered.checksum(chunk));
        expect(world.changesTo(chunk)).toEqual(runs);
      }
    }
  });

  it("is undone by a repair", () => {
    const [world, untouched] = [village(), village()];
    shatter(world, asSentPlace([256, VILLAGE_GROUND + 1, 160]), BOMB.blast.power);
    const [chunk = -1] = world.changedChunks;
    expect(world.checksum(chunk)).not.toBe(untouched.checksum(chunk));
    expect(world.repair()).toContain(chunk);
    expect(world.checksum(chunk)).toBe(untouched.checksum(chunk));
    expect(world.changedChunks).toEqual([]);
  });
});
