import type { Position } from "../movement/collision.ts";
import type { PlayerInput } from "../movement/player.ts";
import { type ByteReader, MalformedPacketError } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";

const TURN = Math.PI * 2;
const ANGLE_STEPS = 0x10000;

/** Places of others reach from here, in metres, so that aircraft beyond the ground area fit. */
const PLACE_ORIGIN = -256;
const MOMENT_STEPS = 100;

/** About 1.2 cm. */
const PLACE_STEP = 768 / 0xffff;

export function writeAngle(writer: ByteWriter, radians: number): void {
  writer.uint16(angleSteps(radians));
}

/** From -pi up to but not including pi. */
export function readAngle(reader: ByteReader): number {
  return angleOf(reader.uint16());
}

/** The input as the server will read it. Predicting with anything finer would drift from its result. */
export function asSent(input: PlayerInput): PlayerInput {
  return { ...input, yaw: asSentAngle(input.yaw), pitch: asSentAngle(input.pitch) };
}

export function asSentAngle(radians: number): number {
  return angleOf(angleSteps(radians));
}

export function asSentPlace([x, y, z]: Position): Position {
  return [placeOf(placeSteps(x)), placeOf(placeSteps(y)), placeOf(placeSteps(z))];
}

/** Rounded to about a centimetre: enough to draw someone, not to go on simulating them. */
export function writePlace(writer: ByteWriter, position: Position): void {
  for (const metres of position) {
    writer.uint16(placeSteps(metres));
  }
}

export function readPlace(reader: ByteReader): Position {
  return [placeOf(reader.uint16()), placeOf(reader.uint16()), placeOf(reader.uint16())];
}

export function writeExact(writer: ByteWriter, [x, y, z]: Position): void {
  writer.float32(x).float32(y).float32(z);
}

export function readExact(reader: ByteReader): Position {
  return [reader.float32(), reader.float32(), reader.float32()];
}

/** A moment of the match in ticks, to a hundredth. */
export function writeMoment(writer: ByteWriter, ticks: number): void {
  writer.uint32(Math.max(0, Math.round(ticks * MOMENT_STEPS)));
}

export function readMoment(reader: ByteReader): number {
  return reader.uint32() / MOMENT_STEPS;
}

/** Reads one of a fixed set of values, which are numbered from 0. */
export function readMember<Member>(reader: ByteReader, members: readonly Member[]): Member {
  return memberAt(reader.uint8(), members);
}

export function memberAt<Member>(index: number, members: readonly Member[]): Member {
  const member = members[index];
  if (member === undefined) {
    throw new MalformedPacketError(`${index} stands for nothing here.`);
  }
  return member;
}

function angleSteps(radians: number): number {
  const steps = Math.round((radians / TURN) * ANGLE_STEPS) % ANGLE_STEPS;
  return steps < 0 ? steps + ANGLE_STEPS : steps;
}

function angleOf(steps: number): number {
  const signed = steps >= ANGLE_STEPS / 2 ? steps - ANGLE_STEPS : steps;
  return (signed / ANGLE_STEPS) * TURN;
}

function placeSteps(metres: number): number {
  return Math.min(0xffff, Math.max(0, Math.round((metres - PLACE_ORIGIN) / PLACE_STEP)));
}

function placeOf(steps: number): number {
  return steps * PLACE_STEP + PLACE_ORIGIN;
}
