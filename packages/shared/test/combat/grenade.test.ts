import { describe, expect, it } from "vitest";

import { GRENADE, Weapon } from "#/combat/arsenal.ts";
import { bounced, thrownGrenade } from "#/combat/grenade.ts";
import { freshSoldier, idle, type Soldier, stepSoldier, THROW_TICKS } from "#/combat/soldier.ts";
import { type PlayerInput, Slot } from "#/movement/player.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [200, 10, 200] }, Material.soil);
world.fill({ from: [120, 10, 0], to: [122, 30, 200] }, Material.brick);

const still = idle({ yaw: 0, pitch: 0 }, { isCrouched: false });
const EAST = -Math.PI / 2;

/** Plays these inputs one per tick. Returns the ticks at which something left the hand. */
function play(soldier: Soldier, ticks: number, inputAt: (tick: number) => Partial<PlayerInput>) {
  const thrownAt: number[] = [];
  let next = soldier;
  for (let tick = 0; tick < ticks; tick += 1) {
    const step = stepSoldier(world, next, { ...still, ...inputAt(tick) }, []);
    next = step.soldier;
    if (step.fired === Weapon.grenade) {
      thrownAt.push(tick);
    }
  }
  return { soldier: next, thrownAt };
}

describe("a grenade", () => {
  it("is thrown once for each time the key is let go, until there is none left", () => {
    const { soldier, thrownAt } = play(freshSoldier([50, 5, 50], Weapon.rifle), 400, (tick) => ({
      grenade: tick % 100 < 3,
    }));
    expect(thrownAt).toHaveLength(GRENADE.magazine);
    expect(thrownAt[0]).toBe(THROW_TICKS.all - THROW_TICKS.released + 1);
    expect(soldier.arms).toMatchObject({ grenades: 0, throwTicks: 0 });
  });

  it("stays in the hand for as long as the key is held", () => {
    const { thrownAt } = play(freshSoldier([50, 5, 50], Weapon.rifle), 300, (tick) => ({
      grenade: tick < 200,
      fire: true,
    }));
    expect(thrownAt).toEqual([200]);
  });

  it.each([5, 30])("is followed by the weapon that was asked for during the throw (tick %i)", (asked) => {
    const inputAt = (tick: number) => ({ grenade: tick < 3, slot: tick === asked ? Slot.second : Slot.none });
    const { soldier, thrownAt } = play(freshSoldier([50, 5, 50], Weapon.rifle), 100, inputAt);
    expect(thrownAt).toHaveLength(1);
    expect(soldier.arms).toMatchObject({ holdsLauncher: true, drawTicks: 0, throwTicks: 0 });
  });

  it("bounces off walls and comes to rest on the ground", () => {
    const { body } = freshSoldier([50, 5, 50], Weapon.rifle);
    let bullet = thrownGrenade(freshSoldier(body.feet, Weapon.rifle), { sequence: 1, input: { ...still, yaw: EAST } });
    let furthest = 0;
    for (let tick = 0; tick < GRENADE.lifetimeTicks; tick += 1) {
      bullet = bounced(world, bullet);
      furthest = Math.max(furthest, bullet.position[0]);
      expect(world.isSolidAt(...cellOf(bullet.position))).toBe(false);
    }
    expect(furthest).toBeGreaterThan(59);
    expect(furthest).toBeLessThan(60);
    expect(bullet.position[0]).toBeLessThan(furthest - 0.3);
    expect(bullet.position[1]).toBeCloseTo(5, 0);
    expect(Math.hypot(bullet.velocity[0], bullet.velocity[2])).toBeLessThan(0.3);
  });
});

function cellOf([x, y, z]: readonly [number, number, number]): [number, number, number] {
  return [Math.floor(x * 2), Math.floor(y * 2), Math.floor(z * 2)];
}
