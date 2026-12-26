import { describe, expect, it } from "vitest";

import type { PlayerInput, PlayerState } from "../src/movement/player.ts";
import { MalformedPacketError } from "../src/protocol/byte-reader.ts";
import { ByteWriter } from "../src/protocol/byte-writer.ts";
import {
  ClientMessageType,
  decodeClientMessage,
  encodeCommands,
  encodeHello,
  encodePing,
} from "../src/protocol/client-message.ts";
import { asSent } from "../src/protocol/quantities.ts";
import {
  decodeServerMessage,
  encodePong,
  encodeRoster,
  encodeSnapshot,
  encodeWelcome,
  ServerMessageType,
} from "../src/protocol/server-message.ts";
import { PROTOCOL_VERSION } from "../src/protocol/version.ts";

const roster = [
  { id: 0, name: "Şükrü" },
  { id: 23, name: "🎖️ Ace" },
];

const input: PlayerInput = {
  forward: -1,
  right: 1,
  yaw: 2.5,
  pitch: -1.2,
  jump: true,
  sprint: false,
  crouch: true,
};

const self: PlayerState = {
  feet: [Math.fround(12.34), 14, Math.fround(200.7)],
  velocity: [Math.fround(-4.5), Math.fround(0.1), 0],
  isGrounded: true,
  isCrouched: false,
};

describe("messages arrive as they were sent", () => {
  it("from the client", () => {
    expect(decodeClientMessage(encodeHello("Şükrü"))).toEqual({ type: ClientMessageType.hello, name: "Şükrü" });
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
});

describe("commands", () => {
  it("arrive numbered and with exactly the input that was predicted with", () => {
    const sent = [5, 6].map((sequence) => ({ sequence, input: asSent({ ...input, forward: sequence - 5 }) }));
    expect(decodeClientMessage(encodeCommands(sent))).toEqual({ type: ClientMessageType.commands, commands: sent });
  });

  it.each([0, 1, -1, Math.PI, -Math.PI, 40, -40])("keep an angle of %d to a hundredth of a degree", (angle) => {
    const { yaw } = asSent({ ...input, yaw: angle });
    expect(Math.cos(yaw - angle)).toBeCloseTo(1, 7);
    expect(Math.abs(yaw)).toBeLessThanOrEqual(Math.PI);
  });
});

describe("snapshots", () => {
  it("carry the receiver exactly and the others to a centimetre", () => {
    const pose = { id: 23, feet: [255.9, 0, 511.99] as const, yaw: 0, pitch: 0, isCrouched: true };
    const packet = encodeSnapshot({ tick: 9, lastCommand: 8, self, others: [pose, { ...pose, id: 0 }] });
    const snapshot = decodeServerMessage(packet);
    expect(snapshot).toMatchObject({ tick: 9, lastCommand: 8, self });
    const [first, second] = snapshot.type === ServerMessageType.snapshot ? snapshot.others : [];
    expect(first).toMatchObject({ id: 23, isCrouched: true });
    expect(second?.id).toBe(0);
    for (const [axis, metres] of pose.feet.entries()) {
      expect(Math.abs((first?.feet[axis] ?? 0) - metres)).toBeLessThan(0.006);
    }
  });

  it("stay within the download target for a full room", () => {
    const others = Array.from({ length: 23 }, (_, id) => ({
      id,
      feet: self.feet,
      yaw: 0,
      pitch: 0,
      isCrouched: false,
    }));
    expect(encodeSnapshot({ tick: 1, lastCommand: 1, self, others }).length * 30).toBeLessThan(25_000);
  });

  it("are refused with a number that is none", () => {
    const packet = encodeSnapshot({ tick: 1, lastCommand: 1, self: { ...self, feet: [Number.NaN, 0, 0] }, others: [] });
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
    for (const packet of [encodeHello("Ege"), encodePing(1), encodeCommands([{ sequence: 1, input }])]) {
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
