import type { Breach } from "@rookmarch/shared/destruction/shatter";
import { crushedOnTheMove } from "@rookmarch/shared/vehicles/footprint";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { Material } from "@rookmarch/shared/world/material";
import { type Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { beforeEach, describe, expect, it } from "vitest";

import { Ruins } from "#/play/ruins.ts";

const WALL: Parameters<VoxelWorld["fill"]>[0] = { from: [40, 4, 30], to: [41, 9, 50] };
const EAST = -Math.PI / 2;
/** Its front is in the wall. */
const tank = { ...parkedTank([17.8, 2, 20], EAST), speed: 6 };

let world: VoxelWorld;
let server: VoxelWorld;
let foreseen: Breach[];
let mistaken: Block[];
let ruins: Ruins;

beforeEach(() => {
  [world, server] = [worldWithWall(), worldWithWall()];
  [foreseen, mistaken] = [[], []];
  ruins = new Ruins(world, {
    replaced: () => undefined,
    isAstray: () => undefined,
    foreseen: (breach) => {
      foreseen.push(breach);
    },
    mistaken: (blocks) => {
      mistaken.push(...blocks);
    },
  });
});

describe("a wall in the way of the player's own tank", () => {
  it("breaks at once, and the server's word shows nothing for a second time", () => {
    ruins.foresee(1, tank);
    expect(standing(world)).toBeLessThan(standing(server));
    expect(foreseen).toHaveLength(1);
    const places = crushedOnTheMove(server, tank).map(({ place }) => place);
    expect(ruins.crush({ places })).toEqual({ broken: [], fallen: [] });
    ruins.settle(1);
    expect(mistaken).toEqual([]);
    expect(standing(world)).toBeLessThan(standing(server));
  });

  it("stands again if the server never breaks it", () => {
    ruins.foresee(1, tank);
    ruins.settle(1);
    expect(standing(world)).toBe(standing(server));
    expect(mistaken.length).toBeGreaterThan(0);
  });

  it("is broken only once when commands are played again", () => {
    ruins.foresee(1, tank);
    const left = standing(world);
    ruins.retrace(() => {
      ruins.foresee(1, tank);
    });
    expect(standing(world)).toBe(left);
    expect(foreseen).toHaveLength(1);
    expect(mistaken).toEqual([]);
  });

  it("does not make the world look different from the server's", () => {
    ruins.foresee(1, tank);
    for (let chunk = 0; chunk < 64; chunk += 1) {
      ruins.check({ chunk, checksum: server.checksum(chunk) });
    }
    expect(ruins.replacements).toBe(0);
  });
});

function worldWithWall(): VoxelWorld {
  const built = new VoxelWorld();
  built.fill({ from: [0, 0, 0], to: [80, 4, 80] }, Material.soil);
  built.fill(WALL, Material.brick);
  return built;
}

function standing(of: VoxelWorld): number {
  let count = 0;
  for (let y = WALL.from[1]; y < WALL.to[1]; y += 1) {
    for (let z = WALL.from[2]; z < WALL.to[2]; z += 1) {
      count += of.materialAt(WALL.from[0], y, z) === Material.air ? 0 : 1;
    }
  }
  return count;
}
