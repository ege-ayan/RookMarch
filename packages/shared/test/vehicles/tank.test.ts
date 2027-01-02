import { describe, expect, it } from "vitest";

import { takeOut } from "#/destruction/shatter.ts";
import { buildStage, tankSites, teamsOf } from "#/maps/stage.ts";
import { directionOf } from "#/movement/angles.ts";
import type { Position } from "#/movement/collision.ts";
import { HULL, type Hull, keptOut, TANK_DECKS } from "#/movement/hulls.ts";
import { standingAt } from "#/movement/player.ts";
import { TEAMS, Team } from "#/team.ts";
import { firstArmour, pierced, woundOf } from "#/vehicles/armour.ts";
import { type Engine, FOOTBALL_ENGINE } from "#/vehicles/engine.ts";
import { crushedBy, obstruction, overlaps } from "#/vehicles/footprint.ts";
import { stepTank } from "#/vehicles/step-tank.ts";
import { NO_ORDERS, parkedTank, type TankOrders, type TankState } from "#/vehicles/tank.ts";
import { tankBuild } from "#/vehicles/tank-builds.ts";
import { NO_FAULTS, TankFault, withFaults } from "#/vehicles/tank-faults.ts";
import { faultsFrom, splintersIn, TankOrgan } from "#/vehicles/tank-insides.ts";
import { TANK_KINDS, TankKind, type TankType } from "#/vehicles/tank-kinds.ts";
import { tankTraits } from "#/vehicles/tank-traits.ts";
import { gunDirection } from "#/vehicles/turret.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

import { VILLAGE } from "../fixtures/village.ts";

const EAST = -Math.PI / 2;

/** Level ground 5 m up, with whatever `build` adds. */
function field(build: (world: VoxelWorld) => void = () => undefined): VoxelWorld {
  const world = new VoxelWorld();
  world.fill({ from: [0, 0, 0], to: [512, 10, 512] }, Material.soil);
  build(world);
  return world;
}

