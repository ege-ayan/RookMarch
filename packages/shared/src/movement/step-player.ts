import { surfaceAt } from "../maps/landscape.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { type Body, isFree, moved, type Position, sweep } from "./collision.ts";
import { deckUnder, type Hull, isInHull, motionAt } from "./hulls.ts";
import { type Ladder, ladderAt, topOf } from "./ladders.ts";
import { leanAfter } from "./leaning.ts";
import {
  CROUCHED,
  PLAYER_HALF_WIDTH,
  type PlayerInput,
  type PlayerState,
  type Posture,
  STANDING,
  sizeOf,
} from "./player.ts";
import { afloatAfter, canDive, isDiving, isSwimming, swimSpeed } from "./swimming.ts";
import { paceAt } from "./wading.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Metres per second. */
const WALK_SPEED = 4.5;
const SPRINT_SPEED = 6.8;
const CROUCH_SPEED = 2.2;
const CRAWL_SPEED = 1.1;
const AIM_SPEED = 2.8;
/** Clears two blocks, but not three. */
const JUMP_SPEED = 6.9;
/** Clears three blocks or the body of a tank, but not four. */
const VAULT_SPEED = 8.6;
const CLIMB_SPEED = { up: 3, down: 4 } as const;
const FALL_SPEED_LIMIT = 50;
const PARACHUTE_SPEED = 5.5;
/** Metres per second, per second, that an open parachute takes from a fall. */
const PARACHUTE_BRAKING = 70;
/** A closed parachute opens by itself this far above whatever is below, in metres. */
export const PARACHUTE_OPENS_AT = 26;

/** Metres per second, per second. */
export const GRAVITY = 20;
const GROUND_ACCELERATION = 55;
const AIR_ACCELERATION = 14;
const WATER_ACCELERATION = 7;

/** One block: walked over without a jump. */
const STEP_METRES = 0.5;
/** A little more, as the way down has to end before it is used up. */
const STEP_DOWN = STEP_METRES + 0.01;
/** Feet this little below a deck still come to stand on it. */
const DECK_REACH = 0.1;

/** How far ahead someone who jumps looks for something to vault, and what is too high for a mere jump. */
const VAULT = { ahead: 0.45, over: 1.05, upTo: 1.76 } as const;

/**
 * Whoever runs and jumps against something pulls themselves up on it, up to `upTo` metres. Then they go
 * on for `overTicks`, which is enough to come down behind a wall. Metres per second.
 */
const CLIMB = { ahead: 0.55, over: 1.05, upTo: 2.6, up: 4.4, across: 4.2, mostTicks: 60, overTicks: 13 } as const;
/** Whoever has just jumped still gets hold of an edge that high above their feet, unless they already fall this fast. */
const GRASP = { upTo: 1.6, mostFall: 5 } as const;
/** Something is in the way of a climber who is this near to it. */
const CLIMB_REACH = 0.12;

/** Climbers keep this share of their speed along the wall. */
const SHARE_ALONG_WALL = 0.4;
/** Whoever moves towards a wall or away from it faster than this climbs up or down, in metres per second. */
const CLIMBING_SPEED = 0.5;

/** Nobody climbs with a parachute. */
const ON_LADDER = { isParachuting: false, hasParachute: false, climbTicks: 0 } as const;

type Horizontal = readonly [x: number, z: number];
/** A body that has moved, before the water has done its part. */
type Stepped = Omit<PlayerState, "sink" | "airTicks">;

/**
 * Moves a player by one tick among the hulls of vehicles, on which they can stand. The same arguments
 * always give the same result, rounded to 32 bits so that it stays the same when it is sent. `pace` is
 * how fast they walk, as a share of what is usual.
 */
export function stepPlayer(
  world: VoxelWorld,
  state: PlayerState,
  input: PlayerInput,
  hulls: readonly Hull[] = [],
  pace = 1,
): PlayerState {
  const next = stepBody(world, state, input, hulls, pace);
  const afloat = afloatAfter(world, state, next);
  return { ...next, ...afloat, lean: leanAfter(world, state.lean, { ...next, ...afloat }, input) };
}

