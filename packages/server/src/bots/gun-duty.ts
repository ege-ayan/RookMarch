import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { eyesOf } from "@rookmarch/shared/combat/soldier";
import { shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import type { GunPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import { type FixedGunWeapon, GUN_TRAITS, gunnerHeight } from "@rookmarch/shared/vehicles/fixed-gun";

import { type Aim, lookToHit } from "./aim.ts";
import { nearest, type Prey, peopleAsPrey, tanksAsPrey } from "./prey.ts";
import { isFriendInTheWay, isInSight, metresBetween, type Scene } from "./scene.ts";
import type { Trigger } from "./trigger.ts";

/** Metres. */
const SIGHT = { people: 120, tanks: 230 } as const;
const LOOK_TICKS = 10;
/** A shot is worth it within this many metres of the target, or within so many radians. */
const MISS_METRES = 0.8;
const GOOD_ENOUGH = 0.012;
/** Whoever has had nothing to shoot at for so long leaves a gun that stands where it is. */
const PATIENCE_TICKS = TICKS_PER_SECOND * 12;

type Gunner = { id: number; team: Team };
type Keys = Pick<PlayerInput, "fire" | "use" | "aim">;

/** A bot at a machine gun, in the hatch of a tank or behind sandbags, or at a gun against tanks. */
export class GunDuty {
  readonly #reactionTicks: number;
  readonly #trigger: Trigger;
  #prey: (Prey & { since: number }) | null = null;
  #idleSince: number | null = null;

  constructor(reactionTicks: number, trigger: Trigger) {
    this.#reactionTicks = reactionTicks;
    this.#trigger = trigger;
  }

  /** What the gunner does in this tick. `gun` is null in the hatch of a tank, which they leave with its driver. */
  serve(scene: Scene, gunner: Gunner, gun: GunPose | null, aim: Aim): Keys {
    const { tick, people } = scene;
    const own = people.find(({ id }) => id === gunner.id);
    if (own === undefined) {
      return { fire: false, use: false, aim: true };
    }
    const [x, y, z] = own.feet;
    const eyes: Position = gun === null ? eyesOf(own) : [x, y + gunnerHeight(gun.kind, aim.look.pitch), z];
    this.#watch(scene, gunner, gun, eyes);
    const prey = this.#prey;
    if (prey === null) {
      this.#idleSince ??= tick;
      const isBored = gun !== null && tick - this.#idleSince > PATIENCE_TICKS;
      return { fire: false, use: isBored && tick % 10 === 0, aim: true };
    }
    this.#idleSince = null;
    const weapon = weaponOf(gun);
    const metres = metresBetween(eyes, prey.place);
    const practice = tick - prey.since;
    const wanted = lookToHit(weapon, eyes, prey.place, prey.velocity);
    aim.turnTo(wanted, practice);
    const isOnTarget =
      practice > this.#reactionTicks && aim.isWithin(wanted, Math.max(GOOD_ENOUGH, MISS_METRES / metres));
    const isClear = !(scene.hasFriendlyFire && isFriendInTheWay(scene, gunner, eyes, prey.place));
    return { fire: isOnTarget && isClear && this.#trigger.pull(weapon, metres, tick), use: false, aim: true };
  }

  #watch(scene: Scene, { id, team }: Gunner, gun: GunPose | null, eyes: Position): void {
    const tanks = weaponOf(gun) === Weapon.heavyCannon ? tanksAsPrey(scene, team) : [];
    const all = [
      ...nearest(eyes, SIGHT.tanks * scene.clarity, tanks),
      ...nearest(eyes, SIGHT.people * scene.clarity, peopleAsPrey(scene, team)),
    ];
    const known = this.#prey;
    if ((scene.tick + id) % LOOK_TICKS !== 0) {
      const same = all.find((prey) => prey.id === known?.id);
      this.#prey = same === undefined || known === null ? null : { ...same, since: known.since };
      return;
    }
    const found = all.find(({ place }) => isInArc(gun, eyes, place) && isInSight(scene, eyes, place));
    const since = found !== undefined && found.id === known?.id ? known.since : scene.tick;
    this.#prey = found === undefined ? null : { ...found, since };
  }
}

function weaponOf(gun: GunPose | null): FixedGunWeapon {
  return gun === null ? Weapon.machineGun : GUN_TRAITS[gun.kind].weapon;
}

/** Whether a gun can be turned to a place. From a hatch every way is open. */
export function isInArc(gun: Pick<GunPose, "kind" | "yaw"> | null, from: Position, [x, , z]: Position): boolean {
  const arc = gun === null ? null : GUN_TRAITS[gun.kind].arc;
  return gun === null || arc === null || Math.abs(shortestTurn(gun.yaw, Math.atan2(from[0] - x, from[2] - z))) < arc;
}
