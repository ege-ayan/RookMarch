import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { bulletTowards } from "@rookmarch/shared/combat/bullet";
import { BAZOOKA, GARAND } from "@rookmarch/shared/combat/hand-arms";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { FLAK } from "@rookmarch/shared/combat/mounted-arms";
import { MUSTANG_BOMB } from "@rookmarch/shared/combat/plane-arms";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { GUN_TRAITS, GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { ALL_SOUND, PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { TankOrgan } from "@rookmarch/shared/vehicles/tank-insides";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { type Combatant, type Hole, type Injury, type Moment, Projectiles } from "../src/match/projectiles.ts";

const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [512, 10, 512] }, Material.soil);
world.fill({ from: [190, 10, 0], to: [192, 20, 80] }, Material.brick);

const shooter = { id: 1, team: Team.allies, tankId: null };
const eastward = bulletTowards(Weapon.garand, [10, 6.25, 100], -Math.PI / 2, 0);

function enemyAt(x: number, z: number): Combatant {
  // Looks back at the shooter.
  return { id: 2, team: Team.axis, feet: [x, 5, z], yaw: Math.PI / 2, isCrouched: false, isSheltered: false };
}

/** A tank with nobody in it, of the axis if nothing else is said. */
function tankAt(place: Position, yaw: number, team: Team = Team.axis): TankPose {
  const crew = { driverId: null, gunnerId: null };
  return {
    ...parkedTank(place, yaw, { kind: TankKind.medium, make: team }),
    ...crew,
    id: 0,
    team,
    health: 1000,
    isFused: false,
  };
}

function moment(tick: number, combatants: Combatant[], tanks: Moment["tanks"] = [], planes: PlanePose[] = []): Moment {
  return { tick, combatants, tanks, planes, guns: [], ball: null, hasFriendlyFire: false };
}

/** Lets 30 ticks pass in which an enemy runs across the line of fire, crossing it at tick 20. */
function runAcross(fire: (bullets: Projectiles, tick: number) => Injury[]): Injury[] {
  const bullets = new Projectiles(world);
  return Array.from({ length: 30 }, (_, tick) => [
    ...bullets.step(moment(tick, [enemyAt(20, 100 + (tick - 20) * 0.11)])).injuries,
    ...fire(bullets, tick),
  ]).flat();
}

describe("bullets", () => {
  it("hit what their shooter saw, up to a quarter of a second ago", () => {
    const hits = runAcross((bullets, tick) => (tick === 29 ? bullets.fire(shooter, eastward, 20).injuries : []));
    const from = [10, 6.25, 100];
    const hit = {
      victimId: 2,
      means: KillMeans.shot,
      weapon: Weapon.garand,
      damage: 50,
      part: BodyPart.chest,
      from,
      shooter,
      isFromBehind: false,
    };
    expect(hits).toEqual([hit]);
  });

  it("miss what has gone from there, for a shooter who already sees that", () => {
    expect(runAcross((bullets, tick) => (tick === 29 ? bullets.fire(shooter, eastward, 29).injuries : []))).toEqual([]);
  });

  it("reach further enemies only after their time of flight", () => {
    const bullets = new Projectiles(world);
    const far = [enemyAt(210, 100)];
    bullets.step(moment(0, far));
    const hitAt: number[] = [];
    bullets.fire(shooter, eastward, 0);
    for (let tick = 1; tick < 60; tick += 1) {
      hitAt.push(...bullets.step(moment(tick, far)).injuries.map(() => tick));
    }
    // 200 m at 850 m/s.
    expect(hitAt).toEqual([14]);
  });

  it("spare friends and stop at walls", () => {
    const bullets = new Projectiles(world);
    const friend = { ...enemyAt(20, 100), id: 3, team: Team.allies };
    const everyone = [friend, enemyAt(30, 100), enemyAt(98, 30)];
    bullets.step(moment(0, everyone));
    expect(bullets.fire(shooter, eastward, 0).injuries).toEqual([]);
    expect(bullets.step(moment(1, everyone)).injuries).toMatchObject([{ victimId: 2 }]);
    const throughWall = bulletTowards(Weapon.garand, [90, 6.25, 30], -Math.PI / 2, 0);
    expect(bullets.fire(shooter, throughWall, 1).injuries).toEqual([]);
    expect(bullets.step(moment(2, everyone)).injuries).toEqual([]);
  });

  it("stop at a tank, even a friendly one, but not at the shooter's own", () => {
    const tanks = [tankAt([20, 5, 100], 0, Team.allies)];
    const injuriesBy = (tankId: number | null) => {
      const bullets = new Projectiles(world);
      const now = moment(0, [enemyAt(24, 100)], tanks);
      bullets.step(now);
      return bullets.fire({ ...shooter, tankId }, eastward, 0);
    };
    expect(injuriesBy(null)).toEqual({ injuries: [], dents: [], holes: [], bursts: [], scraps: [] });
    expect(injuriesBy(0).injuries).toMatchObject([{ victimId: 2 }]);
  });
});

