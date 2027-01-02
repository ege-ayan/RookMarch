import { LAST_PUSH, pushAt } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { expect, it } from "vitest";

import { goTo, pass, standWith, unharmed } from "./scene.ts";

it("ends with the sun, when all of the dead lie down at once", () => {
  const scene = standWith(1);
  const { battle, stand, falls } = scene;
  goTo(scene, LAST_PUSH - 1);
  expect(stand.state).toMatchObject({ phase: StandPhase.push, push: LAST_PUSH });
  pass(battle, pushAt(LAST_PUSH).ticks / TICKS_PER_SECOND - 2, unharmed(scene));
  const left = stand.poses.length;
  const before = falls.length;
  expect(left).toBeGreaterThan(5);
  pass(battle, 2, unharmed(scene));
  expect(stand.state.phase).toBe(StandPhase.dawn);
  expect(stand.poses).toEqual([]);
  expect(falls.length - before).toBeGreaterThanOrEqual(left);
});
