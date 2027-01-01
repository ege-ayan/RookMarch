import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";

import { KeysForm } from "./keys-form.tsx";
import type { Settings } from "./settings.ts";
import { SettingsForm } from "./settings-form.tsx";

type SettingsDialogProps = { settings: Settings; onChange: (settings: Settings) => void; onClose: () => void };

/** Everything that can be set, and what the keys do. */
export function SettingsDialog({ settings, onChange, onClose }: SettingsDialogProps): JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      class="panel settings-dialog"
      aria-labelledby="settings-title"
      onClose={onClose}
      onContextMenu={(event) => {
        event.preventDefault();
      }}
    >
      <h1 id="settings-title">Settings</h1>
      <SettingsForm settings={settings} onChange={onChange} />
      <KeysForm
        keys={settings.keys}
        onChange={(keys) => {
          onChange({ ...settings, keys });
        }}
      />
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
