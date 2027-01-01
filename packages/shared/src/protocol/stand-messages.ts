import { BEARINGS } from "../last-stand/bearing.ts";
import { type Defender, STAND_PHASES, type StandDrop, type StandState } from "../last-stand/stand-state.ts";
import { FATES } from "../night/night-state.ts";
import type { ByteReader } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { readMember, readPlace, writePlace } from "./quantities.ts";

const STATE_BYTES = 19;
const DROP_BYTES = 10;
const DEFENDER_BYTES = 8;
const SHARE_STEPS = 0xff;

export function standStateBytes({ defenders, drop }: StandState): number {
  return STATE_BYTES + (drop === null ? 0 : DROP_BYTES) + defenders.length * DEFENDER_BYTES;
}

export function writeStandState(writer: ByteWriter, state: StandState): void {
  const { phase, push, endsAt, dawnAt, bearings, rushes, rushAt, drop, overrun, defenders } = state;
  const sides = bearings.reduce<number>((bits, bearing) => bits | (1 << bearing), 0);
  writer.uint8(phase).uint8(push).uint32(endsAt).uint32(dawnAt).uint8(sides);
  writer
    .uint8(Math.round(overrun * SHARE_STEPS))
    .uint8(rushes)
    .uint32(rushAt);
  writer.uint8(drop === null ? 0 : 1).uint8(defenders.length);
  for (const { playerId, fate, until, revival, hasHope } of defenders) {
    writer.uint8(playerId).uint8(fate).uint32(until);
    writer.uint8(Math.round(revival * SHARE_STEPS)).uint8(hasHope ? 1 : 0);
  }
  if (drop !== null) {
    writePlace(writer, drop.place);
    writer.uint32(drop.landsAt);
  }
}

export function readStandState(reader: ByteReader): StandState {
  const phase = readMember(reader, STAND_PHASES);
  const [push, endsAt, dawnAt, sides] = [reader.uint8(), reader.uint32(), reader.uint32(), reader.uint8()];
  const [overrun, rushes, rushAt] = [reader.uint8() / SHARE_STEPS, reader.uint8(), reader.uint32()];
  const [hasDrop, people] = [reader.uint8() === 1, reader.uint8()];
  const defenders = Array.from({ length: people }, () => readDefender(reader));
  return {
    ...{ phase, push, endsAt, dawnAt, rushes, rushAt, overrun, defenders },
    bearings: BEARINGS.filter((bearing) => (sides & (1 << bearing)) !== 0),
    drop: hasDrop ? readDrop(reader) : null,
  };
}

function readDrop(reader: ByteReader): StandDrop {
  return { place: readPlace(reader), landsAt: reader.uint32() };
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
