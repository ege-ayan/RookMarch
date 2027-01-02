import { ARSENAL, HAND_WEAPONS, type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Bullet } from "@rookmarch/shared/combat/bullet";
import { cloudOver, SMOKE } from "@rookmarch/shared/combat/smoke";
import type { Breach } from "@rookmarch/shared/destruction/shatter";
import { MOST_STRAIN } from "@rookmarch/shared/football/ball";
import { directionOf, lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { TEAMS, Team } from "@rookmarch/shared/team";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import { gunLook } from "@rookmarch/shared/vehicles/fixed-gun";
import { PLANE_FAULTS, PlanePart, STUB_METRES } from "@rookmarch/shared/vehicles/plane-faults";
import { PlaneKind, type PlaneType } from "@rookmarch/shared/vehicles/plane-kinds";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { TANK_KINDS, TankKind, type TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { isBomb, isThrown } from "@rookmarch/shared/vehicles/vehicle-fire";
import type { Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

import { EngineKind, type RunningEngine } from "../audio/engines.ts";
import { NightSound } from "../audio/night-voices.ts";
import { HEARD_PASSING, type Sounds } from "../audio/sounds.ts";
import { Cry } from "../night/dead-voices.ts";
import { woundBurst } from "../night/gore-looks.ts";
import { chunksShowing } from "../scene/chunks/stale-chunks.ts";
import type { Burst, Streak } from "../scene/effects/effects-view.ts";
import type { SmokeCloud } from "../scene/effects/smoke-view.ts";
import { fixedMuzzles, gunnersMuzzles, mainGunMuzzles, planeMuzzles } from "../scene/muzzles.ts";
import type { Light } from "../scene/night/night-light.ts";
import type { Viewpoint, WorldView } from "../scene/world-view.ts";
import type { ShownBall } from "./ball-in-play.ts";
import { Blazes } from "./blazes.ts";
import { breachBursts, COLLAPSE_BLOCKS, middleOf } from "./breach-looks.ts";
import { BulletsInFlight, type Ending, type Impact, impactOf, Sighting } from "./bullets-in-flight.ts";
import {
  brokenPuff,
  burningPuffs,
  caseBurst,
  dustBurst,
  explosionBursts,
  falteringPuffs,
  flakBursts,
  fuelPuff,
  fuseSparks,
  impactBurst,
  muzzleBurst,
  muzzleSmoke,
  oilPuff,
  tornWingBursts,
  trailPuff,
} from "./burst-looks.ts";
import { FailingEngines } from "./failing-engines.ts";
import { type Met, Surface } from "./first-met.ts";
import { Fuse } from "./fuse.ts";
import { NOTHING_SHOWN, planeOf, type Scenery, tankOf } from "./scenery.ts";
import { hasNoMuzzle, type Marksman, pelletsOf, streakOf } from "./shot-looks.ts";
import { Tremor } from "./tremor.ts";
import { tipVapour, trackDust } from "./wakes.ts";
import { clockworkBursts, wonderOf } from "./wonder-looks.ts";

/** Drawn as large as the drawing says for something as strong as a shell, and never smaller or larger than this. */
const SHELL_POWER = 6;
const BURST_SCALE = { least: 0.6, most: 2.1 } as const;
/** With what power the ammunition and the fuel of a vehicle go up. */
const WRECK_POWER = 9;
/** How strongly a driver feels their gun and a wall that they break through, and a pilot what breaks. 1 is a lot. */
const JOLTS = { gun: 0.35, wall: 0.4, wallMetres: 9, wing: 1.2, part: 0.5 } as const;

/** The dead use these. What they break or splash is all that is to be seen. */
const QUIET: ReadonlySet<Weapon> = new Set([Weapon.horns, Weapon.bile]);
/** What leaves a trail of smoke. */
const SMOKY: ReadonlySet<Weapon> = new Set([
  Weapon.bazooka,
  Weapon.panzerschreck,
  Weapon.panzerfaust,
  Weapon.satchel,
  Weapon.barrage,
]);

/** The share of its health below which a vehicle smokes, and of what it can take from which on a bomb does. */
const SMOKING = { tank: 0.4, plane: 0.5, bomb: 0.4 } as const;
/** And from which on it throws sparks as well. */
const SPARKING = 0.7;
const PUFFS_PER_SECOND = 12;
/** An aircraft leaves its puffs behind so quickly that it takes more of them for a trail. */
const TRAIL_PUFFS_PER_SECOND = 40;

/** Where a grenade leaves the hand, in metres from the eyes. */
const THROWING_HAND: Position = [0.3, 0.05, -0.4];
const STILL: Position = [0, 0, 0];
/** Where a weapon throws out its cases, in metres from the eyes. */
const BREECH: Position = [0.16, -0.12, -0.42];
/** Where smoke leaves an aircraft, in metres from its middle. */
const ENGINE: Position = [0, 0.3, -2];
/** The one of two engines that has been hit. */
const SIDE_ENGINE: Position = [-1.9, 0.3, -2.4];
/** Where wings break off. */
const STUBS = [
  { wing: PlanePart.leftWing, end: [-STUB_METRES, -0.1, 0] },
  { wing: PlanePart.rightWing, end: [STUB_METRES, -0.1, 0] },
] as const;

/** How large the flash of a tank's main gun is, and how far it is thrown back, next to a cannon. */
const TANK_SHOT = { cannon: { flash: 3.4, recoil: 1 }, automatic: { flash: 1.6, recoil: 0.25 } } as const;

/** How high engines sound next to those of a medium tank and a fighter. */
const TANK_PITCH: Readonly<Record<TankKind, number>> = {
  [TankKind.medium]: 1,
  [TankKind.heavy]: 0.78,
  [TankKind.flak]: 1.08,
  [TankKind.car]: 1,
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
  explosion: { metres: 42, seconds: 0.7, color: new Color("#ff9a48").multiplyScalar(2.4) },
} as const;
/** What a bottle of petrol lights up. */
const SPLASH_METRES = 16;

/** What comes out of a bomb that has taken a lot. */
function strainedPuffs(ball: ShownBall | null): Burst[] {
  if (ball === null) {
    return [];
  }
  const { place, strain } = ball;
  const smoke = strain > MOST_STRAIN * SMOKING.bomb ? burningPuffs(place, false) : [];
  return strain > MOST_STRAIN * SPARKING ? [...smoke, fuseSparks(place)] : smoke;
}

/** Everything that is seen and heard of the fighting. None of it decides anything. */
export class Spectacle {
  readonly #world: VoxelWorld;
  readonly #view: WorldView;
  readonly #spoil: (chunks: ReadonlySet<number>) => void;
  readonly #bullets: BulletsInFlight;
  /** Everything as it was a frame ago. */
  #before: Scenery = NOTHING_SHOWN;
  readonly #failing = new FailingEngines();
  #untilPuff = 0;
  #untilTrailPuff = 0;
  /** Those that were fired since the last frame. They leave their muzzles where these are seen in the next one. */
  #shots: Shot[] = [];
  /** Guns with several barrels fire them in turns. By shooter. */
  readonly #turns = new Map<number, number>();
  /** Metres per second, by aircraft. */
  readonly #flights = new Map<number, Position>();
  #viewpoint: Viewpoint = { eyes: [0, 0, 0], yaw: 0, pitch: 0 };
  #smoke: SmokeCloud[] = [];
  readonly #blazes = new Blazes();
  readonly #fuse = new Fuse();
  #flashes: (Light & { age: number; seconds: number })[] = [];
  /** What the eyes of the player feel of it. */
  readonly tremor = new Tremor();

  /** `spoil` is told which chunks have changed. */
  constructor(world: VoxelWorld, view: WorldView, spoil: (chunks: ReadonlySet<number>) => void) {
    this.#world = world;
    this.#view = view;
    this.#spoil = spoil;
    this.#bullets = new BulletsInFlight(world);
  }

  /** Shows a shot, which may be of many pellets. */
  fire(marksman: Marksman, bullets: readonly Bullet[]): void {
    this.#shots.push({ marksman, bullets });
  }

  #release(scenery: Scenery, hearing: Hearing): void {
    const shots = this.#shots;
    this.#shots = [];
    for (const shot of shots) {
      this.#show(shot, scenery, hearing);
    }
  }

  #show({ marksman, bullets }: Shot, scenery: Scenery, { sounds, ears }: Hearing): void {
    const [first] = bullets;
    if (first === undefined) {
      return;
    }
    const { weapon } = first;
    const { yaw, pitch } = lookAlong(first.velocity);
    const tank = isTankGun(weapon) ? tankOf(marksman.id, scenery.tanks) : null;
    const { flash, recoil } = ARSENAL[weapon].isAutomatic ? TANK_SHOT.automatic : TANK_SHOT.cannon;
    const muzzle = this.#muzzleOf(marksman, first, scenery);
    for (const bullet of pelletsOf(bullets)) {
      this.#bullets.add(marksman.id, bullet, muzzle);
    }
    if (!hasNoMuzzle(weapon)) {
      const drift = this.#flights.get(planeOf(marksman.id, scenery.planes)?.id ?? -1) ?? STILL;
      this.#flare(weapon, { muzzle, towards: directionOf(yaw, pitch), drift }, isTankGun(weapon) ? flash : 1);
    }
    if (tank !== null) {
      this.#view.fireTank(tank.id, recoil);
      this.tremor.jolt(marksman.isOwn ? recoil * JOLTS.gun : 0);
    }
    if (isInHands(weapon)) {
      this.#handle(marksman, first, muzzle);
    }
    this.#sound(weapon, marksman, muzzle, { sounds, ears });
  }

  #sound(weapon: Weapon, { id, isOwn }: Marksman, muzzle: Position, { sounds, ears }: Hearing): void {
    sounds?.shot(weapon, isOwn ? null : muzzle, isOwn ? 0 : distance(muzzle, ears), id);
    if (isOwn && isInHands(weapon) && ejects(weapon)) {
      sounds?.dropCase();
    }
  }

  /** Shows what comes out of a muzzle. `size` is 1 for a rifle. */
  #flare(
    weapon: Weapon,
    { muzzle, towards, drift }: Readonly<Record<"muzzle" | "towards" | "drift", Position>>,
    size: number,
  ): void {
    const wonder = wonderOf(weapon);
    for (const burst of wonder?.muzzle(muzzle, towards) ?? [muzzleBurst(muzzle, towards, size, drift)]) {
      this.#view.burst(burst);
    }
    this.#flash(muzzle, { ...FLASH.muzzle, color: wonder?.light ?? FLASH.muzzle.color });
  }

  /** Shows what a weapon does in the hands of a soldier. */
  #handle({ id }: Marksman, bullet: Bullet, muzzle: Position): void {
    if (ARSENAL[bullet.weapon].isBlade) {
      this.#view.strike(id);
    }
    if (!hasNoMuzzle(bullet.weapon)) {
      const { yaw, pitch } = lookAlong(bullet.velocity);
      this.#view.fireSoldier(id);
      if (wonderOf(bullet.weapon) !== null) {
        return;
      }
      this.#view.burst(muzzleSmoke(muzzle, directionOf(yaw, pitch)));
      this.#eject(bullet, { yaw, pitch });
    }
  }

  /** Lets the case of a cartridge fly out of a weapon. */
  #eject({ weapon, position }: Bullet, { yaw, pitch }: { yaw: number; pitch: number }): void {
    if (ejects(weapon)) {
      const attitude = { yaw, pitch, roll: 0 };
      const towards = turnedOut(attitude, [1, 0.75, 0.15]);
      this.#view.burst(caseBurst(plus(position, turnedOut(attitude, BREECH)), towards));
    }
  }

  /** Somebody has put up these blocks, or taken them away. */
  build(blocks: readonly Block[], { sounds }: Hearing): void {
    this.#spoil(chunksShowing(blocks));
    for (const block of blocks) {
      this.#view.burst(dustBurst(middleOf(block)));
    }
    const [first] = blocks;
    if (first !== undefined) {
      sounds?.thud(middleOf(first));
    }
  }

  /** A tank breaks through something. */
  crush(breach: Breach, { sounds, ears }: Hearing): void {
    const [first] = breach.broken;
    if (first === undefined) {
      return;
    }
    const place = middleOf(first);
    this.#breach(breach, place, { sounds, ears });
    sounds?.crunch(place, breach.broken.length);
    if (distance(place, ears) < JOLTS.wallMetres) {
      this.tremor.jolt(JOLTS.wall);
    }
  }

  /** Shows a burst that the server tells of, once whatever bursts there is seen to arrive. */
  burst(ending: Ending, hearing: Hearing): void {
    // It may tell of a shot that was fired in this very frame.
    this.#release(this.#before, hearing);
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

  /** Lets time pass for everything in the air and all that burns, as seen from there. */
  advance(seconds: number, scenery: Scenery, viewpoint: Viewpoint, hearing: Hearing): void {
    this.#viewpoint = viewpoint;
    this.#release(scenery, hearing);
    const listener = { id: hearing.selfId ?? -1, ears: viewpoint.eyes };
    for (const impact of this.#bullets.advance(seconds, scenery, listener)) {
      this.#strike(impact, hearing);
    }
    this.#hearPassing(hearing);
    this.tremor.advance(seconds);
    for (const burst of this.#blazes.advance(seconds)) {
      this.#view.burst(burst);
    }
    this.#untilPuff -= seconds * PUFFS_PER_SECOND;
    if (this.#untilPuff <= 0) {
      this.#untilPuff = 1;
      this.#puff(scenery);
      for (const burst of strainedPuffs(scenery.ball)) {
        this.#view.burst(burst);
      }
    }
    this.#untilTrailPuff -= seconds * TRAIL_PUFFS_PER_SECOND;
    if (this.#untilTrailPuff <= 0) {
      this.#untilTrailPuff = 1;
      this.#trail(scenery.planes);
    }
    this.#follow(scenery.planes, seconds, hearing);
    this.#hearBomb(scenery, seconds, hearing);
    this.#smoke = this.#smoke
      .map((cloud) => ({ ...cloud, age: cloud.age + seconds }))
      .filter(({ age, seconds: life }) => age < life);
    this.#flashes = this.#flashes
      .map((flash) => ({ ...flash, age: flash.age + seconds }))
      .filter((flash) => flash.age < flash.seconds);
    this.#failing.advance(scenery.planes, seconds);
    hearing.sounds?.engines(this.#engines(scenery, seconds));
    this.#before = scenery;
  }

  /** Lets what has missed the player be heard. */
  #hearPassing({ sounds }: Hearing): void {
    for (const { weapon, place, metres } of this.#bullets.passings) {
      const isShell = ARSENAL[weapon].blast !== null;
      if (metres < (isShell ? HEARD_PASSING.shell : HEARD_PASSING.bullet)) {
        sounds?.pass(place, metres, isShell);
      }
    }
  }

  /** Lets a bomb be heard that is played with. */
  #hearBomb({ ball }: Scenery, seconds: number, { sounds }: Hearing): void {
    const racket = this.#fuse.advance(ball, seconds);
    if (racket?.ticks === true) {
      sounds?.tick(racket.place, racket.share);
    }
    if (racket !== null && racket.knock > 0) {
      sounds?.knock(racket.place, racket.knock);
    }
  }

  get smoke(): readonly SmokeCloud[] {
    return this.#smoke;
  }

  /** What lights up the night for a moment, the newest last. */
  get flashes(): Light[] {
    const flashes = this.#flashes.map(({ place, metres, color, age, seconds }) => {
      return { place, metres, color: color.clone().multiplyScalar(1 - (age / seconds) ** 2) };
    });
    return [...this.#blazes.lights, ...flashes];
  }

  #flash(place: Position, look: Omit<Light, "place"> & { seconds: number }): void {
    this.#flashes = [...this.#flashes, { place, age: 0, ...look }];
  }

  streaks(): Streak[] {
    return this.#bullets.tracers().map(({ weapon, number, metres, ...tracer }) => {
      const look = streakOf(weapon, number);
      // Nothing of it is seen behind the muzzle.
      return { ...tracer, ...look, length: Math.min(look.length, metres) };
    });
  }

  /** A vehicle blows up. */
  wreck(place: Position, hearing: Hearing): void {
    this.#explode({ place, normal: [0, 1, 0], surface: Surface.armour, material: null }, WRECK_POWER, hearing);
  }

  #explode(met: Met, power: number, { sounds, ears }: Hearing): void {
    const scale = Math.min(BURST_SCALE.most, Math.max(BURST_SCALE.least, power / SHELL_POWER));
    for (const burst of explosionBursts(met, scale)) {
      this.#view.burst(burst);
    }
    this.#flash(met.place, FLASH.explosion);
    const metres = distance(met.place, ears);
    sounds?.explosion(met.place, metres, power);
    this.tremor.feel(power, metres);
  }

  #strike(impact: Impact, { sounds, ears }: Hearing): void {
    const { blast, fuseMetres } = ARSENAL[impact.weapon];
    if (impact.weapon === Weapon.smokeGrenade || impact.weapon === Weapon.signalSmoke) {
      const isSignal = impact.weapon === Weapon.signalSmoke;
      const cloud = { middle: cloudOver(impact.place), age: 0, seconds: SMOKE.ticks / TICKS_PER_SECOND, isSignal };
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
    if (blast?.power === 0) {
      this.#splash(impact, sounds);
      return;
    }
    if (blast !== null) {
      this.#explode(impact, blast.power, { sounds, ears });
      return;
    }
    if (fuseMetres > 0 && impact.surface !== Surface.block) {
      for (const burst of flakBursts(impact.place)) {
        this.#view.burst(burst);
      }
      sounds?.airBurst(impact.place);
      return;
    }
    this.#nick(impact, sounds);
  }

  /** Something that breaks without tearing anything down. */
  #splash({ weapon, place, normal }: Impact, sounds: Hearing["sounds"]): void {
    const wonder = wonderOf(weapon);
    for (const burst of wonder?.impact(place, normal) ?? clockworkBursts(place)) {
      this.#view.burst(burst);
    }
    if (weapon === Weapon.gob) {
      sounds?.cry(Cry.gurgle, place);
      return;
    }
    this.#flash(place, { ...FLASH.explosion, metres: SPLASH_METRES, color: wonder?.light ?? FLASH.muzzle.color });
    if (weapon === Weapon.molotov) {
      this.#blazes.add(place);
      sounds?.shatter(place);
    } else {
      sounds?.night(NightSound.shatter, place);
    }
  }

  /** Shows where a bullet has hit. */
  #nick(impact: Impact, sounds: Hearing["sounds"]): void {
    const { surface, place, normal } = impact;
    const wonder = wonderOf(impact.weapon);
    const usual = surface === Surface.dead ? woundBurst(place, normal) : [impactBurst(impact)];
    for (const burst of wonder?.impact(place, normal) ?? usual) {
      this.#view.burst(burst);
    }
    if (surface === Surface.body) {
      this.#view.wince(place);
    }
    if (surface === Surface.armour) {
      sounds?.ricochet(place);
    } else {
      sounds?.impact(place, surface === Surface.block ? impact.material : null);
    }
  }

  /** Shows what has broken and what falls. */
  #breach(breach: Breach, place: Position, { sounds }: Hearing): void {
    this.#spoil(chunksShowing([...breach.broken, ...breach.fallen]));
    for (const burst of breachBursts(breach, place)) {
      this.#view.burst(burst);
    }
    if (breach.fallen.length >= COLLAPSE_BLOCKS) {
      sounds?.collapse(place);
    }
  }

  #puff({ tanks, guns }: Scenery): void {
    for (const {
      place: [x, y, z],
    } of guns.filter(({ health }) => health === 0)) {
      this.#view.burst(brokenPuff([x, y + 1, z]));
    }
    for (const { weapon, place } of this.#bullets.tracers()) {
      if (SMOKY.has(weapon)) {
        this.#view.burst(trailPuff(place));
      }
    }
    for (const tank of tanks) {
      for (const burst of trackDust(this.#world, tank)) {
        this.#view.burst(burst);
      }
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

  /** Aircraft that are gone have hit something. The others may draw mist behind them. */
  #follow(planes: readonly PlanePose[], seconds: number, hearing: Hearing): void {
    this.#flights.clear();
    for (const before of this.#before.planes) {
      const plane = planes.find(({ id }) => id === before.id);
      if (plane === undefined) {
        this.wreck(before.place, hearing);
        continue;
      }
      if (seconds > 0) {
        const [x, y, z] = plane.place;
        const [lastX, lastY, lastZ] = before.place;
        const flight: Position = [(x - lastX) / seconds, (y - lastY) / seconds, (z - lastZ) / seconds];
        this.#flights.set(plane.id, flight);
        this.#tearOff(plane, before, flight);
        this.#feelBreaking(plane, before, hearing);
      }
      for (const burst of seconds > 0 ? tipVapour(plane, before, seconds) : []) {
        this.#view.burst(burst);
      }
    }
  }

  #tearOff(plane: PlanePose, before: PlanePose, flight: Position): void {
    for (const { end } of STUBS.filter(({ wing: one }) => plane.faults[one] && !before.faults[one])) {
      for (const burst of tornWingBursts(plus(plane.place, turnedOut(plane, end)), flight)) {
        this.#view.burst(burst);
      }
    }
  }

  /** Everybody hears what breaks and what catches fire, and whoever flies it is thrown about. */
  #feelBreaking(plane: PlanePose, before: PlanePose, { sounds, selfId }: Hearing): void {
    const broken = PLANE_FAULTS.filter((part) => plane.faults[part] && !before.faults[part]);
    const isIgnited = plane.health === 0 && before.health > 0;
    if (broken.length === 0 && !isIgnited) {
      return;
    }
    const isOwn = before.pilotId !== null && before.pilotId === selfId;
    const place = isOwn ? null : plane.place;
    for (const part of broken) {
      if (part === PlanePart.engine) {
        sounds?.breakEngine(place);
      } else {
        sounds?.tearMetal(place, part !== PlanePart.tail);
      }
    }
    if (isIgnited) {
      sounds?.ignite(place);
    }
    if (isOwn) {
      const isWing = broken.includes(PlanePart.leftWing) || broken.includes(PlanePart.rightWing);
      this.tremor.jolt(isWing || isIgnited ? JOLTS.wing : JOLTS.part);
    }
  }

  #trail(planes: readonly PlanePose[]): void {
    for (const plane of planes) {
      if (plane.faults[PlanePart.engine] && plane.health > 0) {
        const engine = planeTraits(plane).engines === 1 ? ENGINE : SIDE_ENGINE;
        this.#view.burst(oilPuff(plus(plane.place, turnedOut(plane, engine))));
      }
      for (const { end } of STUBS.filter(({ wing }) => plane.faults[wing])) {
        this.#view.burst(fuelPuff(plus(plane.place, turnedOut(plane, end))));
      }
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
        const kind = tank.kind === TankKind.car ? EngineKind.car : EngineKind.tank;
        return { name: `tank ${id}`, kind, place, effort, pitch: pitchOfTank(tank) };
      }),
      ...planes.map((plane) => {
        const { id, place } = plane;
        const speed = speedOf(place, this.#before.planes.find((before) => before.id === id)?.place);
        const effort = Math.min(1, speed / planeTraits(plane).speed.fast);
        const { loudness, pitch } = this.#failing.leftOf(plane);
        return {
          name: `plane ${id}`,
          kind: engineOf(plane),
          place,
          effort,
          pitch: pitchOfPlane(plane) * pitch,
          loudness,
        };
      }),
      ...planes.filter(howls).map(({ id, place, pitch }) => {
        const effort = Math.min(1, (-pitch - HOWL.from) / (HOWL.to - HOWL.from));
        return { name: `siren ${id}`, kind: EngineKind.siren, place, effort, pitch: 1 };
      }),
      ...tanks
        .filter(({ health }) => health === 0)
        .map(({ id, place }) => ({ name: `fire ${id}`, kind: EngineKind.fire, place, effort: 1, pitch: 1 })),
      ...planes
        .filter(({ health }) => health === 0)
        .map(({ id, place }) => ({ name: `blaze ${id}`, kind: EngineKind.blaze, place, effort: 1, pitch: 1 })),
    ];
  }

  /** Where a shot is seen to come from: the end of the very barrel that fires it. */
  #muzzleOf(marksman: Marksman, bullet: Bullet, scenery: Scenery): Position {
    const { weapon, position, velocity } = bullet;
    const look = lookAlong(velocity);
    if (isThrown(weapon)) {
      return plus(position, turnedOut({ yaw: look.yaw, pitch: 0, roll: 0 }, THROWING_HAND));
    }
    if (isInHands(weapon)) {
      const muzzle = marksman.isOwn ? this.#view.ownMuzzle(weapon, this.#viewpoint) : this.#view.muzzleOf(marksman.id);
      return muzzle ?? position;
    }
    const muzzles = isBomb(weapon) ? [] : this.#mountedMuzzles(marksman.id, weapon, look, scenery);
    const turn = this.#turns.get(marksman.id) ?? 0;
    this.#turns.set(marksman.id, turn + 1);
    return muzzles[turn % Math.max(1, muzzles.length)] ?? position;
  }

  /** All barrels of what somebody fires from their seat. */
  #mountedMuzzles(
    id: number,
    weapon: Weapon,
    look: { yaw: number; pitch: number },
    { planes, tanks, guns }: Scenery,
  ): Position[] {
    const plane = planeOf(id, planes);
    if (plane !== null) {
      return planeMuzzles(plane);
    }
    const tank = tankOf(id, tanks);
    if (tank !== null) {
      const sway = this.#view.tankSprings.of(tank.id);
      return isTankGun(weapon) ? mainGunMuzzles(tank, sway) : gunnersMuzzles(tank, look, sway);
    }
    const gun = guns.find(({ gunnerId }) => gunnerId === id);
    return gun === undefined ? [] : fixedMuzzles(gun, gunLook(gun, look));
  }
}

