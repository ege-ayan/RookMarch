import { ARSENAL, type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { GRAVITY } from "@rookmarch/shared/combat/bullet";
import { LIFT } from "@rookmarch/shared/combat/grenade";
import { gearOf, Kit } from "@rookmarch/shared/combat/kits";
import { eyesOf, heldFirearm, idle, THROW_TICKS } from "@rookmarch/shared/combat/soldier";
import { lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { type PlayerInput, Slot } from "@rookmarch/shared/movement/player";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { seatInReach } from "@rookmarch/shared/vehicles/boarding";
import { Seat } from "@rookmarch/shared/vehicles/seats";

import type { Fighter } from "../match/fighter.ts";
import { Aim, type Look, lookToHit, type Random } from "./aim.ts";
import { Attention, middleOf, type Target } from "./attention.ts";
import { FlakDuty } from "./flak-duty.ts";
import { chestOf, metresBetween, type Scene } from "./scene.ts";
import { Trigger } from "./trigger.ts";
import { keysTowards, Walker } from "./walker.ts";

/** Everyone looks around this often, each in their own tick. */
const LOOK_TICKS = 8;

/** How far each kit likes to be from its target, in metres. */
const REACH: Readonly<Record<Kit, number>> = {
  [Kit.rifleman]: 45,
  [Kit.boltRifleman]: 60,
  [Kit.shockTrooper]: 12,
  [Kit.shotgunner]: 6,
  [Kit.support]: 50,
  [Kit.antiTank]: 14,
  [Kit.sniper]: 80,
};
/** From here on a bot looks through its sights. */
const SIGHTS_METRES = 12;
/** A shot is worth it within this many metres of the target. */
const MISS_METRES = 0.55;
/** Nobody waits for a better aim than this, in radians. */
const GOOD_ENOUGH = 0.02;
/** A rocket is worth it within this many radians. */
const ROCKET_RADIANS = 0.03;

const THROW_METRES = { least: 11, most: 25 } as const;
const THROW_CHANCE = 0.3;
/** A box of ammunition is set down this far ahead. */
const BOX_METRES = 1.2;
/** A throw that has not worked out by then is let go anyway. */
const THROW_LIMIT_TICKS = TICKS_PER_SECOND * 1.5;

/** Steps from a goal that count as being there. */
const ARRIVAL_STEPS = 3;
/** How often a bot goes to where an enemy is, and not just anywhere. */
const CHASE_CHANCE = 0.35;
/** A bot holds the place it came to for so long, which also makes for calmer matches. */
const REST_SECONDS = { least: 3, spread: 9 } as const;

/** Something that is to land at a place, planned at the tick `since`. */
type Throw = { weapon: ThrownWeapon; place: Position; since: number };

/** Keys that a plan presses. The rest stay up. */
type Keys = Partial<Omit<PlayerInput, "yaw" | "pitch">>;

/** A soldier that nobody plays. It does everything by the same commands as a player. */
export class Bot {
  readonly name: string;
  readonly fighter: Fighter;
  /** The flak gun it has been sent to. */
  post: number | null = null;
  readonly #random: Random;
  readonly #aim: Aim;
  readonly #attention: Attention;
  readonly #trigger: Trigger;
  readonly #walker = new Walker();
  #flak = new FlakDuty();
  /** How long it takes to shoot at someone who comes into sight. */
  readonly #reactionTicks: number;
  #goal: number | null = null;
  #restsUntil = 0;
  #glance: Look = { yaw: 0, pitch: 0 };
  #strafe: { side: -1 | 1; until: number } = { side: 1, until: 0 };
  #throw: Throw | null = null;

  constructor(name: string, fighter: Fighter, random: Random) {
    const skill = random();
    this.name = name;
    this.fighter = fighter;
    this.#random = random;
    this.#reactionTicks = 48 - skill * 22;
    this.#aim = new Aim(fighter.look, 0.14 - skill * 0.065, random);
    this.#attention = new Attention(fighter.team);
    this.#trigger = new Trigger(random);
  }

  /** Whether it could man a gun: it is on foot and has nobody to fight. */
  get isFree(): boolean {
    const { isAlive, berth } = this.fighter;
    return isAlive && berth === null && this.post === null && this.#attention.target === null;
  }

  /** It hears a shot or a hit from there. */
  alert(place: Position, tick: number): void {
    this.#attention.alert(place, tick);
  }

  /** What it does in this tick. */
  think(scene: Scene): PlayerInput {
    const { isAlive, berth, look, soldier } = this.fighter;
    if (!isAlive) {
      this.#forget();
      return idle(look, soldier.body);
    }
    const keys = berth === null ? this.#act(scene) : this.#serve(scene);
    return { ...idle(this.#aim.look, { isCrouched: false }), ...keys };
  }

  #forget(): void {
    this.#attention.forget();
    this.#walker.reset();
    this.#aim.reset(this.fighter.look);
    this.#flak = new FlakDuty();
    this.#goal = null;
    this.#throw = null;
    this.post = null;
  }

  #serve(scene: Scene): Keys {
    const { berth, soldier, team } = this.fighter;
    if (berth?.seat !== Seat.flak) {
      return { use: scene.tick % 10 === 0 };
    }
    this.post = null;
    return this.#flak.serve(scene, team, eyesOf(soldier.body), this.#aim);
  }

  #act(scene: Scene): Keys {
    const { id, soldier } = this.fighter;
    const eyes = eyesOf(soldier.body);
    const before = this.#attention.target;
    if ((scene.tick + id) % LOOK_TICKS === 0) {
      this.#attention.look(scene, eyes, this.#aim.look);
      this.#considerThrow(before, eyes, scene.tick);
    } else {
      this.#attention.follow(scene);
    }
    if (this.#throw !== null) {
      return this.#throwAt(this.#throw, eyes, scene.tick);
    }
    const { target, tank } = this.#attention;
    const launcher = this.#launcher;
    if (tank !== null && launcher !== null && this.#prefersTank(target, eyes)) {
      return this.#hunt(launcher, tank, eyes, scene);
    }
    return target?.isVisible === true ? this.#fight(target, eyes, scene) : this.#advance(scene, eyes);
  }

  /** What it can shoot at tanks with, null without any rockets. */
  get #launcher(): Weapon | null {
    const { outfit, second } = this.fighter.soldier.arms;
    const weapon = gearOf(outfit).second;
    const hasRocket = second.rounds > 0 || second.reloadTicks > 0;
    return weapon !== null && ARSENAL[weapon].blast !== null && hasRocket ? weapon : null;
  }

  /** A rocket is for tanks, unless someone stands right in front. */
  #prefersTank(target: Target | null, eyes: Position): boolean {
    const isPressed = target?.isVisible === true && metresBetween(eyes, target.person.feet) < 25;
    return !isPressed;
  }

  #hunt(launcher: Weapon, tank: TankPose, eyes: Position, scene: Scene): Keys {
    const { arms } = this.fighter.soldier;
    const wanted = lookToHit(launcher, eyes, middleOf(tank), [0, 0, 0]);
    this.#aim.turnTo(wanted, TICKS_PER_SECOND);
    const isReady = arms.holdsSecond && arms.drawTicks === 0 && arms.second.rounds > 0;
    const fire = isReady && this.#aim.isWithin(wanted, ROCKET_RADIANS) && scene.tick % 2 === 0;
    return { slot: Slot.second, aim: true, fire, ...this.#sidestep(scene) };
  }

  #fight({ person, since }: Target, eyes: Position, scene: Scene): Keys {
    const { arms } = this.fighter.soldier;
    const chest = chestOf(person);
    const metres = metresBetween(eyes, chest);
    const practice = scene.tick - since;
    const weapon = gearOf(arms.outfit).first;
    const wanted = lookToHit(weapon, eyes, chest, person.velocity);
    this.#aim.turnTo(wanted, practice);
    const isOnTarget =
      practice >= this.#reactionTicks && this.#aim.isWithin(wanted, Math.max(GOOD_ENOUGH, MISS_METRES / metres));
    const isReady = !arms.holdsSecond && arms.drawTicks === 0;
    const aim = metres > SIGHTS_METRES;
    const fire = isReady && isOnTarget && this.#trigger.pull(weapon, metres, scene.tick);
    const keys: Keys = { slot: Slot.first, aim, crouch: aim && ARSENAL[weapon].needsRest, fire };
    const closesIn = metres > REACH[arms.outfit.kit] ? this.#approach(person.feet, scene) : null;
    if (closesIn !== null) {
      return { ...keys, ...closesIn };
    }
    // Whoever walks hits nothing far away, so it moves only between two bursts.
    const mustStand = aim && !this.#trigger.isResting(scene.tick);
    return mustStand ? keys : { ...keys, ...this.#sidestep(scene) };
  }

  /** Straight towards someone, null where that is no way. */
  #approach(place: Position, { grid }: Scene): Keys | null {
    const { feet } = this.fighter.soldier.body;
    const { yaw } = lookAlong([place[0] - feet[0], 0, place[2] - feet[2]]);
    const ahead: Position = [feet[0] - Math.sin(yaw) * 2, feet[1], feet[2] - Math.cos(yaw) * 2];
    return grid.isStraight(feet, ahead) ? keysTowards(yaw, this.#aim.look.yaw) : null;
  }

  /** To one side and then the other, to be harder to hit. */
  #sidestep({ tick, grid }: Scene): Keys {
    const { feet } = this.fighter.soldier.body;
    const { yaw } = this.#aim.look;
    if (tick >= this.#strafe.until) {
      this.#strafe = { side: this.#random() < 0.5 ? -1 : 1, until: tick + 25 + this.#random() * 55 };
    }
    const { side, until } = this.#strafe;
    const beside: Position = [feet[0] + Math.cos(yaw) * side, feet[1], feet[2] - Math.sin(yaw) * side];
    if (!grid.isStraight(feet, beside)) {
      this.#strafe = { side: side === 1 ? -1 : 1, until };
      return {};
    }
    return { right: side };
  }

  /** Someone who has just gone behind something may be driven out by a grenade. */
  #considerThrow(before: Target | null, eyes: Position, tick: number): void {
    const { target } = this.#attention;
    const isLost = before?.isVisible === true && target?.isVisible === false;
    if (!isLost || this.#thrownLeft !== Weapon.grenade || this.#random() > THROW_CHANCE) {
      return;
    }
    const metres = metresBetween(eyes, before.person.feet);
    if (metres > THROW_METRES.least && metres < THROW_METRES.most) {
      this.#throw = { weapon: Weapon.grenade, place: before.person.feet, since: tick };
    }
  }

  /** What it could throw now, if anything. */
  get #thrownLeft(): ThrownWeapon | null {
    const { outfit, thrownLeft } = this.fighter.soldier.arms;
    return thrownLeft > 0 ? (gearOf(outfit).thrown?.weapon ?? null) : null;
  }

  #throwAt({ weapon, place, since }: Throw, eyes: Position, tick: number): Keys {
    const { throwTicks } = this.fighter.soldier.arms;
    const { yaw } = lookAlong([place[0] - eyes[0], 0, place[2] - eyes[2]]);
    const reach = Math.min(1, (GRAVITY * metresBetween(eyes, place)) / ARSENAL[weapon].muzzleSpeed ** 2);
    const wanted = { yaw, pitch: Math.asin(reach) / 2 - LIFT };
    this.#aim.turnTo(wanted, TICKS_PER_SECOND);
    const isTooLate = tick - since > THROW_LIMIT_TICKS;
    if (isTooLate || (throwTicks > 0 && throwTicks < THROW_TICKS.released)) {
      this.#throw = null;
      return {};
    }
    const isHeld = throwTicks !== THROW_TICKS.released || !this.#aim.isWithin(wanted, 0.08);
    return { grenade: isHeld };
  }

  /** Goes where the fighting is, or to its post. */
  #advance(scene: Scene, eyes: Position): Keys {
    const { soldier, team } = this.fighter;
    const { arms, body } = soldier;
    const { rounds } = heldFirearm(arms);
    const reload = !arms.holdsSecond && rounds < ARSENAL[gearOf(arms.outfit).first].magazine / 2;
    const common: Keys = { slot: Slot.first, reload };
    if (this.post !== null && seatInReach(team, body.feet, scene.vehicles)?.seat === Seat.flak) {
      return { ...common, use: scene.tick % 10 === 0 };
    }
    const noise = this.#attention.noiseAt(scene.tick);
    if (scene.tick < this.#restsUntil && this.post === null) {
      this.#watchOver(noise, eyes, scene.tick);
      return common;
    }
    return { ...common, ...this.#walk(scene, noise, eyes) };
  }

  #walk(scene: Scene, noise: Position | null, eyes: Position): Keys {
    const { feet } = this.fighter.soldier.body;
    const goal = this.post ?? this.#currentGoal(scene);
    const stride = this.#walker.stride(scene.routes, feet, goal);
    const steps = scene.routes.distance(feet, goal);
    if (this.post === null && steps !== null && steps <= ARRIVAL_STEPS) {
      this.#goal = null;
      this.#setDownBox(eyes, scene.tick);
      this.#restsUntil = scene.tick + TICKS_PER_SECOND * (REST_SECONDS.least + this.#random() * REST_SECONDS.spread);
    }
    if (this.#walker.stuckFor > 2) {
      this.#goal = null;
      this.#walker.reset();
    }
    if (stride === null) {
      return {};
    }
    const look = noise === null ? { yaw: stride.turn, pitch: 0 } : towards(eyes, noise);
    this.#aim.turnTo(look, TICKS_PER_SECOND);
    const keys = keysTowards(stride.turn, this.#aim.look.yaw);
    return { ...keys, jump: stride.jump, sprint: stride.sprint && noise === null };
  }

  /** Where it rests for a while, its friends may need ammunition. */
  #setDownBox(eyes: Position, tick: number): void {
    if (this.#thrownLeft === Weapon.ammoBox) {
      const { yaw } = this.#aim.look;
      const place: Position = [eyes[0] - Math.sin(yaw) * BOX_METRES, eyes[1], eyes[2] - Math.cos(yaw) * BOX_METRES];
      this.#throw = { weapon: Weapon.ammoBox, place, since: tick };
    }
  }

  /** Stands and looks around. */
  #watchOver(noise: Position | null, eyes: Position, tick: number): void {
    if (tick % 50 === 0) {
      this.#glance = { yaw: this.#aim.look.yaw + (this.#random() - 0.5) * 2.5, pitch: 0 };
    }
    this.#aim.turnTo(noise === null ? this.#glance : towards(eyes, noise), TICKS_PER_SECOND);
  }

  #currentGoal(scene: Scene): number {
    if (this.#goal === null) {
      this.#goal = this.#chooseGoal(scene);
      this.#walker.reset();
    }
    return this.#goal;
  }

  /** Often near an enemy, or the teams would keep missing each other. */
  #chooseGoal({ people, hotspots }: Scene): number {
    const enemies = people.filter(({ team }) => team !== this.fighter.team);
    const enemy = this.#random() < CHASE_CHANCE ? enemies[Math.floor(this.#random() * enemies.length)] : undefined;
    if (enemy === undefined) {
      return Math.floor(this.#random() * hotspots.length);
    }
    const [x, , z] = enemy.feet;
    const metres = hotspots.map((place) => Math.hypot(place[0] - x, place[1] - z));
    return metres.indexOf(Math.min(...metres));
  }
}

function towards(eyes: Position, place: Position): Look {
  return { yaw: lookAlong([place[0] - eyes[0], 0, place[2] - eyes[2]]).yaw, pitch: 0 };
}
