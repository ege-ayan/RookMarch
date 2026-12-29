import type { JSX } from "preact";

import { Check } from "../check.tsx";
import { useFullscreen } from "../fullscreen.ts";
import { ungrouped } from "../picker/choices.ts";
import { Picker } from "../picker/picker.tsx";
import { RENDER_HEIGHTS, SENSITIVITY, type Settings, VOLUME } from "./settings.ts";

const HEIGHT_CHOICES = ungrouped(RENDER_HEIGHTS.map((height) => ({ value: height, name: `${height}p` })));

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
      <div class="field">
        <span>Resolution</span>
        <Picker
          label="Resolution"
          value={settings.renderHeight}
          groups={HEIGHT_CHOICES}
          onChange={(renderHeight) => {
            onChange({ ...settings, renderHeight });
          }}
        />
      </div>
      <Check
        isOn={settings.hasShadows}
        onChange={(hasShadows) => {
          onChange({ ...settings, hasShadows });
        }}
      >
        Shadows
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