/** The same numbers from 0 to 1 every time. */
function repeatable(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

/** All that come from a base. A car stands beside a road. */
const SPAWNED_KINDS = TANK_KINDS.filter((kind) => kind !== TankKind.car);
const TANKS: readonly TankType[] = TEAMS.flatMap((make) => SPAWNED_KINDS.map((kind) => ({ kind, make })));
const CARS: readonly TankType[] = TEAMS.map((make) => ({ kind: TankKind.car, make }));

const FORWARD: TankOrders = { ...NO_ORDERS, forward: 1 };

const stage = buildStage(VILLAGE);
const village = stage.world;

/** Every state of a tank over these ticks. */
function drive(world: VoxelWorld, start: TankState, ticks: number, ordersAt: (tick: number) => TankOrders) {
  let tank = start;
  return Array.from({ length: ticks }, (_, tick) => {
    ({ tank } = stepTank(world, tank, ordersAt(tick), []));
    return tank;
  });
}

function last(states: readonly TankState[]): TankState {
  const state = states.at(-1);
  if (state === undefined) {
    throw new Error("Nothing was driven.");
  }
  return state;
}

function hullAt(tankId: number, place: Position, yaw: number): Hull {
  const still = { pitch: 0, roll: 0, speed: 0, turn: 0 };
  return { tankId, place, yaw, ...still, size: HULL, decks: TANK_DECKS };
}

describe("the tanks of a match of football", () => {
  it("all drive alike, and faster than any was built", () => {
    const placeAfter = (type: TankType, engine?: Engine): Position => {
      let tank = parkedTank([20, 5, 100], EAST, type);
      for (let tick = 0; tick < 180; tick += 1) {
        ({ tank } = stepTank(field(), tank, { ...FORWARD, right: tick < 60 ? 0 : 0.2 }, [], engine));
      }
      return tank.place;
    };
    const [sherman, panzer] = [Team.allies, Team.axis].map((make) => ({ kind: TankKind.medium, make }));
    if (sherman === undefined || panzer === undefined) {
      throw new Error("Both sides have a medium tank.");
    }
    expect(placeAfter(panzer, FOOTBALL_ENGINE)).toEqual(placeAfter(sherman, FOOTBALL_ENGINE));
    expect(placeAfter(sherman, FOOTBALL_ENGINE)[0]).toBeGreaterThan(placeAfter(sherman)[0] + 5);
  });
});

describe("a tank on the move", () => {
  it("stays exactly where it is parked", () => {
    const parked = parkedTank([20, 5, 20], EAST);
    expect(last(drive(field(), parked, 300, () => NO_ORDERS)).place).toEqual([20, 5, 20]);
  });

  it.each([...TANKS, ...CARS])("reaches its speed within three seconds and brakes to a stop ($make, $kind)", (type) => {
    const parked = parkedTank([20, 5, 20], EAST, type);
    const states = drive(field(), parked, 330, (tick) => (tick < 180 ? FORWARD : NO_ORDERS));
    expect(states[179]?.speed).toBeCloseTo(tankTraits(type).speed, 5);
    expect(last(states).speed).toBe(0);
    expect(last(states).place[2]).toBeCloseTo(20, 3);
  });

  it.each(CARS)("turns only while it rolls, if it has wheels ($make)", (type) => {
    const parked = parkedTank([40, 5, 40], EAST, type);
    const right = { ...NO_ORDERS, right: 1 };
    expect(last(drive(field(), parked, 120, () => right)).yaw).toBe(parked.yaw);
    const rolling = last(drive(field(), parked, 120, () => ({ ...right, forward: 1 })));
    expect(Math.abs(rolling.yaw - parked.yaw)).toBeGreaterThan(0.6);
  });

  it("turns on the spot", () => {
    const world = field();
    const states = drive(world, parkedTank([20, 5, 20], 0), 120, () => ({ ...NO_ORDERS, right: 1 }));
    expect(last(states).yaw).toBeLessThan(-1.5);
    expect(last(states).place).toEqual([20, 5, 20]);
  });

  it("climbs one block but not two", () => {
    const ends = [1, 2].map((blocks) => {
      const world = field((built) => {
        built.fill({ from: [60, 10, 0], to: [200, 10 + blocks, 100] }, Material.concrete);
      });
      return last(drive(world, parkedTank([20, 5, 20], EAST), 240, () => FORWARD));
    });
    expect(ends[0]?.place[0]).toBeGreaterThan(35);
    expect(ends[0]?.place[1]).toBeCloseTo(5.5, 3);
    expect(ends[1]?.place[0]).toBeLessThan(30 - HULL.halfLength + 0.1);
    expect(ends[1]?.speed).toBeCloseTo(0, 5);
  });

  it("climbs a hillside of steps as smoothly as a ramp", () => {
    // A block up for every two along.
    const world = field((built) => {
      for (let step = 0; step < 30; step += 1) {
        built.fill({ from: [60 + step * 2, 10, 0], to: [300, 11 + step, 100] }, Material.soil);
      }
    });
    const states = drive(world, parkedTank([20, 5, 20], EAST), 600, () => FORWARD);
    const rises = states.slice(1).map((state, index) => state.place[1] - (states[index]?.place[1] ?? 0));
    // Straight up the slope at full speed would be 0.067 m a tick.
    expect(Math.max(...rises)).toBeLessThan(0.08);
    expect(Math.min(...rises)).toBeGreaterThan(-0.02);
    expect(Math.max(...states.map(({ pitch }) => pitch))).toBeCloseTo(Math.atan(0.5), 1);
    expect(last(states).place[1]).toBeCloseTo(20, 1);
  });

  it("falls off an edge and lands", () => {
    const world = field((built) => {
      built.fill({ from: [0, 10, 0], to: [60, 20, 100] }, Material.stone);
    });
    const states = drive(world, parkedTank([20, 10, 20], EAST), 300, () => FORWARD);
    expect(states.some(({ isGrounded }) => !isGrounded)).toBe(true);
    expect(last(states)).toMatchObject({ isGrounded: true });
    expect(last(states).place[1]).toBeCloseTo(5, 2);
  });

  it("slides along a wall instead of sticking to it", () => {
    const world = field((built) => {
      built.fill({ from: [0, 10, 60], to: [400, 20, 62] }, Material.concrete);
    });
    const states = drive(world, parkedTank([20, 5, 25], EAST - 0.5), 300, () => FORWARD);
    expect(last(states).place[0]).toBeGreaterThan(40);
    expect(last(states).place[2]).toBeLessThan(30 - HULL.halfWidth);
  });

  it("stops at another tank, and gets away from one it is stuck in", () => {
    const world = field();
    const other = hullAt(1, [40, 5, 20], 0.4);
    let tank = parkedTank([20, 5, 20], EAST);
    for (let tick = 0; tick < 300; tick += 1) {
      ({ tank } = stepTank(world, tank, FORWARD, [other]));
    }
    expect(overlaps(tank, other)).toBe(false);
    expect(tank.place[0]).toBeGreaterThan(33);
    let stuck = parkedTank([38, 5, 20], EAST);
    for (let tick = 0; tick < 300; tick += 1) {
      ({ tank: stuck } = stepTank(world, stuck, { ...NO_ORDERS, forward: -1 }, [other]));
    }
    expect(overlaps(stuck, other)).toBe(false);
  });
});

describe("a turret", () => {
  it("turns to what the driver looks at, even on a slope and while the hull turns", () => {
    const world = field((built) => {
      for (let step = 0; step < 40; step += 1) {
        built.fill({ from: [30 + step * 2, 10, 0], to: [300, 11 + step, 200] }, Material.soil);
      }
    });
    const aim = { yaw: 1, pitch: 0.1 };
    const states = drive(world, parkedTank([30, 9, 40], 0.3), 400, () => ({ ...NO_ORDERS, right: 1, aim }));
    const [wanted, pointed] = [directionOf(aim.yaw, aim.pitch), gunDirection(last(states))];
    // The gun cannot reach every height from a leaning hull.
    expect(Math.atan2(-pointed[0], -pointed[2])).toBeCloseTo(Math.atan2(-wanted[0], -wanted[2]), 0);
    const turns = states.slice(1).map((state, index) => Math.abs(state.turretYaw - (states[index]?.turretYaw ?? 0)));
    expect(Math.max(...turns.filter((turn) => turn < Math.PI))).toBeLessThan(0.03);
  });

  it("is raised at aircraft only on an anti-aircraft tank", () => {
    const aim = { yaw: 0, pitch: 1.2 };
    const pitches = [TankKind.medium, TankKind.flak].map((kind) => {
      const tank = parkedTank([30, 5, 40], 0, { kind, make: Team.allies });
      return last(drive(field(), tank, 240, () => ({ ...NO_ORDERS, aim }))).gunPitch;
    });
    expect(pitches[0]).toBeCloseTo(tankTraits({ kind: TankKind.medium, make: Team.allies }).gunReach.up, 5);
    expect(pitches[1]).toBeCloseTo(1.2, 2);
  });

  it("points exactly there on level ground", () => {
    const aim = { yaw: 2, pitch: 0.2 };
    const states = drive(field(), parkedTank([30, 5, 40], 0), 240, () => ({ ...NO_ORDERS, aim }));
    const [wanted, pointed] = [directionOf(aim.yaw, aim.pitch), gunDirection(last(states))];
    for (const axis of [0, 1, 2] as const) {
      expect(pointed[axis]).toBeCloseTo(wanted[axis], 5);
    }
  });
});

/** Drives through everything that breaks, which goes as the server takes it away. */
function plough(world: VoxelWorld, start: TankState, ticks: number, ordersAt: (tick: number) => TankOrders) {
  let tank = start;
  return Array.from({ length: ticks }, (_, tick) => {
    ({ tank } = stepTank(world, tank, ordersAt(tick), []));
    takeOut(world, crushedBy(world, tank));
    return tank;
  });
}

describe("a tank against a wall", () => {
  const walled = (material: Material) =>
    field((built) => {
      built.fill({ from: [60, 10, 20], to: [61, 18, 60] }, material);
    });

  it("breaks through brick and sandbags, and is slowed down by the weight of them", () => {
    const slowest = [Material.brick, Material.sandbag, Material.wood].map((material) => {
      const states = plough(walled(material), parkedTank([20, 5, 20], EAST), 240, () => FORWARD);
      expect(last(states).place[0]).toBeGreaterThan(40);
      return Math.min(...states.slice(120).map(({ speed }) => speed));
    });
    expect(slowest[0]).toBeGreaterThan(1);
    expect(slowest[0]).toBeLessThan(6.5);
    expect(slowest[2]).toBeGreaterThan(slowest[0] ?? 0);
  });

  it("goes on in the same way where the wall is still seen to stand", () => {
    const start = parkedTank([20, 5, 20], EAST);
    const broken = plough(walled(Material.brick), start, 240, () => FORWARD);
    const standing = drive(walled(Material.brick), start, 240, () => FORWARD);
    expect(last(standing).place[0]).toBeCloseTo(last(broken).place[0], 1);
  });

  it("leaves what it can climb, and the ground", () => {
    const world = field((built) => {
      built.fill({ from: [60, 10, 20], to: [64, 11, 60] }, Material.stone);
    });
    plough(world, parkedTank([20, 5, 20], EAST), 240, () => FORWARD);
    expect(world.isSolidAt(62, 10, 40)).toBe(true);
    expect(world.isSolidAt(62, 9, 40)).toBe(true);
  });

  it("comes out of every house on the other side", () => {
    const { world } = buildStage(VILLAGE);
    let [tank, idleLegs] = [parkedTank([221, 20, 153.5], EAST), 0];
    const draw = repeatable(5);
    for (let leg = 0; leg < 40; leg += 1) {
      const turning = draw() * 60;
      const right = draw() < 0.5 ? -1 : 1;
      const states = plough(world, tank, 150, (tick) => ({ ...FORWARD, right: tick < turning ? right : 0 }));
      const end = last(states);
      idleLegs = Math.hypot(end.place[0] - tank.place[0], end.place[2] - tank.place[2]) > 0.5 ? 0 : idleLegs + 1;
      expect(idleLegs).toBeLessThan(5);
      tank = end;
    }
  });
});

describe("a tank with broken parts", () => {
  const broken = (...faults: TankFault[]) => {
    return { ...parkedTank([20, 5, 20], EAST), faults: withFaults(NO_FAULTS, faults) };
  };

  it("stands still without its tracks until they are mended", () => {
    const states = drive(field(), broken(TankFault.tracks), 600, () => ({ ...FORWARD, right: 1 }));
    expect(states[300]).toMatchObject({ place: [20, 5, 20], yaw: states[0]?.yaw });
    expect(last(states).speed).toBeGreaterThan(5);
    expect(last(states).faults).toEqual(NO_FAULTS);
  });

  it("crawls without its engine, and does not fire without its gun", () => {
    const states = drive(field(), broken(TankFault.engine, TankFault.gun), 240, () => {
      return { ...FORWARD, trigger: { fire: true, reload: false } };
    });
    expect(last(states).speed).toBeCloseTo(tankTraits(last(states)).speed * 0.4, 3);
    expect(last(states).gun.rounds).toBe(1);
  });

  it("takes twice as long to load with a wounded crew", () => {
    const ticksToLoad = (start: TankState): number => {
      const fired = { ...start, gun: { ...start.gun, rounds: 0, reloadTicks: 200 } };
      return drive(field(), fired, 600, () => NO_ORDERS).filter(({ gun }) => gun.reloadTicks > 0).length;
    };
    expect(ticksToLoad(broken(TankFault.crew)) / ticksToLoad(broken())).toBeCloseTo(2, 1);
  });
});

describe("the inside of a tank", () => {
  const tank = parkedTank([20, 5, 20], EAST);
  const Strong = { front: 300, side: 400, rear: 600 };
  /** What a shot between two places does. */
  const shot = (from: Position, to: Position, strength = Strong) => {
    const hit = firstArmour(tank, from, to);
    return hit === null ? null : woundOf(tank, hit, strength);
  };

  it("loses the engine to a shell from behind, and a track to one from the side", () => {
    expect(shot([0, 6.2, 20], [40, 6.2, 20])?.organs).toContain(TankOrgan.engine);
    const flank = shot([20, 5.5, 40], [20, 5.5, 0]);
    expect(faultsFrom(flank?.organs ?? [])).toContain(TankFault.tracks);
  });

  it("goes up when the ammunition is hit, which does far more damage", () => {
    const rack = shot([20.2, 5.8, 40], [20.2, 5.8, 0]);
    expect(rack?.organs).toContain(TankOrgan.ammunition);
    expect(rack?.damage).toBeGreaterThan(Strong.side * 1.5);
  });

  it("is safe from what glances off, and from what is too weak", () => {
    const glancing = shot([40, 6.2, 21.6], [0, 6.2, 18]);
    expect(glancing?.isGlancing).toBe(false);
    const flat = shot([40, 6.2, 23.3], [0, 6.2, 19.5]);
    expect(flat).toMatchObject({ isGlancing: true, organs: [] });
    expect(flat?.damage).toBeLessThan(Strong.side * 0.2);
    expect(shot([0, 6.2, 20], [40, 6.2, 20], { front: 5, side: 12, rear: 25 })?.organs).toEqual([]);
  });

  it("is full of splinters, each of which ends where it hits something", () => {
    const hit = firstArmour(tank, [20, 6, 40], [20, 6, 0]);
    expect(hit).not.toBeNull();
    const splinters = hit === null ? [] : splintersIn(tank, hit);
    expect(splinters.length).toBeGreaterThan(8);
    expect(splinters.some(({ organ }) => organ !== null)).toBe(true);
    for (const { from, to } of splinters) {
      expect(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])).toBeLessThan(3.5);
    }
  });
});

