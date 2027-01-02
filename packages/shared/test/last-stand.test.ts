import { describe, expect, it } from "vitest";

import { BEARINGS, Bearing, bearingOf, wayTowards } from "#/last-stand/bearing.ts";
import { DEVICE_KINDS, DEVICE_PRICES, DeviceKind, deviceInReach, partsBackFrom } from "#/last-stand/devices.ts";
import { Hindrance, hindranceAt, isInArmsReach, MOST_DEVICES, placeAhead } from "#/last-stand/placing.ts";
import { atLastStand, groundsOf, isAtPosition, positionOn, routeOn, STAND_MAP_IDS } from "#/last-stand/positions.ts";
import { crowdOf, LAST_PUSH, NIGHT_TICKS, pushAt } from "#/last-stand/pushes.ts";
import { StandPhase, type StandState } from "#/last-stand/stand-state.ts";
import { MapId } from "#/maps/game-map.ts";
import { mapOf } from "#/maps/maps.ts";
import { buildStage, spawnSites, supplySites, teamsOf } from "#/maps/stage.ts";
import type { Position } from "#/movement/collision.ts";
import { Fate } from "#/night/night-state.ts";
import { asSentAngle, asSentPlace } from "#/protocol/quantities.ts";
import { decodeServerMessage, encodeStand, ServerMessageType } from "#/protocol/server-message.ts";
import { STAND_PLAYERS, TICKS_PER_SECOND } from "#/rules.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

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

  it("are as many as there are pushes", () => {
    expect(routeOn(id)).toHaveLength(LAST_PUSH);
  });

  it("let people set something up wherever they look", () => {
    const [team] = teamsOf(stage.map);
    const feet = spawnSites(stage, team)[0]?.feet ?? [0, 0, 0];
    const eyes: Position = [feet[0], feet[1] + 1.6, feet[2]];
    const near = placeAhead(stage.world, { feet, eyes, yaw: 0, pitch: -0.7 });
    expect(near?.[2]).toBeCloseTo(feet[2] - 1.6 / Math.tan(0.7), 1);
    const far = placeAhead(stage.world, { feet, eyes, yaw: 0, pitch: 0.3 });
    expect(far?.[2]).toBeCloseTo(feet[2] - 5, 1);
    for (const place of [near, far]) {
      expect(hindranceAt(stage.world, [], place)).toBeNull();
      expect(isInArmsReach(feet, place ?? [0, 0, 0])).toBe(true);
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
      expect(back).toBeLessThanOrEqual(DEVICE_PRICES[kind]);
      expect(partsBackFrom({ kind, condition: 0.1 })).toBe(0);
    }
  });

  it("is worked on by whoever is near, and not from another floor", () => {
    const devices = [{ place: [10, 0, 10] }, { place: [12, 0, 10] }] as const;
    expect(deviceInReach(devices, [11.5, 0, 10])).toBe(devices[1]);
    expect(deviceInReach(devices, [20, 0, 10])).toBeNull();
    expect(deviceInReach(devices, [10, 4, 10])).toBeNull();
  });

  it("needs a floor, and room between one and the next", () => {
    const world = worldWithFloor();
    const place = [20, 5, 20] as const;
    expect(hindranceAt(world, [], place)).toBeNull();
    expect(hindranceAt(world, [], [20, 12, 20])).toBe(Hindrance.noRoom);
    expect(hindranceAt(world, [], null)).toBe(Hindrance.noRoom);
    expect(hindranceAt(world, [{ place: [20.5, 5, 20] }], place)).toBe(Hindrance.crowded);
    const many = Array.from({ length: MOST_DEVICES }, (_, index) => ({ place: [40 + index * 2, 5, 40] as const }));
    expect(hindranceAt(world, many, place)).toBe(Hindrance.tooMany);
  });

  it("stands this side of a wall that is in the way", () => {
    const world = worldWithFloor();
    world.fill({ from: [30, 10, 34], to: [50, 16, 35] }, Material.brick);
    const place = placeAhead(world, { feet: [20, 5, 20], eyes: [20, 6.6, 20], yaw: 0, pitch: 0 });
    expect(place?.[2]).toBeCloseTo(17.9, 1);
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
    devices: [
      {
        id: 11,
        kind: DeviceKind.bell,
        place: asSentPlace([629, 40, 196]),
        yaw: asSentAngle(-1.5),
        condition: 0.8,
        readyAt: 72_000,
      },
    ],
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

/** Level at 5 m. */
function worldWithFloor(): VoxelWorld {
  const world = new VoxelWorld(() => 10);
  world.fill({ from: [0, 0, 0], to: [200, 10, 200] }, Material.soil);
  return world;
}
