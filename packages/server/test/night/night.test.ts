import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { FULL_HEALTH, idle } from "@rookmarch/shared/combat/soldier";
import { HOTEL_MORGENRUH } from "@rookmarch/shared/maps/hotel-morgenruh/hotel-morgenruh";
import { doorOffers, doorPrice } from "@rookmarch/shared/night/doors";
import { Drink, hasDrink } from "@rookmarch/shared/night/drinks";
import { BLEEDING_SECONDS, Fate, NightPhase } from "@rookmarch/shared/night/night-state";
import { OFFERS, OfferKind, StoreKind } from "@rookmarch/shared/night/stores";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { describe, expect, it } from "vitest";

import type { Fighter } from "#/match/fighter.ts";

import { mowDown, nightWith, pass, type Scene, strike } from "./scene.ts";

describe("a night", () => {
  it("begins with a rest, and then the first wave comes", () => {
    const { battle, night } = nightWith(1);
    pass(battle, 5);
    expect(night.state).toMatchObject({ phase: NightPhase.rest, wave: 1, left: 0 });
    pass(battle, 12);
    expect(night.state).toMatchObject({ phase: NightPhase.wave, wave: 1 });
    expect(night.state.left).toBeGreaterThan(5);
    expect(night.targets.length).toBeGreaterThan(0);
  });

  it("goes on to the next wave once all of them lie still", () => {
    const scene = nightWith(1);
    pass(scene.battle, 13);
    const { left } = scene.night.state;
    mowDown(scene);
    expect(scene.falls).toHaveLength(left);
    expect(scene.night.state).toMatchObject({ phase: NightPhase.rest, wave: 2 });
  });

  it("lets somebody go down with a pistol who would have died", () => {
    const { battle, night, people } = nightWith(2);
    strike(battle, 1, FULL_HEALTH * 2);
    expect(people[1]).toMatchObject({ isAlive: true, isDown: true });
    expect(people[1]?.soldier.arms.weapons).toMatchObject({ first: null, second: Weapon.colt });
    expect(night.state.survivors[1]).toMatchObject({ fate: Fate.down });
    expect(night.state.survivors[0]).toMatchObject({ fate: Fate.up });
  });

  it("gives them their own weapons back once a friend has helped them", () => {
    const { battle, night, people } = nightWith(2);
    const [helper, victim] = people;
    const before = victim?.soldier.arms.weapons;
    strike(battle, 1, FULL_HEALTH);
    const [x, y, z] = victim?.soldier.body.feet ?? [0, 0, 0];
    helper?.place({ ...helper.soldier.body, feet: [x + 1, y, z] });
    helper?.hasPressedUse({ use: true });
    pass(battle, 2);
    expect(night.state.survivors[1]?.revival).toBeCloseTo(0.5, 1);
    pass(battle, 2.1);
    expect(victim?.isDown).toBe(false);
    expect(victim?.soldier.arms.weapons).toEqual(before);
    expect(night.state.survivors[1]).toMatchObject({ fate: Fate.up, revival: 0 });
  });

  it("lets those bleed to death whom nobody helps, who can come back once the wave is over", () => {
    const scene = nightWith(2);
    const { battle, night, people } = scene;
    pass(battle, 13);
    strike(battle, 1, FULL_HEALTH);
    // Whoever shoots all of them would end the wave too soon, so the helper only stays out of reach.
    const [seconds] = BLEEDING_SECONDS;
    for (let second = 0; second <= seconds && people[1]?.isAlive === true; second += 1) {
      people[0]?.getUp(FULL_HEALTH);
      pass(battle, 1);
    }
    expect(night.state.survivors[1]).toMatchObject({ fate: Fate.dead });
    mowDown(scene);
    pass(battle, 0.1);
    expect(night.state.wave).toBe(2);
    expect(people[1]?.isAlive).toBe(false);
    people[1]?.ask();
    pass(battle, 0.1);
    expect(people[1]?.isAlive).toBe(true);
  });

  it("is lost when nobody is left standing, and then another one begins", () => {
    const { battle, night } = nightWith(2);
    strike(battle, 0, FULL_HEALTH);
    pass(battle, 0.1);
    expect(night.state.phase).toBe(NightPhase.rest);
    strike(battle, 1, FULL_HEALTH);
    pass(battle, 0.1);
    expect(night.state.phase).toBe(NightPhase.lost);
    expect(battle.standings.isOver).toBe(true);
  });

  it("does not pass while nobody is there", () => {
    const { battle, night } = nightWith(0);
    pass(battle, 60);
    expect(night.state).toMatchObject({ phase: NightPhase.rest, wave: 1 });
  });

  it("lets those who are down do no more than look and fire", () => {
    const { battle, people } = nightWith(2);
    strike(battle, 0, FULL_HEALTH);
    const before = people[0]?.soldier.body.feet ?? [0, 0, 0];
    const input = { ...idle({ yaw: 0, pitch: 0 }, { isCrouched: false }), forward: 1, sprint: true } as const;
    for (let sequence = 1; sequence <= 60; sequence += 1) {
      people[0]?.commands.add({ seenTick: battle.tick, commands: [{ sequence, input }] });
      battle.step();
    }
    const after = people[0]?.soldier.body.feet ?? [0, 0, 0];
    expect(Math.hypot(after[0] - before[0], after[2] - before[2])).toBeLessThan(1);
  });
});

