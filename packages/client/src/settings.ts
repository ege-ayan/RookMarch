import { PRIMARY_WEAPONS, type PrimaryWeapon } from "@rookmarch/shared/combat/soldier";

/** Pixels the scene is drawn high. The first is for slow computers, the last for sharp eyes. */
export const RENDER_HEIGHTS = [360, 540, 720] as const;
export const SENSITIVITY = { min: 0.2, max: 3, step: 0.1 } as const;

/** What a player has set in this browser. */
export type Settings = { renderHeight: number; sensitivity: number; primary: PrimaryWeapon };

const Key = {
  renderHeight: "rookmarch.renderHeight",
  sensitivity: "rookmarch.sensitivity",
  primary: "rookmarch.primary",
} as const;

export function loadSettings(): Settings {
  const height = Number(localStorage.getItem(Key.renderHeight));
  const sensitivity = Number(localStorage.getItem(Key.sensitivity));
  const primary = localStorage.getItem(Key.primary);
  return {
    renderHeight: RENDER_HEIGHTS.find((known) => known === height) ?? 540,
    sensitivity: sensitivity >= SENSITIVITY.min && sensitivity <= SENSITIVITY.max ? sensitivity : 1,
    primary: PRIMARY_WEAPONS.find((known) => String(known) === primary) ?? PRIMARY_WEAPONS[0],
  };
}

export function saveSettings({ renderHeight, sensitivity, primary }: Settings): void {
  localStorage.setItem(Key.renderHeight, String(renderHeight));
  localStorage.setItem(Key.sensitivity, String(sensitivity));
  localStorage.setItem(Key.primary, String(primary));
}
