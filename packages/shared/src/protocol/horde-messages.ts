import type { Position } from "../movement/collision.ts";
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
  isBurning: boolean;
};

/** How one of the dead came to its end. `gone` leaves nothing behind. */
export const FallMeans = { shot: 0, headshot: 1, blast: 2, blade: 3, gone: 4 } as const;
export type FallMeans = (typeof FallMeans)[keyof typeof FallMeans];
const FALL_MEANS: readonly FallMeans[] = Object.values(FallMeans);

/** One of the dead lies still at last. `yaw` is the way that it was pushed. */
export type FallNews = { tick: number; zombieId: number; means: FallMeans; yaw: number };

export const ZOMBIE_POSE_BYTES = 11;
export const FALL_BYTES = 7;

const Flag = { helmet: 1, legs: 2, burning: 4 } as const;

const TURN = Math.PI * 2;
/** A turn in 256 steps is enough for a crowd. */
const YAW_STEPS = 0x1_00;

export function writeZombiePose(writer: ByteWriter, pose: ZombiePose): void {
  writer.uint8(pose.id).uint8(pose.kind).uint8(pose.action);
  writePlace(writer, pose.feet);
  writeRoughYaw(writer, pose.yaw);
  writer.uint8(
    (pose.hasHelmet ? Flag.helmet : 0) | (pose.hasLegs ? Flag.legs : 0) | (pose.isBurning ? Flag.burning : 0),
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
    isBurning: (flags & Flag.burning) !== 0,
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

function writeRoughYaw(writer: ByteWriter, yaw: number): void {
  const steps = Math.round((yaw / TURN) * YAW_STEPS) % YAW_STEPS;
  writer.uint8(steps < 0 ? steps + YAW_STEPS : steps);
}

function readRoughYaw(reader: ByteReader): number {
  const steps = reader.uint8();
  return ((steps >= YAW_STEPS / 2 ? steps - YAW_STEPS : steps) / YAW_STEPS) * TURN;
}
