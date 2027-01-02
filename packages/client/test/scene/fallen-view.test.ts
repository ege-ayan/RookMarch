import { BreachKind } from "@rookmarch/shared/maps/game-map";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { Color, InstancedMesh, Matrix4, Vector2, Vector3 } from "three";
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

function newView(): FallenView {
  const metres = new Vector2(10, 100);
  return new FallenView({ color: new Color(), metres, light: new NightLight(), sun: new Sun() });
}

/** How often each part is drawn, and how high the first of them is. */
function partsIn(view: FallenView): { count: number; height: number }[] {
  return view.group.children.flatMap((child) => {
    if (!(child instanceof InstancedMesh) || child.count === 0) {
      return [];
    }
    const at = new Matrix4();
    child.getMatrixAt(0, at);
    return [{ count: child.count, height: new Vector3().setFromMatrixPosition(at).y }];
  });
}

/** How often the part is drawn that is drawn most. */
function drawn(view: FallenView): number {
  return Math.max(...partsIn(view).map(({ count }) => count));
}

test("every ox can be seen, however many there are", () => {
  const view = newView();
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

test.each(["arm", "shin"] as const)("of a torn off %s both parts fly about, apart from each other", (part) => {
  const view = newView();
  const piece = { part, kind: ZombieKind.walker, place: [0, 0, 0], turn: [0, 0, 0], luck: 0.5, size: 1 } as const;
  view.show([], [piece]);
  const heights = partsIn(view).map(({ height }) => height);
  expect(heights).toHaveLength(2);
  expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.1);
  view.dispose();
});
