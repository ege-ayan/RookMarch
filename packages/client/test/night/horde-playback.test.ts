import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { FallMeans, type ZombiePose } from "@rookmarch/shared/protocol/horde-messages";
import { describe, expect, it } from "vitest";

import { HordePlayback } from "#/night/horde-playback.ts";

function zombie(id: number, x: number, yaw = 0): ZombiePose {
  const looks = {
    kind: ZombieKind.walker,
    action: ZombieAction.walk,
    hasHelmet: true,
    hasLegs: true,
    isBurning: false,
  };
  return { id, feet: [x, 5, 5], yaw, ...looks };
}

function fall(tick: number, zombieId: number): { tick: number; zombieId: number; means: FallMeans; yaw: number } {
  return { tick, zombieId, means: FallMeans.shot, yaw: 0 };
}

describe("the dead", () => {
  it("are shown between two reports", () => {
    const horde = new HordePlayback();
    horde.heard(0, [zombie(1, 10)]);
    horde.heard(4, [zombie(1, 12)]);
    expect(horde.at(1)[0]?.feet[0]).toBeCloseTo(10.5);
    expect(horde.at(9)[0]?.feet[0]).toBe(12);
  });

  it("do not glide to where another one of the same number rises", () => {
    const horde = new HordePlayback();
    horde.heard(0, [zombie(1, 10)]);
    horde.heard(4, [zombie(1, 60)]);
    expect(horde.at(1)[0]?.feet[0]).toBe(60);
  });

  it("fall exactly when they were hit, and only once", () => {
    const horde = new HordePlayback();
    horde.heard(0, [zombie(1, 10), zombie(2, 20)]);
    horde.heard(4, [zombie(2, 20)]);
    horde.fell(fall(2, 1));
    expect(horde.at(1)).toHaveLength(2);
    expect(horde.takeFalls(1)).toHaveLength(0);
    expect(horde.at(2).map(({ id }) => id)).toEqual([2]);
    expect(horde.takeFalls(2)).toHaveLength(1);
    expect(horde.takeFalls(3)).toHaveLength(0);
  });

  it("can use the number of one that has fallen", () => {
    const horde = new HordePlayback();
    horde.heard(0, [zombie(1, 10)]);
    horde.fell(fall(2, 1));
    horde.heard(4, []);
    horde.heard(8, [zombie(1, 60)]);
    horde.heard(12, [zombie(1, 61)]);
    horde.at(3);
    horde.takeFalls(3);
    expect(horde.at(8)).toHaveLength(1);
  });
});
