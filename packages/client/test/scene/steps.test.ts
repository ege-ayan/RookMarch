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
  isProne: false,
  isAiming: false,
  isAlive: true,
  weapon: Weapon.garand,
  isParachuting: false,
  isReloading: false,
  isMarked: false,
  isDown: false,
  lean: 0,
  isClimbing: false,
  isLit: false,
  isSwimming: false,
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

  it("turn towards where they go, and step backwards when that is behind them", () => {
    const aside = nextMotion(BEFORE, { pose: { ...POSE, yaw: Math.PI / 2 }, isCarried: false }, 1);
    expect(aside.stride).toBeLessThan(0);
    expect(aside.ahead).toBeLessThan(-0.9);
    const right = nextMotion(BEFORE, { pose: POSE, isCarried: false }, 1);
    expect(right.heading).toBeLessThan(-0.5);
    expect(right.aside).toBeGreaterThan(0.9);
  });

  it("hang in the air through a jump, and give way when it ends", () => {
    let last = { feet: BEFORE.feet as PlayerPose["feet"], motion: AT_REST };
    const stepTo = (height: number): void => {
      const pose: PlayerPose = { ...POSE, feet: [0, height, 0] };
      last = { feet: pose.feet, motion: nextMotion(last, { pose, isCarried: false }, 0.05) };
    };
    for (const height of [0.2, 0.4, 0.55, 0.6, 0.605, 0.55, 0.4, 0.2]) {
      stepTo(height);
    }
    expect(last.motion.air).toBeGreaterThan(0.9);
    stepTo(0.2);
    expect(last.motion.air).toBeLessThan(0.6);
    expect(last.motion.landing).toBeGreaterThan(0.5);
  });
});
