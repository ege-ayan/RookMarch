import type { Position } from "../movement/collision.ts";
import type { Hull } from "../movement/hulls.ts";
import type { Aimed } from "../vehicles/turret.ts";
import type { ByteReader } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { asSentAngle, asSentPlace, readAngle, readPlace, writeAngle, writePlace } from "./quantities.ts";

/** How another player is to be drawn. */
export type PlayerPose = { id: number; feet: Position; yaw: number; pitch: number } & PoseFlags;

type PoseFlags = { isCrouched: boolean; isAiming: boolean; isAlive: boolean; hasLauncher: boolean };

/** How a tank is to be drawn, and who sits in it. Without health it is a wreck. */
export type TankPose = Aimed & { id: number; health: number; driverId: number | null; gunnerId: number | null };

export const PLAYER_POSE_BYTES = 12;
export const TANK_POSE_BYTES = 21;

const Flag = { crouched: 1, aiming: 2, alive: 4, launcher: 8 } as const;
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
      (pose.hasLauncher ? Flag.launcher : 0),
  );
}

export function readPlayerPose(reader: ByteReader): PlayerPose {
  const pose = { id: reader.uint8(), feet: readPlace(reader), yaw: readAngle(reader), pitch: readAngle(reader) };
  const flags = reader.uint8();
  return {
    ...pose,
    isCrouched: (flags & Flag.crouched) !== 0,
    isAiming: (flags & Flag.aiming) !== 0,
    isAlive: (flags & Flag.alive) !== 0,
    hasLauncher: (flags & Flag.launcher) !== 0,
  };
}

export function writeTankPose(writer: ByteWriter, pose: TankPose): void {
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

export function readTankPose(reader: ByteReader): TankPose {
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

/**
 * The room a vehicle takes up, rounded as a pose is when it is sent. Both sides must keep bodies out
 * of this very same hull, or whoever leans on a tank would be corrected all the time.
 */
export function hullAsSent({ id, place, yaw }: Hull): Hull {
  return { id, place: asSentPlace(place), yaw: asSentAngle(yaw) };
}

function readCrew(reader: ByteReader): number | null {
  const id = reader.uint8();
  return id === NOBODY ? null : id;
}
