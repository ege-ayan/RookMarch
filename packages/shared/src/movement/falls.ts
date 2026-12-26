import { TICKS_PER_SECOND } from "../rules.ts";
import type { PlayerState } from "./player.ts";
import { GRAVITY } from "./step-player.ts";

/** Metres. A window on the first floor is still a way out. */
const HARMLESS_FALL = 3;
const DEADLY_FALL = 9;
const DEADLY_DAMAGE = 100;

/** What it costs someone to come down as they did in one tick. A ladder or a parachute breaks any fall. */
export function fallDamage(before: PlayerState, after: PlayerState): number {
  if (before.isGrounded || !after.isGrounded || before.isParachuting) {
    return 0;
  }
  const speed = Math.max(0, GRAVITY / TICKS_PER_SECOND - before.velocity[1]);
  const metres = speed ** 2 / (2 * GRAVITY);
  return Math.max(0, ((metres - HARMLESS_FALL) / (DEADLY_FALL - HARMLESS_FALL)) * DEADLY_DAMAGE);
}
