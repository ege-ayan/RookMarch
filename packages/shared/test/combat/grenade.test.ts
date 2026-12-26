import { describe, expect, it } from "vitest";

import { Weapon } from "#/combat/arsenal.ts";
import { bounced, thrownBy } from "#/combat/grenade.ts";
import { Kit } from "#/combat/kits.ts";
import { freshSoldier, idle, type Soldier, stepSoldier, THROW_TICKS } from "#/combat/soldier.ts";
import { GRENADE } from "#/combat/thrown-arms.ts";
import { type PlayerInput, Slot } from "#/movement/player.ts";
import { Team } from "#/team.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [200, 10, 200] }, Material.soil);
world.fill({ from: [120, 10, 0], to: [122, 30, 200] }, Material.brick);

const still = idle({ yaw: 0, pitch: 0 }, { isCrouched: false });
const EAST = -Math.PI / 2;
const rifleman = { team: Team.allies, kit: Kit.rifleman };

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
  it("is what the kit holds: smoke for some, and nothing for others", () => {
    const tap = (tick: number) => ({ grenade: tick < 3 });
    const thrownWith = (kit: Kit) => {
      let soldier = freshSoldier([50, 5, 50], { team: Team.axis, kit });
      const fired: (Weapon | null)[] = [];
      for (let tick = 0; tick < 100; tick += 1) {
        const step = stepSoldier(world, soldier, { ...still, ...tap(tick) }, []);
        ({ soldier } = step);
        fired.push(step.fired);
      }
      return fired.filter((weapon) => weapon !== null);
    };
    expect(thrownWith(Kit.shockTrooper)).toEqual([Weapon.smokeGrenade]);
    expect(thrownWith(Kit.support)).toEqual([Weapon.ammoBox]);
    expect(thrownWith(Kit.antiTank)).toEqual([]);
  });

  it("is thrown once for each time the key is let go, until there is none left", () => {
    const { soldier, thrownAt } = play(freshSoldier([50, 5, 50], rifleman), 400, (tick) => ({
      grenade: tick % 100 < 3,
    }));
    expect(thrownAt).toHaveLength(2);
    expect(thrownAt[0]).toBe(THROW_TICKS.all - THROW_TICKS.released + 1);
    expect(soldier.arms).toMatchObject({ thrownLeft: 0, throwTicks: 0 });
  });

  it("stays in the hand for as long as the key is held", () => {
    const { thrownAt } = play(freshSoldier([50, 5, 50], rifleman), 300, (tick) => ({
      grenade: tick < 200,
      fire: true,
    }));
    expect(thrownAt).toEqual([200]);
  });

  it.each([5, 30])("is followed by the weapon that was asked for during the throw (tick %i)", (asked) => {
    const inputAt = (tick: number) => ({ grenade: tick < 3, slot: tick === asked ? Slot.second : Slot.none });
    const { soldier, thrownAt } = play(freshSoldier([50, 5, 50], rifleman), 100, inputAt);
    expect(thrownAt).toHaveLength(1);
    expect(soldier.arms).toMatchObject({ holdsSecond: true, drawTicks: 0, throwTicks: 0 });
  });

  it("bounces off walls and comes to rest on the ground", () => {
    const { body } = freshSoldier([50, 5, 50], rifleman);
    let bullet = thrownBy(freshSoldier(body.feet, rifleman), Weapon.grenade, {
      sequence: 1,
      input: { ...still, yaw: EAST },
    });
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
