import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import type { Position } from "@rookmarch/shared/movement/collision";
import { paceAt } from "@rookmarch/shared/movement/wading";
import type { WeaponEffect } from "@rookmarch/shared/night/weapon-effects";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Random } from "../bots/aim.ts";
import { type HordeGrid, NOWHERE } from "./horde-grid.ts";
import type { Deed, Surroundings } from "./tricks/trick.ts";
import { playTrick } from "./tricks/tricks.ts";
import type { Ways } from "./ways.ts";
import { ACTION_TICKS, begin, risen, sizeOf, speedOf, type Zombie } from "./zombie.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** For each of the dead that is near someone, they look this much further away, in steps, so that others go elsewhere. */
const CROWD = { metres: 6, handicap: 1, most: 14 } as const;

/** Metres. */
const SWIPE = { from: 1.4, reaches: 1.8, height: 1.5 } as const;
/** No more of them strike at the same person at a time. */
const MOST_ATTACKERS = 3;
/** From so far on they walk straight at someone, but no nearer than `to`, in metres. */
const CHASE = { from: 13, to: 1.1, height: 1.2 } as const;
/** They close in from both sides: so far to the side of somebody for each metre that is left, and at most. */
const FAN = { perMetre: 0.45, most: 5, until: 1.6 } as const;
/** This near they lunge, in metres. */
const LUNGE_METRES = 9;
/** What makes somebody look nearer to them, or further away, in metres. */
const APPEAL = { perHunter: 0.6, sameAsBefore: 4, noise: 4 } as const;
/** The others push nobody nearer to a person than this, or their eyes would be inside of it. */
const FACE_METRES = 0.95;

/** Two of them do not stand nearer to each other than this, in metres. */
const ELBOW_ROOM = 0.62;
/** Those that walk spread further, but only slowly. */
const LOOSE = { metres: 1.5, share: 0.018 } as const;
/** What is higher than this has to be climbed. */
const STEP_METRES = 0.6;
/** So many nodes of its way one sees at a time. */
const LOOKS_AHEAD = 5;
/** From a wall. */
const SHOULDER = 0.3;

/** Metres per second, and per second for what falls. */
const RISE_SPEED = { step: 4, vault: 3.2, climb: 1.7 } as const;
const GRAVITY = 20;
/** Whoever falls deeper than this may lose their legs. */
const LEG_BREAKING_FALL = 4;

/** Whoever has not got this far for so long is taken away, to come back elsewhere. */
const STUCK_TICKS = TICKS_PER_SECOND * 9;
const STUCK_METRES = 0.8;

/** The share of its health that the legs of one can take before they are gone. */
const LEGS_SHARE = 0.4;
/** What takes this share of its health at once makes it stagger. */
const STAGGER_SHARE = 0.35;
/** Only this share of the common health at once stops a great one that charges. */
const STOPPING_SHARE = 1.5;
/** How long it takes one until it tries again what was spoiled. */
const SHAKEN_TICKS = TICKS_PER_SECOND * 4;
/** How often fire hurts, and which share of a push is left a tick later. */
const SCORCHES_EVERY = TICKS_PER_SECOND / 4;
const PUSH_LEFT = 0.88;
/** What is slower than this has come to a stop, in metres per second. */
const PUSH_OVER = 0.4;
/** A bullet with this much force goes through a helmet. */
const PIERCING_DAMAGE = 180;
/** Radians. */
const TURN_PER_TICK = 0.14;

/** Someone the dead are after. `noise` goes from 0 to 1, which is a shot. */
export type Prey = { id: number; feet: Position; yaw: number; noise: number };

/** One of them has struck somebody. */
export type Blow = { zombie: Zombie; preyId: number };

/** Fire has taken so much from one of them. */
export type Scorch = { zombie: Zombie; culpritId: number; damage: number };

/** What has happened in a tick. Those who are stuck come no further. */
export type HordeStep = { blows: Blow[]; deeds: Deed[]; stuck: Zombie[]; scorched: Scorch[] };

