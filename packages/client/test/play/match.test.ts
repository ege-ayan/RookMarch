import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { freshSoldier, idle } from "@rookmarch/shared/combat/soldier";
import { Medal } from "@rookmarch/shared/honours";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ClientMessageType } from "@rookmarch/shared/protocol/client-message";
import { NO_VEHICLES, type VehiclePoses } from "@rookmarch/shared/protocol/poses";
import { OrderType, type PlanNews } from "@rookmarch/shared/protocol/room-messages";
import {
  encodeBeacon,
  encodeBlocks,
  encodeBurst,
  encodeChunkChanges,
  encodeChunkChecksum,
  encodeCrush,
  encodeDroppedWeapons,
  encodeFootball,
  encodeHit,
  encodeHurt,
  encodeKill,
  encodeMedals,
  encodeNextMap,
  encodePlan,
  encodePong,
  encodeRestart,
  encodeRoster,
  encodeShot,
  encodeSnapshot,
  encodeSpawn,
  encodeStandings,
  encodeStock,
  encodeStrike,
  encodeStrongholds,
  encodeWelcome,
  encodeWreck,
  encodeZones,
  HitPart,
  KillMeans,
} from "@rookmarch/shared/protocol/server-message";
import { Side, USUAL_LENGTH } from "@rookmarch/shared/room-plan";
import { Mode, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import type { Ride } from "@rookmarch/shared/vehicles/actor";
import { launchedPlane } from "@rookmarch/shared/vehicles/plane";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { Seat, VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { FREE_ZONE } from "@rookmarch/shared/zones";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Match, type MatchEvents } from "#/play/match.ts";

import { FakeServer } from "../fixtures/fake-server.ts";
import { person, shownPlane, shownTank } from "../fixtures/shown.ts";

const SELF = 1;
const FOE = 2;
const FEET: Position = [20, 5, 20];
const LOADOUTS = PRESETS[Trade.rifleman];
const LOADOUT = LOADOUTS[Team.allies];
const SOLDIER = freshSoldier(FEET, LOADOUT);
const STILL = idle({ yaw: 0, pitch: 0 }, { isCrouched: false });
const WALL = [60, 12, 60] as const;

const PLAN: PlanNews = {
  ...{ hostId: SELF, isPlaying: true, firstMap: MapId.berlin, firstHour: Hour.day, selfId: SELF, votedId: null },
  settings: {
    ...USUAL_LENGTH,
    ...{ mode: Mode.zones, map: MapId.berlin, hour: Hour.day, hasFriendlyFire: false, isOpen: true },
  },
  members: [{ id: SELF, side: Side.west, trade: Trade.rifleman, name: "Ege", difficulty: null, votes: 0 }],
};
const WELCOME = encodeWelcome({
  ...{ mode: Mode.zones, map: MapId.berlin, hour: Hour.day, playerId: SELF, tick: 0, team: Team.allies },
  ...{ loadout: LOADOUT, feet: FEET, yaw: 1 },
});
const ROSTER = encodeRoster([person(SELF, "Ege"), person(FOE, "Foe", { team: Team.axis })]);

/** What a player hears of the match at a tick. */
function snapshot(
  tick: number,
  change: { ride?: Ride; vehicles?: Partial<VehiclePoses>; health?: number } = {},
): Uint8Array<ArrayBuffer> {
  const { ride = null, vehicles = {}, health = 100 } = change;
  return encodeSnapshot({
    ...{ tick, lastCommand: 0, health, respawnTicks: 0, plates: 0, others: [], crates: [] },
    self: { soldier: { ...SOLDIER, isAlive: health > 0 }, ride },
    vehicles: { ...NO_VEHICLES, ...vehicles },
  });
}

function eventsOf() {
  return {
    ...{ roomChanged: vi.fn<MatchEvents["roomChanged"]>(), gathered: vi.fn<MatchEvents["gathered"]>() },
    mapEntered: vi.fn<MatchEvents["mapEntered"]>(async () => {
      await Promise.resolve();
    }),
    ...{ nextMapKnown: vi.fn<MatchEvents["nextMapKnown"]>(), spawned: vi.fn<MatchEvents["spawned"]>() },
    ...{ fired: vi.fn<MatchEvents["fired"]>(), hit: vi.fn<MatchEvents["hit"]>() },
    ...{ hurt: vi.fn<MatchEvents["hurt"]>(), killed: vi.fn<MatchEvents["killed"]>() },
    ...{ wrecked: vi.fn<MatchEvents["wrecked"]>(), burst: vi.fn<MatchEvents["burst"]>() },
    ...{ crushed: vi.fn<MatchEvents["crushed"]>(), restored: vi.fn<MatchEvents["restored"]>() },
    ...{ struck: vi.fn<MatchEvents["struck"]>(), honoured: vi.fn<MatchEvents["honoured"]>() },
    scored: vi.fn<MatchEvents["scored"]>(),
    ...{ built: vi.fn<MatchEvents["built"]>(), chunksReplaced: vi.fn<MatchEvents["chunksReplaced"]>() },
    standingsChanged: vi.fn<MatchEvents["standingsChanged"]>(),
    standChanged: vi.fn<MatchEvents["standChanged"]>(),
    zonesChanged: vi.fn<MatchEvents["zonesChanged"]>(),
    strongholdsChanged: vi.fn<MatchEvents["strongholdsChanged"]>(),
    ...{ pointedOut: vi.fn<MatchEvents["pointedOut"]>(), restarted: vi.fn<MatchEvents["restarted"]>() },
    closed: vi.fn<MatchEvents["closed"]>(),
  } satisfies MatchEvents;
}

/** Somebody on the way into a room whose server says only what the test wants. */
function visit() {
  const world = new VoxelWorld();
  world.fill({ from: [0, 0, 0], to: [200, 10, 200] }, Material.soil);
  world.fill({ from: [55, 10, 55], to: [65, 20, 65] }, Material.brick);
  const server = new FakeServer();
  const events = eventsOf();
  const match = new Match(world, { code: "K7WQM", name: "Ege", loadouts: LOADOUTS }, null, events);
  server.letIn();
  return { world, server, events, match };
}

/** The same in the middle of a match. */
async function playing(...news: readonly Uint8Array<ArrayBuffer>[]) {
  const visited = visit();
  visited.server.say(encodePlan(PLAN), WELCOME, ROSTER, ...news);
  await vi.advanceTimersByTimeAsync(0);
  return visited;
}

/** So long after a tick it is shown for sure. */
const later = (tick: number): number => performance.now() + ((tick + TICKS_PER_SECOND) / TICKS_PER_SECOND) * 1000;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the way into a match", () => {
  it("begins with a greeting, and a question for the time every second", () => {
    const { server } = visit();
    expect(server.address).toBe("/api/rooms/K7WQM/socket");
    vi.advanceTimersByTime(2000);
    const { hello, ping } = ClientMessageType;
    expect(server.heard.map(({ type }) => type)).toEqual([hello, ping, ping, ping]);
  });

  it("holds all news back until the map is there", async () => {
    const { server, events, match } = visit();
    let enter = (): void => undefined;
    events.mapEntered.mockImplementationOnce(async () => {
      await new Promise<void>((resolve) => {
        enter = resolve;
      });
    });
    server.say(encodePlan(PLAN), WELCOME, ROSTER, encodeHurt([0, 0, 0]));
    await vi.advanceTimersByTimeAsync(0);
    expect(match.player).toBeNull();
    expect(events.hurt).not.toHaveBeenCalled();
    enter();
    await vi.advanceTimersByTimeAsync(0);
    expect(match.player).not.toBeNull();
    expect(match.playerId).toBe(SELF);
    expect(match.roster.get(FOE)?.name).toBe("Foe");
    expect(events.hurt).toHaveBeenCalledOnce();
    expect(events.spawned).toHaveBeenCalledWith(expect.closeTo(1, 2));
  });

  it("leads back to the room when the host ends the match", async () => {
    const { server, events, match } = await playing(snapshot(1), encodeZones([FREE_ZONE]));
    expect(match.zones).toHaveLength(1);
    server.say(encodePlan({ ...PLAN, isPlaying: false }));
    expect(events.gathered).toHaveBeenCalledOnce();
    expect([match.player, match.playerId, match.condition]).toEqual([null, null, null]);
    expect(match.zones).toEqual([]);
    expect(match.secondsLeft(0)).toBeNull();
    expect(match.team).toBe(Team.allies);
    expect(match.seatInReach).toBeNull();
  });

  it("goes on with the next match in a world that is whole again", async () => {
    const { server, events, match } = await playing(snapshot(1));
    expect(match.isBeginning).toBe(false);
    server.say(encodeNextMap(MapId.trieste), encodeRestart(MapId.trieste, Hour.night), encodeSpawn(0));
    expect(events.spawned).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(0);
    expect(events.nextMapKnown).toHaveBeenCalledWith(MapId.trieste);
    expect(events.restarted).toHaveBeenCalledOnce();
    expect(events.spawned).toHaveBeenCalledTimes(2);
    expect(events.roomChanged.mock.lastCall?.[0].lineup).toMatchObject({ map: MapId.trieste, hour: Hour.night });
    expect(match.isBeginning).toBe(true);
  });

  it("forgets the bomb of the last match of football", async () => {
    const ball = { place: [20, 1.6, 20], velocity: [0, 0, 0] } as const;
    const { server, match } = await playing(encodeFootball({ tick: 1, ball, strain: 0, nextAt: 0 }), snapshot(1));
    expect(match.football?.ball).not.toBeNull();
    expect(match.shownAt(later(1)).ball).not.toBeNull();
    server.say(encodeRestart(MapId.dudPark, Hour.day));
    await vi.advanceTimersByTimeAsync(0);
    expect(match.football).toBeNull();
    expect(match.shownAt(later(1)).ball).toBeNull();
  });

  it("ends when the server hangs up, but is not told to whoever leaves", () => {
    const gone = visit();
    gone.server.hangUp(4001);
    expect(gone.events.closed).toHaveBeenCalledWith(4001);
    const left = visit();
    left.match.leave();
    left.server.hangUp(1000);
    left.server.say(encodePlan(PLAN));
    expect(left.events.closed).not.toHaveBeenCalled();
    expect(left.events.roomChanged).not.toHaveBeenCalled();
  });
});

