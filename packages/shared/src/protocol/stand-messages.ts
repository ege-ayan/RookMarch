import { BEARINGS } from "../last-stand/bearing.ts";
import type { StandChoice } from "../last-stand/choices.ts";
import { CONDITIONS } from "../last-stand/conditions.ts";
import { DEVICE_KINDS, type StandDevice } from "../last-stand/devices.ts";
import { FATES } from "../last-stand/fate.ts";
import { RUSH_KINDS } from "../last-stand/pushes.ts";
import { type Defender, STAND_PHASES, type StandDrop, type StandState } from "../last-stand/stand-state.ts";
import type { ByteReader } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { readAngle, readMember, readPlace, writeAngle, writePlace } from "./quantities.ts";

const STATE_BYTES = 25;
const DROP_BYTES = 10;
const CACHE_BYTES = 6;
const DEVICE_BYTES = 15;
const DEFENDER_BYTES = 13;
const CHOICE_BYTES = 3;
/** Stands for no position and no vote. */
const NONE = 0xff;
const SHARE_STEPS = 0xff;
const MOST_TOLD = 0xff;

export function standStateBytes({ defenders, drop, caches, devices, choices }: StandState): number {
  const things = caches.length * CACHE_BYTES + devices.length * DEVICE_BYTES + (drop === null ? 0 : DROP_BYTES);
  return STATE_BYTES + things + choices.length * CHOICE_BYTES + defenders.length * DEFENDER_BYTES;
}

export function writeStandState(writer: ByteWriter, state: StandState): void {
  const { phase, position, condition, push, held, endsAt, bearings, rush, rushes, rushAt, overrun, defenders } = state;
  const { drop, parts, caches, devices, choices } = state;
  const sides = bearings.reduce<number>((bits, bearing) => bits | (1 << bearing), 0);
  writer.uint8(phase).uint8(position).uint8(condition).uint16(push).uint16(held).uint32(endsAt).uint8(sides);
  writer
    .uint8(Math.round(overrun * SHARE_STEPS))
    .uint8(rush)
    .uint8(rushes)
    .uint32(rushAt);
  writer.uint8(drop === null ? 0 : 1).uint8(defenders.length);
  writer.uint8(Math.min(parts, MOST_TOLD)).uint8(caches.length).uint8(devices.length).uint8(choices.length);
  for (const choice of choices) {
    writer
      .uint8(choice.goal ?? NONE)
      .uint8(choice.condition)
      .uint8(choice.boxes);
  }
  for (const { playerId, fate, until, revival, hasHope, vote, finds, offer } of defenders) {
    writer.uint8(playerId).uint8(fate).uint32(until);
    writer
      .uint8(Math.round(revival * SHARE_STEPS))
      .uint8(hasHope ? 1 : 0)
      .uint8(vote ?? NONE)
      .uint16(finds)
      .uint16(offer);
  }
  if (drop !== null) {
    writePlace(writer, drop.place);
    writer.uint32(drop.landsAt);
  }
  for (const place of caches) {
    writePlace(writer, place);
  }
  for (const device of devices) {
    writer.uint8(device.id).uint8(device.kind);
    writePlace(writer, device.place);
    writeAngle(writer, device.yaw);
    writer.uint8(Math.round(device.condition * SHARE_STEPS)).uint32(device.readyAt);
  }
}

export function readStandState(reader: ByteReader): StandState {
  const phase = readMember(reader, STAND_PHASES);
  const [position, condition] = [reader.uint8(), readMember(reader, CONDITIONS)];
  const [push, held] = [reader.uint16(), reader.uint16()];
  const [endsAt, sides, overrun] = [reader.uint32(), reader.uint8(), reader.uint8() / SHARE_STEPS];
  const [rush, rushes, rushAt] = [readMember(reader, RUSH_KINDS), reader.uint8(), reader.uint32()];
  const [hasDrop, people] = [reader.uint8() === 1, reader.uint8()];
  const [parts, boxes, things, roads] = [reader.uint8(), reader.uint8(), reader.uint8(), reader.uint8()];
  const choices = Array.from({ length: roads }, () => readChoice(reader));
  const defenders = Array.from({ length: people }, () => readDefender(reader));
  return {
    ...{ phase, position, condition, push, held, parts, endsAt, choices, rush, rushes, rushAt, overrun, defenders },
    bearings: BEARINGS.filter((bearing) => (sides & (1 << bearing)) !== 0),
    drop: hasDrop ? readDrop(reader) : null,
    caches: Array.from({ length: boxes }, () => readPlace(reader)),
    devices: Array.from({ length: things }, () => readDevice(reader)),
  };
}

function readChoice(reader: ByteReader): StandChoice {
  return { goal: readOptional(reader), condition: readMember(reader, CONDITIONS), boxes: reader.uint8() };
}

function readOptional(reader: ByteReader): number | null {
  const number = reader.uint8();
  return number === NONE ? null : number;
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
    vote: readOptional(reader),
    finds: reader.uint16(),
    offer: reader.uint16(),
  };
}