export type Strike = { part: BodyPart | null; damage: number };
export type StrikeResult = { isKill: boolean; isBlocked: boolean };

/** All of the dead that are up. They go where their ways lead, and strike whom they reach. */
export class Horde {
  readonly #world: VoxelWorld;
  readonly #grid: HordeGrid;
  readonly #ways: Ways;
  readonly #random: Random;
  readonly #zombies = new Map<number, Zombie>();
  #tick = 0;
  #lastId = -1;
  /** Where all of them want to go instead of to people, and until when. */
  #lure: { place: Position; until: number } | null = null;
  /** What an ordinary one can take in this push. */
  commonHealth = 100;
  constructor(world: VoxelWorld, grid: HordeGrid, ways: Ways, random: Random) {
    this.#world = world;
    this.#grid = grid;
    this.#ways = ways;
    this.#random = random;
  }

  get zombies(): Iterable<Zombie> {
    return this.#zombies.values();
  }

  get size(): number {
    return this.#zombies.size;
  }

  find(id: number): Zombie | undefined {
    return this.#zombies.get(id);
  }

  /** How many steps it is from a place to the nearest prey. */
  stepsFrom(node: number): number {
    return this.#ways.stepsFrom(node);
  }

  raise(body: Pick<Zombie, "kind" | "feet" | "yaw" | "hasHelmet">, commonHealth: number): Zombie {
    do {
      this.#lastId = (this.#lastId + 1) % 0x1_00;
    } while (this.#zombies.has(this.#lastId));
    const zombie = risen(this.#lastId, body, commonHealth, this.#random());
    this.#zombies.set(zombie.id, zombie);
    return zombie;
  }

  /** A howl makes all of them faster for a while that are near. */
  excite(place: Position, metres: number, ticks: number): void {
    for (const zombie of this.#zombies.values()) {
      if (distance(zombie.feet, place) < metres) {
        zombie.frenzyTicks = ticks;
      }
    }
  }

  /** For so many ticks they have ears for nothing but this. */
  lure(place: Position, ticks: number): void {
    this.#lure = { place, until: this.#tick + ticks };
  }

  /** Lets a weapon do to one of them what it does besides hurting. `push` is where to, one metre long. */
  afflict(
    zombie: Zombie,
    { burn, push = 0 }: WeaponEffect,
    {
      culpritId,
      commonHealth,
      towards,
    }: { culpritId: number; commonHealth: number; towards: readonly [number, number] },
  ): void {
    if (burn !== undefined) {
      const ticks = Math.max(zombie.burn.ticks, burn.seconds * TICKS_PER_SECOND);
      zombie.burn = { ticks, damage: (burn.share * commonHealth) / TICKS_PER_SECOND, culpritId };
    }
    if (push > 0 && !isHeavy(zombie)) {
      zombie.shove = [towards[0] * push, towards[1] * push];
    }
  }

  remove(id: number): void {
    this.#zombies.delete(id);
  }

  /** Works out all ways at once, so that somebody can be raised right after. */
  scout(prey: readonly Prey[]): void {
    this.#ways.scout(this.#goalsAt(prey));
  }

  /** Moves all of them by a tick. */
  step(prey: readonly Prey[]): HordeStep {
    this.#tick += 1;
    this.#ways.step(() => this.#goalsAt(prey));
    const hunters = this.#huntersOf(prey);
    const [blows, deeds, scorched]: [Blow[], Deed[], Scorch[]] = [[], [], []];
    for (const zombie of this.#zombies.values()) {
      zombie.actionTicks += 1;
      scorched.push(...this.#suffer(zombie));
      const quarry = this.#isLured(zombie) ? null : this.#quarryOf(zombie, prey, hunters);
      const turn = playTrick(zombie, this.#surroundingsOf(zombie, quarry, prey));
      deeds.push(...turn.deeds);
      zombie.cooldown = Math.max(0, zombie.cooldown - 1);
      if (!turn.isBusy) {
        blows.push(...this.#live(zombie, quarry, prey));
      }
    }
    this.#spread();
    this.#keepOff(prey);
    return {
      blows,
      deeds,
      scorched,
      stuck: Array.from(this.#zombies.values()).filter(({ stuckTicks }) => stuckTicks > STUCK_TICKS),
    };
  }

  /** How many of them are after each person. */
  #huntersOf(prey: readonly Prey[]): Map<number, number> {
    const hunters = new Map(prey.map(({ id }) => [id, 0]));
    for (const { quarryId } of this.#zombies.values()) {
      if (quarryId !== null) {
        hunters.set(quarryId, (hunters.get(quarryId) ?? 0) + 1);
      }
    }
    return hunters;
  }

  #quarryOf(zombie: Zombie, prey: readonly Prey[], hunters: Map<number, number>): Prey | null {
    // They choose one after the other, or all of them would change their minds at once.
    count(hunters, zombie.quarryId, -1);
    let [quarry, least]: [Prey | null, number] = [null, Number.POSITIVE_INFINITY];
    for (const one of prey) {
      const habit = one.id === zombie.quarryId ? APPEAL.sameAsBefore : 0;
      const crowd = (hunters.get(one.id) ?? 0) * APPEAL.perHunter;
      const metres = distance(zombie.feet, one.feet) + crowd - habit - one.noise * APPEAL.noise;
      if (metres < least) {
        [quarry, least] = [one, metres];
      }
    }
    zombie.quarryId = quarry?.id ?? null;
    count(hunters, zombie.quarryId, 1);
    return quarry;
  }

  /** Lets the time pass for what is wrong with one of them. */
  #suffer(zombie: Zombie): Scorch[] {
    zombie.frenzyTicks = Math.max(0, zombie.frenzyTicks - 1);
    const [byX, byZ] = zombie.shove;
    if (Math.hypot(byX, byZ) > PUSH_OVER) {
      const node = this.#grid.nodeAt(zombie.feet);
      if (node !== NOWHERE) {
        this.#shift(zombie, node, byX * TICK_SECONDS, byZ * TICK_SECONDS);
      }
      zombie.shove = [byX * PUSH_LEFT, byZ * PUSH_LEFT];
    }
    const { ticks, damage, culpritId } = zombie.burn;
    if (ticks === 0) {
      return [];
    }
    zombie.burn = { ...zombie.burn, ticks: ticks - 1 };
    return ticks % SCORCHES_EVERY === 0 ? [{ zombie, culpritId, damage: damage * SCORCHES_EVERY }] : [];
  }

  /** The large ones do not care. */
  #isLured(zombie: Zombie): boolean {
    return this.#lure !== null && this.#lure.until > this.#tick && !isHeavy(zombie);
  }

  /** Lets one of them be hit. */
  strike(zombie: Zombie, { part, damage }: Strike): StrikeResult {
    if (part === BodyPart.head && zombie.hasHelmet) {
      zombie.hasHelmet = false;
      if (damage < PIERCING_DAMAGE) {
        begin(zombie, ZombieAction.stagger);
        return { isKill: false, isBlocked: true };
      }
    }
    zombie.health -= damage;
    if (zombie.health <= 0) {
      this.#zombies.delete(zombie.id);
      return { isKill: true, isBlocked: false };
    }
    zombie.legDamage += part === BodyPart.leg ? damage : 0;
    if (zombie.legDamage > zombie.fullHealth * LEGS_SHARE && !isHeavy(zombie)) {
      zombie.hasLegs = false;
    }
    this.#shake(zombie, damage);
    return { isKill: false, isBlocked: false };
  }

  /** Lets a hit throw it off what it is about to do. */
  #shake(zombie: Zombie, damage: number): void {
    const { kind, action, fullHealth } = zombie;
    if (isHeavy(zombie)) {
      if (damage > this.commonHealth * STOPPING_SHARE && action === ZombieAction.charge) {
        begin(zombie, ZombieAction.stunned);
      }
      return;
    }
    // Hardly more than a scratch spoils a howl.
    const share = kind === ZombieKind.howler ? STAGGER_SHARE / 2 : STAGGER_SHARE;
    if (damage > fullHealth * share && action !== ZombieAction.rise) {
      begin(zombie, ZombieAction.stagger);
      zombie.cooldown = Math.max(zombie.cooldown, SHAKEN_TICKS);
    }
  }

  #surroundingsOf(zombie: Zombie, nearest: Prey | null, prey: readonly Prey[]): Surroundings {
    const eyes = raised(zombie.feet, 1.5 * sizeOf(zombie));
    return {
      prey,
      nearest: nearest === null ? null : { prey: nearest, metres: flatDistance(zombie.feet, nearest.feet) },
      sees: ({ feet }) => firstBlock(this.#world, eyes, raised(feet, 1.2)) === null,
      isSolidAt: ([x, y, z]) => {
        return this.#world.isSolidAt(
          Math.floor(x / BLOCK_METRES),
          Math.floor(y / BLOCK_METRES),
          Math.floor(z / BLOCK_METRES),
        );
      },
      face: (goal) => {
        this.#face(zombie, goal);
      },
      shift: (byX, byZ) => {
        const node = this.#grid.nodeAt(zombie.feet);
        if (node !== NOWHERE) {
          this.#shift(zombie, node, byX, byZ);
        }
      },
      settle: () => {
        this.#settle(zombie);
      },
    };
  }

