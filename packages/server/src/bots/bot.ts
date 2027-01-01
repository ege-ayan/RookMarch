import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { chestOf } from "@rookmarch/shared/combat/hit-boxes";
import { Trade } from "@rookmarch/shared/combat/loadouts";
import { eyesOf, idle } from "@rookmarch/shared/combat/soldier";
import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import { lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import { isSwimming } from "@rookmarch/shared/movement/swimming";
import type { GunPose, TankPose } from "@rookmarch/shared/protocol/poses";
import type { BotPlan } from "@rookmarch/shared/room-plan";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { patientInReach, seatInReach } from "@rookmarch/shared/vehicles/boarding";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { type Berth, isSameBerth, Seat } from "@rookmarch/shared/vehicles/seats";
import { ZONE_METRES } from "@rookmarch/shared/zones";

import type { Fighter } from "../match/fighter.ts";
import { Aim, type Hand, type Look, lookToHit, type Random } from "./aim.ts";
import { Attention, middleOf, type Target } from "./attention.ts";
import { coverFrom } from "./cover.ts";
import { FlakDuty } from "./flak-duty.ts";
import { GunDuty } from "./gun-duty.ts";
import { PlaneDuty } from "./plane-duty.ts";
import { flatMetres, isFriendInTheWay, isInSight, metresBetween, type Person, type Scene } from "./scene.ts";
import { between, SKILLS, type Skill } from "./skill.ts";
import { TankDuty } from "./tank-duty.ts";
import { Thrower } from "./thrower.ts";
import { Trigger } from "./trigger.ts";
import { keysTowards, Walker } from "./walker.ts";
import { type Choice, isShortOfAmmunition, launcherOf, weaponForPeople } from "./weapon-choice.ts";

/** Everyone looks around this often, each in their own tick. */
const LOOK_TICKS = 8;

/** How far each trade likes to be from its target, in metres. */
const REACH: Readonly<Record<Trade, number>> = {
  [Trade.rifleman]: 45,
  [Trade.assault]: 12,
  [Trade.shotgunner]: 14,
  [Trade.gunner]: 50,
  [Trade.tankHunter]: 20,
  [Trade.marksman]: 80,
};
/** From here on a bot looks through its sights. */
const SIGHTS_METRES = 12;
/** Nobody lies down with an enemy nearer than this, in metres. */
const LYING_METRES = 28;
/** How many of them fire from the ground with weapons that do not need it. */
const CAUTIOUS_CHANCE = 0.35;
/** A shot is worth it within this many metres of the target. */
const MISS_METRES = 0.55;
/** Nobody waits for a better aim than this, in radians. */
const GOOD_ENOUGH = 0.02;
/** Nobody aims a rocket at a tank with an enemy as near as this, in metres. */
const ROCKET_METRES = 25;
/** A rocket is worth it within this many radians. */
const ROCKET_RADIANS = 0.03;

/** Steps from a goal that count as being there. */
const ARRIVAL_STEPS = 3;
const CROWD_METRES = 14;
/** How often a bot goes to where an enemy is, and not just anywhere. */
const CHASE_CHANCE = 0.35;
/** How often a bot goes to the front when it is after nobody, and how far from its middle. */
const FRONT_CHANCE = 0.8;
const FRONT_METRES = 75;
/** How often a bot goes to a zone when the match is about these. */
const ZONE_CHANCE = 0.85;
/** By how many metres a zone seems further away that the team has already, or for each friend inside. */
const ZONE_COSTS = { own: 110, friend: 12 } as const;
/** By how many metres a zone seems nearer that people have pointed out, within so many metres of it. */
const BEACON = { worth: 70, within: 25 } as const;
/** The way to a zone seems longer by up to this share, for no reason. */
const ZONE_WHIM = 1;
/** A bot holds the place it came to for so long, which also makes for calmer matches. */
const REST_SECONDS = { least: 3, spread: 9 } as const;
/** How often a bot goes to the outskirts to take something for its team, with no more than so many others there. */
const STRONGHOLD_CHANCE = 0.14;
const STRONGHOLD_CROWD = 2;
/** Whoever wants to raise a flag there stays for so long. */
const SIEGE_SECONDS = 14;

/** Whoever has less health than this gets out of sight, if they are brave enough only later. */
const SHAKEN_HEALTH = { least: 25, spread: 35 } as const;
/** Whoever is this near is struck down, which is quicker than to aim. */
const BLOW_METRES = 2.6;
/** How long someone stays behind cover to recover, and how long they need to reload there. */
const HIDING_TICKS = { hurt: TICKS_PER_SECOND * 7, reloading: TICKS_PER_SECOND * 3 } as const;
/** After hiding once, a bot fights on for so long. */
const RESOLVE_TICKS = TICKS_PER_SECOND * 9;
/** Nobody turns their back on someone as near as this. */
const HIDING_METRES = 9;
/** So near to a place counts as being there, in metres. */
const THERE_METRES = 0.8;
/** How long a bot goes after someone who got out of sight. */
const PURSUIT_TICKS = TICKS_PER_SECOND * 5;

/** How many bots are careless with their lights. */
const CARELESS_CHANCE = 0.4;

/** On the way to a gun only enemies as near as this count. */
const POSTING_METRES = 30;

/** Out of sight of `threat` at `place`, until a tick. */
type Hiding = { place: Position; threat: Position; until: number };

/** A seat to take, or null for something to mend, and the goal of the ways that lead there. */
export type Post = { goal: number; berth: Berth | null };

/** Keys that a plan presses. The rest stay up. */
type Keys = Partial<Omit<PlayerInput, "yaw" | "pitch">>;

/** A soldier that nobody plays. It does everything by the same commands as a player. */
export class Bot {
  name: string;
  readonly fighter: Fighter;
  /** What was asked for when it was put on its side. */
  readonly plan: BotPlan;
  /** The gun that it has been sent to. */
  post: Post | null = null;
  readonly #random: Random;
  readonly #hand: Hand;
  readonly #aim: Aim;
  readonly #attention: Attention;
  readonly #trigger: Trigger;
  readonly #thrower: Thrower;
  readonly #walker = new Walker();
  #flak: FlakDuty | null = null;
  #gunning: GunDuty | null = null;
  #driving: TankDuty | null = null;
  #flying: PlaneDuty | null = null;
  /** How long it takes to shoot at someone who comes into sight. */
  readonly #reactionTicks: number;
  #goal: number | null = null;
  /** Whether it is on its way to a box of ammunition. */
  #isFetching = false;
  #restsUntil = 0;
  /** Whether it rests on one knee, for a steadier hand and to be harder to see. */
  #crouches = false;
  /** Whether it fires from the ground now, and whether it does so with any weapon. */
  #lies = false;
  readonly #isCautious: boolean;
  #glance: Look = { yaw: 0, pitch: 0 };
  #strafe: { side: -1 | 1; until: number } = { side: 1, until: 0 };
  #hiding: Hiding | null = null;
  #resolvedUntil = 0;
  /** Where someone went out of sight, for as long as it is worth going there. */
  #pursuit: { place: Position; until: number } | null = null;
  readonly #shakenHealth: number;
  /** Whether it walks and flies with a light at night, although that gives it away. */
  readonly #isCareless: boolean;

  constructor(name: string, fighter: Fighter, { plan, random }: { plan: BotPlan; random: Random }) {
    const skill: Skill = SKILLS[plan.difficulty];
    const talent = random();
    this.name = name;
    this.fighter = fighter;
    this.plan = plan;
    this.#random = random;
    this.#reactionTicks = between(skill.reactionTicks, talent);
    this.#hand = { unsteadiness: between(skill.unsteadiness, talent), turning: skill.turning };
    this.#aim = new Aim(fighter.look, this.#hand, random);
    this.#attention = new Attention(skill.sight);
    this.#trigger = new Trigger(skill.pause, random);
    this.#thrower = new Thrower(skill.throwChance, random);
    this.#shakenHealth = SHAKEN_HEALTH.least + random() * SHAKEN_HEALTH.spread;
    this.#isCareless = random() < CARELESS_CHANCE;
    this.#isCautious = random() < CAUTIOUS_CHANCE;
  }

  /** Whether it could man something: it is on foot, and nobody is near whom it has to fight. */
  get isFree(): boolean {
    const { isAlive, berth } = this.fighter;
    return isAlive && berth === null && this.post === null && !this.#isPressed(POSTING_METRES);
  }

  /** Whether an enemy in sight is nearer than that. */
  #isPressed(metres: number): boolean {
    const { target } = this.#attention;
    return target?.isVisible === true && metresBetween(this.fighter.soldier.body.feet, target.person.feet) < metres;
  }

  /** Somebody of its team wants it there. It leaves whatever it was after. */
  goTo(goal: number): void {
    this.#goal = goal;
    this.#restsUntil = 0;
    this.#walker.reset();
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
    return { ...idle(this.#aim.look, { isCrouched: false }), light: this.#wantsLight(scene), ...keys };
  }

  /** At night nobody drives without lamps. On foot most do without, and nobody keeps a torch lit in a fight. */
  #wantsLight({ clarity }: Scene): boolean {
    const isDark = clarity.dark < clarity.lit;
    const isDriving = this.fighter.berth?.seat === Seat.driver;
    return isDark && (isDriving || (this.#isCareless && this.#attention.target === null));
  }

  #forget(): void {
    this.#attention.forget();
    this.#walker.reset();
    this.#aim.reset(this.fighter.look);
    this.#leaveSeat();
    this.#goal = null;
    this.#isFetching = false;
    this.#thrower.forget();
    this.#hiding = null;
    this.#pursuit = null;
    this.post = null;
  }

  /** Whatever it does next in a seat begins anew. */
  #leaveSeat(): void {
    this.#flak = null;
    this.#gunning = null;
    this.#driving = null;
    this.#flying = null;
  }

  #serve(scene: Scene): Keys {
    const { berth } = this.fighter;
    this.post = null;
    switch (berth?.seat) {
      case undefined:
        return {};
      case Seat.driver:
        return this.#drive(scene, berth.tankId);
      case Seat.gunner:
        return this.#rideAlong(scene, berth.tankId);
      case Seat.pilot:
        return this.#fly(scene, berth.planeId);
      case Seat.gun:
        return this.#manGun(scene, berth.gunId);
    }
  }

  #drive(scene: Scene, tankId: number): Keys {
    const tank = scene.vehicles.tanks.find(({ id }) => id === tankId);
    this.#driving ??= new TankDuty(this.#reactionTicks, this.#trigger, this.#random);
    return tank === undefined ? {} : this.#driving.serve(scene, this.fighter, tank, this.#aim);
  }

  /** At the machine gun of a tank, for as long as somebody drives it. */
  #rideAlong(scene: Scene, tankId: number): Keys {
    const tank = scene.vehicles.tanks.find(({ id }) => id === tankId);
    if (tank === undefined || tank.driverId === null) {
      return { use: scene.tick % 10 === 0 };
    }
    return this.#serveGun(scene, null);
  }

  #fly(scene: Scene, planeId: number): Keys {
    const plane = scene.vehicles.planes.find(({ id }) => id === planeId);
    const state = scene.flights.get(planeId);
    if (plane === undefined || state === undefined) {
      return {};
    }
    const talent = { hand: this.#hand, reactionTicks: this.#reactionTicks };
    this.#flying ??= new PlaneDuty({ yaw: plane.yaw, pitch: 0 }, talent, this.#random);
    const keys = this.#flying.serve(scene, this.fighter, plane, state);
    this.#aim.reset(this.#flying.look);
    return keys;
  }

  #manGun(scene: Scene, gunId: number): Keys {
    const { team, soldier } = this.fighter;
    const gun = scene.vehicles.guns.find(({ id }) => id === gunId);
    if (gun === undefined) {
      return {};
    }
    if (gun.kind !== GunKind.flak) {
      return this.#serveGun(scene, gun);
    }
    this.#flak ??= new FlakDuty(this.#trigger);
    return this.#flak.serve(scene, team, eyesOf(soldier.body), this.#aim);
  }

  #serveGun(scene: Scene, gun: GunPose | null): Keys {
    this.#gunning ??= new GunDuty(this.#reactionTicks, this.#trigger);
    return this.#gunning.serve(scene, this.fighter, gun, this.#aim);
  }

  #act(scene: Scene): Keys {
    this.#leaveSeat();
    const { id, team, soldier } = this.fighter;
    const eyes = eyesOf(soldier.body);
    const before = this.#attention.target;
    if ((scene.tick + id) % LOOK_TICKS === 0) {
      this.#attention.look(scene, { team, eyes, look: this.#aim.look });
      this.#thrower.consider(soldier.arms, eyes, { before, target: this.#attention.target }, scene);
      this.#considerHiding(scene, eyes);
      this.#considerPursuit(before, scene.tick);
    } else {
      this.#attention.follow(scene);
    }
    if (this.#thrower.isBusy) {
      return this.#thrower.serve(soldier.arms, eyes, this.#aim, scene.tick);
    }
    if (this.#hiding !== null) {
      return this.#hide(this.#hiding, scene);
    }
    const { target, tank } = this.#attention;
    const launcher = launcherOf(soldier.arms);
    // A rocket is for tanks, unless someone stands right in front.
    if (tank !== null && launcher !== null && !isSwimming(soldier.body) && !this.#isPressed(ROCKET_METRES)) {
      return this.#hunt(launcher, tank, eyes, scene);
    }
    // Nobody fires while they swim, so the only way out of danger is on.
    const canFight = !isSwimming(soldier.body);
    const mustFight = canFight && target?.isVisible === true && (this.post === null || this.#isPressed(POSTING_METRES));
    return mustFight ? this.#fight(target, eyes, scene) : this.#advance(scene, eyes);
  }

  #hunt({ slot, weapon, state }: Choice, tank: TankPose, eyes: Position, scene: Scene): Keys {
    const { arms } = this.fighter.soldier;
    const wanted = lookToHit(weapon, eyes, middleOf(tank), [0, 0, 0]);
    this.#aim.turnTo(wanted, TICKS_PER_SECOND);
    const isReady = arms.slot === slot && arms.drawTicks === 0 && state.rounds > 0;
    const fire = isReady && this.#aim.isWithin(wanted, ROCKET_RADIANS) && scene.tick % 2 === 0;
    const keys: Keys = { slot, aim: true, fire };
    // Some must be rested on a knee, which leaves the reload to move.
    const mustRest = ARSENAL[weapon].needsRest && state.reloadTicks === 0;
    return mustRest ? { ...keys, crouch: true } : { ...keys, ...this.#sidestep(scene) };
  }

  /** Far from an enemy the ground is the best place to fire from, if it can be seen from there. */
  #canLie(weapon: Weapon, person: Person, metres: number, scene: Scene): boolean {
    const wantsTo = metres > LYING_METRES && (ARSENAL[weapon].needsRest || this.#isCautious);
    const { feet } = this.fighter.soldier.body;
    return wantsTo && isInSight(scene, eyesOf({ feet, isCrouched: true, isProne: true }), chestOf(person));
  }

  #fight({ person, since }: Target, eyes: Position, scene: Scene): Keys {
    const { arms } = this.fighter.soldier;
    const chest = chestOf(person);
    const metres = metresBetween(eyes, chest);
    const practice = scene.tick - since;
    const { slot, weapon } = weaponForPeople(arms);
    if (ARSENAL[weapon].isBlade) {
      return this.#charge(slot, person, eyes, scene);
    }
    const wanted = lookToHit(weapon, eyes, chest, person.velocity);
    this.#aim.turnTo(wanted, practice);
    const isOnTarget =
      practice >= this.#reactionTicks && this.#aim.isWithin(wanted, Math.max(GOOD_ENOUGH, MISS_METRES / metres));
    const isClear = !(scene.hasFriendlyFire && isFriendInTheWay(scene, this.fighter, eyes, chest));
    const isReady = arms.slot === slot && arms.drawTicks === 0 && isClear;
    const aim = metres > SIGHTS_METRES;
    const fire = isReady && isOnTarget && this.#trigger.pull(weapon, metres, scene.tick);
    const melee = metres < BLOW_METRES && isOnTarget;
    const keys: Keys = { slot, aim, crouch: aim && ARSENAL[weapon].needsRest, fire, melee };
    if ((scene.tick + this.fighter.id) % LOOK_TICKS === 0) {
      this.#lies = aim && this.#canLie(weapon, person, metres, scene);
    }
    const closesIn = metres > REACH[this.fighter.trade] ? this.#approach(person.feet, scene) : null;
    if (closesIn !== null) {
      return { ...keys, ...closesIn };
    }
    if (this.#lies) {
      return { ...keys, prone: true };
    }
    // Whoever walks hits nothing far away, so it moves only between two bursts.
    const mustStand = aim && !this.#trigger.isResting(scene.tick);
    return mustStand ? keys : { ...keys, ...this.#sidestep(scene) };
  }

  /** Whoever has nothing left to fire still has a blade. */
  #charge(slot: Choice["slot"], { feet }: Person, eyes: Position, scene: Scene): Keys {
    this.#aim.turnTo(towards(eyes, feet), TICKS_PER_SECOND);
    const ahead = this.#approach(feet, scene) ?? this.#sidestep(scene);
    return { slot, ...ahead, sprint: true, fire: metresBetween(this.fighter.soldier.body.feet, feet) < BLOW_METRES };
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

  /** Whoever is badly hurt or has nothing left to fire gets behind something first. */
  #considerHiding(scene: Scene, eyes: Position): void {
    const { target } = this.#attention;
    if (this.#hiding !== null || target?.isVisible !== true || scene.tick < this.#resolvedUntil) {
      return;
    }
    const { soldier, health } = this.fighter;
    const isShaken = health < this.#shakenHealth;
    const isEmpty = weaponForPeople(soldier.arms).state.reloadTicks > 0;
    const threat = chestOf(target.person);
    if (!(isShaken || isEmpty) || metresBetween(eyes, threat) < HIDING_METRES) {
      return;
    }
    const place = coverFrom(scene, soldier.body.feet, threat);
    const until = scene.tick + (isShaken ? HIDING_TICKS.hurt : HIDING_TICKS.reloading);
    this.#resolvedUntil = until + RESOLVE_TICKS;
    this.#hiding = place === null ? null : { place, threat, until };
    this.#walker.reset();
    this.#thrower.screen(soldier.arms, eyes, threat, scene.tick);
  }

  /** Runs behind cover, then crouches there and watches where the danger is. */
  #hide({ place, threat, until }: Hiding, scene: Scene): Keys {
    const { body, arms } = this.fighter.soldier;
    const eyes = eyesOf(body);
    const { target } = this.#attention;
    const { slot, weapon, state } = weaponForPeople(arms);
    const isFound = target?.isVisible === true && metresBetween(eyes, target.person.feet) < HIDING_METRES;
    if (isFound || scene.tick >= until || (this.fighter.health > 90 && state.reloadTicks === 0)) {
      this.#hiding = null;
    }
    const common: Keys = { slot, reload: state.rounds < ARSENAL[weapon].magazine };
    const [x, z] = [place[0] - body.feet[0], place[2] - body.feet[2]];
    if (Math.hypot(x, z) < THERE_METRES) {
      this.#aim.turnTo(towards(eyes, threat), TICKS_PER_SECOND);
      return { ...common, crouch: true };
    }
    const { yaw } = lookAlong([x, 0, z]);
    this.#aim.turnTo({ yaw, pitch: 0 }, TICKS_PER_SECOND);
    return { ...common, ...keysTowards(yaw, this.#aim.look.yaw), sprint: true };
  }

  /** Whoever got away may be right behind the next corner. */
  #considerPursuit(before: Target | null, tick: number): void {
    const { target } = this.#attention;
    if (target?.isVisible === true) {
      this.#pursuit = null;
    } else if (before?.isVisible === true) {
      this.#pursuit = { place: before.person.feet, until: tick + PURSUIT_TICKS };
      this.#restsUntil = 0;
    }
  }

  /** Straight to where someone went out of sight, null when that is over or no way leads there. */
  #pursue(scene: Scene, eyes: Position): Keys | null {
    if (this.#pursuit === null || scene.tick >= this.#pursuit.until || this.post !== null) {
      this.#pursuit = null;
      return null;
    }
    const { place } = this.#pursuit;
    const keys = metresBetween(eyes, place) < 2.5 ? null : this.#approach(place, scene);
    if (keys === null) {
      this.#pursuit = null;
      return null;
    }
    this.#aim.turnTo(towards(eyes, place), TICKS_PER_SECOND);
    return keys;
  }

  /** Goes where the fighting is, or to its post. */
  #advance(scene: Scene, eyes: Position): Keys {
    const { soldier, team } = this.fighter;
    const { arms, body } = soldier;
    const { slot, weapon, state } = weaponForPeople(arms);
    const common: Keys = { slot, reload: arms.slot === slot && state.rounds < ARSENAL[weapon].magazine / 2 };
    const berth = this.post?.berth ?? null;
    if (berth !== null && isSameBerth(seatInReach(team, body.feet, scene.vehicles), berth)) {
      return { ...common, use: scene.tick % 10 === 0 };
    }
    if (this.#canMend(scene)) {
      return { ...common, utility: true };
    }
    const pursuit = this.#pursue(scene, eyes);
    if (pursuit !== null) {
      return { ...common, ...pursuit };
    }
    const noise = this.#attention.noiseAt(scene.tick);
    if (scene.tick < this.#restsUntil && this.post === null && !isSwimming(body)) {
      this.#watchOver(noise, eyes, scene.tick);
      return { ...common, crouch: this.#crouches };
    }
    return { ...common, ...this.#walk(scene, noise, eyes) };
  }

  /** Whether it stands next to something broken and has what it takes. */
  #canMend({ vehicles }: Scene): boolean {
    const { soldier, team } = this.fighter;
    const { thrown, thrownLeft } = soldier.arms;
    const hasKit = thrown === Weapon.repairKit && thrownLeft > 0;
    return hasKit && patientInReach(team, soldier.body.feet, vehicles) !== null;
  }

  #walk(scene: Scene, noise: Position | null, eyes: Position): Keys {
    const { feet } = this.fighter.soldier.body;
    const goal = this.post?.goal ?? this.#currentGoal(scene);
    const stride = this.#walker.stride(scene.routes, feet, goal);
    const steps = scene.routes.distance(feet, goal);
    if (steps !== null && steps <= ARRIVAL_STEPS) {
      this.#arrive(goal, scene, eyes);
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

  /** Rests for a while where it wanted to go, and leaves something there that its friends may need. */
  #arrive(goal: number, { tick, strongholds }: Scene, eyes: Position): void {
    if (this.post !== null) {
      // Whatever was to be mended here is whole again, or else it would be at work.
      this.post = this.post.berth === null ? null : this.post;
      return;
    }
    const isSiege = strongholds.some((place) => place.goal === goal && place.holder !== this.fighter.team);
    const seconds = isSiege ? SIEGE_SECONDS : REST_SECONDS.least + this.#random() * REST_SECONDS.spread;
    this.#goal = null;
    this.#isFetching = false;
    this.#thrower.setDown(this.fighter.soldier.arms, eyes, this.#aim.look, tick);
    this.#crouches = this.#random() < 0.5;
    this.#restsUntil = tick + TICKS_PER_SECOND * seconds;
  }

  /** Stands and looks around. */
  #watchOver(noise: Position | null, eyes: Position, tick: number): void {
    if (tick % 50 === 0) {
      this.#glance = { yaw: this.#aim.look.yaw + (this.#random() - 0.5) * 2.5, pitch: 0 };
    }
    this.#aim.turnTo(noise === null ? this.#glance : towards(eyes, noise), TICKS_PER_SECOND);
  }

  #currentGoal(scene: Scene): number {
    if (!this.#isFetching && isShortOfAmmunition(this.fighter.soldier.arms)) {
      const goal = this.#nearestSupply(scene);
      this.#isFetching = goal !== null;
      this.#goal = goal ?? this.#goal;
      this.#walker.reset();
    }
    if (this.#goal === null) {
      this.#goal = this.#chooseGoal(scene);
      this.#walker.reset();
    }
    return this.#goal;
  }

  /** Null on a map without any. */
  #nearestSupply({ hotspots, supplies }: Scene): number | null {
    const [x, , z] = this.fighter.soldier.body.feet;
    const [nearest] = supplies
      .map((goal) => ({ goal, metres: flatMetres(hotspots[goal] ?? [x, z], [x, z]) }))
      .toSorted((one, other) => one.metres - other.metres);
    return nearest?.goal ?? null;
  }

  /** Something on the outskirts that its team has not got yet, null where there is nothing to take. */
  #chooseStronghold({ people, strongholds }: Scene): number | null {
    const { id: self, team, soldier } = this.fighter;
    const [x, , z] = soldier.body.feet;
    const friends = people.filter((person) => person.team === team && person.id !== self);
    const [nearest] = strongholds
      .filter(({ holder, place }) => holder !== team && crowdAt(place, friends) < STRONGHOLD_CROWD)
      .map(({ goal, place }) => ({ goal, metres: flatMetres(place, [x, z]) * (1 + this.#random() * ZONE_WHIM) }))
      .toSorted((one, other) => one.metres - other.metres);
    return nearest?.goal ?? null;
  }

  /** Often near an enemy, or the teams would keep missing each other. */
  #chooseGoal(scene: Scene): number {
    const { people, hotspots, zones } = scene;
    const stronghold = this.#random() < STRONGHOLD_CHANCE ? this.#chooseStronghold(scene) : null;
    if (stronghold !== null) {
      return stronghold;
    }
    if (zones.length > 0 && this.#random() < ZONE_CHANCE) {
      return this.#chooseZone(scene);
    }
    const enemies = people.filter(({ team }) => team !== this.fighter.team);
    const enemy = this.#random() < CHASE_CHANCE ? enemies[Math.floor(this.#random() * enemies.length)] : undefined;
    if (enemy === undefined) {
      return this.#choosePlace(scene);
    }
    const [x, , z] = enemy.feet;
    const metres = hotspots.map((place) => Math.hypot(place[0] - x, place[1] - z));
    return metres.indexOf(Math.min(...metres));
  }

  /** Mostly at the front. Of two places the one with fewer friends, so that a team spreads out. */
  #choosePlace({ people, hotspots, front }: Scene): number {
    const all = hotspots.map((place, goal) => ({ place, goal }));
    const isAnywhere = front === null || this.#random() > FRONT_CHANCE;
    const near = isAnywhere ? [] : all.filter(({ place }) => flatMetres(place, front) < FRONT_METRES);
    const goals = near.length > 0 ? near : all;
    const [one = 0, other = 0] = [0, 1].map(() => goals[Math.floor(this.#random() * goals.length)]?.goal);
    const friends = people.filter(({ team, id }) => team === this.fighter.team && id !== this.fighter.id);
    return crowdAt(hotspots[one], friends) <= crowdAt(hotspots[other], friends) ? one : other;
  }

  /** The nearest zone, unless another one needs somebody more. */
  #chooseZone({ people, zones, beaconsOf }: Scene): number {
    const { id: self, team, soldier } = this.fighter;
    const [x, , z] = soldier.body.feet;
    const friends = people.filter((person) => person.team === team && person.id !== self);
    const beacons = beaconsOf(team);
    const costs = zones.map(({ goal, place, holder }) => {
      const spared = holder === team ? ZONE_COSTS.own : crowdAt(place, friends, ZONE_METRES.across) * ZONE_COSTS.friend;
      const isWanted = beacons.some(({ place: [at, , down] }) => flatMetres(place, [at, down]) < BEACON.within);
      const metres = flatMetres(place, [x, z]) * (1 + this.#random() * ZONE_WHIM);
      return { goal, cost: metres + spared - (isWanted ? BEACON.worth : 0) };
    });
    return costs.reduce((best, one) => (one.cost < best.cost ? one : best)).goal;
  }
}

/** How many people are around a place. */
function crowdAt(place: FlatPlace | undefined, people: readonly Person[], within: number = CROWD_METRES): number {
  const [x, z] = place ?? [0, 0];
  return people.filter(({ feet }) => Math.hypot(feet[0] - x, feet[2] - z) < within).length;
}

function towards(eyes: Position, place: Position): Look {
  return { yaw: lookAlong([place[0] - eyes[0], 0, place[2] - eyes[2]]).yaw, pitch: 0 };
}
