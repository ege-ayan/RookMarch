import type { Position } from "@rookmarch/shared/movement/collision";
import { isWellUnder, surfaceOver } from "@rookmarch/shared/movement/swimming";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";

import type { Burst } from "../scene/effects/effects-view.ts";

/** Somebody who may be in the water. */
export type Bather = Pick<PlayerPose, "id" | "feet" | "isSwimming" | "isCrouched" | "isAlive">;

/** What the water does around somebody. `strength` is from 0 to 1. */
export type Splash = { place: Position; strength: number };

const FOAM = "#dbe9ea";
const SPRAY = "#9dbcc0";
/** Seconds between two strokes that are heard, and between two breaths of a diver that rise to the surface. */
const STROKE_SECONDS = 0.85;
const BUBBLE_SECONDS = 0.55;
/** Slower than this nobody makes waves, in metres per second. */
const STILL_SPEED = 0.6;
const STROKE_STRENGTH = 0.22;
/** Of whoever goes under or comes up. */
const DIP_STRENGTH = 0.45;

type Seen = { feet: Position; isSwimming: boolean; isUnder: boolean; until: number };

/** What is to be seen, and what is to be heard. */
type Stir = { bursts: readonly Burst[]; splashes: readonly Splash[] };

const NOTHING: Stir = { bursts: [], splashes: [] };

/** Watches who gets into the water and swims in it. */
export class Ripples {
  #seen = new Map<number, Seen>();

  /** What has happened since the last frame. */
  advance(bathers: readonly Bather[], seconds: number): Stir {
    const before = this.#seen;
    this.#seen = new Map();
    const stirs = bathers.map((bather) => this.#follow(bather, before.get(bather.id), seconds));
    return { bursts: stirs.flatMap(({ bursts }) => bursts), splashes: stirs.flatMap(({ splashes }) => splashes) };
  }

  #follow(bather: Bather, before: Seen | undefined, seconds: number): Stir {
    const { id, feet, isSwimming, isAlive } = bather;
    const now: Seen = { feet, isSwimming, isUnder: isWellUnder(bather), until: (before?.until ?? 0) - seconds };
    this.#seen.set(id, now);
    if (before === undefined || !isAlive) {
      return NOTHING;
    }
    const place = surfaceOver(bather);
    const isPlunging = isSwimming && !before.isSwimming;
    if (isPlunging || now.isUnder !== before.isUnder) {
      const strength = isPlunging ? 1 : DIP_STRENGTH;
      return { bursts: splashBursts(place, strength), splashes: [{ place, strength }] };
    }
    if (!isSwimming || now.until > 0) {
      return NOTHING;
    }
    now.until = now.isUnder ? BUBBLE_SECONDS : STROKE_SECONDS;
    if (now.isUnder) {
      return { bursts: [bubbles(place)], splashes: [] };
    }
    const speed = Math.hypot(feet[0] - before.feet[0], feet[2] - before.feet[2]) / Math.max(seconds, 1e-3);
    return speed < STILL_SPEED ? NOTHING : { bursts: [wash(place)], splashes: [{ place, strength: STROKE_STRENGTH }] };
  }
}

function splashBursts(place: Position, strength: number): Burst[] {
  const count = (most: number): number => Math.ceil(most * strength);
  return [
    { place, towards: [0, 2, 0], color: FOAM, count: count(26), size: 0.13, speed: 4.4 * strength, seconds: 0.8 },
    { place, towards: [0, 0.7, 0], color: SPRAY, count: count(30), size: 0.1, speed: 3.6, seconds: 0.7 },
  ];
}

function wash(place: Position): Burst {
  return { place, towards: [0, 0.6, 0], color: FOAM, count: 5, size: 0.09, speed: 1.2, seconds: 0.45 };
}

function bubbles(place: Position): Burst {
  return { place, towards: [0, 0.5, 0], color: FOAM, count: 3, size: 0.07, speed: 0.5, seconds: 0.5, gravity: 1 };
}
