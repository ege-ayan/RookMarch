import { ARSENAL, type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { blastDamage } from "@rookmarch/shared/combat/blast";
import { type Bullet, flown } from "@rookmarch/shared/combat/bullet";
import { buttOf } from "@rookmarch/shared/combat/butts";
import { type Blast, damageAt } from "@rookmarch/shared/combat/firearm";
import { bounced } from "@rookmarch/shared/combat/grenade";
import { BodyPart, DAMAGE_SHARE, firstBodyPart, type Target } from "@rookmarch/shared/combat/hit-boxes";
import { firstObstacle } from "@rookmarch/shared/maps/landscape";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import type { Team } from "@rookmarch/shared/team";
import { firstAirframe } from "@rookmarch/shared/vehicles/airframe";
import { type ArmourSide, firstArmour } from "@rookmarch/shared/vehicles/armour";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { placeBetween } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

/** A quarter of a second: how far back in time a shot is judged by what its shooter saw. */
const MAX_REWIND_TICKS = 15;

/** Things burst this far in front of what they hit, so that the blast is not inside of it. */
const BURST_METRES = 0.1;

/**
 * `tankId` is the tank that they sit in, null on foot. `held` is what they strike with when they turn their
 * weapon around. The dead of the night have no team.
 */
export type Shooter = { id: number; team: Team | null; tankId: number | null; held?: HandWeapon };

/** Someone alive in the match who can be hit. Blasts do not reach whoever is sheltered by a tank. */
export type Combatant = Target & { id: number; team: Team | null; isSheltered: boolean };

/** Everyone and everything that can be hit at one tick. */
export type Moment = {
  tick: number;
  combatants: readonly Combatant[];
  tanks: readonly TankPose[];
  planes: readonly PlanePose[];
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
};
/** Damage done to a tank. */
export type Dent = { shooter: Shooter; weapon: Weapon; from: Position; tankId: number; damage: number };
/** Damage done to an aircraft. */
export type Hole = { shooter: Shooter; weapon: Weapon; planeId: number; damage: number };
/** Something burst there, or came to rest that does not burst. */
export type Burst = { shooter: Shooter; weapon: Weapon; place: Position };
export type Harm = { injuries: Injury[]; dents: Dent[]; holes: Hole[]; bursts: Burst[] };

type Flying = { bullet: Bullet; shooter: Shooter; firedFrom: Position; ticksLeft: number };

/** What a projectile met first. All are null when it was a block. */
type Meeting = {
  share: number;
  body: { victim: Combatant; part: BodyPart } | null;
  armour: { tankId: number; side: ArmourSide } | null;
  planeId: number | null;
};

/** No part of a body is further from its feet than this to the side, and than twice this upwards, in metres. */
const BODY_REACH = 1;
/** Half the length of a tank and of an aircraft, more or less: a blast this near counts as a hit on it. */
const TANK_REACH = 2.5;
const PLANE_REACH = 3;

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
    const harm: Harm = { injuries: [], dents: [], holes: [], bursts: [] };
    this.#flying = this.#flying.filter((flying) => this.#fly(flying, moment, harm));
    return harm;
  }

  /**
   * Fires at what the shooter saw. The bullet starts at that moment of the past and has caught up with
   * the present when this returns. Returns the harm it did on the way.
   */
  fire(shooter: Shooter, bullet: Bullet, seenTick: number): Harm {
    const { lifetimeTicks } = ARSENAL[bullet.weapon];
    const flying = { bullet, shooter, firedFrom: bullet.position, ticksLeft: lifetimeTicks };
    const harm: Harm = { injuries: [], dents: [], holes: [], bursts: [] };
    if (this.#since(seenTick).every((moment) => this.#fly(flying, moment, harm))) {
      this.#flying.push(flying);
    }
    return harm;
  }

  /** Lets something burst where it is, among everyone as they were in the last tick. */
  explode(shooter: Shooter, weapon: Weapon, place: Position): Harm {
    const harm: Harm = { injuries: [], dents: [], holes: [], bursts: [] };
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
    const meeting = this.#firstMeeting(flying, moment, from, to);
    if (meeting === null) {
      return flying.ticksLeft > 0;
    }
    if (blast === null) {
      wound(flying, placeBetween(from, to, meeting.share), meeting, harm);
    } else {
      const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
      const place = placeBetween(from, to, Math.max(0, meeting.share - BURST_METRES / length));
      this.#burst(
        { shooter: flying.shooter, weapon: flying.bullet.weapon },
        { blast, place, armour: meeting.armour },
        moment,
        harm,
      );
    }
    return false;
  }

  #firstMeeting({ shooter, bullet }: Flying, moment: Moment, from: Position, to: Position): Meeting | null {
    const { combatants, tanks } = moment;
    const block = firstObstacle(this.#world, from, to);
    const meetings: Meeting[] = block === null ? [] : [{ ...NOTHING_MET, share: block.share }];
    for (const victim of combatants) {
      const isTarget = victim.id !== shooter.id && isFairGame(shooter, victim.team, moment);
      const hit = isTarget && isNear(victim, from, to) ? firstBodyPart(victim, from, to) : null;
      if (hit !== null) {
        meetings.push({ ...NOTHING_MET, share: hit.share, body: { victim, part: hit.part } });
      }
    }
    for (const tank of tanks) {
      const hit = tank.id === shooter.tankId ? null : firstArmour(tank, from, to);
      if (hit !== null) {
        meetings.push({ ...NOTHING_MET, share: hit.share, armour: { tankId: tank.id, side: hit.side } });
      }
    }
    meetings.push(...metInTheAir({ shooter, bullet }, moment, from, to));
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
    const { combatants, tanks, planes } = moment;
    harm.bursts.push({ shooter, weapon, place });
    for (const tank of tanks.filter(({ team }) => isFairGame(shooter, team, moment))) {
      const { id: tankId, place: tankPlace } = tank;
      const plates = tankTraits(tank).armour;
      const near = blast.nearArmour * shareAt(blast, place, tankPlace, TANK_REACH) * plates.side;
      const damage = armour?.tankId === tankId ? blast.armour[armour.side] * plates[armour.side] : near;
      if (damage > 0) {
        harm.dents.push({ shooter, weapon, from: place, tankId, damage });
      }
    }
    for (const { id: planeId, place: planePlace } of planes.filter(({ team }) => isFairGame(shooter, team, moment))) {
      const damage = ARSENAL[weapon].planeDamage * shareAt(blast, place, planePlace, PLANE_REACH);
      if (damage > 0) {
        harm.holes.push({ shooter, weapon, planeId, damage });
      }
    }
    for (const victim of combatants) {
      const isHurt = victim.id === shooter.id || isFairGame(shooter, victim.team, moment);
      const isSpared = victim.isSheltered || !isHurt;
      const damage = isSpared ? 0 : blastDamage(this.#world, blast, place, victim);
      if (damage > 0) {
        const means = KillMeans.blast;
        harm.injuries.push({ shooter, weapon, from: place, victimId: victim.id, damage, means, part: null });
      }
    }
  }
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

const NOTHING_MET = { body: null, armour: null, planeId: null } as const;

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
    return share === null ? [] : [{ ...NOTHING_MET, share, planeId: plane.id }];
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

/** Bullets hurt people and aircraft, but do nothing to a tank. */
function wound({ bullet, shooter, firedFrom }: Flying, place: Position, { body, planeId }: Meeting, harm: Harm): void {
  const { weapon } = bullet;
  const { force, planeDamage } = ARSENAL[weapon];
  if (planeId !== null && planeDamage > 0) {
    harm.holes.push({ shooter, weapon, planeId, damage: planeDamage });
  }
  if (body === null || force === null) {
    return;
  }
  const metres = Math.hypot(place[0] - firedFrom[0], place[1] - firedFrom[1], place[2] - firedFrom[2]);
  const blow = weapon === Weapon.butt ? blowWith(shooter.held) : null;
  harm.injuries.push({
    shooter,
    weapon: blow?.weapon ?? weapon,
    from: firedFrom,
    victimId: body.victim.id,
    damage: (blow?.damage ?? damageAt(force, metres)) * DAMAGE_SHARE[body.part],
    means: meansOf(weapon, body.part),
    part: body.part,
  });
}

/** How hard someone strikes with what they hold, null when that is not known. */
function blowWith(held: HandWeapon | undefined): { weapon: HandWeapon; damage: number } | null {
  const butt = held === undefined ? null : buttOf(held);
  return held === undefined || butt === null ? null : { weapon: held, damage: butt.damage };
}

function meansOf(weapon: Weapon, part: BodyPart): KillMeans {
  if (weapon === Weapon.butt) {
    return KillMeans.struck;
  }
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
    bursts: harms.flatMap(({ bursts }) => bursts),
  };
}
