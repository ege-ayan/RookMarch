import { describe, expect, it } from "vitest";

import { Find } from "#/last-stand/finds.ts";
import { Hour } from "#/maps/hour.ts";
import { ALL_SOUND, PlanePart } from "#/vehicles/plane-faults.ts";

import { Weapon } from "../src/combat/arsenal.ts";
import { PRESETS, Trade } from "../src/combat/loadouts.ts";
import type { Soldier } from "../src/combat/soldier.ts";
import { MEDALS, Title } from "../src/honours.ts";
import { DeviceKind } from "../src/last-stand/devices.ts";
import { MapId } from "../src/maps/game-map.ts";
import type { Hull } from "../src/movement/hulls.ts";
import { type PlayerInput, Slot } from "../src/movement/player.ts";
import { Affliction } from "../src/night/afflictions.ts";
import { Boon } from "../src/night/boons.ts";
import { Drink } from "../src/night/drinks.ts";
import { EngineStatus } from "../src/night/engines.ts";
import { Fate, NightPhase, ToyKind } from "../src/night/night-state.ts";
import { Omen } from "../src/night/omens.ts";
import { PuddleKind } from "../src/night/puddles.ts";
import { ZombieAction, ZombieKind } from "../src/night/zombie-kinds.ts";
import { MalformedPacketError } from "../src/protocol/byte-reader.ts";
import { ByteWriter } from "../src/protocol/byte-writer.ts";
import {
  ClientMessageType,
  decodeClientMessage,
  encodeArrival,
  encodeBuild,
  encodeChunkRequest,
  encodeCommands,
  encodeHello,
  encodeLoadout,
  encodeOrder,
  encodePing,
  encodeBeacon as encodePointing,
  encodePurchase,
  encodeRespawn,
  encodeSpawnPoint,
  encodeTake,
  encodeVote,
} from "../src/protocol/client-message.ts";
import { FallMeans, type ZombiePose } from "../src/protocol/night-messages.ts";
import { CrateKind, hullsAsSent, NO_VEHICLES } from "../src/protocol/poses.ts";
import { asSent, asSentPlace } from "../src/protocol/quantities.ts";
import { OrderType, type PlanNews, type RoomOrder } from "../src/protocol/room-messages.ts";
import {
  decodeServerMessage,
  encodeBeacon,
  encodeBlocks,
  encodeBurst,
  encodeChunkChanges,
  encodeChunkChecksum,
  encodeCrush,
  encodeDroppedWeapons,
  encodeFall,
  encodeHit,
  encodeHorde,
  encodeHurt,
  encodeKill,
  encodeMedals,
  encodeNextMap,
  encodeNight,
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
  ServerMessageType,
} from "../src/protocol/server-message.ts";
import { PROTOCOL_VERSION } from "../src/protocol/version.ts";
import { Difficulty, Side } from "../src/room-plan.ts";
import { Mode } from "../src/rules.ts";
import { leaderOf } from "../src/standings.ts";
import { Team } from "../src/team.ts";
import { GunKind } from "../src/vehicles/fixed-gun.ts";
import { launchedPlane } from "../src/vehicles/plane.ts";
import { PlaneKind } from "../src/vehicles/plane-kinds.ts";
import { Seat, VehicleKind } from "../src/vehicles/seats.ts";
import { stepTank } from "../src/vehicles/step-tank.ts";
import { NO_ORDERS, parkedTank } from "../src/vehicles/tank.ts";
import { NO_FAULTS, TankFault, withFaults } from "../src/vehicles/tank-faults.ts";
import { TankOrgan } from "../src/vehicles/tank-insides.ts";
import { TankKind } from "../src/vehicles/tank-kinds.ts";
import { CHUNK_COUNT, WORLD_BLOCKS } from "../src/world/dimensions.ts";
import { Material } from "../src/world/material.ts";
import { VoxelWorld } from "../src/world/voxel-world.ts";

const tankPose = {
  ...parkedTank([93, 14, 121.5], -1.2, { kind: TankKind.heavy, make: Team.axis }),
  id: 2,
  team: null,
  isFused: true,
  health: 650,
  driverId: 0,
  speed: 7.5,
  turn: -0.25,
  gunnerId: null,
};

