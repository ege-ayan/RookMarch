import { encodeHello, encodePing } from "@rookmarch/shared/protocol/client-message";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import { decodeServerMessage, type ServerMessage, ServerMessageType } from "@rookmarch/shared/protocol/server-message";
import { MAX_PLAYERS } from "@rookmarch/shared/rules";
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

function join(room: MatchRoom, name: string): RecordedConnection {
  const connection = new RecordedConnection();
  room.receive(connection, encodeHello(name));
  return connection;
}

describe("a match room", () => {
  it("welcomes a player and tells everyone who is there", () => {
    const room = new MatchRoom();
    const first = join(room, "Ege");
    const second = join(room, "Ada");
    expect(second.received[0]).toEqual({ type: ServerMessageType.welcome, playerId: 1, tick: 0 });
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
    const room = new MatchRoom();
    const first = join(room, "Ege");
    join(room, "Ada");
    room.leave(first);
    expect(join(room, "Can").received[0]).toMatchObject({ playerId: 0 });
    expect(room.playerCount).toBe(2);
  });

  it("answers a ping with the current tick", () => {
    const room = new MatchRoom();
    const player = join(room, "Ege");
    room.step();
    room.step();
    room.receive(player, encodePing(99));
    expect(player.received.at(-1)).toEqual({ type: ServerMessageType.pong, sentAt: 99, tick: 2 });
  });

  it("turns away a player when it is full", () => {
    const room = new MatchRoom();
    for (let count = 0; count < MAX_PLAYERS; count += 1) {
      join(room, `Player ${count}`);
    }
    expect(join(room, "Late").closedWith).toBe(CloseCode.roomFull);
    expect(room.playerCount).toBe(MAX_PLAYERS);
  });

  it("turns away an outdated client", () => {
    const connection = new RecordedConnection();
    new MatchRoom().receive(connection, Uint8Array.of(1, 255, 255));
    expect(connection.closedWith).toBe(CloseCode.outdatedClient);
  });

  it("removes a player who breaks the protocol and keeps the others", () => {
    const room = new MatchRoom();
    const honest = join(room, "Ege");
    const broken = join(room, "Ada");
    room.receive(broken, Uint8Array.of(77));
    expect(broken.closedWith).toBe(CloseCode.malformedPacket);
    expect(honest.closedWith).toBeNull();
    expect(honest.received.at(-1)).toEqual({ type: ServerMessageType.roster, players: [{ id: 0, name: "Ege" }] });
  });

  it.each(["", "   ", "a name far too long to show"])("refuses the name %j", (name) => {
    expect(join(new MatchRoom(), name).closedWith).toBe(CloseCode.malformedPacket);
  });
});
