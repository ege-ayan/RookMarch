import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { type Bullet, bulletTowards } from "@rookmarch/shared/combat/bullet";
import { directionOf, lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { isThrown } from "@rookmarch/shared/vehicles/vehicle-fire";

/** Metres. */
type StreakLook = { width: number; length: number; isGlowing: boolean };

const RIFLE: StreakLook = { width: 0.035, length: 5, isGlowing: true };
const SMALL: StreakLook = { width: 0.03, length: 2.5, isGlowing: true };
const PELLET: StreakLook = { width: 0.024, length: 1.1, isGlowing: true };
const ROCKET: StreakLook = { width: 0.13, length: 0.7, isGlowing: true };
const BLADE: StreakLook = { width: 0, length: 0, isGlowing: false };
const THROWN: StreakLook = { width: 0.11, length: 0.15, isGlowing: false };

/** What each weapon sends through the air. */
export const STREAKS: Readonly<Record<Weapon, StreakLook>> = {
  [Weapon.garand]: RIFLE,
  [Weapon.gewehr43]: RIFLE,
  [Weapon.springfield]: RIFLE,
  [Weapon.kar98k]: RIFLE,
  [Weapon.springfieldScoped]: RIFLE,
  [Weapon.kar98kScoped]: RIFLE,
  [Weapon.thompson]: SMALL,
  [Weapon.mp40]: SMALL,
  [Weapon.colt]: SMALL,
  [Weapon.luger]: SMALL,
  [Weapon.trenchGun]: PELLET,
  [Weapon.drilling]: PELLET,
  [Weapon.bar]: { width: 0.04, length: 5, isGlowing: true },
  [Weapon.mg42]: { width: 0.04, length: 5, isGlowing: true },
  [Weapon.bazooka]: ROCKET,
  [Weapon.panzerschreck]: ROCKET,
  [Weapon.spade]: BLADE,
  [Weapon.knife]: BLADE,
  [Weapon.grenade]: THROWN,
  [Weapon.smokeGrenade]: THROWN,
  [Weapon.ammoBox]: { width: 0.3, length: 0.45, isGlowing: false },
  [Weapon.machineGun]: { width: 0.045, length: 4, isGlowing: true },
  [Weapon.cannon]: { width: 0.12, length: 5, isGlowing: true },
  [Weapon.wingGuns]: { width: 0.09, length: 7, isGlowing: true },
  [Weapon.bomb]: { width: 0.36, length: 1.5, isGlowing: false },
  [Weapon.flak]: { width: 0.13, length: 6, isGlowing: true },
};

/** Where the muzzle of a rifle is seen, in metres from the eyes. */
const Muzzle = {
  hip: { right: 0.15, up: -0.13, ahead: 1.2 },
  aimed: { right: 0, up: -0.06, ahead: 1.1 },
  others: { right: 0.1, up: -0.18, ahead: 1.2 },
} as const;

/** How much shorter other weapons are than a rifle, in metres. */
const SHORTER_METRES = new Map<Weapon, number>([
  [Weapon.thompson, 0.32],
  [Weapon.mp40, 0.34],
  [Weapon.colt, 0.55],
  [Weapon.luger, 0.52],
  [Weapon.trenchGun, 0.18],
  [Weapon.drilling, 0.2],
]);

/** Someone who fires: whether it is the player at this computer, and whether they aim. */
export type Marksman = { id: number; isOwn: boolean; isAiming: boolean };

/** Where a shot is seen to come from that someone fires from their hands, whose eyes are there. */
export function muzzleOf({ isOwn, isAiming }: Marksman, { weapon, position, velocity }: Bullet): Position {
  const { yaw, pitch } = lookAlong(velocity);
  const own = isAiming ? Muzzle.aimed : Muzzle.hip;
  const { right, up, ahead: aheadOfLong } = isOwn ? own : Muzzle.others;
  const ahead = aheadOfLong - (SHORTER_METRES.get(weapon) ?? 0);
  const [aheadX, aheadY, aheadZ] = directionOf(yaw, pitch);
  const [x, y, z] = position;
  return [
    x + aheadX * ahead + Math.cos(yaw) * right,
    y + aheadY * ahead + up,
    z + aheadZ * ahead - Math.sin(yaw) * right,
  ];
}

/** Whether nothing flashes when it is used. */
export function hasNoMuzzle(weapon: Weapon): boolean {
  return weapon === Weapon.bomb || isThrown(weapon) || ARSENAL[weapon].isBlade;
}

/** All pellets of a shot. The server tells only the first of what others fire, so the rest are made up. */
export function pelletsOf(bullets: readonly Bullet[]): readonly Bullet[] {
  const [first] = bullets;
  if (first === undefined || bullets.length >= ARSENAL[first.weapon].pellets) {
    return bullets;
  }
  const { weapon, position, velocity } = first;
  const { yaw, pitch } = lookAlong(velocity);
  const stray = (): number => (Math.random() + Math.random() - 1) * ARSENAL[weapon].spread.aimed;
  const others = Array.from({ length: ARSENAL[weapon].pellets - 1 }, () =>
    bulletTowards(weapon, position, yaw + stray(), pitch + stray()),
  );
  return [first, ...others];
}
