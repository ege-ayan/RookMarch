import { type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { Team } from "@rookmarch/shared/team";

import { LAUNCHER_SIGHT } from "./launcher-model.ts";
import { SIGHT_HEIGHT } from "./sights.ts";
import type { Spot } from "./track.ts";
import { Carriage, carriageOf, WEAPON_VOXEL_METRES } from "./weapon-models.ts";

/** Metres to the right of the eyes, over them, and behind them. */
export type Place = { x: number; y: number; z: number };

/** Where a weapon is while it is only carried, and while its holder aims. */
export type Hold = { hip: Place; aimed: Place };

export const SKIN = "#c99a74";
export const SLEEVES: Readonly<Record<Team, string>> = {
  [Team.allies]: "#5f6a3a",
  [Team.axis]: "#53626a",
  [Team.comintern]: "#9a6f39",
};

/** The hand under the forestock, so many voxels ahead of the grip. */
const LEFT_HAND_AHEAD = new Map<HandWeapon, number>([
  [Weapon.thompson, 16.5],
  [Weapon.mp40, 11.6],
  [Weapon.mg42, 17],
  [Weapon.trenchGun, 19.5],
  [Weapon.drilling, 16],
  [Weapon.ppsh, 18],
  [Weapon.dp27, 18],
  [Weapon.tozB, 15],
  [Weapon.ptrs, 24],
  [Weapon.owen, 10.4],
  [Weapon.mg34, 17],
  [Weapon.beretta38, 12],
  [Weapon.volkssturmgewehr, 18],
  [Weapon.fedorov, 16],
  [Weapon.pps43, 11],
  [Weapon.maximTokarev, 17],
  [Weapon.sten, 15],
  [Weapon.greaseGun, 13],
  [Weapon.m1Carbine, 18],
  [Weapon.stg44, 18],
  [Weapon.fg42, 18],
  [Weapon.bren, 18],
  [Weapon.browning, 17],
  [Weapon.auto5, 19],
  [Weapon.sawnOff, 12],
  [Weapon.flamethrower, 18],
  [Weapon.arcLamp, 17],
  [Weapon.icebox, 16],
  [Weapon.thunderBell, 15],
  [Weapon.nailer, 14],
  [Weapon.turnipGun, 16],
  [Weapon.sawmill, 16],
  [Weapon.moonbeam, 16],
  [Weapon.typewriter, 15],
  [Weapon.champagne, 16],
]);
const USUAL_AHEAD = 21.5;

/** Where both fists are on a weapon that is only held, in voxels from its grip. A blade leaves the left one free. */
export type Grips = { right: Spot; left: Spot | null };

export function gripsOf(weapon: HandWeapon): Grips {
  switch (carriageOf(weapon)) {
    case Carriage.long:
      return { right: [0, -2.7, 1.6], left: [-0.2, -2.1, -(LEFT_HAND_AHEAD.get(weapon) ?? USUAL_AHEAD)] };
    case Carriage.shoulder:
      return { right: [0, -2.4, 0], left: [-0.5, -0.9, -15] };
    case Carriage.short:
      return { right: [0.2, -2.1, 0.7], left: [-1.5, -2.9, 0.1] };
    case Carriage.blade:
      return { right: [0, -0.6, 0.1], left: null };
  }
}

/** The left fist of whoever holds a blade, in metres from the eyes. */
export const GUARD: Spot = [-0.23, -0.19, -0.48];

const ALONG_THE_SIGHTS = -SIGHT_HEIGHT * WEAPON_VOXEL_METRES;

const HOLDS: Readonly<Record<Carriage, Hold>> = {
  [Carriage.long]: {
    hip: { x: 0.15, y: -0.17, z: -0.34 },
    aimed: { x: 0, y: ALONG_THE_SIGHTS, z: -0.33 },
  },
  [Carriage.shoulder]: {
    hip: { x: 0.2, y: -0.2, z: -0.3 },
    aimed: { x: LAUNCHER_SIGHT.aside * WEAPON_VOXEL_METRES, y: -LAUNCHER_SIGHT.up * WEAPON_VOXEL_METRES, z: -0.24 },
  },
  [Carriage.short]: {
    hip: { x: 0.12, y: -0.15, z: -0.46 },
    aimed: { x: 0, y: ALONG_THE_SIGHTS, z: -0.48 },
  },
  // Nobody aims a blade. It only comes up a little.
  [Carriage.blade]: {
    hip: { x: 0.2, y: -0.17, z: -0.46 },
    aimed: { x: 0.17, y: -0.15, z: -0.45 },
  },
};

export function holdOf(weapon: HandWeapon): Hold {
  return HOLDS[carriageOf(weapon)];
}
