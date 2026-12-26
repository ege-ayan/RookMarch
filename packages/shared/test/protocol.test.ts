import { describe, expect, it } from "vitest";

import { MalformedPacketError } from "../src/protocol/byte-reader.ts";
import { ByteWriter } from "../src/protocol/byte-writer.ts";
import { ClientMessageType, decodeClientMessage, encodeHello, encodePing } from "../src/protocol/client-message.ts";
import {
  decodeServerMessage,
  encodePong,
  encodeRoster,
  encodeWelcome,
  ServerMessageType,
} from "../src/protocol/server-message.ts";
import { PROTOCOL_VERSION } from "../src/protocol/version.ts";

const roster = [
  { id: 0, name: "Şükrü" },
  { id: 23, name: "🎖️ Ace" },
];

describe("messages arrive as they were sent", () => {
  it("from the client", () => {
    expect(decodeClientMessage(encodeHello("Şükrü"))).toEqual({ type: ClientMessageType.hello, name: "Şükrü" });
    expect(decodeClientMessage(encodePing(4_000_000_000))).toEqual({
      type: ClientMessageType.ping,
      sentAt: 4_000_000_000,
    });
  });

  it("from the server", () => {
    expect(decodeServerMessage(encodeWelcome(7, 123_456))).toEqual({
      type: ServerMessageType.welcome,
      playerId: 7,
      tick: 123_456,
    });
    expect(decodeServerMessage(encodeRoster(roster))).toEqual({ type: ServerMessageType.roster, players: roster });
    expect(decodeServerMessage(encodePong(5, 6))).toEqual({ type: ServerMessageType.pong, sentAt: 5, tick: 6 });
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
    for (const packet of [encodeHello("Ege"), encodePing(1)]) {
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