describe("the news of a match", () => {
  it("is passed on", async () => {
    const model = { type: VehicleKind.tank, kind: TankKind.medium, make: Team.axis } as const;
    const stock = { model, ready: 1, total: 2, nextAt: null };
    const dropped = { weapon: Weapon.mp40, place: FEET, yaw: 0 };
    const { events, match } = await playing(
      encodePong(0, 1),
      snapshot(1),
      encodeHit({ part: HitPart.head, isKill: true }),
      encodeKill({ killerId: SELF, victimId: FOE, means: KillMeans.shot, weapon: Weapon.garand }),
      encodeWreck({ killerId: SELF, vehicleId: 9, vehicle: model, weapon: Weapon.bazooka }),
      encodeStrike({
        ...{ tank: model, weapon: Weapon.bazooka, side: "rear", damage: 10, health: 5, isGlancing: false, organs: [] },
        ...{ place: [0, 1, 0], way: [0, 0, 1], turretYaw: 0 },
      }),
      encodeMedals([Medal.doubleKill]),
      encodeBeacon({ playerId: SELF, place: FEET }),
      encodeStrongholds([FREE_ZONE]),
      encodeStock([stock]),
      encodeDroppedWeapons([dropped]),
    );
    const { hit, killed, wrecked, struck, honoured, pointedOut, strongholdsChanged } = events;
    for (const event of [hit, killed, wrecked, struck, honoured, pointedOut, strongholdsChanged]) {
      expect(event).toHaveBeenCalledOnce();
    }
    expect(events.roomChanged.mock.calls.some(([{ latency }]) => latency !== null)).toBe(true);
    expect(match.strongholds).toHaveLength(1);
    expect(match.stocks).toEqual([stock]);
    expect(match.droppedWeapons).toHaveLength(1);
    expect(match.weaponInReach).toBe(Weapon.mp40);
    expect(match.condition).toMatchObject({ health: 100 });
    expect(match.isWaiting).toBe(false);
  });

  it("tells how long the match lasts", async () => {
    const points = { [Team.allies]: 1, [Team.axis]: 2, [Team.comintern]: 0 };
    const standings = { isOver: false, endsAt: 600, points, goal: 150, scores: [] };
    const { server, match } = await playing(snapshot(0));
    expect(match.timeLeft(0)).toBe(0);
    server.say(encodeStandings(standings));
    expect(match.secondsLeft(performance.now())).toBeGreaterThanOrEqual(10);
    expect(match.timeLeft(later(600))).toBe(0);
    expect(match.isOver).toBe(false);
    server.say(encodeStandings({ ...standings, isOver: true }));
    expect(match.isOver).toBe(true);
  });
});

