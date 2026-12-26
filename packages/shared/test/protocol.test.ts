import { describe, expect, it } from "vitest";

import { Weapon } from "../src/combat/arsenal.ts";
import type { Soldier } from "../src/combat/soldier.ts";
import type { Hull } from "../src/movement/hulls.ts";
import { type PlayerInput, Slot } from "../src/movement/player.ts";
import { MalformedPacketError } from "../src/protocol/byte-reader.ts";
import { ByteWriter } from "../src/protocol/byte-writer.ts";
import {
  ClientMessageType,
  decodeClientMessage,
  encodeChunkRequest,
  encodeCommands,
  encodeHello,
  encodeLoadout,
  encodePing,
} from "../src/protocol/client-message.ts";
import { hullsAsSent, NO_VEHICLES } from "../src/protocol/poses.ts";
import { asSent, asSentPlace } from "../src/protocol/quantities.ts";
import {
  decodeServerMessage,
  encodeBurst,
  encodeChunkChecksum,
  encodeChunkDamage,
  encodeHit,
  encodeHurt,
  encodeKill,
  encodePong,
  encodeRestart,
  encodeRoster,
  encodeShot,
  encodeSnapshot,
  encodeSpawn,
  encodeStandings,
  encodeWelcome,
  encodeWreck,
  HitPart,
  KillMeans,
  ServerMessageType,
} from "../src/protocol/server-message.ts";
import { PROTOCOL_VERSION } from "../src/protocol/version.ts";
import { leaderOf } from "../src/standings.ts";
import { Team } from "../src/team.ts";
import { FLAK_COUNT } from "../src/vehicles/flak.ts";
import { launchedPlane, PLANE_COUNT, parkedPlane } from "../src/vehicles/plane.ts";
import { Seat, VehicleKind } from "../src/vehicles/seats.ts";
import { stepTank } from "../src/vehicles/step-tank.ts";
import { NO_ORDERS, parkedTank, TANK_COUNT } from "../src/vehicles/tank.ts";
import { VoxelWorld } from "../src/world/voxel-world.ts";

const tankPose = {
  ...parkedTank([93, 14, 121.5], -1.2),
  id: 2,
  health: 650,
  driverId: 0,
  gunnerId: null,
};

const planePose = {
  ...launchedPlane(parkedPlane([86, 14, 139], -1.2)),
  id: 1,
  health: 220,
  pilotId: 5,
  isParked: false,
};

const roster = [
  { id: 0, name: "Şükrü", team: Team.allies, isBot: false },
  { id: 23, name: "🎖️ Ace", team: Team.axis, isBot: true },
];

const input: PlayerInput = {
  forward: -1,
  right: 1,
  yaw: 2.5,
  pitch: -1.2,
  jump: true,
  sprint: false,
  crouch: true,
  fire: true,
  aim: false,
  reload: true,
  use: true,
  grenade: true,
  slot: Slot.second,
};

const self: Soldier = {
  body: {
    feet: [Math.fround(12.34), 14, Math.fround(200.7)],
    velocity: [Math.fround(-4.5), Math.fround(0.1), 0],
    isGrounded: true,
    isCrouched: false,
    isParachuting: true,
  },
  arms: {
    primary: Weapon.lightMachineGun,
    holdsLauncher: true,
    drawTicks: 20,
    grenades: 1,
    throwTicks: 22,
    main: { rounds: 3, waitTicks: 14, reloadTicks: 126, isTriggerFree: true },
    launcher: { rounds: 0, waitTicks: 0, reloadTicks: 300, isTriggerFree: false },
  },
  isAlive: true,
};
const own = { self: { soldier: self, ride: null }, health: 73, respawnTicks: 299 };
const stance = { isCrouched: true, isAiming: true, isAlive: false, weapon: Weapon.submachineGun, isParachuting: true };

function pick(hull: Hull | undefined) {
  return { place: hull?.place, yaw: hull?.yaw };
}

