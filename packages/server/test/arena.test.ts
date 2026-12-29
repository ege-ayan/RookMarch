import { gunzipSync } from "node:zlib";

import { VILLAGE } from "@rookmarch/shared/testing/village";
import { CHUNK_COUNT } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import { describe, expect, it } from "vitest";

import { goalsOnFoot } from "#/bots/goals.ts";
import { Search } from "#/bots/search.ts";
import { CELL_COUNT, cellOf } from "#/bots/walk-grid.ts";
import { Ways } from "#/bots/ways.ts";
import { openArena } from "#/cloudflare/arenas.ts";
import { Arena } from "#/match/arena.ts";

async function zipped(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const CHUNKS = Array.from({ length: CHUNK_COUNT }, (_, chunk) => chunk);
/** Every hundredth cell, as there are more than half a million. */
const CELLS = Array.from({ length: CELL_COUNT / 100 }, (_, index) => index * 100);

describe("a saved arena", async () => {
  const map = VILLAGE;
  const built = Arena.of(map);
  const loaded = openArena(map, await zipped(built.save()));

  it("has every block and every ladder of the one that was built", () => {
    const [before, after] = [built.open().world, loaded.open().world];
    expect(CHUNKS.filter((chunk) => before.checksum(chunk) !== after.checksum(chunk))).toEqual([]);
    expect(before.ladders.length).toBeGreaterThan(0);
    expect(after.ladders).toEqual(before.ladders);
  });

  it("knows the same ways", () => {
    for (const grid of ["walkGrid", "driveGrid"] as const) {
      const ways = (arena: Arena): unknown[] =>
        CELLS.map((cell) => [arena[grid].placeOf(cell), arena[grid].waysFrom(cell)]);
      expect(ways(loaded)).toEqual(ways(built));
    }
  });

  it("has the ways to every goal that bots would have to search for", () => {
    const { walkGrid, driveGrid, savedWays } = loaded;
    const { tankPosts } = map;
    const { goals } = goalsOnFoot(loaded.open(), walkGrid);
    expect([savedWays.walking.length, savedWays.driving.length]).toEqual([goals.length, tankPosts.length]);
    for (const [grid, [x, z], ways] of [
      [walkGrid, goals.at(-1) ?? [0, 0], savedWays.walking.at(-1)],
      [driveGrid, tankPosts[0] ?? [0, 0], savedWays.driving[0]],
    ] as const) {
      const search = new Search(grid, cellOf([x, 0, z]));
      search.advance(Number.POSITIVE_INFINITY);
      const [found, opened] = [Ways.from(search.distances), Ways.load(gunzipSync(ways ?? new Uint8Array()))];
      expect(CELLS.some((cell) => found.leadsFrom(cell))).toBe(true);
      expect(CELLS.filter((cell) => found.distance(cell) !== opened.distance(cell))).toEqual([]);
    }
  });

  it("can be shot at and repaired", () => {
    const { world } = loaded.open();
    const ground = world.groundAt(500, 320);
    world.setBlock({ place: [500, ground - 1, 320], material: Material.air });
    expect(world.materialAt(500, ground - 1, 320)).toBe(Material.air);
    expect(loaded.open().world.materialAt(500, ground - 1, 320)).not.toBe(Material.air);
    world.repair();
    expect(world.materialAt(500, ground - 1, 320)).not.toBe(Material.air);
  });
});