const planePose = {
  ...launchedPlane([86, 14, 139], -1.2, { kind: PlaneKind.diveBomber, make: Team.allies }),
  id: 1,
  team: Team.allies,
  health: 220,
  pilotId: 5,
  faults: { ...ALL_SOUND, [PlanePart.rightWing]: true, [PlanePart.tail]: true },
};

const roster = [
  { id: 0, name: "Şükrü", team: Team.allies, trade: Trade.marksman, isBot: false },
  { id: 23, name: "🎖️ Ace", team: Team.axis, trade: Trade.gunner, isBot: true },
];

const settings = {
  mode: Mode.battle,
  map: MapId.stalingrad,
  hour: null,
  nightAct: 3,
  hasFriendlyFire: true,
  isOpen: false,
  matchMinutes: 30,
  pointsToWin: 400,
} as const;
const bot = { side: Side.east, trade: null, difficulty: Difficulty.ace };
const plan: PlanNews = {
  selfId: 0,
  votedId: null,
  hostId: 0,
  isPlaying: false,
  settings,
  firstMap: MapId.stalingrad,
  firstHour: Hour.night,
  members: [
    { id: 0, side: Side.west, trade: Trade.marksman, name: "Şükrü", difficulty: null, votes: 2 },
    { id: 7, ...bot, name: null },
    { id: 8, ...bot, trade: Trade.gunner, difficulty: Difficulty.recruit, name: null },
  ],
};

const input: PlayerInput = {
  forward: -1,
  right: 1,
  yaw: 2.5,
  pitch: -1.2,
  jump: true,
  sprint: false,
  crouch: true,
  prone: true,
  fire: true,
  aim: false,
  reload: true,
  use: true,
  utility: true,
  lean: -1,
  melee: true,
  light: true,
  slot: Slot.second,
};

const self: Soldier = {
  body: {
    feet: [Math.fround(12.34), 14, Math.fround(200.7)],
    velocity: [Math.fround(-4.5), Math.fround(0.1), 0],
    isGrounded: true,
    isCrouched: true,
    isProne: true,
    isParachuting: false,
    hasParachute: true,
    lean: [Math.fround(0.3), Math.fround(-0.2)],
    climbTicks: 13,
    sink: Math.fround(1.38),
    airTicks: 431,
  },
  arms: {
    weapons: { first: Weapon.panzerschreck, second: Weapon.luger, blade: Weapon.sabre },
    isRationed: true,
    slot: Slot.second,
    drawTicks: 20,
    thrown: Weapon.alarmClock,
    thrownLeft: 1,
    throwTicks: 22,
    blowTicks: 31,
    raiseTicks: 9,
    unrest: 60,
    isBraced: true,
    first: { rounds: 3, waitTicks: 14, reloadTicks: 126, isTriggerFree: true, reserve: null },
    second: { rounds: 0, waitTicks: 0, reloadTicks: 300, isTriggerFree: false, reserve: 3 },
    blade: { rounds: 1, waitTicks: 2, reloadTicks: 0, isTriggerFree: true, reserve: null },
  },
  isAlive: true,
  isDown: true,
  isPinned: true,
  slowTicks: 7,
  drinks: Drink.irishCoffee | Drink.bloodyMary,
};
const own = { self: { soldier: self, ride: null }, health: 73, respawnTicks: 299, plates: 50 };
const crates = [{ id: 7, kind: CrateKind.medicine, team: Team.axis, place: asSentPlace([120, 14, 33]) }];
const stance = {
  isCrouched: true,
  isProne: true,
  isAiming: true,
  isAlive: false,
  weapon: Weapon.mg42,
  isParachuting: true,
  isReloading: true,
  isMarked: true,
  isDown: true,
  isClimbing: true,
  isSwimming: true,
  isLit: true,
  lean: 0.55,
};

function pick(hull: Hull | undefined) {
  return { place: hull?.place, yaw: hull?.yaw };
}

