import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import type { EngineSite, GameMap } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Affliction } from "@rookmarch/shared/night/afflictions";
import { ENGINE_TRAITS, EngineKind, EngineStatus } from "@rookmarch/shared/night/engines";
import { heatForce } from "@rookmarch/shared/night/heat";
import { NightPhase } from "@rookmarch/shared/night/night-state";
import { Omen } from "@rookmarch/shared/night/omens";
import { PuddleKind } from "@rookmarch/shared/night/puddles";
import { StoreKind } from "@rookmarch/shared/night/stores";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { describe, expect, it } from "vitest";

import { FIRST_FOE_ID } from "#/match/battle.ts";
import type { Fighter } from "#/match/fighter.ts";

import { mowDown, nightWith, pass, type Scene, shootAll, strike } from "./scene.ts";

const PLACE = [VILLAGE.night?.area.x ?? 0, VILLAGE.night?.area.z ?? 0] as const;
const AT = [PLACE[0] + 40, PLACE[1] + 40] as const;

/** The crossroads with these machines, all of them at the same place unless they say otherwise. */
function mapWith(...engines: Partial<EngineSite>[]): GameMap {
  const { night } = VILLAGE;
  if (night === null) {
    throw new Error("There is no night here.");
  }
  const sites = engines.map((site, index) => ({
    ...{ kind: EngineKind.well, name: `${index}`, at: [AT[0] + index * 5, AT[1]] as const, yaw: 0 },
    ...site,
  }));
  return { ...VILLAGE, night: { ...night, engines: sites } };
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

type Target = Scene["night"]["targets"][number];

function hit(scene: Scene, weapon: Weapon, damage: number, target: Target | undefined = scene.night.targets[0]): void {
  if (target === undefined) {
    throw new Error("Nobody is up.");
  }
  const shooter = { id: 0, team: Team.allies, tankId: null };
  const from: Position = [target.feet[0] - 4, target.feet[1], target.feet[2]];
  scene.battle.injure({
    shooter,
    from,
    victimId: target.id,
    damage,
    means: KillMeans.shot,
    weapon,
    part: BodyPart.chest,
  });
}

/** Waits until two of the dead are so near to each other, in metres. */
function crowd(scene: Scene, metres: number): Target | undefined {
  for (let tenth = 0; tenth < 600; tenth += 1) {
    const { targets } = scene.night;
    const one = targets.find((each) =>
      targets.some(
        (other) => other !== each && Math.hypot(other.feet[0] - each.feet[0], other.feet[2] - each.feet[2]) < metres,
      ),
    );
    if (one !== undefined) {
      return one;
    }
    pass(scene.battle, 0.1);
  }
  return undefined;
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
    const map = mapWith({ kind: EngineKind.lift, exit });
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
    hit(scene, Weapon.arcLamp, 1, crowd(scene, 5));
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
    expect(scene.night.state.toys).toHaveLength(1);
    pass(scene.battle, 7.1);
    expect(scene.night.state.toys).toHaveLength(0);
  });
});

