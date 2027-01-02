import { HAND_WEAPONS, type HandWeapon } from "../combat/arsenal.ts";
import type { Position } from "../movement/collision.ts";
import type { Hull } from "../movement/hulls.ts";
import { TEAMS, type Team } from "../team.ts";
import { GUN_KINDS, type GunKind } from "../vehicles/fixed-gun.ts";
import type { PlaneFaults } from "../vehicles/plane-faults.ts";
import { PLANE_KINDS, type PlaneKind } from "../vehicles/plane-kinds.ts";
import { tankHull } from "../vehicles/tank-hulls.ts";
import { TANK_KINDS, type TankKind } from "../vehicles/tank-kinds.ts";
import type { Aimed } from "../vehicles/turret.ts";
import { type ByteReader, MalformedPacketError } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { faultBits, faultsFrom } from "./plane-fault-bits.ts";
import {
  asSentAngle,
  asSentPlace,
  asSentRate,
  readAngle,
  readMember,
  readPlace,
  readRate,
  writeAngle,
  writePlace,
  writeRate,
} from "./quantities.ts";

/** How another player is to be drawn. */
export type PlayerPose = {
  id: number;
  feet: Position;
  yaw: number;
  pitch: number;
  weapon: HandWeapon;
  /** How far their head is out to their right, in metres. */
  lean: number;
} & PoseFlags;

type PoseFlags = {
  isCrouched: boolean;
  /** Lies flat on the ground to fight from there. */
  isProne: boolean;
  isAiming: boolean;
  isAlive: boolean;
  isReloading: boolean;
  isParachuting: boolean;
  /** An enemy whom a sniper of the receiver's team has marked. */
  isMarked: boolean;
  /** Lies on the ground, badly hurt. */
  isDown: boolean;
  /** Pulls themselves up on something. */
  isClimbing: boolean;
  /** Carries a torch that burns, or drives something with its lamps lit. */
  isLit: boolean;
  /** Has no ground under their feet, which are where the water is deep. */
  isSwimming: boolean;
};

/** `make` is the side that built a vehicle, and `team` the one that it belongs to now, null for nobody. */
type Owned = { make: Team; team: Team | null };

/** How a tank is to be drawn, and who sits in it. Without health it is a wreck. */
export type TankPose = Aimed &
  Owned & {
    id: number;
    kind: TankKind;
    health: number;
    driverId: number | null;
    gunnerId: number | null;
    /** Metres per second, forwards, and radians per second, to the left: both carry whoever stands on it. */
    speed: number;
    turn: number;
    /** Its crew has set a charge, and it is about to blow up. */
    isFused: boolean;
  };

/** How an aircraft is to be drawn, and who flies it. Without health it is falling. */
export type PlanePose = Owned & {
  id: number;
  faults: PlaneFaults;
  kind: PlaneKind;
  place: Position;
  yaw: number;
  pitch: number;
  roll: number;
  health: number;
  pilotId: number | null;
};

/** A gun that stands where it is and points where its gunner looks. `place` is the ground under it, `yaw` its front. */
export type GunPose = {
  id: number;
  kind: GunKind;
  make: Team;
  place: Position;
  yaw: number;
  gunnerId: number | null;
  /** Without any it is broken until somebody repairs it. */
  health: number;
};

export type VehiclePoses = {
  tanks: readonly TankPose[];
  planes: readonly PlanePose[];
  guns: readonly GunPose[];
};

/** What somebody can set down for their team. */
export const CrateKind = { ammunition: 0, medicine: 1, mine: 2 } as const;
export type CrateKind = (typeof CrateKind)[keyof typeof CrateKind];
const CRATE_KINDS: readonly CrateKind[] = Object.values(CrateKind);

/** Something on the ground that serves only the team that it belongs to. */
export type CratePose = { id: number; kind: CrateKind; team: Team; place: Position };

export const NO_VEHICLES: VehiclePoses = { tanks: [], planes: [], guns: [] };

export const PLAYER_POSE_BYTES = 15;
const TANK_POSE_BYTES = 26;
const PLANE_POSE_BYTES = 18;
const GUN_POSE_BYTES = 13;
export const CRATE_POSE_BYTES = 9;