describe("messages arrive as they were sent", () => {
  it("from the client", () => {
    const hello = { name: "Şükrü", loadouts: PRESETS[Trade.assault] };
    expect(decodeClientMessage(encodeHello(hello.name, hello.loadouts))).toEqual({
      type: ClientMessageType.hello,
      ...hello,
    });
    for (const arrival of [
      null,
      { type: VehicleKind.plane, kind: PlaneKind.diveBomber },
      { type: VehicleKind.tank, kind: TankKind.flak },
    ] as const) {
      expect(decodeClientMessage(encodeArrival(arrival))).toEqual({ type: ClientMessageType.arrival, arrival });
    }
    expect(decodeClientMessage(encodeRespawn())).toEqual({ type: ClientMessageType.respawn });
    expect(decodeClientMessage(encodeSpawnPoint(3))).toEqual({ type: ClientMessageType.spawnPoint, point: 3 });
    const place = asSentPlace([12.5, 3, 40]);
    expect(decodeClientMessage(encodePointing(place))).toEqual({ type: ClientMessageType.beacon, place });
    expect(decodeClientMessage(encodeLoadout(PRESETS[Trade.marksman]))).toEqual({
      type: ClientMessageType.loadout,
      loadouts: PRESETS[Trade.marksman],
    });
    expect(decodeClientMessage(encodePing(4_000_000_000))).toEqual({
      type: ClientMessageType.ping,
      sentAt: 4_000_000_000,
    });
  });

  it("from the server", () => {
    const welcome = {
      mode: Mode.night,
      map: MapId.mortain,
      hour: Hour.night,
      playerId: 7,
      tick: 123_456,
      team: Team.axis,
      loadout: PRESETS[Trade.gunner][Team.axis],
      feet: [1.5, 2, -3] as const,
      yaw: -Math.PI / 2,
    };
    expect(decodeServerMessage(encodeWelcome(welcome))).toEqual({ type: ServerMessageType.welcome, ...welcome });
    expect(decodeServerMessage(encodeRoster(roster))).toEqual({ type: ServerMessageType.roster, players: roster });
    expect(decodeServerMessage(encodePong(5, 6))).toEqual({ type: ServerMessageType.pong, sentAt: 5, tick: 6 });
  });

  it("about the zones of a match", () => {
    const zones = [
      { flag: null, raised: 0, isHeld: false, isContested: false },
      { flag: Team.allies, raised: 1, isHeld: true, isContested: true },
      { flag: Team.comintern, raised: 0.2, isHeld: false, isContested: true },
      { flag: Team.axis, raised: 0.6, isHeld: true, isContested: false },
    ];
    expect(decodeServerMessage(encodeZones(zones))).toEqual({ type: ServerMessageType.zones, zones });
    expect(decodeServerMessage(encodeStrongholds(zones))).toEqual({
      type: ServerMessageType.strongholds,
      strongholds: zones,
    });
  });

  it("about the weapons on the ground", () => {
    const weapons = [
      { weapon: Weapon.ppsh, place: [512, 24, 320.5] as const, yaw: -Math.PI / 2 },
      { weapon: Weapon.colt, place: [0, 0, 0] as const, yaw: 0 },
    ];
    const message = decodeServerMessage(encodeDroppedWeapons(weapons));
    expect(message).toMatchObject({ weapons: [{ weapon: Weapon.ppsh, yaw: -Math.PI / 2 }, { weapon: Weapon.colt }] });
  });

  it("about what people plan in a room", () => {
    const type = ServerMessageType.plan;
    const others = [Mode.night, Mode.zones].map((mode) => ({ ...plan, settings: { ...settings, mode, map: null } }));
    for (const news of [plan, { ...plan, hostId: null, votedId: 7 }, ...others]) {
      expect(decodeServerMessage(encodePlan(news))).toEqual({ type, ...news });
    }
    const orders: RoomOrder[] = [
      { order: OrderType.settle, settings },
      { order: OrderType.settle, settings: { map: null } },
      { order: OrderType.settle, settings: { hour: null } },
      { order: OrderType.settle, settings: { hour: Hour.night } },
      { order: OrderType.settle, settings: { isOpen: false } },
      { order: OrderType.settle, settings: { nightAct: 4 } },
      { order: OrderType.settle, settings: { matchMinutes: 5 } },
      { order: OrderType.settle, settings: { pointsToWin: 600 } },
      { order: OrderType.addBot, bot },
      { order: OrderType.changeBot, id: 7, bot: { ...bot, trade: Trade.gunner } },
      { order: OrderType.changeBot, id: 7, bot: { trade: null } },
      { order: OrderType.changeBot, id: 7, bot: { difficulty: Difficulty.recruit } },
      { order: OrderType.remove, id: 7 },
      { order: OrderType.move, side: Side.east },
      { order: OrderType.start },
      { order: OrderType.gather },
      { order: OrderType.vote, id: 7 },
      { order: OrderType.vote, id: null },
    ];
    for (const order of orders) {
      expect(decodeClientMessage(encodeOrder(order))).toEqual({ type: ClientMessageType.order, ...order });
    }
  });

  it("about how the match stands", () => {
    const standings = {
      isOver: true,
      goal: 400,
      endsAt: 70_000,
      points: { [Team.allies]: 150, [Team.axis]: 149, [Team.comintern]: 0 },
      scores: [
        { playerId: 23, points: 400, kills: 390, deaths: 3, title: Title.tankHunter },
        { playerId: 0, points: 0, kills: 0, deaths: 300, title: null },
      ],
    };
    const arrived = decodeServerMessage(encodeStandings(standings));
    expect(arrived).toEqual({ type: ServerMessageType.standings, ...standings });
    const beacon = { playerId: 5, place: asSentPlace([12.5, 3, 40]) };
    expect(decodeServerMessage(encodeBeacon(beacon))).toEqual({ type: ServerMessageType.beacon, ...beacon });
    const map = MapId.trieste;
    expect(decodeServerMessage(encodeNextMap(map))).toEqual({ type: ServerMessageType.nextMap, map });
    expect(decodeServerMessage(encodeRestart(map, Hour.night))).toEqual({
      type: ServerMessageType.restart,
      map,
      hour: Hour.night,
    });
    expect(leaderOf(standings)).toBe(Team.allies);
    expect(leaderOf({ points: { [Team.allies]: 0, [Team.axis]: 7, [Team.comintern]: 8 } })).toBe(Team.comintern);
    expect(leaderOf({ points: { [Team.allies]: 7, [Team.axis]: 7, [Team.comintern]: 0 } })).toBeNull();
  });

  it("about the fighting", () => {
    const shot = {
      tick: 77,
      shooterId: 5,
      weapon: Weapon.tigerGun,
      from: [10, 15.62, 20] as const,
      yaw: 0,
      pitch: 0,
      speed: 46.5,
    };
    const arrived = decodeServerMessage(encodeShot(shot));
    expect(arrived).toMatchObject({
      type: ServerMessageType.shot,
      tick: 77,
      shooterId: 5,
      weapon: Weapon.tigerGun,
      yaw: 0,
      pitch: 0,
      speed: 46.5,
    });
    expect(arrived.type === ServerMessageType.shot && arrived.from[1]).toBeCloseTo(15.62, 1);
    const hit = { part: HitPart.armour, isKill: true, damage: 412 };
    expect(decodeServerMessage(encodeHit(hit))).toEqual({ type: ServerMessageType.hit, ...hit });
    const kill = { killerId: 1, victimId: 23, means: KillMeans.crush, weapon: null };
    expect(decodeServerMessage(encodeKill(kill))).toEqual({ type: ServerMessageType.kill, ...kill });
    const vehicle = { type: VehicleKind.plane, kind: PlaneKind.interceptor, make: Team.axis } as const;
    const wreck = { killerId: 4, vehicleId: 1, vehicle, weapon: Weapon.wirbelwindGuns };
    expect(decodeServerMessage(encodeWreck(wreck))).toEqual({ type: ServerMessageType.wreck, ...wreck });
    const stocks = [
      { model: vehicle, ready: 0, total: 1, nextAt: 4_000_000 },
      { model: { type: VehicleKind.tank, kind: TankKind.heavy, make: Team.axis }, ready: 1, total: 2, nextAt: null },
    ];
    expect(decodeServerMessage(encodeStock(stocks))).toEqual({ type: ServerMessageType.stock, stocks });
    expect(decodeServerMessage(encodeHurt([0, 0, 0]))).toMatchObject({ type: ServerMessageType.hurt });
    expect(decodeServerMessage(encodeSpawn(0))).toEqual({ type: ServerMessageType.spawn, yaw: 0 });
  });
});

