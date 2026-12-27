import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";

import type { Settings } from "./settings.ts";
import { SettingsForm } from "./settings-form.tsx";

const KEYS: readonly (readonly [keys: string, does: string])[] = [
  ["W A S D", "Move, drive, or fly faster and slower"],
  ["Shift", "Sprint. Nobody can fire on the run"],
  ["Space", "Jump, or drop a bomb"],
  ["C", "Crouch"],
  ["Left click", "Fire"],
  ["Right click", "Aim"],
  ["V", "Strike with the butt of your weapon"],
  ["R", "Reload"],
  ["G", "Ready a grenade, smoke or ammo box, let go to throw"],
  ["F", "Put up sandbags"],
  ["1 2", "Your two weapons, or seats"],
  ["E", "Get in or out, bail out, or open a store"],
  ["M", "The whole map"],
  ["Tab", "Scoreboard"],
  ["Esc", "Free the mouse"],
  ["F3", "Statistics"],
];

type SettingsDialogProps = { settings: Settings; onChange: (settings: Settings) => void; onClose: () => void };

/** Everything that can be set, and what the keys do. */
export function SettingsDialog({ settings, onChange, onClose }: SettingsDialogProps): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} class="panel settings-dialog" aria-labelledby="settings-title" onClose={onClose}>
      <h1 id="settings-title">Settings</h1>
      <SettingsForm settings={settings} onChange={onChange} />
      <dl class="keys">
        {KEYS.map(([keys, does]) => (
          <div key={keys}>
            <dt>{keys}</dt>
            <dd>{does}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        class="primary"
        onClick={() => {
          dialog.current?.close();
        }}
      >
        Done
      </button>
    </dialog>
  );
}
