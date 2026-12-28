import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { Color } from "three";

import { shining } from "../solid/solid-material.ts";
import { Dress } from "./zombie-model.ts";
import { Prop } from "./zombie-props.ts";

/** What tells one kind of the dead from all others. Whatever is left out is as it is on the common ones. */
export type Look = {
  eyes: Color;
  /** Multiplies the colours of the whole body. */
  skin?: Color;
  dress?: Dress;
  /** Around the chest and on the back. */
  wears?: readonly Prop[];
  /** Instead of a helmet. */
  onHead?: readonly Prop[];
  onHips?: readonly Prop[];
  /** What it loses once enough has hit it. */
  shield?: Prop;
  /** Whether that hangs on the hips rather than on the chest. */
  isShieldLow?: boolean;
  /** In place of its arms. */
  arms?: { left?: Prop; right?: Prop };
  /** In its right hand, and in the left one. */
  holds?: { right?: Prop; left?: Prop };
  /** What glows on it. */
  glow?: Color;
  /** Turns behind its back, around a place on the chest. */
  turning?: { prop: Prop; at: Position; radiansPerSecond: number };
};

function lit(color: string, strength = 1): Color {
  return shining(new Color(color).multiplyScalar(strength));
}

const FIRE = lit("#ff8a2a", 1.8);
const BILE = lit("#8dff4a", 1.1);
const LIGHTNING = lit("#8fd4ff", 2.4);
const FROST = lit("#9fe4ff", 1.5);
const MOURNING = lit("#ff3048", 1.6);

const GREAT = { left: Prop.greatArm, right: Prop.greatArm } as const;
const EMBER_EYES = lit("#ff5a1a", 2);

