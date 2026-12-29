import { buildStage, spawnSites } from "@rookmarch/shared/maps/stage";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { describe, expect, it } from "vitest";

import { followingViewpoint } from "#/play/follow-view.ts";

const { world, map } = buildStage(VILLAGE);
const [x, y, z] = spawnSites({ world, map }, Team.axis)[0]?.feet ?? [0, 0, 0];
/** Out of the way of everything. */
const HIGH = y + 40;
const TANK = { above: 3.4, behind: 9, room: 0.8, sinks: 0.3 };

function eyesAt(height: number, pitch: number, following = TANK): readonly [back: number, up: number] {
  const { eyes } = followingViewpoint(world, [x, height, z], { yaw: 0, pitch }, following);
  return [Math.hypot(eyes[0] - x, eyes[2] - z), eyes[1] - height];
}

describe("the view of a vehicle from behind", () => {
  it("is from as far as there is room", () => {
    const [back, up] = eyesAt(HIGH, 0);
    expect(back).toBeCloseTo(9);
    expect(up).toBeCloseTo(3.4);
    expect(eyesAt(HIGH, -0.5)[1]).toBeGreaterThan(7);
  });

  it("stays above the vehicle for whoever looks up", () => {
    for (const pitch of [0.2, 0.8, 1.5]) {
      expect(eyesAt(y, pitch)[1]).toBeGreaterThan(3);
      expect(eyesAt(HIGH, pitch)[1]).toBeGreaterThan(3);
    }
  });

  it("goes down below an aircraft that climbs", () => {
    expect(eyesAt(HIGH, 0.8, { ...TANK, sinks: 9 })[1]).toBeLessThan(-2);
  });
});
