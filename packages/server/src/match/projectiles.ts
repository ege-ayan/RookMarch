import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { blastDamage } from "@rookmarch/shared/combat/blast";
import { type Bullet, flown } from "@rookmarch/shared/combat/bullet";
import { type Blast, type BulletForce, damageAt, shareAfter } from "@rookmarch/shared/combat/firearm";
import { bounced } from "@rookmarch/shared/combat/grenade";
import {
  BodyPart,
  DAMAGE_SHARE,
  firstBodyPart,
  firstStruckPart,
  type Target,
} from "@rookmarch/shared/combat/hit-boxes";
import { firstOnBall } from "@rookmarch/shared/football/ball";
import { firstObstacle } from "@rookmarch/shared/maps/landscape";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { GunPose, PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import type { Team } from "@rookmarch/shared/team";
import { firstAirframe, partAt, reachesPilot } from "@rookmarch/shared/vehicles/airframe";
import { type ArmourHit, type ArmourWound, firstArmour, pierced, woundOf } from "@rookmarch/shared/vehicles/armour";
import { firstIron } from "@rookmarch/shared/vehicles/fixed-gun";
import type { PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { placeBetween } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A quarter of a second: how far back in time a shot is judged by what its shooter saw. */
const MAX_REWIND_TICKS = 15;

/** Things burst this far in front of what they hit, so that the blast is not inside of it. */
const BURST_METRES = 0.1;

/** `tankId` is the tank that they sit in, null on foot. The dead have no team. */
export type Shooter = { id: number; team: Team | null; tankId: number | null };

/** Someone alive in the match who can be hit. Blasts do not reach whoever is sheltered by a tank. */
export type Combatant = Target & { id: number; team: Team | null; isSheltered: boolean };

/** Everyone and everything that can be hit at one tick. */
export type Moment = {
  tick: number;
  combatants: readonly Combatant[];
  tanks: readonly TankPose[];
  planes: readonly PlanePose[];
  guns: readonly GunPose[];
  /** The middle of a bomb that is a football. Null where there is none. */
  ball: Position | null;
  /** Whether weapons hurt the friends of whoever fires them. */
  hasFriendlyFire: boolean;
};

/**
 * Damage done to a player. `from` is where it came from. `part` is null when no part of them was hit alone, and
 * `weapon` when it was none.
 */
export type Injury = {
  shooter: Shooter;
  from: Position;
  victimId: number;
  damage: number;
  means: KillMeans;
  weapon: Weapon | null;
  part: BodyPart | null;
  /** Whether they were struck from behind. */
  isFromBehind?: boolean;
};
/** Damage done to a tank. `strike` tells where it was hit and what broke, and is null for a blast beside it. */
export type Dent = {
  shooter: Shooter;
  weapon: Weapon;
  from: Position;
  tankId: number;
  damage: number;
  strike: (ArmourHit & ArmourWound) | null;
};
/** Damage done to an aircraft, and to the pilot in it. */
export type Hole = {
  shooter: Shooter;
  weapon: Weapon;
  planeId: number;
  part: PlanePart;
  damage: number;
  pilotDamage: number;
};
/** Damage done to a gun that stands where it is. */
export type Scrap = { shooter: Shooter; gunId: number; damage: number };
/** Something burst there, or came to rest that does not burst. */
export type Burst = { shooter: Shooter; weapon: Weapon; place: Position };
export type Harm = { injuries: Injury[]; dents: Dent[]; holes: Hole[]; scraps: Scrap[]; bursts: Burst[] };

/** `struck` are those that a bullet has gone through already. */
type Flying = { bullet: Bullet; shooter: Shooter; firedFrom: Position; ticksLeft: number; struck: readonly number[] };

/** What a projectile met first. All are null when it was a block. */
type Meeting = {
  share: number;
  body: { victim: Combatant; part: BodyPart } | null;
  armour: { tank: TankPose; hit: ArmourHit } | null;
  plane: PlanePose | null;
};

/** No part of a body is further from its feet than this to the side, and than twice this upwards, in metres. */
const BODY_REACH = 1;
/** Half the length of a tank and of an aircraft, more or less: a blast this near counts as a hit on it. */
const TANK_REACH = 2.5;
const PLANE_REACH = 3;
/** What is left of a bullet behind the glass of a cockpit. */
const COCKPIT_SHARE = 0.8;
const GUN_REACH = 1.2;
/** A gun takes this share of what a blast does to people, and it is made of iron. */
const GUN_SHARE = 0.6;

/** A blow from behind does so much more damage. It is one when both look the same way, more or less. */
const BACKSTAB = { factor: 2, alignment: 0.5 } as const;

/** All bullets, rockets and shells in the air, and where everyone was in the last quarter of a second. */
export class Projectiles {
  readonly #world: VoxelWorld;
  /** The last ticks, the newest last. */
  #past: Moment[] = [];
  #flying: Flying[] = [];

  constructor(world: VoxelWorld) {
    this.#world = world;
  }

  /** Moves everything by a tick, among everyone as they are now. Returns the harm it did. */
  step(moment: Moment): Harm {
    this.#past = [...this.#past, moment].slice(-MAX_REWIND_TICKS - 1);
    const harm: Harm = noHarm();
    this.#flying = this.#flying.filter((flying) => this.#fly(flying, moment, harm));
    return harm;
  }

  /**
   * Fires at what the shooter saw. The bullet starts at that moment of the past and has caught up with
   * the present when this returns. Returns the harm it did on the way.
   */
  fire(shooter: Shooter, bullet: Bullet, seenTick: number): Harm {
    const { lifetimeTicks } = ARSENAL[bullet.weapon];
    const flying = { bullet, shooter, firedFrom: bullet.position, ticksLeft: lifetimeTicks, struck: [] };
    const harm: Harm = noHarm();
    if (this.#since(seenTick).every((moment) => this.#fly(flying, moment, harm))) {
      this.#flying.push(flying);
    }
    return harm;
  }

  /** Lets something burst where it is, among everyone as they were in the last tick. */
  explode(shooter: Shooter, weapon: Weapon, place: Position): Harm {
    const harm: Harm = noHarm();
    const { blast } = ARSENAL[weapon];
    const moment = this.#past.at(-1);
    if (blast !== null && moment !== undefined) {
      this.#burst({ shooter, weapon }, { blast, place, armour: null }, moment, harm);
    }
    return harm;
  }

  /** A tank as someone saw it who was shown that tick, or null when it was not there. */
  tankSeen(tankId: number, seenTick: number): TankPose | null {
    const [seen] = this.#since(seenTick);
    return seen?.tanks.find(({ id }) => id === tankId) ?? null;
  }

  #since(seenTick: number): Moment[] {
    return this.#past.filter(({ tick }) => tick >= Math.round(seenTick));
  }

  /** Moves a projectile by a tick. False when that was its last. */
  #fly(flying: Flying, moment: Moment, harm: Harm): boolean {
    const { blast, bounces } = ARSENAL[flying.bullet.weapon];
    if (bounces) {
      flying.bullet = bounced(this.#world, flying.bullet);
      flying.ticksLeft -= 1;
      if (flying.ticksLeft === 0) {
        this.#comeToRest(flying, moment, harm);
      }
      return flying.ticksLeft > 0;
    }
    const from = flying.bullet.position;
    flying.bullet = flown(flying.bullet);
    flying.ticksLeft -= 1;
    const to = flying.bullet.position;
    if (blast === null) {
      return this.#pass(flying, moment, [from, to], harm);
    }
    const meeting = this.#firstMeeting(flying, moment, from, to);
    if (meeting === null) {
      return flying.ticksLeft > 0;
    }
    const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const place = placeBetween(from, to, Math.max(0, meeting.share - BURST_METRES / length));
    this.#burst(
      { shooter: flying.shooter, weapon: flying.bullet.weapon },
      { blast, place, armour: meeting.armour },
      moment,
      harm,
    );
    return false;
  }

  /** Lets a bullet hurt whatever it meets on a part of its way. False when that has stopped it. */
  #pass(flying: Flying, moment: Moment, [from, to]: readonly [Position, Position], harm: Harm): boolean {
    let meeting = this.#firstMeeting(flying, moment, from, to);
    while (meeting !== null) {
      wound(flying, placeBetween(from, to, meeting.share), meeting, moment, harm);
      if (meeting.body === null || flying.struck.length >= ARSENAL[flying.bullet.weapon].pierces) {
        return false;
      }
      flying.struck = [...flying.struck, meeting.body.victim.id];
      meeting = this.#firstMeeting(flying, moment, from, to);
    }
    return flying.ticksLeft > 0;
  }

  #firstMeeting({ shooter, bullet, struck }: Flying, moment: Moment, from: Position, to: Position): Meeting | null {
    const { tanks } = moment;
    const block = firstObstacle(this.#world, from, to);
    const meetings: Meeting[] = block === null ? [] : [{ ...NOTHING_MET, share: block.share }];
    meetings.push(...metOnFoot({ shooter, bullet, struck }, moment, from, to));
    const onBall = moment.ball === null ? null : firstOnBall({ place: moment.ball }, from, to);
    if (onBall !== null) {
      meetings.push({ ...NOTHING_MET, share: onBall });
    }
    for (const tank of tanks) {
      const hit = tank.id === shooter.tankId ? null : firstArmour(tank, from, to);
      if (hit !== null) {
        meetings.push({ ...NOTHING_MET, share: hit.share, armour: { tank, hit } });
      }
    }
    meetings.push(
      ...metInTheAir({ shooter, bullet }, moment, from, to),
      ...metAtGuns({ shooter, bullet }, moment, from, to),
    );
    return meetings.length === 0 ? null : meetings.reduce(nearer);
  }

  #comeToRest(flying: Flying, moment: Moment, harm: Harm): void {
    const { weapon, position: place } = flying.bullet;
    const { blast } = ARSENAL[weapon];
    if (blast === null) {
      harm.bursts.push({ shooter: flying.shooter, weapon, place });
    } else {
      this.#burst(
        { shooter: flying.shooter, weapon: flying.bullet.weapon },
        { blast, place, armour: null },
        moment,
        harm,
      );
    }
  }

  /** Friends are spared unless the room says otherwise, but never whoever fired. */
  #burst(
    { shooter, weapon }: Pick<Burst, "shooter" | "weapon">,
    { blast, place, armour }: { blast: Blast; place: Position; armour: Meeting["armour"] },
    moment: Moment,
    harm: Harm,
  ): void {
    const { combatants, tanks, planes, guns } = moment;
    harm.bursts.push({ shooter, weapon, place });
    // The bomb of a match of football does not care whose tanks are near.
    const isHarmed = (team: Team | null): boolean => weapon === Weapon.dud || isFairGame(shooter, team, moment);
    harm.dents.push(
      ...dentsOf(
        { shooter, weapon, place },
        { blast, armour },
        tanks.filter(({ team }) => isHarmed(team)),
      ),
    );
    for (const plane of planes.filter(({ team }) => isHarmed(team))) {
      const damage = ARSENAL[weapon].planeDamage * shareAt(blast, place, plane.place, PLANE_REACH);
      if (damage > 0) {
        harm.holes.push({ shooter, weapon, planeId: plane.id, part: partAt(plane, place), damage, pilotDamage: 0 });
      }
    }
    for (const { id: gunId, place: gunPlace, health } of guns) {
      const damage = health > 0 ? blast.damage * GUN_SHARE * shareAt(blast, place, gunPlace, GUN_REACH) : 0;
      if (damage > 0) {
        harm.scraps.push({ shooter, gunId, damage });
      }
    }
    for (const victim of combatants) {
      const isHurt = victim.id === shooter.id || isHarmed(victim.team);
      const damage = isHurt && !victim.isSheltered ? blastDamage(this.#world, blast, place, victim) : 0;
      if (damage > 0) {
        const means = KillMeans.blast;
        harm.injuries.push({ shooter, weapon, from: place, victimId: victim.id, damage, means, part: null });
      }
    }
  }
}