function stepBody(
  world: VoxelWorld,
  state: PlayerState,
  input: PlayerInput,
  hulls: readonly Hull[],
  pace: number,
): Stepped {
  const isAfloat = isSwimming(state);
  const posture = postureAfter(world, state, input);
  const body: Body = { feet: state.feet, halfWidth: PLAYER_HALF_WIDTH, height: sizeOf(posture).height };
  if (state.climbTicks > 0) {
    return pulledUp(world, body, { ...state, ...posture }, input, hulls);
  }
  const speed = isAfloat ? swimSpeed(input, isDiving(state)) : speedOf(input, posture) * groundPace(world, state);
  const wish = wantedVelocity(input, speed * pace);
  const letsGo = input.jump || posture.isProne || state.isParachuting || state.hasParachute;
  const ladder = letsGo ? null : ladderAt(world, state.feet);
  if (ladder !== null && (!state.isGrounded || towards(ladder, wish) > CLIMBING_SPEED)) {
    return climbed(world, body, ladder, wish, { ...state, ...posture });
  }
  const next = { ...state, ...posture };
  // From the ground somebody has to get up before they can jump.
  const wanted = state.isProne ? { ...input, jump: false } : input;
  return state.isGrounded
    ? fromTheGround(world, body, next, wanted, { wish, hulls })
    : flying(world, body, next, wanted, { wish, hulls });
}

/** Nobody lies down in the air or in deep water, and nobody gets up where there is no room to. */
function postureAfter(
  world: VoxelWorld,
  state: PlayerState,
  input: PlayerInput,
): Pick<PlayerState, "isCrouched" | "isProne"> {
  const isAfloat = isSwimming(state);
  const canLie = !isAfloat && state.climbTicks === 0 && (state.isGrounded || state.isProne);
  const isProne = (input.prone && canLie) || (state.isProne && !hasRoomFor(world, state.feet, CROUCHED));
  const mustCrouch = state.isCrouched && !hasRoomFor(world, state.feet, STANDING);
  return { isProne, isCrouched: isProne || (input.crouch && (!isAfloat || canDive(state))) || mustCrouch };
}

function flying(
  world: VoxelWorld,
  body: Body,
  state: PlayerState,
  input: PlayerInput,
  { wish, hulls }: Omit<Flight, "rise">,
): Stepped {
  if (wantsToClimb(input, state) && canGrasp(state) && isAtClimb(world, body, { wish, hulls, upTo: GRASP.upTo })) {
    return pulledUp(world, body, { ...state, climbTicks: CLIMB.mostTicks }, input, hulls);
  }
  const isParachuting = state.isParachuting || opensParachute(world, state, input);
  const hasParachute = state.hasParachute && !isParachuting;
  const rise = riseAfter(state.velocity[1], isParachuting);
  return inTheAir(world, body, { ...state, isParachuting, hasParachute }, { wish, rise, hulls });
}

/** Out of the water there is no run-up, so a jump is enough. */
function wantsToClimb({ jump, sprint }: PlayerInput, state: PlayerState): boolean {
  return jump && (sprint || isSwimming(state));
}

function groundPace(world: VoxelWorld, { isGrounded, feet }: PlayerState): number {
  return isGrounded ? paceAt(world, feet) : 1;
}

/** Nobody saves themselves from a deep fall by an edge. */
function canGrasp({ velocity, isParachuting, hasParachute }: PlayerState): boolean {
  return !(isParachuting || hasParachute) && velocity[1] > -GRASP.mostFall;
}

/** Walks on, jumps or begins to climb. */
function fromTheGround(
  world: VoxelWorld,
  body: Body,
  state: PlayerState,
  input: PlayerInput,
  { wish, hulls }: Omit<Flight, "rise">,
): Stepped {
  const ride = rideOn(hulls, state.feet);
  const carried = slide(world, body, ride).body;
  if (wantsToClimb(input, state) && isAtClimb(world, carried, { wish, hulls, upTo: CLIMB.upTo })) {
    return pulledUp(world, carried, { ...state, climbTicks: CLIMB.mostTicks }, input, hulls);
  }
  if (input.jump && (!isSwimming(state) || isAtBank(world, carried, wish, hulls))) {
    // Whoever jumps off a moving vehicle keeps its speed.
    const [x, y, z] = state.velocity;
    const velocity: Position = [x + ride[0], y, z + ride[1]];
    const rise = isAtVault(world, carried, wish, hulls) ? VAULT_SPEED : JUMP_SPEED;
    return inTheAir(world, carried, { ...state, velocity }, { wish, rise, hulls });
  }
  return onTheGround(world, carried, state, wish, hulls);
}

