import type { Position } from "../movement/collision.ts";
import type { Afflictions } from "../night/afflictions.ts";
import { BOONS } from "../night/boons.ts";
import { ENGINE_STATUSES } from "../night/engines.ts";
import { FATES, type Lying, NIGHT_PHASES, type NightState, type Survivor } from "../night/night-state.ts";
import { PUDDLE_KINDS } from "../night/puddles.ts";
import { ZOMBIE_ACTIONS, ZOMBIE_KINDS, type ZombieAction, type ZombieKind } from "../night/zombie-kinds.ts";
import type { ByteReader } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { readMember, readPlace, writePlace } from "./quantities.ts";

/** How one of the dead is to be drawn. */
export type ZombiePose = {
  id: number;
  kind: ZombieKind;
  feet: Position;
  yaw: number;
  action: ZombieAction;
  hasHelmet: boolean;
  hasLegs: boolean;
  afflictions: Afflictions;
};

/** How one of the dead came to its end. `gone` leaves nothing behind. */
export const FallMeans = { shot: 0, headshot: 1, blast: 2, blade: 3, gone: 4 } as const;
export type FallMeans = (typeof FallMeans)[keyof typeof FallMeans];
const FALL_MEANS: readonly FallMeans[] = Object.values(FallMeans);

/** One of the dead lies still at last. `yaw` is the way that it was pushed. */
export type FallNews = { tick: number; zombieId: number; means: FallMeans; yaw: number };

export const ZOMBIE_POSE_BYTES = 11;
export const FALL_BYTES = 7;
const SURVIVOR_BYTES = 13;
const HEAVY_BYTES = 2;
const LYING_BYTES = 10;
const TIMED_BYTES = 5;
const DOOR_BYTES = 2;
/** What is always told, with the length of each list. */
const NIGHT_STATE_BYTES = 16;

/** What is wrong with it shares a byte with the flags. */
const Flag = { helmet: 1, legs: 2 } as const;
const AFFLICTIONS_SHIFT = 2;

const TURN = Math.PI * 2;
/** A turn in 256 steps is enough for a crowd. */
const YAW_STEPS = 0x1_00;
const REVIVAL_STEPS = 0xff;
const MOST_COUNTED = 0xff;
const SHARE_STEPS = 0xff;

export function writeZombiePose(writer: ByteWriter, pose: ZombiePose): void {
  writer.uint8(pose.id).uint8(pose.kind).uint8(pose.action);
  writePlace(writer, pose.feet);
  writeRoughYaw(writer, pose.yaw);
  writer.uint8(
    (pose.hasHelmet ? Flag.helmet : 0) | (pose.hasLegs ? Flag.legs : 0) | (pose.afflictions << AFFLICTIONS_SHIFT),
  );
}

export function readZombiePose(reader: ByteReader): ZombiePose {
  const id = reader.uint8();
  const [kind, action] = [readMember(reader, ZOMBIE_KINDS), readMember(reader, ZOMBIE_ACTIONS)];
  const [feet, yaw, flags] = [readPlace(reader), readRoughYaw(reader), reader.uint8()];
  return {
    id,
    kind,
    action,
    feet,
    yaw,
    hasHelmet: (flags & Flag.helmet) !== 0,
    hasLegs: (flags & Flag.legs) !== 0,
    afflictions: flags >> AFFLICTIONS_SHIFT,
  };
}

export function writeFall(writer: ByteWriter, { tick, zombieId, means, yaw }: FallNews): void {
  writer.uint32(tick).uint8(zombieId).uint8(means);
  writeRoughYaw(writer, yaw);
}

export function readFall(reader: ByteReader): FallNews {
  return {
    tick: reader.uint32(),
    zombieId: reader.uint8(),
    means: readMember(reader, FALL_MEANS),
    yaw: readRoughYaw(reader),
  };
}

/** The bytes of a night with so many of everything. */
export function nightStateBytes(state: NightState): number {
  const { survivors, heavies, puddles, clocks, gifts, boons, doors, engines } = state;
  return [
    NIGHT_STATE_BYTES,
    survivors.length * SURVIVOR_BYTES,
    heavies.length * HEAVY_BYTES,
    (puddles.length + gifts.length) * (LYING_BYTES + 1),
    clocks.length * LYING_BYTES,
    boons.length * TIMED_BYTES,
    doors.length * DOOR_BYTES,
    engines.length * TIMED_BYTES,
  ].reduce((sum, bytes) => sum + bytes);
}