describe("armour", () => {
  const tank = parkedTank([20, 5, 20], EAST);
  const sideFrom = (from: Position, to: Position = [20, 6, 20]) => firstArmour(tank, from, to)?.side ?? null;

  it("is hit on the side that the shot comes from", () => {
    expect(sideFrom([40, 6, 20])).toBe("front");
    expect(sideFrom([0, 6, 20])).toBe("rear");
    expect(sideFrom([20, 6, 40])).toBe("side");
    expect(sideFrom([20, 6, 0])).toBe("side");
    expect(sideFrom([20, 30, 20])).toBe("top");
    expect(sideFrom([40, 7.2, 20], [0, 7.2, 20])).toBe("front");
  });

  it("lets bullets through only where there is none: from above into a flak tank, and all over a car", () => {
    const damageTo = (kind: TankKind, from: Position): number => {
      const target = parkedTank([20, 5, 20], EAST, { kind, make: Team.allies });
      const hit = firstArmour(target, from, [20, 5.9, 20]);
      return hit === null ? 0 : pierced(target, hit, 50);
    };
    expect(damageTo(TankKind.medium, [20, 30, 20])).toBe(0);
    expect(damageTo(TankKind.flak, [20, 30, 20])).toBeGreaterThan(0);
    expect(damageTo(TankKind.flak, [20, 5.9, 40])).toBe(0);
    expect(damageTo(TankKind.car, [20, 5.9, 40])).toBeGreaterThan(0);
  });

  it("turns with the turret", () => {
    const turned = { ...tank, turretYaw: Math.PI };
    expect(firstArmour(turned, [40, 7.2, 20], [0, 7.2, 20])?.side).toBe("rear");
    expect(firstArmour(turned, [40, 6, 20], [0, 6, 20])?.side).toBe("front");
  });

  it("is missed over the turret and beside the hull", () => {
    expect(sideFrom([40, 8, 20], [0, 8, 20])).toBeNull();
    expect(sideFrom([40, 6, 22], [0, 6, 22])).toBeNull();
  });
});

