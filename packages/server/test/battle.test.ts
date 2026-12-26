import { idle } from "@rookmarch/shared/combat/soldier";
import { villageTanks } from "@rookmarch/shared/maps/village";
import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { type PlayerInput, Slot } from "@rookmarch/shared/movement/player";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { HitPart, KillMeans, type KillNews, type WreckNews } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { FULL_TANK_HEALTH, Seat } from "@rookmarch/shared/vehicles/tank";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Battle } from "../src/match/battle.ts";
import type { Fighter } from "../src/match/fighter.ts";

const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [512, 28, 512] }, Material.soil);
const [alliedTank = [0, 0, 0]] = villageTanks(world, Team.allies).places;
const [axisTank = [0, 0, 0]] = villageTanks(world, Team.axis).places;

const EAST = -Math.PI / 2;
const still = idle({ yaw: EAST, pitch: 0 }, { isCrouched: false });

/** A battle in which every player does what the test says, tick by tick. */
class Stage {
  readonly kills: KillNews[] = [];
  readonly wrecks: WreckNews[] = [];
  readonly hits: HitPart[] = [];
  readonly battle = new Battle(world, {
    fired: () => undefined,
    hit: (_, { part }) => this.hits.push(part),
    hurt: () => undefined,
    killed: (news) => this.kills.push(news),
    wrecked: (news) => this.wrecks.push(news),
    respawned: () => undefined,
  });
  #count = 0;

  /** The first joins the Allies, the second the Axis, and so on. */
  join(feet?: Position): Fighter {
    const { fighter } = this.battle.enlist(this.#count);
    this.#count += 1;
    if (feet !== undefined) {
      fighter.standAt(feet);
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
    const tank = this.battle.tanks.find((pose) => pose.id === id);
    if (tank === undefined) {
      throw new Error(`Tank ${id} is not there.`);
    }
    return tank;
  }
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
    expect(stage.wrecks).toEqual([{ killerId: driver.id, tankId: 2 }]);
    expect(stage.kills).toEqual([{ killerId: driver.id, victimId: enemy.id, means: KillMeans.blast }]);
    expect(enemy.berth).toBeNull();
    expect(stage.tank(2).health).toBe(0);
    stage.play(60 * 25);
    expect(stage.battle.tanks.map(({ id }) => id)).toEqual([0, 1, 3]);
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
    expect(stage.wrecks).toEqual([{ killerId: hunter.id, tankId: 2 }]);
    expect(stage.kills).toEqual([]);
  });

  it("carry a gunner who can be shot, and who can shoot", () => {
    const stage = new Stage();
    const gunner = stage.join(beside(alliedTank));
    stage.play(10, [gunner, use]);
    stage.play(2, [gunner, () => ({ slot: Slot.second })]);
    const enemy = stage.join([alliedTank[0] + 30, alliedTank[1], alliedTank[2]]);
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

describe("a soldier in a battle", () => {
  it("falls to the ground when nothing is heard from their player", () => {
    const stage = new Stage();
    const fighter = stage.join([20, 18, 20]);
    stage.play(1, [fighter, () => ({ forward: 1 })]);
    stage.play(120);
    expect(fighter.soldier.body).toMatchObject({ velocity: [0, 0, 0], isGrounded: true });
    expect(fighter.soldier.body.feet[1]).toBe(14);
  });
});