export function writeNightState(writer: ByteWriter, state: NightState): void {
  const { phase, wave, endsAt, left, survivors, heavies, puddles, clocks, gifts, boons, doors, engines } = state;
  writer.uint8(phase).uint8(wave).uint32(endsAt).uint16(left);
  writeAll(writer, survivors, writeSurvivor);
  writeAll(writer, heavies, (_, { kind, share }) => writer.uint8(kind).uint8(Math.ceil(share * SHARE_STEPS)));
  writeAll(writer, puddles, (_, puddle) => {
    writeLying(writer.uint8(puddle.kind), puddle);
  });
  writeAll(writer, clocks, writeLying);
  writeAll(writer, gifts, (_, gift) => {
    writeLying(writer.uint8(gift.kind), gift);
  });
  writeAll(writer, boons, (_, { kind, until }) => writer.uint8(kind).uint32(until));
  writeAll(writer, doors, (_, missing) => writer.uint16(missing));
  writeAll(writer, engines, (_, { status, until }) => writer.uint8(status).uint32(until));
}

export function readNightState(reader: ByteReader): NightState {
  return {
    phase: readMember(reader, NIGHT_PHASES),
    wave: reader.uint8(),
    endsAt: reader.uint32(),
    left: reader.uint16(),
    survivors: readAll(reader, readSurvivor),
    heavies: readAll(reader, () => ({ kind: readMember(reader, ZOMBIE_KINDS), share: reader.uint8() / SHARE_STEPS })),
    puddles: readAll(reader, () => ({ kind: readMember(reader, PUDDLE_KINDS), ...readLying(reader) })),
    clocks: readAll(reader, readLying),
    gifts: readAll(reader, () => ({ kind: readMember(reader, BOONS), ...readLying(reader) })),
    boons: readAll(reader, () => ({ kind: readMember(reader, BOONS), until: reader.uint32() })),
    doors: readAll(reader, () => reader.uint16()),
    engines: readAll(reader, () => ({ status: readMember(reader, ENGINE_STATUSES), until: reader.uint32() })),
  };
}

function writeAll<Item>(
  writer: ByteWriter,
  items: readonly Item[],
  write: (writer: ByteWriter, item: Item) => unknown,
): void {
  writer.uint8(items.length);
  for (const item of items) {
    write(writer, item);
  }
}

function readAll<Item>(reader: ByteReader, read: (reader: ByteReader) => Item): Item[] {
  return Array.from({ length: reader.uint8() }, () => read(reader));
}

function writeLying(writer: ByteWriter, { place, until }: Lying): void {
  writePlace(writer, place);
  writer.uint32(until);
}

function readLying(reader: ByteReader): Lying {
  return { place: readPlace(reader), until: reader.uint32() };
}

function writeSurvivor(writer: ByteWriter, survivor: Survivor): void {
  const { playerId, points, fate, until, revival, hasHope, tuning, saltsBought } = survivor;
  writer
    .uint8(playerId)
    .uint32(points)
    .uint8(fate)
    .uint32(until)
    .uint8(Math.round(revival * REVIVAL_STEPS))
    .uint8(tuning * 2 + (hasHope ? 1 : 0))
    .uint8(Math.min(MOST_COUNTED, saltsBought));
}

function readSurvivor(reader: ByteReader): Survivor {
  const [playerId, points, fate] = [reader.uint8(), reader.uint32(), readMember(reader, FATES)];
  const [until, revival] = [reader.uint32(), reader.uint8() / REVIVAL_STEPS];
  const [bits, saltsBought] = [reader.uint8(), reader.uint8()];
  return { playerId, points, fate, until, revival, hasHope: bits % 2 === 1, tuning: Math.floor(bits / 2), saltsBought };
}

function writeRoughYaw(writer: ByteWriter, yaw: number): void {
  const steps = Math.round((yaw / TURN) * YAW_STEPS) % YAW_STEPS;
  writer.uint8(steps < 0 ? steps + YAW_STEPS : steps);
}

function readRoughYaw(reader: ByteReader): number {
  const steps = reader.uint8();
  return ((steps >= YAW_STEPS / 2 ? steps - YAW_STEPS : steps) / YAW_STEPS) * TURN;
}
