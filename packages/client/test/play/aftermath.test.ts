import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { CROSSROADS } from "@rookmarch/shared/maps/crossroads";
import { buildStage, spawnSites } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { Aftermath } from "#/play/aftermath.ts";
import { NOTHING_SHOWN, type Scenery } from "#/play/scenery.ts";

const stage = buildStage(CROSSROADS);
const [x, y, z] = spawnSites(stage, Team.axis)[0]?.feet ?? [0, 0, 0];
const OWN_PLACE: Position = [x + 30, y, z];
const KILLER = 7;

function killerAt(feet: Position, isAlive = true): Scenery {
  const pose: PlayerPose = {
    ...{ id: KILLER, feet, yaw: 0, pitch: 0, weapon: Weapon.garand, isAlive },
    ...{ isCrouched: false, isAiming: false, isReloading: false, isParachuting: false, isMarked: false, isDown: false },
  };
  return { ...NOTHING_SHOWN, poses: [pose] };
}

function begun(killerId: number | null = KILLER): Aftermath {
  const aftermath = new Aftermath();
  aftermath.begin(killerId, 0);
  aftermath.watch(killerAt([x, y, z]), OWN_PLACE);
  return aftermath;
}

describe("what a player sees after their death", () => {
  it("is the place where they fell, then their killer, and then the choice", () => {
    const aftermath = begun();
    expect(aftermath.hud(1000)).toEqual({ isOnKiller: false, metres: 30 });
    expect(aftermath.viewpoint(stage.world, 1000)).toBeNull();
    expect(aftermath.hud(4000)).toEqual({ isOnKiller: true, metres: 30 });
    const [eyesX = 0, , eyesZ = 0] = aftermath.viewpoint(stage.world, 4000)?.eyes ?? [];
    expect(Math.hypot(eyesX - x, eyesZ - z)).toBeLessThan(4);
    expect(aftermath.hud(6000)).toBeNull();
    expect(aftermath.viewpoint(stage.world, 6000)).toBeNull();
    expect([6000, 8000, 9000].map((now) => aftermath.secondsLeft(now))).toEqual([3, 1, 0]);
  });

  it("is over at once for whoever skips it, but leaves them time to choose", () => {
    const aftermath = begun();
    aftermath.skip(1000);
    expect(aftermath.isPlaying(1000)).toBe(false);
    expect(aftermath.secondsLeft(1000)).toBe(3);
    aftermath.skip(3000);
    expect(aftermath.secondsLeft(3000)).toBe(1);
  });

  it("is shorter for whoever has killed themselves", () => {
    const aftermath = begun(null);
    expect(aftermath.hud(2900)).toEqual({ isOnKiller: false, metres: null });
    expect(aftermath.isPlaying(3000)).toBe(false);
  });

  it("turns their head towards the killer", () => {
    const aftermath = begun();
    let look = { yaw: 0, pitch: 0.5 };
    for (let now = 0; now < 2900; now += 16) {
      look = aftermath.turned(look, OWN_PLACE, 0.016, now);
    }
    // To the west, where x grows smaller.
    expect(look.yaw).toBeCloseTo(Math.PI / 2, 1);
    expect(look.pitch).toBeLessThan(0.1);
  });

  it("stays where a killer has died, who may come back elsewhere", () => {
    const aftermath = begun();
    aftermath.watch(killerAt([x, y, z], false), OWN_PLACE);
    aftermath.watch(killerAt([x + 200, y, z]), OWN_PLACE);
    expect(aftermath.viewpoint(stage.world, 4000)?.eyes[0]).toBeLessThan(x + 4);
  });
});
