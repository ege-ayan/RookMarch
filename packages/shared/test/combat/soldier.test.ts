import { describe, expect, it } from "vitest";

import { sandbagWall } from "#/building/sandbags.ts";
import { ARSENAL, HAND_WEAPONS, Weapon } from "#/combat/arsenal.ts";
import { spreadOf } from "#/combat/bullet.ts";
import { PRESETS, Trade } from "#/combat/loadouts.ts";
import {
  enriched,
  freshSoldier,
  fullHealth,
  heldFirearm,
  idle,
  loadingTicks,
  SLOW_TICKS,
  type Soldier,
  stepSoldier,
  withSpares,
  withThrown,
} from "#/combat/soldier.ts";
import { Find, NO_FINDS, withFind } from "#/last-stand/finds.ts";
import { type PlayerInput, Slot } from "#/movement/player.ts";
import { effectOf } from "#/night/weapon-effects.ts";
import { Team } from "#/team.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const still = idle({ yaw: 0, pitch: 0 }, { isCrouched: false });
const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [400, 10, 400] }, Material.soil);

const rifleman = freshSoldier([100, 5, 100], PRESETS[Trade.rifleman][Team.allies]);
const blade = ARSENAL[Weapon.spade];

/** Plays these inputs, and tells what went off at which tick. */
function play(soldier: Soldier, ticks: number, inputAt: (tick: number) => Partial<PlayerInput>, ground = world) {
  const fired: { tick: number; weapon: Weapon }[] = [];
  let next = soldier;
  for (let tick = 1; tick <= ticks; tick += 1) {
    const step = stepSoldier(ground, next, { ...still, ...inputAt(tick) }, []);
    next = step.soldier;
    if (step.fired !== null) {
      fired.push({ tick, weapon: step.fired });
    }
  }
  return { soldier: next, fired };
}

describe("a stab from behind another weapon", () => {
  it("lands a moment after the key was pressed, and only once", () => {
    const { soldier, fired } = play(rifleman, blade.ticksPerShot, (tick) => ({ melee: tick === 1 }));
    expect(fired.map(({ weapon }) => weapon)).toEqual([Weapon.spade]);
    expect(fired[0]?.tick).toBeGreaterThan(5);
    expect(fired[0]?.tick).toBeLessThan(blade.ticksPerShot / 2);
    expect(soldier.arms).toMatchObject({ blowTicks: 0, slot: Slot.first });
  });

  it("can be done on the run, and keeps the weapon from firing until it is over", () => {
    const { fired } = play(rifleman, 80, (tick) => ({ melee: tick === 20, forward: 1, sprint: true }));
    expect(fired.map(({ weapon }) => weapon)).toEqual([Weapon.spade]);
    const pulled = play(rifleman, 80, (tick) => ({ melee: tick === 1, fire: tick > 1 })).fired;
    expect(pulled.map(({ weapon }) => weapon)).toEqual([Weapon.spade, Weapon.garand]);
    expect(pulled[1]?.tick).toBe(blade.ticksPerShot + 1);
  });

  it("costs whoever stabs what they have loaded so far", () => {
    const fire = play(rifleman, 1, () => ({ fire: true })).soldier;
    const loading = play(fire, 40, () => ({ reload: true })).soldier;
    expect(heldFirearm(loading.arms).reloadTicks).toBeGreaterThan(0);
    const { soldier } = play(loading, blade.ticksPerShot, (tick) => ({ melee: tick === 1 }));
    expect(heldFirearm(soldier.arms)).toMatchObject({ reloadTicks: 0, rounds: 7 });
  });

  it("is over when the blade itself is taken up, which strikes with the same key", () => {
    const { soldier } = play(rifleman, 40, (tick) => (tick === 1 ? { melee: true } : { slot: Slot.blade }));
    expect(soldier.arms).toMatchObject({ slot: Slot.blade, blowTicks: 0 });
    expect(play(soldier, 20, (tick) => ({ melee: tick === 1 })).fired).toEqual([{ tick: 1, weapon: Weapon.spade }]);
  });
});

