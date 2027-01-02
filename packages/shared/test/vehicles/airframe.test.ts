import { describe, expect, it } from "vitest";

import type { Position } from "#/movement/collision.ts";
import { Team } from "#/team.ts";
import { firstAirframe, partAt, reachesPilot } from "#/vehicles/airframe.ts";
import { launchedPlane } from "#/vehicles/plane.ts";
import { ALL_SOUND, PlanePart } from "#/vehicles/plane-faults.ts";
import { PlaneKind } from "#/vehicles/plane-kinds.ts";

const at = (kind: PlaneKind) => ({
  ...launchedPlane([0, 0, 0], 0, { kind, make: Team.allies }),
  place: [0, 0, 0] as const,
});
const mustang = at(PlaneKind.fighter);
const lightning = at(PlaneKind.interceptor);

describe("an aircraft", () => {
  const through = (x: number, faults = ALL_SOUND, fuse = 0): number | null =>
    firstAirframe({ ...mustang, faults }, [x, 10, 0], [x, -10, 0], fuse);

  it("is hit through its wings, until they are gone", () => {
    expect(through(-5)).not.toBeNull();
    expect(through(-5, { ...ALL_SOUND, [PlanePart.leftWing]: true })).toBeNull();
    expect(through(5, { ...ALL_SOUND, [PlanePart.rightWing]: true })).toBeNull();
  });

  it("is hit by what bursts beside it", () => {
    expect(through(8)).toBeNull();
    expect(through(8, ALL_SOUND, 3)).not.toBeNull();
  });

  it("breaks at the part that is closest", () => {
    const parts: readonly (readonly [Position, PlanePart])[] = [
      [[0, 0, -4.5], PlanePart.engine],
      [[0, 0, 0], PlanePart.body],
      [[0, 1, 6], PlanePart.tail],
      [[-7, 0, 0], PlanePart.leftWing],
      [[7, 0, 0], PlanePart.rightWing],
    ];
    for (const [place, part] of parts) {
      expect(partAt(mustang, place)).toBe(part);
    }
  });

  it("with two engines has one on each side, and its crew in front", () => {
    expect([-2.2, 2.2].map((x) => partAt(lightning, [x, 0, -4]))).toEqual([PlanePart.engine, PlanePart.engine]);
    expect(partAt(lightning, [0, 0, -4.5])).toBe(PlanePart.body);
  });

  it("lets bullets through to its pilot from the side, and not through the engine", () => {
    expect(reachesPilot(mustang, [-0.8, 0.7, 0], [300, 0, 0])).toBe(true);
    expect(reachesPilot(mustang, [0, 0.5, -4.8], [0, 0, 300])).toBe(false);
  });
});