/** Whoever has bailed out may open their parachute early, but never too late. */
function opensParachute(
  world: VoxelWorld,
  { feet: [x, y, z], hasParachute }: PlayerState,
  { jump }: Pick<PlayerInput, "jump">,
): boolean {
  return hasParachute && (jump || y - surfaceAt(world, x, z) < PARACHUTE_OPENS_AT);
}

/** How fast someone rises after a tick in the air, or falls when that is less than nothing. */
function riseAfter(rise: number, isParachuting: boolean): number {
  if (isParachuting && rise < -PARACHUTE_SPEED) {
    return Math.min(-PARACHUTE_SPEED, rise + PARACHUTE_BRAKING * TICK_SECONDS);
  }
  return Math.max(rise - GRAVITY * TICK_SECONDS, isParachuting ? -PARACHUTE_SPEED : -FALL_SPEED_LIMIT);
}

function onTheGround(
  world: VoxelWorld,
  body: Body,
  state: PlayerState,
  wish: Horizontal,
  hulls: readonly Hull[],
): Stepped {
  const walk = walkAlong(world, body, accelerate(state, wish));
  const { isCrouched, isProne, lean } = state;
  const stance = { ...ON_LADDER, isGrounded: true, isCrouched, isProne, lean };
  const settled = fallen(world, walk.body, -STEP_DOWN, hulls, STEP_METRES);
  if (settled.isStopped) {
    return stateOf(settled.body, walk.velocity, 0, stance);
  }
  const rise = -GRAVITY * TICK_SECONDS;
  const over = fallen(world, walk.body, rise * TICK_SECONDS, hulls, STEP_METRES);
  return stateOf(over.body, walk.velocity, rise, { ...stance, isGrounded: false });
}

type Flight = { wish: Horizontal; rise: number; hulls: readonly Hull[] };

function inTheAir(world: VoxelWorld, body: Body, state: PlayerState, { wish, rise, hulls }: Flight): Stepped {
  const walk = slide(world, body, accelerate(state, wish));
  const { body: landed, isStopped } = fallen(world, walk.body, rise * TICK_SECONDS, hulls, DECK_REACH);
  const isGrounded = isStopped && rise <= 0;
  const isParachuting = state.isParachuting && !isGrounded;
  const hasParachute = state.hasParachute && !isGrounded;
  const { isCrouched, isProne, lean } = state;
  const stance = { isGrounded, isCrouched, isProne, isParachuting, hasParachute, lean, climbTicks: 0 };
  return stateOf(landed, walk.velocity, isStopped ? 0 : rise, stance);
}

/** Moves a body up or down until the world or, on the way down, a deck no higher than `reach` stops it. */
function fallen(
  world: VoxelWorld,
  body: Body,
  metres: number,
  hulls: readonly Hull[],
  reach: number,
): { body: Body; isStopped: boolean } {
  const free = sweep(world, body, 1, metres);
  const deck = metres > 0 ? null : deckUnder(hulls, body.feet, reach);
  const toDeck = (deck?.height ?? Number.NEGATIVE_INFINITY) - body.feet[1];
  if (toDeck >= free) {
    return { body: moved(body, 1, sweep(world, body, 1, toDeck)), isStopped: true };
  }
  return { body: moved(body, 1, free), isStopped: free !== metres };
}

/** How fast the vehicle moves that someone stands on, if they do. */
function rideOn(hulls: readonly Hull[], feet: Position): Horizontal {
  const deck = deckUnder(hulls, feet, DECK_REACH);
  return deck !== null && deck.height > feet[1] - DECK_REACH ? motionAt(deck.hull, feet) : [0, 0];
}

/** Whether something ahead is too high to jump onto, but low enough to be vaulted. */
function isAtVault(world: VoxelWorld, body: Body, wish: Horizontal, hulls: readonly Hull[]): boolean {
  const ahead = bodyAhead(body, wish, VAULT.ahead);
  return ahead !== null && !hasRoomAt(world, ahead, VAULT.over, hulls) && hasRoomAt(world, ahead, VAULT.upTo, hulls);
}