type Shot = { marksman: Marksman; bullets: readonly Bullet[] };

/** `sounds` is null until the browser allows any, and `selfId` whoever hears them. */
export type Hearing = { sounds: Sounds | null; ears: Position; selfId?: number };

const IN_HANDS: ReadonlySet<Weapon> = new Set(HAND_WEAPONS);
const TANK_GUNS: ReadonlySet<Weapon> = new Set(
  TEAMS.flatMap((make) => TANK_KINDS.map((kind) => tankTraits({ kind, make }).gun)).filter((gun) => gun !== null),
);

function isInHands(weapon: Weapon): weapon is HandWeapon {
  return IN_HANDS.has(weapon);
}

function isTankGun(weapon: Weapon): boolean {
  return TANK_GUNS.has(weapon);
}

function pitchOfTank({ kind, make }: TankType): number {
  return TANK_PITCH[kind] * PITCH_BY_MAKE[make];
}

function pitchOfPlane({ kind, make }: PlaneType): number {
  return PLANE_PITCH[kind] * PITCH_BY_MAKE[make];
}

/** The Lightning has two engines, and the Stuka is known by its own. */
function engineOf({ kind, make }: PlaneType): EngineKind {
  if (kind === PlaneKind.interceptor && make === Team.allies) {
    return EngineKind.twin;
  }
  return kind === PlaneKind.diveBomber && make === Team.axis ? EngineKind.stuka : EngineKind.fighter;
}

/** Whether a shot throws out a case. Rockets leave none. */
function ejects(weapon: Weapon): boolean {
  return ARSENAL[weapon].blast === null && !ARSENAL[weapon].isBlade && !hasNoMuzzle(weapon);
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
