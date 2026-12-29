import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { type Bullet, bulletTowards } from "@rookmarch/shared/combat/bullet";
import { directionOf, lookAlong } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { isBomb, isThrown } from "@rookmarch/shared/vehicles/vehicle-fire";

import { Glow } from "../scene/effects/effects-view.ts";

/** Metres. */
type StreakLook = { width: number; length: number; glow: Glow };

const RIFLE: StreakLook = { width: 0.035, length: 5, glow: Glow.warm };
const SMALL: StreakLook = { width: 0.03, length: 2.5, glow: Glow.warm };
const PELLET: StreakLook = { width: 0.024, length: 1.1, glow: Glow.warm };
const ROCKET: StreakLook = { width: 0.13, length: 0.7, glow: Glow.warm };
const BLADE: StreakLook = { width: 0, length: 0, glow: Glow.none };
const THROWN: StreakLook = { width: 0.11, length: 0.15, glow: Glow.none };

const HEAVY_BULLET: StreakLook = { width: 0.09, length: 7, glow: Glow.warm };
const WING_SHELL: StreakLook = { width: 0.12, length: 6, glow: Glow.warm };
const LIGHT_SHELL: StreakLook = { width: 0.05, length: 3, glow: Glow.warm };
const SMALL_BOMB: StreakLook = { width: 0.28, length: 1.1, glow: Glow.none };
const BOMB: StreakLook = { width: 0.36, length: 1.5, glow: Glow.none };
const HEAVY_BOMB: StreakLook = { width: 0.55, length: 2.2, glow: Glow.none };
const NOTHING: StreakLook = { width: 0, length: 0, glow: Glow.none };