function noHarm(): Harm {
  return { injuries: [], dents: [], holes: [], scraps: [], bursts: [] };
}

/** What a blast does to each of these tanks: to the one that it has hit, and to those beside it. */
function dentsOf(
  { shooter, weapon, place }: Burst,
  { blast, armour }: { blast: Blast; armour: Meeting["armour"] },
  tanks: readonly TankPose[],
): Dent[] {
  return tanks.flatMap((tank) => {
    const isDirect = armour?.tank.id === tank.id;
    const hit = isDirect ? { ...armour.hit, ...woundOf(tank, armour.hit, blast.armour) } : null;
    const near = blast.nearArmour * shareAt(blast, place, tank.place, TANK_REACH) * tankTraits(tank).armour.side;
    const damage = hit?.damage ?? near;
    const strike = tankTraits(tank).isSoft ? null : hit;
    return damage > 0 ? [{ shooter, weapon, from: place, tankId: tank.id, damage, strike }] : [];
  });
}

/** Whether a line may touch someone who stands there. Nearly always it does not, which saves a closer look. */
function isNear({ feet: [x, y, z], size = 1 }: Target, from: Position, to: Position): boolean {
  const reach = BODY_REACH * size;
  return (
    Math.min(from[0], to[0]) - reach < x &&
    Math.max(from[0], to[0]) + reach > x &&
    Math.min(from[2], to[2]) - reach < z &&
    Math.max(from[2], to[2]) + reach > z &&
    Math.min(from[1], to[1]) - reach * 2 < y &&
    Math.max(from[1], to[1]) + reach > y
  );
}

