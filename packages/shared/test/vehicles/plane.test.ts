import { describe, expect, it } from "vitest";

import { Weapon } from "#/combat/arsenal.ts";
import { type Bullet, flown } from "#/combat/bullet.ts";
import { firstObstacle, isOverGround, surfaceAt } from "#/maps/landscape.ts";
import { buildStage, planeSites } from "#/maps/stage.ts";
import { shortestTurn } from "#/movement/angles.ts";
import type { Position } from "#/movement/collision.ts";
import { HULL, type Hull, TANK_DECKS } from "#/movement/hulls.ts";
import { TICKS_PER_SECOND } from "#/rules.ts";
import { TEAMS, Team } from "#/team.ts";
import { firstAirframe, reachesPilot } from "#/vehicles/airframe.ts";
import { BORDER_METRES, CEILING_METRES } from "#/vehicles/airspace.ts";
import { plus, turnedOut } from "#/vehicles/attitude.ts";
import { bombStrike } from "#/vehicles/bombing.ts";
import { launchedPlane, NO_PILOT, type PlaneOrders, type PlaneState, straightOn } from "#/vehicles/plane.ts";
import { ALL_SOUND, OIL_TICKS, type PlaneFault, PlanePart, powerShare } from "#/vehicles/plane-faults.ts";
import { PLANE_KINDS, PlaneKind, type PlaneType } from "#/vehicles/plane-kinds.ts";
import { planeTraits } from "#/vehicles/plane-traits.ts";
import { stepPlane } from "#/vehicles/step-plane.ts";
import { droppedBomb } from "#/vehicles/vehicle-fire.ts";
import { WORLD_METRES } from "#/world/dimensions.ts";

import { VILLAGE } from "../fixtures/village.ts";

const stage = buildStage(VILLAGE);
const { world } = stage;
const PLANES: readonly PlaneType[] = TEAMS.flatMap((make) => PLANE_KINDS.map((kind) => ({ kind, make })));
const [site] = planeSites(stage);
const { place: home, yaw: eastward } = site ?? { place: [0, 0, 0] as const, yaw: 0 };
const launched = launchedPlane(home, eastward);

