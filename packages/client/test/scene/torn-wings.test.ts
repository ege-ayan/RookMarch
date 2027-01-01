import { TEAMS } from "@rookmarch/shared/team";
import { STUB_METRES } from "@rookmarch/shared/vehicles/plane-faults";
import { PLANE_KINDS } from "@rookmarch/shared/vehicles/plane-kinds";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { describe, expect, it } from "vitest";

import { PLANE_MODELS } from "#/scene/planes/plane-models.ts";
import { PLANE_VOXEL_METRES } from "#/scene/planes/plane-parts.ts";
import { type Side, tornGeometry } from "#/scene/planes/torn-wings.ts";
import { modelGeometry } from "#/scene/solid/box-model.ts";

const STUB = STUB_METRES / PLANE_VOXEL_METRES;
const TYPES = TEAMS.flatMap((make) => PLANE_KINDS.map((kind) => ({ kind, make })));

describe.each(TYPES)("an aircraft $kind of team $make without a wing", ({ kind, make }) => {
  const { airframe } = PLANE_MODELS[kind][make];
  const whole = modelGeometry(airframe);
  whole.computeBoundingBox();

  it("is as wide as it is for what it hits", () => {
    const tip = Math.max(...[whole.boundingBox?.max.x, -(whole.boundingBox?.min.x ?? 0)].map((x) => x ?? 0));
    expect(Math.abs(tip * PLANE_VOXEL_METRES - planeTraits({ kind, make }).wingMetres)).toBeLessThan(0.1);
  });

  it.each([
    ["left", -1],
    ["right", 1],
  ] as const)("has a stub on the %s and all else as it was", (_, side: Side) => {
    const torn = tornGeometry(airframe, [side]);
    torn.computeBoundingBox();
    const [before, after] = [whole.boundingBox, torn.boundingBox];
    const reach = (box: typeof before): number => (side === 1 ? (box?.max.x ?? 0) : -(box?.min.x ?? 0));
    expect(reach(before)).toBeGreaterThan(STUB * 1.5);
    expect(reach(after)).toBeCloseTo(STUB, 3);
    expect(side === 1 ? after?.min.x : after?.max.x).toBeCloseTo((side === 1 ? before?.min.x : before?.max.x) ?? 0, 3);
    expect(after?.min.z).toBeCloseTo(before?.min.z ?? 0, 3);
    expect(after?.max.z).toBeCloseTo(before?.max.z ?? 0, 3);
  });
});
