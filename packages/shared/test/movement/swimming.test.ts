import { describe, expect, it } from "vitest";

import { ARSENAL, Weapon } from "#/combat/arsenal.ts";
import { blastDamage } from "#/combat/blast.ts";
import { chestOf, firstBodyPart } from "#/combat/hit-boxes.ts";
import { PRESETS, Trade } from "#/combat/loadouts.ts";
import { eyesOf, freshSoldier, idle, type Soldier, stepSoldier } from "#/combat/soldier.ts";
import { healthAfterFall } from "#/movement/falls.ts";
import { type PlayerInput, type PlayerState, standingAt } from "#/movement/player.ts";
import { stepPlayer } from "#/movement/step-player.ts";
import { isDeepAt, isDiving, isSwimming, MOST_AIR_TICKS, sunkFeet } from "#/movement/swimming.ts";
import { Team } from "#/team.ts";
import { Material } from "#/world/material.ts";
import { firstBlock } from "#/world/raycast.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

/** The surface of the ground and of the water, in metres. */
const SURFACE = 5;
/** Water lies between these places along x, in metres. */
const LAKE = { from: 20, to: 40 } as const;
const EAST = -Math.PI / 2;

const still = idle({ yaw: EAST, pitch: 0 }, { isCrouched: false });
const ahead: PlayerInput = { ...still, forward: 1 };
const dive: PlayerInput = { ...still, crouch: true };

/** A lake whose eastern bank is a wall of so many blocks. */
function lake(quay = 0): VoxelWorld {
  const world = new VoxelWorld();
  world.fill({ from: [0, 0, 0], to: [200, SURFACE * 2, 200] }, Material.soil);
  world.fill({ from: [LAKE.from * 2, SURFACE * 2 - 1, 0], to: [LAKE.to * 2, SURFACE * 2, 200] }, Material.water);
  if (quay > 0) {
    world.fill({ from: [LAKE.to * 2, SURFACE * 2, 0], to: [200, SURFACE * 2 + quay, 200] }, Material.stone);
  }
  return world;
}

function run(world: VoxelWorld, input: PlayerInput, seconds: number, from: PlayerState): PlayerState {
  let state = from;
  for (let tick = 0; tick < Math.round(seconds * 60); tick += 1) {
    state = stepPlayer(world, state, input);
  }
  return state;
}

function on(x: number): PlayerState {
  return { ...standingAt([x, SURFACE, 50]), isGrounded: true };
}

/** Somebody who has been in the middle of the lake for a while. */
function afloat(world: VoxelWorld): PlayerState {
  return run(world, still, 1, on(30));
}

describe("deep water", () => {
  it("begins a step away from a bank, but right at the foot of a quay", () => {
    expect([19, 20.5, 22, 39.5].map((x) => isDeepAt(lake(), [x, SURFACE, 50]))).toEqual([false, false, true, false]);
    expect(isDeepAt(lake(3), [39.5, SURFACE, 50])).toBe(true);
  });

  it("carries a swimmer with their eyes just above it", () => {
    const state = afloat(lake());
    expect(isSwimming(state)).toBe(true);
    expect(isDiving(state)).toBe(false);
    expect(state.feet[1]).toBe(SURFACE);
    const height = eyesOf(state)[1] - SURFACE;
    expect(height).toBeGreaterThan(0.1);
    expect(height).toBeLessThan(0.4);
  });

  it("lets go of whoever reaches the bank", () => {
    const world = lake();
    const state = run(world, ahead, 6, on(30));
    expect(state.feet[0]).toBeGreaterThan(LAKE.to);
    expect(state.sink).toBe(0);
  });

  it("breaks a fall that would kill on the ground", () => {
    const world = lake();
    const healthAfter = (x: number): number => {
      let [state, health]: [PlayerState, number] = [standingAt([x, SURFACE + 14, 50]), 100];
      while (!state.isGrounded) {
        const next = stepPlayer(world, state, still);
        health = healthAfterFall(state, next, health);
        state = next;
      }
      return health;
    };
    expect([healthAfter(10), healthAfter(30)]).toEqual([0, 100]);
  });
});

