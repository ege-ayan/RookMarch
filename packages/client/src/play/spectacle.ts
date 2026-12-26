import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Bullet } from "@rookmarch/shared/combat/bullet";
import { directionOf, lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import { FULL_PLANE_HEALTH } from "@rookmarch/shared/vehicles/plane";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TANK_SPEED } from "@rookmarch/shared/vehicles/step-tank";
import { gunMuzzle } from "@rookmarch/shared/vehicles/turret";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { RunningEngine } from "../audio/engines.ts";
import type { Sounds } from "../audio/sounds.ts";
import type { Streak } from "../scene/effects/effects-view.ts";
import type { WorldView } from "../scene/world-view.ts";
import { BulletsInFlight, type Impact } from "./bullets-in-flight.ts";
import {
  burningPuffs,
  explosionBursts,
  falteringPuffs,
  flakBursts,
  impactBurst,
  muzzleBurst,
  trailPuff,
} from "./burst-looks.ts";
import { Surface } from "./first-met.ts";
import { NOTHING_SHOWN, planeOf, type Scenery, tankOf } from "./scenery.ts";

/** Where the muzzle is seen, in metres from the eyes. */
const Muzzle = {
  hip: { right: 0.15, up: -0.13, ahead: 1.2 },
  aimed: { right: 0, up: -0.06, ahead: 1.1 },
  others: { right: 0.1, up: -0.18, ahead: 1.2 },
} as const;

/** Metres. */
const STREAKS: Readonly<Record<Weapon, { width: number; length: number; isGlowing: boolean }>> = {
  [Weapon.rifle]: { width: 0.035, length: 5, isGlowing: true },
  [Weapon.launcher]: { width: 0.13, length: 0.7, isGlowing: true },
  [Weapon.machineGun]: { width: 0.045, length: 4, isGlowing: true },
  [Weapon.cannon]: { width: 0.12, length: 5, isGlowing: true },
  [Weapon.wingGuns]: { width: 0.09, length: 7, isGlowing: true },
  [Weapon.bomb]: { width: 0.36, length: 1.5, isGlowing: false },
  [Weapon.flak]: { width: 0.13, length: 6, isGlowing: true },
};

/** What bursts further than a shell is drawn larger, in metres. */
const SHELL_METRES = 5;

/** Health below which a tank smokes. */
const SMOKING_HEALTH = 400;
const PUFFS_PER_SECOND = 12;
/** An aircraft leaves its puffs behind so quickly that it takes more of them for a trail. */
const TRAIL_PUFFS_PER_SECOND = 40;

/** Where the guns are in the wings of an aircraft, and where smoke leaves it, in metres from its middle. */
const WING_GUN = { aside: 2.2, up: -0.26, ahead: 1.6 } as const;
/** Where the barrel of a flak gun ends, in metres from the eyes of its gunner. */
const FLAK_MUZZLE = { below: 0.45, ahead: 2.6 } as const;
const ENGINE: Position = [0, 0.3, -2];
/** At full throttle, in metres per second. */
const PLANE_SPEED = 62;

/** Someone who fires: whether it is the player at this computer, and whether they aim. */
export type Marksman = { id: number; isOwn: boolean; isAiming: boolean };

/** Everything that is seen and heard of the fighting. None of it decides anything. */
export class Spectacle {
  readonly #view: WorldView;
  readonly #bullets: BulletsInFlight;
  /** Everything as it was a frame ago. */
  #before: Scenery = NOTHING_SHOWN;
  #untilPuff = 0;
  #untilTrailPuff = 0;
  /** The guns in the left and right wing take turns. */
  #wing: -1 | 1 = 1;

  constructor(world: VoxelWorld, view: WorldView) {
    this.#view = view;
    this.#bullets = new BulletsInFlight(world);
  }

