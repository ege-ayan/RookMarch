import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { describe, expect, it } from "vitest";

import { AT_REST, nextMotion } from "#/scene/soldiers/steps.ts";

const POSE: PlayerPose = {
  id: 3,
  feet: [5, 0, 0],
  yaw: 0,
  pitch: 0,
  isCrouched: false,
  isAiming: false,
  isAlive: true,
  weapon: Weapon.garand,
  isParachuting: false,
  isReloading: false,
  isMarked: false,
  isDown: false,
};
const BEFORE = { feet: [0, 0, 0], motion: AT_REST } as const;

describe("the legs of a soldier", () => {
  it("swing with the way they walk", () => {
    const { stride, effort } = nextMotion(BEFORE, { pose: POSE, isCarried: false }, 1);
    expect(stride).toBeGreaterThan(1);
    expect(effort).toBeGreaterThan(0.9);
  });

  it("rest on a tank that drives, and under a parachute", () => {
    const onTank = nextMotion(BEFORE, { pose: POSE, isCarried: true }, 1);
    const inTheAir = nextMotion(BEFORE, { pose: { ...POSE, isParachuting: true }, isCarried: false }, 1);
    for (const { stride, effort, sprint } of [onTank, inTheAir]) {
      expect([stride, effort, sprint]).toEqual([0, 0, 0]);
    }
  });
});
