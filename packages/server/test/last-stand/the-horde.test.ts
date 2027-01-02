import { BEARINGS } from "@rookmarch/shared/last-stand/bearing";
import { positionOn } from "@rookmarch/shared/last-stand/positions";
import { crowdOf } from "@rookmarch/shared/last-stand/pushes";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { STAND_PLAYERS } from "@rookmarch/shared/rules";
import { describe, expect, it } from "vitest";

import { choose, goTo, PREPARATION, PUSH, pass, standWith, unharmed } from "./scene.ts";

const [X, Z] = positionOn(MapId.mortain, 0).at;

describe("the horde of a last stand", () => {
  it("comes on a broad front and never in single file", () => {
    const scene = standWith(4);
    pass(scene.battle, PREPARATION, unharmed(scene));
    const visits = new Map<string, number>();
    pass(scene.battle, 45, () => {
      unharmed(scene)();
      for (const { feet } of scene.stand.poses) {
        const metres = Math.hypot(feet[0] - X, feet[2] - Z);
        if (metres > 11 && metres < 22) {
          const square = `${Math.floor(feet[0])} ${Math.floor(feet[2])}`;
          visits.set(square, (visits.get(square) ?? 0) + 1);
        }
      }
    });
    const counts = Array.from(visits.values()).toSorted((one, other) => other - one);
    const sum = (numbers: readonly number[]): number => numbers.reduce((total, count) => total + count, 0);
    // When all of them took the same way, four fifths of their steps were on twenty square metres.
    expect(sum(counts.slice(0, 20)) / sum(counts)).toBeLessThan(0.45);
  });

  it("gets up on all sides, most of it where the rush comes from", () => {
    const scene = standWith(6);
    pass(scene.battle, PREPARATION, unharmed(scene));
    const { bearings } = scene.stand.state;
    const seen = new Set<number>();
    const sides: number[] = [];
    pass(scene.battle, 22, () => {
      unharmed(scene)();
      for (const { id, feet } of scene.stand.poses) {
        if (!seen.has(id)) {
          seen.add(id);
          const turn = Math.atan2(feet[0] - X, Z - feet[2]) / (Math.PI * 2);
          sides.push((Math.round(turn * BEARINGS.length) + BEARINGS.length) % BEARINGS.length);
        }
      }
    });
    expect(new Set(sides).size).toBeGreaterThanOrEqual(4);
    expect(sides.length).toBeGreaterThanOrEqual(crowdOf({ crowd: 0.55 }, 6));
    // Somebody who gets up at the edge of a side counts for the one next to it.
    const isExpected = (side: number): boolean => {
      return bearings.some((bearing) => [0, 1, BEARINGS.length - 1].includes(Math.abs(side - bearing)));
    };
    const evenShare = BEARINGS.filter(isExpected).length / BEARINGS.length;
    expect(sides.filter(isExpected).length / sides.length).toBeGreaterThan(evenShare * 1.5);
  });

  it("shares people among it instead of all going for one", () => {
    const scene = standWith(3);
    const hurt = new Set<number>();
    pass(scene.battle, PREPARATION + 50, () => {
      for (const { id, isHurt } of scene.people) {
        if (isHurt) {
          hurt.add(id);
        }
      }
      unharmed(scene)();
    });
    expect(hurt.size).toBe(3);
  });

  it("rushes again and again, and tells from where before it does", () => {
    const scene = standWith(1);
    goTo(scene, 1);
    const { battle, stand } = scene;
    pass(battle, 12, unharmed(scene));
    const { rushAt, bearings, rushes } = stand.state;
    expect(rushes).toBe(1);
    expect(rushAt).toBeGreaterThan(battle.tick);
    while (battle.tick <= rushAt) {
      pass(battle, 0.1, unharmed(scene));
    }
    expect(stand.state).toMatchObject({ rushes: 2, bearings });
  });

  it("sends packs of runners with a later rush", () => {
    const scene = standWith(4);
    goTo(scene, 1);
    let most = 0;
    pass(scene.battle, 70, () => {
      unharmed(scene)();
      most = Math.max(most, scene.stand.poses.filter(({ kind }) => kind === ZombieKind.runner).length);
    });
    expect(most).toBeGreaterThanOrEqual(3);
  });

  it("gets to people at the next position too", () => {
    const scene = standWith(2);
    goTo(scene, 2);
    let hasHurt = false;
    pass(scene.battle, 30, () => {
      hasHurt ||= scene.people.some(({ isHurt }) => isHurt);
      unharmed(scene)();
    });
    expect(hasHurt).toBe(true);
  });

  it("never has more than 120 up, with all that come on top", () => {
    const scene = standWith(STAND_PLAYERS);
    const { battle, stand } = scene;
    let most = 0;
    const watch = (): void => {
      unharmed(scene)();
      most = Math.max(most, stand.poses.length);
    };
    goTo(scene, 1);
    pass(battle, PUSH, watch);
    expect(most).toBe(120);
    // The supplies come down meanwhile, and draw some more.
    pass(battle, choose(scene) / 2, watch);
    expect(stand.state.drop).not.toBeNull();
    expect(most).toBe(120);
  });
});