describe("news of a hit on a tank", () => {
  it("say what it did, and where to a centimetre, also behind and below the middle of the tank", () => {
    const what = {
      tank: { kind: TankKind.heavy, make: Team.axis },
      weapon: Weapon.pershingGun,
      side: "rear",
      damage: 620,
      health: 0,
      isGlancing: false,
      organs: [TankOrgan.engine, TankOrgan.ammunition],
    } as const;
    const news = decodeServerMessage(
      encodeStrike({ ...what, place: [-1.2, 0.8, 3.1], way: [0.6, 0, -0.8], turretYaw: -2 }),
    );
    expect(news).toMatchObject({ type: ServerMessageType.strike, ...what });
    const sent = news.type === ServerMessageType.strike ? [...news.place, ...news.way, news.turretYaw] : [];
    for (const [index, expected] of [-1.2, 0.8, 3.1, 0.6, 0, -0.8, -2].entries()) {
      expect(sent[index]).toBeCloseTo(expected, 1);
    }
  });

  it("name every medal", () => {
    expect(decodeServerMessage(encodeMedals(MEDALS))).toEqual({ type: ServerMessageType.medals, medals: MEDALS });
    expect(() => decodeServerMessage(new Uint8Array([ServerMessageType.medals, 1, MEDALS.length]))).toThrow(
      MalformedPacketError,
    );
  });
});

