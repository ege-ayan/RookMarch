import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import { DeviceKind } from "@rookmarch/shared/last-stand/devices";
import { Find, type Finds, hasFind, listFinds, NO_FINDS } from "@rookmarch/shared/last-stand/finds";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import { STAND_PLAYERS, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { beforeAll, describe, expect, it } from "vitest";

import { Rucksacks } from "#/last-stand/rucksacks.ts";
import type { Fighter } from "#/match/fighter.ts";

import { choose, goTo, PUSH, pass, type Scene, shoot, standWith, strike, unharmed } from "./scene.ts";

/** Everybody has to choose something. */
function withOffers(count: number, seed?: number): Scene {
  const scene = standWith(count, seed);
  goTo(scene, 1);
  pass(scene.battle, PUSH, unharmed(scene));
  return scene;
}

/** Somebody takes what is not often there, from offers that are made until it is. */
function given(rucksacks: Rucksacks, { people }: Scene, find: Find): void {
  const [fighter] = people;
  for (let tries = 0; fighter !== undefined && tries < 500 && !rucksacks.has(fighter.id, find); tries += 1) {
    rucksacks.offer(people, Math.random);
    rucksacks.take(fighter, find);
  }
  expect(rucksacks.has(fighter?.id ?? -1, find)).toBe(true);
}

it("lie there for everybody once a position has held, and can be taken one at a time", () => {
  const { stand, people } = withOffers(2);
  const [fighter] = people;
  const offer: Finds = stand.state.defenders[0]?.offer ?? NO_FINDS;
  expect(listFinds(offer)).toHaveLength(3);
  const [first = Find.vest, second = Find.vest] = listFinds(offer);
  const other = [Find.vest, Find.boots, Find.coffee, Find.flask].find((find) => !hasFind(offer, find)) ?? Find.vest;
  if (fighter !== undefined) {
    stand.take(fighter, other);
    expect(stand.state.defenders[0]).toMatchObject({ finds: NO_FINDS, offer });
    stand.take(fighter, first);
    stand.take(fighter, second);
  }
  expect(listFinds(stand.state.defenders[0]?.finds ?? NO_FINDS)).toEqual([first]);
  expect(stand.state.defenders[0]?.offer).toBe(NO_FINDS);
  expect(stand.state.defenders[1]?.offer).not.toBe(NO_FINDS);
});

it("come to hand for whoever does not choose, and are gone with the next stand", () => {
  const scene = withOffers(1);
  const { stand } = scene;
  choose(scene);
  expect(stand.state.phase).toBe(StandPhase.march);
  expect(stand.state.defenders[0]?.offer).toBe(NO_FINDS);
  expect(listFinds(stand.state.defenders[0]?.finds ?? NO_FINDS)).toHaveLength(1);
  stand.restart();
  expect(stand.state.defenders[0]?.finds).toBe(NO_FINDS);
});

it("make somebody stronger at once, and again when they come back", () => {
  const scene = standWith(1);
  const [fighter] = scene.people;
  const rucksacks = new Rucksacks();
  given(rucksacks, scene, Find.vest);
  expect(fighter?.health).toBeGreaterThan(FULL_HEALTH);
  fighter?.respawn({ feet: [0, 0, 0], yaw: 0 });
  expect(fighter?.health).toBe(FULL_HEALTH);
  if (fighter !== undefined) {
    rucksacks.equip(fighter);
  }
  expect(fighter?.health).toBeGreaterThan(FULL_HEALTH);
});

it("are forgotten once somebody has left, even if somebody else gets their id at once", () => {
  const scene = withOffers(2);
  const { battle, stand, people } = scene;
  choose(scene);
  expect(stand.state.defenders[0]?.finds).not.toBe(NO_FINDS);
  const [first] = people;
  if (first !== undefined) {
    battle.discharge(first);
  }
  expect(stand.state.defenders).toHaveLength(1);
  battle.enlist(0, { team: Team.allies, loadouts: PRESETS[Trade.rifleman] });
  expect(stand.state.defenders.find(({ playerId }) => playerId === 0)?.finds).toBe(NO_FINDS);
});

describe("among many people, of whom each has found something else", () => {
  const Wanted = [Find.steelCores, Find.flask, Find.toolbox, Find.crowbar, Find.bandages];
  let scene: Scene;
  const finders = new Map<Find, Fighter>();

  /** Whoever has found that. */
  function finderOf(find: Find): Fighter {
    const finder = finders.get(find);
    if (finder === undefined) {
      throw new Error(`Nobody has been offered find ${find}.`);
    }
    return finder;
  }

  function healthOf({ health }: Fighter): number {
    return health;
  }

  beforeAll(() => {
    scene = withOffers(STAND_PLAYERS);
    const { stand, people } = scene;
    for (const find of Wanted) {
      const finder = people.find(({ id }) => {
        const own = stand.state.defenders.find(({ playerId }) => playerId === id);
        return own !== undefined && own.finds === NO_FINDS && hasFind(own.offer, find);
      });
      if (finder !== undefined) {
        stand.take(finder, find);
        finders.set(find, finder);
      }
    }
  }, 60_000);

  it("steel cores hit harder", () => {
    const { battle, stand, hits } = scene;
    const index = stand.poses.findIndex(({ hasHelmet }) => !hasHelmet);
    const victimId = stand.targets[index]?.id ?? -1;
    shoot(battle, finderOf(Find.steelCores).id, victimId, 4, Weapon.garand);
    expect(hits.at(-1)).toMatchObject({ damage: 5 });
    shoot(battle, finderOf(Find.flask).id, victimId, 4, Weapon.garand);
    expect(hits.at(-1)).toMatchObject({ damage: 4 });
  });

  it("a flask heals with every kill", () => {
    const { battle, stand } = scene;
    const fighter = finderOf(Find.flask);
    strike(battle, fighter.id, 50);
    const before = healthOf(fighter);
    for (let shots = 0; shots < 2; shots += 1) {
      shoot(battle, fighter.id, stand.targets[0]?.id ?? -1);
    }
    expect(healthOf(fighter)).toBeGreaterThan(before);
  });

  it("a toolbox saves all parts, and a crowbar finds more of them", () => {
    const { battle, stand } = scene;
    const builder = finderOf(Find.toolbox);
    const { parts } = stand.state;
    const [x, y, z] = builder.soldier.body.feet;
    for (let turn = 0; turn < 8 && stand.state.devices.length === 0; turn += 1) {
      const place = [x + Math.sin(turn) * 1.9, y, z + Math.cos(turn) * 1.9] as const;
      stand.build(builder, { kind: DeviceKind.bell, place, yaw: 0 });
    }
    expect(stand.state).toMatchObject({ parts: parts - 2, devices: [{ kind: DeviceKind.bell }] });
    const ticks = 1.7 * TICKS_PER_SECOND;
    for (let tick = 0; tick < ticks; tick += 1) {
      builder.hasPressedUse({ use: true });
      pass(battle, 1 / TICKS_PER_SECOND, unharmed(scene));
    }
    expect(stand.state).toMatchObject({ parts, devices: [] });
    const finder = finderOf(Find.crowbar);
    const [box] = stand.state.caches;
    finder.place({ ...finder.soldier.body, feet: box ?? [0, 0, 0] });
    pass(battle, 1 / TICKS_PER_SECOND, unharmed(scene));
    expect(stand.state.parts).toBe(parts + 6);
  });

  it("bandages get others up twice as fast", () => {
    const { battle, people } = scene;
    const helper = finderOf(Find.bandages);
    const victim = people.find((one) => one !== helper) ?? helper;
    const [x, y, z] = helper.soldier.body.feet;
    victim.place({ ...victim.soldier.body, feet: [x + 1, y, z] });
    strike(battle, victim.id, 500);
    expect(victim.isDown).toBe(true);
    for (let tick = 0; tick < 2.1 * TICKS_PER_SECOND; tick += 1) {
      helper.hasPressedUse({ use: true });
      helper.heal(FULL_HEALTH);
      pass(battle, 1 / TICKS_PER_SECOND);
    }
    expect(victim.isDown).toBe(false);
  });
});
