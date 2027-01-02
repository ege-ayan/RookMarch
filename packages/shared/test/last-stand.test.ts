import { describe, expect, it } from "vitest";

import { BEARINGS, Bearing, bearingOf, wayTowards } from "#/last-stand/bearing.ts";
import { decided, drawChoices, WAIT_FOR_DAWN } from "#/last-stand/choices.ts";
import { Condition } from "#/last-stand/conditions.ts";
import { DEVICE_KINDS, DEVICE_PRICES, DeviceKind, deviceInReach, partsBackFrom } from "#/last-stand/devices.ts";
import { Fate } from "#/last-stand/fate.ts";
import { drawFinds, FINDS, Find, hasFind, listFinds, NO_FINDS, withFind } from "#/last-stand/finds.ts";
import { Hindrance, hindranceAt, isInArmsReach, MOST_DEVICES, placeAhead } from "#/last-stand/placing.ts";
import {
  atLastStand,
  groundsOf,
  isAtPosition,
  metresBetween,
  positionOn,
  positionsOn,
  STAND_MAP_IDS,
  waysFrom,
} from "#/last-stand/positions.ts";
import {
  crowdOf,
  drawPush,
  greatOnesOf,
  isLastOfNight,
  nightOf,
  PUSHES_PER_NIGHT,
  RushKind,
  strengthOf,
} from "#/last-stand/pushes.ts";
import { StandPhase, type StandState } from "#/last-stand/stand-state.ts";
import { MapId } from "#/maps/game-map.ts";
import { mapOf } from "#/maps/maps.ts";
import { buildStage, spawnSites, supplySites, teamsOf } from "#/maps/stage.ts";
import type { Position } from "#/movement/collision.ts";
import { asSentAngle, asSentPlace } from "#/protocol/quantities.ts";
import { decodeServerMessage, encodeStand, ServerMessageType } from "#/protocol/server-message.ts";
import { STAND_PLAYERS, TICKS_PER_SECOND } from "#/rules.ts";
import { Material } from "#/world/material.ts";
import { VoxelWorld } from "#/world/voxel-world.ts";

