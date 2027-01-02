import { TEAMS } from "@rookmarch/shared/team";
import { ALL_SOUND, OIL_TICKS } from "@rookmarch/shared/vehicles/plane-faults";
import { PLANE_KINDS } from "@rookmarch/shared/vehicles/plane-kinds";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { PilotHead } from "#/play/cockpit-sight.ts";
import { cockpitSolids, HALF } from "#/scene/cockpits/cockpit-model.ts";
import { cockpitPlan, Dial } from "#/scene/cockpits/cockpit-plans.ts";
import { type Flight, readingsOf } from "#/scene/cockpits/flight-readings.ts";
import { modelGeometry } from "#/scene/solid/box-model.ts";

const TYPES = TEAMS.flatMap((make) => PLANE_KINDS.map((kind) => ({ kind, make })));

function flying(type: (typeof TYPES)[number], change: Partial<Flight> = {}): Flight {
  const { health, flightTicks: fuel } = planeTraits(type);
  const still = { yaw: 0, pitch: 0, roll: 0, turn: 0, climb: 0, throttle: 0, rolls: 0, bombsReady: 0 };
  return {
    ...type,
    id: 0,
    place: [100, 60, 100],
    speed: 50,
    health,
    fuel,
    oil: OIL_TICKS,
    faults: ALL_SOUND,
    isLost: false,
    ...still,
    ...change,
  };
}

describe.each(TYPES)("the cockpit of aircraft $kind of team $make", (type) => {
  const plan = cockpitPlan(type);

  it("has nothing in front of the sight", () => {
    const cockpit = new Mesh(modelGeometry(cockpitSolids(plan)), new MeshBasicMaterial());
    for (const [aside, up] of [
      [0, 0],
      [-0.06, 0.03],
      [0.06, 0.03],
      [0, -0.06],
    ] as const) {
      const ray = new Raycaster(new Vector3(), new Vector3(aside, up, -1).normalize(), 0.5, 40);
      expect(ray.intersectObject(cockpit)).toEqual([]);
    }
  });

  it("has every instrument once, on the panel and beside the others", () => {
    const { instruments } = plan;
    const carriesBombs = planeTraits(type).bombs !== null;
    const needed = Object.values(Dial).filter((dial) => dial !== Dial.bombs || carriesBombs);
    expect(instruments.map(({ dial }) => dial).toSorted((one, other) => one - other)).toEqual(needed);
    for (const [index, { x, y, radius }] of instruments.entries()) {
      expect(Math.abs(x) + radius).toBeLessThan(HALF);
      for (const other of instruments.slice(index + 1)) {
        expect(Math.hypot(x - other.x, y - other.y)).toBeGreaterThan(radius + other.radius);
      }
    }
  });
});

describe("the upper row of every panel", () => {
  it.each(TYPES)("tells speed, height and fuel in aircraft $kind of team $make", (type) => {
    const { instruments } = cockpitPlan(type);
    const top = Math.max(...instruments.map(({ y }) => y));
    const upper = instruments.filter(({ y }) => y === top).map(({ dial }) => dial);
    expect(upper).toEqual(expect.arrayContaining([Dial.airspeed, Dial.altimeter, Dial.fuel]));
  });
});

describe("a pilot in the cockpit", () => {
  const [type] = TYPES;
  const plane = flying(type ?? { kind: 0, make: 0 });

  it("looks where the mouse points, and no further back than a neck turns", () => {
    const head = new PilotHead();
    const ahead = head.viewpoint({ ...plane, yaw: 1 }, { yaw: 1, pitch: 0 }, false);
    expect(ahead.yaw).toBeCloseTo(1);
    expect(ahead.pitch).toBeCloseTo(0);
    const back = head.viewpoint(plane, { yaw: Math.PI - 0.01, pitch: 0 }, false);
    expect(Math.abs(back.yaw)).toBeLessThan(2.8);
    expect(Math.abs(back.yaw)).toBeGreaterThan(2);
  });

  it("leans along with the aircraft", () => {
    const { roll } = new PilotHead().viewpoint({ ...plane, roll: 0.8 }, { yaw: 0, pitch: 0 }, false);
    expect(roll).toBeGreaterThan(0.3);
    expect(roll).toBeLessThan(0.8);
  });

  it("sees no jerk as the aircraft rolls over its back", () => {
    const [before, after] = [Math.PI - 0.01, 0.01 - Math.PI].map((roll) => {
      return new PilotHead().viewpoint({ ...plane, roll }, { yaw: 0, pitch: 0 }, false).roll ?? 0;
    });
    expect(Math.cos((before ?? 0) - (after ?? 0))).toBeCloseTo(1, 2);
  });

  it("reads speed, height, climb and fuel from the instruments", () => {
    const level = readingsOf(plane);
    expect(readingsOf({ ...plane, speed: 60 })[Dial.airspeed]).toBeGreaterThan(level[Dial.airspeed]);
    expect(readingsOf({ ...plane, place: [100, 90, 100] })[Dial.altimeter]).toBeGreaterThan(level[Dial.altimeter]);
    expect(level[Dial.climb]).toBeCloseTo(0.5);
    expect(readingsOf({ ...plane, pitch: 0.5 })[Dial.climb]).toBeGreaterThan(0.6);
    expect(level[Dial.fuel]).toBe(1);
    expect(readingsOf({ ...plane, fuel: 0 })[Dial.revolutions]).toBeLessThan(level[Dial.revolutions] / 2);
    const dry = readingsOf({ ...plane, oil: 0 });
    expect(dry[Dial.revolutions]).toBeLessThan(level[Dial.revolutions]);
    expect(dry[Dial.oil]).toBeGreaterThan(level[Dial.oil]);
  });
});