describe("news of destruction", () => {
  it("name the blocks that a tank has driven through", () => {
    const crush = { tick: 9, tankId: 2, places: [[0, 0, 0] as const, [511, 127, 300] as const] };
    expect(decodeServerMessage(encodeCrush(crush))).toEqual({ type: ServerMessageType.crush, ...crush });
  });

  it("say to the bit where something burst", () => {
    const burst = { tick: 9, shooterId: 3, weapon: Weapon.grenade, place: asSentPlace([128.123, 14.05, 99.9]) };
    expect(decodeServerMessage(encodeBurst(burst))).toEqual({ type: ServerMessageType.burst, ...burst });
  });

  it("carry what has changed in a chunk, and ask for it", () => {
    const news = {
      chunk: 1023,
      changes: [
        { skipped: 0, length: 5, material: Material.air },
        { skipped: 32_000, length: 763, material: Material.sandbag },
      ],
    };
    expect(decodeServerMessage(encodeChunkChanges(news))).toEqual({ type: ServerMessageType.chunkChanges, ...news });
    const blocks = [{ place: [511, 127, 0] as const, material: Material.sandbag }];
    expect(decodeServerMessage(encodeBlocks(blocks))).toEqual({ type: ServerMessageType.blocks, blocks });
    const sum = { chunk: 7, checksum: 0xff_00_ff_00 };
    expect(decodeServerMessage(encodeChunkChecksum(sum))).toEqual({ type: ServerMessageType.chunkChecksum, ...sum });
    expect(decodeClientMessage(encodeChunkRequest(7))).toEqual({ type: ClientMessageType.chunkRequest, chunk: 7 });
  });

  it("are refused when no chunk could be like that", () => {
    expect(() => decodeClientMessage(encodeChunkRequest(CHUNK_COUNT))).toThrow(MalformedPacketError);
    const tooMuch = encodeChunkChanges({
      chunk: 1,
      changes: [{ skipped: 32_000, length: 769, material: Material.air }],
    });
    expect(() => decodeServerMessage(tooMuch)).toThrow(MalformedPacketError);
    const outside = encodeBlocks([{ place: [WORLD_BLOCKS.x, 0, 0], material: Material.sandbag }]);
    expect(() => decodeServerMessage(outside)).toThrow(MalformedPacketError);
  });
});