/** The same numbers in every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

const PUSHES = Array.from({ length: 12 }, (_, index) => drawPush(index + 1, Condition.none, seeded(index + 1)));

describe("the pushes of a last stand", () => {
  it("get harder from one to the next, for as long as people hold out", () => {
    for (const [index, push] of PUSHES.slice(1).entries()) {
      const before = PUSHES[index];
      expect(push.health).toBeGreaterThan(before?.health ?? 0);
      expect(push.blow).toBeGreaterThanOrEqual(before?.blow ?? 0);
    }
  });

  it("bring different rushes that leave time to breathe between them", () => {
    for (const { rushes, ticks } of PUSHES) {
      expect(new Set(rushes.map(({ kind }) => kind)).size).toBe(rushes.length);
      const ends = [...rushes.slice(1).map(({ at }) => at), ticks];
      for (const [index, { at: begin }] of rushes.entries()) {
        expect((ends[index] ?? 0) - begin).toBeGreaterThanOrEqual(20 * TICKS_PER_SECOND);
      }
    }
  });

  it("begin gently, and end each night with everybody", () => {
    expect(PUSHES[0]?.rushes[0]?.kind).toBe(RushKind.walkers);
    for (const [index, { rushes }] of PUSHES.entries()) {
      expect(rushes.at(-1)?.kind === RushKind.everybody).toBe(isLastOfNight(index + 1));
      expect(rushes.some(({ kind }) => kind === RushKind.pursuit)).toBe(false);
    }
  });

  it("are not the same every time", () => {
    const drawn = Array.from({ length: 20 }, (_, seed) => {
      return drawPush(4, Condition.none, seeded(seed + 1))
        .rushes.map(({ kind }) => kind)
        .join();
    });
    expect(new Set(drawn).size).toBeGreaterThan(5);
  });

  it("are harder in some conditions", () => {
    const oxenIn = (condition: Condition): number => {
      return drawPush(2, condition, seeded(3)).rushes.reduce((sum, { oxen }) => sum + oxen, 0);
    };
    expect(oxenIn(Condition.herd)).toBe(oxenIn(Condition.none) + 3);
  });

  it("belong to nights that are counted from the first", () => {
    expect([1, PUSHES_PER_NIGHT, PUSHES_PER_NIGHT + 1].map(nightOf)).toEqual([1, 1, 2]);
  });

  it("bring as many as there are people for", () => {
    expect(crowdOf({ crowd: 1 }, 1)).toBe(15);
    expect(crowdOf({ crowd: 1 }, 4)).toBe(43);
    expect(crowdOf({ crowd: 1 }, STAND_PLAYERS)).toBe(100);
  });

  it("are weaker against somebody alone, and stronger against a crowd", () => {
    const strengths = [1, 4, STAND_PLAYERS, STAND_PLAYERS + 5].map((people) => {
      return strengthOf({ health: 100, blow: 16 }, people);
    });
    expect(strengths.map(({ health }) => Math.round(health))).toEqual([85, 100, 130, 130]);
    expect(strengths.map(({ blow }) => Math.round(blow))).toEqual([12, 15, 20, 20]);
    expect([1, 4, STAND_PLAYERS].map((people) => greatOnesOf(4, people))).toEqual([2, 4, 8]);
    expect([greatOnesOf(0, STAND_PLAYERS), greatOnesOf(1, 1)]).toEqual([0, 1]);
  });
});

describe("the choice at a crossroads", () => {
  const map = MapId.mortain;

  it("is between two roads to other positions, and to wait for the sun after the last push of a night", () => {
    for (let seed = 1; seed < 30; seed += 1) {
      const here = seed % positionsOn(map).length;
      const choices = drawChoices({ map, push: 1, past: [here] }, seeded(seed));
      const goals = choices.map(({ goal }) => goal);
      expect(new Set(goals).size).toBe(2);
      expect(goals).not.toContain(here);
      expect(goals).not.toContain(null);
      expect(choices[0]?.condition).not.toBe(choices[1]?.condition);
      const last = drawChoices({ map, push: PUSHES_PER_NIGHT, past: [here] }, seeded(seed));
      expect(last).toHaveLength(3);
      expect(last.at(-1)).toEqual(WAIT_FOR_DAWN);
    }
  });

  it("does not lead right back if there is another way", () => {
    const [back = 0] = waysFrom(map, 0);
    for (let seed = 1; seed < 30; seed += 1) {
      const goals = drawChoices({ map, push: 2, past: [back, 0] }, seeded(seed)).map(({ goal }) => goal);
      expect(goals).not.toContain(back);
    }
  });

  it("goes by what most people want, but ends the night only for more than half of them", () => {
    const road = (goal: number): typeof WAIT_FOR_DAWN => ({ goal, condition: Condition.none, boxes: 0 });
    const choices = [road(1), road(2), WAIT_FOR_DAWN];
    expect(decided(choices, [0, 1, 1], seeded(1))).toBe(1);
    expect(decided(choices, [2], seeded(1))).toBe(2);
    expect(decided(choices, [2, 2, 1], seeded(1))).toBe(2);
    expect(decided(choices, [2, 1], seeded(1))).toBe(1);
    expect(decided(choices, [], seeded(1))).toBeLessThan(2);
  });
});

describe("the finds", () => {
  const all = FINDS.reduce<number>(withFind, NO_FINDS);

  it("are three new ones each time, until somebody has nearly all of them", () => {
    const held = withFind(withFind(NO_FINDS, Find.vest), Find.boots);
    for (let seed = 1; seed < 30; seed += 1) {
      const offer = listFinds(drawFinds(held, 4, seeded(seed)));
      expect(offer).toHaveLength(3);
      expect(offer.some((find) => hasFind(held, find))).toBe(false);
    }
    expect(listFinds(drawFinds(all & ~1, 4, seeded(1)))).toEqual([Find.vest]);
    expect(drawFinds(all, 4, seeded(1))).toBe(NO_FINDS);
  });

  it("are of use to somebody alone", () => {
    const held = all & ~(1 << Find.bandages);
    expect(drawFinds(held, 1, seeded(1))).toBe(NO_FINDS);
    expect(listFinds(drawFinds(held, 2, seeded(1)))).toEqual([Find.bandages]);
  });
});

describe.each(STAND_MAP_IDS)("the positions on map %i", (id) => {
  const stage = atLastStand(buildStage(mapOf(id)));

  it("always leave a choice of where to go", () => {
    for (const number of positionsOn(id).keys()) {
      // One of them may be where people have just come from.
      expect(waysFrom(id, number).length).toBeGreaterThanOrEqual(3);
      expect(waysFrom(id, number)).not.toContain(number);
    }
  });

  it("lie so far apart that nobody is at two of them", () => {
    for (const one of positionsOn(id)) {
      for (const other of positionsOn(id).filter((any) => any !== one)) {
        expect(metresBetween(one.at, other.at)).toBeGreaterThan(one.metres + other.metres);
      }
    }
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

  it("have room for everybody, on their own ground", () => {
    const [west, east] = stage.map.sides;
    for (const position of positionsOn(id)) {
      const spawns = [position.start];
      const sides = [
        { ...west, spawns },
        { ...east, spawns },
      ] as const;
      const sites = spawnSites({ ...stage, map: { ...stage.map, sides } }, west.team);
      expect(sites).toHaveLength(STAND_PLAYERS);
      const heights = sites.map(({ feet }) => feet[1]);
      expect(Math.max(...heights) - Math.min(...heights), position.name).toBeLessThanOrEqual(1.5);
      expect(sites.every(({ feet }) => isAtPosition(position, feet))).toBe(true);
    }
  });

  it("have ammunition, but no vehicles", () => {
    for (const one of positionsOn(id)) {
      expect(supplySites(stage).some((place) => isAtPosition(one, place))).toBe(true);
    }
    expect([...stage.map.tanks, ...stage.map.planes, ...stage.map.cars, ...stage.map.guns]).toEqual([]);
  });

  it("lie within the world with all their surroundings", () => {
    const { x, z, width, depth } = groundsOf(positionsOn(id));
    expect(Math.min(x, z)).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(1024);
    expect(z + depth).toBeLessThanOrEqual(640);
  });
});

it("knows no position where there is none", () => {
  expect(() => positionsOn(MapId.berlin)).toThrow(RangeError);
  expect(() => positionOn(MapId.mortain, 99)).toThrow(RangeError);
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
      const back = partsBackFrom({ kind, condition: 1 }, NO_FINDS);
      expect(back).toBeGreaterThan(0);
      expect(back).toBeLessThanOrEqual(DEVICE_PRICES[kind]);
      expect(partsBackFrom({ kind, condition: 0.1 }, NO_FINDS)).toBe(0);
      const toolbox = withFind(NO_FINDS, Find.toolbox);
      expect(partsBackFrom({ kind, condition: 1 }, toolbox)).toBe(DEVICE_PRICES[kind]);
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
      position: 1,
      condition: Condition.fog,
      push: 2,
      held: 1,
      parts: 7,
      endsAt: 70_000,
      overrun: 0.2,
      rush: RushKind.radio,
      rushes: 2,
      rushAt: 68_000,
    },
    bearings: [Bearing.north, Bearing.southEast, Bearing.northWest],
    drop: null,
    choices: [{ goal: 3, condition: Condition.herd, boxes: 6 }, WAIT_FOR_DAWN],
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
      {
        playerId: 4,
        fate: Fate.down,
        until: 71_000,
        revival: 0.4,
        hasHope: true,
        vote: null,
        finds: 0b11_0000_0101,
        offer: 0,
      },
      { playerId: 9, fate: Fate.up, until: 0, revival: 0, hasHope: false, vote: 1, finds: 0, offer: 0b10_0100_0010 },
    ],
  };
  const drop = { place: asSentPlace([520, 24, 300]), landsAt: 69_000 };
  const afterManyNights = { ...state, push: 301, held: 300 };
  for (const sent of [state, { ...state, drop }, afterManyNights]) {
    expect(decodeServerMessage(encodeStand(sent))).toEqual({ type: ServerMessageType.stand, ...sent });
  }
});

/** Level at 5 m. */
function worldWithFloor(): VoxelWorld {
  const world = new VoxelWorld(() => 10);
  world.fill({ from: [0, 0, 0], to: [200, 10, 200] }, Material.soil);
  return world;
}
