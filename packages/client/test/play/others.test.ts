import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { PlanePose, PlayerPose, TankPose } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { describe, expect, it } from "vitest";

import { Others } from "#/play/others.ts";

const TICK_MS = 1000 / 60;

function pose(x: number, yaw = 0): PlayerPose {
  return {
    id: 3,
    feet: [x, 5, 5],
    yaw,
    pitch: 0,
    isCrouched: false,
    isAiming: false,
    isAlive: true,
    weapon: Weapon.garand,
    isParachuting: false,
    isMarked: false,
    isDown: false,
  };
}

/** Others that were heard of every other tick, each time 40 ms after it, for 20 ticks. */
function heard(
  poseAt: (tick: number) => PlayerPose[],
  tanksAt: (tick: number) => TankPose[] = () => [],
  planesAt: (tick: number) => PlanePose[] = () => [],
): Others {
  const others = new Others();
  for (let tick = 0; tick <= 20; tick += 2) {
    others.heard(
      tick,
      { poses: poseAt(tick), tanks: tanksAt(tick), planes: planesAt(tick), guns: [], crates: [] },
      tick * TICK_MS + 40,
    );
  }
  return others;
}

describe("the other players", () => {
  it("are shown where they were 100 ms before the newest news, in between two reports", () => {
    const others = heard((tick) => [pose(tick)]);
    expect(others.at(19 * TICK_MS + 40).poses[0]?.feet[0]).toBeCloseTo(13, 5);
    expect(others.at(19.5 * TICK_MS + 40).poses[0]?.feet[0]).toBeCloseTo(13.5, 5);
  });

  it("stay where they were last seen when no news comes", () => {
    const others = heard((tick) => [pose(tick)]);
    expect(others.at(60 * TICK_MS).poses[0]?.feet[0]).toBe(20);
  });

  it("turn the short way round", () => {
    const others = heard((tick) => [pose(0, tick < 14 ? 3.1 : -3.1)]);
    const yaw = others.at(19 * TICK_MS + 40).poses[0]?.yaw ?? 0;
    expect(Math.abs(yaw)).toBeCloseTo(Math.PI, 5);
  });

  it("drive smoothly in their tanks, which jump only when they are new", () => {
    const tankAt = (x: number): TankPose => {
      const crew = { driverId: 3, gunnerId: null };
      return {
        ...parkedTank([x, 5, 5], 0),
        ...crew,
        id: 1,
        make: Team.axis,
        team: Team.axis,
        health: 1000,
        isFused: false,
      };
    };
    const driven = heard(
      () => [],
      (tick) => [tankAt(tick * 0.1)],
    );
    expect(driven.at(19 * TICK_MS + 40).tanks[0]?.place[0]).toBeCloseTo(1.3, 5);
    const renewed = heard(
      () => [],
      (tick) => [tankAt(tick < 14 ? 0 : 50)],
    );
    expect(renewed.at(19 * TICK_MS + 40).tanks[0]?.place[0]).toBe(50);
  });

  it("fly smoothly, but are in the air at once when they take off", () => {
    const planeAt = (tick: number): PlanePose => {
      const isParked = tick < 14;
      const place = isParked ? ([0, 6, 5] as const) : ([tick * 0.8, 50, 5] as const);
      const model = { kind: PlaneKind.fighter, make: Team.axis, team: Team.axis, yaw: 0, pitch: 0, roll: 0 };
      return { id: 0, ...model, place, health: 400, pilotId: isParked ? null : 3, isParked };
    };
    const others = new Others();
    const none = () => [];
    const takingOff = heard(none, none, (tick) => [planeAt(tick)]);
    expect(others.at(0).planes).toEqual([]);
    expect(takingOff.at(19 * TICK_MS + 40).planes[0]?.place[1]).toBe(50);
    expect(takingOff.at(21 * TICK_MS + 40).planes[0]?.place[0]).toBeCloseTo(15 * 0.8, 5);
  });

  it("disappear once they have left", () => {
    const others = heard((tick) => (tick < 10 ? [pose(0)] : []));
    expect(others.at(12 * TICK_MS + 40).poses).toHaveLength(1);
    expect(others.at(19 * TICK_MS + 40).poses).toEqual([]);
  });
});
