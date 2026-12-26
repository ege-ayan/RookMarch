import { Weapon } from "../combat/arsenal.ts";
import type { FirearmState } from "../combat/firearm.ts";
import type { Soldier } from "../combat/soldier.ts";
import type { Actor, Ride } from "../vehicles/actor.ts";
import { Seat, type TankState } from "../vehicles/tank.ts";
import { type ByteReader, MalformedPacketError } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { readExact, writeExact } from "./quantities.ts";

/** An actor who drives, which takes the most room. */
export const MOST_ACTOR_BYTES = 90;

const Flag = { grounded: 1, crouched: 2, alive: 4, launcher: 8 } as const;
const ON_FOOT = 0xff;

/** Writes what a player predicts, to the last bit, so that they go on from exactly there. */
export function writeActor(writer: ByteWriter, { soldier, ride }: Actor): void {
  writeSoldier(writer, soldier);
  if (ride === null) {
    writer.uint8(ON_FOOT);
    return;
  }
  writer.uint8(ride.seat).uint8(ride.tankId);
  switch (ride.seat) {
    case Seat.driver:
      writeTank(writer, ride.tank);
      break;
    case Seat.gunner:
      writeFirearm(writer, ride.machineGun);
      break;
  }
}

export function readActor(reader: ByteReader): Actor {
  return { soldier: readSoldier(reader), ride: readRide(reader) };
}

function readRide(reader: ByteReader): Ride | null {
  const seat = reader.uint8();
  switch (seat) {
    case ON_FOOT:
      return null;
    case Seat.driver:
      return { seat, tankId: reader.uint8(), tank: readTank(reader) };
    case Seat.gunner:
      return { seat, tankId: reader.uint8(), machineGun: readFirearm(reader) };
    default:
      throw new MalformedPacketError(`No tank has a seat ${seat}.`);
  }
}

function writeSoldier(writer: ByteWriter, { body, arms, isAlive }: Soldier): void {
  writeExact(writer, body.feet);
  writeExact(writer, body.velocity);
  writer
    .uint8(
      (body.isGrounded ? Flag.grounded : 0) |
        (body.isCrouched ? Flag.crouched : 0) |
        (isAlive ? Flag.alive : 0) |
        (arms.held === Weapon.launcher ? Flag.launcher : 0),
    )
    .uint8(arms.drawTicks);
  writeFirearm(writer, arms.rifle);
  writeFirearm(writer, arms.launcher);
}

function readSoldier(reader: ByteReader): Soldier {
  const [feet, velocity] = [readExact(reader), readExact(reader)];
  const flags = reader.uint8();
  const isSet = (flag: number): boolean => (flags & flag) !== 0;
  return {
    body: { feet, velocity, isGrounded: isSet(Flag.grounded), isCrouched: isSet(Flag.crouched) },
    arms: {
      held: isSet(Flag.launcher) ? Weapon.launcher : Weapon.rifle,
      drawTicks: reader.uint8(),
      rifle: readFirearm(reader),
      launcher: readFirearm(reader),
    },
    isAlive: isSet(Flag.alive),
  };
}

function writeTank(writer: ByteWriter, tank: TankState): void {
  writeExact(writer, tank.place);
  for (const value of [tank.yaw, tank.pitch, tank.roll, tank.speed, tank.turn, tank.fall]) {
    writer.float32(value);
  }
  writer
    .float32(tank.turretYaw)
    .float32(tank.gunPitch)
    .uint8(tank.isGrounded ? 1 : 0);
  writeFirearm(writer, tank.gun);
}

function readTank(reader: ByteReader): TankState {
  return {
    place: readExact(reader),
    yaw: reader.float32(),
    pitch: reader.float32(),
    roll: reader.float32(),
    speed: reader.float32(),
    turn: reader.float32(),
    fall: reader.float32(),
    turretYaw: reader.float32(),
    gunPitch: reader.float32(),
    isGrounded: reader.uint8() === 1,
    gun: readFirearm(reader),
  };
}

function writeFirearm(writer: ByteWriter, { rounds, waitTicks, reloadTicks, isTriggerFree }: FirearmState): void {
  writer
    .uint8(rounds)
    .uint8(waitTicks)
    .uint16(reloadTicks)
    .uint8(isTriggerFree ? 1 : 0);
}

function readFirearm(reader: ByteReader): FirearmState {
  return {
    rounds: reader.uint8(),
    waitTicks: reader.uint8(),
    reloadTicks: reader.uint16(),
    isTriggerFree: reader.uint8() === 1,
  };
}
