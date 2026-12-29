import { BoxFace, entryInto } from "../combat/boxes.ts";
import type { ArmourDamage } from "../combat/firearm.ts";
import type { Position } from "../movement/collision.ts";
import { placeBetween } from "../world/raycast.ts";
import { turnedIn } from "./attitude.ts";
import { tankBuild } from "./tank-builds.ts";
import { type Breakthrough, organsHit, TankOrgan } from "./tank-insides.ts";
import { tankTraits } from "./tank-traits.ts";
import type { Aimed } from "./turret.ts";

/** What is hit from above, wherever that is. */
const TOP = "top";
export type ArmourSide = keyof ArmourDamage | typeof TOP;

/**
 * `share` is how much of the line lies before the hit, from 0 to 1. `squareness` is 1 for what hits a plate at a
 * right angle, and nearly 0 for what only brushes it.
 */
export type ArmourHit = Breakthrough & { side: ArmourSide; share: number; squareness: number };

/** What a hit does to a tank. Nothing gets through a plate that it glances off. */
export type ArmourWound = { damage: number; isGlancing: boolean; organs: readonly TankOrgan[] };

const SIDES: Readonly<Record<BoxFace, ArmourSide>> = {
  [BoxFace.front]: "front",
  [BoxFace.back]: "rear",
  [BoxFace.other]: "side",
};

/** What comes in flatter than this glances off, and does only a share of its damage. */
const GLANCING = { squareness: 0.28, share: 0.15 } as const;
/** Something this weak only scratches the paint, and with less than the second it leaves no splinters. */
const WEAK = { harmless: 60, solid: 250 } as const;
/** The share of its damage to people that a bullet does to thin metal. */
const THIN_SHARE = 0.6;
/** Ammunition that goes off does so much more damage. */
const EXPLODING = 1.6;

/** Where a tank is hit on the straight line between two places, or null. */
export function firstArmour(tank: Aimed, from: Position, to: Position): ArmourHit | null {
  const build = tankBuild(tank);
  const [start, end] = [seenFrom(tank, from), seenFrom(tank, to)];
  const turret = { yaw: tank.turretYaw, pitch: 0, roll: 0 };
  const inTurret = ([x, y, z]: Position): Position => {
    return turnedIn(turret, [x - build.ring[0], y - build.ring[1], z - build.ring[2]]);
  };
  const [turretStart, turretEnd] = [inTurret(start), inTurret(end)];
  const hits = [
    { entry: entryInto(build.hull, start, end), way: wayFrom(start, end) },
    { entry: entryInto(build.turret, turretStart, turretEnd), way: wayFrom(turretStart, turretEnd) },
  ].flatMap(({ entry, way }) => (entry === null ? [] : [{ ...entry, squareness: Math.abs(way[entry.axis]) }]));
  const [first] = hits.toSorted((one, other) => one.share - other.share);
  if (first === undefined) {
    return null;
  }
  const { share, face, axis, squareness } = first;
  const through = { place: placeBetween(start, end, share), way: wayFrom(start, end), turretYaw: tank.turretYaw };
  const isFromAbove = axis === 1 && start[1] > end[1];
  return { side: isFromAbove ? TOP : SIDES[face], share, squareness, ...through };
}

/** What a bullet does to a vehicle that is made of thin metal, or to one that has no roof and is hit from above. */
export function pierced(tank: Aimed, { side }: Pick<ArmourHit, "side">, damage: number): number {
  const { isSoft, isOpen } = tankTraits(tank);
  return isSoft || (isOpen && side === TOP) ? damage * THIN_SHARE : 0;
}

/** What a hit does that takes this much from bare steel, by the side that it hits. */
export function woundOf(tank: Aimed, hit: ArmourHit, strength: ArmourDamage): ArmourWound {
  const { armour, roof } = tankTraits(tank);
  // Nobody makes the plates on top as thick as those that face the enemy.
  const damage = hit.side === TOP ? strength.rear * roof : strength[hit.side] * armour[hit.side];
  if (damage < WEAK.harmless) {
    return { damage, isGlancing: false, organs: [] };
  }
  if (hit.squareness < GLANCING.squareness) {
    return { damage: damage * GLANCING.share, isGlancing: true, organs: [] };
  }
  const organs = organsHit(tank, hit, strength.side >= WEAK.solid);
  return { damage: organs.includes(TankOrgan.ammunition) ? damage * EXPLODING : damage, isGlancing: false, organs };
}

function wayFrom(start: Position, end: Position): Position {
  const [x, y, z] = [end[0] - start[0], end[1] - start[1], end[2] - start[2]];
  const metres = Math.max(Number.EPSILON, Math.hypot(x, y, z));
  return [x / metres, y / metres, z / metres];
}

function seenFrom(tank: Aimed, [x, y, z]: Position): Position {
  return turnedIn(tank, [x - tank.place[0], y - tank.place[1], z - tank.place[2]]);
}