describe("commands", () => {
  it("arrive numbered and with exactly the input that was predicted with", () => {
    const sent = [5, 6].map((sequence) => ({ sequence, input: asSent({ ...input, forward: sequence - 5 }) }));
    const played = { seenTick: 1234.56, commands: sent };
    expect(decodeClientMessage(encodeCommands(played))).toEqual({ type: ClientMessageType.commands, ...played });
  });

  it.each([0, 1, -1, Math.PI, -Math.PI, 40, -40])("keep an angle of %d to a hundredth of a degree", (angle) => {
    const { yaw } = asSent({ ...input, yaw: angle });
    expect(Math.cos(yaw - angle)).toBeCloseTo(1, 7);
    expect(Math.abs(yaw)).toBeLessThanOrEqual(Math.PI);
  });
});

describe("snapshots", () => {
  it("carry the receiver exactly and the others to a centimetre", () => {
    const pose = { id: 23, feet: [255.9, 0, 511.99] as const, yaw: 0, pitch: 0, ...stance };
    const packet = encodeSnapshot({
      tick: 9,
      lastCommand: 8,
      ...own,
      others: [pose, { ...pose, id: 0 }],
      vehicles: NO_VEHICLES,
      crates,
    });
    const snapshot = decodeServerMessage(packet);
    expect(snapshot).toMatchObject({ tick: 9, lastCommand: 8, ...own, crates });
    const [first, second] = snapshot.type === ServerMessageType.snapshot ? snapshot.others : [];
    expect(first).toMatchObject({ id: 23, ...stance });
    expect(second?.id).toBe(0);
    for (const [axis, metres] of pose.feet.entries()) {
      expect(Math.abs((first?.feet[axis] ?? 0) - metres)).toBeLessThan(0.012);
    }
  });

  it("carry a tank exactly to its driver, and to a centimetre to everyone", () => {
    const faults = withFaults(NO_FAULTS, [TankFault.turret, TankFault.crew]);
    let tank = { ...parkedTank([20, 20, 20], 1), speed: 3, faults };
    for (let tick = 0; tick < 40; tick += 1) {
      ({ tank } = stepTank(new VoxelWorld(), tank, { ...NO_ORDERS, right: 1, aim: { yaw: 2, pitch: 0.3 } }, []));
    }
    const rides = [
      { seat: Seat.driver, tankId: 2, tank },
      {
        seat: Seat.gunner,
        tankId: 3,
        weapon: Weapon.quadMaxim,
        machineGun: { rounds: 40, waitTicks: 3, reloadTicks: 0, isTriggerFree: false, reserve: null },
      },
    ] as const;
    for (const ride of rides) {
      const actor = { soldier: self, ride };
      const packet = encodeSnapshot({
        tick: 1,
        lastCommand: 1,
        ...own,
        self: actor,
        others: [],
        vehicles: { ...NO_VEHICLES, tanks: [tankPose] },
        crates: [],
      });
      const snapshot = decodeServerMessage(packet);
      expect(snapshot).toMatchObject({ self: actor });
      const [pose] = snapshot.type === ServerMessageType.snapshot ? snapshot.vehicles.tanks : [];
      const { kind, make } = tankPose;
      expect(pose).toMatchObject({
        id: 2,
        health: 650,
        driverId: 0,
        gunnerId: null,
        kind,
        make,
        team: null,
        isFused: true,
      });
      expect(pose?.yaw).toBeCloseTo(tankPose.yaw, 3);
      expect(pose).toMatchObject(pick(hullsAsSent([tankPose])[0]));
    }
  });

  it("carry an aircraft and a fixed gun exactly to whoever works them", () => {
    const gun = { rounds: 12, waitTicks: 5, reloadTicks: 0, isTriggerFree: true, reserve: null };
    const rides = [
      {
        seat: Seat.pilot,
        planeId: 1,
        plane: {
          ...launchedPlane([86, 14, 139], 1, { kind: PlaneKind.interceptor, make: Team.allies }),
          ...{ spin: -1.5, isLost: true, oil: 77 },
          faults: { ...ALL_SOUND, [PlanePart.rightWing]: true, [PlanePart.tail]: true },
        },
      },
      { seat: Seat.gun, gunId: 3, kind: GunKind.machineGun, place: [81, 14, 126], yaw: Math.fround(-1.5), gun },
    ] as const;
    const nest = { id: 3, kind: GunKind.machineGun, make: Team.axis, gunnerId: 9, health: 0 };
    const guns = [{ ...nest, place: [81, 14, 126] as const, yaw: -1.5 }];
    for (const ride of rides) {
      const actor = { soldier: self, ride };
      const vehicles = { tanks: [], planes: [planePose], guns };
      const snapshot = decodeServerMessage(
        encodeSnapshot({ tick: 1, lastCommand: 1, ...own, self: actor, others: [], vehicles, crates: [] }),
      );
      expect(snapshot).toMatchObject({ self: actor });
      const { planes, guns: arrived } = snapshot.type === ServerMessageType.snapshot ? snapshot.vehicles : NO_VEHICLES;
      const { kind, make, team } = planePose;
      expect(planes).toMatchObject([{ id: 1, health: 220, pilotId: 5, kind, make, team, faults: planePose.faults }]);
      expect(planes[0]?.place[1]).toBeCloseTo(planePose.place[1], 1);
      expect(arrived).toMatchObject([nest]);
      expect(arrived[0]?.yaw).toBeCloseTo(-1.5, 3);
    }
  });

  it("stay within the download target for a full room", () => {
    const others = Array.from({ length: 23 }, (_, id) => ({
      id,
      feet: self.body.feet,
      yaw: 0,
      pitch: 0,
      ...stance,
    }));
    const tanks = Array.from({ length: 6 }, () => tankPose);
    const planes = Array.from({ length: 6 }, () => planePose);
    const gun = { kind: GunKind.flak, make: Team.axis, place: self.body.feet, yaw: 0, gunnerId: 1, health: 260 };
    const guns = Array.from({ length: 6 }, (_, id) => ({ ...gun, id }));
    const vehicles = { tanks, planes, guns };
    expect(encodeSnapshot({ tick: 1, lastCommand: 1, ...own, others, vehicles, crates }).length * 30).toBeLessThan(
      25_000,
    );
  });

  it("are refused with a number that is none", () => {
    const lost = { ...self, body: { ...self.body, feet: [Number.NaN, 0, 0] as const } };
    const packet = encodeSnapshot({
      tick: 1,
      lastCommand: 1,
      ...own,
      self: { soldier: lost, ride: null },
      others: [],
      vehicles: NO_VEHICLES,
      crates,
    });
    expect(() => decodeServerMessage(packet)).toThrow(MalformedPacketError);
  });
});

