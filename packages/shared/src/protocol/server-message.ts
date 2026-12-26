import type { RifleState } from "../combat/rifle.ts";
import type { Soldier } from "../combat/soldier.ts";
import type { Position } from "../movement/collision.ts";
import type { PlayerState } from "../movement/player.ts";
import { Team } from "../team.ts";
import { ByteReader, MalformedPacketError } from "./byte-reader.ts";
import { ByteWriter } from "./byte-writer.ts";
import { readAngle, readExact, readPlace, writeAngle, writeExact, writePlace } from "./quantities.ts";

export const ServerMessageType = {
  welcome: 1,
  roster: 2,
  pong: 3,
  snapshot: 4,
  shot: 5,
  hit: 6,
  hurt: 7,
  kill: 8,
  spawn: 9,
} as const;
export type ServerMessageType = (typeof ServerMessageType)[keyof typeof ServerMessageType];

export type RosterEntry = { id: number; name: string; team: Team };

/** What a player is told when they join: who they are and where they start. */
export type Welcome = { playerId: number; tick: number; feet: Position; yaw: number };

/** How another player is to be drawn. */
export type PlayerPose = { id: number; feet: Position; yaw: number; pitch: number } & PoseFlags;

type PoseFlags = { isCrouched: boolean; isAiming: boolean; isAlive: boolean };

/** Someone else has fired. */
export type ShotNews = { tick: number; shooterId: number; from: Position; yaw: number; pitch: number };

/** The receiver has hit someone. */
export type HitNews = { isHeadshot: boolean; isKill: boolean };

export type KillNews = { killerId: number; victimId: number; isHeadshot: boolean };

/** The match at one tick, as one player is told it. */
export type Snapshot = {
  tick: number;
  /** The last of the receiver's commands that `self` includes, 0 for none. */
  lastCommand: number;
  self: Soldier;
  health: number;
  /** Ticks until the receiver is back in the match, 0 while they live. */
  respawnTicks: number;
  others: PlayerPose[];
};

export type ServerMessage =
  | ({ type: typeof ServerMessageType.welcome } & Welcome)
  /** Everyone in the room, sent whenever someone joins or leaves. */
  | { type: typeof ServerMessageType.roster; players: RosterEntry[] }
  | { type: typeof ServerMessageType.pong; sentAt: number; tick: number }
  | ({ type: typeof ServerMessageType.snapshot } & Snapshot)
  | ({ type: typeof ServerMessageType.shot } & ShotNews)
  | ({ type: typeof ServerMessageType.hit } & HitNews)
  /** The receiver was hit, by someone who fired from here. */
  | { type: typeof ServerMessageType.hurt; from: Position }
  | ({ type: typeof ServerMessageType.kill } & KillNews)
  /** The receiver is back in the match and looks towards `yaw`. */
  | { type: typeof ServerMessageType.spawn; yaw: number };

const Flag = { grounded: 1, crouched: 2, aiming: 4, alive: 8, triggerFree: 16, headshot: 32, kill: 64 } as const;

const SNAPSHOT_BYTES = 41;
const POSE_BYTES = 12;

export function encodeWelcome({ playerId, tick, feet, yaw }: Welcome): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(20).uint8(ServerMessageType.welcome).uint8(playerId).uint32(tick);
  writeExact(writer, feet);
  writeAngle(writer, yaw);
  return writer.finish();
}

export function encodeRoster(players: readonly RosterEntry[]): Uint8Array<ArrayBuffer> {
  const size = players.reduce((total, { name }) => total + 3 + name.length * 2, 2);
  const writer = new ByteWriter(size).uint8(ServerMessageType.roster).uint8(players.length);
  for (const { id, name, team } of players) {
    writer.uint8(id).uint8(team).text(name);
  }
  return writer.finish();
}

export function encodePong(sentAt: number, tick: number): Uint8Array<ArrayBuffer> {
  return new ByteWriter(9).uint8(ServerMessageType.pong).uint32(sentAt).uint32(tick).finish();
}

export function encodeSnapshot(snapshot: Snapshot): Uint8Array<ArrayBuffer> {
  const { tick, lastCommand, self, health, respawnTicks, others } = snapshot;
  const writer = new ByteWriter(SNAPSHOT_BYTES + others.length * POSE_BYTES)
    .uint8(ServerMessageType.snapshot)
    .uint32(tick)
    .uint32(lastCommand);
  writeSoldier(writer, self);
  writer.uint8(health).uint16(respawnTicks).uint8(others.length);
  for (const { id, feet, yaw, pitch, isCrouched, isAiming, isAlive } of others) {
    writer.uint8(id);
    writePlace(writer, feet);
    writeAngle(writer, yaw);
    writeAngle(writer, pitch);
    writer.uint8((isCrouched ? Flag.crouched : 0) | (isAiming ? Flag.aiming : 0) | (isAlive ? Flag.alive : 0));
  }
  return writer.finish();
}