/** Whether there is something ahead on which a swimmer can pull themselves up. Nobody jumps out of deep water. */
function isAtBank(world: VoxelWorld, body: Body, wish: Horizontal, hulls: readonly Hull[]): boolean {
  const ahead = bodyAhead(body, wish, VAULT.ahead);
  return ahead !== null && !hasRoomAt(world, ahead, 0, hulls);
}

/** Whether something ahead can be climbed, with room above it and above whoever climbs. */
function isAtClimb(
  world: VoxelWorld,
  body: Body,
  { wish, hulls, upTo }: Omit<Flight, "rise"> & { upTo: number },
): boolean {
  const ahead = bodyAhead(body, wish, CLIMB.ahead);
  if (ahead === null || hasRoomAt(world, ahead, CLIMB.over, hulls)) {
    return false;
  }
  for (let metres = CLIMB.over + STEP_METRES; metres < upTo + STEP_METRES; metres += STEP_METRES) {
    const height = Math.min(upTo, metres);
    if (hasRoomAt(world, ahead, height, hulls)) {
      return sweep(world, body, 1, height) === height;
    }
  }
  return false;
}

/** The body so many metres further on its way, null for one that does not want to go anywhere. */
function bodyAhead(body: Body, [x, z]: Horizontal, metres: number): Body | null {
  const speed = Math.hypot(x, z);
  return speed === 0 ? null : moved(moved(body, 0, (x / speed) * metres), 2, (z / speed) * metres);
}

function hasRoomAt(world: VoxelWorld, body: Body, metres: number, hulls: readonly Hull[]): boolean {
  const raised = moved(body, 1, metres);
  return isFree(world, raised) && !isInHull(hulls, raised);
}

/** Up for as long as something is ahead, and then on over it. Whoever turns away or runs out of time falls. */
function pulledUp(
  world: VoxelWorld,
  body: Body,
  state: PlayerState,
  { yaw }: PlayerInput,
  hulls: readonly Hull[],
): Stepped {
  const across: Horizontal = [-Math.sin(yaw) * CLIMB.across, -Math.cos(yaw) * CLIMB.across];
  const ahead = bodyAhead(body, across, CLIMB_REACH);
  const isOver = ahead === null || hasRoomAt(world, ahead, 0, hulls);
  const climbTicks = Math.min(state.climbTicks, isOver ? CLIMB.overTicks : CLIMB.mostTicks) - 1;
  const { isCrouched, isProne, lean } = state;
  const stance = { ...ON_LADDER, isGrounded: false, isCrouched, isProne, lean, climbTicks };
  if (isOver) {
    const walk = slide(world, body, across);
    return stateOf(walk.body, walk.velocity, 0, stance);
  }
  const rise = CLIMB.up / TICKS_PER_SECOND;
  const free = sweep(world, body, 1, rise);
  return stateOf(moved(body, 1, free), [0, 0], 0, { ...stance, climbTicks: free < rise ? 0 : climbTicks });
}

/** Up a ladder for whoever moves towards its wall, down for whoever moves away. A jump lets go of it. */
function climbed(
  world: VoxelWorld,
  body: Body,
  ladder: Ladder,
  wish: Horizontal,
  { isCrouched, isProne, lean }: PlayerState,
): Stepped {
  const inwards = towards(ladder, wish);
  const left = topOf(ladder) - body.feet[1];
  const up = Math.min(CLIMB_SPEED.up, Math.max(0, left / TICK_SECONDS));
  const down = inwards < -CLIMBING_SPEED ? -CLIMB_SPEED.down : 0;
  const rise = inwards > CLIMBING_SPEED ? up : down;
  const [wallX, wallZ] = ladder.wall;
  const push = Math.max(0, inwards);
  const velocity: Horizontal = [
    wallX * push + (wallX === 0 ? wish[0] * SHARE_ALONG_WALL : 0),
    wallZ * push + (wallZ === 0 ? wish[1] * SHARE_ALONG_WALL : 0),
  ];
  const walk = slide(world, body, velocity);
  const free = sweep(world, walk.body, 1, rise * TICK_SECONDS);
  const isGrounded = rise < 0 && free !== rise * TICK_SECONDS;
  return stateOf(moved(walk.body, 1, free), walk.velocity, 0, {
    ...ON_LADDER,
    isGrounded,
    isCrouched,
    isProne,
    lean,
  });
}

