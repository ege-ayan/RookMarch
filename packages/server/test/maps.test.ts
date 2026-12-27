import { MapId } from "@rookmarch/shared/maps/game-map";
import { BATTLE_MAP_IDS, MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage, gunSites, type Stage, spawnSites, tankSites, teamsOf } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { STANDING } from "@rookmarch/shared/movement/player";
import { CHUNK_COUNT, chunkPlaceOf } from "@rookmarch/shared/world/dimensions";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import { ZONE_LETTERS, ZONE_METRES } from "@rookmarch/shared/zones";
import { beforeAll, describe, expect, it } from "vitest";

import { DriveGrid } from "#/bots/drive-grid.ts";
import type { Ground } from "#/bots/ground.ts";
import { Search, UNREACHABLE } from "#/bots/search.ts";
import { cellOf, WalkGrid } from "#/bots/walk-grid.ts";

/** Everybody of a team can start at once. */
const TEAM = 12;
/** Mixed chunks take 32 KB each, and a room has room for so many. */
const MOST_MIXED_CHUNKS = 900;

function waysFrom(grid: Ground, [x, , z]: Position): Uint16Array {
  const search = new Search(grid, cellOf([x, 0, z]));
  search.advance(Number.POSITIVE_INFINITY);
  return search.distances;
}

function eyesOver([x, y, z]: Position): Position {
  return [x, y + STANDING.eyes, z];
}

/** For everyone at once. Crossroads is too small to hide one team from the other. */
const LARGE_MAPS = BATTLE_MAP_IDS.filter((id) => id !== MapId.crossroads);

function named(ids: readonly MapId[]): [name: string, id: MapId][] {
  return ids.map((id) => [mapOf(id).name, id]);
}

describe.each(named(BATTLE_MAP_IDS))("%s", (_, id) => {
  let stage: Stage;
  let grid: WalkGrid;

  beforeAll(() => {
    stage = buildStage(mapOf(id));
    grid = WalkGrid.over(stage.world);
  });

  it("has a way from every start to every place worth holding and to every gun", () => {
    const places = [...stage.map.hotspots, ...gunSites(stage).map(({ place: [x, , z] }) => [x, z] as const)];
    for (const team of teamsOf(stage.map)) {
      const sites = spawnSites(stage, team);
      expect(sites.length).toBeGreaterThanOrEqual(TEAM);
      const [first] = sites;
      const distances = waysFrom(grid, first?.feet ?? [0, 0, 0]);
      const cutOff = [...sites.map(({ feet: [x, , z] }) => [x, z] as const), ...places].filter(
        ([x, z]) => distances[cellOf([x, 0, z])] === UNREACHABLE,
      );
      expect(cutOff).toEqual([]);
    }
  });

  it("lets every tank drive to every post", () => {
    const roads = DriveGrid.over(stage.world);
    for (const { place } of tankSites(stage)) {
      const distances = waysFrom(roads, place);
      const cutOff = stage.map.tankPosts.filter(([x, z]) => {
        const post = cellOf([x, 0, z]);
        return distances[post] === UNREACHABLE || roads.costOf(post, post) === 0;
      });
      expect(cutOff).toEqual([]);
    }
  });
});

it.each(named(MAP_IDS))("%s fits into a room's memory", (_, id) => {
  const { world } = buildStage(mapOf(id));
  const mixed = Array.from({ length: CHUNK_COUNT }, (_chunk, chunk) => chunkPlaceOf(chunk)).filter(
    (place) => world.uniformMaterial(...place) === null,
  );
  expect(mixed.length).toBeLessThanOrEqual(MOST_MIXED_CHUNKS);
});

describe.each(named(LARGE_MAPS))("%s, as a large map,", (_, id) => {
  let stage: Stage;

  beforeAll(() => {
    stage = buildStage(mapOf(id));
  });

  it("has three zones among these places, as far apart as makes a match", () => {
    const { hotspots, zones } = stage.map;
    expect(zones).toHaveLength(ZONE_LETTERS.length);
    for (const zone of zones) {
      expect(hotspots).toContainEqual(zone);
      const others = zones.filter((other) => other !== zone);
      expect(Math.min(...others.map(([x, z]) => Math.hypot(x - zone[0], z - zone[1])))).toBeGreaterThan(
        ZONE_METRES.across * 2,
      );
    }
  });

  it("is as far to its middle for one team as for the other", () => {
    const [middle] = stage.map.hotspots;
    const distances = waysFrom(WalkGrid.over(stage.world), [middle?.[0] ?? 0, 0, middle?.[1] ?? 0]);
    const [west = 0, east = 0] = teamsOf(stage.map).map((team) =>
      Math.min(...spawnSites(stage, team).map(({ feet }) => distances[cellOf(feet)] ?? UNREACHABLE)),
    );
    expect(Math.max(west, east) / Math.min(west, east)).toBeLessThan(1.15);
  });

  it("lets nobody see from one team's start to the other's", () => {
    const [west = [], east = []] = teamsOf(stage.map).map((team) => spawnSites(stage, team));
    const seen = west.flatMap((one) =>
      east.filter((other) => firstBlock(stage.world, eyesOver(one.feet), eyesOver(other.feet)) === null),
    );
    expect(seen).toEqual([]);
  });
});
