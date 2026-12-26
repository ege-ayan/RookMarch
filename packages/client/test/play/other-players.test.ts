import type { PlayerPose } from "@rookmarch/shared/protocol/server-message";
import { describe, expect, it } from "vitest";

import { OtherPlayers } from "#/play/other-players.ts";

const TICK_MS = 1000 / 60;

function pose(x: number, yaw = 0): PlayerPose {
  return { id: 3, feet: [x, 5, 5], yaw, pitch: 0, isCrouched: false, isAiming: false, isAlive: true };
}

/** Others that were heard of every other tick, each time 40 ms after it, for 20 ticks. */
function heard(poseAt: (tick: number) => PlayerPose[]): OtherPlayers {
  const others = new OtherPlayers();
  for (let tick = 0; tick <= 20; tick += 2) {
    others.heard(tick, poseAt(tick), tick * TICK_MS + 40);
  }
  return others;
}

describe("the other players", () => {
  it("are shown where they were 100 ms before the newest news, in between two reports", () => {
    const others = heard((tick) => [pose(tick)]);
    expect(others.posesAt(19 * TICK_MS + 40)[0]?.feet[0]).toBeCloseTo(13, 5);
    expect(others.posesAt(19.5 * TICK_MS + 40)[0]?.feet[0]).toBeCloseTo(13.5, 5);
  });

  it("stay where they were last seen when no news comes", () => {
    const others = heard((tick) => [pose(tick)]);
    expect(others.posesAt(60 * TICK_MS)[0]?.feet[0]).toBe(20);
  });

  it("turn the short way round", () => {
    const others = heard((tick) => [pose(0, tick < 14 ? 3.1 : -3.1)]);
    const yaw = others.posesAt(19 * TICK_MS + 40)[0]?.yaw ?? 0;
    expect(Math.abs(yaw)).toBeCloseTo(Math.PI, 5);
  });

  it("disappear once they have left", () => {
    const others = heard((tick) => (tick < 10 ? [pose(0)] : []));
    expect(others.posesAt(12 * TICK_MS + 40)).toHaveLength(1);
    expect(others.posesAt(19 * TICK_MS + 40)).toEqual([]);
  });
});
