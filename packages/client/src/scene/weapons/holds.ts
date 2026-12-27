import { type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { Team } from "@rookmarch/shared/team";

import type { ModelBox } from "../solid/box-model.ts";
import { LAUNCHER_SIGHT } from "./launcher-model.ts";
import { SIGHT_HEIGHT } from "./sights.ts";
import { Carriage, carriageOf, WEAPON_MODELS, WEAPON_VOXEL_METRES } from "./weapon-models.ts";

/** Metres to the right of the eyes, over them, and behind them. */
export type Place = { x: number; y: number; z: number };

/** Where a weapon is while it is only carried, and while its holder aims. */
export type Hold = { hip: Place; aimed: Place };

export const SKIN = "#c99a74";
export const SLEEVES: Readonly<Record<Team, string>> = {
  [Team.allies]: "#6d6a45",
  [Team.axis]: "#56635f",
  [Team.comintern]: "#8b7749",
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
]);
const USUAL_AHEAD = 21.5;

function longHands(sleeve: string, ahead: number): ModelBox[] {
  return [
    { from: [-1.6, -4.4, 0.5], to: [1.6, -1, 4], color: SKIN },
    { from: [-0.6, -9.5, 3], to: [3.8, -3.6, 9], color: sleeve },
    { from: [0.4, -15, 7], to: [5, -8, 17], color: sleeve },
    { from: [-2, -3, -ahead - 2.5], to: [1.6, -0.6, -ahead + 2.5], color: SKIN },
    { from: [-4.4, -7.6, -ahead + 0.5], to: [0, -2.8, -ahead + 7.5], color: sleeve },
    { from: [-6.6, -12, -ahead + 6.5], to: [-1.8, -6.6, -ahead + 17.5], color: sleeve },
  ];
}

function shoulderHands(sleeve: string): ModelBox[] {
  return [
    { from: [-1.6, -4.4, -1.8], to: [1.6, -0.6, 1.8], color: SKIN },
    { from: [-1, -10, 0.6], to: [3.4, -3.8, 7], color: sleeve },
    { from: [-3, -1, -17], to: [2, 1.2, -13], color: SKIN },
    { from: [-6, -6, -15], to: [-1.4, -0.4, -9], color: sleeve },
  ];
}

/** Both hands around the grip of a pistol. */
function shortHands(sleeve: string): ModelBox[] {
  return [
    { from: [-1.4, -4, -1.5], to: [1.4, -0.4, 2.6], color: SKIN },
    { from: [-2, -4.2, -1.9], to: [-1.2, -1.2, 1.8], color: SKIN },
    { from: [-0.8, -8, 2], to: [3.4, -3, 8], color: sleeve },
    { from: [1, -13, 7], to: [6, -6, 18], color: sleeve },
    { from: [-5, -8.4, 1], to: [-1.2, -3.4, 7], color: sleeve },
    { from: [-9, -13, 6], to: [-3.4, -6.4, 17], color: sleeve },
  ];
}

function bladeHand(sleeve: string): ModelBox[] {
  return [
    { from: [-1.6, -2.8, -1.7], to: [1.6, 1.6, 1.9], color: SKIN },
    { from: [-1.4, -6.4, -0.6], to: [2.6, -2.2, 5.4], color: sleeve },
    { from: [-0.6, -13, 2], to: [4.4, -5.4, 12], color: sleeve },
  ];
}

function handsOn(weapon: HandWeapon, sleeve: string): ModelBox[] {
  switch (carriageOf(weapon)) {
    case Carriage.long:
      return longHands(sleeve, LEFT_HAND_AHEAD.get(weapon) ?? USUAL_AHEAD);
    case Carriage.shoulder:
      return shoulderHands(sleeve);
    case Carriage.short:
      return shortHands(sleeve);
    case Carriage.blade:
      return bladeHand(sleeve);
  }
}

/** A weapon with the hands of a soldier of that team on it. */
export function heldModel(weapon: HandWeapon, team: Team): ModelBox[] {
  return [...WEAPON_MODELS[weapon], ...handsOn(weapon, SLEEVES[team])];
}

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
    hip: { x: 0.24, y: -0.24, z: -0.46 },
    aimed: { x: 0.2, y: -0.2, z: -0.44 },
  },
};

export function holdOf(weapon: HandWeapon): Hold {
  return HOLDS[carriageOf(weapon)];
}
