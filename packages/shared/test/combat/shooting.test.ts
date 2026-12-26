import { describe, expect, it } from "vitest";

import { ARSENAL, type Firearm, LAUNCHER, MACHINE_GUN, RIFLE, Weapon } from "#/combat/arsenal.ts";
import { blastDamage } from "#/combat/blast.ts";
import { bulletTowards, firedBullet, flown } from "#/combat/bullet.ts";
import { damageAt, loaded, stepFirearm } from "#/combat/firearm.ts";
import { BodyPart, firstBodyPart } from "#/combat/hit-boxes.ts";
import {
  DRAW_TICKS,
  FULL_HEALTH,
  freshSoldier,
  idle,
  PRIMARY_WEAPONS,
  rearmed,
  stepSoldier,
} from "#/combat/soldier.ts";
import { lookAlong } from "#/movement/angles.ts";
import { type PlayerInput, Slot } from "#/movement/player.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const still = idle({ yaw: 0, pitch: 0 }, { isCrouched: false });

/** Plays these inputs and tells at which ticks the weapon fired, and how it ended up. */
function play(inputs: readonly PlayerInput[], firearm: Firearm = RIFLE) {
  let state = loaded(firearm);
  const shots = inputs.flatMap((input, tick) => {
    const step = stepFirearm(firearm, state, input);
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
    expect(play(reloading).state).toEqual(loaded(RIFLE));
  });

  it("loses force only with distance", () => {
    expect([10, 80, 140, 200, 500].map((metres) => damageAt(RIFLE.force, metres))).toEqual([50, 50, 42.5, 35, 35]);
  });

  it("does nothing in the hands of the dead", () => {
    const world = new VoxelWorld();
    world.fill({ from: [0, 0, 0], to: [40, 10, 40] }, Material.soil);
    const dead = { ...freshSoldier([10, 5, 10], Weapon.rifle), isAlive: false };
    const { soldier, fired } = stepSoldier(world, dead, { ...still, fire: true, forward: 1 }, []);
    expect(fired).toBeNull();
    expect(soldier.body.feet).toEqual([10, 5, 10]);
  });
});

describe("other weapons", () => {
  it.each(PRIMARY_WEAPONS)("kill about as fast as each other up close (%i)", (weapon) => {
    const { force, magazine } = ARSENAL[weapon];
    const { shots } = play(
      during(120, (tick) => ({ fire: ARSENAL[weapon].isAutomatic || tick % 2 === 0 })),
      ARSENAL[weapon],
    );
    const hits = Math.ceil(FULL_HEALTH / (force === null ? 0 : damageAt(force, 10)));
    expect(hits).toBeLessThan(magazine);
    const milliseconds = ((shots[hits - 1] ?? 0) * 1000) / 60;
    expect(milliseconds).toBeGreaterThan(200);
    expect(milliseconds).toBeLessThan(300);
  });

  it("are handed out loaded, and leave the rest as it was", () => {
    const soldier = freshSoldier([10, 5, 10], Weapon.rifle);
    const spent = { ...soldier, arms: { ...soldier.arms, grenades: 0, main: { ...soldier.arms.main, rounds: 1 } } };
    const { arms } = rearmed(spent, Weapon.submachineGun);
    expect(arms).toMatchObject({ primary: Weapon.submachineGun, grenades: 0, main: { rounds: 30 } });
  });

  it("fire on while the trigger is held, if they are automatic", () => {
    const { shots } = play(
      during(60, () => ({ fire: true })),
      MACHINE_GUN,
    );
    expect(shots.slice(0, 3)).toEqual([0, 7, 14]);
  });

  it("load themselves when they hold a single round", () => {
    const { shots } = play(
      during(700, (tick) => ({ fire: tick % 10 === 0 })),
      LAUNCHER,
    );
    expect(shots).toHaveLength(3);
    expect(shots[1]).toBeGreaterThanOrEqual(LAUNCHER.reloadTicks);
  });

  it("are ready only a moment after they were taken up, and start a broken off reload over", () => {
    const world = new VoxelWorld();
    let soldier = freshSoldier([10, 5, 10], Weapon.rifle);
    const firedAt: number[] = [];
    const inputs = during(200, (tick) => ({
      slot: tick === 0 || tick === 150 ? Slot.second : Slot.none,
      fire: tick % 2 === 1,
    }));
    inputs[100] = { ...still, slot: Slot.first };
    for (const [tick, input] of inputs.entries()) {
      const step = stepSoldier(world, soldier, input, []);
      ({ soldier } = step);
      if (step.fired !== null && tick < 100) {
        firedAt.push(tick);
      }
    }
    expect(firedAt).toHaveLength(1);
    expect(firedAt[0]).toBeGreaterThan(DRAW_TICKS);
    expect(soldier.arms.holdsLauncher).toBe(true);
    expect(soldier.arms.launcher.reloadTicks).toBeGreaterThan(LAUNCHER.reloadTicks - 50);
  });
});

describe("a blast", () => {
  const target = { feet: [10, 5, 10] as const, yaw: 0, isCrouched: false };
  const from = (x: number, world = new VoxelWorld()) => blastDamage(world, LAUNCHER.blast, [x, 5.5, 10], target);

  it("hurts less with distance and not at all beyond its reach", () => {
    expect(from(10)).toBe(LAUNCHER.blast.damage);
    expect(from(12)).toBeLessThan(LAUNCHER.blast.damage * 0.7);
    expect(from(12)).toBeGreaterThan(0);
    expect(from(14.4)).toBe(0);
  });

  it("does not reach behind a wall", () => {
    const world = new VoxelWorld();
    world.fill({ from: [21, 0, 0], to: [22, 40, 100] }, Material.brick);
    expect(from(12, world)).toBe(0);
  });
});

describe("a bullet", () => {
  it("drops by less than half a metre on 200 m", () => {
    let bullet = bulletTowards(Weapon.rifle, [0, 10, 0], 0, 0);
    while (bullet.position[2] > -200) {
      bullet = flown(bullet);
    }
    expect(bullet.position[1]).toBeLessThan(9.75);
    expect(bullet.position[1]).toBeGreaterThan(9.5);
  });

  it("tells which way it flies", () => {
    const { yaw, pitch } = lookAlong(bulletTowards(Weapon.rifle, [0, 0, 0], 2.5, -0.7).velocity);
    expect(yaw).toBeCloseTo(2.5, 9);
    expect(pitch).toBeCloseTo(-0.7, 9);
  });

  it("goes where the sights point, and strays from the hip but never beyond its cone", () => {
    const fresh = freshSoldier([0, 0, 0], Weapon.rifle);
    const soldier = { ...fresh, body: { ...fresh.body, isGrounded: true } };
    const strayOf = (aim: boolean) =>
      Array.from({ length: 200 }, (_, sequence) => {
        const { velocity } = firedBullet(3, soldier, { sequence, input: { ...still, aim } });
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