  /** Shows a shot. `ears` is where it is heard from. */
  fire(marksman: Marksman, bullet: Bullet, scenery: Scenery, { sounds, ears }: Hearing): void {
    const { yaw, pitch } = lookAlong(bullet.velocity);
    const tank = bullet.weapon === Weapon.cannon ? tankOf(marksman.id, scenery.tanks) : null;
    const muzzle = tank === null ? this.#muzzleOf(marksman, bullet, scenery) : gunMuzzle(tank);
    this.#bullets.add(marksman.id, bullet, muzzle);
    if (bullet.weapon !== Weapon.bomb) {
      this.#view.burst(muzzleBurst(muzzle, directionOf(yaw, pitch), tank === null ? 1 : 3.4));
    }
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
    this.#untilTrailPuff -= seconds * TRAIL_PUFFS_PER_SECOND;
    if (this.#untilTrailPuff <= 0) {
      this.#untilTrailPuff = 1;
      this.#trail(scenery.planes);
    }
    for (const plane of this.#before.planes) {
      if (!(plane.isParked || scenery.planes.some(({ id }) => id === plane.id))) {
        this.wreck(plane.place, hearing);
      }
    }
    hearing.sounds?.engines(this.#engines(scenery, seconds));
    this.#before = scenery;
  }

  streaks(): Streak[] {
    return this.#bullets.tracers().map(({ weapon, ...tracer }) => ({ ...tracer, ...STREAKS[weapon] }));
  }

  /** A vehicle blows up. */
  wreck(place: Position, { sounds, ears }: Hearing): void {
    for (const burst of explosionBursts({ place, normal: [0, 1, 0], surface: Surface.armour, material: null })) {
      this.#view.burst({ ...burst, count: burst.count * 2 });
    }
    sounds?.explosion(place, distance(place, ears));
  }

  #strike(impact: Impact, { sounds, ears }: Hearing): void {
    const { blast, fuseMetres } = ARSENAL[impact.weapon];
    if (blast !== null) {
      for (const burst of explosionBursts(impact, Math.max(1, blast.metres / SHELL_METRES))) {
        this.#view.burst(burst);
      }
      sounds?.explosion(impact.place, distance(impact.place, ears));
      return;
    }
    if (fuseMetres > 0 && impact.surface !== Surface.block) {
      for (const burst of flakBursts(impact.place)) {
        this.#view.burst(burst);
      }
      sounds?.airBurst(impact.place, distance(impact.place, ears));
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
        for (const burst of burningPuffs(aboveTank(tank), tank.health === 0)) {
          this.#view.burst(burst);
        }
      }
    }
  }

  #trail(planes: readonly PlanePose[]): void {
    for (const plane of planes) {
      if (plane.health < FULL_PLANE_HEALTH / 2 && !plane.isParked) {
        for (const burst of falteringPuffs(plus(plane.place, turnedOut(plane, ENGINE)), plane.health === 0)) {
          this.#view.burst(burst);
        }
      }
    }
  }

  #engines({ tanks, planes }: Scenery, seconds: number): RunningEngine[] {
    const speedOf = (place: Position, before: Position = place): number => {
      return distance(place, before) / Math.max(seconds, 1e-3);
    };
    const driven = tanks.filter(({ health, driverId }) => health > 0 && driverId !== null);
    const flown = planes.filter(({ isParked }) => !isParked);
    return [
      ...driven.map(({ id, place }) => {
        const speed = speedOf(place, this.#before.tanks.find((tank) => tank.id === id)?.place);
        return { name: `tank ${id}`, kind: VehicleKind.tank, place, effort: Math.min(1, speed / TANK_SPEED) };
      }),
      ...flown.map(({ id, place }) => {
        const speed = speedOf(place, this.#before.planes.find((plane) => plane.id === id)?.place);
        return { name: `plane ${id}`, kind: VehicleKind.plane, place, effort: Math.min(1, speed / PLANE_SPEED) };
      }),
    ];
  }

  /** Where a shot from anything but a tank's main gun is seen to come from. */
  #muzzleOf(marksman: Marksman, { weapon, position, velocity }: Bullet, { planes }: Scenery): Position {
    const plane = planeOf(marksman.id, planes);
    if (plane !== null && weapon === Weapon.wingGuns) {
      this.#wing = this.#wing === 1 ? -1 : 1;
      const { aside, up, ahead } = WING_GUN;
      return plus(plane.place, turnedOut(plane, [aside * this.#wing, up, -ahead]));
    }
    const { yaw, pitch } = lookAlong(velocity);
    if (weapon === Weapon.flak) {
      return plus(position, turnedOut({ yaw, pitch, roll: 0 }, [0, -FLAK_MUZZLE.below, -FLAK_MUZZLE.ahead]));
    }
    return weapon === Weapon.bomb ? position : muzzleOf(marksman, position, yaw, pitch);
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

export function aboveTank({ place: [x, y, z] }: TankPose): Position {
  return [x, y + 2.2, z];
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
