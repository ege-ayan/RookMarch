import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { type Loadout, PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { MUSTANG_BOMB } from "@rookmarch/shared/combat/plane-arms";
import { SMOKE } from "@rookmarch/shared/combat/smoke";
import { FULL_HEALTH, idle } from "@rookmarch/shared/combat/soldier";
import { shatter } from "@rookmarch/shared/destruction/shatter";
import { Medal } from "@rookmarch/shared/honours";
import type { GameMap } from "@rookmarch/shared/maps/game-map";
import { gunSites, planeSites, strongholdSites, supplySites, tankSites, zoneSites } from "@rookmarch/shared/maps/stage";
import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { type PlayerInput, Slot, standingAt } from "@rookmarch/shared/movement/player";
import { CrateKind, type PlanePose, type TankPose } from "@rookmarch/shared/protocol/poses";
import {
  type BurstNews,
  type CrushNews,
  HitPart,
  KillMeans,
  type KillNews,
  type StrikeNews,
  type WreckNews,
} from "@rookmarch/shared/protocol/server-message";
import { USUAL_LENGTH } from "@rookmarch/shared/room-plan";
import { RESPAWN_TICKS, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { frontPoint } from "@rookmarch/shared/spawn-points";
import { INTERMISSION_TICKS, WRECK_POINTS } from "@rookmarch/shared/standings";
import { BANDAGED_HEALTH, PLATES } from "@rookmarch/shared/strongholds";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import type { Arrival } from "@rookmarch/shared/vehicles/arrival";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import { GUN_TRAITS, GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { Seat, VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import { type Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { CAPTURE_POINTS, FREE_ZONE, holderOf, ZONE_POINT_TICKS } from "@rookmarch/shared/zones";
import { describe, expect, it } from "vitest";

import { Battle } from "../src/match/battle.ts";
import type { Fighter } from "../src/match/fighter.ts";

/** The vehicles of the village on nothing but level ground. */
const map = { ...VILLAGE, ground: () => 28, cars: [] };
const world = new VoxelWorld(map.ground);
world.fill({ from: [0, 0, 0], to: [WORLD_BLOCKS.x, 28, WORLD_BLOCKS.z] }, Material.soil);
const field = { map, world };

const MATCH_TICKS = USUAL_LENGTH.matchMinutes * 60 * TICKS_PER_SECOND;

type Site = { kind: number; make: Team; place: Position; yaw: number };

/** The first vehicle of a kind that a team starts with, and its id. */
function siteOf(sites: readonly Site[], wanted: { kind: number; team: Team }): Site & { id: number } {
  const id = sites.findIndex(({ kind, make }) => kind === wanted.kind && make === wanted.team);
  const site = sites[id];
  if (site === undefined) {
    throw new Error("The village has none of that kind.");
  }
  return { ...site, id };
}

const { place: alliedTank } = siteOf(tankSites(field), { kind: TankKind.medium, team: Team.allies });
const { place: axisTank, id: axisTankId } = siteOf(tankSites(field), { kind: TankKind.medium, team: Team.axis });
const { place: alliedPlane } = siteOf(planeSites(field), { kind: PlaneKind.fighter, team: Team.allies });
const { id: axisPlaneId } = siteOf(planeSites(field), {
  kind: PlaneKind.fighter,
  team: Team.axis,
});
const { place: alliedFlak } = siteOf(gunSites(field), { kind: GunKind.flak, team: Team.allies });

const PANZER = { type: VehicleKind.tank, kind: TankKind.medium, make: Team.axis } as const;
const SHERMAN_HEALTH = tankTraits({ kind: TankKind.medium, make: Team.allies }).health;
const PANZER_TRAITS = tankTraits(PANZER);
const MUSTANG_TRAITS = planeTraits({ kind: PlaneKind.fighter, make: Team.allies });
const MESSERSCHMITT = { type: VehicleKind.plane, kind: PlaneKind.fighter, make: Team.axis } as const;

const IN_TANK: Arrival = { type: VehicleKind.tank, kind: TankKind.medium };
const IN_PLANE: Arrival = { type: VehicleKind.plane, kind: PlaneKind.fighter };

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
  readonly crushed: CrushNews[] = [];
  readonly strikes: StrikeNews[] = [];
  readonly medals: Medal[] = [];
  restarts = 0;
  readonly battle: Battle;
  #count = 0;

  constructor(changes: Partial<Pick<GameMap, "cars" | "zones">> = {}) {
    this.battle = new Battle(
      { map: { ...map, ...changes }, world: repaired() },
      {
        fired: () => undefined,
        hit: (_, { part }) => this.hits.push(part),
        hurt: () => undefined,
        killed: (news) => this.kills.push(news),
        wrecked: (news) => this.wrecks.push(news),
        burst: (news) => this.bursts.push(news),
        built: (blocks) => this.built.push(...blocks),
        crushed: (news) => this.crushed.push(news),
        struck: (_, news) => this.strikes.push(news),
        honoured: (_, medals) => this.medals.push(...medals),
        scored: () => undefined,
        respawned: () => undefined,
        restarted: () => {
          this.restarts += 1;
        },
      },
    );
  }

  /** The first joins the Allies, the second the Axis, and so on. */
  join(feet?: Position, trade: Trade = Trade.tankHunter, changes: Partial<Loadout> = {}): Fighter {
    const team = this.#count % 2 === 0 ? Team.allies : Team.axis;
    const loadouts = PRESETS[trade];
    const own = { ...loadouts, [team]: { ...loadouts[team], ...changes } };
    const { fighter } = this.battle.enlist(this.#count, { team, loadouts: own });
    fighter.respawnsByItself = true;
    this.#count += 1;
    if (feet !== undefined) {
      fighter.place(standingAt(feet));
    }
    return fighter;
  }

  /** The next one to join comes in this. */
  joinIn(arrival: Arrival): Fighter {
    const fighter = this.join();
    this.battle.book(fighter, arrival);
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

function metresApart(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[2] - other[2]);
}

const use = (tick: number) => ({ use: tick < 5 });

function beside([x, y, z]: Position): Position {
  return [x, y, z + 2.2];
}

/** Far enough away to fire rockets at it. */
function southOf([x, y, z]: Position): Position {
  return [x, y, z + 9.5];
}

/** Lets something of an enemy burst in the middle of an aircraft until that is lost. */
function shootDown(stage: Stage, { id }: Fighter, { planeId, weapon }: { planeId: number; weapon: Weapon }): void {
  const { place, health } = stage.plane(planeId) ?? { place: [0, 0, 0], health: 0 };
  for (let hits = Math.ceil(health / ARSENAL[weapon].planeDamage); hits > 0; hits -= 1) {
    stage.battle.explodeFor({ id, team: Team.axis, tankId: null }, weapon, place);
  }
  expect(stage.plane(planeId)?.health ?? 0).toBe(0);
}

/** Fires down at the first aircraft, which flies east, so far to the left of its middle. Then one tick passes. */
function fireFromAbove(stage: Stage, { id }: Fighter, left = 0): void {
  const [x, y, z] = stage.plane(0)?.place ?? [0, 0, 0];
  const shot = { weapon: Weapon.garand, position: [x, y + 2, z - left], velocity: [0, -800, 0] } as const;
  stage.battle.fireFor({ id, team: Team.axis, tankId: null }, shot);
  stage.play(1);
}

/** A player who has come in the first allied tank. */
function withDriver(): { stage: Stage; driver: Fighter } {
  const stage = new Stage();
  const driver = stage.joinIn(IN_TANK);
  stage.play(10, [driver, () => ({})]);
  return { stage, driver };
}

describe("tanks in a battle", () => {
  it("are nowhere before a player comes in one, who drives off and gets out beside it", () => {
    expect(new Stage().battle.vehicles.tanks).toEqual([]);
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
    expect(stage.kills).toEqual([{ killerId: driver.id, victimId: enemy.id, means: KillMeans.crush, weapon: null }]);
    expect(friend.isAlive).toBe(true);
  });

  it("are destroyed by shells together with their crew, and replaced after a while", () => {
    const { stage, driver } = withDriver();
    const enemy = stage.joinIn(IN_TANK);
    // Both face each other along the same row, 66 m apart.
    const aimAt = (from: Position, to: Position) => ({
      yaw: Math.atan2(from[0] - to[0], from[2] - to[2]),
      pitch: -0.01,
    });
    stage.play(1000, [driver, (tick) => ({ ...aimAt(alliedTank, axisTank), fire: tick > 60 && tick % 10 === 0 })]);
    expect(stage.hits.filter((part) => part === HitPart.armour)).toHaveLength(4);
    expect(stage.strikes).toHaveLength(4);
    expect(stage.strikes.map(({ health }) => health).at(-1)).toBe(0);
    expect(stage.strikes[0]).toMatchObject({ tank: { make: Team.axis }, side: "front", weapon: Weapon.shermanGun });
    expect(stage.medals).toEqual(expect.arrayContaining([Medal.tankDuel, Medal.firstBlood]));
    const by = { killerId: driver.id, weapon: Weapon.shermanGun };
    expect(stage.wrecks).toEqual([{ ...by, vehicleId: axisTankId, vehicle: PANZER }]);
    expect(stage.kills).toEqual([{ ...by, victimId: enemy.id, means: KillMeans.blast }]);
    expect(enemy.berth).toBeNull();
    expect(stage.tank(axisTankId).health).toBe(0);
    stage.play(60 * 25);
    expect(stage.battle.vehicles.tanks.map(({ id }) => id)).not.toContain(axisTankId);
    const stock = () => stage.battle.stocksOf(Team.axis).find(({ model }) => model.kind === PANZER.kind);
    const { nextAt } = stock() ?? {};
    expect(stock()).toEqual({ model: PANZER, ready: 0, total: 1, nextAt });
    stage.play((nextAt ?? 0) - stage.battle.tick - 1);
    expect(stock()?.ready).toBe(0);
    stage.play(1);
    expect(stock()).toEqual({ model: PANZER, ready: 1, total: 1, nextAt: null });
    expect(nextAt).toBeGreaterThan(PANZER_TRAITS.replacementTicks);
  });

  it("drive through a wall of sandbags, which everyone is told of", () => {
    const { stage, driver } = withDriver();
    const [x, z] = blockUnder([alliedTank[0] + 12, 0, alliedTank[2]]);
    const y = Math.round(alliedTank[1] * 2);
    const wall: Block[] = Array.from({ length: 12 * 3 }, (_, index) => ({
      place: [x, y + (index % 3), z - 6 + Math.floor(index / 3)],
      material: Material.sandbag,
    }));
    for (const block of wall) {
      stage.battle.stage.world.setBlock(block);
    }
    stage.play(240, [driver, () => ({ forward: 1 })]);
    expect(stage.tank(0).place[0]).toBeGreaterThan(alliedTank[0] + 14);
    const broken = stage.crushed.flatMap(({ places }) => places);
    expect(broken.length).toBeGreaterThan(10);
    expect(broken.every(([column]) => column === x)).toBe(true);
    expect(stage.crushed[0]).toMatchObject({ tankId: 0 });
  });

  it("shrug off rifles but not rockets", () => {
    const stage = new Stage();
    const hunter = stage.join(southOf(axisTank));
    const driver = stage.joinIn(IN_TANK);
    const look = { yaw: 0, pitch: -0.05, aim: true };
    stage.play(120, [hunter, (tick) => ({ ...look, slot: Slot.second, fire: tick % 20 === 0 })]);
    expect(stage.tank(axisTankId).health).toBe(PANZER_TRAITS.health);
    stage.play(500, [hunter, (tick) => ({ ...look, slot: Slot.first, fire: tick % 20 === 0 })]);
    expect(stage.tank(axisTankId).health).toBe(0);
    const by = { killerId: hunter.id, weapon: Weapon.bazooka };
    expect(stage.wrecks).toEqual([{ ...by, vehicleId: axisTankId, vehicle: PANZER }]);
    expect(stage.kills).toEqual([{ ...by, victimId: driver.id, means: KillMeans.blast }]);
  });

  it("carry a gunner who can be shot, and who can shoot", () => {
    const stage = new Stage();
    const gunner = stage.joinIn(IN_TANK);
    stage.play(2, [gunner, () => ({ slot: Slot.second })]);
    const enemy = stage.join([alliedTank[0] + 30, alliedTank[1], alliedTank[2]], Trade.rifleman);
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

  it("are fetched back when nobody uses them", () => {
    const { stage, driver } = withDriver();
    stage.play(200, [driver, () => ({ forward: 1 })]);
    stage.play(10, [driver, use]);
    expect(stage.battle.stocksOf(Team.allies)[0]).toMatchObject({ ready: 0, total: 1, nextAt: null });
    stage.play(60 * 61);
    expect(stage.battle.vehicles.tanks).toEqual([]);
    expect(stage.battle.stocksOf(Team.allies)[0]).toMatchObject({ ready: 1, total: 1, nextAt: null });
  });

  it("let go of a player who leaves the match", () => {
    const { stage, driver } = withDriver();
    stage.battle.discharge(driver);
    stage.play(2);
    expect(stage.tank(0).driverId).toBeNull();
  });
});

describe("tanks that were left", () => {
  /** The first allied tank out in the open, with its driver beside it. */
  function withAbandonedTank(leaving: (tick: number) => Partial<PlayerInput> = use): { stage: Stage; driver: Fighter } {
    const { stage, driver } = withDriver();
    stage.play(200, [driver, () => ({ forward: 1 })]);
    stage.play(200, [driver, () => ({})]);
    stage.play(10, [driver, leaving]);
    expect(driver.berth).toBeNull();
    return { stage, driver };
  }

  it("belong to whoever comes first, and fight for them", () => {
    const { stage, driver } = withAbandonedTank();
    expect(stage.tank(0)).toMatchObject({ team: null, make: Team.allies });
    const thief = stage.join(beside(stage.tank(0).place));
    stage.play(10, [thief, use]);
    expect(thief.berth).toEqual({ tankId: 0, seat: Seat.driver });
    expect(stage.tank(0)).toMatchObject({ team: Team.axis, make: Team.allies });
    stage.play(10, [driver, use]);
    expect(driver.berth).toBeNull();
  });

  it("blow up when their crew holds the key on, with those who stand beside them", () => {
    const { stage, driver } = withAbandonedTank(() => ({ use: true }));
    const { place } = stage.tank(0);
    stage.play(60, [driver, () => ({ use: true })]);
    expect(stage.tank(0).isFused).toBe(true);
    driver.place(standingAt([place[0] - 30, 14, place[2]]));
    const thief = stage.join(beside(place));
    stage.play(20, [thief, use]);
    expect(thief.berth).toBeNull();
    stage.play(60 * 5);
    expect(stage.tank(0).health).toBe(0);
    expect(stage.wrecks).toMatchObject([{ killerId: driver.id, vehicleId: 0 }]);
    expect(stage.kills).toEqual([
      { killerId: driver.id, victimId: thief.id, means: KillMeans.blast, weapon: Weapon.charge },
    ]);
    expect(driver.isAlive).toBe(true);
  });

  it("stay whole when the key is only pressed", () => {
    const { stage } = withAbandonedTank();
    stage.play(60 * 6);
    expect(stage.tank(0)).toMatchObject({ isFused: false, health: SHERMAN_HEALTH });
  });
});

/** A pilot of the Allies in the air, and someone of the Axis on the ground. */
function withPilot(enemyFeet: Position = [20, 14, 20]): { stage: Stage; pilot: Fighter; enemy: Fighter } {
  const stage = new Stage();
  const pilot = stage.joinIn(IN_PLANE);
  const enemy = stage.join(enemyFeet);
  stage.play(10, [pilot, () => ({})]);
  return { stage, pilot, enemy };
}

describe("planes in a battle", () => {
  it("start in the air", () => {
    const { stage, pilot } = withPilot();
    expect(pilot.berth).toEqual({ planeId: 0, seat: Seat.pilot });
    stage.play(60, [pilot, () => ({})]);
    const { place = [0, 0, 0], ...plane } = stage.plane(0) ?? {};
    expect(plane).toMatchObject({ pilotId: pilot.id });
    expect(place[1]).toBeGreaterThan(alliedPlane[1] + 35);
    expect(place[0]).toBeGreaterThan(alliedPlane[0] + 35);
    expect(stage.battle.poses[0]?.feet).toEqual(place);
  });

  it("can be left with a parachute, crash without their pilot, and are replaced", () => {
    const { stage, pilot } = withPilot();
    stage.play(60, [pilot, () => ({})]);
    stage.play(10, [pilot, use]);
    expect(pilot.berth).toBeNull();
    // It opens by itself on the way down.
    expect(pilot.soldier.body).toMatchObject({ hasParachute: true, isParachuting: false });
    stage.play(60 * 12, [pilot, () => ({})]);
    expect(pilot.soldier.body).toMatchObject({ isGrounded: true, isParachuting: false });
    expect(pilot.health).toBe(100);
    expect(stage.plane(0)).toBeNull();
    expect(stage.kills).toEqual([]);
    stage.play(MUSTANG_TRAITS.replacementTicks);
    pilot.suffer(FULL_HEALTH);
    pilot.arrival = IN_PLANE;
    stage.play(RESPAWN_TICKS + 1);
    expect(stage.plane(0)).toMatchObject({ pilotId: pilot.id, health: MUSTANG_TRAITS.health });
  });

  it("fly on while nothing is heard from their pilot", () => {
    const { stage, pilot } = withPilot();
    stage.play(60 * 20);
    expect(stage.plane(0)).toMatchObject({ pilotId: pilot.id });
    expect(pilot.isAlive).toBe(true);
  });

  it("drop bombs on whoever is below", () => {
    // A bomb from 45 m falls for two and a half seconds and flies about 120 m meanwhile.
    const crowd = Array.from(
      { length: 12 },
      (_, index): Position => [alliedPlane[0] + 100 + index * 6, 14, alliedPlane[2]],
    );
    const stage = new Stage();
    const pilot = stage.joinIn(IN_PLANE);
    for (const feet of crowd) {
      stage.join(feet);
    }
    stage.play(300, [pilot, (tick) => ({ jump: tick === 5 })]);
    expect(stage.kills.length).toBeGreaterThan(0);
    expect(stage.kills.every(({ killerId, means }) => killerId === pilot.id && means === KillMeans.blast)).toBe(true);
  });

  it("take a tank with them when they are flown into it", () => {
    const { stage, pilot } = withPilot();
    // Every second one joins the Axis.
    stage.join([20, 14, 40]);
    const driver = stage.joinIn(IN_TANK);
    const target = [axisTank[0], axisTank[1] + 1, axisTank[2]] as const;
    const aimAtTank = () => {
      const [x, y, z] = stage.plane(0)?.place ?? target;
      const [across, along] = [x - target[0], z - target[2]];
      return { yaw: Math.atan2(across, along), pitch: Math.atan2(target[1] - y, Math.hypot(across, along)) };
    };
    stage.play(60 * 5, [pilot, aimAtTank]);
    expect(stage.bursts).toMatchObject([{ shooterId: pilot.id, weapon: Weapon.ram }]);
    expect(stage.tank(axisTankId).health).toBe(0);
    expect(stage.kills).toContainEqual({
      killerId: pilot.id,
      victimId: driver.id,
      means: KillMeans.blast,
      weapon: Weapon.ram,
    });
    expect(pilot.isAlive).toBe(false);
    expect(stage.plane(0)).toBeNull();
  });

  it("bring each other down when they collide", () => {
    const stage = new Stage();
    const [ally, enemy] = [stage.joinIn(IN_PLANE), stage.joinIn(IN_PLANE)];
    const towards = (own: number, other: number) => () => {
      const [from, to] = [stage.plane(own)?.place ?? [0, 0, 0], stage.plane(other)?.place ?? [0, 0, 0]];
      const [across, along] = [from[0] - to[0], from[2] - to[2]];
      return { yaw: Math.atan2(across, along), pitch: Math.atan2(to[1] - from[1], Math.hypot(across, along)) };
    };
    stage.play(60 * 4, [ally, towards(0, axisPlaneId)], [enemy, towards(axisPlaneId, 0)]);
    expect([ally, enemy].map(({ isAlive }) => isAlive)).toEqual([false, false]);
    expect([0, axisPlaneId].map((id) => stage.plane(id))).toEqual([null, null]);
  });

  it("get neither fuel nor repairs over their own base", () => {
    const { stage, pilot } = withPilot();
    const fuel = (): number => {
      const { ride } = stage.battle.actorOf(pilot);
      return ride?.seat === Seat.pilot ? ride.plane.fuel : 0;
    };
    // Around and low over the airfield.
    const homeward = () => {
      const [x, y, z] = stage.plane(0)?.place ?? alliedPlane;
      const [across, along] = [x - alliedPlane[0], z - alliedPlane[2]];
      return { yaw: Math.atan2(across, along), pitch: Math.min(0.3, (alliedPlane[1] + 22 - y) / 60) };
    };
    const seconds = 20;
    for (let tick = 0; tick < TICKS_PER_SECOND * seconds; tick += 1) {
      const before = fuel();
      stage.play(1, [pilot, homeward]);
      expect(fuel()).toBeLessThanOrEqual(before);
    }
    expect(fuel()).toBeLessThan(MUSTANG_TRAITS.flightTicks - TICKS_PER_SECOND * (seconds - 1));
  });

  it("fall with their pilot once they are shot down, who can still jump", () => {
    const { stage, pilot, enemy } = withPilot();
    shootDown(stage, enemy, { planeId: 0, weapon: Weapon.grenade });
    const by = { killerId: enemy.id, weapon: Weapon.grenade };
    expect(stage.wrecks).toMatchObject([{ ...by, vehicleId: 0 }]);
    stage.play(60, [pilot, () => ({ pitch: 1, fire: true, jump: true })]);
    expect(pilot).toMatchObject({ isAlive: true, berth: { planeId: 0, seat: Seat.pilot } });
    stage.play(10, [pilot, use]);
    expect(pilot.berth).toBeNull();
    stage.play(60 * 12, [pilot, () => ({})]);
    expect(pilot).toMatchObject({ isAlive: true, health: FULL_HEALTH });
    expect(stage.plane(0)).toBeNull();
    expect(stage.kills).toEqual([]);
    expect(stage.wrecks.length).toBe(1);
    expect(stage.battle.standings.points[Team.axis]).toBe(WRECK_POINTS.plane);
  });

  it("count as shot down once their pilot jumps out after a hit, but not if nobody hit them", () => {
    for (const wasHit of [true, false]) {
      const { stage, pilot, enemy } = withPilot();
      if (wasHit) {
        const shooter = { id: enemy.id, team: Team.axis, tankId: null };
        stage.battle.explodeFor(shooter, Weapon.grenade, stage.plane(0)?.place ?? [0, 0, 0]);
      }
      stage.play(10, [pilot, use]);
      expect(pilot.berth).toBeNull();
      stage.play(60 * 12, [pilot, () => ({})]);
      expect(stage.plane(0)).toBeNull();
      expect(stage.wrecks.length).toBe(wasHit ? 1 : 0);
      expect(stage.battle.standings.points[Team.axis]).toBe(wasHit ? WRECK_POINTS.plane : 0);
      expect(stage.kills).toEqual([]);
    }
  });

  it("are not given up by a pilot who wants to jump where nobody may", () => {
    const { stage, pilot, enemy } = withPilot();
    const westward = { yaw: Math.PI / 2, pitch: 0.05 };
    for (let tick = 0; tick < 60 * 30 && (stage.plane(0)?.place[0] ?? 0) > -5; tick += 1) {
      stage.play(1, [pilot, () => westward]);
    }
    const place = stage.plane(0)?.place ?? [0, 0, 0];
    expect(place[0]).toBeLessThan(0);
    stage.battle.explodeFor({ id: enemy.id, team: Team.axis, tankId: null }, Weapon.grenade, place);
    stage.play(10, [pilot, (tick) => ({ ...westward, ...use(tick) })]);
    expect(pilot.berth).toEqual({ planeId: 0, seat: Seat.pilot });
    expect(stage.plane(0)?.health).toBeGreaterThan(0);
    expect(stage.wrecks).toEqual([]);
  });

  it("count once for whoever shot off a wing when they lose the other by themselves", () => {
    const { stage, enemy } = withPilot();
    for (let shot = 0; shot < 100 && stage.plane(0)?.faults[PlanePart.leftWing] === false; shot += 1) {
      fireFromAbove(stage, enemy, 4);
    }
    // Nothing is heard from the pilot any more.
    stage.play(60);
    const { place, ...attitude } = stage.plane(0) ?? { place: [0, 0, 0], yaw: 0, pitch: 0, roll: 0 };
    // Something in the way of its right wing, 4 m from its middle.
    const [x, y, z] = plus(place, turnedOut(attitude, [4, 0, -8]));
    const [column, row, line] = [Math.floor(x * 2), Math.floor(y * 2), Math.floor(z * 2)];
    const wall = { from: [column - 1, row - 1, line - 1], to: [column + 1, row + 1, line + 1] } as const;
    world.fill(wall, Material.brick);
    stage.play(20);
    world.fill(wall, Material.air);
    expect(stage.plane(0)).toMatchObject({ health: 0, faults: { [PlanePart.rightWing]: true } });
    const wreck = { killerId: enemy.id, weapon: Weapon.garand, vehicleId: 0 };
    expect(stage.wrecks).toMatchObject([wreck]);
    stage.play(60 * 12);
    expect(stage.plane(0)).toBeNull();
    expect(stage.wrecks).toMatchObject([wreck]);
    expect(stage.battle.standings.points[Team.axis]).toBe(1 + WRECK_POINTS.plane);
  });

  it("do not save a pilot from bullets while they fall", () => {
    const { stage, pilot, enemy } = withPilot();
    shootDown(stage, enemy, { planeId: 0, weapon: Weapon.grenade });
    for (let shot = 0; shot < 3; shot += 1) {
      fireFromAbove(stage, enemy);
    }
    expect(stage.kills).toMatchObject([{ victimId: pilot.id, means: KillMeans.shot, weapon: Weapon.garand }]);
    expect(stage.wrecks.length).toBe(1);
    expect(stage.battle.standings.points[Team.axis]).toBe(1 + WRECK_POINTS.plane);
  });

  it("go down without their pilot, who can be shot in the cockpit", () => {
    const { stage, pilot, enemy } = withPilot();
    fireFromAbove(stage, enemy);
    expect(pilot.isAlive).toBe(true);
    expect(pilot.health).toBeLessThan(FULL_HEALTH);
    expect(stage.plane(0)?.health).toBeGreaterThan(0);
    fireFromAbove(stage, enemy);
    fireFromAbove(stage, enemy);
    expect(pilot.isAlive).toBe(false);
    const by = { killerId: enemy.id, weapon: Weapon.garand };
    expect(stage.kills).toEqual([{ ...by, victimId: pilot.id, means: KillMeans.shot }]);
    expect(stage.wrecks).toMatchObject([{ ...by, vehicleId: 0 }]);
    expect(stage.plane(0)).toMatchObject({ health: 0, pilotId: null });
    expect(stage.battle.standings.points[Team.axis]).toBe(1 + WRECK_POINTS.plane);
  });

  it("take a pilot with them who stays aboard, which whoever shot them down gets", () => {
    const { stage, pilot, enemy } = withPilot();
    shootDown(stage, enemy, { planeId: 0, weapon: Weapon.grenade });
    stage.play(60 * 10, [pilot, () => ({ pitch: 1, forward: 1 })]);
    const means = KillMeans.downed;
    expect(stage.kills).toEqual([{ killerId: enemy.id, victimId: pilot.id, means, weapon: Weapon.grenade }]);
    expect(stage.bursts.filter(({ weapon }) => weapon === Weapon.ram)).toEqual([]);
    expect(stage.battle.standings.points[Team.axis]).toBe(1 + WRECK_POINTS.plane);
  });

  it("are torn apart by a rocket, which leaves their pilot no time", () => {
    const { stage, pilot, enemy } = withPilot();
    shootDown(stage, enemy, { planeId: 0, weapon: Weapon.bazooka });
    expect(pilot.isAlive).toBe(false);
    expect(stage.kills).toMatchObject([{ victimId: pilot.id, means: KillMeans.downed, weapon: Weapon.bazooka }]);
  });

  it("are shot down from a flak gun together with their pilot", () => {
    const stage = new Stage();
    const gunner = stage.join([alliedFlak[0], alliedFlak[1], alliedFlak[2] + 1.2]);
    stage.play(10, [gunner, use]);
    expect(gunner.berth).toEqual({ gunId: 0, seat: Seat.gun });
    const pilot = stage.joinIn(IN_PLANE);
    // The plane comes straight at the gun, whose gunner keeps it in their sight.
    const aimAtPlane = () => {
      const [x, y, z] = stage.plane(axisPlaneId)?.place ?? [0, 0, 0];
      const [across, along] = [x - alliedFlak[0], z - alliedFlak[2]];
      const pitch = Math.atan2(y - alliedFlak[1] - 1.6, Math.hypot(across, along));
      return { yaw: Math.atan2(-across, -along), pitch, aim: true, fire: true };
    };
    const homeward = () => ({
      yaw: Math.atan2(
        (stage.plane(axisPlaneId)?.place[0] ?? 0) - alliedFlak[0],
        (stage.plane(axisPlaneId)?.place[2] ?? 0) - alliedFlak[2],
      ),
    });
    stage.play(60 * 6, [gunner, aimAtPlane], [pilot, homeward]);
    const by = { killerId: gunner.id, weapon: Weapon.flak };
    expect(stage.wrecks).toEqual([{ ...by, vehicleId: axisPlaneId, vehicle: MESSERSCHMITT }]);
    expect(stage.kills).toEqual([{ ...by, victimId: pilot.id, means: KillMeans.downed }]);
    expect(stage.hits.length).toBeGreaterThan(5);
  });
});

describe("a machine-gun nest", () => {
  it("serves whoever steps up to it, but only against what is in front", () => {
    const sites = gunSites(field);
    const nest = siteOf(sites, { kind: GunKind.machineGun, team: Team.axis });
    const [x, y, z] = nest.place;
    const stage = new Stage();
    const { behind, arc } = GUN_TRAITS[GunKind.machineGun];
    const gunner = stage.join([x + Math.sin(nest.yaw) * behind, y, z + Math.cos(nest.yaw) * behind]);
    const inFront = stage.join([x - Math.sin(nest.yaw) * 30, y, z - Math.cos(nest.yaw) * 30]);
    stage.play(10, [gunner, use]);
    expect(gunner.berth).toEqual({ gunId: nest.id, seat: Seat.gun });
    // Whatever they look at, the gun does not turn round to it.
    stage.play(60, [gunner, () => ({ yaw: nest.yaw + Math.PI, pitch: -0.03, fire: true })]);
    expect(stage.kills).toEqual([]);
    expect(arc).toBeLessThan(1);
    stage.play(120, [gunner, () => ({ yaw: nest.yaw, pitch: -0.02, aim: true, fire: true })]);
    expect(stage.kills).toMatchObject([{ killerId: gunner.id, victimId: inFront.id }]);
  });
});

describe("grenades in a battle", () => {
  it("roll to an enemy, hurt them and break what is weak, but not the ground", () => {
    world.fill({ from: [230, 28, 250], to: [300, 29, 262] }, Material.wood);
    const stage = new Stage();
    const thrower = stage.join([110, 14, 128], Trade.rifleman);
    const enemy = stage.join([128, 14.5, 128]);
    stage.play(300, [thrower, (tick) => ({ utility: tick < 3, pitch: -0.05 })]);
    const [burst] = stage.bursts;
    expect(burst).toMatchObject({ shooterId: thrower.id, weapon: Weapon.grenade });
    expect(stage.bursts).toHaveLength(1);
    expect(Math.abs((burst?.place[0] ?? 0) - 128)).toBeLessThan(6);
    expect(enemy.health).toBeLessThan(100);
    expect(thrower.soldier.arms.thrownLeft).toBe(1);
    expect(world.changedChunks.length).toBeGreaterThan(0);
    expect(world.topAt(...blockUnder(burst?.place ?? [0, 0, 0]))).toBe(28);
  });
});

/** An axis tank with someone in it, and an ally who has destroyed it. */
function withWreck(): Stage {
  const stage = new Stage();
  const hunter = stage.join(southOf(axisTank));
  stage.joinIn(IN_TANK);
  stage.play(10);
  const look = { yaw: 0, pitch: -0.05, aim: true };
  stage.play(500, [hunter, (tick) => ({ ...look, fire: tick % 20 === 0 })]);
  expect(stage.wrecks).toHaveLength(1);
  return stage;
}

describe("utilities in a battle", () => {
  it("hide from marksmen in smoke, which clears", () => {
    const stage = new Stage();
    const trooper = stage.join([110, 14, 128], Trade.assault);
    stage.play(300, [trooper, (tick) => ({ utility: tick < 3, pitch: -0.05 })]);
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
    const gunner = stage.join([110, 14, 128], Trade.gunner);
    const enemy = stage.join([20, 14, 20], Trade.rifleman);
    const friend = stage.join([20, 14, 40], Trade.rifleman);
    const spend = (tick: number) => ({ utility: tick % 80 < 3 });
    stage.play(300, [enemy, spend], [friend, spend], [gunner, (tick) => ({ utility: tick < 3, pitch: -0.9 })]);
    expect([enemy, friend].map(({ soldier }) => soldier.arms.thrownLeft)).toEqual([0, 0]);
    const [crate] = stage.battle.crates;
    expect(crate).toMatchObject({ kind: CrateKind.ammunition, team: Team.allies });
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

  it("put up three walls of sandbags in one life, but not on top of somebody", () => {
    const stage = new Stage();
    const builder = stage.join([110, 14, 128], Trade.shotgunner);
    const enemy = stage.join([111.5, 14, 128]);
    const press = (tick: number) => ({ utility: tick % 50 < 3 });
    stage.play(50, [builder, press]);
    expect(stage.built).toEqual([]);
    expect(builder.soldier.arms.thrownLeft).toBe(3);
    enemy.place(standingAt([20, 14, 20]));
    stage.play(50, [builder, press]);
    expect(stage.built).toHaveLength(6);
    stage.play(50, [builder, (tick) => ({ ...press(tick), yaw: -EAST })]);
    stage.play(100, [builder, (tick) => ({ ...press(tick), yaw: 0 })]);
    expect(stage.built).toHaveLength(18);
    expect(builder.soldier.arms.thrownLeft).toBe(0);
    expect(world.materialAt(223, 28, 256)).toBe(Material.sandbag);
    stage.battle.restart();
    expect(world.materialAt(223, 28, 256)).toBe(Material.air);
  });

  it("make friends feel better, out of a box of medicine", () => {
    const stage = new Stage();
    const medic = stage.join([110, 14, 128], Trade.rifleman, { utility: Weapon.medicineBox });
    const enemy = stage.join([20, 14, 20]);
    const friend = stage.join([20, 14, 40]);
    stage.play(200, [medic, (tick) => ({ utility: tick < 3, pitch: -0.9 })]);
    const [crate] = stage.battle.crates;
    expect(crate).toMatchObject({ kind: CrateKind.medicine });
    const [x, y, z] = crate?.place ?? [0, 0, 0];
    for (const fighter of [enemy, friend]) {
      fighter.place(standingAt([x + 1, y, z]));
      fighter.suffer(60);
    }
    stage.play(120);
    expect(friend.health).toBeGreaterThan(70);
    expect(enemy.health).toBe(40);
  });

  it("call bombs down on wherever red smoke rises", () => {
    const stage = new Stage();
    const caller = stage.join([110, 14, 128], Trade.rifleman, { utility: Weapon.signalSmoke });
    stage.play(300, [caller, (tick) => ({ utility: tick < 3, pitch: 0.4 })]);
    const [signal] = stage.bursts;
    expect(signal).toMatchObject({ weapon: Weapon.signalSmoke });
    const [x, y, z] = signal?.place ?? [0, 0, 0];
    const enemy = stage.join([x, y, z + 2]);
    stage.play(60 * 9);
    const bombs = stage.bursts.slice(1);
    expect(bombs.length).toBeGreaterThan(3);
    expect(bombs.every(({ weapon, shooterId }) => weapon === Weapon.airStrike && shooterId === caller.id)).toBe(true);
    expect(stage.kills).toMatchObject([{ killerId: caller.id, victimId: enemy.id, weapon: Weapon.airStrike }]);
  });

  it("wait in the ground for enemies, but let friends pass", () => {
    const stage = new Stage();
    stage.join([20, 14, 20]);
    const sapper = stage.join([110, 14, 128], Trade.shotgunner);
    const [enemy, friend] = [stage.join([20, 14, 40]), stage.join([20, 14, 60])];
    stage.play(300, [sapper, (tick) => ({ utility: tick < 3, pitch: -0.9 })]);
    const [mine] = stage.battle.crates;
    expect(mine).toMatchObject({ kind: CrateKind.mine, team: Team.axis });
    const [x, y, z] = mine?.place ?? [0, 0, 0];
    sapper.place(standingAt([20, 14, 80]));
    friend.place(standingAt([x + 0.5, y, z]));
    stage.play(60);
    expect(stage.battle.crates).toHaveLength(1);
    friend.place(standingAt([20, 14, 60]));
    enemy.place(standingAt([x + 2.5, y, z]));
    stage.play(90, [enemy, () => ({ yaw: -EAST, forward: 1 })]);
    expect(stage.kills).toMatchObject([{ killerId: sapper.id, victimId: enemy.id, weapon: Weapon.mineBurst }]);
    expect(stage.battle.crates).toEqual([]);
  });

  it("burn whoever stays where a molotov has burst", () => {
    const stage = new Stage();
    const thrower = stage.join([110, 14, 128], Trade.rifleman, { utility: Weapon.molotov });
    stage.play(200, [thrower, (tick) => ({ utility: tick < 3, pitch: 0.1 })]);
    const [burst] = stage.bursts;
    expect(burst).toMatchObject({ weapon: Weapon.molotov });
    const [x, , z] = burst?.place ?? [0, 0, 0];
    const enemy = stage.join([x + 1, 14, z]);
    stage.play(60);
    expect(enemy.health).toBeLessThan(90);
    enemy.place(standingAt([20, 14, 20]));
    const { health } = enemy;
    stage.play(60 * 4);
    expect(enemy.health).toBeGreaterThanOrEqual(health);
  });

  it("mark whom a sniper has in their scope", () => {
    const stage = new Stage();
    const sniper = stage.join([60, 14, 128], Trade.marksman);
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
    const shotgunner = stage.join([110, 14, 128], Trade.shotgunner);
    const enemy = stage.join([111.3, 14, 128]);
    stage.play(60, [shotgunner, (tick) => ({ slot: Slot.blade, fire: tick === 50 })]);
    expect(stage.kills).toEqual([
      { killerId: shotgunner.id, victimId: enemy.id, means: KillMeans.blade, weapon: Weapon.axe },
    ]);
    stage.play(RESPAWN_TICKS + 1);
    enemy.place(standingAt([114, 14, 128]));
    stage.play(120, [shotgunner, (tick) => ({ slot: Slot.first, pitch: -0.1, aim: true, fire: tick === 90 })]);
    expect(stage.kills).toHaveLength(2);
    expect(stage.kills[1]).toMatchObject({ victimId: enemy.id, means: KillMeans.shot });
    expect(stage.hits).toHaveLength(2);
  });
});

describe("a stab with the key for it", () => {
  it("does what the blade does, and names it", () => {
    const stage = new Stage();
    const rifleman = stage.join([110, 14, 128], Trade.rifleman);
    const enemy = stage.join([111.3, 14, 128]);
    stage.play(50, [rifleman, (tick) => ({ pitch: -0.3, melee: tick === 1 })]);
    expect(stage.kills).toEqual([
      { killerId: rifleman.id, victimId: enemy.id, means: KillMeans.blade, weapon: Weapon.spade },
    ]);
  });
});

describe("the weapon of the dead", () => {
  const seconds = (count: number): number => count * TICKS_PER_SECOND;

  function withDead(): { stage: Stage; survivor: Fighter } {
    const stage = new Stage();
    const survivor = stage.join([110, 14, 128], Trade.rifleman);
    const fallen = stage.join([111.2, 14, 128], Trade.assault);
    stage.battle.askFirst(stage.join([200, 14, 128]));
    stage.battle.injure({
      ...{ shooter: { id: survivor.id, team: Team.allies, tankId: null }, from: [110, 14, 128], damage: 200 },
      ...{ victimId: fallen.id, means: KillMeans.shot, weapon: Weapon.garand, part: null },
    });
    return { stage, survivor };
  }

  it("lies there for half a minute", () => {
    const { stage, survivor } = withDead();
    expect(stage.battle.droppedWeapons).toMatchObject([{ weapon: Weapon.mp40, place: [111.2, 14, 128] }]);
    stage.play(seconds(29), [survivor, () => ({})]);
    expect(stage.battle.droppedWeapons).toHaveLength(1);
    stage.play(seconds(2), [survivor, () => ({})]);
    expect(stage.battle.droppedWeapons).toEqual([]);
  });

  it("is exchanged for the one in the hands of whoever takes it, and back", () => {
    const { stage, survivor } = withDead();
    const { first } = survivor.soldier.arms;
    stage.play(10, [survivor, use]);
    expect(survivor.soldier.arms.weapons.first).toBe(Weapon.mp40);
    expect(stage.battle.droppedWeapons).toMatchObject([{ weapon: Weapon.garand }]);
    stage.play(10, [survivor, use]);
    expect(survivor.soldier.arms.weapons.first).toBe(Weapon.garand);
    expect(survivor.soldier.arms.first).toEqual(first);
    expect(stage.battle.droppedWeapons).toMatchObject([{ weapon: Weapon.mp40 }]);
  });

  it("gives ammunition to whoever has the same", () => {
    const { stage, survivor } = withDead();
    const { arms } = survivor.soldier;
    const weapons = { ...arms.weapons, first: Weapon.mp40 };
    survivor.become(
      { ...survivor.soldier, arms: { ...arms, weapons, first: { ...arms.first, reserve: 0 } } },
      survivor.look,
    );
    stage.play(10, [survivor, use]);
    expect(survivor.soldier.arms.weapons.first).toBe(Weapon.mp40);
    expect(survivor.soldier.arms.first.reserve).toBeGreaterThan(30);
    expect(stage.battle.droppedWeapons).toEqual([]);
  });

  it("sinks to the ground when that breaks under it", () => {
    const { stage, survivor } = withDead();
    const shooter = { id: survivor.id, team: survivor.team, tankId: null };
    stage.play(1);
    stage.battle.explodeFor(shooter, Weapon.il2Bomb, [111.2, 14, 128]);
    expect(stage.battle.droppedWeapons[0]?.place[1]).toBeLessThan(14);
  });
});

describe("a repair kit", () => {
  const work = () => ({ utility: true });

  it("mends a tank, which nothing else does", () => {
    const { stage, driver } = withDriver();
    stage.play(10, [driver, use]);
    const hunter = stage.join(southOf(alliedTank), Trade.rifleman, { primary: Weapon.panzerschreck });
    stage.play(60, [hunter, (tick) => ({ yaw: 0, pitch: -0.05, aim: true, fire: tick === 30 })]);
    const hurt = stage.tank(0).health;
    expect(hurt).toBeLessThan(SHERMAN_HEALTH);
    stage.play(60 * 10);
    expect(stage.tank(0).health).toBe(hurt);
    const mechanic = stage.join(beside(alliedTank), Trade.rifleman);
    stage.play(100, [mechanic, work]);
    expect(stage.tank(0).health).toBe(hurt);
    const engineer = stage.join([20, 14, 20]);
    expect(engineer.team).toBe(Team.axis);
    const friend = stage.join(beside(alliedTank));
    stage.play(200, [friend, work]);
    expect(stage.tank(0).health).toBeGreaterThan(hurt + SHERMAN_HEALTH * 0.35);
  });

  it("brings a gun back that has been shot to pieces", () => {
    const stage = new Stage();
    const nest = siteOf(gunSites(field), { kind: GunKind.machineGun, team: Team.axis });
    const [x, y, z] = nest.place;
    const hunter = stage.join([x - 20, y, z]);
    const gunner = stage.join([x + 1.2, y, z]);
    stage.play(10, [gunner, use]);
    const health = () => stage.battle.vehicles.guns.find(({ id }) => id === nest.id)?.health ?? 0;
    expect(health()).toBe(GUN_TRAITS[GunKind.machineGun].health);
    const shoot = (tick: number): Partial<PlayerInput> => ({ pitch: -0.06, aim: true, fire: tick === 30 });
    stage.play(60, [hunter, shoot]);
    expect(health()).toBe(0);
    expect(gunner.berth).toBeNull();
    stage.play(RESPAWN_TICKS + 1);
    gunner.place(standingAt([x + 1.2, y, z]));
    stage.play(10, [gunner, use]);
    expect(gunner.berth).toBeNull();
    stage.play(120, [gunner, work]);
    expect(health()).toBeGreaterThan(0);
    stage.play(60, [gunner, () => ({})]);
    stage.play(10, [gunner, use]);
    expect(gunner.berth).toEqual({ gunId: nest.id, seat: Seat.gun });
  });
});

describe("light vehicles", () => {
  it("wait for whoever comes by, and are back where they were some time after they were left or lost", () => {
    const stage = new Stage({ cars: VILLAGE.cars });
    const [jeep] = stage.battle.vehicles.tanks;
    expect(stage.battle.vehicles.tanks.map(({ kind }) => kind)).toEqual([TankKind.car, TankKind.car]);
    expect(stage.battle.stocksOf(Team.allies).some(({ model }) => model.kind === TankKind.car)).toBe(false);
    const place = jeep?.place ?? [0, 0, 0];
    const driver = stage.join(beside(place));
    stage.play(10, [driver, use]);
    expect(driver.berth).toEqual({ tankId: jeep?.id, seat: Seat.driver });
    stage.play(120, [driver, () => ({ forward: 1 })]);
    const id = jeep?.id ?? -1;
    expect(metresApart(stage.tank(id).place, place)).toBeGreaterThan(12);
    stage.play(10, [driver, use]);
    stage.play(60 * 130);
    expect(metresApart(stage.tank(id).place, place)).toBeLessThan(0.5);
  });

  it("are no shelter: whoever drives one can be shot", () => {
    const stage = new Stage({ cars: VILLAGE.cars });
    const [jeep] = stage.battle.vehicles.tanks;
    const [x, y, z] = jeep?.place ?? [0, 0, 0];
    const driver = stage.join([x, y, z + 2.2]);
    stage.play(10, [driver, use]);
    const { feet = [0, 0, 0] } = stage.battle.poses.find(({ id }) => id === driver.id) ?? {};
    const enemy = stage.join([feet[0], y, feet[2] - 12], Trade.marksman);
    const pitch = Math.atan2(feet[1] + 1.2 - (y + 1.62), 12);
    stage.play(60, [enemy, (tick) => ({ yaw: Math.PI, pitch, aim: true, fire: tick === 40 })]);
    expect(stage.hits).toEqual([HitPart.body]);
    expect(driver.health).toBeLessThan(40);
  });
});

describe("strongholds", () => {
  const [hospital = [0, 0, 0], armoury = [0, 0, 0]] = strongholdSites(field);

  it("help a whole team for as long as it holds them, and go over to whoever takes them", () => {
    const stage = new Stage();
    const taker = stage.join(hospital);
    const enemy = stage.join([20, 14, 20]);
    const friend = stage.join([20, 14, 40]);
    stage.play(400);
    expect(stage.battle.strongholds.map(holderOf)).toEqual([Team.allies, null]);
    expect([taker, friend, enemy].map(({ health }) => health)).toEqual([
      FULL_HEALTH + BANDAGED_HEALTH,
      FULL_HEALTH + BANDAGED_HEALTH,
      FULL_HEALTH,
    ]);
    taker.place(standingAt([20, 14, 60]));
    enemy.place(standingAt(hospital));
    stage.play(800);
    expect(stage.battle.strongholds.map(holderOf)).toEqual([Team.axis, null]);
    expect([taker, friend, enemy].map(({ health }) => health)).toEqual([
      FULL_HEALTH,
      FULL_HEALTH,
      FULL_HEALTH + BANDAGED_HEALTH,
    ]);
  });

  it("put plates on everybody, which stop bullets first but no fall", () => {
    const stage = new Stage();
    const taker = stage.join(armoury);
    stage.play(400);
    expect(taker.plates).toBe(PLATES);
    taker.suffer(30);
    expect(taker).toMatchObject({ plates: PLATES - 30, health: FULL_HEALTH });
    taker.suffer(30, false);
    expect(taker).toMatchObject({ plates: PLATES - 30, health: FULL_HEALTH - 30 });
    taker.suffer(60);
    expect(taker).toMatchObject({ plates: 0, health: FULL_HEALTH - 30 - 40 });
  });
});

describe("the ammunition of a map", () => {
  it("is there for both sides", () => {
    const stage = new Stage();
    const [depot = [0, 0, 0]] = supplySites(field);
    const all = [stage.join([20, 14, 20], Trade.rifleman), stage.join([20, 14, 40], Trade.rifleman)];
    const spend = (tick: number) => ({ utility: tick % 80 < 3 });
    stage.play(300, ...all.map((fighter) => [fighter, spend] as const));
    expect(all.map(({ soldier }) => soldier.arms.thrownLeft)).toEqual([0, 0]);
    for (const fighter of all) {
      fighter.place(standingAt(depot));
    }
    stage.play(5);
    expect(all.map(({ soldier }) => soldier.arms.thrownLeft)).toEqual([2, 2]);
  });
});

describe("coming in a vehicle", () => {
  const heavy: Arrival = { type: VehicleKind.tank, kind: TankKind.heavy };

  it("puts whoever asked for it into a tank, or an aircraft in the air, once", () => {
    const stage = new Stage();
    const [driver, , pilot] = [stage.join(), stage.join(), stage.join()];
    for (const fighter of [driver, pilot]) {
      fighter.suffer(FULL_HEALTH);
    }
    stage.battle.book(driver, heavy);
    stage.battle.book(pilot, IN_PLANE);
    stage.play(RESPAWN_TICKS + 1);
    expect(driver.berth?.seat).toBe(Seat.driver);
    expect(stage.battle.vehicles.tanks).toMatchObject([
      { driverId: driver.id, kind: TankKind.heavy, make: Team.allies },
    ]);
    expect(pilot.berth?.seat).toBe(Seat.pilot);
    expect(stage.battle.vehicles.planes).toMatchObject([{ pilotId: pilot.id, kind: PlaneKind.fighter }]);
    driver.suffer(FULL_HEALTH);
    driver.berth = null;
    stage.play(RESPAWN_TICKS + 1);
    expect(driver).toMatchObject({ isAlive: true, berth: null });
  });

  it("leaves them on foot when none is ready", () => {
    const stage = new Stage();
    const [first, , second] = [stage.join(), stage.join(), stage.join()];
    for (const fighter of [first, second]) {
      fighter.suffer(FULL_HEALTH);
      stage.battle.book(fighter, IN_TANK);
    }
    stage.play(RESPAWN_TICKS + 1);
    expect([first, second].map(({ berth }) => berth)).toEqual([{ seat: Seat.driver, tankId: 0 }, null]);
  });

  it("happens at once at the base, and else only in the next life", () => {
    const stage = new Stage();
    const [atHome, , away] = [stage.join(), stage.join(), stage.join([256, 14, 160])];
    stage.battle.book(atHome, heavy);
    stage.battle.book(away, IN_TANK);
    expect(atHome.berth?.seat).toBe(Seat.driver);
    expect(away.berth).toBeNull();
  });

  it("is what people are asked for first, whom nobody sees before", () => {
    const stage = new Stage();
    const [quick, slow] = [stage.join(), stage.join()];
    for (const fighter of [quick, slow]) {
      fighter.respawnsByItself = false;
    }
    stage.battle.askFirst(quick);
    stage.battle.askFirst(slow);
    expect(stage.battle.poses).toEqual([]);
    stage.battle.book(quick, IN_TANK);
    stage.play(1);
    expect(quick.isAlive).toBe(false);
    quick.ask();
    stage.play(1);
    expect(quick).toMatchObject({ isAlive: true, berth: { seat: Seat.driver } });
    expect(slow.isAlive).toBe(false);
    stage.play(60 * 20);
    expect(slow).toMatchObject({ isAlive: false, isChoosing: true });
    slow.ask();
    stage.play(1);
    expect(slow).toMatchObject({ isAlive: true, berth: null });
    expect(stage.battle.standings.scores.every(({ deaths }) => deaths === 0)).toBe(true);
    stage.battle.restart();
    expect([quick, slow].map(({ isChoosing }) => isChoosing)).toEqual([true, true]);
  });
});

describe("coming back only when asked to", () => {
  it("takes as long as the player likes, but never less than for the others", () => {
    const stage = new Stage();
    const fighter = stage.join();
    fighter.respawnsByItself = false;
    fighter.suffer(FULL_HEALTH);
    stage.play(60 * 20);
    expect(fighter).toMatchObject({ isAlive: false, respawnTicks: 0 });
    fighter.choose(PRESETS[Trade.gunner]);
    fighter.ask();
    stage.play(1);
    expect(fighter.isAlive).toBe(true);
    expect(fighter.pose.weapon).toBe(Weapon.bar);
    fighter.suffer(FULL_HEALTH);
    fighter.ask();
    stage.play(RESPAWN_TICKS - 1);
    expect(fighter.isAlive).toBe(false);
    stage.play(1);
    expect(fighter.isAlive).toBe(true);
  });
});

describe("the score of a battle", () => {
  it("counts a tank with its crew, and starts from nothing in the next match", () => {
    const stage = withWreck();
    expect(stage.battle.standings).toMatchObject({
      isOver: false,
      points: { [Team.allies]: 1 + WRECK_POINTS.tank, [Team.axis]: 0, [Team.comintern]: 0 },
      scores: [
        { playerId: 0, points: 1 + WRECK_POINTS.tank, kills: 1, deaths: 0 },
        { playerId: 1, points: 0, kills: 0, deaths: 1 },
      ],
    });
    shatter(world, [128, 14, 128], MUSTANG_BOMB.blast.power);
    expect(world.changedChunks.length).toBeGreaterThan(0);
    stage.battle.restart();
    expect(stage.battle.standings).toMatchObject({ points: { [Team.allies]: 0 }, endsAt: 510 + MATCH_TICKS });
    expect(world.changedChunks).toEqual([]);
    expect(stage.battle.vehicles.tanks).toEqual([]);
    expect(stage.battle.stocksOf(Team.axis).every(({ ready, total }) => ready === total)).toBe(true);
    expect(stage.battle.fighters.every(({ isAlive, berth }) => isAlive && berth === null)).toBe(true);
  });

  // A whole match passes in it.
  it("harms nobody between two matches", { timeout: 20_000 }, () => {
    const stage = new Stage();
    const shooter = stage.join([20, 14, 20], Trade.rifleman);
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

describe("a battle for zones", () => {
  const [zoneA = [0, 0, 0]] = zoneSites(field);
  /** Longer than one person needs for a flag. */
  const CaptureTicks = 400;

  function contested(changes: Partial<Pick<GameMap, "zones">> = {}): Stage {
    const stage = new Stage(changes);
    stage.battle.contestZones();
    return stage;
  }

  it("gives points to a team for what it holds, and to people for what they take", () => {
    const stage = contested();
    stage.join(zoneA);
    expect(stage.battle.zones).toEqual([FREE_ZONE, FREE_ZONE, FREE_ZONE]);
    stage.play(CaptureTicks);
    expect(stage.battle.zones.map(holderOf)).toEqual([Team.allies, null, null]);
    const before = stage.battle.standings.points[Team.allies];
    stage.play(ZONE_POINT_TICKS * 3);
    const { points, scores } = stage.battle.standings;
    expect(points).toMatchObject({ [Team.allies]: before + 3, [Team.axis]: 0 });
    expect(scores).toMatchObject([{ playerId: 0, points: CAPTURE_POINTS, kills: 0 }]);
  });

  it("lets somebody come back at a zone while it is theirs, and at the base once it is not", () => {
    const stage = contested();
    const holder = stage.join(zoneA);
    const fallen = stage.join();
    stage.battle.transfer(fallen, Team.allies);
    fallen.spawnPoint = 1;
    fallen.respawnsByItself = true;
    const metres = (): number =>
      Math.hypot(fallen.soldier.body.feet[0] - zoneA[0], fallen.soldier.body.feet[2] - zoneA[2]);
    stage.play(RESPAWN_TICKS + 1);
    expect(stage.battle.openPoints(Team.allies)).toEqual([0, 1]);
    expect(metres()).toBeLessThan(26);

    fallen.die();
    stage.battle.discharge(holder);
    const [x, y, z] = zoneA;
    stage.join([x + 1, y, z]);
    stage.join([x - 1, y, z]);
    stage.play(RESPAWN_TICKS + 1);
    expect(stage.battle.openPoints(Team.allies)).toEqual([0]);
    expect(metres()).toBeGreaterThan(40);
  });

  it("lets whoever is not ahead come back at the front, before the next zone", () => {
    // Both far to the south of the bases, and the first one nearer.
    const [near, far] = [
      [252, 300],
      [252, 380],
    ] as const;
    const stage = contested({ zones: [near, far] });
    const holder = stage.join([near[0], 14, near[1]]);
    const fallen = stage.join();
    stage.play(CaptureTicks);
    // Nobody comes in where an enemy sees them at once.
    stage.battle.discharge(holder);
    fallen.die();
    fallen.spawnPoint = frontPoint(stage.battle.stage.map);
    stage.play(RESPAWN_TICKS + 1);
    expect(stage.battle.openPoints(Team.axis)).toContain(fallen.spawnPoint);
    expect(stage.battle.openPoints(Team.allies)).not.toContain(fallen.spawnPoint);
    const [x, , z] = fallen.soldier.body.feet;
    expect(Math.abs(Math.hypot(x - near[0], z - near[1]) - 70)).toBeLessThan(26);
  });

  it("gives a team nothing for a kill", () => {
    const stage = contested();
    const driver = stage.joinIn(IN_TANK);
    stage.play(10, [driver, () => ({})]);
    const [x, y, z] = alliedTank;
    const victim = stage.join([x + 14, y, z]);
    stage.play(240, [driver, () => ({ forward: 1 })]);
    expect(victim.isAlive).toBe(false);
    expect(stage.battle.standings).toMatchObject({
      points: { [Team.allies]: 0, [Team.axis]: 0 },
      scores: [{ kills: 1, points: 1 }, { deaths: 1 }],
    });
  });

  it("leaves a flag alone while enemies are there, and does not count the crew of a tank", () => {
    const stage = contested();
    const [x, y, z] = zoneA;
    const driver = stage.joinIn(IN_TANK);
    stage.join([x + 3, y, z]);
    stage.play(60, [driver, () => ({})]);
    expect(stage.battle.zones[0]).toMatchObject({ flag: Team.axis, isContested: false });
    stage.join([x - 3, y, z]);
    stage.play(CaptureTicks, [driver, () => ({})]);
    expect(stage.battle.zones[0]).toMatchObject({ isHeld: false, isContested: true });
  });

  it("starts over with bare poles", () => {
    const stage = contested();
    stage.join(zoneA);
    stage.play(CaptureTicks);
    stage.battle.restart();
    expect(stage.battle.zones).toEqual([FREE_ZONE, FREE_ZONE, FREE_ZONE]);
  });
});

describe("a soldier in a battle", () => {
  it("changes their loadout at once at their base, and elsewhere when they come back", () => {
    const stage = new Stage();
    const fighter = stage.join();
    fighter.choose(PRESETS[Trade.assault]);
    expect(fighter.pose.weapon).toBe(Weapon.thompson);
    fighter.place(standingAt([20, 14, 20]));
    fighter.choose(PRESETS[Trade.gunner]);
    expect(fighter.pose.weapon).toBe(Weapon.thompson);
    fighter.suffer(100);
    stage.play(RESPAWN_TICKS + 1);
    expect(fighter.isAlive).toBe(true);
    expect(fighter.pose.weapon).toBe(Weapon.bar);
  });

  it("is hurt by a fall and killed by a deep one, for which nobody gets a point", () => {
    const stage = new Stage();
    const lucky = stage.join([100, 20, 100]);
    const unlucky = stage.join([110, 27, 100]);
    stage.play(120, [lucky, () => ({})], [unlucky, () => ({})]);
    expect(lucky.health).toBeGreaterThan(55);
    expect(lucky.health).toBeLessThan(80);
    expect(stage.kills).toEqual([{ killerId: unlucky.id, victimId: unlucky.id, means: KillMeans.fall, weapon: null }]);
    expect(stage.battle.standings.points).toEqual({ [Team.allies]: 0, [Team.axis]: 0, [Team.comintern]: 0 });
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
      const shooter = stage.join([60, 14, 60], Trade.marksman);
      stage.join([60, 14, 200]);
      const friend = stage.join([70, 14, 60]);
      stage.play(20, [shooter, () => ({ aim: true, pitch: -0.03 })], [friend, () => ({})]);
      stage.play(20, [shooter, (tick) => ({ aim: true, pitch: -0.03, fire: tick === 0 })], [friend, () => ({})]);
      expect(friend.isAlive).toBe(!hasFriendlyFire);
      expect(stage.battle.standings.points).toEqual({ [Team.allies]: 0, [Team.axis]: 0, [Team.comintern]: 0 });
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
