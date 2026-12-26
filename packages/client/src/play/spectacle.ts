import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Bullet } from "@rookmarch/shared/combat/bullet";
import { directionOf, lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { TANK_SPEED } from "@rookmarch/shared/vehicles/step-tank";
import { gunMuzzle } from "@rookmarch/shared/vehicles/turret";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { RunningEngine } from "../audio/engines.ts";
import type { Sounds } from "../audio/sounds.ts";
import type { Streak } from "../scene/effects/effects-view.ts";
import type { WorldView } from "../scene/world-view.ts";
import { BulletsInFlight, type Impact } from "./bullets-in-flight.ts";
import { burningPuffs, explosionBursts, impactBurst, muzzleBurst, trailPuff } from "./burst-looks.ts";
import { type Scenery, Surface, tankOf } from "./first-met.ts";

/** Where the muzzle is seen, in metres from the eyes. */
const Muzzle = {
  hip: { right: 0.15, up: -0.13, ahead: 1.2 },
  aimed: { right: 0, up: -0.06, ahead: 1.1 },
  others: { right: 0.1, up: -0.18, ahead: 1.2 },
} as const;

/** Metres. */
const STREAKS: Readonly<Record<Weapon, { width: number; length: number }>> = {
  [Weapon.rifle]: { width: 0.035, length: 5 },
  [Weapon.launcher]: { width: 0.13, length: 0.7 },
  [Weapon.machineGun]: { width: 0.045, length: 4 },
  [Weapon.cannon]: { width: 0.12, length: 5 },
};

/** Health below which a tank smokes. */
const SMOKING_HEALTH = 400;
const PUFFS_PER_SECOND = 12;

/** Someone who fires: whether it is the player at this computer, and whether they aim. */
export type Marksman = { id: number; isOwn: boolean; isAiming: boolean };

/** Everything that is seen and heard of the fighting. None of it decides anything. */
export class Spectacle {
  readonly #view: WorldView;
  readonly #bullets: BulletsInFlight;
  /** Where every tank was a frame ago, by its id. */
  #places = new Map<number, Position>();
  #untilPuff = 0;

  constructor(world: VoxelWorld, view: WorldView) {
    this.#view = view;
    this.#bullets = new BulletsInFlight(world);
  }

  /** Shows a shot. `ears` is where it is heard from. */
  fire(marksman: Marksman, bullet: Bullet, scenery: Scenery, { sounds, ears }: Hearing): void {
    const { yaw, pitch } = lookAlong(bullet.velocity);
    const tank = bullet.weapon === Weapon.cannon ? tankOf(marksman.id, scenery.tanks) : null;
    const muzzle = tank === null ? muzzleOf(marksman, bullet.position, yaw, pitch) : gunMuzzle(tank);
    this.#bullets.add(marksman.id, bullet, muzzle);
    this.#view.burst(muzzleBurst(muzzle, directionOf(yaw, pitch), tank === null ? 1 : 3.4));
    if (tank !== null) {
      this.#view.fireTank(tank.id);
    }
    sounds?.shot(bullet.weapon, marksman.isOwn ? null : muzzle, marksman.isOwn ? 0 : distance(muzzle, ears));
  }

  /** Lets time pass for everything in the air and all that burns. */
  advance(seconds: number, scenery: Scenery, hearing: Hearing): void {
    for (const impact of this.#bullets.advance(seconds, scenery)) {
      this.#strike(impact, hearing);
    }
    this.#untilPuff -= seconds * PUFFS_PER_SECOND;
    if (this.#untilPuff <= 0) {
      this.#untilPuff = 1;
      this.#puff(scenery.tanks);
    }
    hearing.sounds?.engines(this.#engines(scenery.tanks, seconds));
    this.#places = new Map(scenery.tanks.map(({ id, place }) => [id, place]));
  }

  streaks(): Streak[] {
    return this.#bullets.tracers().map(({ weapon, ...tracer }) => ({ ...tracer, ...STREAKS[weapon] }));
  }

  /** A tank blows up. */
  wreck(tank: TankPose, { sounds, ears }: Hearing): void {
    const place = above(tank);
    for (const burst of explosionBursts({ place, normal: [0, 1, 0], surface: Surface.armour, material: null })) {
      this.#view.burst({ ...burst, count: burst.count * 2 });
    }
    sounds?.explosion(place, distance(place, ears));
  }

  #strike(impact: Impact, { sounds, ears }: Hearing): void {
    if (ARSENAL[impact.weapon].blast !== null) {
      for (const burst of explosionBursts(impact)) {
        this.#view.burst(burst);
      }
      sounds?.explosion(impact.place, distance(impact.place, ears));
      return;
    }
    this.#view.burst(impactBurst(impact));
    if (impact.surface === Surface.armour) {
      sounds?.ricochet(impact.place);
    } else {
      sounds?.impact(impact.place);
    }
  }

  #puff(tanks: readonly TankPose[]): void {
    for (const { weapon, place } of this.#bullets.tracers()) {
      if (weapon === Weapon.launcher) {
        this.#view.burst(trailPuff(place));
      }
    }
    for (const tank of tanks) {
      if (tank.health < SMOKING_HEALTH) {
        for (const burst of burningPuffs(above(tank), tank.health === 0)) {
          this.#view.burst(burst);
        }
      }
    }
  }

  #engines(tanks: readonly TankPose[], seconds: number): RunningEngine[] {
    return tanks
      .filter(({ health, driverId }) => health > 0 && driverId !== null)
      .map(({ id, place }) => {
        const speed = distance(place, this.#places.get(id) ?? place) / Math.max(seconds, 1e-3);
        return { id, place, effort: Math.min(1, speed / TANK_SPEED) };
      });
  }
}

/** `sounds` is null until the browser allows any. */
export type Hearing = { sounds: Sounds | null; ears: Position };

function muzzleOf({ isOwn, isAiming }: Marksman, [x, y, z]: Position, yaw: number, pitch: number): Position {
  const own = isAiming ? Muzzle.aimed : Muzzle.hip;
  const { right, up, ahead } = isOwn ? own : Muzzle.others;
  const [aheadX, aheadY, aheadZ] = directionOf(yaw, pitch);
  return [
    x + aheadX * ahead + Math.cos(yaw) * right,
    y + aheadY * ahead + up,
    z + aheadZ * ahead - Math.sin(yaw) * right,
  ];
}

function above({ place: [x, y, z] }: TankPose): Position {
  return [x, y + 2.2, z];
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
