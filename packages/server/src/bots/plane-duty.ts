import { GRAVITY } from "@rookmarch/shared/combat/bullet";
import { surfaceAt } from "@rookmarch/shared/maps/landscape";
import { directionOf, lookAlong, shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import { bombStrike } from "@rookmarch/shared/vehicles/bombing";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { turnRate } from "@rookmarch/shared/vehicles/turn-rate";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { Aim, type Hand, type Look, lookToHit, type Random } from "./aim.ts";
import { nearest, type Prey, peopleAsPrey, planesAsPrey, tanksAsPrey } from "./prey.ts";
import { isInSight, metresBetween, type Scene } from "./scene.ts";

/** An aircraft weighs more than a rifle, so that a hand on its stick does not drift as far. */
const STEADINESS = 0.3;
/** Every so many ticks a pilot looks for something to attack. */
const LOOK_TICKS = 15;

/** With bombs aboard a pilot has something else to do, and turns only on aircraft this near, in metres. */
const LADEN_HUNTS = 90;
/** How far each kind goes after others, in metres, and how it comes down on what is on the ground. */
type Habits = {
  hunts: number;
  /** How high it is when it begins a run, and how far away at least and at most. */
  run: { height: number; least: number; most: number };
};
const HABITS: Readonly<Record<PlaneKind, Habits>> = {
  [PlaneKind.fighter]: { hunts: 320, run: { height: 62, least: 120, most: 250 } },
  [PlaneKind.interceptor]: { hunts: 600, run: { height: 62, least: 120, most: 250 } },
  [PlaneKind.diveBomber]: { hunts: 110, run: { height: 95, least: 75, most: 190 } },
};
const GROUND_SIGHT = 330;
const PATROL_METRES = 88;

/** Guns fire from this far on, in metres, and within so many metres of the target. */
const GUNS = { metres: 270, missGround: 3.2, missPlane: 5 } as const;
/** A bomb is let go when it would strike this near to its target. */
const BOMB_METRES = 5.5;
/** A run at the ground ends this near to the target, and nobody follows another aircraft more closely. */
const NEAREST = { ground: 55, plane: 38 } as const;
/** Pilots get out of the way of whoever would pass them this near within so many seconds. */
const MEETING = { metres: 19, seconds: 1.8 } as const;
const ASIDE = { turn: 1.2, up: 0.4, down: -0.2 } as const;
/** Over the battle they weave, so that nobody on the ground can tell where they will be: how far, and how quickly. */
const WEAVE = { radians: 0.55, ticks: 38 } as const;
/** So long a pilot flies on after a run before they come round again. */
const LEAVING_TICKS = TICKS_PER_SECOND * 3.5;

/** A pilot pulls up as soon as they could come nearer to the ground than this, in metres. */
const CLEARANCE = 11;
/** How far ahead they look for that, in seconds, how closely in metres, and to the sides in metres. */
const OUTLOOK = { seconds: 2.4, step: 7, aside: 6 } as const;
/** It takes them so long to begin with it. */
const DELAY_SECONDS = 0.5;
const CLIMB = { pulling: 0.75, away: 0.35, most: 0.4, least: -0.35, perMetre: 0.016 } as const;

/** They go home with less fuel than for so many seconds beyond the way there, or less than this share of their health. */
const RESERVE_SECONDS = 14;
const SHAKEN_SHARE = 0.42;
/** At home they stay until this share is mended and filled up, and fly this far above the ground. */
const FIT_SHARE = 0.85;
const SERVICE_METRES = 24;

/** An aircraft in the air as its own pilot knows it. */
export type Flight = {
  state: PlaneState;
  /** The middle of the airfield where it is served. */
  home: Position;
};

type Keys = Partial<Pick<PlayerInput, "forward" | "fire" | "jump" | "use">>;
type Pilot = { id: number; team: Team };

/** A bot at the stick of an aircraft. */
export class PlaneDuty {
  readonly #aim: Aim;
  readonly #reactionTicks: number;
  readonly #random: Random;
  #prey: (Prey & { since: number }) | null = null;
  /** Which of the hotspots it flies over. */
  #beat: number | null = null;
  #isDiving = false;
  #isGoingHome = false;
  #leavesUntil = 0;

  constructor(look: Look, { hand, reactionTicks }: { hand: Hand; reactionTicks: number }, random: Random) {
    this.#aim = new Aim(look, { ...hand, unsteadiness: hand.unsteadiness * STEADINESS }, random);
    this.#reactionTicks = reactionTicks;
    this.#random = random;
  }

  get look(): Look {
    return this.#aim.look;
  }

  /** What the pilot does in this tick. */
  serve(scene: Scene, pilot: Pilot, plane: PlanePose, flight: Flight): Keys {
    if (plane.health === 0) {
      return { use: scene.tick % 10 === 0 };
    }
    const { state } = flight;
    this.#watch(scene, pilot, state);
    if (isNearGround(scene.world, state)) {
      return this.#pullUp(scene, state);
    }
    const other = tooNear(scene, plane, state.speed);
    if (other !== null) {
      return this.#turnAside(state, other);
    }
    this.#considerHome(plane, flight);
    if (this.#isGoingHome) {
      return this.#goHome(flight);
    }
    if (scene.tick < this.#leavesUntil) {
      return this.#steer({ yaw: state.yaw + weave(scene.tick), pitch: CLIMB.away }, 1);
    }
    if (this.#prey === null) {
      return this.#patrol(scene, state);
    }
    return this.#prey.isPlane ? this.#chase(scene, state, this.#prey) : this.#raid(scene, state, this.#prey);
  }

  /** Keeps an eye on what it attacks, and looks for something now and then. */
  #watch(scene: Scene, { id, team }: Pilot, state: PlaneState): void {
    const planes = planesAsPrey(scene, team);
    const known = this.#prey;
    if (known !== null) {
      const others = known.isTank ? tanksAsPrey(scene, team) : peopleAsPrey(scene, team);
      const found = (known.isPlane ? planes : others).find((prey) => prey.id === known.id);
      this.#prey = found === undefined ? null : { ...found, since: known.since };
    }
    if ((scene.tick + id) % LOOK_TICKS !== 0 || this.#isDiving) {
      return;
    }
    const hunts = state.bombs.rounds > 0 ? LADEN_HUNTS : HABITS[state.kind].hunts;
    const isKnown = this.#prey !== null;
    const raider = nearest(scene, state.place, hunts, planes).find(({ place }) => isInSight(scene, state.place, place));
    const better = raider ?? (isKnown ? undefined : this.#findOnGround(scene, team, state));
    if (better !== undefined && better.id !== this.#prey?.id) {
      this.#prey = { ...better, since: scene.tick };
    }
  }

  /** Tanks are for those who still have bombs. */
  #findOnGround(scene: Scene, team: Team, state: PlaneState): Prey | undefined {
    const tanks = state.bombs.rounds > 0 ? nearest(scene, state.place, GROUND_SIGHT, tanksAsPrey(scene, team)) : [];
    const people = nearest(scene, state.place, GROUND_SIGHT, peopleAsPrey(scene, team));
    return [...tanks, ...people].find(({ place }) => isInSight(scene, state.place, place));
  }

  #steer(look: Look, forward: number, practice = TICKS_PER_SECOND): Keys {
    this.#aim.turnTo(look, practice);
    return { forward };
  }

  /** Nothing keeps an aircraft from the ground but its pilot. */
  #pullUp(scene: Scene, state: PlaneState): Keys {
    const jump = this.#isDiving && this.#prey !== null && this.#wouldHit(scene, state, this.#prey);
    if (this.#isDiving) {
      this.#leave(scene.tick);
    }
    return { ...this.#steer({ yaw: state.yaw, pitch: CLIMB.pulling }, 1), jump };
  }

  #turnAside({ place, yaw, pitch }: PlaneState, other: PlanePose): Keys {
    const isMeeting = Math.abs(shortestTurn(yaw, other.yaw)) > Math.PI / 2;
    const isOnLeft = shortestTurn(yaw, towards(place, other.place).yaw) > 0;
    // Everyone to their own right when they meet, and away from whoever flies beside them.
    const side = isMeeting || isOnLeft ? -1 : 1;
    const rise = place[1] > other.place[1] ? ASIDE.up : ASIDE.down;
    return this.#steer({ yaw: yaw + side * ASIDE.turn, pitch: Math.max(-ASIDE.turn, pitch + rise) }, 1);
  }

  #leave(tick: number): void {
    this.#isDiving = false;
    this.#prey = null;
    this.#leavesUntil = tick + LEAVING_TICKS;
  }

  #considerHome({ health }: PlanePose, { state, home }: Flight): void {
    const traits = planeTraits(state);
    const [fuel, shape] = [state.fuel / traits.flightTicks, health / traits.health];
    if (this.#isGoingHome) {
      this.#isGoingHome = fuel < FIT_SHARE || shape < FIT_SHARE;
      return;
    }
    const secondsHome = metresBetween(state.place, home) / traits.speed.cruise;
    const isShort = state.fuel < (secondsHome + RESERVE_SECONDS) * TICKS_PER_SECOND;
    if (isShort || (shape < SHAKEN_SHARE && !this.#isDiving)) {
      this.#isGoingHome = true;
      this.#isDiving = false;
      this.#prey = null;
    }
  }

  /** Low over the airfield, again and again, until it is whole and full. */
  #goHome({ state, home: [x, y, z] }: Flight): Keys {
    const isThere = metresBetween(state.place, [x, y, z]) < OUTLOOK.seconds * state.speed;
    return this.#steer(towards(state.place, [x, y + SERVICE_METRES, z]), isThere ? -1 : 0);
  }

  #patrol({ hotspots, world, tick }: Scene, state: PlaneState): Keys {
    this.#beat ??= Math.floor(this.#random() * hotspots.length);
    const [x, z] = hotspots[this.#beat] ?? [0, 0];
    if (Math.hypot(state.place[0] - x, state.place[2] - z) < state.speed) {
      this.#beat = null;
    }
    const { yaw, pitch } = atHeight(world, state, [x, 0, z], PATROL_METRES);
    return this.#steer({ yaw: yaw + weave(tick), pitch }, 0);
  }

  /** Turns behind another aircraft and fires ahead of it. */
  #chase({ tick }: Scene, state: PlaneState, prey: Prey & { since: number }): Keys {
    const { guns } = planeTraits(state);
    const metres = metresBetween(state.place, prey.place);
    const wanted = lookToHit(guns, state.place, prey.place, prey.velocity);
    const practice = tick - prey.since;
    this.#aim.turnTo(wanted, practice);
    const isOnTarget = missOf(state, wanted) * metres < GUNS.missPlane && metres < GUNS.metres;
    // Whoever is slower turns tighter, and does not shoot past.
    const forward = metres > NEAREST.plane * 3 ? 1 : -1;
    return { forward, fire: isOnTarget && practice > this.#reactionTicks };
  }

  /** Comes down on something on the ground with guns and bombs, and climbs away. */
  #raid(scene: Scene, state: PlaneState, prey: Prey & { since: number }): Keys {
    const { run } = HABITS[state.kind];
    const [x, , z] = prey.place;
    const flat = Math.hypot(state.place[0] - x, state.place[2] - z);
    if (this.#isDiving) {
      return this.#dive(scene, state, prey);
    }
    if (flat < run.least) {
      // Too late for this time. It comes round again from further away.
      return this.#steer({ yaw: state.yaw, pitch: pitchTo(state, prey.place[1] + run.height) }, 1);
    }
    const look = { yaw: towards(state.place, prey.place).yaw, pitch: pitchTo(state, prey.place[1] + run.height) };
    const isHigh = state.place[1] - prey.place[1] > run.height * 0.75;
    this.#isDiving = isHigh && flat < run.most && Math.abs(shortestTurn(state.yaw, look.yaw)) < 0.2;
    return this.#steer(look, 0);
  }

  #dive(scene: Scene, state: PlaneState, prey: Prey & { since: number }): Keys {
    const metres = metresBetween(state.place, prey.place);
    const isBombing = state.bombs.rounds > 0;
    const wanted = isBombing
      ? lookToBomb(state, prey)
      : lookToHit(planeTraits(state).guns, state.place, prey.place, prey.velocity);
    const practice = scene.tick - prey.since;
    this.#aim.turnTo(wanted, practice);
    const miss = missOf(state, wanted);
    const jump = this.#wouldHit(scene, state, prey);
    if (metres < NEAREST.ground || miss > 1 || jump) {
      this.#leave(scene.tick);
    }
    const isOnTarget = !isBombing && miss * metres < GUNS.missGround && metres < GUNS.metres;
    // The slower it is, the longer it has to aim.
    return { forward: -1, fire: isOnTarget && practice > this.#reactionTicks, jump };
  }

  /** Whether a bomb would strike its target now. Each takes a press of its own. */
  #wouldHit(scene: Scene, state: PlaneState, { place, velocity }: Prey): boolean {
    if (state.bombs.rounds === 0 || scene.tick % 3 !== 0) {
      return false;
    }
    const strike = bombStrike(scene.world, state);
    if (strike === null) {
      return false;
    }
    const seconds = metresBetween(state.place, strike) / state.speed;
    const [x, z] = [place[0] + velocity[0] * seconds, place[2] + velocity[2] * seconds];
    return Math.hypot(strike[0] - x, strike[2] - z) < BOMB_METRES;
  }
}

