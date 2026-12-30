import { Affliction } from "@rookmarch/shared/night/afflictions";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";

import type { Burst } from "../scene/effects/effects-view.ts";
import type { ShownZombie } from "../scene/zombies/zombies-view.ts";
import { entranceBurst, furnaceBursts, graveBurst, scrapedBurst } from "./gore-looks.ts";
import { breathBursts, chillBurst, flameBursts, mendingBurst, noteBurst, sparkBurst } from "./spell-looks.ts";

/** How tall one is that is as large as a soldier, and how high its mouth is, in metres. */
const HEIGHT = { whole: 1.75, mouth: 1.5 } as const;
/** How long it draws in air before it breathes out. */
const INHALES_SECONDS = 0.65;

/** Something that comes from one of the dead, about so many times a second. */
type Stir = { perSecond: number; bursts: (zombie: ShownZombie) => Burst[] };

function heightOf({ stance }: ShownZombie): number {
  return HEIGHT.whole * ZOMBIE_TRAITS[stance.kind].size;
}

const EARTH: Stir = { perSecond: 14, bursts: ({ stance }) => [graveBurst(stance.feet)] };
const ENTRANCE: Stir = { perSecond: 26, bursts: ({ stance }) => [entranceBurst(stance.breach, stance.feet)] };
const SCRAPING: Stir = { perSecond: 14, bursts: ({ stance }) => [scrapedBurst(stance.feet)] };
const BREATH: Stir = {
  perSecond: 45,
  bursts: ({ stance: { kind, feet, yaw, age } }) =>
    age < INHALES_SECONDS ? [] : breathBursts(feet, yaw, HEIGHT.mouth * ZOMBIE_TRAITS[kind].size),
};
const NOTES: Stir = { perSecond: 40, bursts: (one) => [noteBurst(one.stance.feet, heightOf(one))] };
const MENDING: Stir = { perSecond: 30, bursts: (one) => [mendingBurst(one.stance.feet, heightOf(one) * 1.4)] };

const BY_ACTION = new Map<ZombieAction, Stir>([
  [ZombieAction.rise, ENTRANCE],
  [ZombieAction.sink, EARTH],
  [ZombieAction.stamp, SCRAPING],
  [ZombieAction.charge, SCRAPING],
  [ZombieAction.breathe, BREATH],
  [ZombieAction.cast, MENDING],
  [ZombieAction.sing, NOTES],
]);

const CHIMNEYS: Stir = {
  perSecond: 14,
  bursts: ({ stance: { kind, feet, yaw } }) => furnaceBursts(feet, yaw, ZOMBIE_TRAITS[kind].size),
};
const FLAMES: Stir = { perSecond: 10, bursts: (one) => flameBursts(one.stance.feet, heightOf(one)) };
const COLD: Stir = { perSecond: 9, bursts: (one) => [chillBurst(one.stance.feet, heightOf(one))] };
const SPARKS: Stir = { perSecond: 6, bursts: (one) => [sparkBurst(one.stance.feet, heightOf(one))] };

const BY_KIND = new Map<ZombieKind, Stir>([
  [ZombieKind.stoker, CHIMNEYS],
  [ZombieKind.cinder, FLAMES],
  [ZombieKind.wireman, SPARKS],
]);

const BY_AFFLICTION: readonly (readonly [Affliction, Stir])[] = [
  [Affliction.burn, FLAMES],
  [Affliction.chill, COLD],
  [Affliction.shock, { ...SPARKS, perSecond: 18 }],
];

/** What flies about one of the dead in a frame, because of what it is, does and suffers. */
export function stirred(zombie: ShownZombie, seconds: number): Burst[] {
  const { stance, afflictions } = zombie;
  const suffered = BY_AFFLICTION.filter(([affliction]) => (afflictions & affliction) !== 0).map(([, stir]) => stir);
  return [BY_ACTION.get(stance.action), BY_KIND.get(stance.kind), ...suffered]
    .filter((stir) => stir !== undefined)
    .filter(({ perSecond }) => Math.random() < seconds * perSecond)
    .flatMap(({ bursts }) => bursts(zombie));
}
