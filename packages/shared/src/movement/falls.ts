import { TICKS_PER_SECOND } from "../rules.ts";
import type { PlayerState } from "./player.ts";
import { GRAVITY } from "./step-player.ts";

/** Metres. A window on the first floor is still a way out. */
const HARMLESS_FALL = 3.2;
/** Nobody dies of less than this, however weak they are, and nobody survives more. */
const DEADLY_FALL = 12;
/** The first metres beyond what is harmless cost the most. */
const CURVE = { damage: 42, metres: 2.2 } as const;

/** The health that someone has left who has come down as they did in one tick. A ladder, a parachute or deep water breaks any fall. */
export function healthAfterFall(before: PlayerState, after: PlayerState, health: number): number {
  if (before.isGrounded || !after.isGrounded || before.isParachuting || after.sink > 0) {
    return health;
  }
  const speed = Math.max(0, GRAVITY / TICKS_PER_SECOND - before.velocity[1]);
  return healthAfterMetres(speed ** 2 / (2 * GRAVITY), health);
}

function healthAfterMetres(metres: number, health: number): number {
  if (metres >= DEADLY_FALL) {
    return 0;
  }
  const beyond = Math.max(0, metres - HARMLESS_FALL);
  const damage = Math.round(CURVE.damage * Math.log1p(beyond / CURVE.metres));
  return Math.min(health, Math.max(1, health - damage));
}
