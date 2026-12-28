import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import { CROSSROADS } from "@rookmarch/shared/maps/crossroads";
import type { EngineSite, GameMap } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Affliction } from "@rookmarch/shared/night/afflictions";
import { ENGINE_TRAITS, EngineKind, EngineStatus } from "@rookmarch/shared/night/engines";
import { NightPhase } from "@rookmarch/shared/night/night-state";
import { PuddleKind } from "@rookmarch/shared/night/puddles";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { FIRST_FOE_ID } from "#/match/battle.ts";
import type { Fighter } from "#/match/fighter.ts";

import { mowDown, nightWith, pass, type Scene, shootAll, strike } from "./scene.ts";

const PLACE = [CROSSROADS.night?.area.x ?? 0, CROSSROADS.night?.area.z ?? 0] as const;
const AT = [PLACE[0] + 40, PLACE[1] + 40] as const;

/** The crossroads with these machines, all of them at the same place unless they say otherwise. */
function mapWith(...engines: Partial<EngineSite>[]): GameMap {
  const { night } = CROSSROADS;
  if (night === null) {
    throw new Error("There is no night here.");
  }
  const sites = engines.map((site, index) => ({
    ...{ kind: EngineKind.well, name: `${index}`, at: [AT[0] + index * 5, AT[1]] as const, yaw: 0 },
    ...site,
  }));
  return { ...CROSSROADS, night: { ...night, engines: sites } };
}

/** Lets somebody pay for a machine whom the points for it have been given. */
function start(scene: Scene, map: GameMap, engine: number): void {
  const { night, people, battle } = scene;
  const { stores = [], doors = [], engines = [] } = map.night ?? {};
  const [person] = people;
  const site = engines[engine];
  if (person === undefined || site === undefined) {
    throw new Error("There is nobody, or nothing to pay for.");
  }
  person.place({ ...person.soldier.body, feet: groundAt(scene, site.at) });
  night.sell(person, { store: stores.length + doors.length + engine, offer: 0 });
  pass(battle, 0.1);
}

function groundAt({ battle }: Scene, [x, z]: readonly [number, number]): Position {
  return [x, battle.stage.map.ground(x * 2, z * 2) / 2, z];
}

function pointsOf({ night }: Scene): number {
  return night.state.survivors[0]?.points ?? 0;
}

function earn(scene: Scene, points: number): void {
  while (pointsOf(scene) < points) {
    mowDown(scene);
    pass(scene.battle, 1);
    scene.people[0]?.getUp(FULL_HEALTH);
  }
}

function hit(scene: Scene, weapon: Weapon, damage: number, part = BodyPart.chest): void {
  const [target] = scene.night.targets;
  if (target === undefined) {
    throw new Error("Nobody is up.");
  }
  const shooter = { id: 0, team: Team.allies, tankId: null };
  const from: Position = [target.feet[0] - 4, target.feet[1], target.feet[2]];
  scene.battle.injure({ shooter, from, victimId: target.id, damage, means: KillMeans.shot, weapon, part });
}

function comeUp(scene: Scene): void {
  for (let tenth = 0; tenth < 400 && scene.night.targets.length < 3; tenth += 1) {
    pass(scene.battle, 0.1);
  }
}

describe("the machines of a night", () => {
  it("need the generator, if they need power", () => {
    const map = mapWith({ kind: EngineKind.generator }, { kind: EngineKind.fence });
    const scene = nightWith(1, map);
    earn(scene, 2500);
    start(scene, map, 1);
    expect(scene.night.state.engines.map(({ status }) => status)).toEqual([EngineStatus.ready, EngineStatus.dead]);
    const before = pointsOf(scene);
    start(scene, map, 0);
    expect(scene.night.state.engines[1]?.status).toBe(EngineStatus.ready);
    start(scene, map, 1);
    expect(scene.night.state.engines[1]?.status).toBe(EngineStatus.works);
    const paid = ENGINE_TRAITS[EngineKind.generator].price + ENGINE_TRAITS[EngineKind.fence].price;
    expect(pointsOf(scene)).toBe(before - paid);
  });

  it("work for a while and then rest", () => {
    const map = mapWith({ kind: EngineKind.well });
    const scene = nightWith(1, map);
    strike(scene.battle, 0, 60);
    start(scene, map, 0);
    expect(scene.people[0]?.health).toBe(FULL_HEALTH);
    expect(scene.night.state.engines[0]?.status).toBe(EngineStatus.rests);
    const before = pointsOf(scene);
    start(scene, map, 0);
    expect(pointsOf(scene)).toBe(before);
    pass(scene.battle, 26);
    expect(scene.night.state.engines[0]?.status).toBe(EngineStatus.ready);
  });

  it("take somebody elsewhere", () => {
    const exit = [AT[0] + 30, 14, AT[1]] as const;
    const map = mapWith({ kind: EngineKind.cart, exit });
    const scene = nightWith(1, map);
    start(scene, map, 0);
    expect(scene.people[0]?.soldier.body.feet[0]).toBeCloseTo(exit[0], 0);
  });
});

