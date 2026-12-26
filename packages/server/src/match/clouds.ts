import { cloudOver, SMOKE } from "@rookmarch/shared/combat/smoke";
import type { Position } from "@rookmarch/shared/movement/collision";

/** A line of sight ends this deep in the smoke, which is thin at its edge. */
const DENSE_METRES = SMOKE.metres * 0.8;

/** The smoke that hangs over a battle. */
export class Clouds {
  #clouds: { middle: Position; until: number }[] = [];

  /** Smoke pours out of a grenade that lies there. */
  add(place: Position, tick: number): void {
    this.#clouds.push({ middle: cloudOver(place), until: tick + SMOKE.ticks });
  }

  step(tick: number): void {
    this.#clouds = this.#clouds.filter(({ until }) => until > tick);
  }

  /** Whether smoke hides two places from each other. */
  isBetween(from: Position, to: Position): boolean {
    return this.#clouds.some(({ middle }) => distanceToWay(middle, from, to) < DENSE_METRES);
  }
}

/** How near a straight way between two places comes to a third one. */
function distanceToWay(place: Position, from: Position, to: Position): number {
  const way = [to[0] - from[0], to[1] - from[1], to[2] - from[2]] as const;
  const away = [place[0] - from[0], place[1] - from[1], place[2] - from[2]] as const;
  const square = Math.max(Number.EPSILON, way[0] ** 2 + way[1] ** 2 + way[2] ** 2);
  const share = Math.min(1, Math.max(0, (way[0] * away[0] + way[1] * away[1] + way[2] * away[2]) / square));
  return Math.hypot(away[0] - way[0] * share, away[1] - way[1] * share, away[2] - way[2] * share);
}
