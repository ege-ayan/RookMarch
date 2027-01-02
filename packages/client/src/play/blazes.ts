import { BLAZE } from "@rookmarch/shared/combat/blaze";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Color } from "three";

import type { Burst } from "../scene/effects/effects-view.ts";
import type { Light } from "../scene/night/night-light.ts";
import { burningPuffs } from "./burst-looks.ts";

const FLAMES_PER_SECOND = 90;
/** Every so many flames there is one with smoke over it. */
const SMOKE_EVERY = 16;
const GLOW = new Color("#ff9a48");

type Blaze = { place: Position; secondsLeft: number };

/** What burns on the ground after a bottle of petrol. */
export class Blazes {
  #all: Blaze[] = [];
  #due = 0;

  add(place: Position): void {
    this.#all = [...this.#all, { place, secondsLeft: BLAZE.ticks / TICKS_PER_SECOND }];
  }

  /** Lets time pass. Returns the flames that leap up meanwhile. */
  advance(seconds: number): Burst[] {
    this.#all = this.#all
      .map(({ place, secondsLeft }) => ({ place, secondsLeft: secondsLeft - seconds }))
      .filter(({ secondsLeft }) => secondsLeft > 0);
    this.#due += seconds * FLAMES_PER_SECOND;
    const count = Math.floor(this.#due);
    this.#due -= count;
    return this.#all.flatMap(({ place }) =>
      Array.from({ length: count }, () => within(place)).flatMap((spot) =>
        Math.random() * SMOKE_EVERY < 1 ? [emberBurst(spot), ...burningPuffs(spot, false)] : [emberBurst(spot)],
      ),
    );
  }

  get lights(): Light[] {
    return this.#all.map(({ place: [x, y, z] }) => {
      const flicker = 0.85 + Math.random() * 0.3;
      return { place: [x, y + 1, z], metres: BLAZE.metres * 4.5, color: GLOW.clone().multiplyScalar(flicker) };
    });
  }
}

function emberBurst(place: Position): Burst {
  const look = { color: "#ff8a2e", count: 1, size: 0.24, speed: 1.8, seconds: 0.7, gravity: -2.4 } as const;
  return { place, towards: [0, 1, 0], shines: true, ...look };
}

/** Anywhere in the fire, as often near its middle as at its edge. */
function within([x, y, z]: Position): Position {
  const [turn, metres] = [Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * BLAZE.metres];
  return [x + Math.sin(turn) * metres, y + 0.15, z + Math.cos(turn) * metres];
}