/** Whether a shooter can do harm to what belongs to a team, or to nobody. */
function isFairGame(
  { team }: Pick<Shooter, "team">,
  other: Team | null,
  { hasFriendlyFire }: Pick<Moment, "hasFriendlyFire">,
): boolean {
  return hasFriendlyFire || other !== team;
}

const NOTHING_MET = { body: null, armour: null, plane: null } as const;

function metOnFoot(
  { shooter, bullet, struck }: Pick<Flying, "shooter" | "bullet" | "struck">,
  moment: Moment,
  from: Position,
  to: Position,
): Meeting[] {
  const partOn = ARSENAL[bullet.weapon].isBlade ? firstStruckPart : firstBodyPart;
  return moment.combatants.flatMap((victim) => {
    const isTarget = victim.id !== shooter.id && !struck.includes(victim.id);
    const canBeHit = isTarget && isFairGame(shooter, victim.team, moment) && isNear(victim, from, to);
    const hit = canBeHit ? partOn(victim, from, to) : null;
    return hit === null ? [] : [{ ...NOTHING_MET, share: hit.share, body: { victim, part: hit.part } }];
  });
}

/** Shells of flak guns burst beside an aircraft already. */
function metInTheAir(
  { shooter, bullet }: Pick<Flying, "shooter" | "bullet">,
  moment: Pick<Moment, "planes" | "hasFriendlyFire">,
  from: Position,
  to: Position,
): Meeting[] {
  const { fuseMetres } = ARSENAL[bullet.weapon];
  const targets = moment.planes.filter(
    ({ pilotId, team }) => pilotId !== shooter.id && isFairGame(shooter, team, moment),
  );
  return targets.flatMap((plane) => {
    const share = firstAirframe(plane, from, to, fuseMetres);
    return share === null ? [] : [{ ...NOTHING_MET, share, plane }];
  });
}