describe("messages arrive as they were sent", () => {
  it("from the client", () => {
    const hello = { name: "Şükrü", primary: Weapon.submachineGun };
    expect(decodeClientMessage(encodeHello(hello.name, hello.primary))).toEqual({
      type: ClientMessageType.hello,
      ...hello,
    });
    expect(decodeClientMessage(encodeLoadout(Weapon.lightMachineGun))).toEqual({
      type: ClientMessageType.loadout,
      primary: Weapon.lightMachineGun,
    });
    expect(decodeClientMessage(encodePing(4_000_000_000))).toEqual({
      type: ClientMessageType.ping,
      sentAt: 4_000_000_000,
    });
  });

  it("from the server", () => {
    const welcome = { playerId: 7, tick: 123_456, feet: [1.5, 2, -3] as const, yaw: -Math.PI / 2 };
    expect(decodeServerMessage(encodeWelcome(welcome))).toEqual({ type: ServerMessageType.welcome, ...welcome });
    expect(decodeServerMessage(encodeRoster(roster))).toEqual({ type: ServerMessageType.roster, players: roster });
    expect(decodeServerMessage(encodePong(5, 6))).toEqual({ type: ServerMessageType.pong, sentAt: 5, tick: 6 });
  });

  it("about how the match stands", () => {
    const standings = {
      isOver: true,
      endsAt: 70_000,
      points: { [Team.allies]: 150, [Team.axis]: 149 },
      scores: [
        { playerId: 23, points: 400, kills: 390, deaths: 3 },
        { playerId: 0, points: 0, kills: 0, deaths: 300 },
      ],
    };
    const arrived = decodeServerMessage(encodeStandings(standings));
    expect(arrived).toEqual({ type: ServerMessageType.standings, ...standings });
    expect(decodeServerMessage(encodeRestart())).toEqual({ type: ServerMessageType.restart });
    expect(leaderOf(standings)).toBe(Team.allies);
    expect(leaderOf({ points: { [Team.allies]: 7, [Team.axis]: 7 } })).toBeNull();
  });

  it("about the fighting", () => {
    const shot = {
      tick: 77,
      shooterId: 5,
      weapon: Weapon.cannon,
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
      weapon: 3,
      yaw: 0,
      pitch: 0,
      speed: 46.5,
    });
    expect(arrived.type === ServerMessageType.shot && arrived.from[1]).toBeCloseTo(15.62, 1);
    const hit = { part: HitPart.armour, isKill: true };
    expect(decodeServerMessage(encodeHit(hit))).toEqual({ type: ServerMessageType.hit, ...hit });
    const kill = { killerId: 1, victimId: 23, means: KillMeans.crush };
    expect(decodeServerMessage(encodeKill(kill))).toEqual({ type: ServerMessageType.kill, ...kill });
    const wreck = { killerId: 4, kind: VehicleKind.plane, vehicleId: 1 };
    expect(decodeServerMessage(encodeWreck(wreck))).toEqual({ type: ServerMessageType.wreck, ...wreck });
    expect(decodeServerMessage(encodeHurt([0, 0, 0]))).toMatchObject({ type: ServerMessageType.hurt });
    expect(decodeServerMessage(encodeSpawn(0))).toEqual({ type: ServerMessageType.spawn, yaw: 0 });
  });
});

