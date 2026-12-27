import type { Position } from "../movement/collision.ts";
import { FATES, NIGHT_PHASES, type NightState, type Survivor } from "../night/night-state.ts";
import { ZOMBIE_ACTIONS, ZOMBIE_KINDS, type ZombieAction, type ZombieKind } from "../night/zombie-kinds.ts";
import type { ByteReader } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { memberAt, readMember, readPlace, writePlace } from "./quantities.ts";

/** How one of the dead is to be drawn. */
export type ZombiePose = {
  id: number;
  kind: ZombieKind;
  feet: Position;
  yaw: number;
  action: ZombieAction;
  hasHelmet: boolean;
  hasLegs: boolean;
};

/** How one of the dead came to its end. `gone` leaves nothing behind. */
export const FallMeans = { shot: 0, headshot: 1, blast: 2, blade: 3, gone: 4 } as const;
export type FallMeans = (typeof FallMeans)[keyof typeof FallMeans];
const FALL_MEANS: readonly FallMeans[] = Object.values(FallMeans);

/** One of the dead lies still at last. `yaw` is the way that it was pushed. */
export type FallNews = { tick: number; zombieId: number; means: FallMeans; yaw: number };

export const ZOMBIE_POSE_BYTES = 10;
export const FALL_BYTES = 7;
const SURVIVOR_BYTES = 13;
const POOL_BYTES = 10;
const DOOR_BYTES = 2;
const NIGHT_STATE_BYTES = 13;

/** Kind and action share a byte, and so do the flags. */
const ACTION_SHIFT = 4;
const LOW_BITS = 15;
const Flag = { helmet: 1, legs: 2 } as const;

const TURN = Math.PI * 2;
/** A turn in 256 steps is enough for a crowd. */
const YAW_STEPS = 0x1_00;
const REVIVAL_STEPS = 0xff;
const MOST_COUNTED = 0xff;
const SHARE_STEPS = 0xff;
const NO_HEAVY = 0xff;

export function writeZombiePose(writer: ByteWriter, pose: ZombiePose): void {
  writer.uint8(pose.id).uint8(pose.kind | (pose.action << ACTION_SHIFT));
  writePlace(writer, pose.feet);
  writeRoughYaw(writer, pose.yaw);
  writer.uint8((pose.hasHelmet ? Flag.helmet : 0) | (pose.hasLegs ? Flag.legs : 0));
}

export function readZombiePose(reader: ByteReader): ZombiePose {
  const id = reader.uint8();
  const bits = reader.uint8();
  const [feet, yaw, flags] = [readPlace(reader), readRoughYaw(reader), reader.uint8()];
  return {
    id,
    kind: memberAt(ZOMBIE_KINDS, bits & LOW_BITS),
    action: memberAt(ZOMBIE_ACTIONS, bits >> ACTION_SHIFT),
    feet,
    yaw,
    hasHelmet: (flags & Flag.helmet) !== 0,
    hasLegs: (flags & Flag.legs) !== 0,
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

/** The bytes of a night with so many people, pools and doors. */
export function nightStateBytes({
  survivors,
  pools,
  doors,
}: Pick<NightState, "survivors" | "pools" | "doors">): number {
  const lists = survivors.length * SURVIVOR_BYTES + pools.length * POOL_BYTES + doors.length * DOOR_BYTES;
  return NIGHT_STATE_BYTES + lists;
}

export function writeNightState(writer: ByteWriter, state: NightState): void {
  const { phase, wave, endsAt, left, survivors, heavy, pools, doors } = state;
  writer.uint8(phase).uint8(wave).uint32(endsAt).uint16(left).uint8(survivors.length);
  for (const { playerId, points, fate, until, revival, hasHope, tuning, saltsBought } of survivors) {
    writer
      .uint8(playerId)
      .uint32(points)
      .uint8(fate)
      .uint32(until)
      .uint8(Math.round(revival * REVIVAL_STEPS))
      .uint8(tuning * 2 + (hasHope ? 1 : 0))
      .uint8(Math.min(MOST_COUNTED, saltsBought));
  }
  writer.uint8(heavy?.kind ?? NO_HEAVY).uint8(Math.ceil((heavy?.share ?? 0) * SHARE_STEPS));
  writer.uint8(pools.length);
  for (const { place, until } of pools) {
    writePlace(writer, place);
    writer.uint32(until);
  }
  writer.uint8(doors.length);
  for (const missing of doors) {
    writer.uint16(missing);
  }
}

export function readNightState(reader: ByteReader): NightState {
  return {
    phase: readMember(reader, NIGHT_PHASES),
    wave: reader.uint8(),
    endsAt: reader.uint32(),
    left: reader.uint16(),
    survivors: Array.from({ length: reader.uint8() }, () => readSurvivor(reader)),
    heavy: readHeavy(reader),
    pools: Array.from({ length: reader.uint8() }, () => ({ place: readPlace(reader), until: reader.uint32() })),
    doors: Array.from({ length: reader.uint8() }, () => reader.uint16()),
  };
}

function readHeavy(reader: ByteReader): NightState["heavy"] {
  const [kind, steps] = [reader.uint8(), reader.uint8()];
  return kind === NO_HEAVY ? null : { kind: memberAt(ZOMBIE_KINDS, kind), share: steps / SHARE_STEPS };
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
