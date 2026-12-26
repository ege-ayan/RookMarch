import { Weapon } from "../combat/arsenal.ts";
import { type HandWeapon, PRIMARY_WEAPONS } from "../combat/soldier.ts";
import type { Position } from "../movement/collision.ts";
import { FUSELAGE, HULL, type Hull } from "../movement/hulls.ts";
import { PARKED_HEIGHT } from "../vehicles/plane.ts";
import type { Aimed } from "../vehicles/turret.ts";
import type { ByteReader } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { asSentAngle, asSentPlace, memberAt, readAngle, readPlace, writeAngle, writePlace } from "./quantities.ts";

/** How another player is to be drawn. */
export type PlayerPose = {
  id: number;
  feet: Position;
  yaw: number;
  pitch: number;
  weapon: HandWeapon;
} & PoseFlags;

type PoseFlags = {
  isCrouched: boolean;
  isAiming: boolean;
  isAlive: boolean;
  isParachuting: boolean;
};

/** How a tank is to be drawn, and who sits in it. Without health it is a wreck. */
export type TankPose = Aimed & { id: number; health: number; driverId: number | null; gunnerId: number | null };

/** How an aircraft is to be drawn, and who flies it. Without health it is falling. */
export type PlanePose = {
  id: number;
  place: Position;
  yaw: number;
  pitch: number;
  roll: number;
  health: number;
  pilotId: number | null;
  /** Waits on the ground for a pilot. */
  isParked: boolean;
};

/** A gun against aircraft. It points where its gunner looks. `place` is the ground under it. */
export type FlakPose = { id: number; place: Position; gunnerId: number | null };

export type VehiclePoses = {
  tanks: readonly TankPose[];
  planes: readonly PlanePose[];
  flaks: readonly FlakPose[];
};

export const NO_VEHICLES: VehiclePoses = { tanks: [], planes: [], flaks: [] };

export const PLAYER_POSE_BYTES = 12;
const TANK_POSE_BYTES = 21;
const PLANE_POSE_BYTES = 17;
const FLAK_POSE_BYTES = 8;

const Flag = { crouched: 1, aiming: 2, alive: 4, parachuting: 8 } as const;
/** The weapon is told above the flags. */
const WEAPON_SHIFT = 4;
const HAND_WEAPONS: readonly HandWeapon[] = [...PRIMARY_WEAPONS, Weapon.launcher];
const NOBODY = 0xff;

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
      (HAND_WEAPONS.indexOf(pose.weapon) << WEAPON_SHIFT),
  );
}

export function readPlayerPose(reader: ByteReader): PlayerPose {
  const pose = { id: reader.uint8(), feet: readPlace(reader), yaw: readAngle(reader), pitch: readAngle(reader) };
  const flags = reader.uint8();
  return {
    ...pose,
    weapon: memberAt(flags >> WEAPON_SHIFT, HAND_WEAPONS),
    isCrouched: (flags & Flag.crouched) !== 0,
    isAiming: (flags & Flag.aiming) !== 0,
    isAlive: (flags & Flag.alive) !== 0,
    isParachuting: (flags & Flag.parachuting) !== 0,
  };
}

function writeTankPose(writer: ByteWriter, pose: TankPose): void {
  writer.uint8(pose.id);
  writePlace(writer, pose.place);
  for (const angle of [pose.yaw, pose.pitch, pose.roll, pose.turretYaw, pose.gunPitch]) {
    writeAngle(writer, angle);
  }
  writer
    .uint16(pose.health)
    .uint8(pose.driverId ?? NOBODY)
    .uint8(pose.gunnerId ?? NOBODY);
}

function readTankPose(reader: ByteReader): TankPose {
  return {
    id: reader.uint8(),
    place: readPlace(reader),
    yaw: readAngle(reader),
    pitch: readAngle(reader),
    roll: readAngle(reader),
    turretYaw: readAngle(reader),
    gunPitch: readAngle(reader),
    health: reader.uint16(),
    driverId: readCrew(reader),
    gunnerId: readCrew(reader),
  };
}

function writePlanePose(
  writer: ByteWriter,
  { id, place, yaw, pitch, roll, health, pilotId, isParked }: PlanePose,
): void {
  writer.uint8(id);
  writePlace(writer, place);
  for (const angle of [yaw, pitch, roll]) {
    writeAngle(writer, angle);
  }
  writer
    .uint16(health)
    .uint8(pilotId ?? NOBODY)
    .uint8(isParked ? 1 : 0);
}

function readPlanePose(reader: ByteReader): PlanePose {
  return {
    id: reader.uint8(),
    place: readPlace(reader),
    yaw: readAngle(reader),
    pitch: readAngle(reader),
    roll: readAngle(reader),
    health: reader.uint16(),
    pilotId: readCrew(reader),
    isParked: reader.uint8() === 1,
  };
}

export function vehiclesBytes({ tanks, planes, flaks }: VehiclePoses): number {
  return 3 + tanks.length * TANK_POSE_BYTES + planes.length * PLANE_POSE_BYTES + flaks.length * FLAK_POSE_BYTES;
}

export function writeVehicles(writer: ByteWriter, { tanks, planes, flaks }: VehiclePoses): void {
  writer.uint8(tanks.length).uint8(planes.length).uint8(flaks.length);
  for (const tank of tanks) {
    writeTankPose(writer, tank);
  }
  for (const plane of planes) {
    writePlanePose(writer, plane);
  }
  for (const { id, place, gunnerId } of flaks) {
    writer.uint8(id);
    writePlace(writer, place);
    writer.uint8(gunnerId ?? NOBODY);
  }
}

export function readVehicles(reader: ByteReader): VehiclePoses {
  const [tanks, planes, flaks] = [reader.uint8(), reader.uint8(), reader.uint8()];
  return {
    tanks: Array.from({ length: tanks }, () => readTankPose(reader)),
    planes: Array.from({ length: planes }, () => readPlanePose(reader)),
    flaks: Array.from({ length: flaks }, () => ({
      id: reader.uint8(),
      place: readPlace(reader),
      gunnerId: readCrew(reader),
    })),
  };
}

/**
 * The room that vehicles on the ground take up, rounded as their poses are when they are sent. Both
 * sides must keep bodies out of these very same hulls, or whoever leans on a tank would be corrected
 * all the time.
 */
export function hullsAsSent({ tanks, planes }: Pick<VehiclePoses, "tanks" | "planes">): Hull[] {
  const parked = planes.filter(({ isParked }) => isParked);
  return [
    ...tanks.map(({ id, place, yaw }) => ({
      tankId: id,
      place: asSentPlace(place),
      yaw: asSentAngle(yaw),
      size: HULL,
    })),
    ...parked.map(({ place: [x, y, z], yaw }) => {
      const wheels: Position = [x, y - PARKED_HEIGHT, z];
      return { tankId: null, place: asSentPlace(wheels), yaw: asSentAngle(yaw), size: FUSELAGE };
    }),
  ];
}

function readCrew(reader: ByteReader): number | null {
  const id = reader.uint8();
  return id === NOBODY ? null : id;
}
