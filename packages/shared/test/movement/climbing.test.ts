import { describe, expect, it } from "vitest";

import { idle } from "#/combat/soldier.ts";
import { fallDamage } from "#/movement/falls.ts";
import { HULL, type Hull, hullAfter, keptOut, TANK_DECKS } from "#/movement/hulls.ts";
import type { Ladder } from "#/movement/ladders.ts";
import { type PlayerInput, type PlayerState, standingAt } from "#/movement/player.ts";
import { stepPlayer } from "#/movement/step-player.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

/** The surface of the test floor, in metres and in blocks. */
const FLOOR = 5;
const LEVEL = 10;
const EAST = -Math.PI / 2;
const WEST = Math.PI / 2;

const still = idle({ yaw: EAST, pitch: 0 }, { isCrouched: false });
const walk: PlayerInput = { ...still, forward: 1 };
const start: PlayerState = { ...standingAt([20, FLOOR, 20]), isGrounded: true };

/** A floor with a wall of so many blocks across the way east, from 22 m on. */
function walled(blocks: number, thickness = 2): VoxelWorld {
  const world = new VoxelWorld();
  world.fill({ from: [0, 0, 0], to: [200, LEVEL, 200] }, Material.soil);
  world.fill({ from: [44, LEVEL, 0], to: [44 + thickness, LEVEL + blocks, 200] }, Material.brick);
  return world;
}

type Play = { seconds: number; from?: PlayerState; hulls?: (tick: number) => readonly Hull[] };

/** The player after every tick. */
function play(world: VoxelWorld, input: PlayerInput, { seconds, from = start, hulls }: Play): PlayerState[] {
  const states = [from];
  for (let tick = 0; tick < Math.round(seconds * 60); tick += 1) {
    const around = hulls?.(tick) ?? [];
    states.push(keptOut(world, stepPlayer(world, states.at(-1) ?? from, input, around), around));
  }
  return states;
}

function end(states: readonly PlayerState[]): PlayerState {
  return states.at(-1) ?? start;
}

describe("vaulting", () => {
  it("gets over three blocks with a jump, but not over four", () => {
    const ends = [3, 4].map((blocks) => end(play(walled(blocks), { ...walk, jump: true }, { seconds: 3 })));
    expect(ends[0]?.feet[0]).toBeGreaterThan(25);
    expect(ends[1]?.feet[0]).toBeCloseTo(21.7);
  });

  it("is no higher jump where there is nothing to vault", () => {
    const highest = Math.max(...play(walled(1), { ...walk, jump: true }, { seconds: 0.5 }).map(({ feet }) => feet[1]));
    expect(highest - FLOOR).toBeLessThan(1.5);
  });
});

describe("a ladder", () => {
  const ladder: Ladder = { x: 43, z: 39, wall: [1, 0], bottom: LEVEL, top: LEVEL + 12 };

  function laddered(): VoxelWorld {
    const world = walled(12, 20);
    world.addLadder(ladder);
    return world;
  }
  const atWall: PlayerState = { ...start, feet: [21.6, FLOOR, 19.75] };

  it("leads straight up onto the roof", () => {
    const states = play(laddered(), walk, { seconds: 4, from: atWall });
    expect(end(states).feet[1]).toBe(FLOOR + 6);
    expect(end(states).isGrounded).toBe(true);
    const onTheWay = states.filter(({ feet }) => feet[1] > FLOOR + 0.5 && feet[1] < FLOOR + 5.5);
    expect(onTheWay.length).toBeGreaterThan(80);
    expect(Math.max(...onTheWay.map(({ feet }) => Math.abs(feet[2] - 19.75)))).toBeLessThan(0.01);
  });

  it("holds whoever lets go of the keys, and drops whoever jumps", () => {
    const world = laddered();
    const halfway = end(play(world, walk, { seconds: 1, from: atWall }));
    expect(end(play(world, still, { seconds: 2, from: halfway })).feet).toEqual(halfway.feet);
    expect(end(play(world, { ...still, jump: true }, { seconds: 0.4, from: halfway })).feet[1]).toBeLessThan(
      halfway.feet[1] - 1,
    );
  });

  it("catches whoever walks off the roof above it, and lets them down unhurt", () => {
    const world = laddered();
    const onRoof: PlayerState = { ...start, feet: [23, FLOOR + 6, 19.75] };
    const states = play(world, { ...walk, yaw: WEST }, { seconds: 3, from: onRoof });
    expect(end(states)).toMatchObject({ isGrounded: true });
    expect(end(states).feet[1]).toBe(FLOOR);
    expect(hurt(states)).toBe(0);
  });

  it("is of no use where its wall has gone", () => {
    const world = laddered().copy();
    for (const y of [3, 4, 5, 6]) {
      world.setBlock({ place: [44, LEVEL + y, 39], material: Material.air });
      world.setBlock({ place: [44, LEVEL + y, 38], material: Material.brick });
    }
    expect(end(play(world, walk, { seconds: 4, from: atWall })).feet[1]).toBeLessThan(FLOOR + 2);
  });
});

function hurt(states: readonly PlayerState[]): number {
  return states.slice(1).reduce((sum, state, index) => sum + fallDamage(states[index] ?? state, state), 0);
}

describe("a fall", () => {
  it.each([
    [1.2, 0, 0],
    [3, 0, 2],
    [6, 45, 55],
    [9, 95, 105],
  ])("from %d metres costs between %d and %d of the health", (metres, least, most) => {
    const damage = hurt(play(walled(0), still, { seconds: 3, from: standingAt([20, FLOOR + metres, 20]) }));
    expect(damage).toBeGreaterThanOrEqual(least);
    expect(damage).toBeLessThanOrEqual(most);
  });

  it("under a parachute costs nothing", () => {
    const from = { ...standingAt([20, FLOOR + 30, 20]), isParachuting: true };
    expect(hurt(play(walled(0), still, { seconds: 8, from }))).toBe(0);
  });
});

describe("a tank", () => {
  const parked: Hull = {
    tankId: 0,
    place: [24, FLOOR, 20],
    yaw: 0,
    pitch: 0,
    roll: 0,
    speed: 0,
    turn: 0,
    size: HULL,
    decks: TANK_DECKS,
  };

  it("is climbed with a jump and stood on", () => {
    const states = play(walled(0), { ...walk, jump: true }, { seconds: 1.05, hulls: () => [parked] });
    const onDeck = end(play(walled(0), still, { seconds: 1, from: end(states), hulls: () => [parked] }));
    expect(onDeck.isGrounded).toBe(true);
    expect(onDeck.feet[1]).toBeCloseTo(FLOOR + 1.7);
  });

  it("carries whoever stands on it, also while it turns", () => {
    const driven = { ...parked, speed: 8, turn: 0.5 };
    const behind: PlayerState = { ...start, feet: [24, FLOOR + 1.7, 22] };
    const states = play(walled(0), still, { seconds: 0.5, from: behind, hulls: (tick) => [pathOf(driven, tick)] });
    const hull = pathOf(driven, 30);
    const { feet, isGrounded } = end(states);
    expect(isGrounded).toBe(true);
    expect(Math.hypot(feet[0] - hull.place[0], feet[2] - hull.place[2])).toBeCloseTo(2, 1);
    expect(hull.place[2]).toBeLessThan(17);
  });
});

/** The hull after driving for so many ticks, one after the other as a tank does. */
function pathOf(hull: Hull, ticks: number): Hull {
  return Array.from({ length: ticks }).reduce<Hull>((moved) => hullAfter(moved, 1), hull);
}
