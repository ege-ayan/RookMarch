import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";

import type { Settings } from "./settings.ts";
import { SettingsForm } from "./settings-form.tsx";

const KEYS: readonly (readonly [keys: string, does: string])[] = [
  ["W A S D", "Move, drive, or fly faster and slower"],
  ["Shift", "Sprint. Nobody can fire on the run"],
  ["Space", "Jump, or drop a bomb"],
  ["Shift Space", "Climb over what is in the way"],
  ["Q E", "Lean around a corner"],
  ["C", "Crouch"],
  ["Left click", "Fire"],
  ["Right click", "Aim"],
  ["V", "Stab with your blade"],
  ["R", "Reload"],
  ["G", "Your utility: throw, set down, or hold to repair"],
  ["1 2 3", "Primary, secondary and blade, or seats"],
  ["F", "Get in or out, bail out, take a weapon, or open a store"],
  ["M", "The whole map"],
  ["Tab", "Scoreboard"],
  ["Esc", "Pause, and back into the game"],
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