describe("ammunition", () => {
  it("runs out for every weapon but a blade", () => {
    for (const weapon of HAND_WEAPONS) {
      const { isBlade, spares } = ARSENAL[weapon];
      expect(spares === null).toBe(isBlade);
    }
  });

  it("is more for whoever has a friend in the trade", () => {
    const { first, second, thrownLeft } = enriched(rifleman).arms;
    const before = rifleman.arms;
    expect(first.reserve).toBe((before.first.reserve ?? 0) + ARSENAL[Weapon.garand].magazine);
    expect(second.reserve).toBe((before.second.reserve ?? 0) + ARSENAL[Weapon.colt].magazine);
    expect(thrownLeft).toBe(before.thrownLeft + 1);
  });
});

describe("sandbags", () => {
  it("steady the weapon of everybody around them", () => {
    const fortified = world.copy();
    for (const block of sandbagWall(fortified, [100, 5, 100], 0)) {
      fortified.setBlock(block);
    }
    const spreadOn = (ground: VoxelWorld): number => {
      const { soldier } = play(rifleman, 10, () => ({}), ground);
      return spreadOf(soldier, { aim: false });
    };
    expect(spreadOn(fortified)).toBeLessThan(spreadOn(world) * 0.7);
  });
});

describe("somebody who lies down", () => {
  it("cannot fire until they lie, and is steadier then than on their knees", () => {
    const { soldier, fired } = play(rifleman, 60, (tick) => ({ fire: tick > 1, prone: true }));
    expect(fired[0]?.tick).toBeGreaterThan(20);
    const spread = ({ isProne }: { isProne: boolean }): number =>
      spreadOf({ ...soldier, body: { ...soldier.body, isProne }, arms: { ...soldier.arms, unrest: 0 } }, { aim: true });
    expect(spread({ isProne: true })).toBeLessThan(spread({ isProne: false }));
  });

  it("needs their hands to get up again", () => {
    const lying = play(rifleman, 60, () => ({ prone: true })).soldier;
    const { fired } = play(lying, 60, (tick) => ({ fire: tick > 1 }));
    expect(fired[0]?.tick).toBeGreaterThan(20);
  });
});

describe("somebody in a last stand", () => {
  const walkingOn = { forward: 1, sprint: true };
  const gotTo = (soldier: Soldier): number => 100 - play(soldier, 60, () => walkingOn).soldier.body.feet[2];

  it("only crawls and fires once they are down", () => {
    const down = { ...rifleman, isDown: true };
    expect(gotTo(down)).toBeLessThan(gotTo(rifleman) / 2);
    const { soldier, fired } = play(down, 30, () => ({ fire: true, jump: true, slot: Slot.blade }));
    expect(fired.map(({ weapon }) => weapon)).toContain(Weapon.garand);
    expect(soldier).toMatchObject({ arms: { slot: Slot.first }, body: { isCrouched: true, isGrounded: true } });
  });

  it("is slowed down by a blow, unless they have good boots", () => {
    const hit = { ...rifleman, slowTicks: SLOW_TICKS };
    const inBoots = { ...hit, finds: withFind(NO_FINDS, Find.boots) };
    expect(gotTo(hit)).toBeLessThan(gotTo(rifleman));
    expect(gotTo(inBoots)).toBeGreaterThan(gotTo(rifleman));
    expect(play(hit, SLOW_TICKS, () => ({})).soldier.slowTicks).toBe(0);
  });

  it("has more health in a vest, loads faster after coffee and carries more in boots", () => {
    const withIt = (find: Find): Soldier => ({ ...rifleman, finds: withFind(NO_FINDS, find) });
    expect(fullHealth(withIt(Find.vest))).toBeGreaterThan(fullHealth(rifleman));
    expect(loadingTicks(withIt(Find.coffee))).toBeLessThan(loadingTicks(rifleman));
    expect(withThrown(withIt(Find.boots)).arms.thrownLeft).toBe(rifleman.arms.thrownLeft + 1);
  });

  it("gets so many magazines, but no more than they can carry", () => {
    const { first } = rifleman.arms;
    const empty = { ...rifleman, arms: { ...rifleman.arms, first: { ...first, reserve: 0 } } };
    expect(withSpares(empty, 2).arms.first.reserve).toBe(first.rounds * 2);
    expect(withSpares(empty).arms.first.reserve).toBe(first.reserve);
  });
});

it("only some weapons do more to the dead than hurt them", () => {
  expect(effectOf(Weapon.molotov).burn).toBeDefined();
  expect(effectOf(Weapon.sledgehammer).push).toBeGreaterThan(0);
  expect([effectOf(Weapon.garand), effectOf(null)]).toEqual([{}, {}]);
});
