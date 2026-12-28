import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import type { Stage } from "@rookmarch/shared/maps/stage";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Color } from "three";

import type { Burst } from "../scene/effects/effects-view.ts";
import type { Light } from "../scene/night/night-light.ts";
import { Lamps } from "./lamps.ts";

/** So many flashes at once are enough to be dazzled. */
const MOST_FLASHES = 5;

/** What the lamps of a tank with somebody at its wheel light up: a patch of ground ahead of it. */
const HEADLIGHT = { ahead: 7, up: 1.2, metres: 13, color: new Color("#ffe9b8") } as const;
/** Those of tanks further away are not worth a light. */
const HEADLIGHTS_SEEN = 90;

/**
 * Star shells: one goes up every so many seconds, burns for some of them while it sinks under its parachute, and lights
 * up everything around one of the places that are fought for.
 */
const FLARE = {
  every: 24,
  burns: 17,
  up: 62,
  sinks: 2.4,
  metres: 105,
  color: new Color("#fff1d6").multiplyScalar(1.7),
} as const;
const SPARKS_PER_SECOND = 26;

/** All that shines in a battle by night. */
export class BattleNight {
  readonly #lamps: Lamps;
  readonly #stage: Stage;
  #flare: Position | null = null;
  #strength = 0;

  constructor(stage: Stage) {
    this.#stage = stage;
    this.#lamps = new Lamps(stage.world, null);
  }

  /** Goes on by a frame. Everybody sees the same flares, as these follow from what is left of the match. */
  advance(secondsLeft: number, seconds: number): Burst[] {
    const { every, burns, sinks, up } = FLARE;
    const shell = Math.floor(secondsLeft / every);
    const age = every - (secondsLeft % every);
    const { hotspots } = this.#stage.map;
    const target = hotspots[(shell * 7 + 3) % Math.max(1, hotspots.length)];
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

  /** What lights up the world for these eyes, the most important first. */
  lights(eyes: Position, { flashes, tanks }: { flashes: readonly Light[]; tanks: readonly TankPose[] }): Light[] {
    const { metres, color } = FLARE;
    const flare: Light[] =
      this.#flare === null ? [] : [{ place: this.#flare, metres, color: color.clone().multiplyScalar(this.#strength) }];
    return [...flashes.slice(-MOST_FLASHES), ...flare, ...headlights(eyes, tanks), ...this.#lamps.lights(eyes, [])];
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

function headlights(eyes: Position, tanks: readonly TankPose[]): Light[] {
  return tanks
    .filter(({ driverId, health }) => driverId !== null && health > 0)
    .filter(({ place }) => Math.hypot(place[0] - eyes[0], place[2] - eyes[2]) < HEADLIGHTS_SEEN)
    .map(({ place: [x, y, z], yaw }) => {
      const [aheadX, , aheadZ] = directionOf(yaw, 0);
      const { ahead, up, metres, color } = HEADLIGHT;
      return { place: [x + aheadX * ahead, y + up, z + aheadZ * ahead], metres, color };
    });
}
