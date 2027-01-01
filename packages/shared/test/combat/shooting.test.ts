import { describe, expect, it } from "vitest";

import { ARSENAL, Weapon } from "#/combat/arsenal.ts";
import { blastDamage } from "#/combat/blast.ts";
import { type Bullet, bulletTowards, firedBullets, flown, spreadOf } from "#/combat/bullet.ts";
import { damageAt, type Firearm, loaded, stepFirearm } from "#/combat/firearm.ts";
import { BAZOOKA, GARAND, TRENCH_GUN } from "#/combat/hand-arms.ts";
import { BodyPart, firstBodyPart } from "#/combat/hit-boxes.ts";
import { PRESETS, Trade } from "#/combat/loadouts.ts";
import { MACHINE_GUN } from "#/combat/mounted-arms.ts";
import {
  DRAW_TICKS,
  FULL_HEALTH,
  freshSoldier,
  idle,
  needsSupplies,
  rearmed,
  resupplied,
  type Soldier,
  stepSoldier,
} from "#/combat/soldier.ts";
import { lookAlong } from "#/movement/angles.ts";
import { type PlayerInput, Slot } from "#/movement/player.ts";
import { Team } from "#/team.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const still = idle({ yaw: 0, pitch: 0 }, { isCrouched: false });

/** Plays these inputs and tells at which ticks the weapon fired, and how it ended up. */
function play(inputs: readonly PlayerInput[], firearm: Firearm = GARAND) {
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

const outfit = (trade: Trade, team: Team = Team.allies) => PRESETS[trade][team];
const rifleman = outfit(Trade.rifleman);

describe("the rifle", () => {
  it("fires once for each pull of the trigger", () => {
    expect(play(during(120, () => ({ fire: true }))).shots).toEqual([0]);
  });

  it("fires no faster than it can, and reloads by itself when it is empty", () => {
    const { shots } = play(during(400, (tick) => ({ fire: tick % 2 === 0 })));
    const gaps = shots.slice(1).map((tick, index) => tick - (shots[index] ?? 0));
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(GARAND.ticksPerShot);
    expect(shots[7]).toBeLessThan(130);
    expect(shots[8]).toBeGreaterThan((shots[7] ?? 0) + GARAND.reloadTicks);
  });

  it("is full after a reload, which only starts when rounds are missing", () => {
    expect(play(during(5, () => ({ reload: true }))).state.reloadTicks).toBe(0);
    const reloading = during(20 + GARAND.reloadTicks, (tick) => ({ fire: tick === 0, reload: tick === 19 }));
    expect(play(reloading.slice(0, -1)).state.rounds).toBe(7);
    expect(play(reloading).state).toEqual({ ...loaded(GARAND), reserve: GARAND.spares * GARAND.magazine - 1 });
  });

  it("loses force only with distance", () => {
    expect([10, 80, 140, 200, 500].map((metres) => damageAt(GARAND.force, metres))).toEqual([50, 50, 42.5, 35, 35]);
  });

  it("does nothing in the hands of the dead", () => {
    const world = new VoxelWorld();
    world.fill({ from: [0, 0, 0], to: [40, 10, 40] }, Material.soil);
    const dead = { ...freshSoldier([10, 5, 10], rifleman), isAlive: false };
    const { soldier, fired } = stepSoldier(world, dead, { ...still, fire: true, forward: 1 }, []);
    expect(fired).toBeNull();
    expect(soldier.body.feet).toEqual([10, 5, 10]);
  });
});

describe("other weapons", () => {
  it("kill about as fast as each other up close, whoever carries them", () => {
    const quick = [
      ...[Weapon.garand, Weapon.thompson, Weapon.gewehr43],
      ...[Weapon.mp40, Weapon.svt40, Weapon.ppsh],
    ].map((weapon) => ({ weapon, least: 200 }));
    // Whoever lugs a machine gun around gets something for it.
    const heavy = [Weapon.bar, Weapon.mg42, Weapon.dp27].map((weapon) => ({ weapon, least: 140 }));
    for (const { weapon, least } of [...quick, ...heavy]) {
      const { force, magazine, isAutomatic } = ARSENAL[weapon];
      const { shots } = play(
        during(120, (tick) => ({ fire: isAutomatic || tick % 2 === 0 })),
        ARSENAL[weapon],
      );
      const hits = Math.ceil(FULL_HEALTH / (force === null ? 0 : damageAt(force, 10)));
      expect(hits).toBeLessThan(magazine);
      const milliseconds = ((shots[hits - 1] ?? 0) * 1000) / 60;
      expect(milliseconds).toBeGreaterThanOrEqual(least);
      expect(milliseconds).toBeLessThan(300);
    }
  });

  it("kill with one hit in the chest and then take their time, with a bolt", () => {
    const { force, ticksPerShot } = ARSENAL[Weapon.kar98kScoped];
    expect(force === null ? 0 : damageAt(force, 200)).toBeGreaterThanOrEqual(FULL_HEALTH);
    expect(ticksPerShot).toBeGreaterThan(50);
  });

  it("are handed out loaded, with everything that belongs to them", () => {
    const soldier = freshSoldier([10, 5, 10], rifleman);
    const spent = { ...soldier, arms: { ...soldier.arms, thrownLeft: 0 } };
    const { arms } = rearmed(spent, outfit(Trade.assault));
    expect(arms).toMatchObject({
      weapons: { first: Weapon.thompson, second: Weapon.colt },
      thrownLeft: 2,
      first: { rounds: 30 },
    });
  });

  it("run out of rockets, until someone brings more", () => {
    const rockets = 1 + BAZOOKA.spares;
    const ticks = (rockets + 2) * (BAZOOKA.reloadTicks + 10);
    const { shots, state } = play(
      during(ticks, (tick) => ({ fire: tick % 10 === 0 })),
      BAZOOKA,
    );
    expect(shots).toHaveLength(rockets);
    expect(state).toMatchObject({ rounds: 0, reserve: 0, reloadTicks: 0 });
    const soldier = freshSoldier([10, 5, 10], outfit(Trade.tankHunter));
    const empty = { ...soldier, arms: { ...soldier.arms, first: state } };
    expect(needsSupplies(empty)).toBe(true);
    expect(resupplied(empty).arms.first).toMatchObject({ rounds: 0, reserve: BAZOOKA.spares });
    expect(needsSupplies(resupplied(empty))).toBe(false);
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
      BAZOOKA,
    );
    expect(shots).toHaveLength(3);
    expect(shots[1]).toBeGreaterThanOrEqual(BAZOOKA.reloadTicks);
  });

  it("are ready only a moment after they were taken up, and start a broken off reload over", () => {
    const world = new VoxelWorld();
    const fresh = freshSoldier([10, 5, 10], outfit(Trade.tankHunter));
    let soldier: Soldier = { ...fresh, arms: { ...fresh.arms, slot: Slot.second } };
    const firedAt: number[] = [];
    const inputs = during(200, (tick) => ({
      slot: tick === 0 || tick === 150 ? Slot.first : Slot.none,
      fire: tick % 2 === 1,
    }));
    inputs[100] = { ...still, slot: Slot.second };
    for (const [tick, input] of inputs.entries()) {
      const step = stepSoldier(world, soldier, input, []);
      ({ soldier } = step);
      if (step.fired !== null && tick < 100) {
        firedAt.push(tick);
      }
    }
    expect(firedAt).toHaveLength(1);
    expect(firedAt[0]).toBeGreaterThan(DRAW_TICKS);
    expect(soldier.arms.slot).toBe(Slot.first);
    expect(soldier.arms.first.reloadTicks).toBeGreaterThan(BAZOOKA.reloadTicks - 50);
  });
});

