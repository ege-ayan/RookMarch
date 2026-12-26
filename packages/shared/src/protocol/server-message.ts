import type { Position } from "../movement/collision.ts";
import type { PlayerState } from "../movement/player.ts";
import { ByteReader, MalformedPacketError } from "./byte-reader.ts";
import { ByteWriter } from "./byte-writer.ts";
import { readAngle, readExact, readPlace, writeAngle, writeExact, writePlace } from "./quantities.ts";

export const ServerMessageType = {
  welcome: 1,
  roster: 2,
  pong: 3,
  snapshot: 4,
} as const;
export type ServerMessageType = (typeof ServerMessageType)[keyof typeof ServerMessageType];

export type RosterEntry = { id: number; name: string };

/** What a player is told when they join: who they are and where they start. */
export type Welcome = { playerId: number; tick: number; feet: Position; yaw: number };

/** How another player is to be drawn. */
export type PlayerPose = { id: number; feet: Position; yaw: number; pitch: number; isCrouched: boolean };

/** The match at one tick, as one player is told it. */
export type Snapshot = {
  tick: number;
  /** The last of the receiver's commands that `self` includes, 0 for none. */
  lastCommand: number;
  self: PlayerState;
  others: PlayerPose[];
};

export type ServerMessage =
  | ({ type: typeof ServerMessageType.welcome } & Welcome)
  /** Everyone in the room, sent whenever someone joins or leaves. */
  | { type: typeof ServerMessageType.roster; players: RosterEntry[] }
  | { type: typeof ServerMessageType.pong; sentAt: number; tick: number }
  | ({ type: typeof ServerMessageType.snapshot } & Snapshot);

const Stance = { grounded: 1, crouched: 2 } as const;

const SNAPSHOT_BYTES = 35;
const POSE_BYTES = 12;

export function encodeWelcome({ playerId, tick, feet, yaw }: Welcome): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(20).uint8(ServerMessageType.welcome).uint8(playerId).uint32(tick);
  writeExact(writer, feet);
  writeAngle(writer, yaw);
  return writer.finish();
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

export function encodeSnapshot({ tick, lastCommand, self, others }: Snapshot): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(SNAPSHOT_BYTES + others.length * POSE_BYTES)
    .uint8(ServerMessageType.snapshot)
    .uint32(tick)
    .uint32(lastCommand);
  writeExact(writer, self.feet);
  writeExact(writer, self.velocity);
  writer.uint8((self.isGrounded ? Stance.grounded : 0) | (self.isCrouched ? Stance.crouched : 0)).uint8(others.length);
  for (const { id, feet, yaw, pitch, isCrouched } of others) {
    writer.uint8(id);
    writePlace(writer, feet);
    writeAngle(writer, yaw);
    writeAngle(writer, pitch);
    writer.uint8(isCrouched ? Stance.crouched : 0);
  }
  return writer.finish();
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
      return {
        type,
        playerId: reader.uint8(),
        tick: reader.uint32(),
        feet: readExact(reader),
        yaw: readAngle(reader),
      };
    case ServerMessageType.roster:
      return {
        type,
        players: Array.from({ length: reader.uint8() }, () => ({ id: reader.uint8(), name: reader.text() })),
      };
    case ServerMessageType.pong:
      return { type, sentAt: reader.uint32(), tick: reader.uint32() };
    case ServerMessageType.snapshot:
      return {
        type,
        tick: reader.uint32(),
        lastCommand: reader.uint32(),
        self: readState(reader),
        others: Array.from({ length: reader.uint8() }, () => readPose(reader)),
      };
    default:
      throw new MalformedPacketError(`No server message has type ${type}.`);
  }
}

function readState(reader: ByteReader): PlayerState {
  const feet = readExact(reader);
  const velocity = readExact(reader);
  const stance = reader.uint8();
  return {
    feet,
    velocity,
    isGrounded: (stance & Stance.grounded) !== 0,
    isCrouched: (stance & Stance.crouched) !== 0,
  };
}

function readPose(reader: ByteReader): PlayerPose {
  return {
    id: reader.uint8(),
    feet: readPlace(reader),
    yaw: readAngle(reader),
    pitch: readAngle(reader),
    isCrouched: (reader.uint8() & Stance.crouched) !== 0,
  };
}
