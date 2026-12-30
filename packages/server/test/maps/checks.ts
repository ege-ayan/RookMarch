import type { GameMap } from "@rookmarch/shared/maps/game-map";
import {
  bareStage,
  buildStage,
  carSites,
  gunSites,
  type Stage,
  spawnSites,
  strongholdSites,
  supplySites,
  tankSites,
  teamsOf,
} from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { STANDING } from "@rookmarch/shared/movement/player";
import { CHUNK_COUNT } from "@rookmarch/shared/world/dimensions";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import { ZONE_LETTERS, ZONE_METRES } from "@rookmarch/shared/zones";
import { beforeAll, expect, it } from "vitest";

import { DriveGrid } from "#/bots/drive-grid.ts";
import type { Ground } from "#/bots/ground.ts";
import { Search, UNREACHABLE } from "#/bots/search.ts";
import { cellOf, WalkGrid } from "#/bots/walk-grid.ts";
import { Spawns } from "#/match/spawns.ts";

/** Everybody of a team can start at once. */
const TEAM = 12;
/** All rooms of a machine share 128 MB, and a map as long as it is the same one. */
const MOST_BYTES = 32_000_000;
/** On a busy computer. */
const BUILDING_MILLISECONDS = 40_000;

function waysFrom(grid: Ground, [x, , z]: Position): Uint16Array {
  const search = new Search(grid, cellOf([x, 0, z]));
  search.advance(Number.POSITIVE_INFINITY);
  return search.distances;
}

function eyesOver([x, y, z]: Position): Position {
  return [x, y + STANDING.eyes, z];
}

/** A map with the ways on it, once it stands. */
type Field = { stage: Stage; grid: WalkGrid };

function built(map: GameMap): () => Field {
  let field: Field | null = null;
  beforeAll(() => {
    const stage = buildStage(map);
    field = { stage, grid: WalkGrid.over(stage.world) };
  }, BUILDING_MILLISECONDS);
  return () => {
    if (field === null) {
      throw new Error("The map has not been built yet.");
    }
    return field;
  };
}

/** What must hold of a map for the night alone, too. */
export function checkMemory(map: GameMap): void {
  it("fits into a room's memory", () => {
    const { world } = buildStage(map);
    world.pack();
    expect(world.bytes).toBeLessThanOrEqual(MOST_BYTES);
  });

  // A server loads what the players' computers build. Where the two differ, nobody can walk without being put back.
  it("comes out of a file as it was built", () => {
    const stage = buildStage(map);
    const { world } = bareStage(map);
    world.load(stage.world.save());
    const chunks = Array.from({ length: CHUNK_COUNT }, (_, chunk) => chunk);
    expect(chunks.filter((chunk) => world.checksum(chunk) !== stage.world.checksum(chunk))).toEqual([]);
  });
}

/** What must hold of a map on which two teams meet. */
export function checkBattlefield(map: GameMap): () => Field {
  const fieldOf = built(map);

  it("has a way from every start to every place worth going to", () => {
    const { stage, grid } = fieldOf();
    const things = [...gunSites(stage), ...carSites(stage)].map(({ place }) => place);
    const grounds = [...things, ...strongholdSites(stage), ...supplySites(stage)];
    const places = [...stage.map.hotspots, ...grounds.map(([x, , z]) => [x, z] as const)];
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
    const { stage } = fieldOf();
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

  return fieldOf;
}

/** What must hold of a map for everyone at once, too. The village of the tests is too small to hide one team from the other. */
export function checkLargeBattlefield(map: GameMap): void {
  const fieldOf = checkBattlefield(map);

  it("has three zones among these places, as far apart as makes a match", () => {
    const { stage } = fieldOf();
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

  it("lets people come in around every flag, with a way to it from there", () => {
    const { stage, grid } = fieldOf();
    const spawns = new Spawns(stage);
    for (const flag of [...stage.map.zones, ...stage.map.strongholds.map(({ at }) => at)]) {
      const places = spawns.placesAround(flag);
      expect(places.length).toBeGreaterThanOrEqual(TEAM);
      const distances = waysFrom(grid, [flag[0], 0, flag[1]]);
      expect(places.filter((place) => distances[cellOf(place)] === UNREACHABLE)).toEqual([]);
    }
  });

  it("is as far to its middle for one team as for the other", () => {
    const { stage, grid } = fieldOf();
    const [middle] = stage.map.hotspots;
    const distances = waysFrom(grid, [middle?.[0] ?? 0, 0, middle?.[1] ?? 0]);
    const [west = 0, east = 0] = teamsOf(stage.map).map((team) =>
      Math.min(...spawnSites(stage, team).map(({ feet }) => distances[cellOf(feet)] ?? UNREACHABLE)),
    );
    expect(Math.max(west, east) / Math.min(west, east)).toBeLessThan(1.15);
  });

  it("lets nobody see from one team's start to the other's", () => {
    const { stage } = fieldOf();
    const [west = [], east = []] = teamsOf(stage.map).map((team) => spawnSites(stage, team));
    const seen = west.flatMap((one) =>
      east.filter((other) => firstBlock(stage.world, eyesOver(one.feet), eyesOver(other.feet)) === null),
    );
    expect(seen).toEqual([]);
  });
}
