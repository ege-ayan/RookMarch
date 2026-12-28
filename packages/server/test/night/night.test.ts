import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { Kit } from "@rookmarch/shared/combat/kits";
import { FULL_HEALTH, idle } from "@rookmarch/shared/combat/soldier";
import { CROSSROADS } from "@rookmarch/shared/maps/crossroads";
import type { GameMap } from "@rookmarch/shared/maps/game-map";
import { atNight, buildStage } from "@rookmarch/shared/maps/stage";
import { VAUCLAIR_MILL } from "@rookmarch/shared/maps/vauclair-mill/vauclair-mill";
import { BLEEDING_SECONDS, Fate, NightPhase } from "@rookmarch/shared/night/night-state";
import { hasRation, Ration } from "@rookmarch/shared/night/rations";
import { OFFERS, OfferKind, StoreKind } from "@rookmarch/shared/night/stores";
import type { FallNews } from "@rookmarch/shared/protocol/night-messages";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { Battle, type BattleEvents, FIRST_FOE_ID } from "#/match/battle.ts";
import type { Fighter } from "#/match/fighter.ts";
import { Night } from "#/night/night.ts";

const nothing = (): void => undefined;
const DEAF: BattleEvents = {
  ...{ fired: nothing, hit: nothing, hurt: nothing, killed: nothing, wrecked: nothing, burst: nothing },
  ...{ built: nothing, crushed: nothing, struck: nothing, honoured: nothing },
  ...{ respawned: nothing, restarted: nothing },
};

/** The same numbers in every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

type Scene = { battle: Battle; night: Night; people: Fighter[]; falls: FallNews[] };

/** A night with so many people, who stand where they start. */
function nightWith(count: number, map: GameMap = CROSSROADS): Scene {
  const stage = atNight(buildStage(map));
  const { night: plan } = map;
  if (plan === null) {
    throw new Error("There is no night on this map.");
  }
  const battle = new Battle(stage, DEAF);
  const falls: FallNews[] = [];
  const night = new Night(battle, plan, seeded(7), { fell: (news) => falls.push(news) });
  const people = Array.from({ length: count }, (_, id) => {
    return battle.enlist(id, { team: Team.allies, kit: Kit.rifleman }).fighter;
  });
  return { battle, night, people, falls };
}

function pass(battle: Battle, seconds: number): void {
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick += 1) {
    battle.step();
  }
}

function strike(battle: Battle, victimId: number, damage: number): void {
  const shooter = { id: FIRST_FOE_ID, team: null, tankId: null };
  battle.injure({ shooter, from: [0, 0, 0], victimId, damage, means: KillMeans.mauled, weapon: null, part: null });
}

