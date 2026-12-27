import { BoxFace, entryInto } from "../combat/boxes.ts";
import type { ArmourDamage } from "../combat/firearm.ts";
import type { Position } from "../movement/collision.ts";
import { turnedIn } from "./attitude.ts";
import { tankBuild } from "./tank-builds.ts";
import type { Aimed } from "./turret.ts";

export type ArmourSide = keyof ArmourDamage;

/** `share` is how much of the line lies before the hit, from 0 to 1. */
export type ArmourHit = { side: ArmourSide; share: number };

const SIDES: Readonly<Record<BoxFace, ArmourSide>> = {
  [BoxFace.front]: "front",
  [BoxFace.back]: "rear",
  [BoxFace.other]: "side",
};

/** Where a tank is hit on the straight line between two places, or null. */
export function firstArmour(tank: Aimed, from: Position, to: Position): ArmourHit | null {
  const build = tankBuild(tank);
  const [start, end] = [seenFrom(tank, from), seenFrom(tank, to)];
  const turret = { yaw: tank.turretYaw, pitch: 0, roll: 0 };
  const [turretStart, turretEnd] = [start, end].map(([x, y, z]) =>
    turnedIn(turret, [x - build.ring[0], y - build.ring[1], z - build.ring[2]]),
  );
  const hits = [
    entryInto(build.hull, start, end),
    turretStart === undefined || turretEnd === undefined ? null : entryInto(build.turret, turretStart, turretEnd),
  ].filter((entry) => entry !== null);
  const [first, second] = hits;
  if (first === undefined) {
    return null;
  }
  const nearest = second !== undefined && second.share < first.share ? second : first;
  return { side: SIDES[nearest.face], share: nearest.share };
}

function seenFrom(tank: Aimed, [x, y, z]: Position): Position {
  return turnedIn(tank, [x - tank.place[0], y - tank.place[1], z - tank.place[2]]);
}
