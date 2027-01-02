import { BodyPart, type PartBox } from "../combat/hit-boxes.ts";
import { ZombieKind } from "./zombie-kinds.ts";

export type ZombieTraits = {
  /** As a share of the health that is common in the push. */
  health: number;
  /** Metres per second. */
  speed: number;
  /** How much faster it is over the last few metres. */
  lunge: number;
  /** Next to a soldier. */
  size: number;
  /** What a blow of it does, as a share of what is common in the push. */
  force: number;
  /** Nothing throws it back or holds it up for long. */
  isHeavy: boolean;
};

const COMMON = { health: 1, lunge: 1, size: 1, force: 1, isHeavy: false } as const;

export const ZOMBIE_TRAITS: Readonly<Record<ZombieKind, ZombieTraits>> = {
  [ZombieKind.walker]: { ...COMMON, speed: 2.4, lunge: 1.6 },
  [ZombieKind.runner]: { ...COMMON, health: 0.8, speed: 6 },
  [ZombieKind.howler]: { ...COMMON, health: 1.8, speed: 4, size: 1.05 },
  [ZombieKind.ox]: { health: 14, speed: 2.6, lunge: 1, size: 1.38, force: 2.2, isHeavy: true },
};

/** Without legs they crawl, whatever they were. */
export const CRAWL_SPEED = 1.5;

/** As a soldier would wear it. */
const ON_ITS_BACK: PartBox = { part: BodyPart.sore, from: [-0.24, 0.85, 0.24], to: [0.24, 1.45, 0.55] };

/** What there is to hit on one of the dead besides its body: where it hurts. */
export function extrasOf(kind: ZombieKind): readonly PartBox[] {
  return kind === ZombieKind.ox ? [ON_ITS_BACK] : [];
}
