import { type LoadoutSlot, parseSlots } from "@rookmarch/shared/combat/loadout-slots";

import { type KeyBindings, parseKeys } from "../controls/key-bindings.ts";
import { FIRST_SLOTS } from "../loadouts/slots.ts";
import { ORDERS } from "../orders/first-orders.ts";
import { AIM_SENSITIVITY, isSensitivity, usualSensitivity } from "./sensitivity.ts";

/** Pixels the scene is drawn high. The first is for slow computers, the last for sharp eyes. */
export const RENDER_HEIGHTS = [360, 540, 720, 1080] as const;
const USUAL_HEIGHT = 720;
/** Degrees that are seen from left to right on a screen of 16 to 9. */
export const FIELD_OF_VIEW = { min: 70, max: 110, step: 1 } as const;
const USUAL_FIELD_OF_VIEW = 80;
export const VOLUME = { min: 0, max: 1, step: 0.05 } as const;

/** What a player has set in this browser. */
export type Settings = {
  renderHeight: number;
  /** Whether things cast shadows in the sun. */
  hasShadows: boolean;
  fieldOfView: number;
  sensitivity: number;
  /** As a share of `sensitivity`, while the player aims. */
  aimSensitivity: number;
  keys: KeyBindings;
  /** How loud the game is, from 0 to 1. */
  volume: number;
  /** What the player keeps to take into a match, and which of it they take. */
  slots: readonly LoadoutSlot[];
  chosenSlot: number;
  showsFrameRate: boolean;
  showsPing: boolean;
  /** How many of the first orders the player has carried out. */
  ordersDone: number;
};

const Key = {
  renderHeight: "rookmarch.pictureHeight",
  /** Holds 540 for everybody who has ever changed any setting, so only a slow computer is known by it. */
  formerHeight: "rookmarch.renderHeight",
  shadows: "rookmarch.hasShadows",
  fieldOfView: "rookmarch.fieldOfView",
  sensitivity: "rookmarch.mouseSensitivity",
  /** Holds 1 for everybody who has ever changed any setting, whether that suits their mouse or not. */
  formerSensitivity: "rookmarch.sensitivity",
  aimSensitivity: "rookmarch.aimSensitivity",
  keys: "rookmarch.keys",
  volume: "rookmarch.volume",
  slots: "rookmarch.loadouts",
  chosenSlot: "rookmarch.loadout",
  frameRate: "rookmarch.showsFrameRate",
  ping: "rookmarch.showsPing",
  ordersDone: "rookmarch.ordersDone",
} as const;

/** Whatever has never been switched off is on. */
const ON = "on";
const OFF = "off";

export function loadSettings(): Settings {
  const [slowest] = RENDER_HEIGHTS;
  const isSlow = Number(localStorage.getItem(Key.formerHeight)) === slowest;
  const height = Number(localStorage.getItem(Key.renderHeight));
  const slots = parseSlots(localStorage.getItem(Key.slots) ?? "") ?? FIRST_SLOTS;
  const chosenSlot = Number(localStorage.getItem(Key.chosenSlot));
  return {
    renderHeight: RENDER_HEIGHTS.find((known) => known === height) ?? (isSlow ? slowest : USUAL_HEIGHT),
    hasShadows: localStorage.getItem(Key.shadows) !== OFF,
    fieldOfView: storedWithin(Key.fieldOfView, FIELD_OF_VIEW) ?? USUAL_FIELD_OF_VIEW,
    sensitivity: storedSensitivity() ?? usualSensitivity(navigator.userAgent),
    aimSensitivity: storedWithin(Key.aimSensitivity, AIM_SENSITIVITY) ?? 1,
    keys: parseKeys(localStorage.getItem(Key.keys) ?? ""),
    volume: storedWithin(Key.volume, VOLUME) ?? 0.8,
    slots,
    chosenSlot: chosenSlot in slots ? chosenSlot : 0,
    showsFrameRate: localStorage.getItem(Key.frameRate) !== OFF,
    showsPing: localStorage.getItem(Key.ping) !== OFF,
    ordersDone: storedWithin(Key.ordersDone, { min: 0, max: ORDERS.length }) ?? 0,
  };
}

function storedWithin(key: string, { min, max }: { min: number; max: number }): number | null {
  const value = Number.parseFloat(localStorage.getItem(key) ?? "");
  return value >= min && value <= max ? value : null;
}

function storedSensitivity(): number | null {
  const [chosen, former] = [Key.sensitivity, Key.formerSensitivity].map((key) => Number(localStorage.getItem(key)));
  if (chosen !== undefined && isSensitivity(chosen)) {
    return chosen;
  }
  return former !== undefined && isSensitivity(former) && former !== 1 ? former : null;
}

export function saveSettings(settings: Settings): void {
  const { renderHeight, hasShadows, fieldOfView, sensitivity, aimSensitivity, keys, volume } = settings;
  const { slots, chosenSlot, showsFrameRate, showsPing, ordersDone } = settings;
  localStorage.setItem(Key.renderHeight, String(renderHeight));
  localStorage.setItem(Key.shadows, hasShadows ? ON : OFF);
  localStorage.setItem(Key.fieldOfView, String(fieldOfView));
  localStorage.setItem(Key.sensitivity, String(sensitivity));
  localStorage.setItem(Key.aimSensitivity, String(aimSensitivity));
  localStorage.setItem(Key.keys, JSON.stringify(keys));
  localStorage.setItem(Key.volume, String(volume));
  localStorage.setItem(Key.slots, JSON.stringify(slots));
  localStorage.setItem(Key.chosenSlot, String(chosenSlot));
  localStorage.setItem(Key.frameRate, showsFrameRate ? ON : OFF);
  localStorage.setItem(Key.ping, showsPing ? ON : OFF);
  localStorage.setItem(Key.ordersDone, String(ordersDone));
}