/** The part of a velocity that leads to the wall of a ladder. */
function towards({ wall }: Ladder, [x, z]: Horizontal): number {
  return x * wall[0] + z * wall[1];
}

function stateOf(body: Body, [x, z]: Horizontal, rise: number, stance: Omit<Stepped, "feet" | "velocity">): Stepped {
  return { feet: rounded(body.feet), velocity: rounded([x, rise, z]), ...stance };
}

function rounded([x, y, z]: Position): Position {
  return [Math.fround(x), Math.fround(y), Math.fround(z)];
}

function hasRoomFor(world: VoxelWorld, feet: Position, { height }: { height: number }): boolean {
  return isFree(world, { feet, halfWidth: PLAYER_HALF_WIDTH, height });
}

function wantedVelocity(input: PlayerInput, metresPerSecond: number): Horizontal {
  const length = Math.hypot(input.forward, input.right);
  if (length === 0) {
    return [0, 0];
  }
  // Diagonal keys give no extra speed.
  const speed = metresPerSecond / Math.max(1, length);
  const sin = Math.sin(input.yaw);
  const cos = Math.cos(input.yaw);
  return [(input.right * cos - input.forward * sin) * speed, (-input.right * sin - input.forward * cos) * speed];
}

function speedOf(input: PlayerInput, { isCrouched, isProne = false }: Posture): number {
  if (isProne) {
    return CRAWL_SPEED;
  }
  if (isCrouched) {
    return CROUCH_SPEED;
  }
  if (input.aim) {
    return AIM_SPEED;
  }
  return isSprinting(input, { isCrouched }) ? SPRINT_SPEED : WALK_SPEED;
}

/** Whether someone runs as fast as they can. */
export function isSprinting(
  { sprint, forward, aim }: Pick<PlayerInput, "sprint" | "forward" | "aim">,
  { isCrouched }: Pick<PlayerState, "isCrouched">,
): boolean {
  return sprint && forward > 0 && !aim && !isCrouched;
}

/** Brings the velocity closer to the wanted one, as fast as the ground, the air or the water allows. */
function accelerate({ velocity, isGrounded, sink }: PlayerState, [wantedX, wantedZ]: Horizontal): Horizontal {
  const missingX = wantedX - velocity[0];
  const missingZ = wantedZ - velocity[2];
  const missing = Math.hypot(missingX, missingZ);
  const onFoot = isGrounded ? GROUND_ACCELERATION : AIR_ACCELERATION;
  const gain = (isSwimming({ sink }) ? WATER_ACCELERATION : onFoot) * TICK_SECONDS;
  if (missing <= gain) {
    return [wantedX, wantedZ];
  }
  return [velocity[0] + (missingX / missing) * gain, velocity[2] + (missingZ / missing) * gain];
}

type Walk = { body: Body; velocity: Horizontal };

/** Moves sideways, sliding along walls and up single blocks. */
function walkAlong(world: VoxelWorld, body: Body, velocity: Horizontal): Walk {
  const direct = slide(world, body, velocity);
  if (direct.velocity === velocity) {
    return direct;
  }
  const raised = moved(body, 1, sweep(world, body, 1, STEP_METRES));
  const over = slide(world, raised, velocity);
  if (progress(body, over.body) <= progress(body, direct.body)) {
    return direct;
  }
  const settled = moved(over.body, 1, sweep(world, over.body, 1, body.feet[1] - over.body.feet[1]));
  return { body: settled, velocity: over.velocity };
}

/** Returns the very velocity it was given when nothing was in the way. */
function slide(world: VoxelWorld, body: Body, velocity: Horizontal): Walk {
  const x = velocity[0] * TICK_SECONDS;
  const z = velocity[1] * TICK_SECONDS;
  const freeX = sweep(world, body, 0, x);
  const alongX = moved(body, 0, freeX);
  const freeZ = sweep(world, alongX, 2, z);
  const isClear = freeX === x && freeZ === z;
  return {
    body: moved(alongX, 2, freeZ),
    velocity: isClear ? velocity : [freeX === x ? velocity[0] : 0, freeZ === z ? velocity[1] : 0],
  };
}

function progress(from: Body, to: Body): number {
  return Math.hypot(to.feet[0] - from.feet[0], to.feet[2] - from.feet[2]);
}
