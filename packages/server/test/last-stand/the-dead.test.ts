import { PUSHES_PER_NIGHT } from "@rookmarch/shared/last-stand/pushes";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { describe, expect, it } from "vitest";

import { goTo, PREPARATION, pass, pushSeconds, shoot, standWith, unharmed } from "./scene.ts";

describe("the dead of a last stand", () => {
  it("are of every kind in the last push of a night", () => {
    const scene = standWith(1);
    goTo(scene, PUSHES_PER_NIGHT);
    const kinds = new Set<ZombieKind>();
    pass(scene.battle, pushSeconds(PUSHES_PER_NIGHT) - 2, () => {
      unharmed(scene)();
      for (const { kind } of scene.stand.poses) {
        kinds.add(kind);
      }
    });
    expect(kinds).toEqual(new Set([ZombieKind.walker, ZombieKind.runner, ZombieKind.howler, ZombieKind.ox]));
  });

  it("tell whoever hits one of them how hard that was", () => {
    const { battle, stand, hits } = standWith(1);
    pass(battle, PREPARATION + 8);
    const target = stand.targets.find((_, index) => stand.poses[index]?.hasHelmet === false);
    shoot(battle, 0, target?.id ?? -1, 40);
    expect(hits.at(-1)).toMatchObject({ isKill: false, damage: 40 });
    shoot(battle, 0, target?.id ?? -1);
    expect(hits.at(-1)).toMatchObject({ isKill: true });
  });
});
