import { HAND_WEAPONS, type HandWeapon, THROWN_WEAPONS, type ThrownWeapon } from "../combat/arsenal.ts";
import type { FirearmState } from "../combat/firearm.ts";
import type { HeldSlot, Soldier } from "../combat/soldier.ts";
import { Slot } from "../movement/player.ts";
import { TEAMS } from "../team.ts";
import type { Actor, Ride } from "../vehicles/actor.ts";
import { GUN_KINDS } from "../vehicles/fixed-gun.ts";
import type { PlaneState } from "../vehicles/plane.ts";
import { PLANE_FAULTS, type PlaneFault, type PlaneFaults, PlanePart } from "../vehicles/plane-faults.ts";
import { PLANE_KINDS } from "../vehicles/plane-kinds.ts";
import { type Berth, Seat } from "../vehicles/seats.ts";
import type { TankState } from "../vehicles/tank.ts";
import { TANK_FAULTS, TankFault } from "../vehicles/tank-faults.ts";
import { TANK_KINDS } from "../vehicles/tank-kinds.ts";
import { TANK_MACHINE_GUNS } from "../vehicles/tank-traits.ts";
import { type ByteReader, MalformedPacketError } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { memberAt, readExact, readMember, writeExact } from "./quantities.ts";

/** An actor who drives, which takes the most room. */
export const MOST_ACTOR_BYTES = 141;

const Flag = {
  grounded: 1,
  crouched: 2,
  alive: 4,
  braced: 8,
  parachuting: 16,
  parachute: 32,
  down: 64,
  rationed: 128,
  prone: 256,
} as const;
/** Beside the ticks for which a soldier is slow, which never reach it. */
const PINNED = 0x80;
const ON_FOOT = 0xff;
/** Stands for a weapon that can always be loaded again. */
const ENDLESS = 0xffff;
const NO_WEAPON = 0xff;

/** Writes what a player predicts, to the last bit, so that they go on from exactly there. */
export function writeActor(writer: ByteWriter, { soldier, ride }: Actor): void {
  writeSoldier(writer, soldier);
  if (ride === null) {
    writer.uint8(ON_FOOT);
    return;
  }
  writer.uint8(ride.seat).uint8(vehicleIdOf(ride));
  switch (ride.seat) {
    case Seat.driver:
      writeTank(writer, ride.tank);
      break;
    case Seat.gunner:
      writer.uint8(TANK_MACHINE_GUNS.indexOf(ride.weapon));
      writeFirearm(writer, ride.machineGun);
      break;
    case Seat.pilot:
      writePlane(writer, ride.plane);
      break;
    case Seat.gun:
      writer.uint8(ride.kind).float32(ride.yaw);
      writeExact(writer, ride.place);
      writeFirearm(writer, ride.gun);
      break;
  }
}

function vehicleIdOf(berth: Berth): number {
  switch (berth.seat) {
    case Seat.driver:
    case Seat.gunner:
      return berth.tankId;
    case Seat.pilot:
      return berth.planeId;
    case Seat.gun:
      return berth.gunId;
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
      return {
        seat,
        tankId: reader.uint8(),
        weapon: readMember(reader, TANK_MACHINE_GUNS),
        machineGun: readFirearm(reader),
      };
    case Seat.pilot:
      return { seat, planeId: reader.uint8(), plane: readPlane(reader) };
    case Seat.gun:
      return {
        seat,
        gunId: reader.uint8(),
        kind: readMember(reader, GUN_KINDS),
        yaw: reader.float32(),
        place: readExact(reader),
        gun: readFirearm(reader),
      };
    default:
      throw new MalformedPacketError(`No vehicle has a seat ${seat}.`);
  }
}

function writeSoldier(writer: ByteWriter, { body, arms, isAlive, isDown, isPinned, slowTicks, drinks }: Soldier): void {
  writeExact(writer, body.feet);
  writeExact(writer, body.velocity);
  writer
    .uint16(
      (body.isGrounded ? Flag.grounded : 0) |
        (body.isCrouched ? Flag.crouched : 0) |
        (body.isProne ? Flag.prone : 0) |
        (isAlive ? Flag.alive : 0) |
        (arms.isBraced ? Flag.braced : 0) |
        (body.isParachuting ? Flag.parachuting : 0) |
        (body.hasParachute ? Flag.parachute : 0) |
        (isDown ? Flag.down : 0) |
        (arms.isRationed ? Flag.rationed : 0),
    )
    .uint8(slowTicks | (isPinned ? PINNED : 0))
    .uint16(drinks)
    .float32(body.lean[0])
    .float32(body.lean[1])
    .uint8(body.climbTicks)
    .float32(body.sink)
    .uint16(body.airTicks)
    .uint8(arms.slot)
    .uint8(arms.weapons.first === null ? NO_WEAPON : HAND_WEAPONS.indexOf(arms.weapons.first))
    .uint8(HAND_WEAPONS.indexOf(arms.weapons.second))
    .uint8(HAND_WEAPONS.indexOf(arms.weapons.blade))
    .uint8(arms.drawTicks)
    .uint8(arms.thrown === null ? NO_WEAPON : THROWN_WEAPONS.indexOf(arms.thrown))
    .uint8(arms.thrownLeft)
    .uint8(arms.throwTicks)
    .uint8(arms.blowTicks)
    .uint8(arms.raiseTicks)
    .uint8(arms.unrest);
  writeFirearm(writer, arms.first);
  writeFirearm(writer, arms.second);
  writeFirearm(writer, arms.blade);
}

