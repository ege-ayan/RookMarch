import type { ComponentChildren, JSX } from "preact";

import type { HudPrompt } from "./hud-prompt.ts";

type PromptProps = {
  /** The key, and how to press it. */
  press?: string;
  prompt: HudPrompt;
  /** What there is to say below. */
  children?: ComponentChildren;
};

/** Below the crosshair, where the player looks anyway. */
export function Prompt({ press = "F", prompt: { before, name, after }, children }: PromptProps): JSX.Element {
  return (
    <p class="prompt">
      <kbd>{press}</kbd> {before} <strong>{name}</strong> {after}
      {children}
    </p>
  );
}