describe("a blast", () => {
  const target = { feet: [10, 5, 10] as const, yaw: 0, isCrouched: false };
  const from = (x: number, world = new VoxelWorld()) => blastDamage(world, BAZOOKA.blast, [x, 5.5, 10], target);

  it("hurts less with distance and not at all beyond its reach", () => {
    expect(from(10)).toBe(BAZOOKA.blast.damage);
    expect(from(12)).toBeLessThan(BAZOOKA.blast.damage * 0.8);
    expect(from(14.4)).toBeGreaterThan(0);
    expect(from(10.4 + BAZOOKA.blast.metres)).toBe(0);
  });

  it("does not reach behind a wall", () => {
    const world = new VoxelWorld();
    world.fill({ from: [21, 0, 0], to: [22, 40, 100] }, Material.brick);
    expect(from(12, world)).toBe(0);
  });
});

describe("a bullet", () => {
  it("drops by less than half a metre on 200 m", () => {
    let bullet = bulletTowards(Weapon.garand, [0, 10, 0], 0, 0);
    while (bullet.position[2] > -200) {
      bullet = flown(bullet);
    }
    expect(bullet.position[1]).toBeLessThan(9.75);
    expect(bullet.position[1]).toBeGreaterThan(9.5);
  });

  it("tells which way it flies", () => {
    const { yaw, pitch } = lookAlong(bulletTowards(Weapon.garand, [0, 0, 0], 2.5, -0.7).velocity);
    expect(yaw).toBeCloseTo(2.5, 9);
    expect(pitch).toBeCloseTo(-0.7, 9);
  });

  it("goes where the sights point, and strays from the hip but never beyond its cone", () => {
    const fresh = freshSoldier([0, 0, 0], rifleman);
    const soldier = { ...fresh, body: { ...fresh.body, isGrounded: true } };
    const strayOf = (aim: boolean) =>
      Array.from({ length: 200 }, (_, sequence) => {
        return strayed(firedBullets(Weapon.garand, 3, soldier, { sequence, input: { ...still, aim } }));
      });
    expect(Math.max(...strayOf(true))).toBeLessThan(0.001);
    const fromHip = strayOf(false);
    expect(Math.max(...fromHip)).toBeLessThan(0.0221);
    expect(fromHip.reduce((sum, stray) => sum + stray, 0) / 200).toBeCloseTo((0.022 * 2) / 3, 2);
  });
});

