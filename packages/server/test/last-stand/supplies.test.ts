import { dropOf } from "@rookmarch/shared/last-stand/pushes";
import { Material } from "@rookmarch/shared/world/material";
import { expect, it } from "vitest";

import { PREPARATION, PUSH, pass, type Scene, standWith, unharmed } from "./scene.ts";

/** Goes on until the first box lies on the ground. */
function withDrop(): Scene {
  const scene = standWith(1);
  pass(scene.battle, PREPARATION + PUSH + 1, unharmed(scene));
  return scene;
}

it("come down outside of the position after a push, and draw the dead", () => {
  const scene = withDrop();
  const { battle, stand, people } = scene;
  const { drop } = stand.state;
  const feet = people[0]?.soldier.body.feet ?? [0, 0, 0];
  const [x = 0, , z = 0] = drop?.place ?? [];
  expect(Math.hypot(x - feet[0], z - feet[2])).toBeGreaterThan(15);
  const before = new Set(stand.poses.map(({ id }) => id));
  pass(battle, 6, unharmed(scene));
  expect(stand.poses.some(({ id }) => !before.has(id))).toBe(true);
  expect(battle.droppedWeapons).toHaveLength(0);
});

it("give a weapon to whoever fetches them, and mend the wall", () => {
  const scene = withDrop();
  const { battle, stand, people } = scene;
  const { world } = battle.stage;
  const place = stand.state.drop?.place ?? [0, 0, 0];
  const bag = world.changedChunks.length;
  expect(bag).toBeGreaterThan(0);
  const [x, y, z] = [1066, 47, 614] as const;
  expect(world.materialAt(x, y, z)).toBe(Material.sandbag);
  battle.change([{ place: [x, y, z], material: Material.air }]);
  const [fighter] = people;
  fighter?.place({ ...fighter.soldier.body, feet: place });
  pass(battle, 6, unharmed(scene));
  expect(stand.state.drop).toBeNull();
  expect(battle.droppedWeapons.map(({ weapon }) => weapon)).toEqual([dropOf(1)]);
  expect(world.materialAt(x, y, z)).toBe(Material.sandbag);
});
