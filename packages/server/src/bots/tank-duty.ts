import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { lookAlong, shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { gunDirection, gunMount } from "@rookmarch/shared/vehicles/turret";

import { type Aim, lookToHit, type Random } from "./aim.ts";
import { nearest, type Prey, peopleAsPrey, planesAsPrey, tanksAsPrey } from "./prey.ts";
import type { Leg } from "./routes.ts";
import { isFriendInTheWay, isInSight, metresBetween, type Scene } from "./scene.ts";
import { Traffic } from "./traffic.ts";
import type { Trigger } from "./trigger.ts";

/** Metres. */
const SIGHT = { tank: 120, people: 75, planes: 160 } as const;
/** Every so many ticks a driver looks for somebody to shoot at, and for the way. */
const LOOK_TICKS = 12;
const LEG_TICKS = 6;
/** It takes them so much longer to fire at something new than on foot, as the gun has to be laid. */
const LAYING_TICKS = 4;
/** A shell is worth it within so many metres of a target, and a burst within so many radians of an aircraft. */
const MISS_METRES = 1.1;
const BURST_RADIANS = 0.05;
/** Nearer than this to people, a tank stops and lets its gun work. */
const STANDOFF_METRES = 38;
/** It stands to fire for so long at most, then drives on for a while. Its shells may all hit a wreck on the way. */
const STAND_TICKS = TICKS_PER_SECOND * 7;
const ROLL_TICKS = TICKS_PER_SECOND * 5;

/** Steps from a goal that count as being there. */
const ARRIVAL_STEPS = 6;
const HOLD_SECONDS = { least: 1, spread: 3 } as const;
/** The driver of a light vehicle waits so long for somebody at its gun. */
const BOARDING_TICKS = TICKS_PER_SECOND * 5;
/** Radians that the hull may be off its way while it drives, and that are not worth a turn. */
const HEADING = { most: 0.75, good: 0.06 } as const;

/** Who has come less far than this in a second is stuck. */
const LEAST_PROGRESS = 0.6;
const BACKING_TICKS = TICKS_PER_SECOND * 1.6;
/** Whoever finds no way past others makes room for them for so long. */
const YIELDING_TICKS = TICKS_PER_SECOND * 0.7;
/** After so many attempts to get free in a row, the crew leaves. */
const MOST_ATTEMPTS = 5;

type Keys = Partial<Pick<PlayerInput, "forward" | "right" | "fire" | "use">>;
type Driver = { id: number; team: Team };

/** A bot at the wheel of a tank. */
export class TankDuty {
  readonly #reactionTicks: number;
  readonly #trigger: Trigger;
  readonly #random: Random;
  #prey: (Prey & { since: number }) | null = null;
  #goal: number | null = null;
  /** Where it has been last, as nobody is sent there again at once. */
  #lastGoal: number | null = null;
  #leg: Leg | null = null;
  #holdsUntil = 0;
  #standsSince: number | null = null;
  #rollsUntil = 0;
  #backing: { until: number; side: -1 | 0 | 1 } = { until: 0, side: 1 };
  #attempts = 0;
  #traffic: Traffic | null = null;
  /** Where it drives, as far as others let it. Null while they do not. */
  #heading: number | null = null;
  #boardedAt: number | null = null;
  /** Where it was a second ago, and whether it has tried to drive on ever since. */
  #from: { place: Position; tick: number } | null = null;

  constructor(reactionTicks: number, trigger: Trigger, random: Random) {
    this.#reactionTicks = reactionTicks;
    this.#trigger = trigger;
    this.#random = random;
  }

  /** What the driver does in this tick. */
  serve(scene: Scene, driver: Driver, tank: TankPose, aim: Aim): Keys {
    if (this.#attempts > MOST_ATTEMPTS) {
      return { use: scene.tick % 10 === 0 };
    }
    this.#boardedAt ??= scene.tick;
    if (tank.kind === TankKind.car && tank.gunnerId === null && scene.tick - this.#boardedAt < BOARDING_TICKS) {
      return {};
    }
    if ((scene.tick + driver.id) % LOOK_TICKS === 0) {
      this.#look(scene, driver.team, tank);
    }
    const fire = this.#aimGun(scene, driver, tank, aim);
    return { fire, ...this.#drive(scene, tank) };
  }

  #look(scene: Scene, team: Team, tank: TankPose): void {
    const mount = gunMount(tank);
    const found = preyOf(scene, team, tank).find(({ place }) => isInSight(scene, mount, place));
    const since = found !== undefined && found.id === this.#prey?.id ? this.#prey.since : scene.tick;
    this.#prey = found === undefined ? null : { ...found, since };
  }

  /** Points the gun and says whether to fire it. */
  #aimGun(scene: Scene, driver: Driver, tank: TankPose, aim: Aim): boolean {
    const mount = gunMount(tank);
    const prey = this.#prey;
    const { gun } = tankTraits(tank);
    if (prey === null || gun === null) {
      const ahead = this.#leg === null ? tank.yaw : yawTo(tank.place, this.#leg.place);
      aim.turnTo({ yaw: ahead, pitch: 0 }, TICKS_PER_SECOND);
      return false;
    }
    const practice = scene.tick - prey.since;
    const wanted = lookToHit(gun, mount, prey.place, prey.velocity);
    aim.turnTo(wanted, practice);
    const points = lookAlong(gunDirection(tank));
    const miss = Math.hypot(shortestTurn(points.yaw, wanted.yaw), points.pitch - wanted.pitch);
    const metres = metresBetween(mount, prey.place);
    const allowed = prey.isPlane ? BURST_RADIANS : MISS_METRES / metres;
    const isClear = !(scene.hasFriendlyFire && isFriendInTheWay(scene, driver, mount, prey.place));
    if (practice <= this.#reactionTicks + LAYING_TICKS || miss >= allowed || !isClear) {
      return false;
    }
    // Each shell takes a pull of its own, and whoever fires at the sky saves their breath.
    const isPulled = ARSENAL[gun].isAutomatic || scene.tick % 2 === 0;
    return prey.isPlane ? this.#trigger.pullAtSky(scene.tick) : isPulled;
  }

  #drive(scene: Scene, tank: TankPose): Keys {
    const { tick } = scene;
    if (tick < this.#backing.until) {
      return { forward: -1, right: this.#backing.side };
    }
    if (this.#standsToFire(tank.place, tick) || tick < this.#holdsUntil) {
      this.#from = null;
      return {};
    }
    this.#navigate(scene, tank);
    if (tick < this.#holdsUntil) {
      return {};
    }
    // Without a way there is no progress either, and another goal may have one.
    this.#noticeProgress(tank, tick);
    if (this.#leg === null) {
      return {};
    }
    this.#keepClear(scene, tank, this.#leg.place);
    if (this.#heading === null) {
      return {};
    }
    const turn = shortestTurn(tank.yaw, this.#heading);
    const right = Math.abs(turn) < HEADING.good ? 0 : -Math.sign(turn);
    // Wheels turn nothing while they stand.
    const rolls = tank.kind === TankKind.car || Math.abs(turn) < HEADING.most;
    return { forward: rolls ? 1 : 0, right };
  }

  /** Finds a way past the others, or makes room for them. */
  #keepClear({ tick, drives, vehicles }: Scene, tank: TankPose, to: Position): void {
    if (tick % LEG_TICKS !== 0 && this.#heading !== null) {
      return;
    }
    this.#traffic ??= new Traffic(drives.ground);
    this.#traffic.forget(tick);
    const way = { yaw: yawTo(tank.place, to), metres: metresBetween(tank.place, to) };
    this.#heading = this.#traffic.clearYaw(tank, vehicles.tanks, way);
    if (this.#heading === null && !this.#traffic.isRearBlocked(tank, vehicles.tanks)) {
      this.#backing = { until: tick + YIELDING_TICKS, side: 0 };
    }
  }

  #standsToFire(place: Position, tick: number): boolean {
    const prey = this.#prey;
    const isWorthIt =
      prey !== null && !prey.isPlane && (prey.isTank || metresBetween(place, prey.place) < STANDOFF_METRES);
    if (!isWorthIt || tick < this.#rollsUntil) {
      this.#standsSince = null;
      return false;
    }
    this.#standsSince ??= tick;
    if (tick - this.#standsSince > STAND_TICKS) {
      this.#rollsUntil = tick + ROLL_TICKS;
    }
    return true;
  }

  #navigate({ tick, drives }: Scene, { place }: TankPose): void {
    this.#goal ??= this.#nextGoal(drives.goals);
    if (tick % LEG_TICKS === 0) {
      this.#leg = drives.routes.next(place, this.#goal);
    }
    const steps = drives.routes.distance(place, this.#goal);
    if (steps !== null && steps <= ARRIVAL_STEPS) {
      this.#goal = null;
      this.#leg = null;
      this.#holdsUntil = tick + TICKS_PER_SECOND * (HOLD_SECONDS.least + this.#random() * HOLD_SECONDS.spread);
    }
  }

  #nextGoal(goals: readonly number[]): number {
    const others = goals.filter((one) => one !== this.#lastGoal);
    const goal = others[Math.floor(this.#random() * others.length)] ?? 0;
    this.#lastGoal = goal;
    return goal;
  }

  /** Backs out of wherever it does not get on. */
  #noticeProgress(tank: TankPose, tick: number): void {
    const { place } = tank;
    if (this.#from === null) {
      this.#from = { place, tick };
      return;
    }
    // Turning on the spot takes a while, too.
    if (tick - this.#from.tick < TICKS_PER_SECOND * 2.5) {
      return;
    }
    const isStuck = metresBetween(place, this.#from.place) < LEAST_PROGRESS;
    this.#attempts = isStuck ? this.#attempts + 1 : 0;
    this.#from = null;
    if (isStuck) {
      this.#backing = { until: tick + BACKING_TICKS, side: this.#random() < 0.5 ? -1 : 1 };
      this.#traffic?.snagged(tank, this.#heading ?? tank.yaw, tick);
      this.#goal = null;
    }
  }
}

/** Everything that a tank would shoot at, the best first. An anti-aircraft tank leaves other tanks alone. */
function preyOf(scene: Scene, team: Team, tank: TankPose): Prey[] {
  const isFlak = tank.kind === TankKind.flak;
  return [
    ...nearest(scene, tank.place, SIGHT.planes, isFlak ? planesAsPrey(scene, team) : []),
    ...nearest(scene, tank.place, SIGHT.tank, isFlak ? [] : tanksAsPrey(scene, team)),
    ...nearest(scene, tank.place, SIGHT.people, peopleAsPrey(scene, team)),
  ];
}

function yawTo(from: Position, to: Position): number {
  return lookAlong([to[0] - from[0], 0, to[2] - from[2]]).yaw;
}
