import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { freshSoldier, type Soldier } from "@rookmarch/shared/combat/soldier";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { HeadMotion } from "#/play/head-motion.ts";
import { Tremor } from "#/play/tremor.ts";

const VIEW = { eyes: [0, 1.6, 0], yaw: 0, pitch: 0 } as const;
const FRAME = 1 / 60;
const soldier = freshSoldier([0, 0, 0], PRESETS[Trade.rifleman][Team.allies]);

function moving(change: Partial<Soldier["body"]>): Soldier {
  return { ...soldier, body: { ...soldier.body, isGrounded: true, ...change } };
}

/** How far the eyes go up and down, and the furthest that the head rolls, while somebody does this for two seconds. */
function swayOf(body: Partial<Soldier["body"]>, isAiming = false): { up: number; roll: number; pitch: number } {
  const head = new HeadMotion();
  const views = Array.from({ length: 120 }, () => {
    head.advance(moving(body), { yaw: 0, isAiming }, FRAME);
    return head.moved(VIEW);
  }).slice(60);
  const heights = views.map(({ eyes }) => eyes[1]);
  return {
    up: Math.max(...heights) - Math.min(...heights),
    roll: Math.max(...views.map(({ roll }) => Math.abs(roll ?? 0))),
    pitch: Math.min(...views.map(({ pitch }) => pitch)),
  };
}

describe("the head of the player", () => {
  it("is still for whoever stands, and goes up and down with their steps", () => {
    expect(swayOf({}).up).toBe(0);
    expect(swayOf({ velocity: [0, 0, -6] }).up).toBeGreaterThan(0.01);
  });

  it("is held still while aiming", () => {
    expect(swayOf({ velocity: [0, 0, -6] }, true).up).toBeLessThan(swayOf({ velocity: [0, 0, -6] }).up / 2);
  });

  it("leans with a step to the side, and out from behind a corner", () => {
    expect(swayOf({ velocity: [5, 0, 0] }).roll).toBeGreaterThan(0.005);
    expect(swayOf({ lean: [0.5, 0] }).roll).toBeGreaterThan(0.05);
  });

  it("looks down at the hands of whoever pulls themselves up", () => {
    expect(swayOf({ climbTicks: 20 }).pitch).toBeLessThan(-0.1);
  });

  it("goes with the waves", () => {
    expect(swayOf({ sink: 1.3, isGrounded: false }).up).toBeGreaterThan(0.02);
  });

  it("sinks for a moment after a fall", () => {
    const head = new HeadMotion();
    head.advance(moving({ isGrounded: false, velocity: [0, -9, 0] }), { yaw: 0, isAiming: false }, FRAME);
    const heights = Array.from({ length: 30 }, () => {
      head.advance(moving({}), { yaw: 0, isAiming: false }, FRAME);
      return head.moved(VIEW).eyes[1];
    });
    expect(Math.min(...heights)).toBeLessThan(1.58);
  });
});

describe("a blast", () => {
  const shakenBy = (power: number, metres: number, seconds = FRAME): boolean => {
    const tremor = new Tremor();
    tremor.feel(power, metres);
    tremor.advance(seconds);
    return tremor.shaken(VIEW) !== VIEW;
  };

  it("shakes the eyes from nearby, the further away the stronger it is", () => {
    expect(shakenBy(3, 2)).toBe(true);
    expect(shakenBy(3, 30)).toBe(false);
    expect(shakenBy(9, 30)).toBe(true);
  });

  it("is over after a while", () => {
    expect(shakenBy(3, 2, 3)).toBe(false);
  });
});