/** Lets the dead come until they have bitten the first one. Whether that has slowed them down. */
function isSlowedByABite({ battle, people: [victim] }: Scene): boolean {
  for (let second = 0; second < 60 && victim?.health === FULL_HEALTH; second += 1 / TICKS_PER_SECOND) {
    pass(battle, 1 / TICKS_PER_SECOND);
  }
  expect(victim?.health).toBeLessThan(FULL_HEALTH);
  return (victim?.soldier.slowTicks ?? 0) > 0;
}

describe("someone alone in a night", () => {
  it("is not held back by blows, unlike somebody with friends", () => {
    expect(isSlowedByABite(nightWith(1))).toBe(false);
    expect(isSlowedByABite(nightWith(2))).toBe(true);
  });

  it("gets up by a kill, but only once in a wave", () => {
    const scene = nightWith(1);
    const { battle, night, people } = scene;
    pass(battle, 14);
    strike(battle, 0, FULL_HEALTH);
    pass(battle, 1);
    expect(night.state).toMatchObject({ phase: NightPhase.wave, survivors: [{ fate: Fate.down, hasHope: true }] });
    const [{ id } = { id: 0 }] = night.targets;
    const shooter = { id: 0, team: Team.allies, tankId: null };
    battle.injure({
      shooter,
      from: [0, 0, 0],
      victimId: id,
      damage: 999,
      means: KillMeans.shot,
      weapon: null,
      part: BodyPart.chest,
    });
    expect(people[0]?.isDown).toBe(false);
    strike(battle, 0, FULL_HEALTH);
    pass(battle, 0.1);
    expect(night.state.phase).toBe(NightPhase.lost);
  });

  it("loses the night without one", () => {
    const { battle, night } = nightWith(1);
    strike(battle, 0, FULL_HEALTH);
    pass(battle, 14);
    expect(night.state.phase).not.toBe(NightPhase.lost);
    pass(battle, 1.5);
    expect(night.state.phase).toBe(NightPhase.lost);
  });

  it("does not get away through the fields", () => {
    const { battle, people } = nightWith(1);
    const [person] = people;
    person?.place({ ...person.soldier.body, feet: [150, 40, 150] });
    pass(battle, 5);
    expect(person?.health).toBe(FULL_HEALTH);
    pass(battle, 6);
    expect(person?.isDown).toBe(true);
  });
});

/** Puts someone in front of a store. Returns its number. */
function goTo({ battle }: Scene, fighter: Fighter | undefined, kind: StoreKind): number {
  const stores = VILLAGE.night?.stores ?? [];
  const store = stores.findIndex((one) => one.kind === kind);
  const [x, z] = stores[store]?.at ?? [0, 0];
  fighter?.place({ ...fighter.soldier.body, feet: [x + 1, battle.stage.map.ground(x * 2, z * 2) / 2, z] });
  return store;
}

/** Shoots so many of the dead in the head. */
function earn(scene: Scene, points: number): void {
  while ((scene.night.state.survivors[0]?.points ?? points) < points) {
    mowDown(scene);
    pass(scene.battle, 1);
  }
}

