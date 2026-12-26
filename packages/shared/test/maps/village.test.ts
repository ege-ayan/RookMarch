import { describe, expect, it } from "vitest";

import { idle } from "#/combat/soldier.ts";
import { buildVillage, villageSpawns } from "#/maps/village.ts";
import { PLAYER_HALF_WIDTH, type PlayerInput, standingAt } from "#/movement/player.ts";
import { stepPlayer } from "#/movement/step-player.ts";
import { MAX_PLAYERS } from "#/rules.ts";
import { TEAMS } from "#/team.ts";
import { WORLD_CHUNKS } from "#/world/dimensions.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

const world = new VoxelWorld();
buildVillage(world);

const still = idle({ yaw: 0, pitch: 0 }, { isCrouched: false });
const forward: PlayerInput = { ...still, forward: 1 };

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

/** Blocks that a jump clears. */
const CLIMB = 2;

/** Every place that can be walked to from the middle of the village, as "x y z" in blocks. */
function reachablePlaces(): ReadonlySet<string> {
  const isStandable = (x: number, y: number, z: number): boolean =>
    world.isSolidAt(x, y - 1, z) && [0, 1, 2, 3].every((height) => !world.isSolidAt(x, y + height, z));
  const open: [number, number, number][] = [[256, 28, 256]];
  const reached = new Set(["256 28 256"]);
  for (const [x, y, z] of open) {
    for (const [nextX, nextZ] of [
      [x + 1, z],
      [x - 1, z],
      [x, z + 1],
      [x, z - 1],
    ] as const) {
      const heights = [0, 1, CLIMB, -1, -2, -3].map((rise) => y + rise);
      const height = heights.find((candidate) => isStandable(nextX, candidate, nextZ));
      if (height !== undefined && !reached.has(`${nextX} ${height} ${nextZ}`)) {
        reached.add(`${nextX} ${height} ${nextZ}`);
        open.push([nextX, height, nextZ]);
      }
    }
  }
  return reached;
}

describe("the village", () => {
  it.each(TEAMS)("has a place on the ground for everyone in team %d to start", (team) => {
    const { places } = villageSpawns(world, team);
    expect(new Set(places.map((place) => place.join(" "))).size).toBe(MAX_PLAYERS / TEAMS.length);
    for (const place of places) {
      let state = standingAt(place);
      for (let tick = 0; tick < 30; tick += 1) {
        state = stepPlayer(world, state, still);
      }
      expect(state).toMatchObject({ isGrounded: true, feet: place });
    }
  });

  it.each(TEAMS)("can be reached from every start of team %d", (team) => {
    const reached = reachablePlaces();
    // Whoever stands across an edge is held up by the higher block.
    const sides = [-PLAYER_HALF_WIDTH, PLAYER_HALF_WIDTH];
    const cutOff = villageSpawns(world, team).places.filter(([x, y, z]) => {
      const columns = sides.flatMap((alongX) => sides.map((alongZ) => [x + alongX, z + alongZ] as const));
      return !columns.some(([columnX, columnZ]) =>
        reached.has(`${Math.floor(columnX * 2)} ${y * 2} ${Math.floor(columnZ * 2)}`),
      );
    });
    expect(cutOff).toEqual([]);
  });

  it.each(TEAMS)("puts nobody of team %d in front of a wall", (team) => {
    const { places, yaw } = villageSpawns(world, team);
    for (const place of places) {
      let state = standingAt(place);
      for (let tick = 0; tick < 60 * 2; tick += 1) {
        state = stepPlayer(world, state, { ...forward, yaw });
      }
      expect(Math.abs(state.feet[0] - place[0])).toBeGreaterThan(3);
    }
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