const Flag = {
  crouched: 1,
  aiming: 2,
  alive: 4,
  parachuting: 8,
  marked: 16,
  down: 32,
  reloading: 64,
  climbing: 128,
} as const;
const MoreFlag = { lit: 1, swimming: 2, prone: 4 } as const;
/** A lean is told in centimetres, from this far to the left on. */
const LEAN = { steps: 100, zero: 128 } as const;
const NOBODY = 0xff;
/** Where each part of a vehicle's model begins in its byte. */
const ModelBit = { make: 3, team: 5, fused: 7 } as const;
const TWO_BITS = 3;
/** Stands for no team in two bits. */
const NO_TEAM = 3;

export function writePlayerPose(writer: ByteWriter, pose: PlayerPose): void {
  writer.uint8(pose.id);
  writePlace(writer, pose.feet);
  writeAngle(writer, pose.yaw);
  writeAngle(writer, pose.pitch);
  writer.uint8(
    (pose.isCrouched ? Flag.crouched : 0) |
      (pose.isAiming ? Flag.aiming : 0) |
      (pose.isAlive ? Flag.alive : 0) |
      (pose.isParachuting ? Flag.parachuting : 0) |
      (pose.isMarked ? Flag.marked : 0) |
      (pose.isDown ? Flag.down : 0) |
      (pose.isReloading ? Flag.reloading : 0) |
      (pose.isClimbing ? Flag.climbing : 0),
  );
  writer.uint8(HAND_WEAPONS.indexOf(pose.weapon)).uint8(Math.round(pose.lean * LEAN.steps) + LEAN.zero);
  writer.uint8(
    (pose.isLit ? MoreFlag.lit : 0) | (pose.isSwimming ? MoreFlag.swimming : 0) | (pose.isProne ? MoreFlag.prone : 0),
  );
}

export function readPlayerPose(reader: ByteReader): PlayerPose {
  const pose = { id: reader.uint8(), feet: readPlace(reader), yaw: readAngle(reader), pitch: readAngle(reader) };
  const flags = reader.uint8();
  const weapon = readMember(reader, HAND_WEAPONS);
  const lean = (reader.uint8() - LEAN.zero) / LEAN.steps;
  const more = reader.uint8();
  return {
    ...pose,
    weapon,
    lean,
    isLit: (more & MoreFlag.lit) !== 0,
    isSwimming: (more & MoreFlag.swimming) !== 0,
    isProne: (more & MoreFlag.prone) !== 0,
    isCrouched: (flags & Flag.crouched) !== 0,
    isAiming: (flags & Flag.aiming) !== 0,
    isAlive: (flags & Flag.alive) !== 0,
    isParachuting: (flags & Flag.parachuting) !== 0,
    isMarked: (flags & Flag.marked) !== 0,
    isDown: (flags & Flag.down) !== 0,
    isReloading: (flags & Flag.reloading) !== 0,
    isClimbing: (flags & Flag.climbing) !== 0,
  };
}

type Model<Kind> = Owned & { kind: Kind; isFused: boolean };

function writeModel(writer: ByteWriter, { kind, make, team, isFused }: Model<number>): void {
  const teamBits = team ?? NO_TEAM;
  writer.uint8(kind | (make << ModelBit.make) | (teamBits << ModelBit.team) | (isFused ? 1 << ModelBit.fused : 0));
}

function readModel<Kind>(reader: ByteReader, kinds: readonly Kind[]): Model<Kind> {
  const bits = reader.uint8();
  const kind = kinds[bits & ((1 << ModelBit.make) - 1)];
  const make = TEAMS[(bits >> ModelBit.make) & TWO_BITS];
  const team = (bits >> ModelBit.team) & TWO_BITS;
  if (kind === undefined || make === undefined) {
    throw new MalformedPacketError(`${bits} stands for no vehicle.`);
  }
  return { kind, make, team: TEAMS[team] ?? null, isFused: bits >> ModelBit.fused === 1 };
}

function writeTankPose(writer: ByteWriter, pose: TankPose): void {
  writer.uint8(pose.id);
  writeModel(writer, pose);
  writePlace(writer, pose.place);
  for (const angle of [pose.yaw, pose.pitch, pose.roll, pose.turretYaw, pose.gunPitch]) {
    writeAngle(writer, angle);
  }
  writeRate(writer, pose.speed);
  writeRate(writer, pose.turn);
  writer
    .uint16(pose.health)
    .uint8(pose.driverId ?? NOBODY)
    .uint8(pose.gunnerId ?? NOBODY);
}

