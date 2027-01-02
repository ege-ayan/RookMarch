import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { describe, expect, it } from "vitest";

import { goTo, PREPARATION, PUSH, pass, shoot, standWith, unharmed } from "./scene.ts";

describe("the dead of a last stand", () => {
  it("are of every kind in the last push", () => {
    const scene = standWith(1);
    goTo(scene, 1);
    const kinds = new Set<ZombieKind>();
    pass(scene.battle, PUSH - 2, () => {
      unharmed(scene)();
      for (const { kind } of scene.stand.poses) {
        kinds.add(kind);
      }
    });
    expect(kinds).toEqual(new Set([ZombieKind.walker, ZombieKind.runner, ZombieKind.howler, ZombieKind.ox]));
  });

  it("tell whoever hits one of them how hard that was", () => {
    const { battle, stand, hits } = standWith(1);
    pass(battle, PREPARATION + 3);
    const target = stand.targets.find((_, index) => stand.poses[index]?.hasHelmet === false);
    shoot(battle, 0, target?.id ?? -1, 40);
    expect(hits.at(-1)).toMatchObject({ isKill: false, damage: 40 });
    shoot(battle, 0, target?.id ?? -1);
    expect(hits.at(-1)).toMatchObject({ isKill: true });
  });
});
