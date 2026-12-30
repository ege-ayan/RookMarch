import { Material } from "#/world/material.ts";
import type { BlockBox } from "#/world/voxel-world.ts";

import type { Grounds } from "./grounds.ts";

/** Planks on both sides of a heart of iron, under a beam. */
export function hangDoor({ world }: Grounds, { from, to }: BlockBox): void {
  const [spanX, spanZ] = [to[0] - from[0], to[2] - from[2]];
  const [inX, inZ] = spanX > spanZ ? [0, 1] : [1, 0];
  world.fill(
    { from: [from[0] - 1 + inX, to[1], from[2] - 1 + inZ], to: [to[0] + 1 - inX, to[1] + 1, to[2] + 1 - inZ] },
    Material.wood,
  );
  world.fill({ from, to }, Material.wood);
  world.fill({ from: [from[0] + inX, from[1], from[2] + inZ], to: [to[0] - inX, to[1], to[2] - inZ] }, Material.core);
  for (const up of [1, 5]) {
    world.fill({ from: [from[0], from[1] + up, from[2]], to: [to[0], from[1] + up + 1, to[2]] }, Material.rust);
  }
}