export const LOOKS: Readonly<Record<ZombieKind, Look>> = {
  [ZombieKind.shambler]: { eyes: lit("#d8c850") },
  [ZombieKind.jogger]: { eyes: lit("#ffd94a", 1.2) },
  // They have thrown off what they wore.
  [ZombieKind.sprinter]: { eyes: lit("#ff7a26", 1.7), dress: Dress.shirt },
  [ZombieKind.creeper]: { eyes: lit("#c8ff3a", 1.7), dress: Dress.shirt, skin: new Color("#c4cfae") },
  [ZombieKind.trencher]: { eyes: lit("#ffd94a", 1.2), dress: Dress.coat, shield: Prop.breastplate },

  [ZombieKind.drowned]: { eyes: lit("#a8ffd0"), wears: [Prop.belly, Prop.bile], glow: BILE },
  [ZombieKind.howler]: { eyes: lit("#ffffff", 1.4), dress: Dress.coat, wears: [Prop.siren, Prop.sirenLamp] },
  [ZombieKind.leaper]: { eyes: lit("#ff2a1a", 2), dress: Dress.tunic, wears: [Prop.chute] },
  [ZombieKind.doorman]: {
    ...{ eyes: lit("#ffd94a", 1.2), dress: Dress.apron },
    ...{ shield: Prop.door, isShieldLow: true },
  },
  [ZombieKind.conscript]: {
    ...{ eyes: lit("#ffe9a0", 1.3), dress: Dress.tunic, wears: [Prop.pack], holds: { right: Prop.rifle } },
  },
  [ZombieKind.cinder]: {
    ...{ eyes: lit("#ffb02a", 2.2), skin: new Color("#3a332e"), dress: Dress.shirt },
    ...{ wears: [Prop.bottles, Prop.blaze], glow: FIRE },
  },
  [ZombieKind.courier]: {
    ...{ eyes: lit("#ff7a26", 1.7), dress: Dress.tunic, wears: [Prop.satchelBag, Prop.fuse], glow: FIRE },
  },
  [ZombieKind.digger]: {
    ...{ eyes: lit("#fff0a0", 1.4), dress: Dress.shirt, skin: new Color("#b39b7c") },
    ...{ wears: [Prop.timbers], onHead: [Prop.minersHat, Prop.minersLamp], glow: lit("#fff0b0", 1.6) },
    holds: { left: Prop.claws, right: Prop.claws },
  },
  [ZombieKind.sawbones]: {
    ...{ eyes: lit("#c8ffe0", 1.4), dress: Dress.apron, wears: [Prop.threads], onHead: [Prop.headMirror] },
    holds: { right: Prop.boneSaw },
  },
  [ZombieKind.drummer]: {
    ...{ eyes: lit("#ffe27a", 1.4), dress: Dress.tunic, wears: [Prop.drum], onHead: [Prop.shako] },
    holds: { left: Prop.drumstick, right: Prop.drumstick },
  },
  [ZombieKind.spitter]: {
    ...{ eyes: lit("#b8ff4a", 1.6), skin: new Color("#c8dc9a") },
    ...{ wears: [Prop.gullet, Prop.gulletGlow], glow: BILE },
  },
  [ZombieKind.frostbite]: {
    ...{ eyes: lit("#d8f6ff", 1.8), skin: new Color("#9fc4d6"), wears: [Prop.icicles], dress: Dress.coat },
    arms: { right: Prop.iceClub },
  },
  [ZombieKind.wireman]: {
    ...{ eyes: LIGHTNING, skin: new Color("#a9b8c4"), dress: Dress.tunic },
    ...{ wears: [Prop.coil, Prop.sparks], glow: LIGHTNING },
  },
  // Dark before the dark. Only its eyes give it away.
  [ZombieKind.shade]: {
    ...{ eyes: lit("#e8e4ff", 1.5), skin: new Color("#14141c"), dress: Dress.coat },
    ...{ wears: [Prop.shroud], onHead: [Prop.hood] },
  },
  [ZombieKind.widow]: {
    ...{ eyes: MOURNING, skin: new Color("#c8c6cf"), dress: Dress.coat },
    ...{ wears: [Prop.mourning], onHead: [Prop.veil] },
  },

  [ZombieKind.ox]: {
    ...{ eyes: EMBER_EYES, dress: Dress.shirt, wears: [Prop.yoke, Prop.lantern], arms: GREAT, glow: FIRE },
  },
  [ZombieKind.butcher]: {
    ...{ eyes: EMBER_EYES, dress: Dress.apron, wears: [Prop.paunch, Prop.paunchGlow], onHead: [Prop.cooksHat] },
    ...{ arms: GREAT, holds: { right: Prop.cleaver }, glow: lit("#ff6a4a", 1.5) },
  },
  [ZombieKind.undertaker]: {
    ...{ eyes: lit("#a8ffb0", 1.8), dress: Dress.coat, skin: new Color("#b8c4b4") },
    ...{ wears: [Prop.coffin, Prop.coffinGlow], onHead: [Prop.topHat], arms: GREAT },
    ...{ holds: { right: Prop.graveSpade }, glow: lit("#8dffa0", 1.3) },
  },
  [ZombieKind.stoker]: {
    ...{ eyes: FIRE, dress: Dress.apron, skin: new Color("#8a7668"), wears: [Prop.furnace, Prop.furnaceGlow] },
    ...{ onHead: [Prop.weldersMask, Prop.maskGlow], arms: GREAT, holds: { right: Prop.coalShovel }, glow: FIRE },
  },
  [ZombieKind.bellringer]: {
    ...{ eyes: lit("#ffd06a", 1.8), dress: Dress.coat, wears: [Prop.belfry, Prop.bellGlow], arms: GREAT },
    ...{ holds: { right: Prop.clapper }, glow: lit("#ffcf5a", 1.7) },
  },
  [ZombieKind.sapper]: {
    ...{ eyes: EMBER_EYES, dress: Dress.tunic, wears: [Prop.kegs, Prop.kegGlow], shield: Prop.sapperPlates },
    ...{ arms: GREAT, holds: { left: Prop.bundle }, glow: FIRE },
  },
  [ZombieKind.matron]: {
    ...{ eyes: BILE, dress: Dress.coat, wears: [Prop.matronDress, Prop.matronGlow], onHead: [Prop.bonnet] },
    ...{ arms: GREAT, holds: { right: Prop.syringe }, glow: BILE },
  },
  [ZombieKind.hussar]: {
    ...{ eyes: EMBER_EYES, dress: Dress.tunic, wears: [Prop.musicBox, Prop.musicGlow], onHead: [Prop.busby] },
    ...{ onHips: [Prop.merryHorse], shield: Prop.hussarPlates, arms: GREAT, holds: { right: Prop.lance } },
    glow: lit("#ffc85a", 1.6),
  },

  [ZombieKind.oldIron]: {
    ...{ eyes: lit("#ff8a2a", 2.4), wears: [Prop.boiler, Prop.embers], shield: Prop.plates },
    ...{ arms: GREAT, glow: FIRE },
  },
  [ZombieKind.organist]: {
    ...{ eyes: lit("#e0a8ff", 2), skin: new Color("#c4bcc8"), dress: Dress.coat },
    ...{ wears: [Prop.organPipes, Prop.organGlow, Prop.tailcoat], onHead: [Prop.wig], arms: GREAT },
    glow: lit("#c98aff", 1.8),
  },
  [ZombieKind.millpond]: {
    ...{ eyes: lit("#a8ffd0", 2), skin: new Color("#86b8ae"), wears: [Prop.pond, Prop.pondGlow] },
    ...{ arms: { left: Prop.wetArm, right: Prop.wetArm }, glow: BILE },
  },
  [ZombieKind.bertha]: {
    ...{ eyes: lit("#ff8a2a", 2.4), wears: [Prop.shellRack, Prop.shellGlow], onHips: [Prop.gunWheels] },
    ...{ shield: Prop.berthaPlates, arms: { left: Prop.greatArm, right: Prop.howitzer }, glow: FIRE },
  },
  [ZombieKind.baron]: {
    ...{ eyes: lit("#ff2a1a", 2.4), dress: Dress.coat, wears: [Prop.radialEngine, Prop.engineGlow, Prop.tornWings] },
    ...{ onHead: [Prop.flyingHelmet], arms: GREAT, glow: FIRE },
    turning: { prop: Prop.propeller, at: [0, 5.4, 7], radiansPerSecond: 26 },
  },
  [ZombieKind.boilerman]: {
    ...{ eyes: FIRE, skin: new Color("#a88468"), wears: [Prop.steamBoiler, Prop.boilerGlow] },
    ...{ shield: Prop.boilerPlates, arms: GREAT, holds: { right: Prop.wrench }, glow: lit("#ff7a1a", 2.2) },
  },
  [ZombieKind.elmo]: {
    ...{ eyes: LIGHTNING, skin: new Color("#9fb4c8"), dress: Dress.coat },
    ...{ wears: [Prop.mast, Prop.oilskin, Prop.stormGlow], onHead: [Prop.southwester], arms: GREAT, glow: LIGHTNING },
  },
  [ZombieKind.colossus]: {
    ...{ eyes: lit("#ff3a2a", 2.4), wears: [Prop.manyBodies, Prop.heartGlow], arms: GREAT, glow: lit("#ff3a2a", 2) },
  },
  [ZombieKind.winter]: {
    ...{ eyes: lit("#d8f6ff", 2.4), skin: new Color("#a9cad8"), dress: Dress.coat },
    ...{ wears: [Prop.greatcoat, Prop.frostPack, Prop.frostGlow], onHead: [Prop.furHat], shield: Prop.winterPlates },
    ...{ arms: GREAT, holds: { right: Prop.halberd }, glow: FROST },
  },
  [ZombieKind.miller]: {
    ...{ eyes: lit("#ff2a4a", 2.6), skin: new Color("#d4cec4"), dress: Dress.apron },
    ...{ wears: [Prop.smock, Prop.millHeart, Prop.millGlow], onHead: [Prop.millersHat], shield: Prop.millstone },
    ...{ arms: GREAT, holds: { right: Prop.reaper }, glow: lit("#ff4a3a", 2) },
    turning: { prop: Prop.millSails, at: [0, 5.2, 9], radiansPerSecond: 1.3 },
  },
};

/** What of the dead breaks off as wood does, rather than as iron. */
export const WOODEN: ReadonlySet<Prop> = new Set([Prop.door]);