  #goalsAt(prey: readonly Prey[]): { node: number; handicap: number }[] {
    if (this.#lure !== null && this.#lure.until > this.#tick) {
      return [{ node: this.#grid.nodeNear(this.#lure.place), handicap: 0 }];
    }
    return prey.map(({ feet }) => {
      const near = Array.from(this.#zombies.values()).filter((zombie) => distance(zombie.feet, feet) < CROWD.metres);
      return {
        node: this.#grid.nodeNear(feet),
        handicap: Math.min(CROWD.most, near.length * CROWD.handicap),
      };
    });
  }

  #live(zombie: Zombie, nearest: Prey | null, prey: readonly Prey[]): Blow[] {
    switch (zombie.action) {
      case ZombieAction.rise:
        this.#endAfter(zombie, ACTION_TICKS.rise);
        return [];
      case ZombieAction.stagger:
        this.#settle(zombie);
        this.#endAfter(zombie, ACTION_TICKS.stagger);
        return [];
      case ZombieAction.swipe:
        return this.#swipe(zombie, prey);
      case ZombieAction.walk:
      case ZombieAction.climb: {
        const victim = this.#victimOf(zombie, nearest, prey);
        if (victim === undefined) {
          this.#walk(zombie, nearest);
        } else {
          begin(zombie, ZombieAction.swipe);
          zombie.preyId = victim.id;
        }
        return [];
      }
      case ZombieAction.howl:
      case ZombieAction.stamp:
      case ZombieAction.charge:
      case ZombieAction.stunned:
        return [];
    }
  }

  #endAfter(zombie: Zombie, ticks: number): void {
    if (zombie.actionTicks >= ticks) {
      begin(zombie, ZombieAction.walk);
    }
  }