function readTankPose(reader: ByteReader): TankPose {
  return {
    id: reader.uint8(),
    ...readModel(reader, TANK_KINDS),
    place: readPlace(reader),
    yaw: readAngle(reader),
    pitch: readAngle(reader),
    roll: readAngle(reader),
    turretYaw: readAngle(reader),
    gunPitch: readAngle(reader),
    speed: readRate(reader),
    turn: readRate(reader),
    health: reader.uint16(),
    driverId: readCrew(reader),
    gunnerId: readCrew(reader),
  };
}

function writePlanePose(
  writer: ByteWriter,
  { id, kind, make, team, place, yaw, pitch, roll, health, pilotId, faults }: PlanePose,
): void {
  writer.uint8(id);
  writeModel(writer, { kind, make, team, isFused: false });
  writePlace(writer, place);
  for (const angle of [yaw, pitch, roll]) {
    writeAngle(writer, angle);
  }
  writer
    .uint16(health)
    .uint8(pilotId ?? NOBODY)
    .uint8(faultBits(faults));
}

function readPlanePose(reader: ByteReader): PlanePose {
  const id = reader.uint8();
  const { kind, make, team } = readModel(reader, PLANE_KINDS);
  return {
    id,
    kind,
    make,
    team,
    place: readPlace(reader),
    yaw: readAngle(reader),
    pitch: readAngle(reader),
    roll: readAngle(reader),
    health: reader.uint16(),
    pilotId: readCrew(reader),
    faults: faultsFrom(reader.uint8()),
  };
}

function readGunPose(reader: ByteReader): GunPose {
  const id = reader.uint8();
  const { kind, make } = readModel(reader, GUN_KINDS);
  return {
    id,
    kind,
    make,
    place: readPlace(reader),
    yaw: readAngle(reader),
    gunnerId: readCrew(reader),
    health: reader.uint16(),
  };
}

export function writeCratePose(writer: ByteWriter, { id, kind, team, place }: CratePose): void {
  writer.uint8(id).uint8(kind).uint8(team);
  writePlace(writer, place);
}

export function readCratePose(reader: ByteReader): CratePose {
  return {
    id: reader.uint8(),
    kind: readMember(reader, CRATE_KINDS),
    team: readMember(reader, TEAMS),
    place: readPlace(reader),
  };
}

export function vehiclesBytes({ tanks, planes, guns }: VehiclePoses): number {
  return 3 + tanks.length * TANK_POSE_BYTES + planes.length * PLANE_POSE_BYTES + guns.length * GUN_POSE_BYTES;
}

export function writeVehicles(writer: ByteWriter, { tanks, planes, guns }: VehiclePoses): void {
  writer.uint8(tanks.length).uint8(planes.length).uint8(guns.length);
  for (const tank of tanks) {
    writeTankPose(writer, tank);
  }
  for (const plane of planes) {
    writePlanePose(writer, plane);
  }
  for (const { id, kind, make, place, yaw, gunnerId, health } of guns) {
    writer.uint8(id);
    writeModel(writer, { kind, make, team: null, isFused: false });
    writePlace(writer, place);
    writeAngle(writer, yaw);
    writer.uint8(gunnerId ?? NOBODY).uint16(health);
  }
}

export function readVehicles(reader: ByteReader): VehiclePoses {
  const [tanks, planes, guns] = [reader.uint8(), reader.uint8(), reader.uint8()];
  return {
    tanks: Array.from({ length: tanks }, () => readTankPose(reader)),
    planes: Array.from({ length: planes }, () => readPlanePose(reader)),
    guns: Array.from({ length: guns }, () => readGunPose(reader)),
  };
}

/**
 * The room that tanks take up, rounded as their poses are when they are sent. Both
 * sides must keep bodies out of these very same hulls, or whoever leans on a tank would be corrected
 * all the time.
 */
export function hullsAsSent(tanks: readonly TankPose[]): Hull[] {
  return tanks.map(({ id, kind, make, place, yaw, pitch, roll, speed, turn }) => ({
    tankId: id,
    place: asSentPlace(place),
    yaw: asSentAngle(yaw),
    pitch: asSentAngle(pitch),
    roll: asSentAngle(roll),
    speed: asSentRate(speed),
    turn: asSentRate(turn),
    ...tankHull({ kind, make }),
  }));
}

function readCrew(reader: ByteReader): number | null {
  const id = reader.uint8();
  return id === NOBODY ? null : id;
}
