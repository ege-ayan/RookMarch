import { BEARINGS } from "../last-stand/bearing.ts";
import { DEVICE_KINDS, type StandDevice } from "../last-stand/devices.ts";
import { type Defender, STAND_PHASES, type StandDrop, type StandState } from "../last-stand/stand-state.ts";
import { FATES } from "../night/night-state.ts";
import type { ByteReader } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { readAngle, readMember, readPlace, writeAngle, writePlace } from "./quantities.ts";

const STATE_BYTES = 23;
const DROP_BYTES = 10;
const CACHE_BYTES = 6;
const DEVICE_BYTES = 15;
const DEFENDER_BYTES = 8;
const SHARE_STEPS = 0xff;

export function standStateBytes({ defenders, drop, caches, devices }: StandState): number {
  const things = caches.length * CACHE_BYTES + devices.length * DEVICE_BYTES + (drop === null ? 0 : DROP_BYTES);
  return STATE_BYTES + things + defenders.length * DEFENDER_BYTES;
}

export function writeStandState(writer: ByteWriter, state: StandState): void {
  const { phase, leg, push, endsAt, dawnAt, bearings, rushes, rushAt, overrun, defenders } = state;
  const { drop, parts, caches, devices } = state;
  const sides = bearings.reduce<number>((bits, bearing) => bits | (1 << bearing), 0);
  writer.uint8(phase).uint8(leg).uint8(push).uint32(endsAt).uint32(dawnAt).uint8(sides);
  writer
    .uint8(Math.round(overrun * SHARE_STEPS))
    .uint8(rushes)
    .uint32(rushAt);
  writer.uint8(drop === null ? 0 : 1).uint8(defenders.length);
  writer.uint8(parts).uint8(caches.length).uint8(devices.length);
  for (const { playerId, fate, until, revival, hasHope } of defenders) {
    writer.uint8(playerId).uint8(fate).uint32(until);
    writer.uint8(Math.round(revival * SHARE_STEPS)).uint8(hasHope ? 1 : 0);
  }
  if (drop !== null) {
    writePlace(writer, drop.place);
    writer.uint32(drop.landsAt);
  }
  for (const place of caches) {
    writePlace(writer, place);
  }
  for (const { id, kind, place, yaw, condition, readyAt } of devices) {
    writer.uint8(id).uint8(kind);
    writePlace(writer, place);
    writeAngle(writer, yaw);
    writer.uint8(Math.round(condition * SHARE_STEPS)).uint32(readyAt);
  }
}

export function readStandState(reader: ByteReader): StandState {
  const phase = readMember(reader, STAND_PHASES);
  const [leg, push] = [reader.uint8(), reader.uint8()];
  const [endsAt, dawnAt, sides] = [reader.uint32(), reader.uint32(), reader.uint8()];
  const [overrun, rushes, rushAt] = [reader.uint8() / SHARE_STEPS, reader.uint8(), reader.uint32()];
  const [hasDrop, people] = [reader.uint8() === 1, reader.uint8()];
  const [parts, boxes, things] = [reader.uint8(), reader.uint8(), reader.uint8()];
  const defenders = Array.from({ length: people }, () => readDefender(reader));
  return {
    ...{ phase, leg, push, parts, endsAt, dawnAt, rushes, rushAt, overrun, defenders },
    bearings: BEARINGS.filter((bearing) => (sides & (1 << bearing)) !== 0),
    drop: hasDrop ? readDrop(reader) : null,
    caches: Array.from({ length: boxes }, () => readPlace(reader)),
    devices: Array.from({ length: things }, () => readDevice(reader)),
  };
}

function readDrop(reader: ByteReader): StandDrop {
  return { place: readPlace(reader), landsAt: reader.uint32() };
}

function readDevice(reader: ByteReader): StandDevice {
  const [id, kind] = [reader.uint8(), readMember(reader, DEVICE_KINDS)];
  const place = readPlace(reader);
  const yaw = readAngle(reader);
  return { id, kind, place, yaw, condition: reader.uint8() / SHARE_STEPS, readyAt: reader.uint32() };
}

function readDefender(reader: ByteReader): Defender {
  return {
    playerId: reader.uint8(),
    fate: readMember(reader, FATES),
    until: reader.uint32(),
    revival: reader.uint8() / SHARE_STEPS,
    hasHope: reader.uint8() === 1,
  };
}
