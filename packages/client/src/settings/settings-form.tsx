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
      <VolumeRange
        name="Effects volume"
        volume={settings.effectsVolume}
        onChange={(effectsVolume) => {
          onChange({ ...settings, effectsVolume });
        }}
      />
      <VolumeRange
        name="Music volume"
        volume={settings.musicVolume}
        onChange={(musicVolume) => {
          onChange({ ...settings, musicVolume });
        }}
      />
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
        isOn={settings.hasShadows}
        onChange={(hasShadows) => {
          onChange({ ...settings, hasShadows });
        }}
      >
        Shadows
      </Check>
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

type VolumeRangeProps = { name: string; volume: number; onChange: (volume: number) => void };

function VolumeRange({ name, volume, onChange }: VolumeRangeProps): JSX.Element {
  return (
    <label>
      {name} {volume === VOLUME.min ? "off" : `${Math.round(volume * 100)}%`}
      <input
        type="range"
        {...VOLUME}
        value={volume}
        onInput={(event) => {
          onChange(event.currentTarget.valueAsNumber);
        }}
      />
    </label>
  );
}
