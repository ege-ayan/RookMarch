import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Random } from "../bots/aim.ts";
import { Flow } from "./flow.ts";
import { type HordeGrid, NOWHERE } from "./horde-grid.ts";
import { ACTION_TICKS, begin, risen, speedOf, type Zombie } from "./zombie.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** The ways are worked out anew this often, and so many nodes of them in a tick. */
const FLOW = { everyTicks: TICKS_PER_SECOND / 4, nodesPerTick: 4000 } as const;
/** For each of the dead that is near someone, they look this much further away, in steps, so that others go elsewhere. */
const CROWD = { metres: 6, handicap: 1, most: 14 } as const;

/** Metres. */
const SWIPE = { from: 1.4, reaches: 1.8, height: 1.5 } as const;
/** No more of them strike at the same person at a time. */
const MOST_ATTACKERS = 3;
/** This near they walk straight at someone, but no nearer than the second one. */
const CHASE = { from: 5, to: 1.1, height: 1.2 } as const;
/** The others push nobody nearer to a person than this, or their eyes would be inside of it. */
const FACE_METRES = 0.95;

/** Two of them do not stand nearer to each other than this, in metres. */
const ELBOW_ROOM = 0.62;
/** What is higher than this has to be climbed. */
const STEP_METRES = 0.6;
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
/** A bullet with this much force goes through a helmet. */
const PIERCING_DAMAGE = 180;
/** Radians. */
const TURN_PER_TICK = 0.14;

/** Someone the dead are after. */
export type Prey = { id: number; feet: Position };

/** One of them has struck somebody. */
export type Blow = { zombie: Zombie; preyId: number };

export type Strike = { part: BodyPart | null; damage: number };
export type StrikeResult = { isKill: boolean; isBlocked: boolean };

/** All of the dead that are up. They go where their ways lead, and strike whom they reach. */
export class Horde {
  readonly #world: VoxelWorld;
  readonly #grid: HordeGrid;
  readonly #flow: Flow;
  readonly #random: Random;
  readonly #zombies = new Map<number, Zombie>();
  #tick = 0;
  #lastId = -1;

  constructor(world: VoxelWorld, grid: HordeGrid, random: Random) {
    this.#world = world;
    this.#grid = grid;
    this.#flow = new Flow(grid);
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
    return this.#flow.distanceOf(node);
  }

