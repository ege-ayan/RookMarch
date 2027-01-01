import type { JSX } from "preact";

import { Check } from "../check.tsx";
import { useFullscreen } from "../fullscreen.ts";
import { ORDERS } from "../orders/first-orders.ts";
import { ungrouped } from "../picker/choices.ts";
import { Picker } from "../picker/picker.tsx";
import { AIM_SENSITIVITY, asInCounterStrike, SLIDER, sensitivityAt, sliderOf } from "./sensitivity.ts";
import { FIELD_OF_VIEW, RENDER_HEIGHTS, type Settings, VOLUME } from "./settings.ts";

const HEIGHT_CHOICES = ungrouped(RENDER_HEIGHTS.map((height) => ({ value: height, name: `${height}p` })));

type SettingsFormProps = { settings: Settings; onChange: (settings: Settings) => void };

export function SettingsForm({ settings, onChange }: SettingsFormProps): JSX.Element {
  const { isFull, isPossible, toggle } = useFullscreen();
  return (
    <form class="settings">
      <Range
        name={`Mouse sensitivity ${settings.sensitivity}`}
        about={`As ${asInCounterStrike(settings.sensitivity).toFixed(2)} in Counter-Strike`}
        limits={SLIDER}
        value={sliderOf(settings.sensitivity)}
        onChange={(slider) => {
          onChange({ ...settings, sensitivity: sensitivityAt(slider) });
        }}
      />
      <Range
        name={`While you aim ${percent(settings.aimSensitivity)}`}
        limits={AIM_SENSITIVITY}
        value={settings.aimSensitivity}
        onChange={(aimSensitivity) => {
          onChange({ ...settings, aimSensitivity });
        }}
      />
      <Range
        name={`Field of view ${settings.fieldOfView}°`}
        limits={FIELD_OF_VIEW}
        value={settings.fieldOfView}
        onChange={(fieldOfView) => {
          onChange({ ...settings, fieldOfView });
        }}
      />
      <Range
        name={`Volume ${settings.volume === VOLUME.min ? "off" : percent(settings.volume)}`}
        limits={VOLUME}
        value={settings.volume}
        onChange={(volume) => {
          onChange({ ...settings, volume });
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
      <Check
        isOn={settings.ordersDone < ORDERS.length}
        onChange={(showsOrders) => {
          onChange({ ...settings, ordersDone: showsOrders ? 0 : ORDERS.length });
        }}
      >
        Orders for newcomers
      </Check>
      {isPossible && (
        <Check isOn={isFull} onChange={toggle}>
          Full screen <kbd>Alt Enter</kbd>
        </Check>
      )}
    </form>
  );
}

type RangeProps = {
  /** What is set, and to how much. */
  name: string;
  about?: string;
  limits: { min: number; max: number; step: number };
  value: number;
  onChange: (value: number) => void;
};

function Range({ name, about, limits, value, onChange }: RangeProps): JSX.Element {
  return (
    <label>
      {name} {about !== undefined && <small>{about}</small>}
      <input
        type="range"
        {...limits}
        value={value}
        onInput={(event) => {
          onChange(event.currentTarget.valueAsNumber);
        }}
      />
    </label>
  );
}

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}