/** Bullets go through the gaps of a gun, but whatever bursts does so on it. */
function metAtGuns(
  { shooter, bullet }: Pick<Flying, "shooter" | "bullet">,
  { guns }: Pick<Moment, "guns">,
  from: Position,
  to: Position,
): Meeting[] {
  if (ARSENAL[bullet.weapon].blast === null) {
    return [];
  }
  return guns.flatMap((gun) => {
    const share = gun.gunnerId === shooter.id ? null : firstIron(gun, from, to);
    return share === null ? [] : [{ ...NOTHING_MET, share }];
  });
}

function nearer(one: Meeting, other: Meeting): Meeting {
  return other.share < one.share ? other : one;
}

/** How much of a blast reaches something that far away, from 1 for the middle to 0. */
function shareAt({ metres }: Blast, from: Position, to: Position, reach: number): number {
  const distance = Math.hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]);
  return Math.max(0, 1 - Math.max(0, distance - reach) / metres);
}

/** Bullets hurt people and aircraft, but only those of the largest rifles and guns do anything to a tank. */
function wound(
  { bullet, shooter, firedFrom, struck }: Flying,
  place: Position,
  { body, armour, plane }: Meeting,
  moment: Moment,
  harm: Harm,
): void {
  const { weapon } = bullet;
  const { force, planeDamage, fuseMetres } = ARSENAL[weapon];
  const metres = Math.hypot(place[0] - firedFrom[0], place[1] - firedFrom[1], place[2] - firedFrom[2]);
  if (plane !== null && planeDamage > 0) {
    // A shell with a fuse bursts outside.
    const isThrough = force !== null && fuseMetres === 0 && reachesPilot(plane, place, bullet.velocity);
    const pilotDamage = isThrough ? damageAt(force, metres) * COCKPIT_SHARE : 0;
    harm.holes.push({
      ...{ shooter, weapon, planeId: plane.id },
      ...{ part: partAt(plane, place), damage: planeDamage, pilotDamage },
    });
  }
  if (armour !== null && force !== null && isFairGame(shooter, armour.tank.team, moment)) {
    const dent = dentOf(armour, force);
    if (dent.damage > 0) {
      harm.dents.push({ shooter, weapon, from: firedFrom, ...dent });
    }
  }
  if (body === null || force === null) {
    return;
  }
  const { isBlade } = ARSENAL[weapon];
  const isFromBehind = isBlade && isBehind(bullet, body.victim);
  // A spade does not care where it hits.
  const share = isBlade ? Math.max(1, DAMAGE_SHARE[body.part]) : DAMAGE_SHARE[body.part];
  const damage = damageAt(force, metres) * share * shareAfter(struck.length);
  harm.injuries.push({
    shooter,
    weapon,
    from: firedFrom,
    victimId: body.victim.id,
    damage: isFromBehind ? damage * BACKSTAB.factor : damage,
    means: meansOf(weapon, body.part),
    part: body.part,
    isFromBehind,
  });
}

