import { KITS, Kit } from "@rookmarch/shared/combat/kits";

/** Pixels the scene is drawn high. The first is for slow computers, the last for sharp eyes. */
export const RENDER_HEIGHTS = [360, 540, 720] as const;
export const SENSITIVITY = { min: 0.2, max: 3, step: 0.1 } as const;
export const VOLUME = { min: 0, max: 1, step: 0.05 } as const;

/** What a player has set in this browser. */
export type Settings = { renderHeight: number; sensitivity: number; volume: number; kit: Kit };

const Key = {
  renderHeight: "rookmarch.renderHeight",
  sensitivity: "rookmarch.sensitivity",
  volume: "rookmarch.volume",
  kit: "rookmarch.kit",
} as const;

export function loadSettings(): Settings {
  const height = Number(localStorage.getItem(Key.renderHeight));
  const sensitivity = Number(localStorage.getItem(Key.sensitivity));
  const volume = Number.parseFloat(localStorage.getItem(Key.volume) ?? "");
  const kit = localStorage.getItem(Key.kit);
  return {
    renderHeight: RENDER_HEIGHTS.find((known) => known === height) ?? 540,
    sensitivity: sensitivity >= SENSITIVITY.min && sensitivity <= SENSITIVITY.max ? sensitivity : 1,
    volume: volume >= VOLUME.min && volume <= VOLUME.max ? volume : 0.8,
    kit: KITS.find((known) => String(known) === kit) ?? Kit.rifleman,
  };
}

export function saveSettings({ renderHeight, sensitivity, volume, kit }: Settings): void {
  localStorage.setItem(Key.renderHeight, String(renderHeight));
  localStorage.setItem(Key.sensitivity, String(sensitivity));
  localStorage.setItem(Key.volume, String(volume));
  localStorage.setItem(Key.kit, String(kit));
}