/** What each weapon sends through the air. */
const STREAKS: Readonly<Record<Weapon, StreakLook>> = {
  [Weapon.garand]: RIFLE,
  [Weapon.gewehr43]: RIFLE,
  [Weapon.springfieldScoped]: RIFLE,
  [Weapon.kar98kScoped]: RIFLE,
  [Weapon.thompson]: SMALL,
  [Weapon.mp40]: SMALL,
  [Weapon.colt]: SMALL,
  [Weapon.luger]: SMALL,
  [Weapon.trenchGun]: PELLET,
  [Weapon.drilling]: PELLET,
  [Weapon.svt40]: RIFLE,
  [Weapon.mosinScoped]: RIFLE,
  [Weapon.ppsh]: SMALL,
  [Weapon.tokarev]: SMALL,
  [Weapon.tozB]: PELLET,
  [Weapon.dp27]: { width: 0.04, length: 5, glow: Glow.warm },
  [Weapon.ptrs]: { width: 0.07, length: 9, glow: Glow.warm },
  [Weapon.bar]: { width: 0.04, length: 5, glow: Glow.warm },
  [Weapon.mg42]: { width: 0.04, length: 5, glow: Glow.warm },
  [Weapon.bazooka]: ROCKET,
  [Weapon.panzerschreck]: ROCKET,
  [Weapon.spade]: BLADE,
  [Weapon.knife]: BLADE,
  [Weapon.grenade]: THROWN,
  [Weapon.smokeGrenade]: THROWN,
  [Weapon.ammoBox]: { width: 0.3, length: 0.45, glow: Glow.none },
  [Weapon.machineGun]: { width: 0.045, length: 4, glow: Glow.warm },
  [Weapon.heavyCannon]: { width: 0.15, length: 6, glow: Glow.warm },
  [Weapon.shermanGun]: { width: 0.12, length: 5, glow: Glow.warm },
  [Weapon.panzer4Gun]: { width: 0.12, length: 6, glow: Glow.warm },
  [Weapon.t34Gun]: { width: 0.13, length: 5, glow: Glow.warm },
  [Weapon.pershingGun]: { width: 0.15, length: 6, glow: Glow.warm },
  [Weapon.tigerGun]: { width: 0.15, length: 8, glow: Glow.warm },
  [Weapon.is2Gun]: { width: 0.22, length: 6, glow: Glow.warm },
  [Weapon.skinkGuns]: LIGHT_SHELL,
  [Weapon.wirbelwindGuns]: LIGHT_SHELL,
  [Weapon.zsu37Gun]: { width: 0.11, length: 5, glow: Glow.warm },
  [Weapon.mustangGuns]: HEAVY_BULLET,
  [Weapon.lightningGuns]: HEAVY_BULLET,
  [Weapon.dauntlessGuns]: HEAVY_BULLET,
  [Weapon.messerschmittGuns]: WING_SHELL,
  [Weapon.yak9Guns]: WING_SHELL,
  [Weapon.fockeWulfGuns]: WING_SHELL,
  [Weapon.la5Guns]: WING_SHELL,
  [Weapon.stukaGuns]: { width: 0.06, length: 5, glow: Glow.warm },
  [Weapon.il2Guns]: { width: 0.15, length: 7, glow: Glow.warm },
  [Weapon.mustangBomb]: BOMB,
  [Weapon.messerschmittBomb]: BOMB,
  [Weapon.yak9Bomb]: SMALL_BOMB,
  [Weapon.il2Bomb]: SMALL_BOMB,
  [Weapon.dauntlessBomb]: HEAVY_BOMB,
  [Weapon.stukaBomb]: HEAVY_BOMB,
  [Weapon.charge]: NOTHING,
  [Weapon.ram]: NOTHING,
  [Weapon.horns]: NOTHING,
  [Weapon.bile]: NOTHING,
  [Weapon.ironGun]: { width: 0.34, length: 1.6, glow: Glow.warm },
  [Weapon.flak]: { width: 0.13, length: 6, glow: Glow.warm },
  [Weapon.owen]: SMALL,
  [Weapon.piat]: { width: 0.16, length: 0.5, glow: Glow.none },
  [Weapon.welrod]: { width: 0.015, length: 0.8, glow: Glow.none },
  [Weapon.mg34]: { width: 0.04, length: 5, glow: Glow.warm },
  [Weapon.beretta38]: SMALL,
  [Weapon.p38]: SMALL,
  [Weapon.volkssturmgewehr]: RIFLE,
  [Weapon.avs36]: RIFLE,
  [Weapon.fedorov]: RIFLE,
  [Weapon.pps43]: SMALL,
  [Weapon.maximTokarev]: { width: 0.045, length: 6, glow: Glow.warm },
  [Weapon.nagant]: SMALL,
  [Weapon.obrez]: RIFLE,
  [Weapon.quadMaxim]: { width: 0.045, length: 4, glow: Glow.warm },
  [Weapon.medicineBox]: { width: 0.3, length: 0.45, glow: Glow.none },
  [Weapon.repairKit]: NOTHING,
  [Weapon.sandbags]: NOTHING,
  [Weapon.signalSmoke]: THROWN,
  [Weapon.bouncingMine]: { width: 0.16, length: 0.16, glow: Glow.none },
  [Weapon.airStrike]: BOMB,
  [Weapon.mineBurst]: NOTHING,
  [Weapon.sten]: SMALL,
  [Weapon.greaseGun]: SMALL,
  [Weapon.m1Carbine]: SMALL,
  [Weapon.webley]: SMALL,
  [Weapon.mauserC96]: SMALL,
  [Weapon.sawnOff]: PELLET,
  [Weapon.stg44]: RIFLE,
  [Weapon.fg42]: RIFLE,
  [Weapon.bren]: { width: 0.04, length: 5, glow: Glow.warm },
  [Weapon.browning]: { width: 0.045, length: 6, glow: Glow.warm },
  [Weapon.auto5]: PELLET,
  [Weapon.panzerfaust]: { width: 0.2, length: 0.8, glow: Glow.warm },
  [Weapon.grenadePistol]: { width: 0.09, length: 0.35, glow: Glow.warm },
  [Weapon.axe]: BLADE,
  [Weapon.sabre]: BLADE,
  [Weapon.sledgehammer]: BLADE,
  [Weapon.pitchfork]: BLADE,
  [Weapon.flamethrower]: { width: 0.2, length: 0.75, glow: Glow.fire },
  [Weapon.arcLamp]: { width: 0.09, length: 9, glow: Glow.lightning },
  [Weapon.icebox]: { width: 0.14, length: 0.7, glow: Glow.frost },
  [Weapon.thunderBell]: { width: 0.05, length: 1.6, glow: Glow.moon },
  [Weapon.nailer]: { width: 0.03, length: 0.5, glow: Glow.steel },
  [Weapon.turnipGun]: { width: 0.24, length: 0.24, glow: Glow.moon },
  [Weapon.sawmill]: { width: 0.5, length: 0.5, glow: Glow.steel },
  [Weapon.pocket88]: { width: 0.16, length: 7, glow: Glow.warm },
  [Weapon.scythe]: BLADE,
  [Weapon.moonbeam]: { width: 0.1, length: 14, glow: Glow.moon },
  [Weapon.pocketOrgan]: { width: 0.1, length: 0.6, glow: Glow.warm },
  [Weapon.beehive]: { width: 0.06, length: 0.09, glow: Glow.honey },
  [Weapon.molotov]: { width: 0.13, length: 0.2, glow: Glow.fire },
  [Weapon.alarmClock]: { width: 0.16, length: 0.16, glow: Glow.warm },
  [Weapon.clockwork]: NOTHING,
  [Weapon.barrage]: { width: 0.16, length: 1.4, glow: Glow.warm },
  [Weapon.blockbuster]: { width: 0.8, length: 3, glow: Glow.none },
  [Weapon.grapeshot]: { width: 0.05, length: 1.6, glow: Glow.warm },
  [Weapon.clockGun]: { width: 0.05, length: 4, glow: Glow.warm },
  [Weapon.berthaGun]: { width: 0.5, length: 1.9, glow: Glow.warm },
  [Weapon.satchel]: { width: 0.36, length: 0.4, glow: Glow.none },
  [Weapon.musket]: { width: 0.07, length: 0.7, glow: Glow.warm },
  [Weapon.spark]: { width: 0.09, length: 4, glow: Glow.lightning },
  [Weapon.gob]: { width: 0.3, length: 0.36, glow: Glow.green },
};