describe("packets that are not of this protocol", () => {
  it("reads only the version of a hello from another version", () => {
    const packet = new ByteWriter(8)
      .uint8(ClientMessageType.hello)
      .uint16(PROTOCOL_VERSION + 1)
      .uint8(99)
      .finish();
    expect(decodeClientMessage(packet)).toEqual({
      type: ClientMessageType.outdatedHello,
      version: PROTOCOL_VERSION + 1,
    });
  });

  it("refuses every truncated packet", () => {
    for (const packet of [
      encodeHello("Ege", PRESETS[Trade.rifleman]),
      encodePing(1),
      encodeOrder({ order: OrderType.settle, settings }),
      encodeCommands({ seenTick: 1, commands: [{ sequence: 1, input }] }),
    ]) {
      for (let length = 0; length < packet.length; length += 1) {
        expect(() => decodeClientMessage(packet.subarray(0, length))).toThrow(MalformedPacketError);
      }
    }
    for (const packet of [encodeRoster(roster), encodePlan(plan)]) {
      for (let length = 0; length < packet.length; length += 1) {
        expect(() => decodeServerMessage(packet.subarray(0, length))).toThrow(MalformedPacketError);
      }
    }
  });

  it("refuses unknown types and bytes left over", () => {
    expect(() => decodeClientMessage(Uint8Array.of(200))).toThrow(MalformedPacketError);
    expect(() => decodeServerMessage(Uint8Array.of(200))).toThrow(MalformedPacketError);
    expect(() => decodeClientMessage(Uint8Array.of(...encodePing(1), 0))).toThrow(MalformedPacketError);
  });
});

