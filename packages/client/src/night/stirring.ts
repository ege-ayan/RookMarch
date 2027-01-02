import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";

import type { Burst } from "../scene/effects/effects-view.ts";
import type { ShownZombie } from "../scene/zombies/shown-zombie.ts";
import { flameBursts, graveBurst, scrapedBurst } from "./gore-looks.ts";

/** How tall one is that is as large as a soldier, in metres. */
const HEIGHT = 1.75;

/** Something that comes from one of the dead, about so many times a second. */
type Stir = { perSecond: number; bursts: (zombie: ShownZombie) => Burst[] };

const DIGGING: Stir = { perSecond: 26, bursts: ({ stance }) => [graveBurst(stance.feet)] };
const SCRAPING: Stir = { perSecond: 14, bursts: ({ stance }) => [scrapedBurst(stance.feet)] };
const FLAMES: Stir = {
  perSecond: 10,
  bursts: ({ stance: { feet, kind } }) => flameBursts(feet, HEIGHT * ZOMBIE_TRAITS[kind].size),
};

const BY_ACTION: ReadonlyMap<ZombieAction, Stir> = new Map<ZombieAction, Stir>([
  [ZombieAction.rise, DIGGING],
  [ZombieAction.stamp, SCRAPING],
  [ZombieAction.charge, SCRAPING],
]);

/** What flies about one of the dead in a frame, because of what it does and suffers. */
export function stirred(zombie: ShownZombie, seconds: number): Burst[] {
  return [BY_ACTION.get(zombie.stance.action), zombie.isBurning ? FLAMES : undefined]
    .filter((stir) => stir !== undefined)
    .filter(({ perSecond }) => Math.random() < seconds * perSecond)
    .flatMap(({ bursts }) => bursts(zombie));
}