describe("what others do", () => {
  const shot = { tick: 20, shooterId: FOE, weapon: Weapon.mp40, from: FEET, yaw: 0, pitch: 0, speed: 380 };
  const burst = { tick: 20, weapon: Weapon.grenade, place: [30, 6, 30] as const };

  it("is seen no sooner than they are", async () => {
    const { events, match } = await playing(
      snapshot(0),
      encodeShot(shot),
      encodeBurst({ ...burst, shooterId: FOE }),
      encodeCrush({ tick: 20, tankId: 5, places: [WALL] }),
    );
    match.advance(performance.now(), 0, STILL);
    expect(events.fired).not.toHaveBeenCalled();
    expect(events.burst).not.toHaveBeenCalled();
    expect(events.crushed).not.toHaveBeenCalled();
    for (const _ of [1, 2]) {
      match.advance(later(20), 0, STILL);
      expect(events.fired).toHaveBeenCalledExactlyOnceWith(FOE, [expect.objectContaining({ weapon: Weapon.mp40 })]);
      expect(events.burst).toHaveBeenCalledOnce();
      expect(events.crushed).toHaveBeenCalledOnce();
    }
  });

  it("breaks the world at once, and the player's own shells are seen to burst at once", async () => {
    const { world, events } = await playing(
      snapshot(0),
      encodeBurst({ ...burst, shooterId: SELF }),
      encodeCrush({ tick: 20, tankId: 5, places: [WALL] }),
    );
    expect(events.burst).toHaveBeenCalledOnce();
    expect(world.materialAt(...WALL)).toBe(Material.air);
  });

  it("changes blocks, and asks for a chunk that is not as on the server", async () => {
    const block = { place: [70, 10, 70] as const, material: Material.sand };
    const { world, server, events, match } = await playing(snapshot(0), encodeBlocks([block]));
    expect(events.built).toHaveBeenCalledWith([block]);
    expect(world.materialAt(...block.place)).toBe(Material.sand);
    server.say(encodeChunkChecksum({ chunk: 0, checksum: world.checksum(0) }));
    expect(match.replacedChunks).toBe(0);
    server.say(encodeChunkChecksum({ chunk: 0, checksum: world.checksum(0) + 1 }));
    expect(match.replacedChunks).toBe(1);
    expect(server.heard.at(-1)).toMatchObject({ type: ClientMessageType.chunkRequest, chunk: 0 });
    server.say(encodeChunkChanges({ chunk: 0, changes: [] }));
    expect(events.chunksReplaced).toHaveBeenLastCalledWith([0]);
  });
});

