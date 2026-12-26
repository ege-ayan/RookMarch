import type { Position } from "../movement/collision.ts";
import type { PlayerInput } from "../movement/player.ts";
import type { ByteReader } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";

const TURN = Math.PI * 2;
const ANGLE_STEPS = 0x10000;

/** Positions of other players reach from here, in metres, so that aircraft beyond the ground area fit. */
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
  return { ...input, yaw: angleOf(angleSteps(input.yaw)), pitch: angleOf(angleSteps(input.pitch)) };
}

/** Rounded to about a centimetre: enough to draw someone, not to go on simulating them. */
export function writePlace(writer: ByteWriter, position: Position): void {
  for (const metres of position) {
    const steps = Math.round((metres - PLACE_ORIGIN) / PLACE_STEP);
    writer.uint16(Math.min(0xffff, Math.max(0, steps)));
  }
}

export function readPlace(reader: ByteReader): Position {
  const next = (): number => reader.uint16() * PLACE_STEP + PLACE_ORIGIN;
  return [next(), next(), next()];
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

function angleSteps(radians: number): number {
  const steps = Math.round((radians / TURN) * ANGLE_STEPS) % ANGLE_STEPS;
  return steps < 0 ? steps + ANGLE_STEPS : steps;
}

function angleOf(steps: number): number {
  const signed = steps >= ANGLE_STEPS / 2 ? steps - ANGLE_STEPS : steps;
  return (signed / ANGLE_STEPS) * TURN;
}