describe("the points of a night", () => {
  it("come from the dead, more of them for whoever does the work", () => {
    const scene = nightWith(2);
    const { battle, night } = scene;
    pass(battle, 14);
    const [{ id } = { id: 0 }] = night.targets;
    const shooter = { id: 0, team: Team.allies, tankId: null };
    battle.injure({
      shooter,
      from: [0, 0, 0],
      victimId: id,
      damage: 999,
      means: KillMeans.headshot,
      weapon: null,
      part: BodyPart.head,
    });
    // A pot of 45: one half for the damage, a quarter for each of both, and 20 for the head.
    expect(night.state.survivors.map(({ points }) => points)).toEqual([553, 511]);
  });

  it("buy a weapon, which goes into the free hand first", () => {
    const scene = nightWith(1);
    const { night, people } = scene;
    const [person] = people;
    const store = goTo(scene, person, StoreKind.guns);
    const offer = OFFERS[StoreKind.guns].findIndex(
      (one) => one.kind === OfferKind.weapon && one.weapon === Weapon.trenchGun,
    );
    if (person === undefined) {
      throw new Error("There is nobody.");
    }
    night.sell(person, { store, offer });
    expect(person.soldier.arms.weapons.first).toBeNull();
    earn(scene, 900);
    goTo(scene, person, StoreKind.guns);
    const before = night.state.survivors[0]?.points ?? 0;
    night.sell(person, { store, offer });
    expect(person.soldier.arms.weapons).toMatchObject({ first: Weapon.trenchGun, second: Weapon.colt });
    expect(night.state.survivors[0]?.points).toBe(before - 900);
  });

  it("buy nothing from afar", () => {
    const scene = nightWith(1);
    const { night, people } = scene;
    const [person] = people;
    earn(scene, 2000);
    const store = goTo(scene, person, StoreKind.polisher);
    person?.place({ ...person.soldier.body, feet: [256, 20, 160] });
    if (person !== undefined) {
      night.sell(person, { store, offer: 0 });
    }
    expect(night.state.survivors[0]?.polish.second).toBe(0);
  });

  it("buy drinks, which save someone and are lost with a life", () => {
    const scene = nightWith(2);
    const { battle, night, people } = scene;
    const [person] = people;
    earn(scene, 5500);
    if (person === undefined) {
      throw new Error("There is nobody.");
    }
    const store = goTo(scene, person, StoreKind.bar);
    const buy = (drink: Drink): void => {
      const offer = OFFERS[StoreKind.bar].findIndex((one) => one.kind === OfferKind.drink && one.drink === drink);
      night.sell(person, { store, offer });
    };
    buy(Drink.stoneFence);
    buy(Drink.corpseReviver);
    expect(person.health).toBe(175);
    strike(battle, 0, 175);
    expect(night.state.survivors[0]).toMatchObject({ fate: Fate.down, hasHope: true });
    pass(battle, 4.5);
    expect(person.isDown).toBe(false);
    expect(hasDrink(person.soldier.drinks, Drink.corpseReviver)).toBe(false);
    expect(hasDrink(person.soldier.drinks, Drink.stoneFence)).toBe(true);
    battle.giveUp(person);
    person.wait(1);
    person.ask();
    pass(battle, 0.1);
    expect(person.isAlive).toBe(true);
    expect(person.soldier.drinks).toBe(0);
  });
});

const { stores: STORES, doors: DOORS } = HOTEL_MORGENRUH.night ?? { stores: [], doors: [] };
const [DOOR] = DOORS;

/** Puts someone before the first door of the hotel. Returns its number in purchases. */
function goToDoor({ people }: Scene, id: number): number {
  const [x, z] = DOOR?.at ?? [0, 0];
  const person = people[id];
  person?.place({ ...person.soldier.body, feet: [x, DOOR?.level ?? 0, z] });
  return STORES.length;
}

function isShut({ battle }: Scene): boolean {
  const [x, y, z] = DOOR?.box.from ?? [0, 0, 0];
  return battle.stage.world.isSolidAt(x, y, z);
}

describe("the doors of a night", () => {
  const priceFor = (people: number): number => doorPrice(DOOR?.price ?? 0, people);

  it("open once people have paid enough together, and are shut again in the next night", () => {
    const scene = nightWith(2, HOTEL_MORGENRUH);
    const { battle, night, people } = scene;
    const price = priceFor(2);
    expect(night.state.doors[0]).toBe(price);
    let missing = price;
    for (let turn = 0; missing > 0 && turn < 20; turn += 1) {
      expect(isShut(scene)).toBe(true);
      const person = people[turn % 2];
      const store = goToDoor(scene, turn % 2);
      if (person !== undefined) {
        night.sell(person, { store, offer: doorOffers(missing).length - 1 });
      }
      pass(battle, 0.1);
      missing = night.state.doors[0] ?? 0;
    }
    expect(isShut(scene)).toBe(false);
    expect(night.state.survivors.reduce((sum, { points }) => sum + points, 0)).toBe(1000 - price);
    battle.stage.world.repair();
    night.restart();
    expect(night.state.doors[0]).toBe(price);
    expect(isShut(scene)).toBe(true);
  });

  it("take nothing from afar", () => {
    const scene = nightWith(4, HOTEL_MORGENRUH);
    const { night, people } = scene;
    const [person] = people;
    const store = goToDoor(scene, 0);
    if (person !== undefined) {
      night.sell(person, { store: store + 1, offer: 1 });
    }
    expect(night.state.survivors[0]?.points).toBe(500);
  });
});