  #swipe(zombie: Zombie, prey: readonly Prey[]): Blow[] {
    const victim = prey.find(({ id }) => id === zombie.preyId);
    if (victim !== undefined) {
      this.#face(zombie, victim.feet);
    }
    this.#settle(zombie);
    this.#endAfter(zombie, ACTION_TICKS.swipe);
    const isDue = zombie.actionTicks === ACTION_TICKS.windUp && zombie.action === ZombieAction.swipe;
    const isHit = isDue && victim !== undefined && this.#isInReach(zombie, victim, SWIPE.reaches);
    return isHit ? [{ zombie, preyId: victim.id }] : [];
  }

  /** The way leads to whoever is easiest to get at, who need not be the one that it has chosen. */
  #victimOf(zombie: Zombie, quarry: Prey | null, prey: readonly Prey[]): Prey | undefined {
    const others = prey.filter((one) => one !== quarry);
    return quarry === null ? undefined : [quarry, ...others].find((one) => this.#canStrike(zombie, one));
  }

  #canStrike(zombie: Zombie, victim: Prey): boolean {
    if (zombie.action === ZombieAction.climb || !this.#isInReach(zombie, victim, SWIPE.from)) {
      return false;
    }
    const others = Array.from(this.#zombies.values()).filter(
      ({ action, preyId }) => action === ZombieAction.swipe && preyId === victim.id,
    );
    return others.length < MOST_ATTACKERS;
  }

  #isInReach(zombie: Zombie, victim: Prey, metres: number): boolean {
    const { feet, hasLegs } = zombie;
    const [away, above] = [flatDistance(feet, victim.feet), Math.abs(feet[1] - victim.feet[1])];
    const chest = hasLegs ? 1.1 : 0.4;
    return (
      away < metres * sizeOf(zombie) &&
      above < SWIPE.height &&
      firstBlock(this.#world, raised(feet, chest), raised(victim.feet, 0.9)) === null
    );
  }

  #walk(zombie: Zombie, nearest: Prey | null): void {
    const { feet } = zombie;
    const node = this.#grid.nodeAt(feet);
    const straight = nearest === null ? null : this.#straightTo(zombie, node, nearest);
    const isChasing = nearest !== null && straight !== null;
    zombie.isLunging = isChasing && flatDistance(feet, nearest.feet) < LUNGE_METRES;
    const isFalling =
      node !== NOWHERE && zombie.action === ZombieAction.walk && feet[1] - this.#grid.heightOf(node) > STEP_METRES;
    if (isFalling) {
      // Away from the edge, or it would go back to where it fell from.
      this.#approach(zombie, node, this.#grid.placeOf(node), 0);
    } else if (isChasing) {
      zombie.next = NOWHERE;
      this.#approach(zombie, node, straight, straight === nearest.feet ? CHASE.to : 0);
    } else {
      this.#follow(zombie, node);
    }
    this.#settle(zombie);
    const hasGotOn = isChasing || this.#isLured(zombie) || distance(zombie.feet, zombie.gotTo) > STUCK_METRES;
    zombie.stuckTicks = hasGotOn ? 0 : zombie.stuckTicks + 1;
    zombie.gotTo = hasGotOn ? zombie.feet : zombie.gotTo;
  }

  /** Where to walk without climbing to get at somebody who is near, or null. */
  #straightTo({ feet, action, lane }: Zombie, node: number, { feet: goal }: Prey): Position | null {
    const metres = flatDistance(feet, goal);
    const isNear = metres < CHASE.from && Math.abs(feet[1] - goal[1]) < CHASE.height;
    if (!isNear || action !== ZombieAction.walk || node === NOWHERE) {
      return null;
    }
    const aside = lane * Math.min(FAN.most, Math.max(0, metres - FAN.until) * FAN.perMetre);
    const [x, z] = [(goal[0] - feet[0]) / metres, (goal[2] - feet[2]) / metres];
    const beside: Position = [goal[0] - z * aside, goal[1], goal[2] + x * aside];
    if (aside !== 0 && this.#grid.walkedTo(node, feet, beside) !== NOWHERE) {
      return beside;
    }
    return this.#grid.walkedTo(node, feet, goal) === NOWHERE ? null : goal;
  }

  /** Goes on along the way to the nearest prey. */
  #follow(zombie: Zombie, node: number): void {
    const isClimbing = zombie.action === ZombieAction.climb && zombie.next !== node;
    if (!(isClimbing && this.#grid.isFloor(zombie.next)) || zombie.stuckTicks > TICKS_PER_SECOND) {
      begin(zombie, ZombieAction.walk);
      zombie.next = this.#ways.nextFrom(node, zombie);
    }
    const { next } = zombie;
    if (next === NOWHERE || node === NOWHERE) {
      return;
    }
    const rise = this.#grid.heightOf(next) - zombie.feet[1];
    // One that has slid down a little has less to climb, but still cannot walk there.
    const isTooHigh = Math.max(rise, this.#grid.heightOf(next) - this.#grid.heightOf(node)) > STEP_METRES;
    if (isTooHigh && zombie.action !== ZombieAction.climb) {
      begin(zombie, ZombieAction.climb);
    }
    if (rise > 0 && zombie.action === ZombieAction.climb) {
      const speed = rise > 2 || zombie.actionTicks > TICKS_PER_SECOND ? RISE_SPEED.climb : RISE_SPEED.vault;
      const [x, y, z] = zombie.feet;
      zombie.feet = [x, y + Math.min(rise, speed * TICK_SECONDS), z];
      zombie.fellFrom = zombie.feet[1];
    }
    this.#approach(zombie, node, this.#aheadOf(zombie, node, next), 0);
  }

  /** Looks past the next node where the ground allows it, so that nobody walks in squares. */
  #aheadOf(zombie: Zombie, node: number, next: number): Position {
    let goal = next;
    for (let steps = 0; steps < LOOKS_AHEAD; steps += 1) {
      const further = this.#ways.nextFrom(goal, zombie);
      const place = further === NOWHERE ? null : this.#grid.placeOf(further);
      // What lies on another floor may still be straight ahead.
      if (place === null || this.#grid.walkedTo(node, this.#grid.placeOf(node), place) !== further) {
        break;
      }
      goal = further;
    }
    return this.#grid.placeOf(goal);
  }

  #approach(zombie: Zombie, node: number, goal: Position, distanceLeft: number): void {
    const [wayX, wayZ] = [goal[0] - zombie.feet[0], goal[2] - zombie.feet[2]];
    const metres = Math.hypot(wayX, wayZ);
    this.#face(zombie, goal);
    if (metres > distanceLeft) {
      const share = Math.min(1, (speedOf(zombie) * paceAt(this.#world, zombie.feet) * TICK_SECONDS) / metres);
      this.#shift(zombie, node, wayX * share, wayZ * share);
    }
  }

  #face(zombie: Zombie, goal: Position): void {
    const [wayX, wayZ] = [goal[0] - zombie.feet[0], goal[2] - zombie.feet[2]];
    if (Math.hypot(wayX, wayZ) > 0.05) {
      const wanted = Math.atan2(-wayX, -wayZ);
      const turn = Math.atan2(Math.sin(wanted - zombie.yaw), Math.cos(wanted - zombie.yaw));
      zombie.yaw += Math.max(-TURN_PER_TICK, Math.min(TURN_PER_TICK, turn));
    }
  }

  /** Moves one of them sideways as far as the ground lets it, along walls if need be. */
  #shift(zombie: Zombie, node: number, byX: number, byZ: number): void {
    const [x, y, z] = zombie.feet;
    const isFree = (toX: number, toZ: number): boolean => this.#canEnter(zombie, node, toX, toZ);
    const freeX = byX === 0 || isFree(x + byX + Math.sign(byX) * SHOULDER, z) ? x + byX : x;
    const freeZ = byZ === 0 || isFree(freeX, z + byZ + Math.sign(byZ) * SHOULDER) ? z + byZ : z;
    if (isFree(freeX, freeZ)) {
      zombie.feet = [freeX, y, freeZ];
    }
  }

  #canEnter({ next, feet }: Zombie, node: number, x: number, z: number): boolean {
    if (this.#grid.stepTo(node, x, z) !== NOWHERE) {
      return true;
    }
    // Over the edge of what it has climbed, or down from where it stands.
    const there = next === NOWHERE ? NOWHERE : this.#grid.nodeAt([x, feet[1], z]);
    return there !== NOWHERE && there === next && feet[1] >= this.#grid.heightOf(next) - 0.1;
  }

  /** Lets it sink to the ground, or step up onto it. */
  #settle(zombie: Zombie): void {
    const [x, y, z] = zombie.feet;
    const node = this.#grid.nodeAt(zombie.feet);
    if (node === NOWHERE || zombie.action === ZombieAction.climb) {
      zombie.fall = 0;
      return;
    }
    const floor = this.#grid.heightOf(node);
    if (y <= floor) {
      zombie.feet = [x, Math.min(floor, y + RISE_SPEED.step * TICK_SECONDS), z];
      this.#land(zombie);
      return;
    }
    zombie.fall += GRAVITY * TICK_SECONDS;
    zombie.feet = [x, Math.max(floor, y - zombie.fall * TICK_SECONDS), z];
  }

  #land(zombie: Zombie): void {
    if (zombie.fellFrom - zombie.feet[1] > LEG_BREAKING_FALL && this.#random() < 0.5) {
      zombie.hasLegs = false;
    }
    zombie.fall = 0;
    zombie.fellFrom = zombie.feet[1];
  }

  #keepOff(prey: readonly Prey[]): void {
    for (const { feet } of prey) {
      for (const zombie of this.#zombies.values()) {
        const [wayX, wayZ] = [zombie.feet[0] - feet[0], zombie.feet[2] - feet[2]];
        const metres = Math.hypot(wayX, wayZ);
        const room = FACE_METRES * sizeOf(zombie);
        const isInTheWay = metres > 0.01 && metres < room && Math.abs(zombie.feet[1] - feet[1]) < 1.5;
        const node = isInTheWay ? this.#grid.nodeAt(zombie.feet) : NOWHERE;
        if (node !== NOWHERE && zombie.action !== ZombieAction.climb) {
          const push = (room - metres) * 0.3;
          this.#shift(zombie, node, (wayX / metres) * push, (wayZ / metres) * push);
        }
      }
    }
  }

  /** Pushes those apart that stand in each other. */
  #spread(): void {
    const all = Array.from(this.#zombies.values());
    for (const [index, one] of all.entries()) {
      for (let other = index + 1; other < all.length; other += 1) {
        const neighbour = all[other];
        if (neighbour !== undefined) {
          this.#part(one, neighbour);
        }
      }
    }
  }

  #part(one: Zombie, other: Zombie): void {
    const [wayX, wayZ] = [other.feet[0] - one.feet[0], other.feet[2] - one.feet[2]];
    const isLoose = isOnItsWay(one) && isOnItsWay(other);
    const room = isLoose ? LOOSE.metres : ELBOW_ROOM;
    const isApart = Math.abs(wayX) > room || Math.abs(wayZ) > room || Math.abs(one.feet[1] - other.feet[1]) > 1;
    const metres = isApart ? room : Math.hypot(wayX, wayZ);
    if (metres >= room) {
      return;
    }
    // Two in the very same place go apart by their numbers.
    const [x, z] = metres < 0.01 ? [Math.cos(one.id), Math.sin(one.id)] : [wayX / metres, wayZ / metres];
    const push = Math.max(0, ELBOW_ROOM - metres) * 0.25 + (isLoose ? (room - metres) * LOOSE.share : 0);
    for (const [zombie, side] of [
      [one, -1],
      [other, 1],
    ] as const) {
      const node = this.#grid.nodeAt(zombie.feet);
      if (node !== NOWHERE && zombie.action !== ZombieAction.climb) {
        this.#shift(zombie, node, x * push * side, z * push * side);
      }
    }
  }
}

/** Nothing throws it back or holds it up for long. */
function isHeavy({ kind }: Zombie): boolean {
  return ZOMBIE_TRAITS[kind].isHeavy;
}

/** Whether it walks and has nobody in front of it yet. */
function isOnItsWay({ action, isLunging }: Zombie): boolean {
  return action === ZombieAction.walk && !isLunging;
}

function raised([x, y, z]: Position, metres: number): Position {
  return [x, y + metres, z];
}

function flatDistance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[2] - other[2]);
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}

function count(hunters: Map<number, number>, quarryId: number | null, by: number): void {
  const before = quarryId === null ? undefined : hunters.get(quarryId);
  if (quarryId !== null && before !== undefined) {
    hunters.set(quarryId, before + by);
  }
}
