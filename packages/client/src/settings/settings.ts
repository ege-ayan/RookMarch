import { type LoadoutSlot, parseSlots } from "@rookmarch/shared/combat/loadout-slots";

import { FIRST_SLOTS } from "../loadouts/slots.ts";

/** Pixels the scene is drawn high. The first is for slow computers, the last for sharp eyes. */
export const RENDER_HEIGHTS = [360, 540, 720, 1080] as const;
const USUAL_HEIGHT = 720;
export const SENSITIVITY = { min: 0.2, max: 3, step: 0.1 } as const;
export const VOLUME = { min: 0, max: 1, step: 0.05 } as const;

/** What a player has set in this browser. */
export type Settings = {
  renderHeight: number;
  /** Whether things cast shadows in the sun. */
  hasShadows: boolean;
  sensitivity: number;
  /** How loud everything but the music is, from 0 to 1, and how loud the music. */
  effectsVolume: number;
  musicVolume: number;
  /** What the player keeps to take into a match, and which of it they take. */
  slots: readonly LoadoutSlot[];
  chosenSlot: number;
  showsFrameRate: boolean;
  showsPing: boolean;
};

const Key = {
  renderHeight: "rookmarch.pictureHeight",
  /** Holds 540 for everybody who has ever changed any setting, so only a slow computer is known by it. */
  formerHeight: "rookmarch.renderHeight",
  shadows: "rookmarch.hasShadows",
  sensitivity: "rookmarch.sensitivity",
  effectsVolume: "rookmarch.volume",
  musicVolume: "rookmarch.musicVolume",
  slots: "rookmarch.loadouts",
  chosenSlot: "rookmarch.loadout",
  frameRate: "rookmarch.showsFrameRate",
  ping: "rookmarch.showsPing",
} as const;

/** Whatever has never been switched off is on. */
const ON = "on";
const OFF = "off";

export function loadSettings(): Settings {
  const [slowest] = RENDER_HEIGHTS;
  const isSlow = Number(localStorage.getItem(Key.formerHeight)) === slowest;
  const height = Number(localStorage.getItem(Key.renderHeight));
  const sensitivity = Number(localStorage.getItem(Key.sensitivity));
  const slots = parseSlots(localStorage.getItem(Key.slots) ?? "") ?? FIRST_SLOTS;
  const chosenSlot = Number(localStorage.getItem(Key.chosenSlot));
  return {
    renderHeight: RENDER_HEIGHTS.find((known) => known === height) ?? (isSlow ? slowest : USUAL_HEIGHT),
    hasShadows: localStorage.getItem(Key.shadows) !== OFF,
    sensitivity: sensitivity >= SENSITIVITY.min && sensitivity <= SENSITIVITY.max ? sensitivity : 1,
    effectsVolume: storedVolume(Key.effectsVolume) ?? 0.8,
    musicVolume: storedVolume(Key.musicVolume) ?? 0.6,
    slots,
    chosenSlot: chosenSlot in slots ? chosenSlot : 0,
    showsFrameRate: localStorage.getItem(Key.frameRate) !== OFF,
    showsPing: localStorage.getItem(Key.ping) !== OFF,
  };
}

function storedVolume(key: string): number | null {
  const volume = Number.parseFloat(localStorage.getItem(key) ?? "");
  return volume >= VOLUME.min && volume <= VOLUME.max ? volume : null;
}

export function saveSettings(settings: Settings): void {
  const { renderHeight, hasShadows, sensitivity, effectsVolume, musicVolume } = settings;
  const { slots, chosenSlot, showsFrameRate, showsPing } = settings;
  localStorage.setItem(Key.renderHeight, String(renderHeight));
  localStorage.setItem(Key.shadows, hasShadows ? ON : OFF);
  localStorage.setItem(Key.sensitivity, String(sensitivity));
  localStorage.setItem(Key.effectsVolume, String(effectsVolume));
  localStorage.setItem(Key.musicVolume, String(musicVolume));
  localStorage.setItem(Key.slots, JSON.stringify(slots));
  localStorage.setItem(Key.chosenSlot, String(chosenSlot));
  localStorage.setItem(Key.frameRate, showsFrameRate ? ON : OFF);
  localStorage.setItem(Key.ping, showsPing ? ON : OFF);
}
