import { BALL_RADIUS } from "@rookmarch/shared/football/ball";
import { Color, InstancedMesh, Matrix4, Vector2, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { BOMB_MODEL } from "#/scene/football/bomb-model.ts";
import { BombView } from "#/scene/football/bomb-view.ts";
import { NightLight } from "#/scene/night/night-light.ts";
import { modelGeometry } from "#/scene/solid/box-model.ts";
import { Sun } from "#/scene/sun/sun.ts";

const CORNERS = modelGeometry(BOMB_MODEL).getAttribute("position");

/** The height of the lowest corner that is drawn. */
function lowestIn({ group }: BombView): number {
  const placed = new Matrix4();
  group.traverse((part) => {
    if (part instanceof InstancedMesh) {
      part.getMatrixAt(0, placed);
    }
  });
  const heights = Array.from({ length: CORNERS.count }, (_, index) => {
    return new Vector3().fromBufferAttribute(CORNERS, index).applyMatrix4(placed).y;
  });
  return Math.min(...heights);
}

describe("the bomb on the pitch", () => {
  it("lies on the grass however it has rolled, with its fins too", () => {
    const view = new BombView({ color: new Color(), metres: new Vector2(), light: new NightLight(), sun: new Sun() });
    for (let step = 0; step < 60; step += 1) {
      view.show({ place: [step * 0.2, BALL_RADIUS, step * 0.1], strain: 0 }, 1 / 60);
      expect(lowestIn(view)).toBeCloseTo(0, 3);
    }
  });
});