function readSoldier(reader: ByteReader): Soldier {
  const [feet, velocity] = [readExact(reader), readExact(reader)];
  const flags = reader.uint16();
  const isSet = (flag: number): boolean => (flags & flag) !== 0;
  const slowness = reader.uint8();
  return {
    slowTicks: slowness & ~PINNED,
    isPinned: (slowness & PINNED) !== 0,
    drinks: reader.uint16(),
    body: {
      feet,
      velocity,
      isGrounded: isSet(Flag.grounded),
      isCrouched: isSet(Flag.crouched),
      isProne: isSet(Flag.prone),
      isParachuting: isSet(Flag.parachuting),
      hasParachute: isSet(Flag.parachute),
      lean: [reader.float32(), reader.float32()],
      climbTicks: reader.uint8(),
      sink: reader.float32(),
      airTicks: reader.uint16(),
    },
    arms: {
      isBraced: isSet(Flag.braced),
      isRationed: isSet(Flag.rationed),
      slot: readSlot(reader),
      weapons: {
        first: readFirst(reader),
        second: readMember(reader, HAND_WEAPONS),
        blade: readMember(reader, HAND_WEAPONS),
      },
      drawTicks: reader.uint8(),
      thrown: readThrown(reader),
      thrownLeft: reader.uint8(),
      throwTicks: reader.uint8(),
      blowTicks: reader.uint8(),
      raiseTicks: reader.uint8(),
      unrest: reader.uint8(),
      first: readFirearm(reader),
      second: readFirearm(reader),
      blade: readFirearm(reader),
    },
    isAlive: isSet(Flag.alive),
    isDown: isSet(Flag.down),
  };
}

function writeTank(writer: ByteWriter, tank: TankState): void {
  writer.uint8(tank.kind).uint8(tank.make);
  writeExact(writer, tank.place);
  for (const value of [tank.yaw, tank.pitch, tank.roll, tank.speed, tank.turn, tank.fall]) {
    writer.float32(value);
  }
  writer
    .float32(tank.turretYaw)
    .float32(tank.gunPitch)
    .uint8(tank.isGrounded ? 1 : 0);
  writeFirearm(writer, tank.gun);
  for (const fault of TANK_FAULTS) {
    writer.uint16(tank.faults[fault]);
  }
}

function readTank(reader: ByteReader): TankState {
  return {
    kind: readMember(reader, TANK_KINDS),
    make: readMember(reader, TEAMS),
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
    faults: {
      [TankFault.engine]: reader.uint16(),
      [TankFault.tracks]: reader.uint16(),
      [TankFault.gun]: reader.uint16(),
      [TankFault.turret]: reader.uint16(),
      [TankFault.crew]: reader.uint16(),
    },
  };
}

function writePlane(writer: ByteWriter, plane: PlaneState): void {
  writer
    .uint8(plane.kind)
    .uint8(plane.make)
    .uint16(plane.fuel)
    .uint16(plane.oil)
    .uint8(plane.isLost ? 1 : 0)
    .uint8(PLANE_FAULTS.reduce((bits, fault) => (plane.faults[fault] ? bits | (1 << fault) : bits), 0));
  writeExact(writer, plane.place);
  for (const value of [plane.yaw, plane.pitch, plane.roll, plane.speed, plane.turn, plane.climb, plane.spin]) {
    writer.float32(value);
  }
  writeFirearm(writer, plane.guns);
  writeFirearm(writer, plane.bombs);
}

function readPlaneFaults(bits: number): PlaneFaults {
  const isBroken = (fault: PlaneFault): boolean => (bits & (1 << fault)) !== 0;
  return {
    [PlanePart.leftWing]: isBroken(PlanePart.leftWing),
    [PlanePart.rightWing]: isBroken(PlanePart.rightWing),
    [PlanePart.engine]: isBroken(PlanePart.engine),
    [PlanePart.tail]: isBroken(PlanePart.tail),
  };
}

function readPlane(reader: ByteReader): PlaneState {
  return {
    kind: readMember(reader, PLANE_KINDS),
    make: readMember(reader, TEAMS),
    fuel: reader.uint16(),
    oil: reader.uint16(),
    isLost: reader.uint8() === 1,
    faults: readPlaneFaults(reader.uint8()),
    place: readExact(reader),
    yaw: reader.float32(),
    pitch: reader.float32(),
    roll: reader.float32(),
    speed: reader.float32(),
    turn: reader.float32(),
    climb: reader.float32(),
    spin: reader.float32(),
    guns: readFirearm(reader),
    bombs: readFirearm(reader),
  };
}

function writeFirearm(writer: ByteWriter, state: FirearmState): void {
  const { rounds, waitTicks, reloadTicks, isTriggerFree, reserve } = state;
  writer
    .uint8(rounds)
    .uint8(waitTicks)
    .uint16(reloadTicks)
    .uint8(isTriggerFree ? 1 : 0)
    .uint16(reserve ?? ENDLESS);
}

function readFirearm(reader: ByteReader): FirearmState {
  return {
    rounds: reader.uint8(),
    waitTicks: reader.uint8(),
    reloadTicks: reader.uint16(),
    isTriggerFree: reader.uint8() === 1,
    reserve: readReserve(reader),
  };
}

const HELD_SLOTS: readonly HeldSlot[] = [Slot.first, Slot.second, Slot.blade];

function readSlot(reader: ByteReader): HeldSlot {
  return memberAt(HELD_SLOTS, reader.uint8() - 1);
}

function readFirst(reader: ByteReader): HandWeapon | null {
  const weapon = reader.uint8();
  return weapon === NO_WEAPON ? null : memberAt(HAND_WEAPONS, weapon);
}

function readThrown(reader: ByteReader): ThrownWeapon | null {
  const weapon = reader.uint8();
  return weapon === NO_WEAPON ? null : memberAt(THROWN_WEAPONS, weapon);
}

function readReserve(reader: ByteReader): number | null {
  const reserve = reader.uint16();
  return reserve === ENDLESS ? null : reserve;
}
