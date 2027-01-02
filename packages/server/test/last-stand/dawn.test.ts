import { PUSHES_PER_NIGHT } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import { expect, it } from "vitest";

import { choose, goTo, pass, pushSeconds, type Scene, standWith, unharmed } from "./scene.ts";

/** All pushes of the first night have been held. */
function afterOneNight(): Scene {
  const scene = standWith(1);
  goTo(scene, PUSHES_PER_NIGHT);
  expect(scene.stand.state).toMatchObject({ phase: StandPhase.push, push: PUSHES_PER_NIGHT });
  pass(scene.battle, pushSeconds(PUSHES_PER_NIGHT), unharmed(scene));
  expect(scene.stand.state.phase).toBe(StandPhase.crossroads);
  return scene;
}

it("ends with the sun for people who want to wait for it, when all of the dead lie down at once", () => {
  const scene = afterOneNight();
  const { battle, stand, falls } = scene;
  const left = stand.poses.length;
  const before = falls.length;
  expect(left).toBeGreaterThan(5);
  const sun = stand.state.choices.findIndex(({ goal }) => goal === null);
  choose(scene, sun);
  expect(stand.state).toMatchObject({ phase: StandPhase.dawn, push: PUSHES_PER_NIGHT, choices: [] });
  expect(battle.standings.isOver).toBe(true);
  expect(stand.poses).toEqual([]);
  expect(falls.length - before).toBeGreaterThanOrEqual(left);
});

it("goes on into another night for people who dare to", () => {
  const scene = afterOneNight();
  choose(scene, 0);
  expect(scene.stand.state).toMatchObject({ phase: StandPhase.march, push: PUSHES_PER_NIGHT + 1 });
  expect(scene.battle.standings.isOver).toBe(false);
});