describe("news of destruction", () => {
  it("say to the bit where something burst", () => {
    const burst = { tick: 9, shooterId: 3, weapon: Weapon.grenade, place: asSentPlace([128.123, 14.05, 99.9]) };
    expect(decodeServerMessage(encodeBurst(burst))).toEqual({ type: ServerMessageType.burst, ...burst });
  });

  it("carry the damage to a chunk, and ask for it", () => {
    const damage = { chunk: 1023, runs: [0, 5, 32_000, 763] };
    expect(decodeServerMessage(encodeChunkDamage(damage))).toEqual({ type: ServerMessageType.chunkDamage, ...damage });
    const sum = { chunk: 7, checksum: 0xff_00_ff_00 };
    expect(decodeServerMessage(encodeChunkChecksum(sum))).toEqual({ type: ServerMessageType.chunkChecksum, ...sum });
    expect(decodeClientMessage(encodeChunkRequest(7))).toEqual({ type: ClientMessageType.chunkRequest, chunk: 7 });
  });

  it("are refused when no chunk could be like that", () => {
    expect(() => decodeClientMessage(encodeChunkRequest(1024))).toThrow(MalformedPacketError);
    const tooMuch = encodeChunkDamage({ chunk: 1, runs: [32_000, 769] });
    expect(() => decodeServerMessage(tooMuch)).toThrow(MalformedPacketError);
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
    });
    const snapshot = decodeServerMessage(packet);
    expect(snapshot).toMatchObject({ tick: 9, lastCommand: 8, ...own });
    const [first, second] = snapshot.type === ServerMessageType.snapshot ? snapshot.others : [];
    expect(first).toMatchObject({ id: 23, ...stance });
    expect(second?.id).toBe(0);
    for (const [axis, metres] of pose.feet.entries()) {
      expect(Math.abs((first?.feet[axis] ?? 0) - metres)).toBeLessThan(0.006);
    }
  });

  it("carry a tank exactly to its driver, and to a centimetre to everyone", () => {
    let tank = { ...parkedTank([20, 20, 20], 1), speed: 3 };
    for (let tick = 0; tick < 40; tick += 1) {
      ({ tank } = stepTank(new VoxelWorld(), tank, { ...NO_ORDERS, right: 1, aim: { yaw: 2, pitch: 0.3 } }, []));
    }
    const rides = [
      { seat: Seat.driver, tankId: 2, tank },
      { seat: Seat.gunner, tankId: 3, machineGun: { rounds: 40, waitTicks: 3, reloadTicks: 0, isTriggerFree: false } },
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
      });
      const snapshot = decodeServerMessage(packet);
      expect(snapshot).toMatchObject({ self: actor });
      const [pose] = snapshot.type === ServerMessageType.snapshot ? snapshot.vehicles.tanks : [];
      expect(pose).toMatchObject({ id: 2, health: 650, driverId: 0, gunnerId: null });
      expect(pose?.yaw).toBeCloseTo(tankPose.yaw, 3);
      expect(pose).toMatchObject(pick(hullsAsSent({ tanks: [tankPose], planes: [] })[0]));
    }
  });

  it("carry an aircraft and a flak gun exactly to whoever works them", () => {
    const gun = { rounds: 12, waitTicks: 5, reloadTicks: 0, isTriggerFree: true };
    const rides = [
      { seat: Seat.pilot, planeId: 1, plane: launchedPlane(parkedPlane([86, 14, 139], 1)) },
      { seat: Seat.flak, flakId: 3, place: [81, 14, 126], gun },
    ] as const;
    const flaks = [{ id: 3, place: [81, 14, 126] as const, gunnerId: 9 }];
    for (const ride of rides) {
      const actor = { soldier: self, ride };
      const vehicles = { tanks: [], planes: [planePose], flaks };
      const snapshot = decodeServerMessage(
        encodeSnapshot({ tick: 1, lastCommand: 1, ...own, self: actor, others: [], vehicles }),
      );
      expect(snapshot).toMatchObject({ self: actor });
      const { planes, flaks: guns } = snapshot.type === ServerMessageType.snapshot ? snapshot.vehicles : NO_VEHICLES;
      expect(planes).toMatchObject([{ id: 1, health: 220, pilotId: 5, isParked: false }]);
      expect(planes[0]?.place[1]).toBeCloseTo(planePose.place[1], 1);
      expect(guns).toMatchObject([{ id: 3, gunnerId: 9 }]);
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
    const tanks = Array.from({ length: TANK_COUNT }, () => tankPose);
    const planes = Array.from({ length: PLANE_COUNT }, () => planePose);
    const flaks = Array.from({ length: FLAK_COUNT }, (_, id) => ({ id, place: self.body.feet, gunnerId: 1 }));
    const vehicles = { tanks, planes, flaks };
    expect(encodeSnapshot({ tick: 1, lastCommand: 1, ...own, others, vehicles }).length * 30).toBeLessThan(25_000);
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
      encodeHello("Ege", Weapon.rifle),
      encodePing(1),
      encodeCommands({ seenTick: 1, commands: [{ sequence: 1, input }] }),
    ]) {
      for (let length = 0; length < packet.length; length += 1) {
        expect(() => decodeClientMessage(packet.subarray(0, length))).toThrow(MalformedPacketError);
      }
    }
    const packet = encodeRoster(roster);
    for (let length = 0; length < packet.length; length += 1) {
      expect(() => decodeServerMessage(packet.subarray(0, length))).toThrow(MalformedPacketError);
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
