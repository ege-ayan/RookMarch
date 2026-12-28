import type { GameMap } from "@rookmarch/shared/maps/game-map";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { StoreKind } from "@rookmarch/shared/night/stores";
import { isHeavy, POOL_METRES } from "@rookmarch/shared/night/zombie-kinds";
import type { FallNews, ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

import type { Hearing } from "../play/spectacle.ts";
import type { Burst } from "../scene/effects/effects-view.ts";
import type { Light } from "../scene/night/night-light.ts";
import type { ShownStore } from "../scene/stores/stores-view.ts";
import type { ShownNight } from "../scene/world-view.ts";
import { DeadBodies } from "./dead-bodies.ts";
import { DeadChoir } from "./dead-choir.ts";
import { Cry } from "./dead-voices.ts";
import { bubbleBurst } from "./gore-looks.ts";
import { Lamps } from "./lamps.ts";

/** What the torch of somebody else lights up: a patch some way ahead of them. */
const TORCH = { ahead: 3, metres: 7, color: new Color("#fff0c8").multiplyScalar(0.8) } as const;
/** So that each kind of store can be told from afar. */
const STORE_LIGHTS: Readonly<Record<StoreKind, Color>> = {
  [StoreKind.ammunition]: new Color("#e8e2c0"),
  [StoreKind.guns]: new Color("#ff9a4a"),
  [StoreKind.rations]: new Color("#8fe08a"),
  [StoreKind.armourer]: new Color("#7fb8ff"),
};
const STORE_LIGHT_METRES = 6;

/** Of what glows by itself. */
const POOL_LIGHT = { metres: 5, color: new Color("#6fd02a").multiplyScalar(0.55) } as const;
const FIRELIGHT = { metres: 7, color: new Color("#ff7a26").multiplyScalar(0.9) } as const;
const BUBBLES_PER_SECOND = 16;

/** So many flashes at once are enough to be dazzled. */
const MOST_FLASHES = 4;

/** Everything that only a night has to be seen and heard. */
export class NightScene {
  readonly #bodies: DeadBodies;
  readonly #choir = new DeadChoir();
  readonly #lamps: Lamps | null;
  readonly stores: readonly ShownStore[];
  readonly #storeLights: readonly Light[];
  #pools: readonly Position[] = [];

  constructor(world: VoxelWorld, { night, ground }: GameMap) {
    this.stores = (night?.stores ?? []).map(({ kind, at: [x, z], yaw }) => {
      const level = ground(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES));
      return { kind, place: [x, level * BLOCK_METRES, z], yaw };
    });
    this.#storeLights = this.stores.map(({ kind, place: [x, y, z], yaw }) => {
      const [aheadX, , aheadZ] = directionOf(yaw, 0);
      return { place: [x + aheadX, y + 1.9, z + aheadZ], metres: STORE_LIGHT_METRES, color: STORE_LIGHTS[kind] };
    });
    this.#bodies = new DeadBodies(world);
    this.#lamps = night === null ? null : new Lamps(world, night.area);
  }

  /** Goes on by a frame. Returns what flies about because of it. */
  advance(
    {
      zombies,
      falls,
      pools,
    }: { zombies: readonly ZombiePose[]; falls: readonly FallNews[]; pools: readonly Position[] },
    seconds: number,
    hearing: Hearing,
  ): Burst[] {
    const { begun, fallen, clanged } = this.#bodies.advance(zombies, falls, seconds);
    for (const place of fallen) {
      hearing.sounds?.cry(Cry.gasp, place);
    }
    for (const place of clanged) {
      hearing.sounds?.clang(place);
    }
    this.#choir.sing(this.#bodies.up, begun, seconds, hearing);
    this.#pools = pools;
    return [...this.#bodies.takeBursts(), ...bubblesOf(pools, seconds)];
  }

  #glow(): Light[] {
    const wet = this.#pools.map(([x, y, z]): Light => ({ place: [x, y + 0.5, z], ...POOL_LIGHT }));
    const burning = Array.from(this.#bodies.up.values())
      .filter(({ stance }) => isHeavy(stance.kind))
      .map(({ stance: { feet, yaw } }): Light => {
        const [x, , z] = directionOf(yaw, 0);
        return { place: [feet[0] - x * 1.2, feet[1] + 1.8, feet[2] - z * 1.2], ...FIRELIGHT };
      });
    return [...wet, ...burning];
  }

  /** The next night begins, and nothing is left of the last one. */
  forget(): void {
    this.#bodies.forget();
  }

  /** `torch` is how bright the one in the player's own hand is. */
  shown(
    eyes: Position,
    { others, flashes, torch }: { others: readonly PlayerPose[]; flashes: readonly Light[]; torch: number },
  ): ShownNight {
    const glowing = [...this.#storeLights, ...this.#glow()];
    const torches = others.filter(({ isAlive, isDown }) => isAlive && !isDown).map(torchOf);
    return {
      zombies: this.#bodies.shown,
      pieces: this.#bodies.pieces,
      lights: [...flashes.slice(-MOST_FLASHES), ...torches, ...(this.#lamps?.lights(eyes, glowing) ?? [])],
      stores: this.stores,
      pools: this.#pools,
      torch,
    };
  }
}

/** Now and then something bubbles up in each of them. */
function bubblesOf(pools: readonly Position[], seconds: number): Burst[] {
  return pools
    .filter(() => Math.random() < seconds * BUBBLES_PER_SECOND)
    .map(([x, y, z]) => {
      const [turn, away] = [Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * POOL_METRES];
      return bubbleBurst([x + Math.cos(turn) * away, y + 0.08, z + Math.sin(turn) * away]);
    });
}

function torchOf({ feet: [x, y, z], yaw, pitch }: PlayerPose): Light {
  const [aheadX, aheadY, aheadZ] = directionOf(yaw, pitch);
  const { ahead, metres, color } = TORCH;
  return { place: [x + aheadX * ahead, y + 1.5 + aheadY * ahead, z + aheadZ * ahead], metres, color };
}
