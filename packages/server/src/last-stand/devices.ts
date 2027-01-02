import { Weapon } from "@rookmarch/shared/combat/arsenal";
import {
  BELL_TICKS,
  DEVICE_TRAITS,
  DeviceKind,
  partsBackFrom,
  type StandDevice,
  spotInReach,
  TAKING_DOWN_TICKS,
  WIRE,
} from "@rookmarch/shared/last-stand/devices";
import type { BuildSpot } from "@rookmarch/shared/last-stand/positions";
import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import { groundedAt } from "@rookmarch/shared/maps/stage";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { GUN_TRAITS, GunKind } from "@rookmarch/shared/vehicles/fixed-gun";

import { type Battle, FIRST_FOE_ID } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Combatant, Injury, Shooter } from "../match/projectiles.ts";
import type { Horde } from "../night/horde.ts";
import type { Zombie } from "../night/zombie.ts";

/** Barrels can be hit. Their ids come after those of all of the dead. */
const FIRST_BARREL_ID = FIRST_FOE_ID + 0x1_00;
/** Wire bites this often, and takes that share of the health that is common. It lasts for so many bites. */
const BITE = { every: TICKS_PER_SECOND / 4, share: 0.05, lasts: 160, byOx: 9 } as const;
/** What fuel does at once to whoever is near, besides the fire: as a share of the common health, and to people. */
const BLAST = { metres: 4.5, share: 1.3, people: 45 } as const;
/** Where it burns after that, to the side and ahead, in metres. */
const FIRES: readonly FlatPlace[] = [
  [-2.2, 0],
  [2.2, 0],
  [0, 2.2],
];
/** Nobody takes anything down while they help a friend this near to them. */
const HELP_METRES = 2.4;
/** What stands ahead of its spot stands no further above or below it than this, and not on a roof. In metres. */
const LEVEL_METRES = 0.9;

type Standing = {
  spot: number;
  kind: DeviceKind;
  owner: Shooter;
  place: Position;
  /** One metre straight ahead, flat. */
  ahead: FlatPlace;
  condition: number;
  readyAt: number;
  /** Null for all but a machine gun. */
  gunId: number | null;
};

/** What people have set up around the positions. */
export class Devices {
  readonly #battle: Battle;
  readonly #horde: Horde;
  readonly #spots: readonly BuildSpot[];
  readonly #standing = new Map<number, Standing>();
  /** For how long each person has held the key. */
  readonly #holding = new Map<number, number>();
  parts: number;

  constructor(battle: Battle, horde: Horde, spots: readonly BuildSpot[], parts: number) {
    this.#battle = battle;
    this.#horde = horde;
    this.#spots = spots;
    this.parts = parts;
  }