/** Shoots everyone in the head who is up, until the wave is over. */
function mowDown({ battle, night }: Scene): void {
  const shooter = { id: 0, team: Team.allies, tankId: null };
  for (let tick = 0; tick < 90 * TICKS_PER_SECOND && night.state.phase === NightPhase.wave; tick += 1) {
    for (const { id } of night.targets) {
      const injury = { shooter, from: [0, 0, 0], victimId: id, damage: 9999, part: BodyPart.head } as const;
      battle.injure({ ...injury, means: KillMeans.headshot, weapon: null });
    }
    battle.step();
  }
}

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
    expect(people[1]?.soldier.arms.weapons).toEqual({ first: Weapon.colt, second: null });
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

  it("lets those bleed to death whom nobody helps, until the wave is over", () => {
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

describe("someone alone in a night", () => {
  it("gets up by a kill, but only once", () => {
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
  const stores = CROSSROADS.night?.stores ?? [];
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

  it("buy a weapon, which takes the place of the one in the hands", () => {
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
    expect(person.soldier.arms.weapons.first).toBe(Weapon.garand);
    earn(scene, 700);
    goTo(scene, person, StoreKind.guns);
    const before = night.state.survivors[0]?.points ?? 0;
    night.sell(person, { store, offer });
    expect(person.soldier.arms.weapons).toEqual({ first: Weapon.trenchGun, second: Weapon.spade });
    expect(night.state.survivors[0]?.points).toBe(before - 600);
  });

  it("buy nothing from afar", () => {
    const scene = nightWith(1);
    const { night, people } = scene;
    const [person] = people;
    earn(scene, 2000);
    const store = goTo(scene, person, StoreKind.armourer);
    person?.place({ ...person.soldier.body, feet: [256, 20, 160] });
    if (person !== undefined) {
      night.sell(person, { store, offer: 0 });
    }
    expect(night.state.survivors[0]?.tuning).toBe(0);
  });

  it("buy rations, which save someone and are lost with a life", () => {
    const scene = nightWith(2);
    const { battle, night, people } = scene;
    const [person] = people;
    earn(scene, 5500);
    if (person === undefined) {
      throw new Error("There is nobody.");
    }
    const store = goTo(scene, person, StoreKind.rations);
    const buy = (ration: Ration): void => {
      const offer = OFFERS[StoreKind.rations].findIndex(
        (one) => one.kind === OfferKind.ration && one.ration === ration,
      );
      night.sell(person, { store, offer });
    };
    buy(Ration.iron);
    buy(Ration.salts);
    expect(person.health).toBe(150);
    strike(battle, 0, 150);
    expect(night.state.survivors[0]).toMatchObject({ fate: Fate.down, hasHope: true });
    pass(battle, 4.5);
    expect(person.isDown).toBe(false);
    expect(hasRation(person.soldier.rations, Ration.salts)).toBe(false);
    expect(hasRation(person.soldier.rations, Ration.iron)).toBe(true);
    battle.giveUp(person);
    person.wait(1);
    pass(battle, 0.1);
    expect(person.isAlive).toBe(true);
    expect(person.soldier.rations).toBe(0);
  });
});

/** Puts someone before the first door of the mill, which costs four people 750. Returns its number in purchases. */
function goToDoor({ people }: Scene, id: number): number {
  const { stores = [], doors = [] } = VAUCLAIR_MILL.night ?? {};
  const [x, z] = doors[0]?.at ?? [0, 0];
  const person = people[id];
  person?.place({ ...person.soldier.body, feet: [x, 20, z + 1.5] });
  return stores.length;
}

function isShut({ battle }: Scene): boolean {
  const [x, y, z] = VAUCLAIR_MILL.night?.doors[0]?.box.from ?? [0, 0, 0];
  return battle.stage.world.isSolidAt(x, y, z);
}

describe("the doors of a night", () => {
  it("open once people have paid enough together, and are shut again in the next night", () => {
    const scene = nightWith(2, VAUCLAIR_MILL);
    const { battle, night, people } = scene;
    const [one, other] = people;
    if (one === undefined || other === undefined) {
      throw new Error("There is nobody.");
    }
    expect(night.state.doors[0]).toBe(380);
    const store = goToDoor(scene, 0);
    night.sell(one, { store, offer: 1 });
    pass(battle, 0.1);
    expect(night.state.doors[0]).toBe(280);
    expect(isShut(scene)).toBe(true);
    goToDoor(scene, 1);
    night.sell(other, { store, offer: 0 });
    pass(battle, 0.1);
    expect(night.state.doors[0]).toBe(0);
    expect(night.state.survivors.map(({ points }) => points)).toEqual([400, 220]);
    expect(isShut(scene)).toBe(false);
    battle.stage.world.repair();
    night.restart();
    expect(night.state.doors[0]).toBe(380);
    expect(isShut(scene)).toBe(true);
  });

  it("take nothing from afar, nor from whoever has too little", () => {
    const scene = nightWith(4, VAUCLAIR_MILL);
    const { night, people } = scene;
    const [person] = people;
    if (person === undefined) {
      throw new Error("There is nobody.");
    }
    const store = goToDoor(scene, 0);
    night.sell(person, { store, offer: 0 });
    night.sell(person, { store: store + 1, offer: 1 });
    expect(night.state.doors.slice(0, 2)).toEqual([750, 1500]);
    expect(night.state.survivors[0]?.points).toBe(500);
  });

  it("open for less when somebody leaves", () => {
    const scene = nightWith(2, VAUCLAIR_MILL);
    const { battle, night, people } = scene;
    const [one, other] = people;
    if (one === undefined || other === undefined) {
      throw new Error("There is nobody.");
    }
    const store = goToDoor(scene, 0);
    night.sell(one, { store, offer: 1 });
    night.sell(one, { store, offer: 1 });
    battle.discharge(other);
    pass(battle, 0.1);
    expect(isShut(scene)).toBe(false);
  });
});