describe("bullets of a high calibre", () => {
  /** Fires at people who stand in a row, 2 m from each other, and tells who is hit how hard. */
  function harmInRow(weapon: Weapon, count: number, tanks: Moment["tanks"] = []) {
    const bullets = new Projectiles(world);
    const row = Array.from({ length: count }, (_, index) => ({ ...enemyAt(12 + index * 2, 100), id: 10 + index }));
    bullets.step(moment(0, row, tanks));
    const harms = [bullets.fire(shooter, bulletTowards(weapon, [10, 6.25, 100], -Math.PI / 2, 0), 0)];
    harms.push(...Array.from({ length: 10 }, (_, tick) => bullets.step(moment(tick + 1, row, tanks))));
    return { injuries: harms.flatMap(({ injuries }) => injuries), dents: harms.flatMap(({ dents }) => dents) };
  }

  it("go through one person into the next, and lose some of their force", () => {
    const { injuries } = harmInRow(Weapon.kar98kScoped, 5);
    expect(injuries.map(({ victimId }) => victimId)).toEqual([10, 11, 12]);
    const [first, second] = injuries;
    expect(second?.damage).toBeCloseTo((first?.damage ?? 0) * 0.8, 5);
    expect(harmInRow(Weapon.bar, 5).injuries).toHaveLength(2);
    expect(harmInRow(Weapon.thompson, 5).injuries).toHaveLength(1);
    expect(harmInRow(Weapon.ptrs, 5).injuries).toHaveLength(5);
  });

  it("dent a tank only from an anti-tank rifle", () => {
    const tanks = [tankAt([30, 5, 100], 0)];
    expect(harmInRow(Weapon.kar98kScoped, 0, tanks).dents).toEqual([]);
    const [dent] = harmInRow(Weapon.ptrs, 1, tanks).dents;
    expect(dent).toMatchObject({ weapon: Weapon.ptrs, tankId: 0, strike: { side: "side", isGlancing: false } });
    expect(harmInRow(Weapon.ptrs, 0, [tankAt([30, 5, 100], 0, Team.allies)]).dents).toEqual([]);
  });
});

describe("blades", () => {
  /** Strikes eastwards at somebody 2.6 m away who looks this way. */
  function blowOn(weapon: Weapon, yaw: number, aside = 0, height = 6.25) {
    const bullets = new Projectiles(world);
    const victim = { ...enemyAt(12.6, 100 + aside), yaw };
    bullets.step(moment(0, [victim]));
    return bullets.fire(shooter, bulletTowards(weapon, [10, height, 100], -Math.PI / 2, 0), 0).injuries[0] ?? null;
  }
  const facing = Math.PI / 2;

  it("reach far, kill with a spade wherever it lands, and nearly with a knife", () => {
    expect(blowOn(Weapon.spade, facing)?.damage).toBeGreaterThanOrEqual(100);
    expect(blowOn(Weapon.spade, facing, 0, 5.4)?.damage).toBeGreaterThanOrEqual(100);
    expect(blowOn(Weapon.knife, facing)?.damage).toBe(80);
  });

  it("need not be aimed well", () => {
    expect(blowOn(Weapon.knife, facing, 0.55)?.damage).toBe(80);
    expect(blowOn(Weapon.knife, facing, 1.2)).toBeNull();
  });

  it("kill from behind", () => {
    const stab = blowOn(Weapon.knife, -Math.PI / 2);
    expect(stab).toMatchObject({ isFromBehind: true, damage: 160 });
  });
});

