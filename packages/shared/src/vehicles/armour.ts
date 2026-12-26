import type { ArmourDamage } from "../combat/arsenal.ts";
import { BoxFace, entryInto, type HitBox } from "../combat/boxes.ts";
import type { Position } from "../movement/collision.ts";
import { turnedIn } from "./attitude.ts";
import { type Aimed, TURRET_RING } from "./turret.ts";

export type ArmourSide = keyof ArmourDamage;

/** `share` is how much of the line lies before the hit, from 0 to 1. */
export type ArmourHit = { side: ArmourSide; share: number };

/** Metres from the middle of the underside. */
const HULL_BOX: HitBox = { from: [-1.4, 0.25, -2.9], to: [1.4, 1.75, 2.9] };
/** Metres from the turret ring. */
const TURRET_BOX: HitBox = { from: [-1.05, 0, -1.2], to: [1.05, 0.85, 1.4] };

const SIDES: Readonly<Record<BoxFace, ArmourSide>> = {
  [BoxFace.front]: "front",
  [BoxFace.back]: "rear",
  [BoxFace.other]: "side",
};

/** Where a tank is hit on the straight line between two places, or null. */
export function firstArmour(tank: Aimed, from: Position, to: Position): ArmourHit | null {
  const [start, end] = [seenFrom(tank, from), seenFrom(tank, to)];
  const turret = { yaw: tank.turretYaw, pitch: 0, roll: 0 };
  const [turretStart, turretEnd] = [start, end].map(([x, y, z]) =>
    turnedIn(turret, [x - TURRET_RING[0], y - TURRET_RING[1], z - TURRET_RING[2]]),
  );
  const hits = [
    entryInto(HULL_BOX, start, end),
    turretStart === undefined || turretEnd === undefined ? null : entryInto(TURRET_BOX, turretStart, turretEnd),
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
