import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Bullet } from "@rookmarch/shared/combat/bullet";
import { cloudOver, SMOKE } from "@rookmarch/shared/combat/smoke";
import type { Breach } from "@rookmarch/shared/destruction/shatter";
import { directionOf, lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import { FULL_PLANE_HEALTH } from "@rookmarch/shared/vehicles/plane";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TANK_SPEED } from "@rookmarch/shared/vehicles/step-tank";
import { gunMuzzle } from "@rookmarch/shared/vehicles/turret";
import { isThrown } from "@rookmarch/shared/vehicles/vehicle-fire";
import type { Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { RunningEngine } from "../audio/engines.ts";
import type { Sounds } from "../audio/sounds.ts";
import { chunksShowing } from "../scene/chunks/stale-chunks.ts";
import type { Streak } from "../scene/effects/effects-view.ts";
import type { SmokeCloud } from "../scene/effects/smoke-view.ts";
import type { WorldView } from "../scene/world-view.ts";
import { breachBursts, COLLAPSE_BLOCKS, middleOf } from "./breach-looks.ts";
import { BulletsInFlight, type Ending, type Impact, impactOf, Sighting } from "./bullets-in-flight.ts";
import {
  burningPuffs,
  dustBurst,
  explosionBursts,
  falteringPuffs,
  flakBursts,
  impactBurst,
  muzzleBurst,
  trailPuff,
} from "./burst-looks.ts";
import { Surface } from "./first-met.ts";
import { NOTHING_SHOWN, planeOf, type Scenery, tankOf } from "./scenery.ts";
import { hasNoMuzzle, type Marksman, muzzleOf, pelletsOf, STREAKS } from "./shot-looks.ts";

/** Drawn as large as the drawing says for something as strong as a shell, but never smaller than this. */
const SHELL_POWER = 5;
const LEAST_BURST_SCALE = 0.7;

/** Health below which a tank smokes. */
const SMOKING_HEALTH = 400;
const PUFFS_PER_SECOND = 12;
/** An aircraft leaves its puffs behind so quickly that it takes more of them for a trail. */
const TRAIL_PUFFS_PER_SECOND = 40;

/** Where the guns are in the wings of an aircraft, and where smoke leaves it, in metres from its middle. */
const WING_GUN = { aside: 2.2, up: -0.26, ahead: 1.6 } as const;
/** Where the barrel of a flak gun ends, in metres from the eyes of its gunner. */
const FLAK_MUZZLE = { below: 0.45, ahead: 2.6 } as const;
/** Where a grenade leaves the hand, in metres from the eyes. */
const THROWING_HAND: Position = [0.3, 0.05, -0.4];
const ENGINE: Position = [0, 0.3, -2];
/** At full throttle, in metres per second. */
const PLANE_SPEED = 62;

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
  #smoke: SmokeCloud[] = [];

  constructor(world: VoxelWorld, view: WorldView) {
    this.#view = view;
    this.#bullets = new BulletsInFlight(world);
  }

  /** Shows a shot, which may be of many pellets. `ears` is where it is heard from. */
  fire(marksman: Marksman, bullets: readonly Bullet[], scenery: Scenery, { sounds, ears }: Hearing): void {
    const [first] = bullets;
    if (first === undefined) {
      return;
    }
    const { weapon } = first;
    const { yaw, pitch } = lookAlong(first.velocity);
    const tank = weapon === Weapon.cannon ? tankOf(marksman.id, scenery.tanks) : null;
    const muzzle = tank === null ? this.#muzzleOf(marksman, first, scenery) : gunMuzzle(tank);
    for (const bullet of pelletsOf(bullets)) {
      this.#bullets.add(marksman.id, bullet, muzzle);
    }
    if (!hasNoMuzzle(weapon)) {
      this.#view.burst(muzzleBurst(muzzle, directionOf(yaw, pitch), tank === null ? 1 : 3.4));
    }
    if (tank !== null) {
      this.#view.fireTank(tank.id);
    }
    if (ARSENAL[weapon].isBlade) {
      this.#view.strike(marksman.id);
    }
    sounds?.shot(weapon, marksman.isOwn ? null : muzzle, marksman.isOwn ? 0 : distance(muzzle, ears));
  }

  /** Somebody has put up these blocks, or taken them away. */
  build(blocks: readonly Block[], { sounds }: Hearing): void {
    this.#view.spoil(chunksShowing(blocks));
    for (const block of blocks) {
      this.#view.burst(dustBurst(middleOf(block)));
    }
    const [first] = blocks;
    if (first !== undefined) {
      sounds?.thud(middleOf(first));
    }
  }

  /** Shows a burst that the server tells of, once whatever bursts there is seen to arrive. */
  burst(ending: Ending, hearing: Hearing): void {
    switch (this.#bullets.foretell(ending)) {
      case Sighting.coming:
        break;
      case Sighting.seen:
        this.#breach(ending.breach, ending.place, hearing);
        break;
      case Sighting.missed:
        this.#strike(impactOf(ending), hearing);
        break;
    }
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
    this.#smoke = this.#smoke
      .map((cloud) => ({ ...cloud, age: cloud.age + seconds }))
      .filter(({ age, seconds: life }) => age < life);
    hearing.sounds?.engines(this.#engines(scenery, seconds));
    this.#before = scenery;
  }

  get smoke(): readonly SmokeCloud[] {
    return this.#smoke;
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
    if (impact.weapon === Weapon.smokeGrenade) {
      const cloud = { middle: cloudOver(impact.place), age: 0, seconds: SMOKE.ticks / TICKS_PER_SECOND };
      this.#smoke = [...this.#smoke, cloud];
      sounds?.smoke(impact.place);
      return;
    }
    if (blast !== null) {
      for (const burst of explosionBursts(impact, Math.max(LEAST_BURST_SCALE, blast.power / SHELL_POWER))) {
        this.#view.burst(burst);
      }
      sounds?.explosion(impact.place, distance(impact.place, ears));
      if (impact.breach !== null) {
        this.#breach(impact.breach, impact.place, { sounds, ears });
      }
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

  /** Shows what has broken and what falls. */
  #breach(breach: Breach, place: Position, { sounds, ears }: Hearing): void {
    this.#view.spoil(chunksShowing([...breach.broken, ...breach.fallen]));
    for (const burst of breachBursts(breach, place)) {
      this.#view.burst(burst);
    }
    if (breach.fallen.length >= COLLAPSE_BLOCKS) {
      sounds?.collapse(place, distance(place, ears));
    }
  }

  #puff(tanks: readonly TankPose[]): void {
    for (const { weapon, place } of this.#bullets.tracers()) {
      if (weapon === Weapon.bazooka || weapon === Weapon.panzerschreck) {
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
  #muzzleOf(marksman: Marksman, bullet: Bullet, { planes }: Scenery): Position {
    const { weapon, position, velocity } = bullet;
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
    if (isThrown(weapon)) {
      return plus(position, turnedOut({ yaw, pitch: 0, roll: 0 }, THROWING_HAND));
    }
    return weapon === Weapon.bomb ? position : muzzleOf(marksman, bullet);
  }
}

/** `sounds` is null until the browser allows any. */
export type Hearing = { sounds: Sounds | null; ears: Position };

export function aboveTank({ place: [x, y, z] }: TankPose): Position {
  return [x, y + 2.2, z];
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
