import { describe, expect, it } from "vitest";

import { bulletTowards, firedBullet, flown, headingOf } from "#/combat/bullet.ts";
import { BodyPart, firstBodyPart } from "#/combat/hit-boxes.ts";
import { damageAt, LOADED_RIFLE, RIFLE, stepRifle } from "#/combat/rifle.ts";
import { freshSoldier, idle, stepSoldier } from "#/combat/soldier.ts";
import type { PlayerInput } from "#/movement/player.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const still = idle({ yaw: 0, pitch: 0 }, { isCrouched: false });

/** Plays these inputs and tells at which ticks the rifle fired, and how it ended up. */
function play(inputs: readonly PlayerInput[]) {
  let state = LOADED_RIFLE;
  const shots = inputs.flatMap((input, tick) => {
    const step = stepRifle(state, input);
    state = step.state;
    return step.hasFired ? [tick] : [];
  });
  return { shots, state };
}

function during(ticks: number, inputAt: (tick: number) => Partial<PlayerInput>): PlayerInput[] {
  return Array.from({ length: ticks }, (_, tick) => ({ ...still, ...inputAt(tick) }));
}

describe("the rifle", () => {
  it("fires once for each pull of the trigger", () => {
    expect(play(during(120, () => ({ fire: true }))).shots).toEqual([0]);
  });

  it("fires no faster than it can, and reloads by itself when it is empty", () => {
    const { shots } = play(during(400, (tick) => ({ fire: tick % 2 === 0 })));
    const gaps = shots.slice(1).map((tick, index) => tick - (shots[index] ?? 0));
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(RIFLE.ticksPerShot);
    expect(shots[7]).toBeLessThan(130);
    expect(shots[8]).toBeGreaterThan((shots[7] ?? 0) + RIFLE.reloadTicks);
  });

  it("is full after a reload, which only starts when rounds are missing", () => {
    expect(play(during(5, () => ({ reload: true }))).state.reloadTicks).toBe(0);
    const reloading = during(20 + RIFLE.reloadTicks, (tick) => ({ fire: tick === 0, reload: tick === 19 }));
    expect(play(reloading.slice(0, -1)).state.rounds).toBe(7);
    expect(play(reloading).state).toEqual(LOADED_RIFLE);
  });

  it("loses force only with distance", () => {
    expect([10, 80, 140, 200, 500].map(damageAt)).toEqual([50, 50, 42.5, 35, 35]);
  });

  it("does nothing in the hands of the dead", () => {
    const world = new VoxelWorld();
    world.fill({ from: [0, 0, 0], to: [40, 10, 40] }, Material.soil);
    const dead = { ...freshSoldier([10, 5, 10]), isAlive: false };
    const { soldier, hasFired } = stepSoldier(world, dead, { ...still, fire: true, forward: 1 });
    expect(hasFired).toBe(false);
    expect(soldier.body.feet).toEqual([10, 5, 10]);
  });
});

describe("a bullet", () => {
  it("drops by less than half a metre on 200 m", () => {
    let bullet = bulletTowards([0, 10, 0], 0, 0);
    while (bullet.position[2] > -200) {
      bullet = flown(bullet);
    }
    expect(bullet.position[1]).toBeLessThan(9.75);
    expect(bullet.position[1]).toBeGreaterThan(9.5);
  });

  it("tells which way it flies", () => {
    const { yaw, pitch } = headingOf(bulletTowards([0, 0, 0], 2.5, -0.7));
    expect(yaw).toBeCloseTo(2.5, 9);
    expect(pitch).toBeCloseTo(-0.7, 9);
  });

  it("goes where the sights point, and strays from the hip but never beyond its cone", () => {
    const { body } = { body: { ...freshSoldier([0, 0, 0]).body, isGrounded: true } };
    const strayOf = (aim: boolean) =>
      Array.from({ length: 200 }, (_, sequence) => {
        const { velocity } = firedBullet(3, body, { sequence, input: { ...still, aim } });
        return Math.hypot(velocity[0], velocity[1]) / RIFLE.muzzleSpeed;
      });
    expect(Math.max(...strayOf(true))).toBeLessThan(0.001);
    const fromHip = strayOf(false);
    expect(Math.max(...fromHip)).toBeLessThan(0.0221);
    expect(fromHip.reduce((sum, stray) => sum + stray, 0) / 200).toBeCloseTo((0.022 * 2) / 3, 2);
  });
});

describe("a body", () => {
  // Looks along -x, so its left side is towards +z.
  const target = { feet: [10, 0, 10] as const, yaw: Math.PI / 2, isCrouched: false };
  const partAt = (height: number, z = 10, isCrouched = false) =>
    firstBodyPart({ ...target, isCrouched }, [0, height, z], [20, height, z]);

  it("is hit where the bullet meets it", () => {
    expect([1.6, 1.25, 0.9, 0.3].map((height) => partAt(height)?.part)).toEqual([
      BodyPart.head,
      BodyPart.chest,
      BodyPart.stomach,
      BodyPart.limb,
    ]);
    expect(partAt(1.2, 10.25)?.part).toBe(BodyPart.limb);
    expect(partAt(1.6)?.share).toBeCloseTo(0.49, 2);
  });

  it("is missed over the head, beside it, and above someone crouching", () => {
    expect(partAt(1.9)).toBeNull();
    expect(partAt(1.2, 10.4)).toBeNull();
    expect(partAt(1.6, 10, true)).toBeNull();
    expect(partAt(1.1, 10, true)?.part).toBe(BodyPart.head);
  });
});