describe("rockets", () => {
  const rocket = bulletTowards(Weapon.bazooka, [10, 6.25, 100], -Math.PI / 2, 0);

  /** Fires a rocket and tells all harm it does within two seconds. */
  function harmTo(combatants: Combatant[], tanks: Moment["tanks"] = []) {
    const rockets = new Projectiles(world);
    rockets.step(moment(0, combatants, tanks));
    rockets.fire(shooter, rocket, 0);
    const harms = Array.from({ length: 120 }, (_, tick) => rockets.step(moment(tick + 1, combatants, tanks)));
    return { injuries: harms.flatMap(({ injuries }) => injuries), dents: harms.flatMap(({ dents }) => dents) };
  }

  it("hurt everyone around but friends, and whoever fired if they stand too close", () => {
    const self = { ...enemyAt(23, 101), id: 1, team: Team.allies };
    const friend = { ...self, id: 3 };
    const { injuries } = harmTo([enemyAt(25, 100), { ...enemyAt(26, 105), id: 4 }, self, friend]);
    const damages = new Map(injuries.map(({ victimId, damage }) => [victimId, damage]));
    expect([...damages.keys()].toSorted((one, other) => one - other)).toEqual([1, 2, 4]);
    expect(damages.get(2)).toBeGreaterThan(100);
    expect(damages.get(4)).toBeLessThan(110);
    expect(injuries.every(({ means }) => means === KillMeans.blast)).toBe(true);
  });

  it("dent enemy tanks by the side they hit and its plates, and no friendly ones", () => {
    const { front, side, rear } = BAZOOKA.blast.armour;
    const damageOf = (yaw: number) => {
      return harmTo([], [tankAt([30, 5, 100], yaw)]).dents.map(({ damage, strike }) => {
        return strike?.organs.includes(TankOrgan.ammunition) === true ? damage / 1.6 : damage;
      });
    };
    const plates = tankTraits({ kind: TankKind.medium, make: Team.axis }).armour;
    expect(damageOf(Math.PI / 2)).toEqual([front * plates.front]);
    expect(damageOf(0)[0]).toBeCloseTo(side * plates.side, 5);
    expect(damageOf(-Math.PI / 2)).toEqual([rear * plates.rear]);
    expect(harmTo([], [tankAt([30, 5, 100], 0, Team.allies)]).dents).toEqual([]);
  });

  it("burst on a gun that stands in the way, and break it in two", () => {
    const { flak } = GunKind;
    const gun = { id: 7, kind: flak, make: Team.axis, place: [40, 5, 100], yaw: 0, gunnerId: null } as const;
    const place = { ...moment(0, []), guns: [{ ...gun, health: GUN_TRAITS[flak].health }] };
    const rockets = new Projectiles(world);
    rockets.step(place);
    rockets.fire(shooter, rocket, 0);
    const harms = Array.from({ length: 120 }, (_, tick) => rockets.step({ ...place, tick: tick + 1 }));
    expect(harms.flatMap(({ bursts }) => bursts)[0]?.place[0]).toBeCloseTo(39.4, 0);
    const [scrap] = harms.flatMap(({ scraps }) => scraps);
    expect(scrap?.damage).toBeGreaterThan(GUN_TRAITS[flak].health / 2);
  });

  it("do not reach a gunner in their hatch", () => {
    expect(harmTo([{ ...enemyAt(25, 100), isSheltered: true }]).injuries).toEqual([]);
  });
});

