import { Weapon } from "@rookmarch/shared/combat/arsenal";
import {
  BELL_TICKS,
  DEVICE_PRICES,
  DeviceKind,
  deviceInReach,
  partsBackFrom,
  type StandDevice,
  TAKING_DOWN_TICKS,
  WIRE,
} from "@rookmarch/shared/last-stand/devices";
import { HELP_METRES } from "@rookmarch/shared/last-stand/fate";
import { Find } from "@rookmarch/shared/last-stand/finds";
import { type BuildOrder, floorNear, hindranceAt, isInArmsReach } from "@rookmarch/shared/last-stand/placing";
import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import { groundedAt } from "@rookmarch/shared/maps/stage";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { KillMeans, NO_SHOOTER } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { GUN_TRAITS, GunKind } from "@rookmarch/shared/vehicles/fixed-gun";

import { type Battle, FIRST_FOE_ID } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Combatant, Injury, Shooter } from "../match/projectiles.ts";
import type { Horde } from "../night/horde.ts";
import type { Zombie } from "../night/zombie.ts";
import type { Rucksacks } from "./rucksacks.ts";

/** Barrels can be hit. Their ids come after those of all of the dead. */
const FIRST_BARREL_ID = FIRST_FOE_ID + 0x1_00;
/** Wire bites this often, and takes that share of the health that is common. It lasts for so many bites. */
const BITE = { every: TICKS_PER_SECOND / 4, share: 0.05, lasts: 160, lastsByPliers: 320, byOx: 9 } as const;
/** What fuel does at once to whoever is near, besides the fire: as a share of the common health, and to people. */
const BLAST = { metres: 4.5, share: 1.3, people: 45 } as const;
/** Where it burns after that, to the side and ahead, in metres. */
const FIRES: readonly FlatPlace[] = [
  [-2.2, 0],
  [2.2, 0],
  [0, 2.2],
];
/** What stands further away than this from the next position is left behind, in metres. */
const LEFT_BEHIND_METRES = 50;

type Standing = {
  id: number;
  kind: DeviceKind;
  owner: Shooter;
  place: Position;
  yaw: number;
  /** One metre straight ahead, flat. */
  ahead: FlatPlace;
  condition: number;
  /** How many bites it lasts if it is wire. */
  bites: number;
  readyAt: number;
  /** Null for all but a machine gun. */
  gunId: number | null;
};

/** What people have set up, wherever they wanted it. */
export class Devices {
  readonly #battle: Battle;
  readonly #horde: Horde;
  readonly #standing = new Map<number, Standing>();
  /** For how long each person has held the key. */
  readonly #holding = new Map<number, number>();
  parts: number;
  readonly #rucksacks: Rucksacks;

  constructor(battle: Battle, horde: Horde, rucksacks: Rucksacks, parts: number) {
    this.#rucksacks = rucksacks;
    this.#battle = battle;
    this.#horde = horde;
    this.parts = parts;
  }

  get all(): StandDevice[] {
    return Array.from(this.#standing.values(), ({ id, kind, place, yaw, condition, readyAt }) => {
      return { id, kind, place, yaw, condition, readyAt };
    });
  }

  /** What there is to shoot at. */
  get targets(): Combatant[] {
    return Array.from(this.#standing.values())
      .filter(({ kind }) => kind === DeviceKind.barrel)
      .map(({ id, place }) => {
        const shape = { isCrouched: true, size: 1, extras: [] };
        return { id: FIRST_BARREL_ID + id, team: null, feet: place, yaw: 0, isSheltered: false, ...shape };
      });
  }

  /** Sets something up. False if that cannot be done. */
  build(builder: Fighter, { kind, place, yaw }: BuildOrder): boolean {
    const price = DEVICE_PRICES[kind];
    const canWork = builder.isAlive && !builder.isDown && builder.berth === null;
    const { world } = this.#battle.stage;
    const isFit = isInArmsReach(builder.soldier.body.feet, place) && hindranceAt(world, this.all, place) === null;
    if (!(canWork && isFit) || price > this.parts) {
      return false;
    }
    const { team, id: playerId } = builder;
    const isGun = kind === DeviceKind.machineGun;
    const gunId = isGun ? this.#battle.setUpGun(GunKind.machineGun, team, { place, yaw }) : null;
    const [aheadX, , aheadZ] = directionOf(yaw, 0);
    const id = this.#freeId;
    this.parts -= price;
    this.#standing.set(id, {
      ...{ id, kind, place, yaw, gunId, condition: 1, readyAt: 0, ahead: [aheadX, aheadZ] },
      owner: { id: playerId, team, tankId: null },
      bites: this.#rucksacks.has(playerId, Find.pliers) ? BITE.lastsByPliers : BITE.lasts,
    });
    return true;
  }

  /** Forgets what stands too far from that place to be of any use there. */
  leaveBehind([x, z]: FlatPlace): void {
    for (const { id, place, gunId, owner } of Array.from(this.#standing.values())) {
      const isFar = Math.hypot(place[0] - x, place[2] - z) > LEFT_BEHIND_METRES;
      if (isFar && (gunId === null || this.#battle.takeDownGun(gunId, owner.id))) {
        this.#standing.delete(id);
      }
    }
  }

  /** Somebody has left. What they have set up stays, but is no work of whoever gets their number next. */
  forget(playerId: number): void {
    this.#holding.delete(playerId);
    for (const device of this.#standing.values()) {
      if (device.owner.id === playerId) {
        device.owner = { ...device.owner, id: NO_SHOOTER };
      }
    }
  }

  /** What has lost the ground below it falls down. */
  settle(): void {
    for (const device of this.#standing.values()) {
      const [x, y, z] = device.place;
      const { world } = this.#battle.stage;
      // The next floor may be far below, as in a house that has lost one.
      device.place = floorNear(world, [x, z], y) ?? groundedAt(world, [x, z]);
    }
  }

  get #freeId(): number {
    let id = 0;
    while (this.#standing.has(id)) {
      id += 1;
    }
    return id;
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
    const device = deviceInReach(Array.from(this.#standing.values()), soldier.body.feet);
    if (device === null || this.#isHelping(fighter)) {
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

  /** Nobody takes a gun away from somebody else who fires it. True when there is news of it. */
  #takeDown(device: Standing, { id }: Fighter): boolean {
    if (device.gunId !== null) {
      // It may have been hit since the last tick, and gives back less then.
      const isWorn = this.#inspect(device, device.gunId);
      if (!this.#battle.takeDownGun(device.gunId, id)) {
        return isWorn;
      }
    }
    this.#standing.delete(device.id);
    this.parts += partsBackFrom(device, this.#rucksacks.findsOf(id));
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
      wire.condition -= (zombie.kind === ZombieKind.ox ? BITE.byOx : 1) / wire.bites;
      this.#hurt(zombie, { shooter: wire.owner, from: wire.place, share: BITE.share, means: KillMeans.shot });
    }
    if (wire.condition <= 0) {
      this.#standing.delete(wire.id);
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
    this.#standing.delete(barrel.id);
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
