import { describe, expect, it } from "vitest";

import { buildVillage, VILLAGE_SPAWN_YAW, villageSpawn } from "#/maps/village.ts";
import { type PlayerInput, standingAt } from "#/movement/player.ts";
import { stepPlayer } from "#/movement/step-player.ts";
import { MAX_PLAYERS } from "#/rules.ts";
import { WORLD_CHUNKS } from "#/world/dimensions.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const world = new VoxelWorld();
buildVillage(world);

const forward: PlayerInput = {
  forward: 1,
  right: 0,
  yaw: VILLAGE_SPAWN_YAW,
  pitch: 0,
  jump: false,
  sprint: false,
  crouch: false,
};

/** Walks through places given in blocks, and tells where that ended. */
function walkThrough(from: readonly [number, number, number], ...places: (readonly [number, number])[]) {
  let state = standingAt([from[0] / 2, from[1] / 2, from[2] / 2]);
  for (const [x, z] of places) {
    for (let tick = 0; tick < 600; tick += 1) {
      const [missingX, missingZ] = [x / 2 - state.feet[0], z / 2 - state.feet[2]];
      if (Math.hypot(missingX, missingZ) < 0.15) {
        break;
      }
      state = stepPlayer(world, state, { ...forward, yaw: Math.atan2(-missingX, -missingZ) });
    }
  }
  return state;
}

describe("the village", () => {
  it("has a free place on the ground for every player to start", () => {
    const places = Array.from({ length: MAX_PLAYERS }, (_, id) => {
      let state = standingAt(villageSpawn(id));
      for (let tick = 0; tick < 120; tick += 1) {
        state = stepPlayer(world, state, { ...forward, forward: 0 });
      }
      expect(state).toMatchObject({ isGrounded: true, feet: [villageSpawn(id)[0], 14, villageSpawn(id)[2]] });
      return state.feet.join(" ");
    });
    expect(new Set(places).size).toBe(MAX_PLAYERS);
  });

  it("lets players walk from the spawn to its middle along the road", () => {
    let state = standingAt(villageSpawn(23));
    for (let tick = 0; tick < 60 * 12; tick += 1) {
      state = stepPlayer(world, state, forward);
    }
    expect(state.feet[0]).toBeGreaterThan(villageSpawn(23)[0] + 45);
    expect(state.isGrounded).toBe(true);
  });

  it("has a house whose upper floor can be reached by its door and stairs", () => {
    // In at the south door of the first house, to the foot of the stairs, then up.
    const state = walkThrough([232, 28, 236], [232, 228], [232, 216], [239.5, 216], [239.5, 225]);
    expect(state.feet[1]).toBe((28 + 6) / 2);
  });

  it("has a church tower that can be climbed to the belfry", () => {
    const [ne, se, sw, nw] = [
      [272, 274],
      [272, 280],
      [266, 280],
      [266, 274],
    ] as const;
    const state = walkThrough([269, 28, 268], [269, 274], ne, se, sw, nw, ne, se, [268, 279]);
    expect(state.feet[1]).toBe((28 + 26) / 2);
  });

  it("keeps most chunks to a single material, which is what makes it small", () => {
    let mixed = 0;
    for (let y = 0; y < WORLD_CHUNKS.y; y += 1) {
      for (let z = 0; z < WORLD_CHUNKS.z; z += 1) {
        for (let x = 0; x < WORLD_CHUNKS.x; x += 1) {
          mixed += Number(world.uniformMaterial(x, y, z) === null);
        }
      }
    }
    // Each takes 32 KB. A match may take 40 MB in all.
    expect(mixed).toBeLessThan(640);
  });
});
