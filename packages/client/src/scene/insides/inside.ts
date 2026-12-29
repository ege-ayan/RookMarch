import type { TankOrgan } from "@rookmarch/shared/vehicles/tank-insides";

import type { Piece } from "./piece.ts";

/** What there is to find behind the armour of a vehicle, the skin of an aircraft or the steel of a weapon. */
export const Inside = {
  ammunition: "ammunition",
  engine: "engine",
  gears: "gears",
  gun: "gun",
  crew: "crew",
  turretRing: "turretRing",
  tracks: "tracks",
  fuel: "fuel",
  cooling: "cooling",
  controls: "controls",
  radio: "radio",
  frame: "frame",
  barrel: "barrel",
  bolt: "bolt",
  spring: "spring",
  trigger: "trigger",
  gas: "gas",
} as const;
export type Inside = (typeof Inside)[keyof typeof Inside];

/** Each has the same colour everywhere. */
export const INSIDE_COLORS: Readonly<Record<Inside, string>> = {
  [Inside.ammunition]: "#ff6a3c",
  [Inside.engine]: "#f5b13d",
  [Inside.gears]: "#c9906a",
  [Inside.gun]: "#f2ea78",
  [Inside.crew]: "#62c8f2",
  [Inside.turretRing]: "#c08cf0",
  [Inside.tracks]: "#a3b0a4",
  [Inside.fuel]: "#f06a9a",
  [Inside.cooling]: "#58d6c0",
  [Inside.controls]: "#9ad05c",
  [Inside.radio]: "#7f9cff",
  [Inside.frame]: "#8fa6b4",
  [Inside.barrel]: "#8fd0e8",
  [Inside.bolt]: "#f2ea78",
  [Inside.spring]: "#9ad05c",
  [Inside.trigger]: "#c08cf0",
  [Inside.gas]: "#f5b13d",
};

/** One thing inside, in the voxels of what it is in. `organ` is what a shell breaks there. */
export type InsideModel = {
  inside: Inside;
  pieces: readonly Piece[];
  organ?: TankOrgan;
  isInTurret?: boolean;
  /** Can be looked through itself, as it lies in front of the rest. */
  isClear?: boolean;
};

/** What the insides are made of. */
export const METAL = {
  iron: "#8b9197",
  bright: "#cfd4d8",
  dark: "#565c62",
  black: "#33373b",
  brass: "#d2a548",
  copper: "#c9764a",
  rust: "#a4694a",
  rubber: "#3a3a3c",
} as const;
export const LEATHER = "#8a6446";
export const CREAM = "#e6dfc4";
