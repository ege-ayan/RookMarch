import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Bullet } from "@rookmarch/shared/combat/bullet";
import { cloudOver, SMOKE } from "@rookmarch/shared/combat/smoke";
import type { Breach } from "@rookmarch/shared/destruction/shatter";
import { directionOf, lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { TEAMS, Team } from "@rookmarch/shared/team";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import { PlaneKind, type PlaneType } from "@rookmarch/shared/vehicles/plane-kinds";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { TANK_KINDS, TankKind, type TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { gunMuzzle } from "@rookmarch/shared/vehicles/turret";
import { isBomb, isThrown } from "@rookmarch/shared/vehicles/vehicle-fire";
import type { Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

import { EngineKind, type RunningEngine } from "../audio/engines.ts";
import type { Sounds } from "../audio/sounds.ts";
import { woundBurst } from "../night/gore-looks.ts";
import { chunksShowing } from "../scene/chunks/stale-chunks.ts";
import type { Streak } from "../scene/effects/effects-view.ts";
import type { SmokeCloud } from "../scene/effects/smoke-view.ts";
import type { Light } from "../scene/night/night-light.ts";
import { PLANE_MODELS } from "../scene/planes/plane-models.ts";
import { PLANE_VOXEL_METRES } from "../scene/planes/plane-parts.ts";
import type { WorldView } from "../scene/world-view.ts";
import { breachBursts, COLLAPSE_BLOCKS, middleOf } from "./breach-looks.ts";
import { BulletsInFlight, type Ending, type Impact, impactOf, Sighting } from "./bullets-in-flight.ts";
import {
  burningPuffs,
  dustBurst,
  explosionBursts,
  falteringPuffs,
  flakBursts,
  fuseSparks,
  impactBurst,
  muzzleBurst,
  trailPuff,
} from "./burst-looks.ts";
import { Surface } from "./first-met.ts";
import { NOTHING_SHOWN, planeOf, type Scenery, tankOf } from "./scenery.ts";
import { hasNoMuzzle, type Marksman, muzzleOf, pelletsOf, streakOf } from "./shot-looks.ts";

/** Drawn as large as the drawing says for something as strong as a shell, but never smaller than this. */
const SHELL_POWER = 5;
const LEAST_BURST_SCALE = 0.7;
/** What has no more power than this only strikes hard, and does not go up in smoke. */
const HARD_HIT_POWER = 1;

/** The dead use these. What they break or splash is all that is to be seen. */
const QUIET: ReadonlySet<Weapon> = new Set([Weapon.horns, Weapon.bile]);

/** The share of its health below which a vehicle smokes. */
const SMOKING = { tank: 0.4, plane: 0.5 } as const;
const PUFFS_PER_SECOND = 12;
/** An aircraft leaves its puffs behind so quickly that it takes more of them for a trail. */
const TRAIL_PUFFS_PER_SECOND = 40;

/** Where the barrel of a flak gun ends, in metres from the eyes of its gunner. */
const FLAK_MUZZLE = { below: 0.45, ahead: 2.6 } as const;
const HEAVY_MUZZLE = { below: 0.2, ahead: 6 } as const;
/** Where a grenade leaves the hand, in metres from the eyes. */
const THROWING_HAND: Position = [0.3, 0.05, -0.4];
/** Where smoke leaves an aircraft, in metres from its middle. */
const ENGINE: Position = [0, 0.3, -2];

/** How large the flash of a tank's main gun is, and how far it is thrown back, next to a cannon. */
const TANK_SHOT = { cannon: { flash: 3.4, recoil: 1 }, automatic: { flash: 1.6, recoil: 0.25 } } as const;

/** How high engines sound next to those of a medium tank and a fighter. */
const TANK_PITCH: Readonly<Record<TankKind, number>> = {
  [TankKind.medium]: 1,
  [TankKind.heavy]: 0.78,
  [TankKind.flak]: 1.08,
};
const PLANE_PITCH: Readonly<Record<PlaneKind, number>> = {
  [PlaneKind.fighter]: 1,
  [PlaneKind.interceptor]: 1.12,
  [PlaneKind.diveBomber]: 0.84,
};
/** German engines sound deeper than American ones, and Soviet ones rattle higher. */
const PITCH_BY_MAKE: Readonly<Record<Team, number>> = { [Team.allies]: 1, [Team.axis]: 0.92, [Team.comintern]: 1.08 };
/** A Stuka howls when its nose points down further than this, and loudest at the second, in radians. */
const HOWL = { from: 0.45, to: 1.1 } as const;

/** What shots and explosions light up at night, and for how long. */
const FLASH = {
  muzzle: { metres: 11, seconds: 0.07, color: new Color("#ffd89a").multiplyScalar(1.5) },
  explosion: { metres: 30, seconds: 0.55, color: new Color("#ff9a48").multiplyScalar(2.4) },
} as const;

/** Everything that is seen and heard of the fighting. None of it decides anything. */
export class Spectacle {
  readonly #view: WorldView;
  readonly #bullets: BulletsInFlight;
  /** Everything as it was a frame ago. */
  #before: Scenery = NOTHING_SHOWN;
  #untilPuff = 0;
  #untilTrailPuff = 0;
  /** The guns of an aircraft take turns. */
  #nextMuzzle = 0;
  #smoke: SmokeCloud[] = [];
  #flashes: (Light & { age: number; seconds: number })[] = [];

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
    const tank = isTankGun(weapon) ? tankOf(marksman.id, scenery.tanks) : null;
    const { flash, recoil } = ARSENAL[weapon].isAutomatic ? TANK_SHOT.automatic : TANK_SHOT.cannon;
    const muzzle = tank === null ? this.#muzzleOf(marksman, first, scenery) : gunMuzzle(tank);
    for (const bullet of pelletsOf(bullets)) {
      this.#bullets.add(marksman.id, bullet, muzzle);
    }
    if (!hasNoMuzzle(weapon)) {
      this.#view.burst(muzzleBurst(muzzle, directionOf(yaw, pitch), isTankGun(weapon) ? flash : 1));
      this.#flash(muzzle, FLASH.muzzle);
    }
    if (tank !== null) {
      this.#view.fireTank(tank.id, recoil);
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
      if (!scenery.planes.some(({ id }) => id === plane.id)) {
        this.wreck(plane.place, hearing);
      }
    }
    this.#smoke = this.#smoke
      .map((cloud) => ({ ...cloud, age: cloud.age + seconds }))
      .filter(({ age, seconds: life }) => age < life);
    this.#flashes = this.#flashes
      .map((flash) => ({ ...flash, age: flash.age + seconds }))
      .filter((flash) => flash.age < flash.seconds);
    hearing.sounds?.engines(this.#engines(scenery, seconds));
    this.#before = scenery;
  }

  get smoke(): readonly SmokeCloud[] {
    return this.#smoke;
  }

  /** What lights up the night for a moment, the newest last. */
  get flashes(): Light[] {
    return this.#flashes.map(({ place, metres, color, age, seconds }) => {
      return { place, metres, color: color.clone().multiplyScalar(1 - (age / seconds) ** 2) };
    });
  }

  #flash(place: Position, look: Omit<Light, "place"> & { seconds: number }): void {
    this.#flashes = [...this.#flashes, { place, age: 0, ...look }];
  }

  streaks(): Streak[] {
    return this.#bullets.tracers().map(({ weapon, number, ...tracer }) => ({ ...tracer, ...streakOf(weapon, number) }));
  }

  /** A vehicle blows up. */
  wreck(place: Position, { sounds, ears }: Hearing): void {
    for (const burst of explosionBursts({ place, normal: [0, 1, 0], surface: Surface.armour, material: null })) {
      this.#view.burst({ ...burst, count: burst.count * 2 });
    }
    this.#flash(place, FLASH.explosion);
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
    if (impact.breach !== null) {
      this.#breach(impact.breach, impact.place, { sounds, ears });
    }
    if (QUIET.has(impact.weapon)) {
      return;
    }
    if (blast !== null && blast.power > HARD_HIT_POWER) {
      for (const burst of explosionBursts(impact, Math.max(LEAST_BURST_SCALE, blast.power / SHELL_POWER))) {
        this.#view.burst(burst);
      }
      this.#flash(impact.place, FLASH.explosion);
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
    this.#nick(impact, sounds);
  }

  /** Shows where a bullet has hit. */
  #nick(impact: Impact, sounds: Hearing["sounds"]): void {
    const { surface, place, normal } = impact;
    for (const burst of surface === Surface.dead ? woundBurst(place, normal) : [impactBurst(impact)]) {
      this.#view.burst(burst);
    }
    if (surface === Surface.armour) {
      sounds?.ricochet(place);
    } else {
      sounds?.impact(place);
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
      if (tank.health < tankTraits(tank).health * SMOKING.tank) {
        for (const burst of burningPuffs(aboveTank(tank), tank.health === 0)) {
          this.#view.burst(burst);
        }
      }
      if (tank.isFused) {
        this.#view.burst(fuseSparks(aboveTank(tank)));
      }
    }
  }

  #trail(planes: readonly PlanePose[]): void {
    for (const plane of planes) {
      if (plane.health < planeTraits(plane).health * SMOKING.plane) {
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
    return [
      ...driven.map((tank) => {
        const { id, place } = tank;
        const speed = speedOf(place, this.#before.tanks.find((before) => before.id === id)?.place);
        const effort = Math.min(1, speed / tankTraits(tank).speed);
        return { name: `tank ${id}`, kind: EngineKind.tank, place, effort, pitch: pitchOfTank(tank) };
      }),
      ...planes.map((plane) => {
        const { id, place } = plane;
        const speed = speedOf(place, this.#before.planes.find((before) => before.id === id)?.place);
        const effort = Math.min(1, speed / planeTraits(plane).speed.fast);
        return { name: `plane ${id}`, kind: EngineKind.plane, place, effort, pitch: pitchOfPlane(plane) };
      }),
      ...planes.filter(howls).map(({ id, place, pitch }) => {
        const effort = Math.min(1, (-pitch - HOWL.from) / (HOWL.to - HOWL.from));
        return { name: `siren ${id}`, kind: EngineKind.siren, place, effort, pitch: 1 };
      }),
    ];
  }

  /** Where a shot from anything but a tank's main gun is seen to come from. */
  #muzzleOf(marksman: Marksman, bullet: Bullet, { planes }: Scenery): Position {
    const { weapon, position, velocity } = bullet;
    const plane = planeOf(marksman.id, planes);
    if (plane !== null && !isBomb(weapon)) {
      const { muzzles } = PLANE_MODELS[plane.kind][plane.make];
      this.#nextMuzzle = (this.#nextMuzzle + 1) % muzzles.length;
      const [x, y, z] = muzzles[this.#nextMuzzle] ?? [0, 0, 0];
      const inMetres: Position = [x * PLANE_VOXEL_METRES, y * PLANE_VOXEL_METRES, z * PLANE_VOXEL_METRES];
      return plus(plane.place, turnedOut(plane, inMetres));
    }
    const { yaw, pitch } = lookAlong(velocity);
    if (weapon === Weapon.flak || weapon === Weapon.heavyCannon) {
      const { below, ahead } = weapon === Weapon.flak ? FLAK_MUZZLE : HEAVY_MUZZLE;
      return plus(position, turnedOut({ yaw, pitch, roll: 0 }, [0, -below, -ahead]));
    }
    if (isThrown(weapon)) {
      return plus(position, turnedOut({ yaw, pitch: 0, roll: 0 }, THROWING_HAND));
    }
    return isBomb(weapon) ? position : muzzleOf(marksman, bullet);
  }
}

/** `sounds` is null until the browser allows any. */
export type Hearing = { sounds: Sounds | null; ears: Position };

const TANK_GUNS: ReadonlySet<Weapon> = new Set(
  TEAMS.flatMap((make) => TANK_KINDS.map((kind) => tankTraits({ kind, make }).gun)),
);

function isTankGun(weapon: Weapon): boolean {
  return TANK_GUNS.has(weapon);
}

function pitchOfTank({ kind, make }: TankType): number {
  return TANK_PITCH[kind] * PITCH_BY_MAKE[make];
}

function pitchOfPlane({ kind, make }: PlaneType): number {
  return PLANE_PITCH[kind] * PITCH_BY_MAKE[make];
}

/** Whether an aircraft is a Stuka in its dive. */
function howls({ kind, make, pitch }: PlanePose): boolean {
  return kind === PlaneKind.diveBomber && make === Team.axis && pitch < -HOWL.from;
}

export function aboveTank({ place: [x, y, z] }: TankPose): Position {
  return [x, y + 2.2, z];
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
