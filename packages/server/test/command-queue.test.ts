import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { freshSoldier, idle, type Soldier, stepSoldier } from "@rookmarch/shared/combat/soldier";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import { Team } from "@rookmarch/shared/team";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { CommandQueue, MAX_TICKS_BEHIND } from "../src/match/command-queue.ts";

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

/** Plays 130 ticks. For the first 120, as many commands arrive before each as `arrivals` says for it. */
function play(arrivals: (tick: number) => number): { queue: CommandQueue; soldier: Soldier } {
  const queue = new CommandQueue();
  let soldier = freshSoldier([20, 5, 20], PRESETS[Trade.rifleman][Team.allies]);
  let next = 1;
  for (let tick = 0; tick < 130; tick += 1) {
    const count = tick < 120 ? arrivals(tick) : 0;
    if (count > 0) {
      expect(queue.add(commands(next, count))).toBe(true);
      next += count;
    }
    for (const { input } of queue.next()) {
      ({ soldier } = stepSoldier(world, soldier, input, []));
    }
  }
  return { queue, soldier };
}

describe("a queue of commands", () => {
  const steady = play(() => 1);

  it("leads to the same place however unevenly the commands arrive", () => {
    const bunched = play((tick) => (tick % 6 === 5 ? 6 : 0));
    expect(bunched.queue.lastCommand).toBe(120);
    expect(bunched.soldier).toEqual(steady.soldier);
  });

  it("goes no faster for more commands", () => {
    const cheat = play(() => 3);
    const allowance = ((MAX_TICKS_BEHIND + 10) / 60) * 6.8;
    expect(cheat.soldier.body.feet[0]).toBeLessThanOrEqual(steady.soldier.body.feet[0] + allowance);
  });

  it("does not leave a player behind for good when the match loses time again and again", () => {
    const queue = new CommandQueue();
    let sent = 0;
    for (let stall = 0; stall < 6; stall += 1) {
      // The match stands still for as long as the player takes to send these.
      expect(queue.add(commands(sent + 1, 12))).toBe(true);
      sent += 12;
      for (let tick = 0; tick < 60; tick += 1) {
        sent += 1;
        expect(queue.add(commands(sent, 1))).toBe(true);
        queue.next();
      }
      expect(sent - queue.lastCommand).toBeLessThanOrEqual(3);
    }
  });

  it("tells when nothing has been heard for a quarter of a second, but not before the first command", () => {
    const queue = new CommandQueue();
    const silentAfter = (ticks: number): boolean => {
      for (let tick = 0; tick < ticks; tick += 1) {
        queue.next();
      }
      return queue.isSilent;
    };
    expect(silentAfter(100)).toBe(false);
    queue.add(commands(1, 1));
    expect(silentAfter(1 + MAX_TICKS_BEHIND)).toBe(false);
    expect(silentAfter(1)).toBe(true);
    expect(queue.lastCommand).toBe(1);
  });

  it("refuses commands that repeat or skip a number", () => {
    const queue = new CommandQueue();
    expect(queue.add(commands(1, 2))).toBe(true);
    expect(queue.add(commands(2, 1))).toBe(false);
    expect(queue.add(commands(4, 1))).toBe(false);
    expect(queue.add(commands(1, 0))).toBe(false);
    expect(queue.add(commands(3, 1))).toBe(true);
  });
});
