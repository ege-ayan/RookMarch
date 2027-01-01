import { describe, expect, it } from "vitest";

import { Bearing, wayTowards } from "#/last-stand/bearing.ts";
import { atLastStand, groundsOf, isAtPosition, positionOn, STAND_MAP_IDS } from "#/last-stand/positions.ts";
import { crowdOf, dropOf, LAST_PUSH, NIGHT_TICKS, pushAt, STAND_TICKS } from "#/last-stand/pushes.ts";
import { StandPhase, type StandState } from "#/last-stand/stand-state.ts";
import { MapId } from "#/maps/game-map.ts";
import { mapOf } from "#/maps/maps.ts";
import { buildStage, spawnSites, supplySites, teamsOf } from "#/maps/stage.ts";
import { Fate } from "#/night/night-state.ts";
import { asSentPlace } from "#/protocol/quantities.ts";
import { decodeServerMessage, encodeStand, ServerMessageType } from "#/protocol/server-message.ts";
import { STAND_PLAYERS, TICKS_PER_SECOND } from "#/rules.ts";

const PUSHES = Array.from({ length: LAST_PUSH }, (_, index) => pushAt(index + 1));

describe("the pushes of a last stand", () => {
  it("get harder from one to the next", () => {
    for (const [index, push] of PUSHES.slice(1).entries()) {
      const before = PUSHES[index];
      expect(push.crowd).toBeGreaterThan(before?.crowd ?? 0);
      expect(push.health).toBeGreaterThanOrEqual(before?.health ?? 0);
      expect(push.sides).toBeGreaterThanOrEqual(before?.sides ?? 0);
    }
  });

  it("have names of their own, and rushes that leave time to breathe between them", () => {
    expect(new Set(PUSHES.map(({ name }) => name)).size).toBe(LAST_PUSH);
    for (const { rushes } of PUSHES) {
      const ends = [...rushes.slice(1), STAND_TICKS.push];
      for (const [index, begin] of rushes.entries()) {
        expect((ends[index] ?? 0) - begin).toBeGreaterThanOrEqual(20 * TICKS_PER_SECOND);
      }
    }
  });

  it("are followed by supplies, all but the last", () => {
    expect(PUSHES.map((_, index) => dropOf(index + 1) !== null)).toEqual([true, true, true, true, false]);
  });

  it("bring as many as there are people for", () => {
    expect(crowdOf({ crowd: 1 }, 1)).toBe(15);
    expect(crowdOf({ crowd: 1 }, 4)).toBe(43);
    expect(crowdOf({ crowd: 1 }, STAND_PLAYERS)).toBe(100);
  });

  it("are over after about ten minutes", () => {
    expect(NIGHT_TICKS / TICKS_PER_SECOND / 60).toBeCloseTo(10, 0);
  });
});

describe.each(STAND_MAP_IDS)("the position on map %i", (id) => {
  const position = positionOn(id);
  const stage = atLastStand(buildStage(mapOf(id)));

  it("has room for everybody, on its own ground", () => {
    const [team] = teamsOf(stage.map);
    const sites = spawnSites(stage, team);
    expect(sites).toHaveLength(STAND_PLAYERS);
    const heights = sites.map(({ feet }) => feet[1]);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1);
    expect(sites.every(({ feet }) => isAtPosition(position, feet))).toBe(true);
  });

  it("has ammunition, but no vehicles", () => {
    expect(supplySites(stage).some((place) => isAtPosition(position, place))).toBe(true);
    expect([...stage.map.tanks, ...stage.map.planes, ...stage.map.cars, ...stage.map.guns]).toEqual([]);
  });

  it("lies within the world with all its surroundings", () => {
    const { x, z, width, depth } = groundsOf(position);
    expect(Math.min(x, z)).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(1024);
    expect(z + depth).toBeLessThanOrEqual(640);
  });
});

it("knows no position where there is none", () => {
  expect(() => positionOn(MapId.hotelMorgenruh)).toThrow(RangeError);
});

it("counts the sides of the world clockwise from the north", () => {
  expect(wayTowards(Bearing.north)[1]).toBeCloseTo(-1);
  expect(wayTowards(Bearing.east)[0]).toBeCloseTo(1);
  expect(wayTowards(Bearing.southWest)[0]).toBeLessThan(0);
  expect(wayTowards(Bearing.southWest)[1]).toBeGreaterThan(0);
});

it("arrives as it was sent", () => {
  const state: StandState = {
    ...{ phase: StandPhase.push, push: 3, endsAt: 70_000, dawnAt: 90_000, overrun: 0.2, rushes: 2, rushAt: 68_000 },
    bearings: [Bearing.north, Bearing.southEast, Bearing.northWest],
    drop: null,
    defenders: [
      { playerId: 4, fate: Fate.down, until: 71_000, revival: 0.4, hasHope: true },
      { playerId: 9, fate: Fate.up, until: 0, revival: 0, hasHope: false },
    ],
  };
  const drop = { place: asSentPlace([520, 24, 300]), landsAt: 69_000 };
  for (const sent of [state, { ...state, drop }]) {
    expect(decodeServerMessage(encodeStand(sent))).toEqual({ type: ServerMessageType.stand, ...sent });
  }
});
