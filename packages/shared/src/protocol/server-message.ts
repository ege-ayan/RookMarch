import { ByteReader, MalformedPacketError } from "./byte-reader.ts";
import { ByteWriter } from "./byte-writer.ts";

export const ServerMessageType = {
  welcome: 1,
  roster: 2,
  pong: 3,
} as const;
export type ServerMessageType = (typeof ServerMessageType)[keyof typeof ServerMessageType];

export type RosterEntry = { id: number; name: string };

export type ServerMessage =
  | { type: typeof ServerMessageType.welcome; playerId: number; tick: number }
  /** Everyone in the room, sent whenever someone joins or leaves. */
  | { type: typeof ServerMessageType.roster; players: RosterEntry[] }
  | { type: typeof ServerMessageType.pong; sentAt: number; tick: number };

export function encodeWelcome(playerId: number, tick: number): Uint8Array<ArrayBuffer> {
  return new ByteWriter(6).uint8(ServerMessageType.welcome).uint8(playerId).uint32(tick).finish();
}

export function encodeRoster(players: readonly RosterEntry[]): Uint8Array<ArrayBuffer> {
  const size = players.reduce((total, { name }) => total + 2 + name.length * 2, 2);
  const writer = new ByteWriter(size).uint8(ServerMessageType.roster).uint8(players.length);
  for (const { id, name } of players) {
    writer.uint8(id).text(name);
  }
  return writer.finish();
}

export function encodePong(sentAt: number, tick: number): Uint8Array<ArrayBuffer> {
  return new ByteWriter(9).uint8(ServerMessageType.pong).uint32(sentAt).uint32(tick).finish();
}

/** Throws a MalformedPacketError for anything a server of this protocol would not send. */
export function decodeServerMessage(packet: Uint8Array): ServerMessage {
  const reader = new ByteReader(packet);
  const message = readServerMessage(reader);
  reader.end();
  return message;
}

function readServerMessage(reader: ByteReader): ServerMessage {
  const type = reader.uint8();
  switch (type) {
    case ServerMessageType.welcome:
      return { type, playerId: reader.uint8(), tick: reader.uint32() };
    case ServerMessageType.roster:
      return {
        type,
        players: Array.from({ length: reader.uint8() }, () => ({ id: reader.uint8(), name: reader.text() })),
      };
    case ServerMessageType.pong:
      return { type, sentAt: reader.uint32(), tick: reader.uint32() };
    default:
      throw new MalformedPacketError(`No server message has type ${type}.`);
  }
}