describe("what the player does", () => {
  it("is played here at once and sent", async () => {
    const { server, events, match } = await playing(snapshot(0));
    expect(match.advance(performance.now(), 0, STILL)).toBe(false);
    expect(match.advance(performance.now(), 0.1, { ...STILL, forward: 1, fire: true })).toBe(true);
    expect(server.heard.at(-1)).toMatchObject({ type: ClientMessageType.commands });
    expect(events.fired).toHaveBeenCalledWith(SELF, [expect.objectContaining({ weapon: Weapon.garand })]);
    expect(match.player?.soldier.body.feet[2]).toBeLessThan(FEET[2]);
  });

  it("is to ask for things", async () => {
    const { server, match } = await playing();
    const before = server.heard.length;
    match.choose(LOADOUTS);
    match.respawn();
    match.book(null);
    match.comeInAt(1);
    match.pointOut(FEET);
    match.order({ order: OrderType.gather });
    const { loadout, respawn, arrival, spawnPoint, beacon, order } = ClientMessageType;
    const asked = server.heard.slice(before).map(({ type }) => type);
    expect(asked).toEqual([loadout, respawn, arrival, spawnPoint, beacon, order]);
  });
});

describe("vehicles", () => {
  const there: Position = [22, 5, 20];

  it("offer a seat to whoever is on foot and alive, before any weapon on the ground", async () => {
    const vehicles = { tanks: [shownTank(5, there)] };
    const { server, match } = await playing(
      snapshot(0, { vehicles }),
      encodeDroppedWeapons([{ weapon: Weapon.mp40, place: FEET, yaw: 0 }]),
    );
    expect(match.seatInReach).toEqual({ seat: Seat.driver, tankId: 5 });
    expect(match.weaponInReach).toBeNull();
    expect(match.vehicles.tanks).toHaveLength(1);
    server.say(snapshot(2, { vehicles, health: 0 }));
    expect(match.seatInReach).toBeNull();
    expect(match.isWaiting).toBe(true);
  });

  it("are shown where the player has steered them, and those of others where they were", async () => {
    const tank = parkedTank([40, 5, 20], 0, { kind: TankKind.medium, make: Team.allies });
    const vehicles = { tanks: [shownTank(5, there, { driverId: SELF }), shownTank(6, [90, 5, 90])] };
    const { server, events, match } = await playing(
      snapshot(0, { ride: { seat: Seat.driver, tankId: 5, tank }, vehicles }),
      encodeCrush({ tick: 20, tankId: 5, places: [WALL] }),
    );
    const [own, other] = match.shownAt(performance.now()).tanks;
    expect(own?.place[0]).toBeCloseTo(40, 0);
    expect(other?.place[0]).toBeCloseTo(90, 0);
    expect(events.crushed).toHaveBeenCalledOnce();

    const plane = launchedPlane([40, 50, 20], 0, { kind: PlaneKind.fighter, make: Team.allies });
    const planes = [shownPlane(7, [80, 50, 80], { pilotId: SELF }), shownPlane(8, [90, 50, 90])];
    server.say(snapshot(2, { ride: { seat: Seat.pilot, planeId: 7, plane }, vehicles: { planes } }));
    expect(match.shownAt(later(2)).planes.map(({ place }) => Math.round(place[0]))).toEqual([40, 90]);
  });
});