  get all(): StandDevice[] {
    return Array.from(this.#standing.values(), ({ spot, kind, place, condition, readyAt }) => {
      return { spot, kind, place, condition, readyAt };
    });
  }

  /** What there is to shoot at. */
  get targets(): Combatant[] {
    return Array.from(this.#standing.values())
      .filter(({ kind }) => kind === DeviceKind.barrel)
      .map(({ spot, place }) => {
        const shape = { isCrouched: true, size: 1, extras: [] };
        return { id: FIRST_BARREL_ID + spot, team: null, feet: place, yaw: 0, isSheltered: false, ...shape };
      });
  }

  /** Sets something up at a spot. False if that cannot be done. */
  build(builder: Fighter, spot: number, kind: DeviceKind): boolean {
    const { price, ahead } = DEVICE_TRAITS[kind];
    const site = this.#spots[spot];
    const canWork = builder.isAlive && !builder.isDown && builder.berth === null;
    if (site === undefined || !canWork || this.#standing.has(spot) || price > this.parts) {
      return false;
    }
    if (spotInReach(this.#spots, builder.soldier.body.feet) !== spot) {
      return false;
    }
    const { team, id } = builder;
    const [aheadX, , aheadZ] = directionOf(site.yaw, 0);
    const gunId = kind === DeviceKind.machineGun ? this.#battle.setUpGun(GunKind.machineGun, team, site) : null;
    this.parts -= price;
    this.#standing.set(spot, {
      ...{ spot, kind, gunId, condition: 1, readyAt: 0, ahead: [aheadX, aheadZ] },
      owner: { id, team, tankId: null },
      place: this.#placeAhead(site.at, [aheadX, aheadZ], ahead),
    });
    return true;
  }

  /** So far ahead of a spot, or nearer to it if a wall is in the way. */
  #placeAhead(at: FlatPlace, ahead: FlatPlace, most: number): Position {
    const { world } = this.#battle.stage;
    const spot = groundedAt(world, at);
    let place = spot;
    for (let metres = 1; metres <= most; metres += 1) {
      const next = groundedAt(world, [at[0] + ahead[0] * metres, at[1] + ahead[1] * metres]);
      if (Math.abs(next[1] - spot[1]) > LEVEL_METRES + metres * LEVEL_METRES * 0.1) {
        break;
      }
      place = next;
    }
    return place;
  }

  /** Somebody has hit something that is none of the dead. True if it was one of these. */
  hit({ victimId, shooter }: Injury): boolean {
    const barrel = this.#standing.get(victimId - FIRST_BARREL_ID);
    if (barrel?.kind === DeviceKind.barrel) {
      this.#blowUp(barrel, shooter);
    }
    return victimId >= FIRST_BARREL_ID;
  }

  /** Lets a tick pass. True when anything of it is news. */
  step(): boolean {
    const count = this.#standing.size;
    const isWorked = this.#battle.fighters.map((fighter) => this.#letWork(fighter)).includes(true);
    for (const zombie of this.#horde.zombies) {
      zombie.isSnagged = false;
    }
    let isWorn = false;
    for (const device of Array.from(this.#standing.values())) {
      if (device.kind === DeviceKind.wire) {
        isWorn = this.#snag(device) || isWorn;
      } else if (device.gunId !== null) {
        isWorn = this.#inspect(device, device.gunId) || isWorn;
      }
    }
    return isWorked || isWorn || count !== this.#standing.size;
  }

  /** A press of the key rings a bell. Whoever holds it takes down what stands there. */
  #letWork(fighter: Fighter): boolean {
    const { id, isUsing, isDown, soldier } = fighter;
    const ticks = isUsing && !isDown ? (this.#holding.get(id) ?? 0) + 1 : 0;
    this.#holding.set(id, ticks);
    if (ticks !== 1 && ticks !== TAKING_DOWN_TICKS) {
      return false;
    }
    const device = this.#standing.get(spotInReach(this.#spots, soldier.body.feet) ?? -1);
    if (device === undefined || this.#isHelping(fighter)) {
      return false;
    }
    if (ticks === TAKING_DOWN_TICKS) {
      return this.#takeDown(device, fighter);
    }
    return this.#ring(device);
  }

  #isHelping(fighter: Fighter): boolean {
    const [x, y, z] = fighter.soldier.body.feet;
    return this.#battle.fighters.some(({ isDown, soldier: { body } }) => {
      return isDown && Math.hypot(body.feet[0] - x, body.feet[1] - y, body.feet[2] - z) < HELP_METRES;
    });
  }

  #ring(device: Standing): boolean {
    const { tick } = this.#battle;
    if (device.kind !== DeviceKind.bell || tick < device.readyAt) {
      return false;
    }
    device.readyAt = tick + BELL_TICKS.rings + BELL_TICKS.rests;
    this.#horde.lure(device.place, BELL_TICKS.rings);
    return true;
  }

  /** Nobody takes a gun away from somebody else who fires it. */
  #takeDown(device: Standing, { id }: Fighter): boolean {
    if (device.gunId !== null && !this.#battle.takeDownGun(device.gunId, id)) {
      return false;
    }
    this.#standing.delete(device.spot);
    this.parts += partsBackFrom(device);
    return true;
  }

  /** Whoever is in the wire comes on slowly and bleeds. True when it has worn visibly. */
  #snag(wire: Standing): boolean {
    const caught = Array.from(this.#horde.zombies).filter(({ feet }) => isInWire(wire, feet));
    for (const zombie of caught) {
      zombie.isSnagged = zombie.kind !== ZombieKind.ox;
    }
    if (caught.length === 0 || this.#battle.tick % BITE.every !== 0) {
      return false;
    }
    for (const zombie of caught) {
      wire.condition -= (zombie.kind === ZombieKind.ox ? BITE.byOx : 1) / BITE.lasts;
      this.#hurt(zombie, { shooter: wire.owner, from: wire.place, share: BITE.share, means: KillMeans.shot });
    }
    if (wire.condition <= 0) {
      this.#standing.delete(wire.spot);
    }
    return true;
  }

  /** True when a gun is worse off than before, or better. */
  #inspect(device: Standing, gunId: number): boolean {
    const gun = this.#battle.vehicles.guns.find(({ id }) => id === gunId);
    const condition = gun === undefined ? 0 : gun.health / GUN_TRAITS[gun.kind].health;
    const hasChanged = condition !== device.condition;
    device.condition = condition;
    return hasChanged;
  }

  #blowUp(barrel: Standing, shooter: Shooter): void {
    // First of all, or the fire would set it off again.
    this.#standing.delete(barrel.spot);
    const { place, ahead } = barrel;
    const [x, y, z] = place;
    const culprit = shooter.id < FIRST_FOE_ID ? shooter : barrel.owner;
    for (const zombie of Array.from(this.#horde.zombies)) {
      if (metresBetween(zombie.feet, place) < BLAST.metres) {
        this.#hurt(zombie, { shooter: culprit, from: place, share: BLAST.share, means: KillMeans.blast });
      }
    }
    for (const { id, isAlive, soldier } of this.#battle.fighters) {
      if (isAlive && metresBetween(soldier.body.feet, place) < BLAST.metres) {
        const wound = { means: KillMeans.blast, weapon: null, part: null };
        this.#battle.injure({ shooter: culprit, from: place, victimId: id, damage: BLAST.people, ...wound });
      }
    }
    for (const [aside, on] of FIRES) {
      const fire: Position = [x + ahead[0] * on - ahead[1] * aside, y + 0.3, z + ahead[1] * on + ahead[0] * aside];
      this.#battle.explodeFor(culprit, Weapon.molotov, fire);
    }
  }

  #hurt(
    zombie: Zombie,
    { shooter, from, share, means }: Pick<Injury, "shooter" | "from" | "means"> & { share: number },
  ): void {
    const damage = this.#horde.commonHealth * share;
    this.#battle.injure({
      ...{ shooter, from, damage, means, weapon: null, part: null },
      victimId: FIRST_FOE_ID + zombie.id,
    });
  }
}

function isInWire({ place, ahead }: Standing, [x, y, z]: Position): boolean {
  const [byX, byZ] = [x - place[0], z - place[2]];
  const along = Math.abs(byX * ahead[0] + byZ * ahead[1]);
  const across = Math.abs(byX * ahead[1] - byZ * ahead[0]);
  return along < WIRE.depth / 2 && across < WIRE.width / 2 && Math.abs(y - place[1]) < 1.5;
}

function metresBetween([x, y, z]: Position, to: Position): number {
  return Math.hypot(to[0] - x, to[1] - y, to[2] - z);
}
