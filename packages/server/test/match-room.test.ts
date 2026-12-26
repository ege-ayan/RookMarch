import type { PlayerInput } from "@rookmarch/shared/movement/player";
import { encodeCommands, encodeHello, encodePing } from "@rookmarch/shared/protocol/client-message";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import { decodeServerMessage, type ServerMessage, ServerMessageType } from "@rookmarch/shared/protocol/server-message";
import { MAX_PLAYERS } from "@rookmarch/shared/rules";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { type Connection, MatchRoom } from "../src/match/match-room.ts";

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

const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [512, 28, 512] }, Material.soil);

function openRoom(): MatchRoom {
  return new MatchRoom(world);
}

const walk: PlayerInput = {
  forward: 1,
  right: 0,
  yaw: -Math.PI / 2,
  pitch: 0,
  jump: false,
  sprint: false,
  crouch: false,
};

function join(room: MatchRoom, name: string): RecordedConnection {
  const connection = new RecordedConnection();
  room.receive(connection, encodeHello(name));
  return connection;
}

describe("a match room", () => {
  it("welcomes a player and tells everyone who is there", () => {
    const room = openRoom();
    const first = join(room, "Ege");
    const second = join(room, "Ada");
    expect(second.received[0]).toMatchObject({ type: ServerMessageType.welcome, playerId: 1, tick: 0 });
    const everyone = {
      type: ServerMessageType.roster,
      players: [
        { id: 0, name: "Ege" },
        { id: 1, name: "Ada" },
      ],
    };
    expect(first.received.at(-1)).toEqual(everyone);
    expect(second.received.at(-1)).toEqual(everyone);
  });

  it("gives a freed id to the next player", () => {
    const room = openRoom();
    const first = join(room, "Ege");
    join(room, "Ada");
    room.leave(first);
    expect(join(room, "Can").received[0]).toMatchObject({ playerId: 0 });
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
    const walker = join(room, "Ege");
    const watcher = join(room, "Ada");
    for (let sequence = 1; sequence <= 60; sequence += 1) {
      room.receive(walker, encodeCommands([{ sequence, input: walk }]));
      room.step();
    }
    const [own, seen] = [walker.received.at(-1), watcher.received.at(-1)];
    if (own?.type !== ServerMessageType.snapshot || seen?.type !== ServerMessageType.snapshot) {
      throw new Error("The last packet is no snapshot.");
    }
    expect(own).toMatchObject({ tick: 60, lastCommand: 60, self: { isGrounded: true } });
    expect(own.self.feet[0]).toBeCloseTo(84 + 4.3, 0);
    expect(own.others.map(({ id }) => id)).toEqual([1]);
    expect(seen.others[0]?.id).toBe(0);
    expect(seen.others[0]?.feet[0]).toBeCloseTo(own.self.feet[0], 1);
    expect(seen.lastCommand).toBe(0);
  });

  it("turns away whoever sends commands before saying hello or out of order", () => {
    const room = openRoom();
    const stranger = new RecordedConnection();
    room.receive(stranger, encodeCommands([{ sequence: 1, input: walk }]));
    expect(stranger.closedWith).toBe(CloseCode.malformedPacket);
    const player = join(room, "Ege");
    room.receive(player, encodeCommands([{ sequence: 2, input: walk }]));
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
    expect(honest.received.at(-1)).toEqual({ type: ServerMessageType.roster, players: [{ id: 0, name: "Ege" }] });
  });

  it.each(["", "   ", "a name far too long to show"])("refuses the name %j", (name) => {
    expect(join(openRoom(), name).closedWith).toBe(CloseCode.malformedPacket);
  });
});