describe("fire at aircraft", () => {
  function planeAt(team: Team, place: PlanePose["place"]): PlanePose {
    const model = { kind: PlaneKind.fighter, make: team, team };
    return { id: 0, ...model, place, yaw: 0, pitch: 0, roll: 0, health: 400, pilotId: null, faults: ALL_SOUND };
  }

  /** Fires eastwards from the shooter's place and tells all that it does within a second. */
  function holesBy(weapon: Weapon, plane: PlanePose): Hole[] {
    const bullets = new Projectiles(world);
    const now = (tick: number) => moment(tick, [], [], [plane]);
    bullets.step(now(0));
    const harms = [bullets.fire(shooter, bulletTowards(weapon, [10, 30, 100], -Math.PI / 2, 0), 0)];
    harms.push(...Array.from({ length: 60 }, (_, tick) => bullets.step(now(tick + 1))));
    return harms.flatMap(({ holes }) => holes);
  }

  function damageBy(weapon: Weapon, plane: PlanePose): number[] {
    return holesBy(weapon, plane).map(({ damage }) => damage);
  }

  it("damages an enemy's, and spares friendly ones", () => {
    expect(damageBy(Weapon.garand, planeAt(Team.axis, [60, 30, 100]))).toEqual([GARAND.planeDamage]);
    expect(damageBy(Weapon.garand, planeAt(Team.allies, [60, 30, 100]))).toEqual([]);
  });

  it("hits the part that it meets, or that it bursts next to", () => {
    const partHit = (weapon: Weapon, plane: PlanePose) => holesBy(weapon, plane).map(({ part }) => part);
    // It faces -z, and the shots come from its left at z 100.
    expect(partHit(Weapon.garand, planeAt(Team.axis, [60, 30, 100]))).toEqual([PlanePart.leftWing]);
    expect(partHit(Weapon.garand, planeAt(Team.axis, [60, 30, 103]))).toEqual([PlanePart.engine]);
    expect(partHit(Weapon.garand, planeAt(Team.axis, [60, 30, 96]))).toEqual([PlanePart.tail]);
    expect(partHit(Weapon.flak, planeAt(Team.axis, [60, 32, 104]))).toEqual([PlanePart.engine]);
  });

  it("hurts a pilot through the side of their cockpit, but not with a shell that bursts outside", () => {
    const hurtBy = (weapon: Weapon, plane: PlanePose) => holesBy(weapon, plane).map(({ pilotDamage }) => pilotDamage);
    const passing = planeAt(Team.axis, [60, 29.3, 100]);
    expect(hurtBy(Weapon.garand, passing)).toEqual([GARAND.force.damage * 0.8]);
    expect(hurtBy(Weapon.garand, planeAt(Team.axis, [60, 29.3, 103]))).toEqual([0]);
    expect(hurtBy(Weapon.flak, passing)).toEqual([0]);
  });

  it("needs a direct hit, but for flak shells, which burst nearby", () => {
    const passedBelow = planeAt(Team.axis, [60, 32, 100]);
    expect(damageBy(Weapon.garand, passedBelow)).toEqual([]);
    expect(damageBy(Weapon.flak, passedBelow)).toEqual([FLAK.planeDamage]);
  });
});

describe("bombs", () => {
  it("damage tanks that they only fall beside, less with distance", () => {
    const damageAt = (z: number): number => {
      const bombs = new Projectiles(world);
      const tanks = [tankAt([60, 5, z], 0)];
      bombs.step(moment(0, [], tanks));
      bombs.fire(shooter, { ...bulletTowards(Weapon.mustangBomb, [60, 20, 100], 0, 0), velocity: [0, -30, 0] }, 0);
      const harms = Array.from({ length: 90 }, (_, tick) => bombs.step(moment(tick + 1, [], tanks)));
      return harms.flatMap(({ dents }) => dents).reduce((sum, { damage }) => sum + damage, 0);
    };
    expect(damageAt(104)).toBeGreaterThan(damageAt(108));
    expect(damageAt(104)).toBeLessThan(MUSTANG_BOMB.blast.nearArmour);
    expect(damageAt(130)).toBe(0);
  });
});
