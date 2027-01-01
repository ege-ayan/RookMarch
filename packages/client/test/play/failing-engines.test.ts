import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { ALL_SOUND, PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { describe, expect, it } from "vitest";

import { FailingEngines } from "#/play/failing-engines.ts";

const FRAME = 1 / 60;
const PLANE: PlanePose = {
  ...{ id: 4, kind: PlaneKind.fighter, make: Team.allies, team: Team.allies, place: [50, 40, 50], yaw: 0, pitch: 0 },
  ...{ roll: 0, health: 100, pilotId: 1, faults: { ...ALL_SOUND, [PlanePart.engine]: true } },
};
const LIGHTNING: PlanePose = { ...PLANE, kind: PlaneKind.interceptor };

/** How loud the engine still is in each frame of these seconds. */
function heard(engines: FailingEngines, plane: PlanePose, seconds: number): number[] {
  return Array.from({ length: Math.round(seconds / FRAME) }, () => {
    engines.advance([plane], FRAME);
    return engines.leftOf(plane).loudness;
  });
}

describe("the engine of an aircraft", () => {
  it("sounds as ever while it is sound", () => {
    const engines = new FailingEngines();
    expect(heard(engines, { ...PLANE, faults: ALL_SOUND }, 1)).toEqual(Array.from({ length: 60 }, () => 1));
  });

  it("coughs more and more once it was hit, and is silent after 20 seconds", () => {
    const engines = new FailingEngines();
    const loudness = heard(engines, PLANE, 21);
    const coughs = (from: number, to: number): number =>
      loudness.slice(from * 60, to * 60).filter((one, index) => one < 0.5 * (1 - ((from + index / 60) / 20) ** 2))
        .length;
    expect(coughs(0, 5)).toBeGreaterThan(0);
    expect(coughs(10, 15)).toBeGreaterThan(coughs(0, 5));
    expect(loudness.at(-1)).toBe(0);
  });

  it("is not all that a Lightning has", () => {
    expect(heard(new FailingEngines(), LIGHTNING, 21).at(-1)).toBe(0.5);
  });

  it("dies soon in an aircraft that was shot down, and is as new in the next one", () => {
    const engines = new FailingEngines();
    heard(engines, PLANE, 5);
    const lost = heard(engines, { ...PLANE, health: 0 }, 3);
    expect(lost[0]).toBeGreaterThan(0.1);
    expect(lost.at(-1)).toBe(0);
    expect(heard(engines, { ...PLANE, faults: ALL_SOUND }, FRAME)).toEqual([1]);
  });
});
