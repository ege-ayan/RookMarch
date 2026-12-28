import { describe, expect, it } from "vitest";

import { ARSENAL, HAND_WEAPONS, Weapon, WONDERS } from "#/combat/arsenal.ts";
import { buttOf, landingTicks } from "#/combat/butts.ts";
import { Kit } from "#/combat/kits.ts";
import { freshSoldier, heldFirearm, idle, type Soldier, stepSoldier } from "#/combat/soldier.ts";
import { type PlayerInput, Slot } from "#/movement/player.ts";
import { Team } from "#/team.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const still = idle({ yaw: 0, pitch: 0 }, { isCrouched: false });
const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [400, 10, 400] }, Material.soil);

const rifleman = freshSoldier([100, 5, 100], { team: Team.allies, kit: Kit.rifleman });

/** Plays these inputs, and tells what went off at which tick. */
function play(soldier: Soldier, ticks: number, inputAt: (tick: number) => Partial<PlayerInput>) {
  const fired: { tick: number; weapon: Weapon }[] = [];
  let next = soldier;
  for (let tick = 1; tick <= ticks; tick += 1) {
    const step = stepSoldier(world, next, { ...still, ...inputAt(tick) }, []);
    next = step.soldier;
    if (step.fired !== null) {
      fired.push({ tick, weapon: step.fired });
    }
  }
  return { soldier: next, fired };
}

describe("a blow with the butt", () => {
  const butt = buttOf(Weapon.garand) ?? { damage: 0, ticks: 0 };

  it("lands a moment after the key was pressed, and only once", () => {
    const { soldier, fired } = play(rifleman, butt.ticks, (tick) => ({ melee: tick === 1 }));
    expect(fired).toEqual([{ tick: butt.ticks - landingTicks(butt), weapon: Weapon.butt }]);
    expect(soldier.arms.blowTicks).toBe(0);
  });

  it("can be struck on the run, and keeps the weapon from firing until it is over", () => {
    const { fired } = play(rifleman, 80, (tick) => ({ melee: tick === 20, forward: 1, sprint: true }));
    expect(fired.map(({ weapon }) => weapon)).toEqual([Weapon.butt]);
    const pulled = play(rifleman, 80, (tick) => ({ melee: tick === 1, fire: tick > 1 })).fired;
    expect(pulled.map(({ weapon }) => weapon)).toEqual([Weapon.butt, Weapon.garand]);
    expect(pulled[1]?.tick).toBe(butt.ticks + 1);
  });

  it("costs whoever strikes what they have loaded so far", () => {
    const fire = play(rifleman, 1, () => ({ fire: true })).soldier;
    const loading = play(fire, 40, () => ({ reload: true })).soldier;
    expect(heldFirearm(loading.arms).reloadTicks).toBeGreaterThan(0);
    const { soldier } = play(loading, butt.ticks, (tick) => ({ melee: tick === 1 }));
    expect(heldFirearm(soldier.arms)).toMatchObject({ reloadTicks: 0, rounds: 7 });
  });

  it("is over when the other weapon is taken up, whose blade strikes with the same key", () => {
    const { soldier } = play(rifleman, 40, (tick) => (tick === 1 ? { melee: true } : { slot: Slot.second }));
    expect(soldier.arms).toMatchObject({ holdsSecond: true, blowTicks: 0 });
    expect(play(soldier, 40, (tick) => ({ melee: tick === 1 })).fired).toEqual([{ tick: 1, weapon: Weapon.spade }]);
  });

  it("belongs to every weapon but a blade, and kills nobody at once unless it is a wonder", () => {
    const wonders = new Set<Weapon>(WONDERS);
    for (const weapon of HAND_WEAPONS) {
      const own = buttOf(weapon);
      expect(own === null).toBe(ARSENAL[weapon].isBlade);
      expect(own?.damage ?? 0).toBeLessThan(wonders.has(weapon) ? 200 : 100);
    }
  });
});
