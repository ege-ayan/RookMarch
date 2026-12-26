import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { Kit } from "@rookmarch/shared/combat/kits";
import { BOMB } from "@rookmarch/shared/combat/mounted-arms";
import { SMOKE } from "@rookmarch/shared/combat/smoke";
import { idle } from "@rookmarch/shared/combat/soldier";
import { shatter } from "@rookmarch/shared/destruction/shatter";
import { villageFlaks, villagePlanes, villageTanks } from "@rookmarch/shared/maps/village";
import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { type PlayerInput, Slot, standingAt } from "@rookmarch/shared/movement/player";
import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import {
  type BurstNews,
  HitPart,
  KillMeans,
  type KillNews,
  type WreckNews,
} from "@rookmarch/shared/protocol/server-message";
import { INTERMISSION_TICKS, MATCH_TICKS, WRECK_POINTS } from "@rookmarch/shared/standings";
import { Team } from "@rookmarch/shared/team";
import { FULL_PLANE_HEALTH } from "@rookmarch/shared/vehicles/plane";
import { Seat, VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { FULL_TANK_HEALTH } from "@rookmarch/shared/vehicles/tank";
import { Material } from "@rookmarch/shared/world/material";
import { type Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Battle } from "../src/match/battle.ts";
import type { Fighter } from "../src/match/fighter.ts";

const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [512, 28, 512] }, Material.soil);
const [alliedTank = [0, 0, 0]] = villageTanks(world, Team.allies).places;
const [axisTank = [0, 0, 0]] = villageTanks(world, Team.axis).places;
const [alliedPlane = [0, 0, 0]] = villagePlanes(world, Team.allies).places;
const [axisPlane = [0, 0, 0]] = villagePlanes(world, Team.axis).places;
const [alliedFlak = [0, 0, 0]] = villageFlaks(world, Team.allies).places;

const EAST = -Math.PI / 2;
const still = idle({ yaw: EAST, pitch: 0 }, { isCrouched: false });

function repaired(): VoxelWorld {
  world.repair();
  return world;
}

/** A battle in which every player does what the test says, tick by tick. */
class Stage {
  readonly kills: KillNews[] = [];
  readonly wrecks: WreckNews[] = [];
  readonly bursts: BurstNews[] = [];
  readonly hits: HitPart[] = [];
  readonly built: Block[] = [];
  restarts = 0;
  readonly battle = new Battle(repaired(), {
    fired: () => undefined,
    hit: (_, { part }) => this.hits.push(part),
    hurt: () => undefined,
    killed: (news) => this.kills.push(news),
    wrecked: (news) => this.wrecks.push(news),
    burst: (news) => this.bursts.push(news),
    built: (blocks) => this.built.push(...blocks),
    respawned: () => undefined,
    restarted: () => {
      this.restarts += 1;
    },
  });
  #count = 0;

