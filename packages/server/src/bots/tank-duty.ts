import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { directionOf, lookAlong, shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { gunDirection, gunMount } from "@rookmarch/shared/vehicles/turret";

import { type Aim, lookToHit, type Random } from "./aim.ts";
import { middleOf } from "./attention.ts";
import type { Leg } from "./routes.ts";
import { chestOf, isFriendInTheWay, isInSight, metresBetween, type Scene } from "./scene.ts";

/** Metres. */
const SIGHT = { tank: 120, people: 75, planes: 230 } as const;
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
const HOLD_SECONDS = { least: 6, spread: 10 } as const;
/** Radians that the hull may be off its way while it drives, and that are not worth a turn. */
const HEADING = { most: 0.75, good: 0.06 } as const;

/** Who has come less far than this in a second is stuck. */
const LEAST_PROGRESS = 0.6;
const BACKING_TICKS = TICKS_PER_SECOND * 1.6;
/** After so many attempts to get free in a row, the crew leaves. */
const MOST_ATTEMPTS = 5;

type Prey = { id: string; place: Position; velocity: Position; isTank: boolean; isPlane: boolean };
type Keys = Partial<Pick<PlayerInput, "forward" | "right" | "fire" | "use">>;
type Driver = { id: number; team: Team };

/** A bot at the wheel of a tank. */
export class TankDuty {
  readonly #reactionTicks: number;
  readonly #random: Random;
  #prey: (Prey & { since: number }) | null = null;
  #goal: number | null = null;
  #leg: Leg | null = null;
  #holdsUntil = 0;
  #standsSince: number | null = null;
  #rollsUntil = 0;
  #backing: { until: number; side: -1 | 1 } = { until: 0, side: 1 };
  #attempts = 0;
  /** Where it was a second ago, and whether it has tried to drive on ever since. */
  #from: { place: Position; tick: number } | null = null;

  constructor(reactionTicks: number, random: Random) {
    this.#reactionTicks = reactionTicks;
    this.#random = random;
  }

  /** What the driver does in this tick. */
  serve(scene: Scene, driver: Driver, tank: TankPose, aim: Aim): Keys {
    if (this.#attempts > MOST_ATTEMPTS) {
      return { use: scene.tick % 10 === 0 };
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
    if (prey === null) {
      const ahead = this.#leg === null ? tank.yaw : yawTo(tank.place, this.#leg.place);
      aim.turnTo({ yaw: ahead, pitch: 0 }, TICKS_PER_SECOND);
      return false;
    }
    const { gun } = tankTraits(tank);
    const practice = scene.tick - prey.since;
    const wanted = lookToHit(gun, mount, prey.place, prey.velocity);
    aim.turnTo(wanted, practice);
    const points = lookAlong(gunDirection(tank));
    const miss = Math.hypot(shortestTurn(points.yaw, wanted.yaw), points.pitch - wanted.pitch);
    const allowed = prey.isPlane ? BURST_RADIANS : MISS_METRES / metresBetween(mount, prey.place);
    const isClear = !(scene.hasFriendlyFire && isFriendInTheWay(scene, driver, mount, prey.place));
    const isAutomatic = ARSENAL[gun].isAutomatic;
    // Each shell takes a pull of its own.
    const isPulled = isAutomatic || scene.tick % 2 === 0;
    return practice > this.#reactionTicks + LAYING_TICKS && miss < allowed && isClear && isPulled;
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
    this.#noticeProgress(tank.place, tick);
    if (this.#leg === null) {
      return {};
    }
    const turn = shortestTurn(tank.yaw, yawTo(tank.place, this.#leg.place));
    const right = Math.abs(turn) < HEADING.good ? 0 : -Math.sign(turn);
    return { forward: Math.abs(turn) < HEADING.most ? 1 : 0, right };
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
    this.#goal ??= Math.floor(this.#random() * drives.goals);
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

  /** Backs out of wherever it does not get on. */
  #noticeProgress(place: Position, tick: number): void {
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
      this.#goal = null;
    }
  }
}

/** Everything that a tank would shoot at, the best first. An anti-aircraft tank leaves other tanks alone. */
function preyOf(scene: Scene, team: Team, tank: TankPose): Prey[] {
  const isFlak = tank.kind === TankKind.flak;
  const { tanks, planes } = scene.vehicles;
  const enemies = tanks.filter((other) => {
    return !isFlak && other.team !== team && other.health > 0 && (other.driverId !== null || other.gunnerId !== null);
  });
  const raiders = planes.filter((plane) => isFlak && plane.team !== team && plane.health > 0);
  return [
    ...nearest(tank.place, SIGHT.planes, raiders.map(planeAsPrey)),
    ...nearest(tank.place, SIGHT.tank, enemies.map(tankAsPrey)),
    ...nearest(
      tank.place,
      SIGHT.people,
      scene.people
        .filter((person) => person.team !== team)
        .map((person) => {
          const { id, velocity } = person;
          return { id: `person ${id}`, place: chestOf(person), velocity, isTank: false, isPlane: false };
        }),
    ),
  ];
}

function planeAsPrey(plane: Scene["vehicles"]["planes"][number]): Prey {
  const { id, place, yaw, pitch } = plane;
  const { cruise } = planeTraits(plane).speed;
  const [x, y, z] = directionOf(yaw, pitch);
  const velocity: Position = [x * cruise, y * cruise, z * cruise];
  return { id: `plane ${id}`, place, velocity, isTank: false, isPlane: true };
}

function tankAsPrey(tank: TankPose): Prey {
  const [x, , z] = directionOf(tank.yaw, 0);
  const velocity: Position = [x * tank.speed, 0, z * tank.speed];
  return { id: `tank ${tank.id}`, place: middleOf(tank), velocity, isTank: true, isPlane: false };
}

function nearest(from: Position, sight: number, prey: readonly Prey[]): Prey[] {
  return prey
    .map((one) => ({ one, metres: metresBetween(from, one.place) }))
    .filter(({ metres }) => metres < sight)
    .toSorted((one, other) => one.metres - other.metres)
    .map(({ one }) => one);
}

function yawTo(from: Position, to: Position): number {
  return lookAlong([to[0] - from[0], 0, to[2] - from[2]]).yaw;
}
