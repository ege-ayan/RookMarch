import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import type { Stage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Color } from "three";

import type { Burst } from "../scene/effects/effects-view.ts";
import type { Light } from "../scene/night/night-light.ts";

/** So many flashes at once are enough to be dazzled. */
const MOST_FLASHES = 5;

/** What star shells light up, one after the other, and how many seconds lie between two of them. */
export type Shelling = { targets: readonly FlatPlace[]; every: number };

/** Each burns for so many seconds while it sinks under its parachute. */
const FLARE = {
  burns: 15,
  up: 62,
  sinks: 2.4,
  metres: 105,
  color: new Color("#fff1d6").multiplyScalar(1.7),
} as const;
const SPARKS_PER_SECOND = 26;

/** All that shines over a battle by night. */
export class BattleNight {
  readonly #stage: Stage;
  readonly #shelling: Shelling;
  #flare: Position | null = null;
  #strength = 0;

  /** Usually the places are lit up that are fought for. */
  constructor(stage: Stage, shelling: Shelling = { targets: stage.map.hotspots, every: 80 }) {
    this.#stage = stage;
    this.#shelling = shelling;
  }

  /** Goes on by a frame. Everybody sees the same flares, as these follow from what is left of the match. */
  advance(secondsLeft: number, seconds: number): Burst[] {
    const { burns, sinks, up } = FLARE;
    const { targets, every } = this.#shelling;
    const shell = Math.floor(secondsLeft / every);
    const age = every - (secondsLeft % every);
    const target = targets[(shell * 7 + 3) % Math.max(1, targets.length)];
    if (target === undefined || age > burns) {
      this.#flare = null;
      return [];
    }
    const [x, z] = drifting(target, age);
    const ground = this.#stage.map.ground(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)) * BLOCK_METRES;
    this.#flare = [x, ground + up - age * sinks, z];
    // It takes a moment to catch fire, flickers, and dies down.
    const flicker = 0.92 + 0.08 * Math.sin(age * 31) * Math.sin(age * 13);
    this.#strength = Math.min(1, age * 2, (burns - age) / 3) * flicker;
    return Math.random() < seconds * SPARKS_PER_SECOND ? [sparks(this.#flare)] : [];
  }

  /** What lights up the world around itself, the most important first. Lamps that shine one way come besides these. */
  lights(flashes: readonly Light[]): Light[] {
    const { metres, color } = FLARE;
    const flare: Light[] =
      this.#flare === null ? [] : [{ place: this.#flare, metres, color: color.clone().multiplyScalar(this.#strength) }];
    return [...flashes.slice(-MOST_FLASHES), ...flare];
  }
}

function drifting([x, z]: FlatPlace, age: number): FlatPlace {
  return [x - 8 + age, z + 4 - age * 0.5];
}

/** What drips from a flare. It is what is seen of it, too. */
function sparks(place: Position): Burst {
  const look = { color: "#fff6dc", count: 2, size: 0.55, speed: 0.6, seconds: 0.5, gravity: 5 } as const;
  return { place, towards: [0, -1, 0], shines: true, ...look };
}