describe("swimming", () => {
  it("is slower than wading, and a sprint helps only a little", () => {
    const world = lake();
    const metresIn = (input: PlayerInput): number => run(world, input, 3, afloat(world)).feet[0] - 30;
    const [usual, fast, under] = [ahead, { ...ahead, sprint: true }, { ...ahead, crouch: true }].map(metresIn);
    expect(usual).toBeGreaterThan(5);
    expect(usual).toBeLessThan(4.5 * 0.6 * 3);
    expect(fast).toBeGreaterThan(usual ?? 0);
    expect(under).toBeLessThan(usual ?? 0);
  });

  it("allows no jump, but a swimmer climbs out on a quay", () => {
    const [world, state] = [lake(3), afloat(lake(3))];
    expect(run(world, { ...still, jump: true }, 0.3, state).feet[1]).toBe(SURFACE);
    const landed = run(world, { ...ahead, jump: true }, 6, state);
    expect(landed.feet[0]).toBeGreaterThan(LAKE.to);
    expect(run(world, still, 1, landed).feet[1]).toBe(SURFACE + 1.5);
  });

  it("leaves no hand for a weapon", () => {
    const world = lake();
    const loadout = PRESETS[Trade.rifleman][Team.allies];
    let soldier: Soldier = { ...freshSoldier([30, SURFACE, 50], loadout), body: afloat(world) };
    const fired = new Set<Weapon | null>();
    for (let tick = 0; tick < 120; tick += 1) {
      const input = { ...still, fire: tick % 20 < 10, utility: tick > 60, reload: true };
      const step = stepSoldier(world, soldier, input, []);
      soldier = step.soldier;
      fired.add(step.fired);
    }
    expect(Array.from(fired)).toEqual([null]);
    expect([soldier.arms.first.reloadTicks, soldier.arms.throwTicks]).toEqual([0, 0]);
  });
});

describe("a dive", () => {
  it("takes the eyes under water for as long as the breath lasts", () => {
    const world = lake();
    let state = afloat(world);
    let ticks = 0;
    state = run(world, dive, 0.5, state);
    expect(isDiving(state)).toBe(true);
    expect(eyesOf(state)[1]).toBeLessThan(SURFACE - 0.3);
    while (isDiving(state) && ticks < MOST_AIR_TICKS * 2) {
      state = stepPlayer(world, state, dive);
      ticks += 1;
    }
    expect(ticks).toBeGreaterThan(MOST_AIR_TICKS * 0.9);
    expect(ticks).toBeLessThanOrEqual(MOST_AIR_TICKS);
  });

  it("begins again only after a proper breath", () => {
    const world = lake();
    const breathless = { ...afloat(world), airTicks: 0 };
    expect(isDiving(run(world, dive, 0.3, breathless))).toBe(false);
    expect(isDiving(run(world, dive, 1.5, breathless))).toBe(true);
  });

  it("is over once the key is let go", () => {
    const world = lake();
    const state = run(world, still, 1, run(world, dive, 1, afloat(world)));
    expect([isSwimming(state), isDiving(state)]).toEqual([true, false]);
  });
});

describe("a shot at somebody in the water", () => {
  const world = lake();
  const from = [10, SURFACE + 1.6, 50] as const;

  function targetOf(state: PlayerState) {
    const { isCrouched } = state;
    return { feet: sunkFeet(state), yaw: 0, isCrouched, isSwimming: isSwimming(state) };
  }

  it("meets the head of a swimmer and nothing else", () => {
    const target = targetOf(afloat(world));
    const head = chestOf(target);
    expect(firstBlock(world, from, head)).toBeNull();
    expect(firstBodyPart(target, from, [head[0] + 1, head[1] - 0.05, head[2]])).not.toBeNull();
    expect(firstBlock(world, from, [30, SURFACE - 0.5, 50])).not.toBeNull();
  });

  it("does not reach a diver, and neither does a blast", () => {
    const target = targetOf(run(world, dive, 1, afloat(world)));
    expect(firstBlock(world, from, chestOf(target))).not.toBeNull();
    const { blast } = ARSENAL[Weapon.grenade];
    expect(blast === null ? null : blastDamage(world, blast, [30, SURFACE + 0.2, 51], target)).toBe(0);
  });
});