/** What a bullet does to a tank or car. How that looks inside is told only for what has any armour. */
function dentOf(
  { tank, hit }: NonNullable<Meeting["armour"]>,
  force: BulletForce,
): Pick<Dent, "tankId" | "damage" | "strike"> {
  const strike = force.armour === undefined ? null : { ...hit, ...woundOf(tank, hit, force.armour) };
  const damage = Math.max(pierced(tank, hit, force.damage), strike?.damage ?? 0);
  return { tankId: tank.id, damage, strike: tankTraits(tank).isSoft ? null : strike };
}

/** Whether something comes from where someone does not look. */
function isBehind({ velocity }: Bullet, { yaw }: Combatant): boolean {
  const [aheadX, , aheadZ] = directionOf(yaw, 0);
  const along = velocity[0] * aheadX + velocity[2] * aheadZ;
  return along > BACKSTAB.alignment * Math.hypot(...velocity);
}

function meansOf(weapon: Weapon, part: BodyPart): KillMeans {
  if (ARSENAL[weapon].isBlade) {
    return KillMeans.blade;
  }
  return part === BodyPart.head ? KillMeans.headshot : KillMeans.shot;
}

/** All harm of the pellets of one shot. Whoever was hit by several of them is hurt once. */
export function together(harms: readonly Harm[]): Harm {
  const injuries = new Map<number, Injury>();
  for (const injury of harms.flatMap((harm) => harm.injuries)) {
    const before = injuries.get(injury.victimId);
    const damage = injury.damage + (before?.damage ?? 0);
    injuries.set(injury.victimId, { ...(before ?? injury), damage });
  }
  return {
    injuries: Array.from(injuries.values()),
    dents: harms.flatMap(({ dents }) => dents),
    holes: harms.flatMap(({ holes }) => holes),
    scraps: harms.flatMap(({ scraps }) => scraps),
    bursts: harms.flatMap(({ bursts }) => bursts),
  };
}
