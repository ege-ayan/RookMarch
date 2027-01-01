import { describe, expect, it } from "vitest";

import { idle } from "#/combat/soldier.ts";
import { type PlayerInput, type PlayerState, standingAt } from "#/movement/player.ts";
import { PARACHUTE_OPENS_AT, stepPlayer } from "#/movement/step-player.ts";
import { Material } from "#/world/material.ts";
import { type BlockBox, VoxelWorld } from "#/world/voxel-world.ts";

/** The surface of the test floor, in metres. */
const FLOOR = 5;
const EAST = -Math.PI / 2;

const still = idle({ yaw: EAST, pitch: 0 }, { isCrouched: false });
const walk: PlayerInput = { ...still, forward: 1 };
const sprint: PlayerInput = { ...walk, sprint: true };

/** A floor with boxes on it. A box's `y` counts blocks from the floor. */
function floorWith(...boxes: BlockBox[]): VoxelWorld {
  const world = new VoxelWorld();
  world.fill({ from: [0, 0, 0], to: [200, FLOOR * 2, 200] }, Material.soil);
  for (const { from, to } of boxes) {
    world.fill(
      { from: [from[0], from[1] + FLOOR * 2, from[2]], to: [to[0], to[1] + FLOOR * 2, to[2]] },
      Material.brick,
    );
  }
  return world;
}

/** A player on the floor in the middle of an empty stretch, facing east. */
const start: PlayerState = { ...standingAt([20, FLOOR, 20]), isGrounded: true };

function run(world: VoxelWorld, input: PlayerInput, seconds: number, from = start): PlayerState {
  let state = from;
  for (let tick = 0; tick < Math.round(seconds * 60); tick += 1) {
    state = stepPlayer(world, state, input);
  }
  return state;
}

function highest(world: VoxelWorld, input: PlayerInput, from = start): number {
  let state = from;
  let top = state.feet[1];
  for (let tick = 0; tick < 60; tick += 1) {
    state = stepPlayer(world, state, { ...input, jump: tick === 0 });
    top = Math.max(top, state.feet[1]);
  }
  return top - FLOOR;
}

describe("wading", () => {
  it("is slower than walking beside the stream", () => {
    const world = floorWith();
    world.fill({ from: [0, FLOOR * 2 - 1, 39], to: [200, FLOOR * 2, 42] }, Material.water);
    const [dry, wet] = [20, 45].map((z) => run(world, sprint, 2, { ...start, feet: [20, FLOOR, z] }).feet[0] - 20);
    expect((dry ?? 0) / (wet ?? 1)).toBeCloseTo(0.6, 1);
  });
});

describe("walking on open ground", () => {
  const world = floorWith();

  it("goes the way the player faces, and sprinting is faster", () => {
    const walked = run(world, walk, 2);
    const sprinted = run(world, sprint, 2);
    expect(walked.feet[0] - 20).toBeCloseTo(9, 0);
    expect(sprinted.feet[0]).toBeGreaterThan(walked.feet[0] + 4);
    expect(walked.feet[2]).toBeCloseTo(20);
    expect(walked.feet[1]).toBe(FLOOR);
    expect(run(world, { ...walk, yaw: 0 }, 1).feet[2]).toBeLessThan(20);
    expect(run(world, { ...still, right: 1, yaw: 0 }, 1).feet[0]).toBeGreaterThan(20);
  });

  it("is no faster diagonally", () => {
    const { velocity } = run(world, { ...walk, right: 1 }, 1);
    expect(Math.hypot(velocity[0], velocity[2])).toBeCloseTo(4.5);
  });

  it("stops soon after the keys are let go", () => {
    const { velocity } = run(world, still, 0.2, run(world, sprint, 1));
    expect(velocity).toEqual([0, 0, 0]);
  });
});

describe("falling and jumping", () => {
  it("lands on the floor at any speed", () => {
    const state = run(floorWith(), still, 5, standingAt([20, 60, 20]));
    expect(state).toMatchObject({ feet: [20, FLOOR, 20], isGrounded: true });
  });

  it("jumps onto two blocks but not onto three", () => {
    const top = highest(floorWith(), still);
    expect(top).toBeGreaterThan(1);
    expect(top).toBeLessThan(1.5);
  });

  it("stops at a ceiling", () => {
    const world = floorWith({ from: [30, 4, 30], to: [50, 5, 50] });
    expect(highest(world, still)).toBeCloseTo(0.2);
  });
});

