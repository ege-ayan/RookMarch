import type { Position } from "./movement/collision.ts";
import { TICKS_PER_SECOND } from "./rules.ts";
import type { Team } from "./team.ts";

/** What the zones of a map are called, in the order in which it lists them. */
export const ZONE_LETTERS = ["A", "B", "C"] as const;
/** Whoever is on foot or at a gun this near to the middle of a zone, and not far above or below it, counts there. */
export const ZONE_METRES = { across: 9, upwards: 10 } as const;

/** Every zone earns the team that holds it a point this often. */
export const ZONE_POINT_TICKS = TICKS_PER_SECOND * 5;
/** What everybody who helped to take a zone gets for themselves. The team gets nothing for that. */
export const CAPTURE_POINTS = 3;

/** How long one person needs to raise a flag, or to take one down. */
const FLAG_SECONDS = 6;
/** How much quicker each other person makes it, and with how many it cannot get any quicker. */
const HELP = { each: 0.5, most: 5 } as const;
/** With nobody there, the flag goes back to how it was at this share of the speed. */
const DRIFT = 0.5;

/** How it stands with one zone. */
export type ZoneState = {
  /** Whose flag is on the pole, null for none. */
  flag: Team | null;
  /** How far up it is, from 0 to 1. */
  raised: number;
  /** It has been at the top since it came, so the zone belongs to that team until it is down. */
  isHeld: boolean;
  /** Both teams are there, and nothing moves. */
  isContested: boolean;
};

export const FREE_ZONE: ZoneState = { flag: null, raised: 0, isHeld: false, isContested: false };

export function isInZone(middle: Position, feet: Position): boolean {
  const metres = Math.hypot(feet[0] - middle[0], feet[2] - middle[2]);
  return metres < ZONE_METRES.across && Math.abs(feet[1] - middle[1]) < ZONE_METRES.upwards;
}

/** The team that a zone earns points for. */
export function holderOf({ flag, isHeld }: ZoneState): Team | null {
  return isHeld ? flag : null;
}

/** A zone one tick later. `crowds` tells how many of each team are there. The very same object if nothing changes. */
export function stepZone(zone: ZoneState, crowds: ReadonlyMap<Team, number>): ZoneState {
  const [first, ...others] = Array.from(crowds).filter(([, count]) => count > 0);
  if (others.length > 0) {
    return zone.isContested ? zone : { ...zone, isContested: true };
  }
  const calm = zone.isContested ? { ...zone, isContested: false } : zone;
  if (first === undefined) {
    return calm.isHeld ? hoisted(calm, DRIFT) : lowered(calm, DRIFT, null);
  }
  const [team, people] = first;
  const speed = 1 + (Math.min(people, HELP.most) - 1) * HELP.each;
  return calm.flag === team ? hoisted(calm, speed) : lowered(calm, speed, team);
}

function hoisted(zone: ZoneState, speed: number): ZoneState {
  if (zone.raised === 1) {
    return zone;
  }
  const raised = Math.min(1, zone.raised + stepAt(speed));
  return { ...zone, raised, isHeld: zone.isHeld || raised === 1 };
}

/** Once the flag is down, that of `next` takes its place. */
function lowered(zone: ZoneState, speed: number, next: Team | null): ZoneState {
  const raised = Math.max(0, zone.raised - stepAt(speed));
  if (raised > 0) {
    return { ...zone, raised };
  }
  return zone.flag === next ? zone : { ...FREE_ZONE, flag: next };
}

function stepAt(speed: number): number {
  return speed / (FLAG_SECONDS * TICKS_PER_SECOND);
}