export function encodeShot({ tick, shooterId, from, yaw, pitch }: ShotNews): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(16).uint8(ServerMessageType.shot).uint32(tick).uint8(shooterId);
  writePlace(writer, from);
  writeAngle(writer, yaw);
  writeAngle(writer, pitch);
  return writer.finish();
}

export function encodeHit({ isHeadshot, isKill }: HitNews): Uint8Array<ArrayBuffer> {
  const flags = (isHeadshot ? Flag.headshot : 0) | (isKill ? Flag.kill : 0);
  return new ByteWriter(2).uint8(ServerMessageType.hit).uint8(flags).finish();
}

export function encodeHurt(from: Position): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(7).uint8(ServerMessageType.hurt);
  writePlace(writer, from);
  return writer.finish();
}

export function encodeKill({ killerId, victimId, isHeadshot }: KillNews): Uint8Array<ArrayBuffer> {
  return new ByteWriter(4)
    .uint8(ServerMessageType.kill)
    .uint8(killerId)
    .uint8(victimId)
    .uint8(isHeadshot ? Flag.headshot : 0)
    .finish();
}

export function encodeSpawn(yaw: number): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(3).uint8(ServerMessageType.spawn);
  writeAngle(writer, yaw);
  return writer.finish();
}

function writeSoldier(writer: ByteWriter, { body, rifle, isAlive }: Soldier): void {
  writeExact(writer, body.feet);
  writeExact(writer, body.velocity);
  writer
    .uint8(
      (body.isGrounded ? Flag.grounded : 0) |
        (body.isCrouched ? Flag.crouched : 0) |
        (isAlive ? Flag.alive : 0) |
        (rifle.isTriggerFree ? Flag.triggerFree : 0),
    )
    .uint8(rifle.rounds)
    .uint8(rifle.waitTicks)
    .uint8(rifle.reloadTicks);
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
        players: Array.from({ length: reader.uint8() }, () => ({
          id: reader.uint8(),
          team: readTeam(reader),
          name: reader.text(),
        })),
      };
    case ServerMessageType.pong:
      return { type, sentAt: reader.uint32(), tick: reader.uint32() };
    case ServerMessageType.snapshot:
      return {
        type,
        tick: reader.uint32(),
        lastCommand: reader.uint32(),
        self: readSoldier(reader),
        health: reader.uint8(),
        respawnTicks: reader.uint16(),
        others: Array.from({ length: reader.uint8() }, () => readPose(reader)),
      };
    case ServerMessageType.shot:
      return {
        type,
        tick: reader.uint32(),
        shooterId: reader.uint8(),
        from: readPlace(reader),
        yaw: readAngle(reader),
        pitch: readAngle(reader),
      };
    case ServerMessageType.hit: {
      const flags = reader.uint8();
      return { type, isHeadshot: (flags & Flag.headshot) !== 0, isKill: (flags & Flag.kill) !== 0 };
    }
    case ServerMessageType.hurt:
      return { type, from: readPlace(reader) };
    case ServerMessageType.kill:
      return {
        type,
        killerId: reader.uint8(),
        victimId: reader.uint8(),
        isHeadshot: (reader.uint8() & Flag.headshot) !== 0,
      };
    case ServerMessageType.spawn:
      return { type, yaw: readAngle(reader) };
    default:
      throw new MalformedPacketError(`No server message has type ${type}.`);
  }
}

function readTeam(reader: ByteReader): Team {
  return reader.uint8() === Team.allies ? Team.allies : Team.axis;
}

function readSoldier(reader: ByteReader): Soldier {
  const feet = readExact(reader);
  const velocity = readExact(reader);
  const flags = reader.uint8();
  const isSet = (flag: number): boolean => (flags & flag) !== 0;
  const body: PlayerState = {
    feet,
    velocity,
    isGrounded: isSet(Flag.grounded),
    isCrouched: isSet(Flag.crouched),
  };
  const rifle: RifleState = {
    rounds: reader.uint8(),
    waitTicks: reader.uint8(),
    reloadTicks: reader.uint8(),
    isTriggerFree: isSet(Flag.triggerFree),
  };
  return { body, rifle, isAlive: isSet(Flag.alive) };
}

function readPose(reader: ByteReader): PlayerPose {
  const pose = { id: reader.uint8(), feet: readPlace(reader), yaw: readAngle(reader), pitch: readAngle(reader) };
  const flags = reader.uint8();
  return {
    ...pose,
    isCrouched: (flags & Flag.crouched) !== 0,
    isAiming: (flags & Flag.aiming) !== 0,
    isAlive: (flags & Flag.alive) !== 0,
  };
}
