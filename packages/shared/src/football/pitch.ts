import type { Position } from "../movement/collision.ts";
import { Side } from "../room-plan.ts";
import { WORLD_METRES } from "../world/dimensions.ts";

/**
 * The ground that tank football is played on, in metres. It is level, and its goals lie at the western and eastern
 * ends. The bomb knows nothing but this of it, so no crater and no broken wall ever changes how it rolls.
 */
export const PITCH = {
  middle: [WORLD_METRES.x / 2, WORLD_METRES.z / 2],
  /** The height of the grass. */
  floor: 20,
  halfLength: 48,
  halfWidth: 30,
  /** A diagonal wall cuts so much off every corner, so that the bomb cannot hide there. */
  corner: 9,
} as const;

export const GOAL = { halfWidth: 9, depth: 7, height: 5 } as const;

/** The end of the pitch that a side defends: -1 in the west, and 1 in the east. */
export function endOf(side: Side): -1 | 1 {
  return side === Side.west ? -1 : 1;
}

/** The middle of the line that a side defends. */
export function goalOf(side: Side): Position {
  return [PITCH.middle[0] + endOf(side) * PITCH.halfLength, PITCH.floor, PITCH.middle[1]];
}

/** How deep something round is in a wall of the pitch, and which way out of it. */
export type WallContact = { depth: number; normal: readonly [x: number, z: number] };

/** Every wall of the pitch that something round reaches into. Nothing flies over them. */
export function wallsAt([x, y, z]: Position, radius: number): WallContact[] {
  const [away, aside] = [x - PITCH.middle[0], z - PITCH.middle[1]];
  const [signX, signZ] = [away < 0 ? -1 : 1, aside < 0 ? -1 : 1];
  // All four quarters are alike.
  const isUnderBar = y + radius < PITCH.floor + GOAL.height;
  return quarterWalls(Math.abs(away), Math.abs(aside), radius, isUnderBar).map(({ depth, normal }) => {
    return { depth, normal: [normal[0] * signX, normal[1] * signZ] };
  });
}

function quarterWalls(x: number, z: number, radius: number, isUnderBar: boolean): WallContact[] {
  const { halfLength, halfWidth, corner } = PITCH;
  const mouth = isUnderBar ? GOAL.halfWidth : 0;
  const contacts: WallContact[] = [
    { depth: z + radius - halfWidth, normal: [0, -1] },
    {
      depth: (x + z - (halfLength + halfWidth - corner)) * Math.SQRT1_2 + radius,
      normal: [-Math.SQRT1_2, -Math.SQRT1_2],
    },
    { depth: x + radius - halfLength - GOAL.depth, normal: [-1, 0] },
  ];
  if (z >= mouth) {
    contacts.push({ depth: x + radius - halfLength, normal: [-1, 0] });
  } else if (x >= halfLength) {
    contacts.push({ depth: z + radius - mouth, normal: [0, -1] });
  } else {
    // Before the mouth of the goal only its post is near.
    const [awayX, awayZ] = [x - halfLength, z - mouth];
    const metres = Math.hypot(awayX, awayZ);
    contacts.push({ depth: radius - metres, normal: [awayX / metres, awayZ / metres] });
  }
  return contacts.filter(({ depth }) => depth > 0);
}

/** Whether a place is right between the posts of a goal, or in front of them. */
export function isBeforeGoal([, , z]: Position): boolean {
  return Math.abs(z - PITCH.middle[1]) < GOAL.halfWidth;
}

/** Whose goal something round is in, as a whole. Null on the pitch. */
export function goalAround([x]: Position, radius: number): Side | null {
  const away = x - PITCH.middle[0];
  if (Math.abs(away) < PITCH.halfLength + radius) {
    return null;
  }
  return away < 0 ? Side.west : Side.east;
}
