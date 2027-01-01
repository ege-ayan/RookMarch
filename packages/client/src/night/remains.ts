import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { FallMeans } from "@rookmarch/shared/protocol/night-messages";
import { firstBlock, placeBetween } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { ShownPiece, ShownZombie } from "../scene/zombies/zombies-view.ts";

const GRAVITY = 14;
const FALL_SECONDS = 0.5;
/** So long they lie about before they sink into the ground, and so many at the same time. */
const LYING_SECONDS = 9;
const SINKING_SECONDS = 1.6;
const SINKING_METRES = 0.5;
const MOST_CORPSES = 40;
const MOST_PIECES = 60;
const PIECE_SECONDS = 7;
/** Nothing falls further than this. */
const DEEPEST = 40;

type Corpse = {
  shown: ShownZombie;
  velocity: Position;
  isDown: boolean;
  /** On its back for 1, on its face for -1. */
  side: 1 | -1;
  age: number;
  lyingSeconds: number;
};

type Piece = ShownPiece & { velocity: Position; spin: Position; isAtRest: boolean; age: number };

/** What lies about after a fight. It means nothing to anybody, so every computer has its own. */
export class Remains {
  readonly #world: VoxelWorld;
  #corpses: Corpse[] = [];
  #pieces: Piece[] = [];

  constructor(world: VoxelWorld) {
    this.#world = world;
  }

  get corpses(): ShownZombie[] {
    return this.#corpses.map(({ shown }) => shown);
  }

  get pieces(): readonly ShownPiece[] {
    return this.#pieces;
  }

  forget(): void {
    this.#corpses = [];
    this.#pieces = [];
  }

  /** One of them falls. `push` is the way that it was hit, one metre long. */
  add(zombie: ShownZombie, means: FallMeans, push: Position): void {
    const { stance } = zombie;
    const [aheadX, , aheadZ] = directionOf(stance.yaw, 0);
    const force = means === FallMeans.blast ? 5 + Math.random() * 3 : 1.4;
    this.#corpses.push({
      shown: { ...zombie, stance: { ...stance, action: ZombieAction.walk, effort: 0 } },
      velocity: [push[0] * force, means === FallMeans.blast ? 4 + Math.random() * 3 : 0.6, push[2] * force],
      isDown: false,
      side: aheadX * push[0] + aheadZ * push[2] < 0 ? 1 : -1,
      age: 0,
      lyingSeconds: 0,
    });
    const tooMany = this.#corpses.length - MOST_CORPSES;
    this.#corpses = this.#corpses.map((corpse, index) => {
      return index < tooMany ? { ...corpse, lyingSeconds: Math.max(corpse.lyingSeconds, LYING_SECONDS) } : corpse;
    });
  }

  /** Something comes off and flies away. */
  fling(
    part: ShownPiece["part"],
    place: Position,
    push: Position,
    { kind, luck, size }: Pick<ShownPiece, "kind" | "luck" | "size">,
  ): void {
    const stray = (): number => Math.random() - 0.5;
    this.#pieces = [
      ...this.#pieces.slice(1 - MOST_PIECES),
      {
        part,
        kind,
        place,
        luck,
        size,
        turn: [stray() * 2, stray() * 6, 0],
        velocity: [push[0] * 3 + stray() * 3, 3.5 + Math.random() * 2.5, push[2] * 3 + stray() * 3],
        spin: [stray() * 22, stray() * 10, stray() * 22],
        isAtRest: false,
        age: 0,
      },
    ];
  }

  advance(seconds: number): void {
    this.#corpses = this.#corpses
      .map((corpse) => this.#sunk(this.#fallen(corpse, seconds), seconds))
      .filter(({ lyingSeconds }) => lyingSeconds < LYING_SECONDS + SINKING_SECONDS);
    this.#pieces = this.#pieces.map((piece) => this.#flown(piece, seconds)).filter(({ age }) => age < PIECE_SECONDS);
  }

  #fallen(corpse: Corpse, seconds: number): Corpse {
    const age = corpse.age + seconds;
    const share = Math.min(1, age / FALL_SECONDS);
    const { shown, velocity, side } = corpse;
    const stance = { ...shown.stance, fall: share * share * side };
    if (corpse.isDown) {
      return { ...corpse, age, shown: { ...shown, stance } };
    }
    const { place: feet, velocity: next, isDown } = this.#moved(stance.feet, velocity, seconds);
    return { ...corpse, age, velocity: next, isDown, shown: { ...shown, stance: { ...stance, feet } } };
  }

  #sunk(corpse: Corpse, seconds: number): Corpse {
    const { shown, lyingSeconds } = corpse;
    if (!corpse.isDown) {
      return corpse;
    }
    const isSinking = lyingSeconds > LYING_SECONDS;
    const [x, y, z] = shown.stance.feet;
    const feet: Position = [x, y - (isSinking ? (SINKING_METRES / SINKING_SECONDS) * seconds : 0), z];
    return {
      ...corpse,
      lyingSeconds: lyingSeconds + seconds,
      shown: { ...shown, stance: { ...shown.stance, feet } },
    };
  }

  #flown(piece: Piece, seconds: number): Piece {
    const age = piece.age + seconds;
    if (piece.isAtRest) {
      return { ...piece, age };
    }
    const { place, velocity, isDown } = this.#moved(piece.place, piece.velocity, seconds);
    const { turn, spin } = piece;
    const turned = (axis: 0 | 1 | 2): number => turn[axis] + spin[axis] * seconds;
    // It bounces once or twice before it lies still.
    const speed = Math.abs(piece.velocity[1]);
    const isAtRest = isDown && speed < 2.5;
    return {
      ...piece,
      age,
      isAtRest,
      place: isDown ? [place[0], place[1] + 0.09, place[2]] : place,
      velocity: isDown ? [velocity[0] * 0.5, speed * 0.35, velocity[2] * 0.5] : velocity,
      turn: [turned(0), turned(1), turned(2)],
      spin: isDown ? [spin[0] * 0.4, spin[1] * 0.4, spin[2] * 0.4] : spin,
    };
  }

  /** Lets something fly on for a moment, along walls and down to the ground. */
  #moved(
    from: Position,
    [velocityX, velocityY, velocityZ]: Position,
    seconds: number,
  ): { place: Position; velocity: Position; isDown: boolean } {
    const [x, y, z] = from;
    const waist: Position = [x, y + 0.3, z];
    const aside: Position = [x + velocityX * seconds, y + 0.3, z + velocityZ * seconds];
    const isBlocked = firstBlock(this.#world, waist, aside) !== null;
    const [overX, overZ] = isBlocked ? [x, z] : [aside[0], aside[2]];
    const falling = velocityY - GRAVITY * seconds;
    const above: Position = [overX, y + 0.3, overZ];
    const below: Position = [overX, y + falling * seconds, overZ];
    const ground = falling < 0 ? firstBlock(this.#world, above, below) : null;
    const isDown = ground !== null || y < -DEEPEST;
    return {
      place: ground === null ? below : placeBetween(above, below, ground.share),
      velocity: isBlocked ? [0, falling, 0] : [velocityX, falling, velocityZ],
      isDown,
    };
  }
}
