import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { expect, it } from "vitest";

import { goTo, PUSH, pass, type Scene, standWith, unharmed } from "./scene.ts";

/** Goes on until a box comes down on the way to the next position. */
function withDrop(): Scene {
  const scene = standWith(1);
  goTo(scene, 0);
  pass(scene.battle, PUSH, unharmed(scene));
  return scene;
}

it("come down on the way to the next position, and draw the dead", () => {
  const scene = withDrop();
  const { battle, stand, people } = scene;
  const feet = people[0]?.soldier.body.feet ?? [0, 0, 0];
  const [x = 0, , z = 0] = stand.state.drop?.place ?? [];
  expect(Math.hypot(x - feet[0], z - feet[2])).toBeGreaterThan(40);
  pass(battle, 6, unharmed(scene));
  expect(stand.poses.some((pose) => Math.hypot(pose.feet[0] - x, pose.feet[2] - z) < 8)).toBe(true);
  expect(battle.droppedWeapons).toHaveLength(0);
});

it("give a weapon and parts to whoever gets there", () => {
  const scene = withDrop();
  const { battle, stand, people } = scene;
  const place = stand.state.drop?.place ?? [0, 0, 0];
  const { parts } = stand.state;
  const [fighter] = people;
  pass(battle, 5, unharmed(scene));
  fighter?.place({ ...fighter.soldier.body, feet: place });
  pass(battle, 1.5, unharmed(scene));
  expect(stand.state.drop).toBeNull();
  expect(stand.state.parts).toBeGreaterThan(parts);
  expect(battle.droppedWeapons.map(({ weapon }) => weapon)).toEqual([Weapon.flamethrower]);
});

it("are not all that there is to find: parts lie in boxes around the positions and between them", () => {
  const scene = standWith(1);
  const { battle, stand, people } = scene;
  const { caches, parts } = stand.state;
  expect(caches.length).toBeGreaterThanOrEqual(12);
  const [first] = caches;
  const [fighter] = people;
  fighter?.place({ ...fighter.soldier.body, feet: first ?? [0, 0, 0] });
  pass(battle, 0.1);
  expect(stand.state.caches).toHaveLength(caches.length - 1);
  expect(stand.state.parts).toBe(parts + 2);
});
