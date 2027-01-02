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
  /** One of these. */
  dresses: readonly [Dress, ...Dress[]];
  /** Around the chest and on the back. */
  wears?: readonly Prop[];
  onHead?: readonly Prop[];
  /** Some have one of these on their head. */
  mayWear?: readonly Prop[];
  /** What it loses once enough has hit it. */
  shield?: Prop;
  /** Whether that hangs on the hips rather than on the chest. */
  isShieldLow?: boolean;
  /** In place of its arms. */
  arms?: Prop;
  /** In its right hand, and in the left one. */
  holds?: { right?: Prop; left?: Prop };
  /** What glows on it. */
  glow?: Color;
};

function lit(color: string, strength = 1): Color {
  return shining(new Color(color).multiplyScalar(strength));
}

const FIRE = lit("#ff8a2a", 1.8);
const LIGHTNING = lit("#8fd4ff", 2.4);
const EMBER_EYES = lit("#ff5a1a", 2);

export const LOOKS: Readonly<Record<ZombieKind, Look>> = {
  [ZombieKind.guest]: {
    ...{ eyes: lit("#ffd94a", 1.3), dresses: [Dress.tails, Dress.gown, Dress.tails, Dress.livery, Dress.nightshirt] },
    mayWear: [Prop.partyHat, Prop.topHat, Prop.headband, Prop.partyHat],
  },
  [ZombieKind.runner]: { eyes: lit("#ff7a26", 1.7), dresses: [Dress.fieldGrey, Dress.fieldGrey, Dress.coat] },
  [ZombieKind.creeper]: {
    ...{ eyes: lit("#c8ff3a", 1.7), dresses: [Dress.shirt, Dress.nightshirt], skin: new Color("#c4cfae") },
  },
  [ZombieKind.trencher]: { eyes: lit("#ffd94a", 1.2), dresses: [Dress.coat], shield: Prop.breastplate },

  [ZombieKind.drowned]: {
    ...{ eyes: lit("#a8ffd0"), dresses: [Dress.shirt], wears: [Prop.belly, Prop.bile], glow: lit("#8dff4a", 1.1) },
  },
  [ZombieKind.howler]: {
    ...{ eyes: lit("#ffffff", 1.4), dresses: [Dress.coat], wears: [Prop.siren, Prop.sirenLamp] },
  },
  [ZombieKind.leaper]: { eyes: lit("#ff2a1a", 2), dresses: [Dress.fieldGrey], wears: [Prop.chute] },
  [ZombieKind.doorman]: {
    ...{ eyes: lit("#ffd94a", 1.2), dresses: [Dress.livery], onHead: [Prop.pillbox] },
    ...{ shield: Prop.door, isShieldLow: true },
  },
  [ZombieKind.cinder]: {
    ...{ eyes: lit("#ffb02a", 2.2), skin: new Color("#4a3f38"), dresses: [Dress.apron] },
    ...{ wears: [Prop.bottles, Prop.blaze], onHead: [Prop.cooksHat], glow: FIRE },
  },
  [ZombieKind.courier]: {
    ...{ eyes: lit("#ff7a26", 1.7), dresses: [Dress.livery], onHead: [Prop.pillbox] },
    ...{ wears: [Prop.satchelBag, Prop.fuse], glow: FIRE },
  },
  [ZombieKind.digger]: {
    ...{ eyes: lit("#fff0a0", 1.4), dresses: [Dress.shirt], skin: new Color("#b39b7c") },
    ...{ wears: [Prop.timbers], onHead: [Prop.minersHat, Prop.minersLamp], glow: lit("#fff0b0", 1.6) },
    holds: { left: Prop.claws, right: Prop.claws },
  },
  [ZombieKind.wireman]: {
    ...{ eyes: LIGHTNING, skin: new Color("#a9b8c4"), dresses: [Dress.fieldGrey] },
    ...{ wears: [Prop.coil, Prop.sparks], glow: LIGHTNING },
  },
  // Dark before the dark. Only its eyes give it away.
  [ZombieKind.shade]: {
    ...{ eyes: lit("#e8e4ff", 1.5), skin: new Color("#14141c"), dresses: [Dress.coat] },
    ...{ wears: [Prop.shroud], onHead: [Prop.hood] },
  },
  [ZombieKind.widow]: {
    ...{ eyes: lit("#ff3048", 1.6), skin: new Color("#c8c6cf"), dresses: [Dress.coat] },
    ...{ wears: [Prop.mourning], onHead: [Prop.veil] },
  },
  [ZombieKind.patient]: {
    ...{ eyes: lit("#000000"), skin: new Color("#d8dcd4"), dresses: [Dress.nightshirt] },
    ...{ wears: [Prop.doorSign], onHead: [Prop.sleepMask] },
  },
  [ZombieKind.porter]: {
    ...{ eyes: lit("#ffd94a", 1.3), dresses: [Dress.livery], wears: [Prop.trunk], onHead: [Prop.pillbox] },
  },
  // As much like a friend as it could manage.
  [ZombieKind.impostor]: {
    ...{ eyes: lit("#ff2a4a", 2.2), skin: new Color("#ffe2cc"), dresses: [Dress.olive], onHead: [Prop.borrowedHelmet] },
  },

  [ZombieKind.butcher]: {
    ...{ eyes: EMBER_EYES, dresses: [Dress.apron], wears: [Prop.paunch, Prop.paunchGlow], onHead: [Prop.cooksHat] },
    ...{ arms: Prop.greatArm, holds: { right: Prop.cleaver }, glow: lit("#ff6a4a", 1.5) },
  },
  [ZombieKind.stoker]: {
    ...{ eyes: FIRE, dresses: [Dress.apron], skin: new Color("#8a7668"), wears: [Prop.furnace, Prop.furnaceGlow] },
    ...{
      onHead: [Prop.weldersMask, Prop.maskGlow],
      arms: Prop.greatArm,
      holds: { right: Prop.coalShovel },
      glow: FIRE,
    },
  },
  [ZombieKind.concierge]: {
    ...{ eyes: lit("#fff2c0", 2.2), dresses: [Dress.tails], skin: new Color("#d4d2c4"), onHead: [Prop.waxedHead] },
    ...{ wears: [Prop.frockCoat, Prop.keyBoard, Prop.keyGlow], arms: Prop.glovedArm, glow: lit("#ffcf5a", 1.7) },
    holds: { left: Prop.deskBell, right: Prop.guestBook },
  },
  [ZombieKind.soprano]: {
    ...{ eyes: lit("#000000"), dresses: [Dress.gown], skin: new Color("#dcd4d6"), wears: [Prop.operaGown] },
    ...{ onHead: [Prop.hornedHelmet, Prop.braids, Prop.blindfold, Prop.throatGlow], arms: Prop.operaArm },
    ...{ holds: { right: Prop.stageSpear }, glow: lit("#ff5a8a", 2) },
  },
  [ZombieKind.foreman]: {
    ...{
      eyes: lit("#ffb04a", 2.2),
      dresses: [Dress.shirt],
      wears: [Prop.leatherApron, Prop.cardRack, Prop.mainspring],
    },
    ...{ onHead: [Prop.flatCap], shield: Prop.timeClock, arms: Prop.greatArm, holds: { right: Prop.bigWrench } },
    glow: lit("#ffa03a", 2),
  },
  [ZombieKind.marshal]: {
    ...{ eyes: lit("#ff2a2a", 2.4), dresses: [Dress.coat], skin: new Color("#d8d4c8"), arms: Prop.coatArm },
    ...{ wears: [Prop.fieldCoat, Prop.switchboard, Prop.switchGlow], onHead: [Prop.peakedCap, Prop.monocle] },
    ...{ shield: Prop.diamondPlates, holds: { left: Prop.handOfCards, right: Prop.marshalSabre } },
    glow: lit("#ff5a3a", 2),
  },
  [ZombieKind.walker]: { eyes: lit("#e8d48a", 1.2), dresses: [Dress.olive, Dress.fieldGrey, Dress.coat] },
  [ZombieKind.ox]: { eyes: lit("#ffb45a", 1.8), dresses: [Dress.coat], glow: FIRE },
};

/** What of the dead breaks off as wood does, rather than as iron. */
export const WOODEN: ReadonlySet<Prop> = new Set([Prop.door, Prop.timeClock]);