describe("a player at a hull", () => {
  const hull = hullAt(0, [20, 5, 20], EAST);

  it("is moved out by the nearest side, and only there", () => {
    let player = standingAt([20, 5, 21]);
    for (let tick = 0; tick < 10; tick += 1) {
      player = keptOut(field(), player, [hull]);
    }
    expect(player.feet[0]).toBe(20);
    expect(player.feet[2]).toBeCloseTo(20 + HULL.halfWidth + 0.3, 5);
    const outside = standingAt([20, 5, 22]);
    expect(keptOut(field(), outside, [hull])).toBe(outside);
  });

  it("is not pushed into a wall", () => {
    const world = field((built) => {
      built.fill({ from: [0, 10, 43], to: [100, 20, 45] }, Material.brick);
    });
    const player = standingAt([20, 5, 21.21]);
    expect(keptOut(world, player, [hull])).toBe(player);
  });
});

describe("the tanks of the three armies", () => {
  const heavy = (make: Team) => tankTraits({ kind: TankKind.heavy, make });
  const medium = (make: Team) => tankTraits({ kind: TankKind.medium, make });

  it("have the strengths and weaknesses that they had", () => {
    for (const other of [Team.allies, Team.comintern] as const) {
      expect(heavy(Team.axis).armour.front).toBeLessThan(heavy(other).armour.front);
      expect(heavy(Team.axis).health).toBeGreaterThan(heavy(other).health);
      expect(heavy(Team.axis).speed).toBeLessThan(heavy(other).speed);
      expect(heavy(Team.axis).replacementTicks).toBeGreaterThan(heavy(other).replacementTicks);
    }
    expect(medium(Team.comintern).speed).toBeGreaterThan(medium(Team.allies).speed);
    expect(medium(Team.allies).turretRate).toBeGreaterThan(medium(Team.axis).turretRate);
    expect(medium(Team.comintern).gunReach.down).toBeGreaterThan(medium(Team.allies).gunReach.down);
  });

  it.each(TANKS)("fire from beyond their own hull ($make, $kind)", (type) => {
    const { ring, gun, hull } = tankBuild(type);
    expect(ring[2] + gun.ahead + gun.length).toBeGreaterThan(hull.to[2] * 0.9);
    expect(ring[1]).toBeCloseTo(hull.to[1], 5);
  });
});

