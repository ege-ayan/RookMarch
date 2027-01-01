import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { FULL_HEALTH, idle } from "@rookmarch/shared/combat/soldier";
import { Hour } from "@rookmarch/shared/maps/hour";
import { type PlayerInput, Slot } from "@rookmarch/shared/movement/player";
import {
  encodeArrival,
  encodeChunkRequest,
  encodeCommands,
  encodeHello,
  encodeOrder,
  encodePing,
  encodeRespawn,
} from "@rookmarch/shared/protocol/client-message";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import { OrderType } from "@rookmarch/shared/protocol/room-messages";
import {
  decodeServerMessage,
  HitPart,
  KillMeans,
  type ServerMessage,
  ServerMessageType,
  type Snapshot,
} from "@rookmarch/shared/protocol/server-message";
import { USUAL_LENGTH } from "@rookmarch/shared/room-plan";
import { MAX_PLAYERS, Mode, RESPAWN_TICKS, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import type { Stock } from "@rookmarch/shared/vehicles/arrival";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Arena } from "../src/match/arena.ts";
import type { Connection } from "../src/match/match.ts";
import { Room, type Visit } from "../src/match/room.ts";

class RecordedConnection implements Connection {
  readonly received: ServerMessage[] = [];
  closedWith: CloseCode | null = null;

  send(packet: Uint8Array): void {
    this.received.push(decodeServerMessage(packet));
  }

  close(code: CloseCode): void {
    this.closedWith = code;
  }
}

const map = { ...VILLAGE, ground: () => 28, cars: [] };

function levelGround(): VoxelWorld {
  const world = new VoxelWorld(map.ground);
  world.fill({ from: [0, 0, 0], to: [WORLD_BLOCKS.x, 28, WORLD_BLOCKS.z] }, Material.soil);
  return world;
}

function openRoom(world = levelGround(), visited: (visit: Visit) => void = () => undefined): Room {
  const arena = new Arena({ map, world });
  return new Room({
    hasHost: false,
    settings: {
      ...{ mode: Mode.battle, map: map.id, hour: Hour.day, nightAct: 1 },
      ...{ hasFriendlyFire: false, isOpen: false, ...USUAL_LENGTH },
    },
    bots: [],
    arenaOf: () => arena,
    random: Math.random,
    visited,
  });
}

/** Both teams start on a rise, from which they see each other over the tanks in between. */
function openHillyRoom(): Room {
  const hills = levelGround();
  for (const x of [420, 581]) {
    hills.fill({ from: [x, 28, 240], to: [x + 8, 35, 394] }, Material.soil);
  }
  return openRoom(hills);
}

function worldOf({ match }: Room): VoxelWorld {
  if (match === null) {
    throw new Error("Nobody plays here.");
  }
  return match.world;
}

const still = idle({ yaw: -Math.PI / 2, pitch: 0 }, { isCrouched: false });
const walk: PlayerInput = { ...still, forward: 1 };

function join(room: Room, name: string, trade: Trade = Trade.rifleman): RecordedConnection {
  const connection = new RecordedConnection();
  room.receive(connection, encodeHello(name, PRESETS[trade]));
  return connection;
}

/** Joins and chooses at once. The next tick puts them on their feet. */
function joinOnFoot(room: Room, name: string, trade: Trade = Trade.rifleman): RecordedConnection {
  const connection = join(room, name, trade);
  room.receive(connection, encodeRespawn());
  return connection;
}

/** What a player has last been told of the vehicles that they could come in. */
function lastStocks({ received }: RecordedConnection): readonly Stock[] {
  return received.flatMap((message) => (message.type === ServerMessageType.stock ? [message.stocks] : [])).at(-1) ?? [];
}

function lastSnapshot({ received }: RecordedConnection): Snapshot {
  const snapshot = received.findLast((message) => message.type === ServerMessageType.snapshot);
  if (snapshot === undefined) {
    throw new Error("There was no snapshot.");
  }
  return snapshot;
}

function lastRoster({ received }: RecordedConnection): ServerMessage | undefined {
  return received.findLast(({ type }) => type === ServerMessageType.roster);
}

