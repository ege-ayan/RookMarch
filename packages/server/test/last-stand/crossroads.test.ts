import { Condition } from "@rookmarch/shared/last-stand/conditions";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import { expect, it } from "vitest";

import { bringToGoal, CROSSROADS, choose, goTo, PUSH, pass, type Scene, standWith, unharmed } from "./scene.ts";

function atCrossroads(count: number, seed?: number): Scene {
  const scene = standWith(count, seed);
  goTo(scene, 1);
  pass(scene.battle, PUSH, unharmed(scene));
  expect(scene.stand.state.phase).toBe(StandPhase.crossroads);
  return scene;
}

it("waits for everybody to say where they want to go, and goes where most of them want to", () => {
  const { battle, stand, people } = atCrossroads(3);
  const { choices } = stand.state;
  const [one, two, three] = people;
  for (const [fighter, choice] of [
    [one, 0],
    [two, 1],
    [one, 1],
    [two, 9],
  ] as const) {
    if (fighter !== undefined) {
      stand.vote(fighter, choice);
    }
  }
  pass(battle, 1);
  expect(stand.state.phase).toBe(StandPhase.crossroads);
  expect(stand.state.defenders.map(({ vote }) => vote)).toEqual([1, 1, null]);
  if (three !== undefined) {
    stand.vote(three, 0);
  }
  pass(battle, 0.1);
  const { goal, condition } = choices[1] ?? {};
  expect(stand.state).toMatchObject({ phase: StandPhase.march, position: goal, condition, push: 2, choices: [] });
});

it("does not wait for ever", () => {
  const scene = atCrossroads(2);
  const goals = scene.stand.state.choices.map(({ goal }) => goal);
  pass(scene.battle, CROSSROADS + 0.1, unharmed(scene));
  expect(scene.stand.state.phase).toBe(StandPhase.march);
  expect(goals).toContain(scene.stand.state.position);
});

it("tells nobody from where they come where the radio is silent", () => {
  const scene = standWith(1);
  for (let tries = 0; tries < 60; tries += 1) {
    scene.stand.restart();
    bringToGoal(scene);
    goTo(scene, 1);
    // Nobody has to hold out for that.
    pass(scene.battle, PUSH, unharmed(scene));
    const silent = scene.stand.state.choices.findIndex(({ condition }) => condition === Condition.silence);
    if (silent >= 0) {
      choose(scene, silent);
      expect(scene.stand.state.bearings).toHaveLength(1);
      bringToGoal(scene);
      pass(scene.battle, 0.1, unharmed(scene));
      expect(scene.stand.state).toMatchObject({ phase: StandPhase.preparation, bearings: [] });
      return;
    }
  }
  expect.unreachable("There has to be a silent position among so many.");
});

it("begins anew somewhere else after it is over", () => {
  const { stand } = standWith(1);
  for (let again = 0; again < 5; again += 1) {
    const { position } = stand.state;
    stand.restart();
    expect(stand.state.position).not.toBe(position);
  }
});