describe("someone on the move", () => {
  const world = new VoxelWorld();
  world.fill({ from: [0, 0, 0], to: [400, 10, 400] }, Material.soil);

  function run(soldier: Soldier, ticks: number, input: Partial<PlayerInput>) {
    const fired: number[] = [];
    let next = soldier;
    for (let tick = 0; tick < ticks; tick += 1) {
      const step = stepSoldier(world, next, { ...still, ...input }, []);
      next = step.soldier;
      if (step.fired !== null) {
        fired.push(tick);
      }
    }
    return { soldier: next, fired };
  }

  it("cannot fire in a sprint, and only a moment after it", () => {
    const start = freshSoldier([100, 5, 100], outfit(Trade.assault));
    const sprinting = run(start, 60, { forward: 1, sprint: true, fire: true });
    expect(sprinting.fired).toEqual([]);
    const [first = 0] = run(sprinting.soldier, 60, { fire: true }).fired;
    expect(first).toBeGreaterThan(8);
    expect(first).toBeLessThan(20);
    expect(run(start, 60, { forward: 1, fire: true }).fired.length).toBeGreaterThan(5);
  });

  it("strikes with a blade even in a sprint", () => {
    const { soldier } = run(freshSoldier([100, 5, 100], rifleman), 40, { slot: Slot.blade });
    expect(run(soldier, 60, { forward: 1, sprint: true, fire: true }).fired).toHaveLength(1);
  });

  it("aims badly, and gets steady again little by little", () => {
    const start = freshSoldier([100, 5, 100], rifleman);
    const spreadAfter = (soldier: Soldier) => spreadOf(soldier, { aim: true });
    const walking = run(start, 60, { forward: 1 }).soldier;
    const stopped = [15, 30, 60].map((ticks) => spreadAfter(run(walking, ticks, {}).soldier));
    const all = [spreadAfter(walking), ...stopped];
    expect(all).toEqual(all.toSorted((one, other) => other - one));
    expect(new Set(all).size).toBe(4);
    expect(all[0]).toBeGreaterThan(0.03);
    expect(all[3]).toBe(GARAND.spread.aimed);
  });
});

describe("a shotgun", () => {
  it("fires all its pellets with one round, each its own way", () => {
    const pellets = firedBullets(Weapon.trenchGun, 1, freshSoldier([0, 5, 0], outfit(Trade.shotgunner)), {
      sequence: 1,
      input: { ...still, aim: true },
    });
    expect(pellets).toHaveLength(TRENCH_GUN.pellets);
    expect(new Set(pellets.map(({ velocity }) => velocity[0])).size).toBe(TRENCH_GUN.pellets);
    expect(Math.max(...pellets.map((pellet) => strayed([pellet])))).toBeLessThan(TRENCH_GUN.spread.aimed + 0.0001);
  });
});

/** How far the first of these bullets is off the way ahead, in radians. */
function strayed([bullet]: readonly Bullet[]): number {
  const [x, y, z] = bullet?.velocity ?? [0, 0, 0];
  return Math.hypot(x, y) / Math.hypot(x, y, z);
}

describe("the MG 42", () => {
  it("is steady only for someone who aims and crouches", () => {
    const strayOf = (isCrouched: boolean) => {
      const fresh = freshSoldier([0, 0, 0], outfit(Trade.gunner, Team.axis));
      const soldier = { ...fresh, body: { ...fresh.body, isGrounded: true, isCrouched } };
      const strays = Array.from({ length: 200 }, (_, sequence) => {
        return strayed(firedBullets(Weapon.mg42, 3, soldier, { sequence, input: { ...still, aim: true } }));
      });
      return Math.max(...strays);
    };
    expect(strayOf(true)).toBeLessThan(0.005);
    expect(strayOf(false)).toBeGreaterThan(strayOf(true) * 3);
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
      BodyPart.leg,
    ]);
    expect(partAt(1.2, 10.25)?.part).toBe(BodyPart.arm);
    expect(partAt(1.6)?.share).toBeCloseTo(0.49, 2);
  });

  it("is missed over the head, beside it, and above someone crouching", () => {
    expect(partAt(1.9)).toBeNull();
    expect(partAt(1.2, 10.4)).toBeNull();
    expect(partAt(1.6, 10, true)).toBeNull();
    expect(partAt(1.1, 10, true)?.part).toBe(BodyPart.head);
  });

  it("is stretched out behind its head when it lies", () => {
    const lying = { ...target, isCrouched: true, isProne: true };
    const fromAbove = (x: number) => firstBodyPart(lying, [x, 5, 10], [x, 0, 10])?.part;
    expect(firstBodyPart(lying, [0, 0.9, 10], [20, 0.9, 10])).toBeNull();
    expect(firstBodyPart(lying, [0, 0.6, 10], [20, 0.6, 10])?.part).toBe(BodyPart.head);
    expect([10, 10.35, 10.7, 11.3].map(fromAbove)).toEqual([
      BodyPart.head,
      BodyPart.chest,
      BodyPart.stomach,
      BodyPart.leg,
    ]);
  });
});