  raise(body: Pick<Zombie, "kind" | "feet" | "yaw" | "hasHelmet">, commonHealth: number): void {
    do {
      this.#lastId = (this.#lastId + 1) % 0x1_00;
    } while (this.#zombies.has(this.#lastId));
    this.#zombies.set(this.#lastId, risen(this.#lastId, body, commonHealth, this.#random()));
  }

  remove(id: number): void {
    this.#zombies.delete(id);
  }

  clear(): void {
    this.#zombies.clear();
  }

  /** Works out all ways at once, so that somebody can be raised right after. */
  scout(prey: readonly Prey[]): void {
    this.#flow.begin(this.#goalsAt(prey));
    this.#flow.advance(Number.POSITIVE_INFINITY);
  }

  /** Moves all of them by a tick. Returns the blows that land, and who is stuck. */
  step(prey: readonly Prey[]): { blows: Blow[]; stuck: Zombie[] } {
    this.#tick += 1;
    if (this.#flow.isIdle && this.#tick % FLOW.everyTicks === 0) {
      this.#flow.begin(this.#goalsAt(prey));
    }
    if (!this.#flow.isIdle) {
      this.#flow.advance(FLOW.nodesPerTick);
    }
    const blows: Blow[] = [];
    for (const zombie of this.#zombies.values()) {
      blows.push(...this.#live(zombie, prey));
    }
    this.#spread();
    this.#keepOff(prey);
    return { blows, stuck: Array.from(this.#zombies.values()).filter(({ stuckTicks }) => stuckTicks > STUCK_TICKS) };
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
    if (zombie.legDamage > zombie.fullHealth * LEGS_SHARE) {
      zombie.hasLegs = false;
    }
    if (damage > zombie.fullHealth * STAGGER_SHARE && zombie.action !== ZombieAction.rise) {
      begin(zombie, ZombieAction.stagger);
    }
    return { isKill: false, isBlocked: false };
  }

  #goalsAt(prey: readonly Prey[]): { node: number; handicap: number }[] {
    return prey.map(({ feet }) => {
      const near = Array.from(this.#zombies.values()).filter((zombie) => distance(zombie.feet, feet) < CROWD.metres);
      return {
        node: this.#grid.nodeNear(feet),
        handicap: Math.min(CROWD.most, near.length * CROWD.handicap),
      };
    });
  }

  #live(zombie: Zombie, prey: readonly Prey[]): Blow[] {
    zombie.actionTicks += 1;
    const nearest = nearestTo(zombie.feet, prey);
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
      case ZombieAction.climb:
        if (nearest !== null && this.#canStrike(zombie, nearest)) {
          begin(zombie, ZombieAction.swipe);
          zombie.preyId = nearest.id;
        } else {
          this.#walk(zombie, nearest);
        }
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

  #canStrike(zombie: Zombie, victim: Prey): boolean {
    if (zombie.action === ZombieAction.climb || !this.#isInReach(zombie, victim, SWIPE.from)) {
      return false;
    }
    const others = Array.from(this.#zombies.values()).filter(
      ({ action, preyId }) => action === ZombieAction.swipe && preyId === victim.id,
    );
    return others.length < MOST_ATTACKERS;
  }

  #isInReach({ feet, hasLegs }: Zombie, victim: Prey, metres: number): boolean {
    const [away, above] = [flatDistance(feet, victim.feet), Math.abs(feet[1] - victim.feet[1])];
    const chest = hasLegs ? 1.1 : 0.4;
    return (
      away < metres &&
      above < SWIPE.height &&
      firstBlock(this.#world, raised(feet, chest), raised(victim.feet, 0.9)) === null
    );
  }

  #walk(zombie: Zombie, nearest: Prey | null): void {
    const { feet } = zombie;
    const node = this.#grid.nodeAt(feet);
    const isChasing =
      nearest !== null &&
      zombie.action === ZombieAction.walk &&
      flatDistance(feet, nearest.feet) < CHASE.from &&
      Math.abs(feet[1] - nearest.feet[1]) < CHASE.height &&
      node !== NOWHERE &&
      this.#grid.walkedTo(node, feet, nearest.feet) !== NOWHERE;
    const isFalling =
      node !== NOWHERE && zombie.action === ZombieAction.walk && feet[1] - this.#grid.heightOf(node) > STEP_METRES;
    if (isFalling) {
      // Away from the edge, or it would go back to where it fell from.
      this.#approach(zombie, node, this.#grid.placeOf(node), 0);
    } else if (isChasing) {
      zombie.next = NOWHERE;
      this.#approach(zombie, node, nearest.feet, CHASE.to);
    } else {
      this.#follow(zombie, node);
    }
    this.#settle(zombie);
    const hasGotOn = isChasing || distance(zombie.feet, zombie.gotTo) > STUCK_METRES;
    zombie.stuckTicks = hasGotOn ? 0 : zombie.stuckTicks + 1;
    zombie.gotTo = hasGotOn ? zombie.feet : zombie.gotTo;
  }

  /** Goes on along the way to the nearest prey. */
  #follow(zombie: Zombie, node: number): void {
    const isClimbing = zombie.action === ZombieAction.climb && zombie.next !== node;
    if (!(isClimbing && this.#grid.isFloor(zombie.next)) || zombie.stuckTicks > TICKS_PER_SECOND) {
      begin(zombie, ZombieAction.walk);
      zombie.next = this.#flow.nextFrom(node);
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
    this.#approach(zombie, node, this.#aheadOf(node, next), 0);
  }

  /** Looks past the next node where the ground allows it, so that nobody walks in squares. */
  #aheadOf(node: number, next: number): Position {
    let goal = next;
    for (let steps = 0; steps < 3; steps += 1) {
      const further = this.#flow.nextFrom(goal);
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
      const share = Math.min(1, (speedOf(zombie) * TICK_SECONDS) / metres);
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
        const isInTheWay = metres > 0.01 && metres < FACE_METRES && Math.abs(zombie.feet[1] - feet[1]) < 1.5;
        const node = isInTheWay ? this.#grid.nodeAt(zombie.feet) : NOWHERE;
        if (node !== NOWHERE && zombie.action !== ZombieAction.climb) {
          const push = (FACE_METRES - metres) * 0.3;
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
    const isApart =
      Math.abs(wayX) > ELBOW_ROOM || Math.abs(wayZ) > ELBOW_ROOM || Math.abs(one.feet[1] - other.feet[1]) > 1;
    const metres = isApart ? ELBOW_ROOM : Math.hypot(wayX, wayZ);
    if (metres >= ELBOW_ROOM) {
      return;
    }
    // Two in the very same place go apart by their numbers.
    const [x, z] = metres < 0.01 ? [Math.cos(one.id), Math.sin(one.id)] : [wayX / metres, wayZ / metres];
    const push = (ELBOW_ROOM - metres) * 0.25;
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

function nearestTo(feet: Position, prey: readonly Prey[]): Prey | null {
  let [nearest, least]: [Prey | null, number] = [null, Number.POSITIVE_INFINITY];
  for (const one of prey) {
    const metres = distance(feet, one.feet);
    if (metres < least) {
      [nearest, least] = [one, metres];
    }
  }
  return nearest;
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