describe("what weapons do to the dead", () => {
  it("sets them on fire, which kills them after a while", () => {
    const scene = nightWith(1);
    comeUp(scene);
    hit(scene, Weapon.flamethrower, 5);
    expect(scene.night.poses[0]?.afflictions).toBe(Affliction.burn);
    const falls = scene.falls.length;
    hit(scene, Weapon.flamethrower, 60);
    pass(scene.battle, 5);
    expect(scene.falls.length).toBeGreaterThan(falls);
  });

  it("freezes them to the ground once they are cold enough", () => {
    const scene = nightWith(1);
    comeUp(scene);
    pass(scene.battle, 2);
    hit(scene, Weapon.icebox, 1);
    hit(scene, Weapon.icebox, 1);
    const [before] = scene.night.poses;
    expect(before?.afflictions).toBe(Affliction.chill);
    pass(scene.battle, 1);
    const after = scene.night.poses.find(({ id }) => id === before?.id);
    expect(after?.feet).toEqual(before?.feet);
  });

  it("jumps from one to the next", () => {
    const scene = nightWith(1);
    comeUp(scene);
    hit(scene, Weapon.arcLamp, 1);
    const shocked = scene.night.poses.filter(({ afflictions }) => afflictions === Affliction.shock);
    expect(shocked.length).toBeGreaterThan(1);
  });
});

describe("what people throw", () => {
  const thrownBy = ({ people }: Scene, weapon: Weapon, place: Position) => {
    return { shooter: { id: people[0]?.id ?? 0, team: Team.allies, tankId: null }, weapon, place };
  };

  it("leaves a fire that only hurts the dead much", () => {
    const scene = nightWith(1);
    const place = groundAt(scene, AT);
    scene.night.landed(thrownBy(scene, Weapon.molotov, place));
    expect(scene.night.state.puddles).toMatchObject([{ kind: PuddleKind.blaze }]);
  });

  it("rings, and goes off at last", () => {
    const scene = nightWith(1);
    scene.night.landed(thrownBy(scene, Weapon.alarmClock, groundAt(scene, AT)));
    expect(scene.night.state.clocks).toHaveLength(1);
    pass(scene.battle, 7.1);
    expect(scene.night.state.clocks).toHaveLength(0);
  });
});

describe("the hours of a night", () => {
  it("can be the first of a night, with points and arms to match", () => {
    const { battle, night } = nightWith(1, CROSSROADS, 4);
    expect(night.state.wave).toBe(31);
    expect(night.state.survivors[0]?.points).toBeGreaterThan(5000);
    expect(night.state.survivors[0]?.tuning).toBeGreaterThan(0);
    pass(battle, 40);
    expect(night.state.phase).toBe(NightPhase.rest);
    pass(battle, 6);
    expect(night.state.phase).toBe(NightPhase.wave);
  });

  it("are not lost with a night that people have lost", () => {
    const scene = nightWith(1, CROSSROADS, 2);
    const { battle, night } = scene;
    pass(battle, 46);
    mowDown(scene);
    expect(night.state.wave).toBe(12);
    strike(battle, 0, FULL_HEALTH);
    pass(battle, 16);
    expect(night.state.phase).toBe(NightPhase.lost);
    night.restart();
    expect(night.state).toMatchObject({ phase: NightPhase.rest, wave: 11 });
  });

  it("end with a great one, which leaves something for everybody", () => {
    const scene = nightWith(1, CROSSROADS, 1);
    const { battle, night } = scene;
    pass(battle, 13);
    while (night.state.wave < 10) {
      mowDown(scene);
      pass(battle, night.state.phase === NightPhase.rest ? 1 : 0);
    }
    for (let tick = 0; tick < 9000 && night.state.heavies.length === 0; tick += 1) {
      shootAll(scene);
      battle.step();
    }
    expect(night.state.heavies).toMatchObject([{ kind: ZombieKind.oldIron, share: 1 }]);
    const boss = night.poses.find(({ kind }) => kind === ZombieKind.oldIron);
    const shooter = { id: 0, team: Team.allies, tankId: null };
    const injury = { shooter, from: [0, 0, 0], victimId: FIRST_FOE_ID + (boss?.id ?? 0), damage: 1_000_000 } as const;
    battle.injure({ ...injury, means: KillMeans.shot, weapon: null, part: BodyPart.sore });
    expect(night.state.heavies).toEqual([]);
    expect(night.state.gifts.length).toBeGreaterThan(0);
  });
});

describe("a gift", () => {
  it("is for everybody once somebody walks over it", () => {
    const scene = nightWith(2);
    const { battle, night, people } = scene;
    const reload = (fighter: Fighter | undefined): void => {
      fighter?.getUp(FULL_HEALTH);
    };
    for (let round = 0; round < 60 && night.state.gifts.length === 0; round += 1) {
      mowDown(scene);
      pass(battle, 2);
      people.forEach(reload);
    }
    const [gift] = night.state.gifts;
    const [person] = people;
    person?.place({ ...person.soldier.body, feet: gift?.place ?? [0, 0, 0] });
    pass(battle, 0.1);
    expect(night.state.gifts).not.toContain(gift);
  });
});
