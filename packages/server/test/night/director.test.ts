import { type Area, type Breach, BreachKind } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { lurks, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Director } from "#/night/director.ts";
import { Horde, type Prey } from "#/night/horde.ts";
import { HordeGrid } from "#/night/horde-grid.ts";

const GROUND = 20;
const AREA: Area = { x: 0, z: 0, width: 60, depth: 60 };

function placed(x: number, z: number): Position {
  return [x, GROUND / 2, z];
}

const someone: Prey = { id: 1, feet: placed(30.5, 30.5), yaw: 0, noise: 0 };

/** One at each turn of a clock around somebody, near and far. */
const BREACHES: readonly Breach[] = Array.from({ length: 24 }, (_, index) => {
  const [turn, metres] = [(index / 12) * Math.PI * 2, index < 12 ? 12 : 20];
  const feet = placed(30.5 + Math.round(Math.cos(turn) * metres), 30.5 + Math.round(Math.sin(turn) * metres));
  return { kind: BreachKind.ground, feet, yaw: 0 };
});

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

function open(wave: number, people: number, prey: readonly Prey[] = [someone]) {
  const world = new VoxelWorld(() => GROUND);
  world.fill({ from: [0, 0, 0], to: [200, GROUND, 200] }, Material.soil);
  const grid = new HordeGrid(world, AREA);
  const random = seeded(11);
  const horde = new Horde(world, grid, random);
  horde.scout(prey);
  const director = new Director(BREACHES, grid, horde, random);
  director.begin(wave, people);
  return { horde, director, grid };
}

describe("the director", () => {
  it("lets the first ones come at once, and from all sides", () => {
    const { horde, director } = open(1, 1);
    for (let tick = 0; tick < 8 * TICKS_PER_SECOND; tick += 1) {
      director.step([someone], tick);
    }
    const quarters = new Set(
      Array.from(
        horde.zombies,
        ({ feet }) => `${feet[0] > 30.5 ? "east" : "west"} ${feet[2] > 30.5 ? "south" : "north"}`,
      ),
    );
    expect(horde.size).toBeGreaterThanOrEqual(10);
    expect(quarters.size).toBe(4);
  });

  it("never uses the same way in twice in a row, nor one that somebody stands on", () => {
    const [first] = BREACHES;
    const near = { ...someone, feet: first?.feet ?? someone.feet };
    const { horde, director } = open(1, 1, [near]);
    const seen: string[] = [];
    for (let tick = 0; tick < 10 * TICKS_PER_SECOND; tick += 1) {
      const before = horde.size;
      director.step([near], tick);
      if (horde.size > before) {
        seen.push((Array.from(horde.zombies).at(-1)?.feet ?? []).join());
      }
    }
    expect(seen).not.toContain(near.feet.join());
    expect(seen.some((place, index) => place === seen[index - 1])).toBe(false);
  });

  it("hides those that want to be found where nobody looks", () => {
    const { horde, director } = open(5, 1);
    for (let tick = 0; tick < 30 * TICKS_PER_SECOND; tick += 1) {
      director.step([someone], tick);
    }
    const hidden = Array.from(horde.zombies).filter(({ kind }) => lurks(kind));
    expect(hidden.length).toBeGreaterThan(1);
    // They look to the north.
    expect(hidden.every(({ feet }) => !(feet[2] < 30.5 && Math.abs(feet[0] - 30.5) < 30.5 - feet[2]))).toBe(true);
  });

  it("fits the company to so many people", () => {
    for (const [people, kind] of [
      [1, ZombieKind.leaper],
      [2, ZombieKind.leaper],
    ] as const) {
      const { horde, director } = open(1, people);
      director.ambush(2, kind, [someone]);
      expect(horde.size).toBe(people === 1 ? 0 : 2);
    }
  });

  it("sends those again who have lost their way", () => {
    const { horde, director } = open(1, 1);
    director.clear();
    horde.raise({ kind: ZombieKind.guest, feet: placed(1.5, 1.5), yaw: 0, hasHelmet: false }, 100);
    const lost = Array.from({ length: 10 * TICKS_PER_SECOND }, (_, tick) => director.step([someone], tick).lost).flat();
    expect(lost.length).toBeGreaterThan(0);
  });
});
