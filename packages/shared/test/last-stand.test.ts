import { describe, expect, it } from "vitest";

import { BEARINGS, Bearing, bearingOf, wayTowards } from "#/last-stand/bearing.ts";
import { DEVICE_KINDS, DEVICE_TRAITS, DeviceKind, partsBackFrom, spotInReach } from "#/last-stand/devices.ts";
import {
  atLastStand,
  groundsOf,
  isAtPosition,
  positionOn,
  routeOn,
  STAND_MAP_IDS,
  spotsOn,
} from "#/last-stand/positions.ts";
import { crowdOf, LAST_PUSH, NIGHT_TICKS, pushAt } from "#/last-stand/pushes.ts";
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
      expect(push.ticks).toBeGreaterThan(before?.ticks ?? 0);
      expect(push.health).toBeGreaterThanOrEqual(before?.health ?? 0);
    }
  });

  it("grow from rush to rush", () => {
    for (const { rushes } of PUSHES) {
      const crowds = rushes.map(({ crowd }) => crowd);
      expect(crowds).toEqual(crowds.toSorted((one, other) => one - other));
    }
  });

  it("have rushes with names of their own that leave time to breathe between them", () => {
    const names = PUSHES.flatMap(({ rushes }) => rushes.map(({ name }) => name));
    expect(new Set(names).size).toBe(names.length);
    for (const { rushes, ticks } of PUSHES) {
      const ends = [...rushes.slice(1).map(({ at }) => at), ticks];
      for (const [index, { at: begin }] of rushes.entries()) {
        expect((ends[index] ?? 0) - begin).toBeGreaterThanOrEqual(20 * TICKS_PER_SECOND);
      }
    }
  });

  it("bring as many as there are people for", () => {
    expect(crowdOf({ crowd: 1 }, 1)).toBe(15);
    expect(crowdOf({ crowd: 1 }, 4)).toBe(43);
    expect(crowdOf({ crowd: 1 }, STAND_PLAYERS)).toBe(100);
  });

  it("are over after about five minutes", () => {
    expect(NIGHT_TICKS / TICKS_PER_SECOND / 60).toBeCloseTo(5, 0);
  });
});

describe.each(STAND_MAP_IDS)("the positions on map %i", (id) => {
  const position = positionOn(id, 0);
  const stage = atLastStand(buildStage(mapOf(id)));

  it("are as many as there are pushes, each with spots to build on", () => {
    expect(routeOn(id)).toHaveLength(LAST_PUSH);
    for (const [leg, { at, metres }] of routeOn(id).entries()) {
      const own = spotsOn(id).filter((spot) => spot.leg === leg);
      expect(own).toHaveLength(8);
      expect(own.every((spot) => Math.hypot(spot.at[0] - at[0], spot.at[1] - at[1]) < metres)).toBe(true);
    }
  });

  it("have room for everybody at the first one, on its own ground", () => {
    const [team] = teamsOf(stage.map);
    const sites = spawnSites(stage, team);
    expect(sites).toHaveLength(STAND_PLAYERS);
    const heights = sites.map(({ feet }) => feet[1]);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1);
    expect(sites.every(({ feet }) => isAtPosition(position, feet))).toBe(true);
  });

  it("have ammunition, but no vehicles", () => {
    for (const one of routeOn(id)) {
      expect(supplySites(stage).some((place) => isAtPosition(one, place))).toBe(true);
    }
    expect([...stage.map.tanks, ...stage.map.planes, ...stage.map.cars, ...stage.map.guns]).toEqual([]);
  });

  it("lie within the world with all their surroundings", () => {
    const { x, z, width, depth } = groundsOf(routeOn(id));
    expect(Math.min(x, z)).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(1024);
    expect(z + depth).toBeLessThanOrEqual(640);
  });
});

it("knows no position where there is none", () => {
  expect(() => routeOn(MapId.hotelMorgenruh)).toThrow(RangeError);
  expect(() => positionOn(MapId.mortain, LAST_PUSH)).toThrow(RangeError);
});

it("counts the sides of the world clockwise from the north", () => {
  expect(wayTowards(Bearing.north)[1]).toBeCloseTo(-1);
  expect(wayTowards(Bearing.east)[0]).toBeCloseTo(1);
  expect(wayTowards(Bearing.southWest)[0]).toBeLessThan(0);
  expect(wayTowards(Bearing.southWest)[1]).toBeGreaterThan(0);
});

it("knows on which side something lies", () => {
  for (const bearing of BEARINGS) {
    const [x, z] = wayTowards(bearing, 0.3);
    expect(bearingOf(x * 20, z * 20)).toBe(bearing);
  }
});

describe("what people set up", () => {
  it("gives back about half of its parts, and less of them once it is worn", () => {
    for (const kind of DEVICE_KINDS) {
      const back = partsBackFrom({ kind, condition: 1 });
      expect(back).toBeGreaterThan(0);
      expect(back).toBeLessThanOrEqual(DEVICE_TRAITS[kind].price);
      expect(partsBackFrom({ kind, condition: 0.1 })).toBe(0);
    }
  });

  it("is worked on at the nearest spot within reach", () => {
    const spots = [{ at: [10, 10] }, { at: [12, 10] }] as const;
    expect(spotInReach(spots, [11.5, 0, 10])).toBe(1);
    expect(spotInReach(spots, [20, 0, 10])).toBeNull();
  });
});

it("arrives as it was sent", () => {
  const state: StandState = {
    ...{
      phase: StandPhase.push,
      leg: 1,
      push: 2,
      parts: 7,
      endsAt: 70_000,
      dawnAt: 90_000,
      overrun: 0.2,
      rushes: 2,
      rushAt: 68_000,
    },
    bearings: [Bearing.north, Bearing.southEast, Bearing.northWest],
    drop: null,
    caches: [asSentPlace([540, 24, 290]), asSentPlace([600, 40, 220])],
    devices: [{ spot: 11, kind: DeviceKind.bell, place: asSentPlace([629, 40, 196]), condition: 0.8, readyAt: 72_000 }],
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