/** Radians between where an aircraft points and where it should. */
function missOf({ yaw, pitch }: PlaneState, wanted: Look): number {
  return Math.hypot(shortestTurn(yaw, wanted.yaw), pitch - wanted.pitch);
}

function towards(from: Position, to: Position): Look {
  return lookAlong([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
}

/** Where to point so that a bomb falls onto something, which it does in a bow under the way that the aircraft flies. */
function lookToBomb(state: PlaneState, { place: [x, y, z], velocity }: Prey): Look {
  const seconds = metresBetween(state.place, [x, y, z]) / state.speed;
  const drop = (GRAVITY * seconds ** 2) / 2;
  return towards(state.place, [x + velocity[0] * seconds, y + drop, z + velocity[2] * seconds]);
}

function weave(tick: number): number {
  return Math.sin(tick / WEAVE.ticks) * WEAVE.radians;
}

/** How steeply to fly to get to a height without passing it. */
function pitchTo({ place }: PlaneState, height: number): number {
  return Math.min(CLIMB.most, Math.max(CLIMB.least, (height - place[1]) * CLIMB.perMetre));
}

function atHeight(world: VoxelWorld, state: PlaneState, to: Position, metres: number): Look {
  const ground = surfaceAt(world, state.place[0], state.place[2]);
  return { yaw: towards(state.place, to).yaw, pitch: pitchTo(state, ground + metres) };
}

/** Whether it is time to pull up, with what lies ahead and all that an aircraft still sinks while it does. */
function isNearGround(world: VoxelWorld, state: PlaneState): boolean {
  const { place, pitch, speed } = state;
  const radius = speed / (turnRate(speed) * planeTraits(state).agility);
  const sinks = pitch < 0 ? radius * (1 - Math.cos(pitch)) - Math.sin(pitch) * speed * DELAY_SECONDS : 0;
  return place[1] - sinks < highestAhead(world, state) + CLEARANCE;
}

function highestAhead(world: VoxelWorld, { place: [x, , z], yaw, pitch, speed }: PlaneState): number {
  const [east, , south] = directionOf(yaw, 0);
  const reach = speed * OUTLOOK.seconds * Math.cos(pitch);
  let highest = 0;
  for (let ahead = 0; ahead <= reach; ahead += OUTLOOK.step) {
    for (const aside of [-OUTLOOK.aside, 0, OUTLOOK.aside]) {
      highest = Math.max(highest, surfaceAt(world, x + east * ahead - south * aside, z + south * ahead + east * aside));
    }
  }
  return highest;
}

/** Another aircraft that it would soon touch if both flew on like this, or null. */
function tooNear({ vehicles }: Scene, plane: PlanePose, speed: number): PlanePose | null {
  const own = directionOf(plane.yaw, plane.pitch).map((share) => share * speed);
  return (
    vehicles.planes.find((other) => {
      const { cruise } = planeTraits(other).speed;
      const theirs = directionOf(other.yaw, other.pitch);
      const way = other.place.map((metres, axis) => metres - (plane.place[axis] ?? 0));
      const drift = theirs.map((share, axis) => share * cruise - (own[axis] ?? 0));
      const pace = Math.max(1, dot(drift, drift));
      const seconds = Math.min(MEETING.seconds, Math.max(0, -dot(way, drift) / pace));
      const miss = Math.hypot(...way.map((metres, axis) => metres + (drift[axis] ?? 0) * seconds));
      return other.id !== plane.id && miss < MEETING.metres;
    }) ?? null
  );
}

function dot(one: readonly number[], other: readonly number[]): number {
  return one.reduce((sum, value, axis) => sum + value * (other[axis] ?? 0), 0);
}