/** Every so many rounds of a gun one burns brightly, so that whoever fires it at something fast sees where they go. */
type Tracer = { every: number; look: StreakLook };

const GREEN: Tracer = { every: 2, look: { width: 0.16, length: 8, glow: Glow.green } };
const RED_TRACER: Tracer = { every: 2, look: { width: 0.2, length: 16, glow: Glow.fire } };
const GREEN_TRACER: Tracer = { every: 2, look: { width: 0.2, length: 16, glow: Glow.green } };
const WHITE_TRACER: Tracer = { every: 2, look: { width: 0.2, length: 16, glow: Glow.warm } };

/** Each country fills its belts for aircraft with a colour of its own. */
const TRACERS: ReadonlyMap<Weapon, Tracer> = new Map([
  [Weapon.skinkGuns, GREEN],
  [Weapon.wirbelwindGuns, GREEN],
  [Weapon.zsu37Gun, GREEN],
  [Weapon.mustangGuns, RED_TRACER],
  [Weapon.lightningGuns, RED_TRACER],
  [Weapon.dauntlessGuns, RED_TRACER],
  [Weapon.messerschmittGuns, WHITE_TRACER],
  [Weapon.fockeWulfGuns, WHITE_TRACER],
  [Weapon.stukaGuns, WHITE_TRACER],
  [Weapon.yak9Guns, GREEN_TRACER],
  [Weapon.la5Guns, GREEN_TRACER],
  [Weapon.il2Guns, GREEN_TRACER],
  [Weapon.quadMaxim, { every: 4, look: { width: 0.09, length: 8, glow: Glow.green } }],
]);

/** `number` counts the shots of someone. */
export function streakOf(weapon: Weapon, number: number): StreakLook {
  const tracer = TRACERS.get(weapon);
  return tracer !== undefined && number % tracer.every === 0 ? tracer.look : STREAKS[weapon];
}

/** Where the muzzle of a rifle is seen, in metres from the eyes. */
const Muzzle = {
  hip: { right: 0.15, up: -0.13, ahead: 1.2 },
  aimed: { right: 0, up: -0.06, ahead: 1.1 },
  others: { right: 0.1, up: -0.18, ahead: 1.2 },
} as const;

/** How much shorter other weapons are than a rifle, in metres. A longer one has less than none. */
const SHORTER_METRES = new Map<Weapon, number>([
  [Weapon.thompson, 0.32],
  [Weapon.mp40, 0.34],
  [Weapon.colt, 0.55],
  [Weapon.luger, 0.52],
  [Weapon.trenchGun, 0.18],
  [Weapon.drilling, 0.2],
  [Weapon.ppsh, 0.3],
  [Weapon.tokarev, 0.55],
  [Weapon.tozB, 0.16],
  [Weapon.ptrs, -0.45],
  [Weapon.owen, 0.34],
  [Weapon.beretta38, 0.24],
  [Weapon.pps43, 0.3],
  [Weapon.volkssturmgewehr, 0.16],
  [Weapon.fedorov, 0.18],
  [Weapon.piat, 0.3],
  [Weapon.welrod, 0.42],
  [Weapon.p38, 0.54],
  [Weapon.nagant, 0.52],
  [Weapon.obrez, 0.4],
  [Weapon.sten, 0.34],
  [Weapon.greaseGun, 0.4],
  [Weapon.m1Carbine, 0.16],
  [Weapon.stg44, 0.14],
  [Weapon.sawnOff, 0.46],
  [Weapon.webley, 0.55],
  [Weapon.mauserC96, 0.5],
  [Weapon.grenadePistol, 0.55],
  [Weapon.flamethrower, 0.34],
  [Weapon.arcLamp, 0.4],
  [Weapon.icebox, 0.44],
  [Weapon.thunderBell, 0.5],
  [Weapon.nailer, 0.5],
  [Weapon.turnipGun, 0.42],
  [Weapon.sawmill, 0.42],
  [Weapon.moonbeam, 0.44],
  [Weapon.beehive, 0.46],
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
  return isBomb(weapon) || isThrown(weapon) || ARSENAL[weapon].isBlade;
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
