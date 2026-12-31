import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { alongHull, type Hull } from "@rookmarch/shared/movement/hulls";
import { hullsAsSent, type TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { tankHull } from "@rookmarch/shared/vehicles/tank-hulls";

import type { Ground } from "./ground.ts";

/** How far ahead a driver looks for others, and how far a gap must reach to be worth it, in metres. */
const OUTLOOK = { most: 13, least: 6 } as const;
/** How closely the way ahead is looked at, and how much room is left beside others, in metres. */
const STEP_METRES = 1;
const ROOM_METRES = 0.5;
/** Radians to either side of the way, tried one after the other. */
const DETOURS = [0.3, 0.6, 0.9, 1.25, 1.6] as const;
/** The place where somebody got stuck is this large, in metres, and is kept clear of for so long. */
const SNAG = { ahead: 3.5, radius: 2, ticks: TICKS_PER_SECOND * 25 } as const;

/** Which way a driver turns. To the right is less yaw. */
type Side = -1 | 1;

/** Keeps a driver from running into other vehicles, and from getting stuck twice at the same place. */
export class Traffic {
  readonly #ground: Pick<Ground, "isStraight">;
  #snags: { place: Position; until: number }[] = [];
  /** They stay on the side on which they have begun to pass. Everybody begins on the right, so two who meet both pass. */
  #side: Side = -1;

  constructor(ground: Pick<Ground, "isStraight">) {
    this.#ground = ground;
  }

  /** A tank does not get on where it stands, though it drives this way. */
  snagged({ place }: TankPose, yaw: number, tick: number): void {
    this.#snags.push({ place: ahead(place, yaw, SNAG.ahead), until: tick + SNAG.ticks });
  }

  /** The direction closest to the wanted one in which there is room, or null when there is none. */
  clearYaw(
    tank: TankPose,
    others: readonly TankPose[],
    { yaw, metres }: { yaw: number; metres: number },
  ): number | null {
    const hulls = around(tank, others);
    const reach = Math.min(OUTLOOK.most, Math.max(OUTLOOK.least, metres));
    if (!this.#isBlocked(tank, hulls, yaw, reach)) {
      this.#side = -1;
      return yaw;
    }
    const sides: readonly Side[] = this.#side === 1 ? [1, -1] : [-1, 1];
    for (const side of sides) {
      const detour = DETOURS.map((radians) => yaw + side * radians).find((way) => {
        const isOpen = this.#ground.isStraight(tank.place, ahead(tank.place, way, OUTLOOK.least));
        return isOpen && !this.#isBlocked(tank, hulls, way, OUTLOOK.least);
      });
      if (detour !== undefined) {
        this.#side = side;
        return detour;
      }
    }
    return null;
  }

  /** Whether somebody stands right behind a tank. */
  isRearBlocked(tank: TankPose, others: readonly TankPose[]): boolean {
    return this.#isBlocked(tank, around(tank, others), tank.yaw + Math.PI, OUTLOOK.least);
  }

  forget(tick: number): void {
    this.#snags = this.#snags.filter(({ until }) => until > tick);
  }

  #isBlocked(tank: TankPose, hulls: readonly Hull[], yaw: number, reach: number): boolean {
    const { halfWidth, halfLength } = tankHull(tank).size;
    const samples = Array.from({ length: Math.ceil(reach / STEP_METRES) }, (_, step) => {
      return ahead(tank.place, yaw, (step + 1) * STEP_METRES);
    });
    // Its own nose is ahead of the samples, so the last of them count for all that is in front of it.
    const isInHull = (hull: Hull): boolean => samples.some((place) => isTouching(hull, tank.place, place, halfWidth));
    const isInSnag = this.#snags.some(({ place: snag }) => {
      return samples.some((place) => isComingTo(snag, tank.place, place, SNAG.radius));
    });
    return (
      isInSnag ||
      hulls.some(isInHull) ||
      hulls.some((hull) => isTouching(hull, tank.place, ahead(tank.place, yaw, reach + halfLength), halfWidth))
    );
  }
}

function ahead([x, y, z]: Position, yaw: number, metres: number): Position {
  const [east, , south] = directionOf(yaw, 0);
  return [x + east * metres, y, z + south * metres];
}

/** The hulls of the others that are near enough to matter. */
function around(tank: TankPose, others: readonly TankPose[]): Hull[] {
  const near = others.filter(({ id, place }) => {
    return id !== tank.id && flat(place, tank.place) < OUTLOOK.most * 2 && Math.abs(place[1] - tank.place[1]) < 3;
  });
  return hullsAsSent(near);
}

/** Whether somebody who goes there is in the room of a hull, and has not just come out of it. */
function isTouching(hull: Hull, from: Position, to: Position, halfWidth: number): boolean {
  const [across, along] = alongHull(hull, to[0], to[2]);
  const room = halfWidth + ROOM_METRES;
  const isIn = Math.abs(across) < hull.size.halfWidth + room && Math.abs(along) < hull.size.halfLength + room;
  return isIn && flat(hull.place, to) < flat(hull.place, from);
}

function isComingTo(place: Position, from: Position, to: Position, metres: number): boolean {
  return flat(place, to) < metres && flat(place, to) < flat(place, from);
}

function flat(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[2] - other[2]);
}
