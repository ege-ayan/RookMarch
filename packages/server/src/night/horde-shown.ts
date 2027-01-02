import { extrasOf } from "@rookmarch/shared/night/zombie-traits";
import type { ZombiePose } from "@rookmarch/shared/protocol/horde-messages";

import { FIRST_FOE_ID } from "../match/battle.ts";
import type { Combatant } from "../match/projectiles.ts";
import type { Horde } from "./horde.ts";
import { sizeOf } from "./zombie.ts";

/** How all of them are to be drawn. */
export function posesOf(horde: Horde): ZombiePose[] {
  return Array.from(horde.zombies, (zombie) => {
    const { id, kind, feet, yaw, action, hasHelmet, hasLegs, burn } = zombie;
    return { id, kind, feet, yaw, action, hasHelmet, hasLegs, isBurning: burn.ticks > 0 };
  });
}

/** What there is of them to hit. */
export function targetsOf(horde: Horde): Combatant[] {
  return Array.from(horde.zombies, (zombie) => {
    const { id, kind, feet, yaw, hasLegs } = zombie;
    const shape = { isCrouched: !hasLegs, size: sizeOf(zombie), extras: extrasOf(kind) };
    return { id: FIRST_FOE_ID + id, team: null, feet, yaw, isSheltered: false, ...shape };
  });
}
