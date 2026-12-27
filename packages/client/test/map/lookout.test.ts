import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Lookout, type Watcher } from "#/map/lookout.ts";

const NORTHWARDS: Watcher = { eyes: [50, 8, 50], yaw: 0, pitch: 0 };

/** Lets one watcher look for somebody who stands there. */
function sees(watcher: Watcher, middle: readonly [number, number, number], smoke: [number, number, number][] = []) {
  const world = new VoxelWorld();
  world.fill({ from: [0, 0, 0], to: [400, 10, 400] }, Material.soil);
  // A wall across the way, from 60 m on to the right.
  world.fill({ from: [120, 10, 60], to: [160, 30, 62] }, Material.brick);
  const lookout = new Lookout(world);
  lookout.watch({ now: 0, watchers: [watcher], quarries: [{ key: "enemy", middle, reach: 60 }], smoke });
  return lookout.whereabouts("enemy", 0) !== null;
}

describe("the map", () => {
  it("shows enemies whom somebody has in sight", () => {
    expect(sees(NORTHWARDS, [50, 7, 20])).toBe(true);
    expect(sees(NORTHWARDS, [40, 7, 30])).toBe(true);
  });

  it("does not show who is behind them, too far away, behind a wall or in smoke", () => {
    expect(sees(NORTHWARDS, [50, 7, 80])).toBe(false);
    expect(sees({ ...NORTHWARDS, eyes: [50, 8, 95] }, [50, 7, 20])).toBe(false);
    expect(sees({ ...NORTHWARDS, eyes: [70, 8, 50] }, [70, 7, 20])).toBe(false);
    expect(sees(NORTHWARDS, [50, 7, 20], [[50, 7, 35]])).toBe(false);
  });

  it("follows somebody for a moment, then remembers the place, and forgets it", () => {
    const world = new VoxelWorld();
    const lookout = new Lookout(world);
    const look = (now: number, x: number, watcher: Watcher) => {
      lookout.watch({
        now,
        watchers: [watcher],
        quarries: [{ key: "enemy", middle: [x, 7, 20], reach: 60 }],
        smoke: [],
      });
      return lookout.whereabouts("enemy", now);
    };
    const away = { ...NORTHWARDS, yaw: Math.PI };
    expect(look(0, 50, NORTHWARDS)).toEqual({ middle: [50, 7, 20], freshness: 1 });
    expect(look(500, 52, away)?.middle[0]).toBe(52);
    const later = look(2000, 58, away);
    expect(later?.middle[0]).toBe(52);
    expect(later?.freshness).toBeLessThan(0.6);
    expect(look(4000, 64, away)).toBeNull();
  });
});