  /** The first joins the Allies, the second the Axis, and so on. */
  join(feet?: Position, kit: Kit = Kit.antiTank): Fighter {
    const team = this.#count % 2 === 0 ? Team.allies : Team.axis;
    const { fighter } = this.battle.enlist(this.#count, { team, kit });
    this.#count += 1;
    if (feet !== undefined) {
      fighter.place(standingAt(feet));
    }
    return fighter;
  }

  play(ticks: number, ...parts: readonly (readonly [Fighter, (tick: number) => Partial<PlayerInput>])[]): void {
    for (let tick = 0; tick < ticks; tick += 1) {
      for (const [{ commands }, inputAt] of parts) {
        const command = { sequence: commands.lastCommand + 1, input: { ...still, ...inputAt(tick) } };
        commands.add({ seenTick: this.battle.tick, commands: [command] });
      }
      this.battle.step();
    }
  }

  tank(id: number): TankPose {
    const tank = this.battle.vehicles.tanks.find((pose) => pose.id === id);
    if (tank === undefined) {
      throw new Error(`Tank ${id} is not there.`);
    }
    return tank;
  }

  /** Null when nothing is left of it. */
  plane(id: number): PlanePose | null {
    return this.battle.vehicles.planes.find((pose) => pose.id === id) ?? null;
  }
}

function blockUnder([x, , z]: Position): [x: number, z: number] {
  return [Math.floor(x * 2), Math.floor(z * 2)];
}

const use = (tick: number) => ({ use: tick < 5 });

function beside([x, y, z]: Position): Position {
  return [x, y, z + 2.2];
}

/** A player in the driver's seat of the first allied tank. */
function withDriver(): { stage: Stage; driver: Fighter } {
  const stage = new Stage();
  const driver = stage.join(beside(alliedTank));
  stage.play(10, [driver, use]);
  return { stage, driver };
}

describe("tanks in a battle", () => {
  it("let a player in who drives off and gets out beside it", () => {
    const { stage, driver } = withDriver();
    expect(driver.berth).toEqual({ tankId: 0, seat: Seat.driver });
    stage.play(120, [driver, () => ({ forward: 1 })]);
    const { place } = stage.tank(0);
    expect(place[0]).toBeGreaterThan(alliedTank[0] + 8);
    expect(stage.battle.poses[0]?.feet).toEqual(place);
    stage.play(10, [driver, use]);
    expect(driver.berth).toBeNull();
    const { feet } = driver.soldier.body;
    expect(Math.hypot(feet[0] - stage.tank(0).place[0], feet[2] - stage.tank(0).place[2])).toBeGreaterThan(1.6);
    // The empty tank rolls to a stop.
    stage.play(120, [driver, () => ({})]);
    const stopped = stage.tank(0).place;
    stage.play(10, [driver, () => ({})]);
    expect(stage.tank(0).place).toEqual(stopped);
  });

  it("have a second seat and let nobody into the enemy's", () => {
    const { stage, driver } = withDriver();
    const enemy = stage.join(beside(alliedTank));
    const friend = stage.join(beside(alliedTank));
    stage.play(10, [enemy, use], [friend, use]);
    expect(enemy.berth).toBeNull();
    expect(friend.berth).toEqual({ tankId: 0, seat: Seat.gunner });
    expect(stage.tank(0)).toMatchObject({ driverId: driver.id, gunnerId: friend.id });
    stage.play(2, [friend, () => ({ slot: Slot.first })]);
    expect(friend.berth?.seat).toBe(Seat.gunner);
    stage.play(10, [driver, use]);
    stage.play(2, [friend, () => ({ slot: Slot.first })]);
    expect(stage.tank(0)).toMatchObject({ driverId: friend.id, gunnerId: null });
  });

  it("run over enemies in their way, but push friends aside", () => {
    const { stage, driver } = withDriver();
    const way: Position = [alliedTank[0] + 14, alliedTank[1], alliedTank[2]];
    const enemy = stage.join(way);
    const friend = stage.join([way[0] + 3, way[1], way[2]]);
    stage.play(240, [driver, () => ({ forward: 1 })], [enemy, () => ({})], [friend, () => ({})]);
    expect(stage.kills).toEqual([{ killerId: driver.id, victimId: enemy.id, means: KillMeans.crush }]);
    expect(friend.isAlive).toBe(true);
  });

  it("are destroyed by shells together with their crew, and replaced after 90 seconds", () => {
    const { stage, driver } = withDriver();
    const enemy = stage.join(beside(axisTank));
    stage.play(10, [enemy, use]);
    // Both face each other along the same row, 66 m apart.
    const aimAt = (from: Position, to: Position) => ({
      yaw: Math.atan2(from[0] - to[0], from[2] - to[2]),
      pitch: -0.01,
    });
    stage.play(1000, [driver, (tick) => ({ ...aimAt(alliedTank, axisTank), fire: tick > 60 && tick % 10 === 0 })]);
    expect(stage.hits.filter((part) => part === HitPart.armour)).toHaveLength(4);
    expect(stage.wrecks).toEqual([{ killerId: driver.id, kind: VehicleKind.tank, vehicleId: 2 }]);
    expect(stage.kills).toEqual([{ killerId: driver.id, victimId: enemy.id, means: KillMeans.blast }]);
    expect(enemy.berth).toBeNull();
    expect(stage.tank(2).health).toBe(0);
    stage.play(60 * 25);
    expect(stage.battle.vehicles.tanks.map(({ id }) => id)).toEqual([0, 1, 3]);
    stage.play(60 * 70);
    expect(stage.tank(2)).toMatchObject({ health: FULL_TANK_HEALTH, place: axisTank });
  });

  it("shrug off rifles but not rockets", () => {
    const stage = new Stage();
    const hunter = stage.join([axisTank[0], axisTank[1], axisTank[2] - 20]);
    const look = { yaw: Math.PI, pitch: -0.01, aim: true };
    stage.play(120, [hunter, (tick) => ({ ...look, fire: tick % 20 === 0 })]);
    expect(stage.tank(2).health).toBe(FULL_TANK_HEALTH);
    stage.play(500, [hunter, (tick) => ({ ...look, slot: Slot.second, fire: tick % 20 === 0 })]);
    expect(stage.tank(2).health).toBe(0);
    expect(stage.wrecks).toEqual([{ killerId: hunter.id, kind: VehicleKind.tank, vehicleId: 2 }]);
    expect(stage.kills).toEqual([]);
  });

  it("carry a gunner who can be shot, and who can shoot", () => {
    const stage = new Stage();
    const gunner = stage.join(beside(alliedTank));
    stage.play(10, [gunner, use]);
    stage.play(2, [gunner, () => ({ slot: Slot.second })]);
    const enemy = stage.join([alliedTank[0] + 30, alliedTank[1], alliedTank[2]], Kit.rifleman);
    const [from, to] = [stage.battle.poses[0]?.feet ?? alliedTank, enemy.soldier.body.feet];
    const yaw = Math.atan2(to[0] - from[0], to[2] - from[2]);
    const rise = from[1] + 1.4 - (to[1] + 1.62);
    const pitch = Math.atan2(rise, Math.hypot(to[0] - from[0], to[2] - from[2]));
    stage.play(60, [enemy, (tick) => ({ yaw, pitch, aim: true, fire: tick === 20 })]);
    expect(gunner.health).toBe(50);
    stage.play(120, [
      gunner,
      () => ({ yaw: shortestTurn(Math.PI, yaw), pitch: -pitch - 0.012, aim: true, fire: true }),
    ]);
    expect(stage.kills).toMatchObject([{ killerId: gunner.id, victimId: enemy.id }]);
  });

  it("go back to where they started when nobody uses them", () => {
    const { stage, driver } = withDriver();
    stage.play(200, [driver, () => ({ forward: 1 })]);
    stage.play(10, [driver, use]);
    stage.play(60 * 61);
    expect(stage.tank(0).place).toEqual(alliedTank);
  });

  it("let go of a player who leaves the match", () => {
    const { stage, driver } = withDriver();
    stage.battle.discharge(driver);
    stage.play(2);
    expect(stage.tank(0).driverId).toBeNull();
  });
});

/** A pilot of the Allies in the air, and someone of the Axis on the ground. */
function withPilot(enemyFeet: Position = [20, 14, 20]): { stage: Stage; pilot: Fighter; enemy: Fighter } {
  const stage = new Stage();
  const pilot = stage.join(beside(alliedPlane));
  const enemy = stage.join(enemyFeet);
  stage.play(10, [pilot, use]);
  return { stage, pilot, enemy };
}

describe("planes in a battle", () => {
  it("start in the air as soon as someone gets in", () => {
    const { stage, pilot } = withPilot();
    expect(pilot.berth).toEqual({ planeId: 0, seat: Seat.pilot });
    stage.play(60, [pilot, () => ({})]);
    const { place = [0, 0, 0], ...plane } = stage.plane(0) ?? {};
    expect(plane).toMatchObject({ pilotId: pilot.id, isParked: false });
    expect(place[1]).toBeGreaterThan(alliedPlane[1] + 35);
    expect(place[0]).toBeGreaterThan(alliedPlane[0] + 35);
    expect(stage.battle.poses[0]?.feet).toEqual(place);
  });

  it("can be left with a parachute, crash without their pilot, and are replaced", () => {
    const { stage, pilot } = withPilot();
    stage.play(60, [pilot, () => ({})]);
    stage.play(10, [pilot, use]);
    expect(pilot.berth).toBeNull();
    expect(pilot.pose.isParachuting).toBe(true);
    stage.play(60 * 12, [pilot, () => ({})]);
    expect(pilot.soldier.body).toMatchObject({ isGrounded: true, isParachuting: false });
    expect(pilot.health).toBe(100);
    expect(stage.plane(0)).toBeNull();
    expect(stage.kills).toEqual([]);
    stage.play(60 * 61);
    expect(stage.plane(0)).toMatchObject({ isParked: true, pilotId: null, health: FULL_PLANE_HEALTH });
  });

  it("fly on while nothing is heard from their pilot", () => {
    const { stage, pilot } = withPilot();
    stage.play(60 * 20);
    expect(stage.plane(0)).toMatchObject({ pilotId: pilot.id });
    expect(pilot.isAlive).toBe(true);
  });

  it("drop bombs on whoever is below", () => {
    // A bomb from 45 m falls for three seconds and flies about 140 m meanwhile.
    const crowd = Array.from(
      { length: 12 },
      (_, index): Position => [alliedPlane[0] + 100 + index * 6, 14, alliedPlane[2]],
    );
    const stage = new Stage();
    const pilot = stage.join(beside(alliedPlane));
    for (const feet of crowd) {
      stage.join(feet);
    }
    stage.play(10, [pilot, use]);
    stage.play(300, [pilot, (tick) => ({ jump: tick === 5 })]);
    expect(stage.kills.length).toBeGreaterThan(0);
    expect(stage.kills.every(({ killerId, means }) => killerId === pilot.id && means === KillMeans.blast)).toBe(true);
  });

  it("are shot down from a flak gun together with their pilot", () => {
    const stage = new Stage();
    const gunner = stage.join([alliedFlak[0], alliedFlak[1], alliedFlak[2] + 1.2]);
    const pilot = stage.join(beside(axisPlane));
    stage.play(10, [gunner, use]);
    expect(gunner.berth).toEqual({ flakId: 0, seat: Seat.flak });
    stage.play(10, [pilot, use]);
    // The plane comes straight at the gun, whose gunner keeps it in their sight.
    const aimAtPlane = () => {
      const [x, y, z] = stage.plane(1)?.place ?? [0, 0, 0];
      const [across, along] = [x - alliedFlak[0], z - alliedFlak[2]];
      const pitch = Math.atan2(y - alliedFlak[1] - 1.6, Math.hypot(across, along));
      return { yaw: Math.atan2(-across, -along), pitch, aim: true, fire: true };
    };
    const homeward = () => ({
      yaw: Math.atan2((stage.plane(1)?.place[0] ?? 0) - alliedFlak[0], (stage.plane(1)?.place[2] ?? 0) - alliedFlak[2]),
    });
    stage.play(60 * 6, [gunner, aimAtPlane], [pilot, homeward]);
    expect(stage.wrecks).toEqual([{ killerId: gunner.id, kind: VehicleKind.plane, vehicleId: 1 }]);
    expect(stage.kills).toEqual([{ killerId: gunner.id, victimId: pilot.id, means: KillMeans.downed }]);
    expect(stage.hits.length).toBeGreaterThan(5);
  });
});

describe("grenades in a battle", () => {
  it("roll to an enemy, hurt them and break what is weak, but not the ground", () => {
    world.fill({ from: [230, 28, 250], to: [300, 29, 262] }, Material.wood);
    const stage = new Stage();
    const thrower = stage.join([110, 14, 128], Kit.rifleman);
    const enemy = stage.join([128, 14.5, 128]);
    stage.play(300, [thrower, (tick) => ({ grenade: tick < 3, pitch: -0.05 })]);
    const [burst] = stage.bursts;
    expect(burst).toMatchObject({ shooterId: thrower.id, weapon: Weapon.grenade });
    expect(stage.bursts).toHaveLength(1);
    expect(Math.abs((burst?.place[0] ?? 0) - 128)).toBeLessThan(6);
    expect(enemy.health).toBeLessThan(100);
    expect(thrower.soldier.arms.thrownLeft).toBe(1);
    expect(world.changedChunks.length).toBeGreaterThan(0);
    expect(world.topAt(...blockUnder(burst?.place ?? [0, 0, 0]))).toBe(28);
  });

  it("take the ground from under a parked plane, which sinks with it", () => {
    const stage = new Stage();
    const before = stage.plane(0)?.place[1] ?? 0;
    const tanker = stage.join([alliedPlane[0] - 20, 14, alliedPlane[2]]);
    const pitch = Math.atan2(-1.7, 20);
    stage.play(120, [tanker, (tick) => ({ slot: Slot.second, pitch, aim: true, fire: tick > 40 && tick % 2 === 0 })]);
    expect(stage.bursts.length).toBeGreaterThan(0);
    expect(stage.plane(0)?.place[1] ?? before).toBeLessThanOrEqual(before);
  });
});

/** An axis tank with someone in it, and an ally who has destroyed it. */
function withWreck(): Stage {
  const stage = new Stage();
  const hunter = stage.join([axisTank[0], axisTank[1], axisTank[2] - 20]);
  const driver = stage.join(beside(axisTank));
  stage.play(10, [driver, use]);
  const look = { yaw: Math.PI, pitch: -0.01, aim: true, slot: Slot.second };
  stage.play(500, [hunter, (tick) => ({ ...look, fire: tick % 20 === 0 })]);
  expect(stage.wrecks).toHaveLength(1);
  return stage;
}

describe("the kits in a battle", () => {
  it("hide from marksmen in smoke, which clears", () => {
    const stage = new Stage();
    const trooper = stage.join([110, 14, 128], Kit.shockTrooper);
    stage.play(300, [trooper, (tick) => ({ grenade: tick < 3, pitch: -0.05 })]);
    const [burst] = stage.bursts;
    expect(burst).toMatchObject({ weapon: Weapon.smokeGrenade });
    const [x] = burst?.place ?? [0];
    const [from, to]: [Position, Position] = [
      [x - 20, 15.5, 128],
      [x + 20, 15.5, 128],
    ];
    expect(stage.battle.isSmokeBetween(from, to)).toBe(true);
    expect(stage.battle.isSmokeBetween([x - 20, 15.5, 148], [x + 20, 15.5, 148])).toBe(false);
    stage.play(SMOKE.ticks);
    expect(stage.battle.isSmokeBetween(from, to)).toBe(false);
    expect(world.changedChunks).toEqual([]);
  });

  it("give their friends, but not their enemies, new ammunition", () => {
    const stage = new Stage();
    const gunner = stage.join([110, 14, 128], Kit.support);
    const enemy = stage.join([20, 14, 20], Kit.rifleman);
    const friend = stage.join([20, 14, 40], Kit.rifleman);
    const spend = (tick: number) => ({ grenade: tick % 80 < 3 });
    stage.play(300, [enemy, spend], [friend, spend], [gunner, (tick) => ({ grenade: tick < 3, pitch: -0.9 })]);
    expect([enemy, friend].map(({ soldier }) => soldier.arms.thrownLeft)).toEqual([0, 0]);
    const [crate] = stage.battle.crates;
    expect(crate).toMatchObject({ team: Team.allies });
    const [x, y, z] = crate?.place ?? [0, 0, 0];
    expect(y).toBe(14);
    for (const fighter of [enemy, friend]) {
      fighter.place(standingAt([x + 1, y, z]));
    }
    stage.play(5);
    expect([enemy, friend].map(({ soldier }) => soldier.arms.thrownLeft)).toEqual([0, 2]);
    stage.play(60 * 90);
    expect(stage.battle.crates).toEqual([]);
  });

  it("put up two walls of sandbags in one life, but not on top of somebody", () => {
    const stage = new Stage();
    const builder = stage.join([110, 14, 128], Kit.support);
    const enemy = stage.join([111.5, 14, 128]);
    const press = (tick: number) => ({ build: tick % 10 < 3 });
    stage.play(20, [builder, press]);
    expect(stage.built).toEqual([]);
    enemy.place(standingAt([20, 14, 20]));
    stage.play(10, [builder, press]);
    expect(stage.built).toHaveLength(6);
    stage.play(40, [builder, (tick) => ({ ...press(tick), yaw: -EAST })]);
    expect(stage.built).toHaveLength(12);
    expect(world.materialAt(223, 28, 256)).toBe(Material.sandbag);
    stage.battle.restart();
    expect(world.materialAt(223, 28, 256)).toBe(Material.air);
  });

  it("mark whom a sniper has in their scope", () => {
    const stage = new Stage();
    const sniper = stage.join([60, 14, 128], Kit.sniper);
    const enemy = stage.join([160, 14, 128]);
    const isMarked = ({ id }: Fighter) => stage.battle.poses.find((pose) => pose.id === id)?.isMarked;
    stage.play(30, [sniper, () => ({ pitch: -0.005 })]);
    expect(isMarked(enemy)).toBe(false);
    stage.play(30, [sniper, () => ({ pitch: -0.005, aim: true })]);
    expect(isMarked(enemy)).toBe(true);
    expect(isMarked(sniper)).toBe(false);
    stage.play(60 * 5, [sniper, () => ({ yaw: 0 })]);
    expect(isMarked(enemy)).toBe(false);
  });

  it("kill silently from near by, and with one shell of shot", () => {
    const stage = new Stage();
    const shotgunner = stage.join([110, 14, 128], Kit.shotgunner);
    const enemy = stage.join([111.3, 14, 128]);
    stage.play(60, [shotgunner, (tick) => ({ slot: Slot.second, fire: tick === 50 })]);
    expect(stage.kills).toEqual([{ killerId: shotgunner.id, victimId: enemy.id, means: KillMeans.blade }]);
    stage.play(60 * 6);
    enemy.place(standingAt([114, 14, 128]));
    stage.play(120, [shotgunner, (tick) => ({ slot: Slot.first, pitch: -0.1, aim: true, fire: tick === 90 })]);
    expect(stage.kills).toHaveLength(2);
    expect(stage.kills[1]).toMatchObject({ victimId: enemy.id, means: KillMeans.shot });
    expect(stage.hits).toHaveLength(2);
  });
});

describe("the score of a battle", () => {
  it("counts a tank with its crew, and starts from nothing in the next match", () => {
    const stage = withWreck();
    expect(stage.battle.standings).toMatchObject({
      isOver: false,
      points: { [Team.allies]: 1 + WRECK_POINTS.tank, [Team.axis]: 0 },
      scores: [
        { playerId: 0, points: 1 + WRECK_POINTS.tank, kills: 1, deaths: 0 },
        { playerId: 1, points: 0, kills: 0, deaths: 1 },
      ],
    });
    shatter(world, [128, 14, 128], BOMB.blast.power);
    expect(world.changedChunks.length).toBeGreaterThan(0);
    stage.battle.restart();
    expect(stage.battle.standings).toMatchObject({ points: { [Team.allies]: 0 }, endsAt: 510 + MATCH_TICKS });
    expect(world.changedChunks).toEqual([]);
    expect(stage.tank(2)).toMatchObject({ health: FULL_TANK_HEALTH, driverId: null, place: axisTank });
    expect(stage.battle.fighters.every(({ isAlive, berth }) => isAlive && berth === null)).toBe(true);
  });

  it("harms nobody between two matches", () => {
    const stage = new Stage();
    const shooter = stage.join([20, 14, 20], Kit.rifleman);
    const victim = stage.join([30, 14, 20]);
    const shoot = (tick: number) => ({ pitch: -0.03, aim: true, fire: tick % 60 === 30 });
    stage.play(MATCH_TICKS - 1);
    expect(stage.battle.standings.isOver).toBe(false);
    stage.play(240, [shooter, shoot]);
    expect(stage.battle.standings).toMatchObject({ isOver: true, endsAt: MATCH_TICKS + INTERMISSION_TICKS });
    expect(victim.health).toBe(100);
    expect(stage.hits).toEqual([]);
    stage.play(INTERMISSION_TICKS - 240);
    expect(stage.restarts).toBe(0);
    stage.play(1);
    expect(stage.restarts).toBe(1);
    expect(stage.battle.standings.isOver).toBe(false);
  });
});

describe("a soldier in a battle", () => {
  it("changes their kit at once at their base, and elsewhere when they come back", () => {
    const stage = new Stage();
    const fighter = stage.join();
    fighter.choose(Kit.shockTrooper);
    expect(fighter.pose.weapon).toBe(Weapon.thompson);
    fighter.place(standingAt([20, 14, 20]));
    fighter.choose(Kit.support);
    expect(fighter.pose.weapon).toBe(Weapon.thompson);
    fighter.suffer(100);
    stage.play(60 * 6);
    expect(fighter.isAlive).toBe(true);
    expect(fighter.pose.weapon).toBe(Weapon.bar);
  });

  it("is hurt by a fall and killed by a deep one, for which nobody gets a point", () => {
    const stage = new Stage();
    const lucky = stage.join([100, 20, 100]);
    const unlucky = stage.join([110, 24, 100]);
    stage.play(120, [lucky, () => ({})], [unlucky, () => ({})]);
    expect(lucky.health).toBeGreaterThan(40);
    expect(lucky.health).toBeLessThan(60);
    expect(stage.kills).toEqual([{ killerId: unlucky.id, victimId: unlucky.id, means: KillMeans.fall }]);
    expect(stage.battle.standings.points).toEqual({ [Team.allies]: 0, [Team.axis]: 0 });
  });

  it("rides on the tank of an enemy without being run over", () => {
    const { stage, driver } = withDriver();
    const rider = stage.join([alliedTank[0] - 2, alliedTank[1] + 1.8, alliedTank[2]]);
    stage.play(90, [driver, () => ({ forward: 1 })], [rider, () => ({})]);
    const { place } = stage.tank(0);
    expect(place[0]).toBeGreaterThan(alliedTank[0] + 4);
    expect(rider.soldier.body.feet[0]).toBeCloseTo(place[0] - 2, 0);
    expect(rider.isAlive).toBe(true);
  });

  it("can shoot friends only where the room allows it, and gets nothing for that", () => {
    for (const hasFriendlyFire of [false, true]) {
      const stage = new Stage();
      stage.battle.hasFriendlyFire = hasFriendlyFire;
      const shooter = stage.join([100, 14, 100], Kit.boltRifleman);
      stage.join([100, 14, 140]);
      const friend = stage.join([110, 14, 100]);
      stage.play(20, [shooter, () => ({ aim: true, pitch: -0.03 })], [friend, () => ({})]);
      stage.play(20, [shooter, (tick) => ({ aim: true, pitch: -0.03, fire: tick === 0 })], [friend, () => ({})]);
      expect(friend.isAlive).toBe(!hasFriendlyFire);
      expect(stage.battle.standings.points).toEqual({ [Team.allies]: 0, [Team.axis]: 0 });
    }
  });

  it("falls to the ground when nothing is heard from their player", () => {
    const stage = new Stage();
    const fighter = stage.join([20, 18, 20]);
    stage.play(1, [fighter, () => ({ forward: 1 })]);
    stage.play(120);
    expect(fighter.soldier.body).toMatchObject({ velocity: [0, 0, 0], isGrounded: true });
    expect(fighter.soldier.body.feet[1]).toBe(14);
  });
});