describe("the acts of a night", () => {
  it("can be the first of a night, with points to match", () => {
    const { battle, night } = nightWith(1, VILLAGE, 4);
    expect(night.state.wave).toBe(10);
    expect(night.state.survivors[0]?.points).toBeGreaterThan(5000);
    pass(battle, 40);
    expect(night.state.phase).toBe(NightPhase.rest);
    pass(battle, 6);
    expect(night.state.phase).toBe(NightPhase.wave);
  });

  it("are not lost with a night that people have lost", () => {
    const scene = nightWith(1, VILLAGE, 2);
    const { battle, night } = scene;
    pass(battle, 46);
    mowDown(scene);
    expect(night.state.wave).toBe(5);
    strike(battle, 0, FULL_HEALTH);
    pass(battle, 16);
    expect(night.state.phase).toBe(NightPhase.lost);
    night.restart();
    expect(night.state).toMatchObject({ phase: NightPhase.rest, wave: 4 });
  });

  it("end with a great one, which leaves something for everybody", () => {
    const scene = nightWith(1, VILLAGE, 1);
    const { battle, night } = scene;
    pass(battle, 13);
    while (night.state.wave < 3) {
      mowDown(scene);
      pass(battle, night.state.phase === NightPhase.rest ? 1 : 0);
    }
    for (let tick = 0; tick < 9000 && night.state.heavies.length === 0; tick += 1) {
      shootAll(scene);
      battle.step();
    }
    expect(night.state.heavies).toMatchObject([{ kind: ZombieKind.concierge, share: 1 }]);
    const boss = night.poses.find(({ kind }) => kind === ZombieKind.concierge);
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

describe("how hard people hit", () => {
  const hitting = (scene: Scene, weapon: Weapon, damage: number): number => {
    const [target] = scene.night.targets;
    const shooter = { id: 0, team: Team.allies, tankId: null };
    const from: Position = [0, 0, 0];
    const victimId = target?.id ?? 0;
    const news = scene.night.injured({
      shooter,
      from,
      victimId,
      damage,
      means: KillMeans.shot,
      weapon,
      part: BodyPart.chest,
    });
    return news?.damage ?? 0;
  };

  it("grows with a streak of kills, and wears off", () => {
    const scene = nightWith(1);
    comeUp(scene);
    expect(hitting(scene, Weapon.colt, 10)).toBe(10);
    for (let kills = 0; kills < 4; kills += 1) {
      hitting(scene, Weapon.colt, 9999);
      comeUp(scene);
    }
    expect(scene.night.state.survivors[0]?.heat).toBe(1);
    expect(hitting(scene, Weapon.colt, 10)).toBeCloseTo(10 * heatForce(1));
    pass(scene.battle, 5.1);
    expect(scene.night.state.survivors[0]?.heat).toBe(0);
  });

  it("doubles and more with each visit to the polisher", () => {
    const scene = nightWith(1);
    const [person] = scene.people;
    earn(scene, 2500);
    const store = VILLAGE.night?.stores.findIndex(({ kind }) => kind === StoreKind.polisher) ?? 0;
    const at = VILLAGE.night?.stores[store]?.at ?? [0, 0];
    person?.place({ ...person.soldier.body, feet: groundAt(scene, at) });
    if (person !== undefined) {
      scene.night.sell(person, { store, offer: 0 });
    }
    expect(scene.night.state.survivors[0]?.polish).toMatchObject({ second: 1, blade: 0 });
    comeUp(scene);
    pass(scene.battle, 6);
    person?.getUp(FULL_HEALTH);
    expect(hitting(scene, Weapon.colt, 10)).toBeGreaterThanOrEqual(20);
  });
});

describe("the twists of a night", () => {
  it("blow the fuse in the second wave, until somebody starts the generator", () => {
    const map = mapWith({ kind: EngineKind.generator });
    const scene = nightWith(1, map);
    pass(scene.battle, 13);
    mowDown(scene);
    pass(scene.battle, 25);
    expect(scene.night.state).toMatchObject({ wave: 2, omen: { kind: Omen.darkness } });
    scene.people[0]?.getUp(FULL_HEALTH);
    start(scene, map, 0);
    expect(scene.night.state.omen.kind).toBe(Omen.none);
  });

  it("let people believe that they have won", () => {
    const scene = nightWith(1, VILLAGE, 3);
    const { battle, night } = scene;
    const omens = new Set<Omen>();
    for (let tenth = 0; tenth < 3000 && night.state.wave < 9; tenth += 1) {
      shootAll(scene);
      scene.people[0]?.getUp(FULL_HEALTH);
      pass(battle, 0.1);
      if (night.state.omen.kind === Omen.falseDawn && !omens.has(Omen.falseDawn)) {
        expect(night.state).toMatchObject({ phase: NightPhase.wave, wave: 8, left: 0 });
      }
      omens.add(night.state.omen.kind);
    }
    expect(omens).toContain(Omen.falseDawn);
    expect(night.state.wave).toBe(9);
  });

  it("give whoever falls beside the foreman only a break", () => {
    const scene = nightWith(1, VILLAGE, 3);
    const { battle, night } = scene;
    for (let tenth = 0; tenth < 4000 && night.state.heavies.length === 0; tenth += 1) {
      if (night.state.wave < 9) {
        shootAll(scene);
      }
      scene.people[0]?.getUp(FULL_HEALTH);
      pass(battle, 0.1);
    }
    const foreman = night.poses.find(({ kind }) => kind === ZombieKind.foreman);
    const isNear = ({ feet, kind }: { feet: Position; kind: ZombieKind }): boolean =>
      kind !== ZombieKind.foreman &&
      Math.hypot(feet[0] - (foreman?.feet[0] ?? 0), feet[2] - (foreman?.feet[2] ?? 0)) < 9;
    let victim = night.poses.find(isNear);
    for (let tenth = 0; tenth < 100 && victim === undefined; tenth += 1) {
      pass(battle, 0.1);
      victim = night.poses.find(isNear);
    }
    const { left } = night.state;
    const shooter = { id: 0, team: Team.allies, tankId: null };
    const injury = { shooter, from: [0, 0, 0], victimId: FIRST_FOE_ID + (victim?.id ?? 0), damage: 99_999 } as const;
    battle.injure({ ...injury, means: KillMeans.shot, weapon: null, part: BodyPart.chest });
    expect(night.state.left).toBe(left);
  });
});
