import { idle } from "@rookmarch/shared/combat/soldier";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { MAX_TICKS_BEHIND, Pawn } from "../src/match/pawn.ts";

const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [512, 10, 512] }, Material.soil);

const still = idle({ yaw: -Math.PI / 2, pitch: 0 }, { isCrouched: false });
const sprint: PlayerInput = { ...still, forward: 1, sprint: true };

function commands(first: number, count: number) {
  return {
    seenTick: 0,
    commands: Array.from({ length: count }, (_, index) => ({ sequence: first + index, input: sprint })),
  };
}

/** Plays 120 ticks, with as many commands before each as `arrivals` says for it. */
function play(arrivals: (tick: number) => number): Pawn {
  const pawn = new Pawn(0, [20, 5, 20], 0);
  let next = 1;
  for (let tick = 0; tick < 120; tick += 1) {
    const count = arrivals(tick);
    if (count > 0) {
      expect(pawn.queue(commands(next, count))).toBe(true);
      next += count;
    }
    pawn.step(world);
  }
  return pawn;
}

describe("a pawn", () => {
  const steady = play(() => 1);

  it("ends up in the same place however unevenly its commands arrive", () => {
    const bunched = play((tick) => (tick % 6 === 5 ? 6 : 0));
    expect(bunched.lastCommand).toBeGreaterThan(110);
    // Both have played the same number of commands once the last ones are through.
    for (let tick = 0; tick < 10; tick += 1) {
      bunched.step(world);
    }
    expect(bunched.lastCommand).toBe(120);
    expect(bunched.soldier).toEqual(steady.soldier);
  });

  it("goes no faster for sending more commands", () => {
    const cheat = play(() => 3);
    const allowance = (MAX_TICKS_BEHIND / 60) * 6.8;
    expect(cheat.soldier.body.feet[0]).toBeLessThanOrEqual(steady.soldier.body.feet[0] + allowance);
  });

  it("falls to the ground when nothing is heard from its player", () => {
    const pawn = new Pawn(0, [20, 8, 20], 0);
    pawn.queue(commands(1, 1));
    for (let tick = 0; tick < 120; tick += 1) {
      pawn.step(world);
    }
    expect(pawn.soldier.body).toMatchObject({ velocity: [0, 0, 0], isGrounded: true });
    expect(pawn.soldier.body.feet[1]).toBe(5);
    expect(pawn.lastCommand).toBe(1);
  });

  it("refuses commands that repeat or skip a number", () => {
    const pawn = new Pawn(0, [20, 5, 20], 0);
    expect(pawn.queue(commands(1, 2))).toBe(true);
    expect(pawn.queue(commands(2, 1))).toBe(false);
    expect(pawn.queue(commands(4, 1))).toBe(false);
    expect(pawn.queue(commands(1, 0))).toBe(false);
    expect(pawn.queue(commands(3, 1))).toBe(true);
  });
});
