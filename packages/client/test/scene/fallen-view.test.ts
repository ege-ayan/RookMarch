import { BreachKind } from "@rookmarch/shared/maps/game-map";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { Color, InstancedMesh, Vector2 } from "three";
import { expect, test } from "vitest";

import { FallenView } from "#/scene/fallen/fallen-view.ts";
import { NightLight } from "#/scene/night/night-light.ts";
import { Sun } from "#/scene/sun/sun.ts";
import type { ShownZombie } from "#/scene/zombies/zombies-view.ts";

const WHOLE = { hasHead: true, hasLeftArm: true, hasRightArm: true, hasLegs: true };

function oxAt(x: number): ShownZombie {
  const gait = { age: 1, stride: 0, effort: 0, fall: 0, luck: 0.5 };
  const stance = { ...gait, feet: [x, 0, 0] as const, yaw: 0, kind: ZombieKind.ox, action: ZombieAction.walk };
  return {
    stance: { ...stance, isArmoured: false, breach: BreachKind.ground },
    body: WHOLE,
    hasHelmet: false,
    afflictions: 0,
  };
}

/** How often the part is drawn that is drawn most. */
function drawn(view: FallenView): number {
  const meshes = view.group.children.filter((child) => child instanceof InstancedMesh);
  return Math.max(...meshes.map(({ count }) => count));
}

test("every ox can be seen, however many there are", () => {
  const view = new FallenView({
    color: new Color(),
    metres: new Vector2(10, 100),
    light: new NightLight(),
    sun: new Sun(),
  });
  view.show([oxAt(0)], []);
  const one = drawn(view);
  expect(one).toBeGreaterThan(0);
  view.show(
    Array.from({ length: 30 }, (_, index) => oxAt(index)),
    [],
  );
  expect(drawn(view)).toBe(one * 30);
  view.dispose();
});