describe("driving through the village", () => {
  it("goes through hedges but not through pillboxes", () => {
    const ends = [Material.foliage, Material.concrete].map((material) => {
      const world = field((built) => {
        built.fill({ from: [60, 10, 38], to: [62, 14, 42] }, material);
      });
      return last(drive(world, parkedTank([20, 5, 20], EAST), 240, () => FORWARD)).place[0];
    });
    expect(ends[0]).toBeGreaterThan(35);
    expect(ends[1]).toBeLessThan(30);
  });

  it.each([1, 2])("never gets a tank stuck, wherever it goes (route %d)", (seed) => {
    const draw = repeatable(seed);
    let [tank, idleLegs] = [parkedTank([221, 20, 153.5], EAST), 0];
    for (let leg = 0; leg < 60; leg += 1) {
      const orders = { ...NO_ORDERS, forward: draw() < 0.8 ? 1 : -1, right: Math.floor(draw() * 3) - 1 };
      const turning = draw() * 90;
      const states = drive(village, tank, 200, (tick) => (tick < turning ? orders : { ...orders, right: 0 }));
      const heights = [tank, ...states].map(({ place }) => place[1]);
      // At 60 ticks a second this is 7 m/s, straight up or down.
      expect(Math.max(...heights.slice(1).map((y, index) => Math.abs(y - (heights[index] ?? 0))))).toBeLessThan(0.12);
      const end = last(states);
      const metres = Math.hypot(end.place[0] - tank.place[0], end.place[2] - tank.place[2]);
      idleLegs = metres > 0.2 || end.yaw !== tank.yaw ? 0 : idleLegs + 1;
      expect(idleLegs).toBeLessThan(6);
      tank = end;
    }
  });

  it.each(teamsOf(stage.map))("has room for a tank of each kind where those of team %d come", (team) => {
    const sites = tankSites(stage).filter((site) => site.make === team);
    expect(sites.map(({ kind }) => kind)).toEqual(SPAWNED_KINDS);
    for (const site of sites) {
      const { place, yaw } = site;
      const parked = parkedTank(place, yaw, site);
      expect(last(drive(village, parked, 60, () => NO_ORDERS)).place).toEqual(place);
      const speeds = drive(village, parked, 180, () => FORWARD).map(({ speed }) => speed);
      expect(Math.max(...speeds)).toBeGreaterThan(tankTraits(site).speed * 0.8);
    }
  });

  it("counts what is in a tank's way", () => {
    const world = field((built) => {
      built.fill({ from: [40, 10, 40], to: [41, 12, 41] }, Material.concrete);
      built.fill({ from: [43, 10, 40], to: [44, 12, 41] }, Material.brick);
    });
    expect(obstruction(world, parkedTank([20, 5, 20], 0.7))).toBe(1);
    expect(obstruction(world, parkedTank([25, 5, 20], 0.7))).toBe(0);
  });
});
