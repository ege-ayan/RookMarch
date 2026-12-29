import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { ArmourSide } from "@rookmarch/shared/vehicles/armour";
import { TankOrgan } from "@rookmarch/shared/vehicles/tank-insides";
import type { TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";

import type { Exhibit } from "./exhibit.ts";
import { ExhibitType } from "./exhibit.ts";

/** A side of a tank, how many hits of a common gun it stands there, and the colour that tells so. */
export type Plate = { side: ArmourSide; name: string; hits: number; color: string };

/** Something inside, and what happens when a shell gets there. */
export type Inside = { organs: readonly TankOrgan[]; name: string; text: string; color: string };

const PLATE_NAMES: Readonly<Record<ArmourSide, string>> = { front: "Front", side: "Sides", rear: "Rear", top: "Top" };
const TOP = "top";
const PLATE_SIDES: readonly ArmourSide[] = ["front", "side", "rear", TOP];
/** Every plate is measured by the same gun. */
const MEASURE = ARSENAL[Weapon.shermanGun].blast?.armour ?? { front: 1, side: 1, rear: 1 };
/** From how many hits on what colour it has. */
const PLATE_COLORS = [
  { hits: 4, color: "#4fb06a" },
  { hits: 2.5, color: "#e0b23c" },
  { hits: 0, color: "#ff4a30" },
] as const;

export const INSIDES: readonly Inside[] = [
  {
    organs: [TankOrgan.ammunition],
    name: "Ammunition",
    text: "Goes off, and does far more damage than the hit itself.",
    color: "#ff5a36",
  },
  { organs: [TankOrgan.engine], name: "Engine", text: "The tank hardly moves for a while.", color: "#f0a63a" },
  {
    organs: [TankOrgan.leftTrack, TankOrgan.rightTrack],
    name: "Tracks",
    text: "It stands where it stands until they are mended.",
    color: "#8f9a8c",
  },
  { organs: [TankOrgan.gun], name: "Gun", text: "It cannot fire until the crew has freed it.", color: "#e8e06a" },
  { organs: [TankOrgan.turret], name: "Turret ring", text: "The turret is stuck.", color: "#b07ad8" },
  { organs: [TankOrgan.crew], name: "Crew", text: "Loading takes much longer.", color: "#58b7e0" },
];

/** What there is to see through the armour of. Cars have none. */
export function xrayed(exhibit: Exhibit): TankType | null {
  return exhibit.type === ExhibitType.tank && !tankTraits(exhibit).isSoft ? exhibit : null;
}

export function platesOf(type: TankType): Plate[] {
  const { health, armour, roof } = tankTraits(type);
  return PLATE_SIDES.map((side) => {
    const taken = side === TOP ? MEASURE.rear * roof : MEASURE[side] * armour[side];
    const hits = health / taken;
    const { color } = PLATE_COLORS.find((one) => hits >= one.hits) ?? PLATE_COLORS[2];
    return { side, name: PLATE_NAMES[side], hits: Math.ceil(hits), color };
  });
}

/** What the numbers of the plates count. */
export const XRAY_MEASURE = "Hits of the Sherman's 75 mm gun that each side stands";