/** The same numbers from 0 to 1 every time. */
function repeatable(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

type Flight = {
  plane: PlaneState;
  hasCrashed: boolean;
  highest: number /** Metres beyond the world of blocks. */;
  furthest: number;
};

/** Flies until the time is up or the aircraft is in pieces. */
function fly(ordersAt: (tick: number, plane: PlaneState) => PlaneOrders, ticks: number, from = launched): Flight {
  const flight: Flight = { plane: from, hasCrashed: false, highest: 0, furthest: 0 };
  for (let tick = 0; tick < ticks && !flight.hasCrashed; tick += 1) {
    const { plane, hasCrashed } = stepPlane(world, flight.plane, ordersAt(tick, flight.plane));
    const [x, y, z] = plane.place;
    flight.plane = plane;
    flight.hasCrashed = hasCrashed;
    flight.highest = Math.max(flight.highest, y);
    flight.furthest = Math.max(flight.furthest, -x, x - WORLD_METRES.x, -z, z - WORLD_METRES.z);
  }
  return flight;
}

function towards(yaw: number, pitch: number, throttle = 0): PlaneOrders {
  return { ...NO_PILOT, throttle, aim: { yaw, pitch } };
}

/** High above the middle of the map, with room for whatever it does. */
function withBroken(part: PlaneFault | null, type?: PlaneType): PlaneState {
  const plane = launchedPlane(home, eastward, type);
  const faults = part === null ? ALL_SOUND : { ...ALL_SOUND, [part]: true };
  return { ...plane, place: [256, 126, 160], faults };
}

describe("a wing that is broken", () => {
  it("is not there any more for what flies through its place", () => {
    const plane = { place: [100, 60, 100], yaw: 0, pitch: 0, roll: 0, faults: ALL_SOUND } as const;
    const torn = { ...plane, faults: { ...ALL_SOUND, [PlanePart.leftWing]: true } };
    const isHit = (one: typeof torn, x: number) => firstAirframe(one, [100 + x, 70, 100], [100 + x, 50, 100]) !== null;
    expect([-5, -2, 2, 5].map((x) => isHit(plane, x))).toEqual([true, true, true, true]);
    expect([-5, -2, 2, 5].map((x) => isHit(torn, x))).toEqual([false, true, true, true]);
  });
});

describe("the way of a bullet to a pilot", () => {
  const plane = { place: [100, 60, 100], yaw: 0.7, pitch: 0.2, roll: -0.5, faults: ALL_SOUND } as const;
  const isHit = (from: Position, to: Position): boolean => {
    const inTheWorld = (spot: Position): Position => plus(plane.place, turnedOut(plane, spot));
    const [start, end] = [inTheWorld(from), inTheWorld(to)];
    const way: Position = [end[0] - start[0], end[1] - start[1], end[2] - start[2]];
    const share = firstAirframe(plane, start, end);
    return share !== null && reachesPilot(plane, plus(start, [way[0] * share, way[1] * share, way[2] * share]), way);
  };

  it("is open from above and from the sides", () => {
    expect(isHit([0, 30, 0], [0, -30, 0])).toBe(true);
    expect(isHit([-30, 0.8, 0], [30, 0.8, 0])).toBe(true);
    expect(isHit([30, 12, 0], [-30, -11, 0])).toBe(true);
  });

  it("is barred by the engine, the tail and the floor, and misses whoever sits elsewhere", () => {
    expect(isHit([0, 0.6, -30], [0, 0.6, 30])).toBe(false);
    expect(isHit([0, 0.6, 30], [0, 0.6, -30])).toBe(false);
    expect(isHit([0, -30, 0], [0, 30, 0])).toBe(false);
    expect(isHit([0, 30, -3], [0, -30, -3])).toBe(false);
    expect(isHit([4, 30, 0], [4, -30, 0])).toBe(false);
  });
});

describe("a pilot", () => {
  it("stays in the battle and below the clouds, wherever they look, and may well crash", () => {
    let crashes = 0;
    for (let seed = 1; seed <= 12; seed += 1) {
      const random = repeatable(seed * 7919);
      let orders = NO_PILOT;
      const wild = fly((tick) => {
        if (tick % 45 === 0) {
          orders = towards((random() - 0.5) * 6.28, (random() - 0.4) * 2.6, Math.floor(random() * 3) - 1);
        }
        return orders;
      }, 60 * 40);
      crashes += wild.hasCrashed ? 1 : 0;
      expect(wild.highest).toBeLessThan(CEILING_METRES + 5);
      expect(wild.furthest).toBeLessThan(BORDER_METRES + 150);
    }
    expect(crashes).toBeGreaterThan(0);
  });

  it("flies into the ground when they stare at it, and over it when they pull up in time", () => {
    expect(fly(() => towards(eastward, -1.2), 60 * 10).hasCrashed).toBe(true);
    const saved = fly((_, plane) => towards(eastward, plane.place[1] > 51 ? -0.6 : 0.4), 60 * 10);
    expect(saved.hasCrashed).toBe(false);
  });

  it("crashes into a vehicle on the ground", () => {
    const [x, y, z] = launched.place;
    const still = { pitch: 0, roll: 0, speed: 0, turn: 0 };
    const hull = { tankId: 0, place: [x + 30, y - 1, z] as const, yaw: 0, ...still, size: HULL, decks: TANK_DECKS };
    const crashesAmong = (hulls: readonly Hull[]): boolean => {
      let plane = launched;
      return Array.from({ length: 60 }, () => {
        const step = stepPlane(world, plane, straightOn(plane), hulls);
        ({ plane } = step);
        return step.hasCrashed;
      }).includes(true);
    };
    expect(crashesAmong([hull])).toBe(true);
    expect(crashesAmong([])).toBe(false);
  });

  it.each(PLANES)("has fuel for so long, and can only glide without it ($make, $kind)", (type) => {
    const plane = launchedPlane(home, eastward, type);
    const { flightTicks, limits, speed } = planeTraits(type);
    const [before, after] = [1, flightTicks + 1].map((ticks) => {
      return fly((_, { yaw }) => towards(yaw + 0.5, 0.4, 1), ticks, plane).plane;
    });
    expect(before?.fuel).toBe(flightTicks - 1);
    expect(after?.fuel).toBe(0);
    const high = { ...plane, place: [256, 126, 160] as const, fuel: 0 };
    const gliding = fly((_, { yaw }) => towards(yaw + 0.5, 0.6, 1), 240, high).plane;
    expect(gliding.pitch).toBeLessThan(0);
    expect(gliding.speed).toBeLessThan(speed.cruise);
    expect(gliding.speed).toBeGreaterThanOrEqual(limits.least);
  });

  it.each(PLANES)("is turned back at the border in a lost one too, stays aboard or not ($make, $kind)", (type) => {
    const westward = { ...launchedPlane(home, Math.PI / 2, type), isLost: true };
    const { speed } = planeTraits(type);
    const leaving = { ...westward, speed: speed.fast, place: [1 - BORDER_METRES, CEILING_METRES, home[2]] as const };
    for (const orders of [straightOn(leaving), NO_PILOT]) {
      const { hasCrashed, furthest } = fly(() => orders, TICKS_PER_SECOND * 20, leaving);
      expect(hasCrashed).toBe(true);
      expect(furthest).toBeLessThan(BORDER_METRES + 150);
    }
  });

  it.each(PLANES)("is turned back in time, sound or not, and wherever they look ($make, $kind)", (type) => {
    const edge = 1 - BORDER_METRES;
    const places = [[edge, CEILING_METRES, home[2]] as const, [edge, CEILING_METRES, edge] as const];
    const torn = { ...ALL_SOUND, [PlanePart.leftWing]: true, [PlanePart.tail]: true };
    // Out of a dive, and while it still turns one way or the other.
    const speed = planeTraits(type).limits.most;
    for (const faults of [ALL_SOUND, torn]) {
      for (const [aside, turn] of [-1.2, 0, 1.2].flatMap((yaw) => [[yaw, -0.8] as const, [yaw, 0.8] as const])) {
        const yaw = Math.PI / 2 + aside;
        for (const place of places) {
          const leaving = { ...launchedPlane(home, yaw, type), speed, turn, faults, place };
          const { furthest } = fly(() => towards(yaw, 0.5, 1), TICKS_PER_SECOND * 5, leaving);
          expect(furthest).toBeLessThan(BORDER_METRES + 150);
        }
      }
    }
  });

  it.each(PLANES)("can do nothing with a lost one but get out, and has seconds for it ($make, $kind)", (type) => {
    const lost = { ...launchedPlane(home, eastward, type), isLost: true };
    const trigger = { fire: true, reload: false };
    const orders = { ...towards(eastward + 1, 1, 1), roll: 1, guns: trigger, bombs: trigger };
    const fallFor = (seconds: number): Flight => fly(() => orders, seconds * TICKS_PER_SECOND, lost);
    const { plane, hasCrashed } = fallFor(2.5);
    expect(hasCrashed).toBe(false);
    expect(plane.yaw).toBe(lost.yaw);
    expect(plane.pitch).toBeLessThan(0);
    expect(plane.guns.rounds).toBe(lost.guns.rounds);
    expect(plane.bombs.rounds).toBe(lost.bombs.rounds);
    expect(fallFor(10).hasCrashed).toBe(true);
  });

  it.each([
    ["left", PlanePart.leftWing, 1],
    ["right", PlanePart.rightWing, -1],
  ])("is pulled to the %s without that wing, can steer against it, and sinks", (_, wing, side) => {
    const high = withBroken(wing);
    const aimless = fly((_tick, { yaw }) => towards(yaw, 1, 1), 120, high).plane;
    expect(shortestTurn(high.yaw, aimless.yaw) * side).toBeGreaterThan(0.2);
    expect(aimless.roll * side).toBeGreaterThan(0.2);
    expect(aimless.place[1]).toBeLessThan(high.place[1]);
    const against = fly((_tick, { yaw }) => towards(yaw - side, 1, 1), 180, high);
    expect(shortestTurn(high.yaw, against.plane.yaw) * side).toBeLessThan(-0.2);
    // Long enough to look for a place to jump.
    expect(fly((_tick, { yaw }) => towards(yaw, 1, 1), 60 * 8, high).hasCrashed).toBe(false);
  });

  it("turns far more slowly without a tail", () => {
    const turned = (from: PlaneState) => {
      return Math.abs(shortestTurn(from.yaw, fly((_, { yaw }) => towards(yaw + 1, 0), 90, from).plane.yaw));
    };
    expect(turned(withBroken(PlanePart.tail))).toBeLessThan(turned(withBroken(null)) * 0.55);
  });

  it("loses the power of an engine that was hit bit by bit, and has one left in a Lightning", () => {
    const speedAfter = (ticks: number, type?: PlaneType) => {
      const flight = fly((_, { yaw }) => towards(yaw + 0.5, 0, 1), ticks, withBroken(PlanePart.engine, type));
      expect(flight.hasCrashed).toBe(false);
      return { speed: flight.plane.speed, power: powerShare(flight.plane) };
    };
    const [soon, later] = [speedAfter(OIL_TICKS / 4), speedAfter((OIL_TICKS * 3) / 4)];
    expect(soon.speed).toBeGreaterThan(later.speed + 5);
    expect(powerShare({ ...withBroken(PlanePart.engine), oil: 0 })).toBe(0);
    const lightning = { kind: PlaneKind.interceptor, make: Team.allies };
    expect(speedAfter(OIL_TICKS * 2, lightning).power).toBe(0.5);
  });

  it("points where they look within three seconds", () => {
    const { plane } = fly(() => towards(eastward + Math.PI / 2, 0.3), 180);
    expect(Math.abs(shortestTurn(plane.yaw, eastward + Math.PI / 2))).toBeLessThan(0.03);
    expect(plane.pitch).toBeCloseTo(0.3, 1);
    expect(Math.abs(plane.roll)).toBeLessThan(0.1);
  });

  it.each([
    ["right", 1],
    ["left", -1],
  ])("rolls to the %s for as long as they hold the key, and still flies where they look", (_, roll) => {
    let rolled = 0;
    let before = launched.roll;
    const { plane } = fly((_tick, state) => {
      rolled += shortestTurn(before, state.roll);
      before = state.roll;
      return { ...towards(eastward + 0.5, 0.1), roll };
    }, 240);
    // To the left is more, as with every angle.
    expect(-roll * rolled).toBeGreaterThan(Math.PI * 4);
    expect(plane.yaw).toBeCloseTo(eastward + 0.5, 1);
    expect(plane.pitch).toBeCloseTo(0.1, 1);
  });

  it.each(PLANES)("rolls all the way round in its own time ($make, $kind)", (type) => {
    const { rollSeconds } = planeTraits(type);
    const from = { ...launchedPlane(home, eastward, type), spin: (Math.PI * 2) / rollSeconds };
    const { plane } = fly(() => ({ ...towards(eastward, 0), roll: -1 }), Math.round(rollSeconds * 60), from);
    expect(Math.abs(plane.roll)).toBeLessThan(0.1);
  });

  it("feels the weight of the aircraft as a roll begins and ends", () => {
    const rolling = (ticks: number, from = launched): PlaneState =>
      fly(() => ({ ...towards(eastward, 0), roll: -1 }), ticks, from).plane;
    const [begun, full] = [rolling(3), rolling(30)];
    expect(begun.spin).toBeGreaterThan(0);
    expect(begun.spin).toBeLessThan(full.spin / 2);
    const { plane } = fly(() => towards(eastward, 0), 3, full);
    expect(plane.spin).toBeGreaterThan(0);
    expect(plane.spin).toBeLessThan(full.spin);
  });

  it("is levelled the short way round once they let go, and does not swing past", () => {
    const rolls = (roll: number): number[] => {
      const seen: number[] = [];
      fly(
        (_, plane) => {
          seen.push(plane.roll);
          return towards(eastward, 0);
        },
        240,
        { ...launched, roll },
      );
      return seen;
    };
    // Rolling to the left, one is not yet on its back and the other already past that.
    const [back, on] = [rolls(2.9), rolls(-2.9)];
    expect(Math.min(...back)).toBeGreaterThan(-0.05);
    expect(Math.max(...on)).toBeLessThan(0.05);
    for (const seen of [back, on]) {
      expect(seen.at(-1)).toBeCloseTo(0, 1);
    }
  });

  it("can dive at the village from high up, and strafe it", () => {
    const high = { ...launched, place: [188, 116, 160] as const };
    let steepest = 0;
    let lowest = 200;
    fly(
      (_, { pitch, place }) => {
        steepest = Math.min(steepest, pitch);
        lowest = Math.min(lowest, place[1] - surfaceAt(world, place[0], place[2]));
        return towards(eastward, -0.8);
      },
      60 * 4,
      high,
    );
    expect(steepest).toBeLessThan(-0.7);
    // The church tower rises 20 m above the ground.
    expect(lowest).toBeLessThan(25);
  });

  it("flies faster or slower as they ask", () => {
    const speeds = [-1, 0, 1].map((throttle) => fly(() => towards(eastward, 0, throttle), 240).plane.speed);
    expect(speeds.map(Math.round)).toEqual([36, 48, 66]);
  });

  it("is missed soon after leaving: the aircraft crashes", () => {
    const abandoned = fly(() => NO_PILOT, 60 * 15);
    expect(abandoned.hasCrashed).toBe(true);
    expect(fly((_, plane) => straightOn(plane), 60 * 15).hasCrashed).toBe(false);
  });
});

describe("bombs", () => {
  it("keep the speed of the aircraft and fall ahead of where they were dropped", () => {
    let bomb = droppedBomb(launched, Weapon.mustangBomb);
    expect(bomb.weapon).toBe(Weapon.mustangBomb);
    let ticks = 0;
    for (; ticks < 600; ticks += 1) {
      const next = flown(bomb);
      if (firstObstacle(world, bomb.position, next.position) !== null) {
        break;
      }
      bomb = next;
    }
    expect(ticks).toBeGreaterThan(120);
    expect(ticks).toBeLessThan(240);
    expect(bomb.position[0] - launched.place[0]).toBeGreaterThan(80);
  });
});

describe("the frame of an aircraft", () => {
  const plane = { ...launched, yaw: 0, place: [100, 50, 100] as const };

  it("is hit in its body and its wings, but not between them", () => {
    expect(firstAirframe(plane, [80, 50, 100], [120, 50, 100])).toBeCloseTo(14.2 / 40, 2);
    expect(firstAirframe(plane, [104, 60, 100], [104, 40, 100])).not.toBeNull();
    expect(firstAirframe(plane, [104, 60, 104.2], [104, 40, 104.2])).toBeNull();
  });

  it("sets off shells with a fuse that pass close by", () => {
    const passing: [Position, Position] = [
      [80, 52.5, 100],
      [120, 52.5, 100],
    ];
    expect(firstAirframe(plane, ...passing)).toBeNull();
    expect(firstAirframe(plane, ...passing, 1.5)).not.toBeNull();
  });
});

describe("a bomb", () => {
  const [x, , z] = home;

  it("strikes where the pilot was told that it would", () => {
    const plane: PlaneState = { ...launched, place: [x, 90, z], pitch: -0.3 };
    const strike = bombStrike(world, plane);
    const [east, , south] = strike ?? [0, 0, 0];
    expect(strike).not.toBeNull();
    expect(strike?.[1]).toBeCloseTo(surfaceAt(world, east, south), 0);
    // It falls ahead of the aircraft, but short of where that points.
    const ahead = Math.hypot(east - x, south - z);
    expect(ahead).toBeGreaterThan(20);
    expect(ahead).toBeLessThan((90 - (strike?.[1] ?? 0)) / Math.tan(0.3));
  });

  it("leaves the belly, wherever that points", () => {
    const high: PlaneState = { ...launched, place: [x, 90, z], yaw: 0, pitch: 0 };
    const dropped = (roll: number): Bullet => droppedBomb({ ...high, roll }, Weapon.mustangBomb);
    const [level, inverted, leaningLeft] = [dropped(0), dropped(Math.PI), dropped(Math.PI / 2)];
    expect(level.velocity[1]).toBeLessThan(0);
    expect(inverted.position[1]).toBeGreaterThan(high.place[1]);
    expect(inverted.velocity[1]).toBeCloseTo(-level.velocity[1]);
    expect(leaningLeft.velocity[0]).toBeCloseTo(-level.velocity[1]);
    for (const { velocity } of [level, inverted, leaningLeft]) {
      expect(velocity[2]).toBeCloseTo(-high.speed);
    }
  });

  it("flies further when it is let go upside down, and the pilot is told so", () => {
    const high: PlaneState = { ...launched, place: [x, 90, z], pitch: 0 };
    const reach = (roll: number): number => {
      const strike = bombStrike(world, { ...high, roll });
      return strike === null ? 0 : Math.hypot(strike[0] - x, strike[2] - z);
    };
    expect(reach(0)).toBeGreaterThan(0);
    expect(reach(Math.PI)).toBeGreaterThan(reach(0) + 30);
  });

  it("is not what every aircraft carries", () => {
    expect(bombStrike(world, { ...launched, kind: PlaneKind.interceptor })).toBeNull();
  });
});

describe("the land around the map", () => {
  it("goes on where the blocks end, without a wall", () => {
    for (let along = 2; along < WORLD_METRES.x; along += 4) {
      const [inside, outside] = [surfaceAt(world, along, 1), surfaceAt(world, along, -1)];
      expect(Math.abs(inside - outside)).toBeLessThan(11);
    }
    expect(firstObstacle(world, [256, 66, 20], [256, 66, -200])).toBeNull();
    expect(firstObstacle(world, [256, 66, -200], [256, 66, 20])).toBeNull();
  });

  it("stops what falls on it, on either side of the edge", () => {
    for (const place of [
      [-40, 100, 90],
      [600, 100, 400],
      [256, 100, 122],
    ] as const) {
      const [x, y, z] = place;
      const hit = firstObstacle(world, place, [x, 0, z]);
      expect(y - (hit?.share ?? 1) * y).toBeCloseTo(surfaceAt(world, x, z), -1);
    }
    expect(isOverGround([-40, 100, 90])).toBe(false);
    // A line that leaves the blocks low hits the hills outside.
    expect(firstObstacle(world, [10, 46, 160], [-200, 11, 160])?.share).toBeGreaterThan(0.04);
  });
});