describe("obstacles", () => {
  it("stops at a wall and slides along it", () => {
    const world = floorWith({ from: [44, 0, 0], to: [46, 6, 200] });
    const state = run(world, { ...sprint, right: 1 }, 2);
    expect(state.feet[0]).toBeCloseTo(22 - 0.3);
    expect(state.feet[2]).toBeGreaterThan(24);
    expect(state.velocity[0]).toBe(0);
  });

  it("climbs and descends stairs without leaving the ground", () => {
    const world = floorWith(
      ...Array.from(
        { length: 6 },
        (_, step): BlockBox => ({ from: [44 + step * 2, step, 30], to: [64 - step * 2, step + 1, 50] }),
      ),
    );
    let state = start;
    let top = 0;
    for (let tick = 0; tick < 240; tick += 1) {
      state = stepPlayer(world, state, walk);
      expect(state.isGrounded).toBe(true);
      top = Math.max(top, state.feet[1]);
    }
    expect(top).toBe(FLOOR + 2.5);
    expect(state.feet[1]).toBe(FLOOR);
    expect(state.feet[0]).toBeGreaterThan(33);
  });

  it("does not step onto two blocks without a jump", () => {
    const state = run(floorWith({ from: [44, 0, 30], to: [60, 2, 50] }), sprint, 2);
    expect(state.feet[0]).toBeCloseTo(21.7);
    expect(state.feet[1]).toBe(FLOOR);
  });
});

describe("crouching", () => {
  const tunnel = floorWith({ from: [44, 3, 30], to: [60, 8, 50] });

  it("fits where standing does not", () => {
    expect(run(tunnel, walk, 3).feet[0]).toBeCloseTo(21.7);
    expect(run(tunnel, { ...walk, crouch: true }, 3).feet[0]).toBeGreaterThan(25);
  });

  it("lasts until there is room to stand", () => {
    const inside = run(tunnel, { ...walk, crouch: true }, 2);
    expect(run(tunnel, still, 1, inside).isCrouched).toBe(true);
    expect(run(tunnel, walk, 5, inside)).toMatchObject({ isCrouched: false, isGrounded: true });
  });
});

describe("lying", () => {
  const crawl: PlayerInput = { ...walk, prone: true };
  const gap = floorWith({ from: [44, 2, 30], to: [50, 8, 50] });

  it("gets through a gap that is too low to crouch in, but slowly", () => {
    expect(run(gap, { ...walk, crouch: true }, 6).feet[0]).toBeCloseTo(21.7);
    expect(run(gap, crawl, 6).feet[0]).toBeGreaterThan(25);
    expect(run(floorWith(), crawl, 2).feet[0]).toBeLessThan(22.5);
  });

  it("lasts until there is room to get up", () => {
    const inside = run(gap, crawl, 3);
    expect(run(gap, still, 1, inside)).toMatchObject({ isProne: true, isCrouched: true });
    expect(run(gap, walk, 6, inside)).toMatchObject({ isProne: false, isCrouched: false });
  });

  it("is for the ground only, and keeps whoever does it from jumping and leaning", () => {
    const aloft = { ...start, feet: [20, FLOOR + 3, 20], isGrounded: false } as const;
    expect(run(floorWith(), crawl, 0.1, aloft).isProne).toBe(false);
    expect(highest(floorWith(), crawl, run(floorWith(), crawl, 0.5))).toBe(0);
    expect(run(floorWith(), { ...crawl, lean: 1 }, 1).lean).toEqual([0, 0]);
  });
});

describe("a parachute", () => {
  const jumper: PlayerState = { ...standingAt([20, FLOOR + 80, 20]), hasParachute: true };

  /** How high above the floor it opens. */
  function openedAt(inputAt: (tick: number) => PlayerInput): number {
    let state = jumper;
    for (let tick = 0; tick < 600 && !state.isParachuting; tick += 1) {
      state = stepPlayer(floorWith(), state, inputAt(tick));
    }
    return state.feet[1] - FLOOR;
  }

  it("opens when it is asked to, or by itself just in time for a soft landing", () => {
    expect(openedAt((tick) => ({ ...still, jump: tick === 30 }))).toBeGreaterThan(70);
    expect(openedAt(() => still)).toBeCloseTo(PARACHUTE_OPENS_AT, -1);
    let fastest = 0;
    let state = jumper;
    for (let tick = 0; tick < 1200 && !state.isGrounded; tick += 1) {
      state = stepPlayer(floorWith(), state, still);
      fastest = state.feet[1] - FLOOR < 5 ? Math.min(fastest, state.velocity[1]) : fastest;
    }
    expect(state).toMatchObject({ isGrounded: true, isParachuting: false, hasParachute: false });
    expect(fastest).toBeGreaterThan(-6);
  });
});
