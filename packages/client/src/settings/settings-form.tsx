import type { JSX } from "preact";

import { Check } from "../check.tsx";
import { useFullscreen } from "../fullscreen.ts";
import { RENDER_HEIGHTS, SENSITIVITY, type Settings, VOLUME } from "./settings.ts";

type SettingsFormProps = { settings: Settings; onChange: (settings: Settings) => void };

export function SettingsForm({ settings, onChange }: SettingsFormProps): JSX.Element {
  const { isFull, isPossible, toggle } = useFullscreen();
  return (
    <form class="settings">
      <label>
        Mouse sensitivity {settings.sensitivity.toFixed(1)}
        <input
          type="range"
          {...SENSITIVITY}
          value={settings.sensitivity}
          onInput={(event) => {
            onChange({ ...settings, sensitivity: event.currentTarget.valueAsNumber });
          }}
        />
      </label>
      <label>
        Volume {Math.round(settings.volume * 100)}%
        <input
          type="range"
          {...VOLUME}
          value={settings.volume}
          onInput={(event) => {
            onChange({ ...settings, volume: event.currentTarget.valueAsNumber });
          }}
        />
      </label>
      <label>
        Resolution
        <select
          value={settings.renderHeight}
          onChange={(event) => {
            onChange({ ...settings, renderHeight: Number(event.currentTarget.value) });
          }}
        >
          {RENDER_HEIGHTS.map((height) => (
            <option key={height} value={height}>
              {height}p
            </option>
          ))}
        </select>
      </label>
      <Check
        isOn={settings.respawnsAutomatically}
        onChange={(respawnsAutomatically) => {
          onChange({ ...settings, respawnsAutomatically });
        }}
      >
        Respawn automatically when ready
      </Check>
      <Check
        isOn={settings.showsFrameRate}
        onChange={(showsFrameRate) => {
          onChange({ ...settings, showsFrameRate });
        }}
      >
        Show the frame rate
      </Check>
      <Check
        isOn={settings.showsPing}
        onChange={(showsPing) => {
          onChange({ ...settings, showsPing });
        }}
      >
        Show the ping
      </Check>
      {isPossible && (
        <Check isOn={isFull} onChange={toggle}>
          Full screen <kbd>Alt Enter</kbd>
        </Check>
      )}
    </form>
  );
}