/** Looks at the chest of the only other player and fires every half a second, for this many ticks. */
function shootAt(room: Room, shooter: RecordedConnection, first: number, ticks: number): void {
  for (let sequence = first; sequence < first + ticks; sequence += 1) {
    const { self, others, tick } = lastSnapshot(shooter);
    const [from, to] = [self.soldier.body.feet, others[0]?.feet ?? [0, 0, 0]];
    const [x, z] = [to[0] - from[0], to[2] - from[2]];
    const look = { yaw: Math.atan2(-x, -z), pitch: Math.atan2(1.25 - 1.62, Math.hypot(x, z)) };
    const input = { ...still, ...look, aim: true, fire: sequence % 30 === 0 };
    room.receive(shooter, encodeCommands({ seenTick: tick, commands: [{ sequence, input }] }));
    room.step();
  }
}

describe("a room of quick play", () => {
  it("welcomes a player and tells everyone who is there", () => {
    const room = openRoom();
    const first = join(room, "Ege");
    const second = join(room, "Ada");
    expect(second.received[1]).toMatchObject({ type: ServerMessageType.welcome, playerId: 1, tick: 0 });
    const everyone = {
      type: ServerMessageType.roster,
      players: [
        { id: 0, name: "Ege", team: Team.allies, isBot: false, trade: Trade.rifleman },
        { id: 1, name: "Ada", team: Team.axis, isBot: false, trade: Trade.rifleman },
      ],
    };
    expect(lastRoster(first)).toEqual(everyone);
    expect(lastRoster(second)).toEqual(everyone);
    expect(first.received.at(-1)).toMatchObject({ type: ServerMessageType.standings, scores: [{}, {}] });
  });

  it("tells who joins later what is broken, and everyone what it adds up to", () => {
    const room = openRoom();
    const first = joinOnFoot(room, "Ege", Trade.tankHunter);
    for (let sequence = 1; sequence <= 200; sequence += 1) {
      const input = { ...still, pitch: -0.3, slot: Slot.first, fire: sequence % 2 === 0 };
      room.receive(first, encodeCommands({ seenTick: 0, commands: [{ sequence, input }] }));
      room.step();
    }
    expect(first.received.some(({ type }) => type === ServerMessageType.burst)).toBe(true);
    const [chunk = -1] = worldOf(room).changedChunks;
    const damage = { type: ServerMessageType.chunkChanges, chunk, changes: worldOf(room).changesTo(chunk) };
    const second = join(room, "Ada");
    expect(second.received[2]).toEqual(damage);
    expect(first.received).toContainEqual({
      type: ServerMessageType.chunkChecksum,
      chunk,
      checksum: worldOf(room).checksum(chunk),
    });
    room.receive(first, encodeChunkRequest(chunk));
    expect(first.received.at(-1)).toEqual(damage);
  });

  it("gives whoever asks for the weapons of another army what a rifleman of theirs has", () => {
    const room = openRoom();
    const [marksman, cheat] = [PRESETS[Trade.marksman], new RecordedConnection()];
    join(room, "Ege", Trade.marksman);
    room.receive(cheat, encodeHello("Ada", { ...marksman, [Team.axis]: marksman[Team.comintern] }));
    expect(lastRoster(cheat)).toMatchObject({ players: [{ trade: Trade.marksman }, { trade: Trade.rifleman }] });
  });

  it("gives a freed id to the next player", () => {
    const room = openRoom();
    const first = join(room, "Ege");
    join(room, "Ada");
    room.leave(first);
    expect(join(room, "Can").received[1]).toMatchObject({ playerId: 0 });
    expect(room.playerCount).toBe(2);
  });

  it("answers a ping with the current tick", () => {
    const room = openRoom();
    const player = join(room, "Ege");
    room.step();
    room.step();
    room.receive(player, encodePing(99));
    expect(player.received.at(-1)).toEqual({ type: ServerMessageType.pong, sentAt: 99, tick: 2 });
  });

  it("moves a player by their commands and shows it to them and to the others", () => {
    const room = openRoom();
    const walker = joinOnFoot(room, "Ege");
    const watcher = joinOnFoot(room, "Ada");
    for (let sequence = 1; sequence <= 60; sequence += 1) {
      room.receive(walker, encodeCommands({ seenTick: 0, commands: [{ sequence, input: walk }] }));
      room.step();
    }
    const [own, seen] = [lastSnapshot(walker), lastSnapshot(watcher)];
    expect(own).toMatchObject({ tick: 60, lastCommand: 60, self: { soldier: { body: { isGrounded: true } } } });
    expect(own.self.soldier.body.feet[0]).toBeCloseTo(212 + 4.3, 0);
    expect(own.others.map(({ id }) => id)).toEqual([1]);
    expect(seen.others[0]?.id).toBe(0);
    expect(seen.others[0]?.feet[0]).toBeCloseTo(own.self.soldier.body.feet[0], 1);
    expect(seen.lastCommand).toBe(0);
  });

  it("lets a player shoot another, who dies and comes back", () => {
    const room = openHillyRoom();
    const shooter = joinOnFoot(room, "Ege");
    const victim = joinOnFoot(room, "Ada");
    room.step();
    room.step();
    shootAt(room, shooter, 1, 40);
    expect(lastSnapshot(victim).health).toBe(FULL_HEALTH - 49);
    expect(victim.received.some(({ type }) => type === ServerMessageType.shot)).toBe(true);
    expect(victim.received.some(({ type }) => type === ServerMessageType.hurt)).toBe(true);
    shootAt(room, shooter, 41, 60);
    const kill = {
      type: ServerMessageType.kill,
      killerId: 0,
      victimId: 1,
      means: KillMeans.shot,
      weapon: Weapon.garand,
    };
    expect(victim.received).toContainEqual(kill);
    // Only the dead tell how much a shot has done to them.
    const hit = { type: ServerMessageType.hit, part: HitPart.body, isKill: true, damage: 0 };
    expect(shooter.received).toContainEqual(hit);
    expect(lastSnapshot(victim)).toMatchObject({ health: 0, self: { soldier: { isAlive: false } } });
    expect(lastSnapshot(shooter).others[0]?.isAlive).toBe(false);
    room.receive(victim, encodeRespawn());
    for (let tick = 0; tick < RESPAWN_TICKS; tick += 1) {
      room.step();
    }
    expect(victim.received.some(({ type }) => type === ServerMessageType.spawn)).toBe(true);
    expect(lastSnapshot(victim)).toMatchObject({
      health: FULL_HEALTH,
      respawnTicks: 0,
      self: { soldier: { isAlive: true } },
    });
  });

  it("lets people choose first what to come in, and tells them what there is", () => {
    const room = openRoom();
    const driver = join(room, "Ege");
    const watcher = join(room, "Ada");
    for (let tick = 0; tick < 6; tick += 1) {
      room.step();
    }
    expect(lastSnapshot(watcher)).toMatchObject({ health: 0, others: [], vehicles: { tanks: [], planes: [] } });
    const pershing = { type: VehicleKind.tank, kind: TankKind.heavy, make: Team.allies };
    expect(lastStocks(driver)).toContainEqual({ model: pershing, ready: 1, total: 1, nextAt: null });
    room.receive(driver, encodeArrival({ type: VehicleKind.tank, kind: TankKind.heavy }));
    room.receive(driver, encodeRespawn());
    for (let tick = 0; tick < 6; tick += 1) {
      room.step();
    }
    expect(lastSnapshot(watcher).vehicles.tanks).toMatchObject([{ driverId: 0, kind: TankKind.heavy }]);
    expect(lastStocks(driver)).toContainEqual({ model: pershing, ready: 0, total: 1, nextAt: null });
  });

  it("brings nobody back who has not asked for it", () => {
    const room = openRoom();
    const patient = join(room, "Ege");
    for (let tick = 0; tick < 60 * 13; tick += 1) {
      room.step();
    }
    expect(lastSnapshot(patient)).toMatchObject({ health: 0, respawnTicks: 0 });
    room.receive(patient, encodeRespawn());
    for (let tick = 0; tick < 6; tick += 1) {
      room.step();
    }
    expect(lastSnapshot(patient)).toMatchObject({ health: FULL_HEALTH, respawnTicks: 0 });
  });

  it("sends somebody away of whom it has heard nothing for a minute and a half", () => {
    const room = openRoom();
    const [here, gone] = [join(room, "Ege"), join(room, "Ada")];
    for (let tick = 0; tick <= 90 * TICKS_PER_SECOND; tick += 1) {
      if (tick % TICKS_PER_SECOND === 0) {
        room.receive(here, encodePing(tick));
      }
      expect(gone.closedWith).toBeNull();
      room.step();
    }
    expect(gone.closedWith).toBe(CloseCode.silent);
    expect(here.closedWith).toBeNull();
    expect(room.playerCount).toBe(1);
  });

  it("lets whoever was cut off come back to their friends, as long as that is fair", () => {
    const room = openRoom();
    const sideOf = (name: string): Team | undefined => {
      const roster = lastRoster(ege);
      return roster?.type === ServerMessageType.roster
        ? roster.players.find((player) => player.name === name)?.team
        : undefined;
    };
    const ege = join(room, "Ege");
    const [ada] = ["Ada", "Cem", "Ida"].map((name) => join(room, name));
    expect(sideOf("Ada")).toBe(Team.axis);
    room.leave(ada ?? ege);
    join(room, "Joe");
    // Anybody else would be sent to the other side now.
    join(room, "Ada");
    expect(sideOf("Ada")).toBe(Team.axis);
  });

  it("counts how long somebody stayed, and when they went into battle", () => {
    const visits: Visit[] = [];
    const room = openRoom(levelGround(), (visit) => {
      visits.push(visit);
    });
    const [fighting, watching] = [join(room, "Ege"), join(room, "Ada")];
    for (let tick = 0; tick < TICKS_PER_SECOND * 2; tick += 1) {
      if (tick === TICKS_PER_SECOND) {
        room.receive(fighting, encodeRespawn());
      }
      room.step();
    }
    room.leave(watching);
    room.leave(fighting);
    const [spectator, busy] = visits;
    expect(spectator).toMatchObject({ secondsToBattle: null, matches: 0 });
    expect(busy?.seconds).toBeCloseTo(2);
    expect(busy?.secondsToBattle).toBeCloseTo(1);
  });

  it("sends somebody away for good once more than half of the others want that", () => {
    const room = openRoom();
    const [pest, one, two, three] = ["Pest", "Ege", "Ada", "Cem"].map((name) => join(room, name));
    if (pest === undefined || one === undefined || two === undefined || three === undefined) {
      throw new Error("Somebody is missing.");
    }
    const against = (voter: RecordedConnection, id: number | null): void => {
      room.receive(voter, encodeOrder({ order: OrderType.vote, id }));
    };
    against(one, 0);
    // Nobody has two votes.
    against(one, 0);
    against(pest, 1);
    expect(pest.closedWith).toBeNull();
    against(one, null);
    against(two, 0);
    expect(pest.closedWith).toBeNull();
    against(three, 0);
    expect(pest.closedWith).toBe(CloseCode.votedOut);
    expect(join(room, "Pest").closedWith).toBe(CloseCode.votedOut);
    expect(room.playerCount).toBe(3);
  });

  it("turns away whoever sends commands before saying hello or out of order", () => {
    const room = openRoom();
    const stranger = new RecordedConnection();
    room.receive(stranger, encodeCommands({ seenTick: 0, commands: [{ sequence: 1, input: walk }] }));
    expect(stranger.closedWith).toBe(CloseCode.malformedPacket);
    const player = join(room, "Ege");
    room.receive(player, encodeCommands({ seenTick: 0, commands: [{ sequence: 2, input: walk }] }));
    expect(player.closedWith).toBe(CloseCode.malformedPacket);
  });

  it("turns away a player when it is full", () => {
    const room = openRoom();
    for (let count = 0; count < MAX_PLAYERS; count += 1) {
      join(room, `Player ${count}`);
    }
    expect(join(room, "Late").closedWith).toBe(CloseCode.roomFull);
    expect(room.playerCount).toBe(MAX_PLAYERS);
  });

  it("turns away an outdated client", () => {
    const connection = new RecordedConnection();
    openRoom().receive(connection, Uint8Array.of(1, 255, 255));
    expect(connection.closedWith).toBe(CloseCode.outdatedClient);
  });

  it("removes a player who breaks the protocol and keeps the others", () => {
    const room = openRoom();
    const honest = join(room, "Ege");
    const broken = join(room, "Ada");
    room.receive(broken, Uint8Array.of(77));
    expect(broken.closedWith).toBe(CloseCode.malformedPacket);
    expect(honest.closedWith).toBeNull();
    expect(lastRoster(honest)).toEqual({
      type: ServerMessageType.roster,
      players: [{ id: 0, name: "Ege", team: Team.allies, isBot: false, trade: Trade.rifleman }],
    });
  });

  it.each(["", "   ", "a name far too long to show"])("refuses the name %j", (name) => {
    expect(join(openRoom(), name).closedWith).toBe(CloseCode.malformedPacket);
  });

  it("asks for another name instead of showing a foul one", () => {
    const room = openRoom();
    const honest = join(room, "Ege");
    expect(join(room, "Fuck You").closedWith).toBe(CloseCode.nameRefused);
    expect(lastRoster(honest)).toEqual({
      type: ServerMessageType.roster,
      players: [{ id: 0, name: "Ege", team: Team.allies, isBot: false, trade: Trade.rifleman }],
    });
  });
});