describe("the writer", () => {
  it.each([-1, 256, 1.5, Number.NaN])("refuses %d as a byte", (value) => {
    expect(() => new ByteWriter(1).uint8(value)).toThrow(RangeError);
  });
});

describe("a night", () => {
  it("tells of the dead to a centimetre, in few bytes", () => {
    const zombies: [ZombiePose] = [
      {
        ...{ id: 255, kind: ZombieKind.runner, action: ZombieAction.climb, hasHelmet: true, hasLegs: false },
        ...{ feet: [120.25, 14, 99.75], yaw: -1.5, afflictions: Affliction.burn | Affliction.shock },
      },
    ];
    const packet = encodeHorde(77, zombies);
    expect(packet.length).toBeLessThan(20);
    const message = decodeServerMessage(packet);
    expect(message).toMatchObject({ type: ServerMessageType.horde, tick: 77 });
    const [zombie] = message.type === ServerMessageType.horde ? message.zombies : [];
    const { feet: _feet, yaw: _yaw, ...looks } = zombies[0];
    expect(zombie).toMatchObject(looks);
    expect(zombie?.feet[0]).toBeCloseTo(120.25, 1);
    expect(zombie?.yaw).toBeCloseTo(-1.5, 1);
  });

  it("takes what somebody wants to buy", () => {
    const purchase = { store: 4, offer: 8 };
    const message = decodeClientMessage(encodePurchase(purchase));
    expect(message).toEqual({ type: ClientMessageType.purchase, ...purchase });
  });

  it("takes what somebody sets up", () => {
    const order = { kind: DeviceKind.barrel, place: asSentPlace([529.5, 23.5, 310]), yaw: 0 };
    expect(decodeClientMessage(encodeBuild(order))).toEqual({ type: ClientMessageType.build, ...order });
  });

  it("takes where somebody wants to go in a last stand, and what they want to have", () => {
    expect(decodeClientMessage(encodeVote(2))).toEqual({ type: ClientMessageType.vote, choice: 2 });
    expect(decodeClientMessage(encodeTake(Find.bandages))).toEqual({
      type: ClientMessageType.take,
      find: Find.bandages,
    });
  });

  it("tells who of the dead has fallen", () => {
    const news = { tick: 9, zombieId: 3, means: FallMeans.headshot, yaw: 0 };
    expect(decodeServerMessage(encodeFall(news))).toEqual({ type: ServerMessageType.fall, ...news });
  });

  it("tells how it stands with everybody", () => {
    const strength = { hasHope: true, polish: { first: 3, second: 0, blade: 1 }, heat: 2, coolsAt: 950 };
    const survivor = { playerId: 3, points: 70_000, fate: Fate.down, until: 900, revival: 1, ...strength };
    const state = { phase: NightPhase.wave, wave: 12, endsAt: 0, left: 300, survivors: [survivor] };
    const omen = { kind: Omen.darkness, until: 640 };
    const lying = { place: asSentPlace([12.5, 20, 200]), until: 700 };
    const nothing = { heavies: [], puddles: [], toys: [], gifts: [], boons: [], doors: [], engines: [], omen };
    const everything = {
      heavies: [
        { kind: ZombieKind.concierge, share: 0.2 },
        { kind: ZombieKind.butcher, share: 1 },
      ],
      puddles: [{ ...lying, kind: PuddleKind.frost }],
      omen: { kind: Omen.spades, until: 0 },
      toys: [{ ...lying, kind: ToyKind.snowGlobe }],
      gifts: [{ ...lying, kind: Boon.payday }],
      boons: [{ kind: Boon.sureShot, until: 1200 }],
      doors: [0, 1500, 190],
      engines: [{ status: EngineStatus.works, until: 90_000 }],
    };
    for (const news of [
      { ...state, ...nothing },
      { ...state, ...everything },
    ]) {
      expect(decodeServerMessage(encodeNight(news))).toEqual({ type: ServerMessageType.night, ...news });
    }
  });
});
